"""Bake smooth, paired garment surfaces from the local alpha masks.

Run from the repository root with Python, OpenCV, NumPy and SciPy. No
image files are modified. Only the compact geometry in dist/shapes.js is built.
"""
import base64
import json
from pathlib import Path

import cv2
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter1d, map_coordinates
from scipy.spatial import Delaunay, cKDTree


def mask(side, index):
    alpha = cv2.imread(f'dist/assets/{side}{index}.webp', -1)[:, :, 3]
    return (alpha > 143).astype(np.uint8)


def contour(raw, step):
    # Fit a periodic curve in arc length at full resolution. Keep openings
    # between trouser legs and under handles separate from the outer seam.
    points = raw[:, 0].astype(float)
    closed = np.vstack([points, points[0]])
    arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(closed, axis=0), axis=1))]
    count = max(12, round(arc[-1] / step))
    s = np.arange(count) * arc[-1] / count
    xy = np.stack([np.interp(s, arc, c) for c in closed.T], axis=1)
    return gaussian_filter1d(xy, .94, axis=0, mode='wrap')


def inside(points, area):
    return map_coordinates(area, points.T[::-1], order=1, mode='constant') > 0


def uv(points, shape, mirror=False):
    # Move samples just inside the photographed material. At the back,
    # smooth the entire 2D registration field instead of snapping each row
    # to whichever cuff is nearest.
    h, w = shape.shape
    shape = shape[:, ::-1] if mirror else shape
    padding = np.pad(shape, 1)
    d = cv2.distanceTransform(padding, cv2.DIST_L2, 5)[1:-1, 1:-1]
    coords = (points * [w, h] - .5).clip([0, 0], [w-1, h-1])
    if mirror:
        dist = cv2.distanceTransform(1-shape, cv2.DIST_L2, 5)
        field = cv2.GaussianBlur(d-dist, (0, 0), max(1, h*.009))
        # Distribute back-panel corrections across the fabric, avoiding
        # discontinuities at the sleeve and waist.
        for _ in range(3):
            sample = coords.T[::-1]
            delta = np.maximum(0, 5-map_coordinates(field, sample, order=1))
            grad = np.array([map_coordinates(v, sample, order=1) for v in np.gradient(field)[::-1]]).T
            coords += grad * (delta / np.maximum(.8, np.linalg.norm(grad, axis=1)))[:, None]
            coords = coords.clip([0, 0], [w-1, h-1])
    nearest = distance_transform_edt(d < 3.35, return_distances=False, return_indices=True)
    move = np.stack([map_coordinates(n.astype(float), coords.T[::-1], order=1) for n in nearest[::-1]], axis=1)
    coords = np.where((map_coordinates(d, coords.T[::-1], order=1)<3.35)[:, None], move, coords)
    values = (coords + .5) / [w, h]
    if mirror:
        values[:, 0] = 1 - values[:, 0]
    return values


def encode(data):
    return base64.b64encode(data.astype('<u2').tobytes()).decode('ascii')


def bake(idx):
    front = mask('f', idx)
    h, w = front.shape
    sock = 24 <= idx <= 27
    rear = front if sock else mask('b', idx)
    outlines, hierarchy = cv2.findContours(front, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    main = max(range(len(outlines)), key=lambda k: cv2.contourArea(outlines[k]))
    contours = [contour(c, max(w, h)/167) for i, c in enumerate(outlines)
                if i == main or (hierarchy[0, i, 3] == main and cv2.contourArea(c) > 54)]
    outline = np.concatenate(contours)
    tree = cKDTree(outline)
    area = np.zeros_like(front)
    cv2.fillPoly(area, [np.round(c*16).astype(np.int32) for c in contours], 1, shift=4)
    # Staggered triangular grid, with a straight paired center seam for
    # opening zip jackets. Denser sampling along the silhouette.
    step = max(w, h)/62
    y, x = np.mgrid[0:h:step*.866, 0:w:step]
    x[1::2] += .5*step
    points = np.c_[x.ravel(), y.ravel()]
    if idx in (0, 4, 7, 12, 21):
        mid = (w-1)*.5
        paired = np.vstack([np.c_[np.full(len(y), mid+d), y[:, 0]] for d in (-.48, .48)])
        points = np.vstack([points[np.abs(points[:, 0]-mid) > .7*step], paired])
    points = points[inside(points, area) & (tree.query(points)[0] > step*.61)]
    coords = np.vstack([outline, points])
    faces = Delaunay(coords).simplices
    tris = coords[faces]
    keep = inside(tris.mean(axis=1), area)
    lengths = np.linalg.norm(tris-np.roll(tris, 1, axis=1), axis=2)
    keep &= lengths.max(axis=1) < step*2.13
    faces = faces[keep][:, ::-1]
    # Limit the shared seam to the actual mesh boundary, including concave
    # corners where triangulation cut an additional small edge.
    edges = np.sort(np.vstack([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]]), axis=1)
    unique, counts = np.unique(edges, return_counts=True, axis=0)
    boundary = np.unique(unique[counts == 1])
    dist = tree.query(coords)[0] / h
    dist[boundary] = 0
    xy = (coords + .5) / [w, h]
    fu = uv(xy, front)
    bu = fu if sock else uv(xy, rear, True)
    vertices = np.column_stack((xy, dist, fu, bu))
    assert np.isfinite(vertices).all() and len(vertices) < 65536
    assert np.min(vertices) >= 0 and np.max(vertices) <= 1
    return dict(w=w, h=h, vertices=encode(np.round(vertices*65535)), triangles=encode(faces))


if __name__ == '__main__':
    shapes = {f'f{i}': bake(i) for i in range(40)}
    target = Path('dist/patterns')
    target.mkdir(exist_ok=True)
    modules = []
    # Small, cacheable modules keep the browser's JS parser off a single
    # multi-megabyte literal and work in the standalone, bundled version.
    for i in range(0, 40, 2):
        pair = {f'f{k}': shapes[f'f{k}'] for k in (i, i+1)}
        (target/f'pair-{i:02}.js').write_text('export default '+json.dumps(pair, separators=(',', ':'))+';\n')
        modules.append(f"import p{i} from './patterns/pair-{i:02}.js'")
    values = ','.join('p'+str(i) for i in range(0, 40, 2))
    Path('dist/shapes.js').write_text('\n'.join(modules)+f'\nexport const shapes=Object.assign({{}},{values})\n')

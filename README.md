# FORMA

An interactive fashion concept store with 52 pieces across five rooms and 29 designer labels. The images, size ranges and prices are illustrative. The bag has a demo checkout with no payment or fulfillment integration.

## Run locally

Use Node.js 22 or newer and Python 3. No package installation is needed to run the site or the tests.

If you already have the project, open a terminal in its root and run `npm run dev`. For a fresh copy, run the following commands.

```sh
git clone https://github.com/necromancerrr/Forma.git
cd Forma
npm run dev
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080) in a modern browser. Press **Control+C** in the terminal to stop the server.

If you only have Python 3, run `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` in the project root. To host the website, serve the contents of `dist` from a static web server.

## Explore the showroom

- The first visit in a tab starts with a three-second reveal. Select **Skip intro** or press Escape to skip it. Double-click the FORMA wordmark to replay it.
- Choose Men, Women, Accessories, Sneakers or Watches. Swipe vertically on the 3D display or press the up and down keys to change rooms. Each room remembers the last selection during the visit. Choose the current room again to replay its entrance.
- Drag horizontally, scroll or use the left and right keys to move through a room. Select a side piece to bring it forward. Select the center piece or **View piece** to inspect it. The play control starts a tour of all five rooms.
- In the product viewer, drag to rotate and tilt. Pinch, scroll or tap the zoom control for a close-up. Use the motion control to animate the item. Zip jackets can open, bags expand and sneakers separate. Tap the item for its special action or a half-turn.
- Select **Style this piece** or open **Outfits**. Pick a slot and select an item to put it on the mannequin. Select it again to remove it. Dresses replace separates. Drag to rotate the outfit and save it with its total. Choose a saved outfit to edit it. Open the current item's name to inspect its sizes and add it to the bag.
- Use **Store** for filters and sorting or **Designers** for each label's collection. Press / to search. Escape closes an open panel or returns to the previous view.
- Sound starts muted. The speaker and full-screen controls sit above the wardrobe. Browsers without native full-screen support can still hide the navigation. Press Escape or tap the toggle to exit.

## Fitting room

Open **Outfits** and choose **Adjust mannequin**. Pick Short, Slim, Regular, Broad or Tall as a starting point, then change height, build, shoulders, waist and hips. The pose, finish and proportions travel with each saved outfit. Previously saved looks default to Regular.

- Select a garment directly on the mannequin to open its category. Swapping a garment leaves the camera and the other pieces in place.
- Drag to orbit. Hold the pointer still on a garment briefly before dragging to pull a patch of fabric. Release to let it settle. This also works on a garment in the product viewer.
- **Walk** previews several steps in place. **Breeze** moves the fabric with the neckline pinned. **Rotate** turns the look through 360 degrees. The front view button restores the original framing. Reduced motion hides Walk and Breeze and disables fabric pulling.
- Height is a visual reference in centimeters. Other values are percentages of the regular mannequin. The height range and preset proportions are illustrative.

## Storage and hardware

The wishlist, shopping bag, current outfit and saved outfits use browser storage when available. The original 36 item indices remain stable. The standalone HTML and localhost are separate storage locations. Clearing site data resets locally saved selections.

WebGL 2 enables the 3D experience. On devices without it, the store uses product images, a carousel and an outfit board. Reduced motion skips the intro and room transitions, and replaces choreography with a half-turn.

The garment surfaces use a shared triangulated silhouette, separate front and rear texture coordinates, a continuous depth field and constrained spring motion. A fitted copy deforms around the same body landmarks as the mannequin. The studio uses filtered environment reflections when supported by WebGL. Socks share a knit texture on both faces. Seams can stretch at steep angles. The mannequin is a styling preview with approximate proportions. It uses approximate clearances and garment layering. Extreme proportions and angles can expose seams or clipping. The sizing controls cannot predict real-world fit. The shoes and watches are original procedural interpretations of the catalog designs.

## Development

Run `npm test` for the catalog, geometry and scene tests. After `npm install`, run `npm run test:ui` for the outfit editor test covering control identity, keyboard focus, scroll, zoom and saved measurements. They cover all 52 pieces, six viewport sizes, tap targets, camera bounds, pinch zoom, animated fittings, watch hands, outfit swaps and the original saved item indices. They run without a browser or GPU. CSS rendering, shader compilation and real-device performance still need a browser check.

To build a single HTML file, run `npm install` followed by `npm run offline`. Open `Forma-V4.html` directly in your browser. The generated file is excluded from Git.

The site uses vendored Three.js under its MIT license in `dist/vendor`. Catalog metadata and room order live in `dist/collection.js`. The baked surfaces indexed by `dist/shapes.js` correspond to local textures in `dist/assets`. To regenerate the geometry after a texture change, install NumPy, SciPy and OpenCV in a Python environment and run `python3 scripts/garments.py` from the repository root. The site runs directly from the checked-in assets.

| Module in dist | Responsibility |
| --- | --- |
| rail.js | Clothing, track mechanisms, camera, gestures and animation loop |
| displays.js | Turntables and watch displays |
| sneakers.js, watches.js | Procedural 3D models |
| mannequin.js, tailor.js, figure.js | Shape profiles, garment fitting and pose |
| drape.js, studio.js | Constrained cloth motion, contact shadows and lighting |
| outfits.js | Persistent outfit controls, measurements and saved looks |
| app.js, effects.js | Navigation, shopping, audio and intro |
| style.css | Responsive layout and room lighting |

## Implementation references

- [CLO avatar size controls](https://support.clo3d.com/hc/en-us/articles/33854094900633-Adjust-Avatar-Size) informed the use of separate body adjustments.
- [Position Based Dynamics](https://diglib.eg.org/items/deb0a7a1-2ddf-496f-889a-fe0df1feeb73) informed the displacement limits on the lightweight fabric rig.
- [Khronos material guidance](https://www.khronos.org/gltf/pbr) and the [Three.js contact shadow example](https://threejs.org/examples/webgl_shadow_contact.html) informed material, reflection and lighting choices.

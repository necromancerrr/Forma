# FORMA V7

An interactive fashion concept store with 52 pieces across five collections and 29 designer labels. The images, size ranges and prices are illustrative. The bag has a demo checkout with no payment or fulfillment integration.

## Run locally

Use Node.js 22 or newer and Python 3. The site and default tests run without package installation. Only the optional DOM test needs `npm install`.

If you already have the project, open a terminal in its root and run `npm run dev`. For a fresh copy, run the following commands.

```sh
git clone https://github.com/necromancerrr/Forma.git
cd Forma
npm run dev
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080) in a modern browser. Press **Control+C** in the terminal to stop the server.

If you only have Python 3, run `python3 -m http.server 8080 --bind 127.0.0.1 --directory dist` in the project root. To host the website, serve the contents of `dist` from a static web server.

## Photo Studio

Open [Photo Studio](http://127.0.0.1:8080/studio.html) directly or choose **My pieces → Photo Studio** in the wardrobe. Processing uses your browser. No model service or account is required for local use.

1. Choose a sample or upload a front photo. Lay one item flat on a plain, contrasting background. Leave clear space around it and between the sleeves and body. Transparent PNGs also work. If you have a back photo, match the angle and pose of the first photo.
2. Select **Edit cutout** to adjust background removal. Erase unwanted areas and restore missing fabric, then apply the edit. Loading a new front clears the previous back.
3. Choose the type and enter the full visible length in centimeters. Adjust **Depth** and **Folds**, orbit the piece or switch to **Mesh** to inspect the geometry.
4. Select **Add to wardrobe** to store the piece in IndexedDB for the current browser and site. In **My pieces**, select **Try on in Outfits** for tops, dresses, trousers or bags. Other objects can be viewed, rotated and exported from the gallery. Personal pieces are excluded from prices and sharing links.
5. **Save .forma** stores the cutout images and reconstruction settings. Import this file in either page to move a piece between devices, the hosted site and localhost. **Export GLB** saves a textured glTF 2.0 model in meters for other 3D software. The GLB is a static mesh. The interactive fitting rig runs inside FORMA.

Photo Studio triangulates the outline and openings, builds rounded surfaces from distance to the edges and maps a texture onto the two connected sides. A single photo supplies material tones for an estimated back. Even with a rear photo, depth, unseen details, sleeve location and drape remain estimates. A clear product photo works better than a busy background, a person wearing the item or a mirror selfie. This tool cannot measure your body or guarantee fit.

## Explore the wardrobe

- The first visit in a tab starts with a three-second reveal. Select **Skip intro** or press Escape to skip it. Double-click the FORMA wordmark to replay it.
- Choose Men, Women, Accessories, Sneakers or Watches. Swipe vertically on the 3D display or press the up and down keys to switch collections. Each collection remembers the last selection during the visit. Choose the current collection again to replay its entrance.
- Drag horizontally, scroll or use the left and right keys to move through a collection. Select a side piece to bring it forward. Select the center piece or **View piece** to inspect it. The play control starts a tour of all five collections.
- In the product viewer, drag to rotate and tilt. Pinch, scroll or tap the zoom control for a close-up. Use the motion control to animate the item. Zip jackets can open, bags expand and sneakers separate. Tap the item for its special action or a half-turn.
- Select **Style this piece** or open **Outfits**. Pick a slot and select an item to put it on the mannequin. Select it again to remove it. Dresses replace separates. Drag to rotate the outfit and save it with its total. Choose a saved outfit to edit it. Open the current item's name to inspect its sizes and add it to the bag.
- Use **Store** for filters and sorting or **Designers** for each label's collection. Press / to search. Escape closes an open panel or returns to the previous view.
- Sound starts muted. The speaker and full-screen controls sit above the wardrobe. Browsers without native full-screen support can still hide the navigation. Press Escape or tap the toggle to exit.
- **Quick shop** in Store exposes a size selector, **Add** and **Try on** for each card. Try on carries the chosen size to Outfits.
- Inside Watches, adjust the bracelet in millimeters. The control represents the visual length and curve of the strap. Inside Sneakers, the optional scan gallery loads two external Sketchfab viewers on demand.

## Fitting room

Open **Outfits** and choose **Adjust mannequin**. Choose Male or Female. Pick Short, Slim, Regular, Broad or Tall as a starting point, then change height, build, shoulders, waist and hips. The pose, finish and proportions travel with each saved outfit. Previously saved looks default to Regular.

- Select a garment directly on the mannequin to open its category. Swapping a garment leaves the camera and the other pieces in place.
- Drag to orbit. Hold the pointer still on a garment briefly before dragging to pull a patch of fabric. Release to let it settle. This also works on a garment in the product viewer.
- **Walk** previews several steps in place. **Breeze** moves the fabric with the neckline pinned. **Rotate** turns the look through 360 degrees. The front view button restores the original framing. Reduced motion hides Walk and Breeze and disables fabric pulling.
- Height is shown in centimeters. Other measurements are percentages of the regular mannequin. Changing them keeps your clothing sizes and camera framing fixed. Try the same blazer on **Short** and **Tall** to see the difference at the wrists.
- Select **Body only** to check your proportions. **Show outfit** brings all the pieces back. The fit notes estimate where a piece may feel tight or hang long. The preview uses illustrative proportions and garment sizes.
- Drag a piece from the clothing strip onto the mannequin or select its card. Use the size menu beside the item name to change the cut and length. Try **Breathe**, then **Walk** or **Breeze**.
- **Compare** holds a different saved outfit on the right if available, or freezes your current outfit there. Change pieces on the left and use the same control again to exit.
- **Complete look** adds missing pieces from a curated outfit. Use **Undo** and **Redo**, or Cmd/Ctrl+Z and Cmd/Ctrl+Shift+Z, to step through edits. History is per visit. Saved looks persist in local storage when available.
- **Share** makes a link containing the item numbers and sizes only. A publicly hosted copy supports cross-device links. With localhost or the standalone HTML, send the code beginning with `#look=`. Paste it into **Outfits → Share → Try on a look** on another copy of FORMA. A received look leaves the recipient's measurements intact.

## Storage and hardware

The wishlist, shopping bag, current outfit and saved outfits use browser storage when available. The original 36 item indices remain stable. The standalone HTML and localhost are separate storage locations. Clearing site data resets locally saved selections.

WebGL 2 enables the 3D experience. On devices without it, the store uses product images, a carousel and an outfit board. Reduced motion skips the intro and collection transitions, and replaces choreography with a half-turn.

The garment surfaces use a shared triangulated silhouette, separate front and rear texture coordinates, a continuous depth field and constrained spring motion. The selected garment size sets the pattern dimensions. The shoulder seam or waistband follows the mannequin. Fabric gathers above the floor, and smaller folds respond to available room. The studio uses filtered environment reflections when supported by WebGL. Socks share a knit texture on both faces. Seams can stretch at steep angles. The mannequin is a styling preview with approximate proportions. It uses approximate clearances and garment layering. Extreme proportions and angles can expose seams or clipping. The sizing controls cannot predict real-world fit. The shoes and watches are original procedural interpretations of the catalog designs.

## Development

Run `npm test` for the catalog, geometry and scene tests. After `npm install`, run `npm run test:ui` for the outfit editor test covering control identity, keyboard focus, scroll, zoom and saved measurements. They cover all 52 pieces, six viewport sizes, tap targets, camera bounds, pinch zoom, animated fittings, watch hands, outfit swaps and the original saved item indices. They run without a browser or GPU. Browser checks are separate from these tests. For release testing, check a phone-width and desktop view, check the same jacket across presets, switch to a dress, then verify linked looks, movement and camera stability. Hardware and screen resolution affect frame rate.

To build a single HTML file, run `npm run offline`. Open `Forma-V7.html` directly in a browser with import map support. Use **My pieces → Photo Studio** to switch between the two included pages. Some browsers restrict storage for local files. If that happens, use the local server or keep a .forma copy. The generated file is excluded from Git.

The site uses vendored Three.js under its MIT license in `dist/vendor`. Catalog metadata and collection order live in `dist/collection.js`. The baked surfaces indexed by `dist/shapes.js` correspond to local textures in `dist/assets`. To regenerate the geometry after a texture change, install NumPy, SciPy and OpenCV in a Python environment and run `python3 scripts/garments.py` from the repository root. The site runs directly from the checked-in assets.

| Module in dist | Responsibility |
| --- | --- |
| rail.js | Clothing, track mechanisms, camera, gestures and animation loop |
| displays.js | Turntables and watch displays |
| sneakers.js, watches.js, hats.js | Procedural 3D models |
| photo.js, reconstruct.js, glb.js | Photo editing, mesh generation and glTF export |
| pieces.js, personal.js, turntable.js | Local library, file transfer and 3D previews |
| wear.js | Attaching local photo models to the mannequin |
| mannequin.js, tailor.js, figure.js | Shape profiles, garment fitting and pose |
| drape.js, studio.js | Constrained cloth motion, contact shadows and lighting |
| scans.js | Optional shoe scan gallery |
| outfits.js, stylist.js | Persistent outfit controls, measurements and saved looks |
| app.js, effects.js | Navigation, shopping, audio and intro |
| style.css | Responsive layout and studio backgrounds |

## Implementation references

- [CLO avatar size controls](https://support.clo3d.com/hc/en-us/articles/33854094900633-Adjust-Avatar-Size) informed the use of separate body adjustments.
- [Position Based Dynamics](https://diglib.eg.org/items/deb0a7a1-2ddf-496f-889a-fe0df1feeb73) informed the displacement limits on the lightweight fabric rig.
- [Khronos material guidance](https://www.khronos.org/gltf/pbr) and the [Three.js contact shadow example](https://threejs.org/examples/webgl_shadow_contact.html) informed material, reflection and lighting choices.

## Online scan credits

The wearable sneakers are six original procedural models. The optional scan viewer shows [Salomon XT6 Sneaker Photo Scan by Renderedbyzhai](https://sketchfab.com/3d-models/salomon-xt6-sneaker-photo-scan-717a18bd58544842afbabc81523cda77) and [Worn Sneakers by AntonCla](https://sketchfab.com/3d-models/worn-sneakers-50c4880321f74c06a1253cf16867b6db), credited under [CC BY](https://creativecommons.org/licenses/by/4.0/). These unmodified online references stay on Sketchfab. They are separate from the garments fitted in Outfits.

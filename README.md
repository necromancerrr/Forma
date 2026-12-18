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

## Storage and hardware

The wishlist, shopping bag, current outfit and saved outfits use browser storage when available. The original 36 item indices remain stable. The standalone HTML and localhost are separate storage locations. Clearing site data resets locally saved selections.

WebGL 2 enables the 3D experience. On devices without it, the store uses product images, a carousel and an outfit board. Reduced motion skips the intro and room transitions, and replaces choreography with a half-turn.

The cloth meshes use matched front and back silhouettes, a depth field and spring-driven motion. Socks share a knit texture on both faces. Seams can stretch at steep angles. The mannequin is a styling preview with approximate proportions. It does not model fabric collisions or predict real-world fit.

## Development

Run `npm test` for the catalog, geometry and scene tests. They cover all 52 pieces, six viewport sizes, tap targets, camera bounds, pinch zoom, animated fittings, watch hands, outfit swaps and the original saved item indices. They run without a browser or GPU. CSS rendering, shader compilation and real-device performance still need a browser check.

To build a single HTML file, run `npm install` followed by `npm run offline`. Open `Forma-V3.html` directly in your browser. The generated file is excluded from Git.

The site uses vendored Three.js under its MIT license in `dist/vendor`. Catalog metadata and room order live in `dist/collection.js`. The surface profiles in `dist/shapes.js` correspond to local textures in `dist/assets`.

| Module in dist | Responsibility |
| --- | --- |
| rail.js | Clothing, track mechanisms, camera, gestures and animation loop |
| displays.js | Turntables and watch displays |
| sneakers.js, watches.js | Procedural 3D models |
| figure.js, outfits.js | Mannequin, outfit controls and saved looks |
| app.js, effects.js | Navigation, shopping, audio and intro |
| style.css | Responsive layout and room lighting |

# FORMA

An independent concept store for a 12-piece menswear collection. Every garment is an original visualization inspired by a designer. Product details, prices and sizes are illustrative. The demo checkout has no payment or fulfillment integrations.

## Run the editable site

From this folder, run `python3 -m http.server 8080 --directory dist` and open [the wardrobe](http://localhost:8080). Any static host can serve the contents of `dist`. No install or build is required. For direct offline use, open the separately supplied Forma-Wardrobe.html file in a modern browser.

## Explore

- Drag, swipe, scroll, or use the left and right keys to turn the rail. Select a side garment to center it. Select the center piece to open its details.
- Drag an individual piece horizontally to turn it, or vertically to tilt. The rotation control flips the piece. Use the zoom control to inspect the fabric.
- Use Store to filter and sort. Press / for search. Press Escape to close a panel or return to the previous view.
- Wishlist and bag contents use local browser storage when allowed. The site uses a simpler carousel if WebGL 2 is unavailable.

## Source

- `dist/index.html` and `dist/style.css` define the interface and responsive layouts.
- `dist/app.js` handles navigation, accessible controls, the catalog, local storage and the demo bag.
- `dist/rail.js` builds the rail, hangers, garment surfaces, materials and camera in Three.js. Each garment uses two shaped surfaces and distinct front and back views. These are approximations of cloth volume, so the side seams can show texture stretching.
- `dist/collection.js` contains product metadata and display order. The numeric IDs match the textures and profiles.
- `dist/shapes.js` contains per-column silhouette samples used to construct each garment. The textures in `dist/assets` are generated studio views, with f for front and b for back.
- `dist/vendor` contains Three.js and its MIT license.

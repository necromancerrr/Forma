# FORMA

An interactive fashion concept store with 36 pieces from 23 designer-inspired collections. The images, size ranges and prices are illustrative. The bag has a demo checkout with no payment or fulfillment integration.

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

## Explore

- Choose Men, Women or Accessories. Swipe up or down over the rail, or press the up and down keys, to change rooms. Each room remembers your last selection for the current visit. Choose the active room again to replay its entrance.
- Drag horizontally, scroll or use the left and right keys to move through a room. Select a garment on the side to bring it forward. Select the center garment or View piece for inspection.
- Use the play control for a tour across the three rooms. Interacting with the wardrobe stops the tour.
- In the piece viewer, drag to turn and tilt the item, use the turn control to see the back, or try the motion button. Socks dance as a pair, hats flip, handbags swing and dresses twirl.
- Use Store for filters and sorting, or Designers to see each label's collection. Press / to search. Escape closes an open panel or returns to the previous view.
- The wishlist and bag use local storage when available. WebGL 2 enables the full 3D experience. A lightweight catalog carousel is available on devices without it. Reduced motion settings skip the room transitions and replace item choreography with a half-turn.

## Development

Run `npm test` for the catalog checks and scene tests across six viewport sizes. The tests exercise geometry, ray picking, camera framing and motion timing without a browser or GPU. They do not test shader compilation, CSS rendering or real device performance.

To create a single file for offline use, run `npm install` followed by `npm run offline`. Open `Forma-Atelier.html` directly in your browser. The generated file is excluded from Git.

The site uses vendored Three.js under its MIT license in `dist/vendor`. The catalog and display order live in `dist/collection.js`. Geometry profiles in `dist/shapes.js` match the local product textures in `dist/assets`. Each garment uses shaped front and back surfaces. Both sides of the socks share the same knit pattern. Some seams and edges may stretch at steep angles.

The three ceiling assemblies, camera and motion logic live in `dist/rail.js`. The controls, catalog and bag are in `dist/app.js`. Layout and room lighting are in `dist/style.css`.

# Aetheria Alchemist (문더스트 아웃포스트)

A small 3D mining and trading game for the browser, inspired by the loop of Crystal Outpost. All code here is written from scratch. No code or art from the original is used.

Play: https://sigco3111.github.io/aetheria-alchemist/

## How to play
- Move: WASD / arrow keys, or the on-screen stick on phones.
- Walk over crystals to mine them, carry them to the glowing pad, and sell for credits.
- Spend credits at the rings: bigger backpack, faster boots, helper robots, bridges to the next asteroid, and the final rocket.

## Build
```
npm install
npx esbuild src/main.js --bundle --minify --format=iife --outfile=game.js
```
Open `index.html` from any static server.

## Credits
See [CREDITS.md](CREDITS.md). Code is MIT, see [LICENSE](LICENSE).

# Aetheria Alchemist

Korean README: [README.md](README.md)

A 3D mining and trading game for the browser. Mine mana crystals on five sky islands, sell them, build bridges, and launch the airship from the fifth island. Works on phones with touch controls.

Play: https://sigco3111.github.io/aetheria-alchemist/

Inspired by the loop of Crystal Outpost. All code is written from scratch and no code or art from the original is used.

## How to play
- PC: WASD or arrow keys, Shift to boost.
- Phone: on-screen stick or tap to move (toggle with the joystick button), boost button at the bottom right.
- Stand on a glowing ring and pay gold to buy: bigger backpack, faster boots, golem hire, bridges, the airship.
- Meteors fall from island 2 on (intervals 7.0s, 5.5s, 4.3s, 3.4s for islands 2 to 5). A hit costs the backpack crystals and stuns you. Golems can be hit too.

## Build
```
npm install
npx esbuild src/main.js --bundle --minify --format=iife --outfile=game.js
```
Open `index.html` from any static server.

## Credits
See [CREDITS.md](CREDITS.md). Code is MIT, see [LICENSE](LICENSE). The Aether illustrations are original AI-generated art made for this game.

# Arcade machines for the pubs

Three original games, each in the manner of a kind of late-1980s arcade game. Titles, characters, levels, art, sound and tunes were made for this project; nothing is taken from any other game.

| Pub (id) | Game | What it is |
| --- | --- | --- |
| The George (`roadhouse`) | Moonskin | Side-on fighting. Hit the white hares, take three moonstones, become a boar, an owl or a stag. Three levels, three guardians. |
| The Black Dog (`tavern`) | Blades of May Hill | Fantasy fighting across a deep street. Three heroes, flasks for magic, a badger to ride. Three stages. |
| The Red Lion (`gastro`) | Coastline Fever | Driving against the clock. Four forks, fifteen stretches of country, five endings. |

Keys: arrows or WASD; Z (or J, or space), X (or K), C (or L); Enter starts; P pauses; Escape leaves.

## Where things are
- `map/src/arcade/`: the games. `index.js` is all the map uses: `openArcade(id, { fruit, slot, host, ctx, out, onExit })` and `attract(id, fruit)`. `slot` is where tokens go in.
  `machine.js` screen, keys, lettering, best scores; `cabinet.js` title, demo, continue, name, table; `synth.js` sound chip; `songs.js` every tune;
  then one file for each game. `art/` holds sprite sheets, with the place of each frame in the `.js` beside it.
- `arcade/src/`: Python that shapes and poses the figures, and a page that photographs them small. `arcade/all.sh` remakes the lot.
- `arcade/src/fruit.py`: draws the fruit machines' reels and glass and builds their cabinets. It runs on its own once the fonts are there.
- `arcade/model/`: the three arcade cabinets and the three fruit machines.

To change how hard a game is: `FOES`, `HEROES` and `LEVELS` at the top of `moonskin.js` and `blades.js`; `STRETCH`, the seconds in `road()` and `LAND` in `coastline.js`.
Each game has a `bot()`, which plays the demo and can be used to play it through in a test.

## Licences
Bodies and clothes: MakeHuman, CC0. Lettering (drawn into the pictures): Press Start 2P, Metal Mania, Uncial Antiqua, Yellowtail, all SIL Open Font License.

## Fruit machines

Midnight Reels (George), Harvest Gold (Black Dog) and Lemon Twist (Red Lion). A game token buys three spins. Between spins the arrow keys hold reels, and a losing go may end with one to three nudges. Three alike on the middle line wins a gold coin. The rules are in `map/src/arcade/reels.js`: good play wins about 37 goes in 100, and `NUDGES` and `REELS` change that. The test in `map/tests/arcade.test.js` checks it stays near one in three. The picture and the keys are in `fruit.js`.

Every machine takes a token to start. Continuing an arcade game after losing costs nothing.

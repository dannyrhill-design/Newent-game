# Arcade machines for the pubs

Three original games, each in the manner of a kind of late-1980s arcade game. Titles, characters, levels, art, sound and tunes were made for this project; nothing is taken from any other game.

| Pub (id) | Game | What it is |
| --- | --- | --- |
| The George (`roadhouse`) | Moonskin | Side-on fighting. Hit the white hares, take three moonstones, become a boar, an owl or a stag. Three levels, three guardians. |
| The Black Dog (`tavern`) | Blades of May Hill | Fantasy fighting across a deep street. Three heroes, flasks for magic, a badger to ride. Three stages. |
| The Red Lion (`gastro`) | Coastline Fever | Driving against the clock. Four forks, fifteen stretches of country, five endings. |

Keys: arrows or WASD; Z (or J, or space), X (or K), C (or L); Enter starts; P pauses; Escape leaves.

## Where things are
- `map/src/arcade/`: the games. `index.js` is all the map uses: `openArcade(id, { host, ctx, out, onExit })` and `attract(id)`.
  `machine.js` screen, keys, lettering, best scores; `cabinet.js` title, demo, continue, name, table; `synth.js` sound chip; `songs.js` every tune;
  then one file for each game. `art/` holds sprite sheets, with the place of each frame in the `.js` beside it.
- `arcade/src/`: Python that shapes and poses the figures, and a page that photographs them small. `arcade/all.sh` remakes the lot.
- `arcade/model/`: the three cabinets.

To change how hard a game is: `FOES`, `HEROES` and `LEVELS` at the top of `moonskin.js` and `blades.js`; `STRETCH`, the seconds in `road()` and `LAND` in `coastline.js`.
Each game has a `bot()`, which plays the demo and can be used to play it through in a test.

## Licences
Bodies and clothes: MakeHuman, CC0. Lettering (drawn into the pictures): Press Start 2P, Metal Mania, Uncial Antiqua, Yellowtail, all SIL Open Font License.

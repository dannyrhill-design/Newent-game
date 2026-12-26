# The shops of the Shambles

Twelve shops to walk into, each a room of its own, with a street door and a window display to match. Everything is made in Blender by the scripts in `src/`.

| Shop | What is in it | The space bar |
|---|---|---|
| Toadstools Bookshop (`books`) | walls of books, toadstools growing out of them, a toadstool lamp | Read the open book |
| The Clock Mender (`clocks`) | dozens of clocks, a case of watches, a great clockwork turning on the back wall | Listen to the watches |
| The Butcher (`butcher`) | white tiles, carcasses on rails, a pig's head on the counter | Look the pig in the eye |
| The Apothecary (`apothecary`) | hundreds of bottles, a jar of leeches, a crocodile under the ceiling | Tap on the leech jar |
| The Coffin Maker (`coffins`) | a hall far bigger than its house: a workshop at the front, coffins racked up both walls, one on trestles whose lid lifts, and at the end a great bronze doorway, shut | Lift the lid; Try the great doors |
| Glass Eyes (`eyes`) | two hundred eyes that follow you, and one very large one | Stare back |
| The Museum of Board Games (`games`) | a floor that is a chessboard, with pieces as tall as you, and a spirit board | Put a finger on the planchette |
| The Bird Stuffer (`birds`) | owls and crows under glass domes | Tap on the glass |
| The Tallow Chandler (`tallow`) | walls of lit candles and a vat of tallow | Dip a wick in the vat |
| Mourning Wear (`mourning`) | black gowns with nobody in them, which turn to face you when you look away | Lift the veil |
| Crafts and Gifts (`gifts`) | snow globes, puppets, and a great globe with a town in it | Shake the snow globe |
| The Cordwainer (`boots`) | shelves of boots, a wall of lasts, and one boot for a giant | Try on the boots |

The models stay out of the repository because the full-size ones are about 90 MB. What the game loads is in `map/public/models/shops`.

## Making them again

Needs Blender as a Python module (`bpy`), numpy, scipy, Pillow and fast-simplification, and the pictures and fonts that [`areas/`](../areas/) uses. From this folder:

    ./all.sh                 # everything, a few minutes
    ./all.sh books boots     # only these

It builds `model/<shop>.glb` and `model/doors.glb`, writes where things stand to `map/src/world/shopfits.json`, and packs it all for the game. The packed shops must stay under 14 MB in `map/dist/models/shops`, because the online copy is close to its size limit; `FINE` in `map/tools/squeeze_shops.mjs` trades detail for size.

- `src/fit.py`: surfaces, shelves, counters, lamps and the room itself. `BRIGHT` is how much light each shop needs in the game.
- `src/shops_a.py`, `shops_b.py`, `shops_c.py`: four shops each. `src/carvings.py`: the sculpted things.
- `src/gates.py`: the great doorway in the Coffin Maker, after Rodin's *The Gates of Hell* (1880 to 1917, public domain). `src/damned.py`: its figures, posed from MakeHuman bodies (CC0). No scan or photograph of the real one is used. The figures need `people/get-data.sh` to have been run once. The reliefs are drawn into one picture, kept in `work/`.
- `src/doors.py`: the twelve street doors and window displays.
- `view/`: a page that shows one shop, and `node shots.mjs <shop> out.jpg` for pictures of it.

## How the game uses them

- Lengths are metres. The way out is in the wall z = 0 and the room goes back towards -z.
- What moves is written on the parts: `swing`, `turn`, `watch` (eyes), `face` (turns when you look away) and `open` (a lid). `Movers` in `map/src/build/shops.js` reads them.
- A room can have more than one action: the first `does` in its script is `act`, and any after that go into `more`, each with a `name` (`shop-coffins-gates`).
- **Opening the great doorway**, for the catacombs: the leaves are parts of their own. `shops.all.coffins.movers.toggle('gate-left')`, and the same for `gate-right`, swings them open in six seconds. The room's shadows are drawn once, so ask for them again (`light.key.shadow.needsUpdate`) while they move. Behind the leaves there is only the end wall, and a solid block fills the doorway: both are in `shop_coffins` in `src/shops_b.py`.
- A new puzzle can start from a shop's action: `act` in its room, and `shop-<id>` in `map/src/main.js`.

The birds are the owls and crows from `areas/`. The lettering is IM Fell English, Rye, Cabin, UnifrakturCook and Sancreek, all under the SIL Open Font License.

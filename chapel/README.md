# The paintings inside St Mary's

The inside of the church is a soft Sistine Chapel as van Gogh might have painted it. These scripts make its five pictures, in `map/public/tex/chapel`:

![The nave, the octopus, the ceiling and the west wall](../docs/pictures/chapel.jpg)

| Picture | What it is |
|---|---|
| `vault` | The ceiling: the Creation of Adam in the middle, prophets, sibyls and painted stonework round it |
| `walls` | The four walls of the nave, one above another. The Last Judgment is on the west wall |
| `sky` | Swirling night sky, for the chancel, the chapel, the aisle and the windows |
| `floor` | The pavement |
| `daub` | Plain brush strokes, tinted in the game for pews, columns and everything else |

Run `people/get-data.sh` once, then `chapel/all.sh`. `get-pictures.sh` fetches the public domain works they start from, `src/creation.py` poses and renders Adam and his maker in Blender, `src/brush.py` lays the strokes, and `src/pictures.py` puts each picture together.

The room itself, how it bends, how the paint moves and the octopus are in the game's code: `map/src/build/chapel.js`, `map/src/fx/chapel.js`, `map/src/build/octopus.js` and `map/src/fx/octopus.js`.

Sources: the Metropolitan Museum of Art's open collection and MakeHuman, all CC0.

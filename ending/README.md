# The ending

The things that come out of the lake once all five puzzles are solved, in one file, `model/ending.glb`:

| Object | What it is | Parts that move |
|---|---|---|
| `lake-door` | A pointed stone doorway, 8 m high as modelled and 10 m in the game, hung with weed and shells, with the five puzzles' flowers over it. Its origin is at the surface of the water | `leaf-l` and `leaf-r`, hinged at their outer edges |
| `ferry-bell` | A bell on a post, with a rope and a board | `bell`, and inside it `clapper` |
| `ferry` | A flat boat 6.6 m long, bow forwards. Its origin is at the waterline | `lantern` |
| `ferry-pole` | 5.4 m of ash with an iron foot, which is its origin | |

Each has a plainer copy with `-far` after its name, for seeing it from a distance.

## Making them again

    ./all.sh

That needs what [`areas/`](../areas/) needs, because the script uses its toolkit, `areas/src/lib.py`. It also packs the model for the game. How it all behaves is in `map/src/world/ending.js`. The way the Beast holds the pole is made by `beast/src/punt.py`.

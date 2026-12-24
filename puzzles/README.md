# The river crossing's figures

The wolf, the goat, the cabbage, the ferryman, his face and his boat, for the puzzle on the library table. They are carved from solid shapes in Python, painted, and saved through Blender.

- `src/figures.py`: the six figures.
- `src/carve.py`: the carving, painting and saving they share.

## Remaking them

Needs Python with `bpy` 5.3, numpy and scikit-image.

    cd puzzles/src
    python3 figures.py            # all six, or name the ones you want: python3 figures.py wolf goat
    cd ../../map
    python3 tools/pack_finds.py --whole ../puzzles/out public/models/puzzles

Working files go in `puzzles/out/`, which is not kept in the repository.

The fortune teller is made with the pub customers' tools, in [`people/src/fortune.py`](../people/src/fortune.py). The tables, scale, capsules, crystal ball, cards and picture frame are made by the game's own code in `map/src/puzzles/`.

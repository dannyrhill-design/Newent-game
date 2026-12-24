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

## The fortune teller's voice

`voice/speak.py` records all 200 questions with Kokoro-82M (Apache License 2.0), a synthetic voice, and writes them with the time of every sound to `map/public/models/puzzles/voice/`, ten to a file.

    python3 puzzles/voice/speak.py <folder with kokoro-v1.0.onnx and voices-v1.0.bin>      # all, about three minutes
    python3 puzzles/voice/speak.py <folder> 4 13                                           # only questions 40 to 49 and 130 to 139

Run it again after changing a question. Words it says wrongly are put right in `READ` and `SOUND` at the top. `map/src/puzzles/lips.js` turns the times into the movements of her mouth.

`voice/replies.py <folder>` makes what she does at an answer: three cheers with clapping and three cackles, in `replies.json`. It also needs `pyworld`. The cackles are built from her own "ha", one laugh at a time, and the claps from noise. `voice/timing.json` says when each clap and laugh comes. Her hands and shoulders move by the same file, so after changing it, remake her too.

## The fortune teller herself

She is made with the pub customers' tools, in [`people/src/fortune.py`](../people/src/fortune.py). The tables, scale, capsules, crystal ball, cards and picture frame are made by the game's own code in `map/src/puzzles/`.

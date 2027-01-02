# The Beast of Newent

- `model/beast-of-newent.glb`: the game file. Metres, feet at 0, faces +Z in Three.js, 61,000 triangles, 62 bones.
- `src/`: the Python that makes it. It needs bpy 5.3, scipy, scikit-image, pillow and xatlas in a virtual environment at `beast/.venv`. From this folder run `bash all.sh 2048`, then `.venv/bin/python src/export.py`. The Blender file lands in `work/` and the game file in `out/`.
- `page/index.html`: the viewer page. It expects the files in `model/` beside it (the voices in a folder `voice`, with `puzzles-are-open` named `open`), and the map's `speeches.js`.

The 40 MB Blender file is not kept here, because the scripts remake it.

Movements stay on the spot, so the game moves the Beast. To stop feet sliding, move it at these speeds:

| Movement | Loops | Seconds | Speed (m/s) |
|---|---|---|---|
| idle_stand | yes | 6 | 0 |
| walk_upright | yes | 1.3 | 1.07 |
| drop_to_fours, then idle_fours | no | 1.4 | 0 |
| idle_fours | yes | 6 | 0 |
| prowl_fours | yes | 1.0 | 0.85 |
| charge_fours | yes | 0.5 | 4.8 |
| rise_to_stand, then idle_stand | no | 1.7 | 0 |
| spotted_scream, then idle_stand | no | 3.2 | 0 |
| wave_stand, then idle_stand | no | 3.6 | 0 |
| walk_wave | yes | 3.9 | 1.07 |
| punt | yes | 4.4 | 0 |
| ferry_stand | yes | 6 | 0 |
| ferry_ask, then ferry_stand | no | 3.6 | 0 |

`wave_stand` starts and ends exactly on the first frame of `idle_stand`. `walk_wave` is three cycles of `walk_upright` with one wave of the right hand, and starts and ends exactly on the first frame of `walk_upright`: switch when `walk_upright` loops, or cross-fade at the same point in the step (walk time modulo 1.3 s). Play it once for one wave, or loop it to keep waving. Cross-fade 0.2 to 0.3 s between all other movements.

The last three are for the ferry, and are only in the game's copy: `python3 src/punt.py` makes them as `out/ferry.glb`, and `map/tools/add_moves.py` adds that to `map/public/models/beast/beast.json`. They hold a pole that is not part of the model. Its course is the table `PUSH` in `src/punt.py`, repeated in `map/src/build/ending.js`. **After replacing the Beast's model in the game, add them again.**

The wings open and close gently in `idle_stand`, `walk_upright`, `wave_stand` and `walk_wave`, and very slightly in `idle_fours`. The flap is part of each movement, so the game does nothing extra.

Bones for the game to steer: `eye.L`/`eye.R` (look at the player; the viewer page has working code), `lid.L`/`lid.R`, `jaw`, `head`, `ear.L`/`ear.R`. Three.js drops the dot, so `eye.L` becomes `eyeL`.
Textures are WebP. In Three.js nothing extra is needed to load the file. Everything was made from scratch, with no third-party models or images.

## The talking close-up (24 December 2026)

For the moment the player walks right up to him. He says one line and his face moves with the words: "Solve the puzzles! Save Newent! The puzzles are open! GO!" the first time, then a hint to a puzzle that is still open (two for each of the five places), and one line for when all are solved.

- `model/beast-face.glb` (11 MB): his head and shoulders with a finer face, facing +Z, standing on the same spot as the full model (eyes about 1.96 m up). Clips at 30 frames a second, play once: `say_open`, `say_market_1`, `say_market_2`, the same for `library`, `surgery`, `club` and `church`, and `say_done`. `face_idle` (6.0 s) loops. Every speech starts and ends on the first frame of the idle, so they join without a blend.
- `model/voice/`: one mono 48 kHz mp3 for each speech (`puzzles-are-open` goes with `say_open`). Start it at time 0 of the clip.
- `voice/*.json`: the length of each speech, its captions with their start times (`words`), and the time of every sound. `map/tools/pack_speeches.py` turns these into `map/src/world/speeches.js`, where the texts can be read.
- View used for the eyes: camera at (0, 1.88, 1.62) looking at (0, 1.865, 0.1), 22 degrees tall. His eyes are aimed at that camera inside the clip, so do not run the eye-following code here.
- Light used on the 3D page: ACES tone mapping at 1.25, a room environment at 0.28, a warm spotlight from the upper left with shadows, a weak cool one on the right, two cool ones behind. See `meet`, `setStage` and `stepFace` in `page/index.html`. Set `alphaToCoverage = true` on the hair material for soft edges, and take the clip's time from the sound's clock so they never drift.
- Voice credit: speech made with Kokoro-82M (Apache License 2.0), voice `bm_fable`, then reshaped into the Beast's voice for this project. It is a synthetic voice, not a recording of a person.

27 December 2026: he now answers questions. The ten old hints (`say_market_1` to `say_church_2`) are gone, and 23 new lines are listed with their lengths in `voice/lines.tsv`. The acting is in `src/acting.py`. `src/bake.py lines` writes the new face movements straight into the game's copy, `map/public/models/beast-face/beast.json`, so `model/beast-face.glb` still has the older clips. `src/jig.py` is his dance, seventeen seconds of eurodance since 1 January 2027.

Rebuild: `all.sh 2048` first (it makes the sculpt), then `face.sh 2048`. The face shapes, mouth positions and acting are in `src/face.py`. The voice is made by `voice/speak.py`, which needs kokoro-onnx, onnx, pyworld, soundfile and scipy, and the two model files named at its top. To add or change a line, edit `LINES` there and `SAY` in `src/face.py`; `src/face.py` reads the sound times from `voice/`. Then run the map's `tools/pack_beast.py` and `tools/pack_speeches.py`.

`src/puzzle_picture.py SIZE SAMPLES out.png` makes the picture for the puzzle in St Mary's: him with daffodils in front of a stained glass window. It is built so that no two pieces of a 10 by 10 cut look alike; the puzzle now cuts it 5 by 5.

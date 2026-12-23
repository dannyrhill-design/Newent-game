# The Beast of Newent

- `model/beast-of-newent.glb`: the game file. Metres, feet at 0, faces +Z in Three.js, 61,000 triangles, 62 bones.
- `src/`: the Python that makes it. It needs bpy 5.3, scipy, scikit-image, pillow and xatlas in a virtual environment at `beast/.venv`. From this folder run `bash all.sh 2048`, then `.venv/bin/python src/export.py`. The Blender file lands in `work/` and the game file in `out/`.
- `page/index.html`: the viewer page. It expects the files in `model/` beside it.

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

`wave_stand` starts and ends exactly on the first frame of `idle_stand`. `walk_wave` is three cycles of `walk_upright` with one wave of the right hand, and starts and ends exactly on the first frame of `walk_upright`: switch when `walk_upright` loops, or cross-fade at the same point in the step (walk time modulo 1.3 s). Play it once for one wave, or loop it to keep waving. Cross-fade 0.2 to 0.3 s between all other movements.

The wings open and close gently in `idle_stand`, `walk_upright`, `wave_stand` and `walk_wave`, and very slightly in `idle_fours`. The flap is part of each movement, so the game does nothing extra.

Bones for the game to steer: `eye.L`/`eye.R` (look at the player; the viewer page has working code), `lid.L`/`lid.R`, `jaw`, `head`, `ear.L`/`ear.R`. Three.js drops the dot, so `eye.L` becomes `eyeL`.
Textures are WebP. In Three.js nothing extra is needed to load the file. Everything was made from scratch, with no third-party models or images.

## The talking close-up (23 December 2026)

For the moment the player walks right up to him. He says "Solve the puzzles, save Newent!" and his face moves with the words.

- `model/beast-face.glb` (9.9 MB): his head and shoulders with a finer face, facing +Z, standing on the same spot as the full model (eyes about 1.96 m up). Two clips: `say_solve_the_puzzles` (5.0 s, play once) and `face_idle` (6.0 s, loop). The first and last frames of the speech are the first frame of the idle, so they join without a blend.
- `model/beast-solve-the-puzzles.mp3` (5.0 s, mono, 48 kHz): the voice. Start it at time 0 of the clip. First word begins at 0.75 s, "save" at 2.23 s, last word ends at 3.29 s; he grins and winks until about 4.3 s, then settles.
- View used for the eyes: camera at (0, 1.88, 1.62) looking at (0, 1.865, 0.1), 22 degrees tall. His eyes are aimed at that camera inside the clip, so do not run the eye-following code here.
- Light used on the 3D page: ACES tone mapping at 1.25, a room environment at 0.28, a warm spotlight from the upper left with shadows, a weak cool one on the right, two cool ones behind. See `meet`, `setStage` and `stepFace` in `page/index.html`. Set `alphaToCoverage = true` on the hair material for soft edges, and take the clip's time from the sound's clock so they never drift.
- Voice credit: speech made with Kokoro-82M (Apache License 2.0), voice `bm_fable`, then reshaped into the Beast's voice for this project. It is a synthetic voice, not a recording of a person.

Rebuild: `all.sh 2048` first (it makes the sculpt), then `face.sh 2048`. The face shapes, mouth positions and acting are in `src/face.py`. The voice is made by `voice/speak.py`, which needs kokoro-onnx, onnx, pyworld, soundfile and scipy, and the two model files named at its top; it writes `sounds.json`, the time of every sound, which `src/face.py` reads from `voice/`.

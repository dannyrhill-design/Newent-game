# The Beast of Newent

- `model/beast-of-newent.glb`: the game file. Metres, feet at 0, faces +Z in Three.js, 61,000 triangles, 62 bones.
- `src/`: the Python that makes it. It needs bpy 5.3, scipy, scikit-image, pillow and xatlas in a virtual environment at `beast/.venv`. From this folder run `bash all.sh 2048`, then `.venv/bin/python src/export.py`. The Blender file lands in `work/` and the game file in `out/`.
- `page/index.html`: the viewer page. It expects the `.glb` beside it.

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

Bones for the game to steer: `eye.L`/`eye.R` (look at the player; the viewer page has working code), `lid.L`/`lid.R`, `jaw`, `head`, `ear.L`/`ear.R`. Three.js drops the dot, so `eye.L` becomes `eyeL`.
Textures are WebP. In Three.js nothing extra is needed to load the file. Everything was made from scratch, with no third-party models or images.

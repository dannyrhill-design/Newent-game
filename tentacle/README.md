# The lake monster's tentacle

- `model/lake-tentacle.glb` (3.5 MB): 60,000 triangles, textures up to 1024 x 2048.
- `model/lake-tentacle-far.glb` (0.8 MB): 4,700 triangles, same bones and movements, for distance.
- `src/`: the Python that makes both. `bash all.sh` writes the game files to `out/` and Blender files to `work/`, which are not kept here.

Metres, Y up. The origin is on the centre line at the water surface; suckers face +Z. The arm is 13 m along its spine, 9.2 m above the water and 3.8 m below, about 1.3 m thick at the water line. 30 bones, 4 weights a vertex, WebP textures, no Draco or meshopt. Up and down travel is inside the movements, so the object never moves. Turn off frustum culling, or give it a bounding sphere of 10 m.

| Movement | Seconds | Loops | What happens |
|---|---|---|---|
| peek | 7.0 | no | Only about 2 m of the tip shows. Breaks the surface at 1.5 s, gone at 5.5 s |
| rise | 4.0 | no | Curled tip breaks the surface at 1.5 s, ends 6.9 m tall |
| sway | 8.0 | yes | 6.9 to 7.6 m tall, up to 2.8 m from the centre |
| slap | 5.2 | no | Rears back, hits the water along +Z at 2.1 s, lies on it until 2.9 s, lifts again. Contact runs from about 3 m to 8 m in front |
| sink | 3.6 | no | Last of the tip goes under at 2.6 s |

`rise`, `slap` and `sway` end on the first frame of `sway`; `slap` and `sink` start there. So start those two when `sway` wraps round, or cross-fade for 0.3 s. `peek` and `rise` start, and `peek` and `sink` end, with everything under water.

# The hidden finds round the lake

Eleven objects to come across among the trees: Michelangelo's David and the Venus de Milo at the size of the real statues, four smaller statues, three bird baths and two ruined pergolas. Each is its own file, so any of them can become a secret or a puzzle goal. The plinths have a blank sunk panel on the front, ready for an inscription or a clue.

`model/<name>.glb` is the close-up version and `model/<name>-far.glb` the one to show from a distance (about a tenth of the triangles, 512 px textures).

- Y up, metres, origin on the ground at the middle of the base, front facing +Z.
- Textures are WebP inside the file: colour, normal, and shade + roughness in one picture. No Draco or meshopt, so Three.js's `GLTFLoader` needs nothing extra.
- What the player bumps into is in the main mesh's `userData.solid`: `box` with size [x, height, z]; `cylinder` with radius and height; or `posts`, a list of [x, z] places sharing one radius and height, so the pergolas can be walked through. The temple also has `userData.floor`, its two round steps.
- The bird baths have a separate `water` mesh. The gnome's lantern panes glow by themselves; a small warm light at about (-0.1, 0.25, 0.05) makes them light the ground.

The height includes 15 cm that goes below ground, so that nothing floats on a sloping bank (not on the gnome).

| File | Width × height × depth (m) | Triangles near | Far | MB near + far |
|---|---|---|---|---|
| `bath-classic.glb` | 0.71 × 1.09 × 0.71 | 16,088 | 1,640 | 3.0 + 0.3 |
| `bath-shell.glb` | 0.74 × 1.02 × 0.64 | 16,086 | 1,640 | 3.0 + 0.3 |
| `bath-staddle.glb` | 0.71 × 0.90 × 0.70 | 16,088 | 1,640 | 2.7 + 0.2 |
| `david.glb` | 2.31 × 6.45 × 1.81 | 110,000 | 10,998 | 8.1 + 0.7 |
| `pergola-temple.glb` | 5.44 × 4.51 × 6.88 | 30,536 | 3,519 | 5.9 + 0.6 |
| `pergola-timber.glb` | 3.61 × 2.84 × 5.71 | 30,784 | 4,600 | 5.1 + 0.6 |
| `statue-cat.glb` | 0.44 × 0.97 × 0.44 | 13,750 | 1,395 | 4.5 + 0.4 |
| `statue-gnome.glb` | 0.26 × 0.60 × 0.21 | 23,086 | 2,308 | 1.7 + 0.2 |
| `statue-nymph.glb` | 0.93 × 2.07 × 0.93 | 22,838 | 2,300 | 4.1 + 0.4 |
| `statue-veiled.glb` | 2.11 × 2.44 × 2.11 | 25,655 | 2,585 | 4.8 + 0.6 |
| `venus.glb` | 0.87 × 3.12 × 0.85 | 80,000 | 8,000 | 6.0 + 0.6 |

## Where they come from, and what must be credited

| Object | Source | Licence |
|---|---|---|
| `david` | [David (Michelangelo).stl](https://commons.wikimedia.org/wiki/File:David_(Michelangelo).stl), full scan by Scan the World, 1.2 million triangles | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/): **credit needed**, and our version is under the same licence |
| `venus` | [Scan the World - Venus de Milo.stl](https://commons.wikimedia.org/wiki/File:Scan_the_World_-_Venus_de_Milo.stl), full scan by Scan the World, 607,000 triangles | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/): **credit needed**, and our version is under the same licence |
| `statue-nymph` | [Three D Scans](https://threedscans.com), prepared by Keijiro Takahashi ([ThreeDScans](https://github.com/keijiro/ThreeDScans)) | No copyright; credit is a courtesy |
| `statue-veiled`, `statue-cat`, `statue-gnome` | Poly Haven: `gothic_statue`, `concrete_cat_statue`, `garden_gnome` | CC0 |
| `bath-*`, `pergola-*` | Modelled for this project in Blender | Surface textures and leaves from Poly Haven, CC0 |

Credit line for `credits.html`: *David and Venus de Milo: 3D scans by Scan the World, via Wikimedia Commons, CC BY-SA 4.0; thinned, set on plinths and weathered for this map, and shared under the same licence.*

David is 5.17 m, the height of the original, on a 1.15 m plinth. The Venus is 2.04 m, also the original's, on a 0.95 m plinth.

## Making them again

Python 3.13 with bpy 5.3, numpy, scipy, pillow, trimesh, fast-simplification and xatlas. The scans and textures are not kept here because of their size:

- `SCANS`: a folder with `david.stl` and `venus.stl`, from the two pages above.
- `TEXTURES`: Poly Haven's 2k `marble_rock_01`, `rock_01`, `rock_pitted_mossy`, `worn_rock_natural_01`, `moss_wood`, `rough_wood` and `bark_willow`, each as `<name>/2k/`.
- `ART`: Poly Haven's 2k models `gothic_statue`, `concrete_cat_statue`, `garden_gnome`, and `Nymph` from the ThreeDScans repository.
- `LEAVES`: Poly Haven's `shrub_03` model.

Then, from `src/`: `python scans.py david` or `venus`; `python others.py veiled`, `nymph`, `cat` or `gnome`; `python baths.py classic`, `shell` or `staddle`; `python pergolas.py timber` or `temple`. Files land in `model/`, or in `OUT` if you set it. `python table.py ../model` prints the table above.

How it works: `kit.py` thins each very detailed shape, then copies its fine carving into a normal map in Blender, together with weathering worked out from the shape itself. Dirt gathers in folds, rain leaves streaks, and moss sits on the tops.

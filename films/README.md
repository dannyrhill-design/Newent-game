# The catacombs' ending films

Two films made in Blender 5.3 for the Newent Catacombs: `triumph` (4:50, `src/triumph.py`) and `failure` (0:48, `src/failure.py`),
rendered at 2560 x 1440 and 30 pictures a second in Blender's quick light (EEVEE). They use the trailer's town, models and `work`
folder (see `trailer/README.md`), found through `TRAILER_WORK`.

1. `python trailer/src/build_town.py`, then `python films/src/build_newent.py`: Newent corrupted, with the crater and every building that breaks (`work/newent.blend`).
2. `python films/src/blood.py run 100` and `blood.py column 60`: the blood, as a real liquid (`work/blood/`). More cells is finer; without a number it takes those for the finished film.
3. Copy the Forsaken to `work/forsaken.blend` (or `forsaken-rough.blend`) and the game's rooms to `work/rooms/<name>.glb`. Until a room is there a plain one stands in.
4. `python films/src/look.py triumph "12 the:144"` makes a still: part of a shot's name, then the second of the film.

Needs `bpy`, numpy, scipy. Every scene keeps the film's own clock: frame 1 is 0:00, 24 a second. `kit.py` scenes, cameras and breaking;
`newent.py` the town; `fire.py` flames, smoke and thrown fire; `giant.py` the Forsaken at 30 m; `statues.py` gold and crumbling;
`room.py` the starting room and vials; `liquid.py` shows the baked blood; `mantafix.py` mends the liquid solver in the `bpy` package.

## The finished films

5. `python films/src/sound.py triumph` and `failure`: effects and mix. `python films/src/final.py <folder>`: the shots as .blend files that need nothing else. `python films/pack.py <folder>`: everything else the rendering computer needs, with captions and `films.json`.
6. On a computer with a graphics card: `render.bat`. It makes the blood, renders and joins, and goes on where it stopped. The films land in `film-2560/`.

The scenes count 24 frames to the second; `render.py` makes 30 pictures a second by stopping between two of them, and the blood is
baked at 30. Keep `render.fps` at 24 in the .blend files: breaking stone and fire read the clock through it. The shot being rendered
has to be the window's scene, or Blender resets its clock and nothing moves.

## The lake ending's sound (`src/lake`)
`node src/lake/music.mjs music.f32` plays the game's own ending music into a file; `python src/lake/sound.py music.f32 camera.json <folder>` adds wind, water, birds, church bell and fireworks and writes `lake-sound.wav` (82 s) and `shells.json`, the fireworks' times and places that the picture must follow.

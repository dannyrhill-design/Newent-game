# The birds of prey ending as a film

90.5 seconds, 2560 x 1440, 30 a second, photorealistic but not ray traced (Blender's EEVEE; Danny, 27 December 2026):
first a good look at the train at Culver Street Station and its lap of the town, then the birds, the sun and Newent as
it should be.

| File | What it makes |
| --- | --- |
| `src/film.py` | The clock: every shot, every line of the narration |
| `src/train.py` | Shots 1 to 8: the game's train and station with living skin, eyes and teeth. `line.py` is its railway, `building.py` the eagle |
| `src/fine_birds.py`, `src/sky_parts.py` | The game's birds, sixteen times as fine, and `birds-sky.blend` |
| `render/sky.py` | Shots 9 to 12, made out of the trailer's `cinematic-town-sun.blend` while rendering |
| `src/music.py`, `src/sound.py` | The music, and the whole soundtrack |
| `src/peek.py` | Single pictures in the quick light |
| `render/render.py`, `render.bat` | Renders on the graphics card, goes on where it was stopped, joins the film in three sizes |

## Making it

Python with `bpy` 5.3, `numpy`, `scipy`, `soundfile`, `fast-simplification`. Set `BIRDS_WORK` to a folder with `train.glb`,
`station.glb`, `railway.glb`, `railway-path.json` (`map/tools/export-train.html`), `eagle.glb`, `eagle.json`
(`map/tools/export-eagle.html`), `raptors.glb` (`areas/`), and `n0.mp3` to `n7.mp3`, the lines of
`map/public/sounds/narration-birds.json` in their order. `CINEMA_WORK`, `TRAILER_WORK` and `FORSAKEN` are those of `cinematic/`.

1. `python src/train.py birds-train.blend`. With `-` for the file it makes single pictures: `python src/train.py - /tmp/b 640 10 3@5.8`.
2. `python src/fine_birds.py KIND` for `eagle`, `kite`, `buzzard`, `peregrine` and `goshawk`; `python src/sky_parts.py birds-sky.blend`.
3. `VSCO=... python src/music.py $BIRDS_WORK/music.wav`, then `python src/sound.py birds-ending-sound.wav`.
4. Put the two `.blend` files, the sound and everything in `render/` into a folder beside `cinematic-trailer`, whose
   `cinematic-town-sun.blend` is needed. Then `render.bat`.

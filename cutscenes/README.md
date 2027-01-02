# The game's cut scenes as films

The Beast's lines, the five bouquets coming back to life, and the opening, rendered beforehand at the highest
quality: photorealistic but not ray traced (Blender's EEVEE; Danny, 27 December 2026), 2560 x 1440, 30 a second. The
pictures the opening borrows from the trailer are ray traced. `render.bat --cycles` makes ray traced pictures of the rest,
which take many times longer, in a folder of their own.

| File | What it makes |
| --- | --- |
| `src/flowers.mjs`, `src/flowers.py` | The five lobbies. The flowers are the game's own (`map/src/build/posy.js`), three times as fine |
| `src/beast.py` | The Beast from his sculpture, every hair a hair, moving as in the game (`beast/src/acting.py`) |
| `render/dream.py` | The opening's first last shot, in Blender; no longer used since 1 January 2027 |
| `src/rough.py` | Cuts the opening out of the trailer's finished film: the old, the current, then backwards into the globe |
| `render/films.py` | Which pictures of the cinematic trailer the opening borrows |
| `src/tell.py`, `src/sound.py` | The narrator's new lines; the opening's soundtrack |
| `render/render.py`, `render.bat` | Renders on the graphics card, goes on where it was stopped, joins the films in three sizes |

## Making them

Python with `bpy` 5.3, `numpy`, `scipy`, `Pillow`, `soundfile`; for the voice `kokoro-onnx` and `onnx`.

1. `beast/all.sh 2048` and `beast/face.sh 2048`; `node src/flowers.mjs work/flowers`.
2. `python src/flowers.py flowers.blend` and `python src/beast.py beast.blend`. With `-` in place of the file they make
   single pictures: `python src/flowers.py - pic- 640 20 rose@5.2`.
3. `python src/tell.py MODELS work/snd`, then `python src/sound.py TRAILER_SOUND work/snd opening.wav`.
4. Put the two `.blend` files, everything in `render/`, `lines.json` (`LINES` of `beast.py`) and a folder `sound` with
   `opening.wav` and the Beast's `.mp3` lines together, beside the folder of the cinematic trailer, whose rendered
   pictures and `cinematic-town-dome.blend` are needed. Then `render.bat`.

The flower films are silent, because the game plays its own sound to them.

## In the game

`map/src/reels.js` plays them. Put the finished files where `base` in `map/public/films/films.json` says, and name them in
its `films`: `opening`, `sunflower`, `carnation`, `rose`, `tulip`, `daffodil`, `beast-puzzles-are-open`, `beast-where-market` and
so on, each as `NAME-1440.mp4`, `-1080` and `-720`. Until then the list is empty and the game shows its own scenes.

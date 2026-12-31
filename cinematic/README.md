# The Newent Horror: the cinematic trailer

A film of 2 minutes 12 seconds in 2K (2560 x 1440) at 30 frames a second, every frame path traced in Blender (Cycles).
It is a second trailer; the first, three minutes long, is in `../trailer/` and lends this one the town, the puzzles and
the glass globe.

## Render it

Put `render.py`, `render.bat`, `cinematic-sound.wav` and all the `cinematic-*.blend` files in one folder and start
`render.bat`. It uses the graphics card, can be stopped at any time and goes on where it left off, and joins the film
with FFmpeg once every frame is there. A moving try-out:

    render.bat --width 960 --step 3 --samples 48 --noise 0.08

## Remake the files

Python with `bpy` 5.3, `numpy`, `scipy`, `Pillow`, `soundfile`. Three places are read from the environment:

- `CINEMA_WORK`: where people, faces and the like are made (not in GitHub)
- `TRAILER_WORK`: the first trailer's working folder: the town and rooms as exported from the game
- `FORSAKEN`: `forsaken.blend`, see `../forsaken/`

| File in `src/` | What it makes |
| --- | --- |
| `times.py` | The film's clock: every shot, line and word. Everything else reads its times here |
| `voices.py`, `music.py` | The narration and the Forsaken's word; the orchestral piece |
| `mix.py FOLDER OUT.wav` | Sound effects, and the whole soundtrack |
| `sculpt_face.py`, `kneel.py` | The Forsaken's face, and shot 36 |
| `villagers.py all`, `townsfolk.py` | The people, with their movements, as .glb files |
| `village.py`, `fx.py`, `kit.py` | The settlement of 1027; fire, smoke, sky and sparks; shared tools |
| `ancient.py day\|night\|pit OUT.blend` | Shots 1 to 9 |
| `newent.py`, `present.py lapse\|sun\|fall\|night\|dome OUT.blend` | Shots 10 to 24 and 32 to 35: the town clean, ageing and growing |
| `rooms.py all\|title OUT.blend` | Shots 25 to 31 and 37 |

To look at single pictures without a graphics card, give `-` instead of a file:
`python present.py fall - pic/s 640 16 17@2.4` writes `pic/s17-2.4.jpg`, shot 17 at 2.4 seconds.

Scenes are written at 24 steps a second and shown at 30 pictures (Blender's time mapping), so `T(seconds)` in the code
is always a step, never a picture's number.

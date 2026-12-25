# The trailer

A three-minute film of the game, made in Blender 5.3 from the game's own town, rooms, people and puzzles. Danny asked for it
on 25 December 2026: the map, the places, the puzzles and the people, a hint of the flowers coming to life, and at the end the
map zooming out as the dome goes over the town. It is meant to be rendered at 4K.

The film itself, the Blender files and the soundtrack are too big for GitHub. They are in the project's files, in `trailer/`.

## Rendering it

The shots are in four Blender files: `newent-trailer-rooms.blend` (puzzles, flowers, title), `newent-trailer-pubs.blend`,
`newent-trailer-dome.blend` (the end, over the town) and `newent-trailer-town.blend` (everything else outdoors). Put them in one folder with `newent-trailer-sound.wav`, `render.py` and
`render.bat`, and run

    render.bat                               4K with the fast lighting (EEVEE)
    render.bat --engine cycles               4K with the slow, exact lighting, on the graphics card
    render.bat --width 1280 --step 2         a quick small copy
    render.bat --test                        one picture from the middle of every shot

It can be stopped at any time; the same line goes on where it left off. With FFmpeg on the PATH it joins the frames and the
sound into one film at the end. All the choices are at the top of `render.py`.

## The film

28 shots, each a scene of its own in the Blender file, named and timed in `src/shots.py`. Nothing here gives away how the game
ends: the flowers are cut off before they are whole. What the Beast and the fortune teller say is the game's.

| Time | What is seen |
|---|---|
| 0:00 | Market House at night, Church Street, St Mary's, the Shambles |
| 0:36 | The living forest, the scarecrows that move, the Onion Fayre, the ghost train |
| 1:09 | The lake and what lives in it |
| 1:23 | The George, the Black Dog, the Red Lion |
| 1:37 | The Beast, who waves, then speaks |
| 1:49 | A lobby, the fortune teller, the river crossing, the antidote, the picture, the maze |
| 2:16 | Dead flowers begin to live |
| 2:27 | Up from the market square, the glass closes over the town, the snow globe on its stand |
| 2:53 | Title |

## Making it again

1. The town. Run the game's dev server (`npx vite --port 5199 --host 127.0.0.1` in `map/`), then in `export/`
   `node boot.js` and `node boot.js 'puzzle-lab.html?id=club&q=high' 5302`. Post each script to its page with
   `curl --data-binary @town.js http://127.0.0.1:5301/run`: first `lib.js` to both, then `places.js`, `town.js` and
   `rooms.js` to 5301, and `rec.js` and the `puzzle-*.js` to 5302. Everything lands in `work/out/`. Needs Playwright.
2. The models. Copy the `.glb` files of the Beast (and his face), the tentacle, the new areas and the statues to
   `work/models/`, and the pub people to `work/models/people/`.
3. The lettering. `work/fonts/Eater.ttf` and `work/fonts/IMFell.ttf`: Eater and IM Fell English from Google Fonts (both OFL).
4. The sharp pictures, for 4K. Run `people/get-data.sh`, put the weights of Real-ESRGAN's `realesr-general-x4v3` at
   `work/hi/x4v3.pth`, then `K=4 python src/people_hi.py work/hi/people` (people at four times the size) and
   `python src/hires.py` (everything else that looked soft). Needs `onnx`, `onnxruntime`. `work/hi/swap.json` pairs the game's
   walls, floors and bark with larger ones from Poly Haven. Without this step the film still builds, with the game's pictures.
5. `python src/build_town.py`, then `python src/final.py <folder>`. `src/look.py` renders single stills.
   Needs the `bpy` package for Blender 5.3.1, numpy, scipy.
6. The sound. `python src/voices.py <Kokoro models> work/snd` speaks the narrator's lines (`TELL` at its top).
   `python src/sound.py work/snd newent-trailer-sound.wav` makes everything else; it wants the game's music previews there too,
   as 48 kHz `.wav` files under the names used in the script.

What the pieces are: `nlib.py` materials, mist and snow; `town.py` the town; `places.py` what stands in it; `cast.py` people,
rooms, recorded puzzles, flowers, talking trees; `weather.py` falling snow; `globe.py` the glass and the room round it;
`water.py` the lake and the river; `shotlib.py` cameras and lights; `sound.py` the whole soundtrack.

Larger surfaces: Poly Haven (CC0). Enlarging: Real-ESRGAN (BSD 3-Clause).

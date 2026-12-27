# The Newent Catacombs and The Triumph of the Forsaken

The game within the game: eighty rooms, seven vials of blood, one hour. This folder holds the scripts that make its pictures and bones. The game itself is in `map/src/catacombs/`, its music and voices in [`catacombs-sound/`](../catacombs-sound/).

## The way in

`map/src/below.js`: the red grave of the Vile One in the churchyard unlocks the great doorway in the Coffin Maker's. Behind it is the lift (`map/src/build/lift.js`) and its assistant, who asks: Continue Below, or Stay Above. Going below opens `catacombs.html`, a page and a script of their own, so that nothing of the town stays in memory. Coming back, the town puts you down outside the Coffin Maker's (`fromBelow`).

## How the game is put together

| File in `map/src/catacombs/` | What it does |
|---|---|
| `layout.js` | Lays out the eighty rooms in rings round the first one, with their doors and tunnels, from a number. Every game has its own. No dead ends |
| `rooms/*.js` | The 24 styles of room, the first room and the tunnels |
| `rooms/things.js`, `rooms/more.js` | About 90 pieces and groups of furniture, and what each style of room is filled up with once its own things stand (`RECIPES`) |
| `kit.js`, `shell.js` | Shapes that rooms are built from, and their walls, ceilings, doors and windows |
| `stuff.js`, `images.js` | The surfaces, most of them drawn on the graphics card when wanted; and every file there is, by name |
| `assemble.js`, `place.js` | Turn one room into what the graphics card wants, a little at a time, and give all of it back |
| `keeper.js` | Which rooms are up: the one you are in, its tunnels and what is through the doors nearest you. Others are taken down |
| `view.js` | Light, shadows and the picture |
| `solid.js`, `doings.js` | What stops you; what can be done, and what follows |
| `souls.js`, `figures.js` | The wandering souls and their clues; the statues, read once |
| `plan.js`, `save.js`, `screen.js`, `sound.js`, `films.js` | The map with its fog, the saved game, the screens, the sound, the two endings |

**The ending films** are not in the repository. `map/public/catacombs/films.json` says where they are, and can be changed on the server without building again. Until the final ones are rendered it names the drafts, `triumph-720.mp4` and `failure-720.mp4`, in `catacombs/film/` beside it; that folder is left out of git, so put them there by hand. While a film can't be had, its last words are shown instead.

## Looking at a room

In `map/`: `npx vite`, then `/catacombs-lab.html?style=banquet&n=0&q=medium`; in the console `lab.see(x, y, z, yaw, pitch)`. The first `n` of a vial's style is the one with the vial. `/catacombs.html?test&seed=3&q=low` puts the game in `window.below`: `below.go(12)` takes you to a room, `below.ending('failure')` ends it.

## Remaking the pictures and bones

    python3 pictures.py              # paintings from the Metropolitan Museum's open bucket (CC0)
    python3 artrooms.py <folder>     # the painted walls of the art rooms
    python3 bones.py                 # skulls and bones, from BodyParts3D (CC BY 4.0)

## Measured, 26 December 2026

The first room opens after 0.33 MB (the script is 270 KB as sent); pictures and figures come as they are wanted. The whole page, everything seen and heard, is 21 MB, 10 MB of it the music, which is streamed. After 12 rooms, memory stood where it had begun: about 40 MB of script and 50 to 80 MB of surfaces on Low.

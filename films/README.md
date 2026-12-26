# The catacombs' ending films

Two films made in Blender 5.3 for the Newent Catacombs: `triumph` (4:50, `src/triumph.py`) and `failure` (0:48, `src/failure.py`).
In progress; paused on 26 December 2026. They use the trailer's town, models and `work` folder (see `trailer/README.md`), found through `TRAILER_WORK`.

1. `python trailer/src/build_town.py`, then `python films/src/build_newent.py`: Newent corrupted, with the crater and every building that breaks (`work/newent.blend`).
2. `python films/src/blood.py run 100` and `blood.py column 60`: the blood, as a real liquid (`work/blood/`). More cells is finer: about 200 and 160 for the finished film.
3. Copy the Forsaken to `work/forsaken.blend` (or `forsaken-rough.blend`) and the game's rooms to `work/rooms/<name>.glb`. Until a room is there a plain one stands in.
4. `python films/src/look.py triumph "12 the:144"` makes a still: part of a shot's name, then the second of the film.

Needs `bpy`, numpy, scipy. Every scene keeps the film's own clock: frame 1 is 0:00, 24 a second. `kit.py` scenes, cameras and breaking;
`newent.py` the town; `fire.py` flames, smoke and thrown fire; `giant.py` the Forsaken at 30 m; `statues.py` gold and crumbling;
`room.py` the starting room and vials; `liquid.py` shows the baked blood; `mantafix.py` mends the liquid solver in the `bpy` package.

## Still to do

- Look at the shots not yet seen: 14 (all six), 16 the globe, the failure film's falling rooms. Shots 09 to 11 were hidden by houses; `TOPPLE` in `newent.py` now knocks those down, so run `build_newent.py` again and look.
- The blood column should be taller and thicker. The key light on the giant was just turned down; check it. The red sky's halo likewise.
- Put in the detailed Forsaken, the closed statue and the game's rooms.
- A script that saves the scenes to .blend files and renders them (start from `trailer/render.py`; `liquid.py` has to run in it), and the soundtrack: music and voices are in the project files, `catacombs/film-sound/`; crumbling, fire and impacts are still to be made.
- Render at 2560 x 1440, then 1440p, 1080p and 720p H.264 under 500 MB each, `films.json` and captions (`story.json` has the narration's times).

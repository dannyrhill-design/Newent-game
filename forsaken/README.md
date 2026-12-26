# The Forsaken

The figure of the Newent Catacombs, sculpted in Blender's Python (`bpy`) from a MakeHuman (CC0) body. Work in progress.

Needs the Python set-up and the MakeHuman data of `people/` (see `people/README.md`), and `npm ci` in `map/`. Results go to `work/`, which is not kept in GitHub.

1. `python src/sculpt.py body|head|robe|mantle|bone`: the sculpted parts (`mantle` also makes the hands on his shoulders).
2. `python src/film.py work/forsaken.blend 1`: the detailed figure for the films, with skeleton and the movements idle, climb, look, roar, burn, throw and laugh at 24 frames a second. Use `.06` in place of `1` for a light copy.
3. `python src/statue.py pointing` and `giving`: the statues, one closed piece in full detail (`work/*-full.npz`: `v`, `f`) and a light `.glb` with nodes `statue` and `statue-far`. Run one at a time: two together can run out of memory.
4. `node src/squeeze.mjs in.glb out.glb`: packs a `.glb` with meshopt.

To look: `python src/frames.py file.blend out.jpg roar:60:20:5:1.2` (movement, frame, side, distance, height) and `node src/view.mjs out.jpg 'file.glb;yaw=30'` (as the game draws it).

## Where it stands

- Made: both statues (40,000 triangles, far copy 6,000, about 1.35 MB each) and the detailed film figure.
- To do: view the detailed film figure (only the rough one has been looked at); more triangles in the statues' faces, which are angular within about 2 m (`swell` in `statue.py` gave the head only some 650; carving the head apart from the rest is the next thing to try); hanging cloth between the legs at the end of `climb` and start of `look`; the cloak sticks out behind when he stoops.
- Not started: the lift assistant and the wandering souls. Plan: the tools in `people/src`, `fortune.py` as the pattern for the assistant and `crowd.py` for the souls.

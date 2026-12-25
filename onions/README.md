# The onions of the life rules

Green onions give life when the player walks into them. (There were red ones that took it, until 25 December 2026; they are in the history.) `src/onions.py` grows each one as a very detailed mesh with its colours painted on, then thins and bakes it in Blender. `./all.sh` remakes them all in about a minute.

| File in `model/` | What it is | Triangles, near / far |
|---|---|---|
| `green-1`, `green-2` | A clump of green onions, up to 57 cm tall, pushing up through broken earth | 9,000 / about 1,300 |

Metres, y up in the file, standing on y = 0. `<name>-far.glb` is the light copy. Colour, normal, shade and roughness, and glow are WebP pictures inside the file.

To bring new ones into the map, from `map/`: `python3 tools/pack_finds.py --whole ../onions/model public/models/onions`. `src/shot.py out.png green-1 green-2` takes a picture of finished models.

The rules and their numbers are in `map/src/life.js`, and where onions lie is decided in `map/src/world/pickups.js`. Made for this project, with no outside material.

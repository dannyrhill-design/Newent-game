# Newent in 3D

A haunted, abandoned Newent, Gloucestershire, to explore in a web browser, and the friendly Beast who lives by its lake. Find him, solve five puzzles, and save the town.

- [**Game design document**](docs/game-design-document.md): what the game is, what is built, how it works, every asset and where it came from.
- [`map/`](map/): the town. Three.js, built with Vite. Its [README](map/README.md) covers running, testing and building it; [`map/deploy/`](map/deploy/) covers hosting it on a Proxmox server.
- [`map/map-extracts/`](map/map-extracts/): the open map data the town is made from, with the scripts that downloaded it.
- [`beast/`](beast/): the Beast of Newent. Python that builds the model in Blender, a viewer page, and the finished game file in `beast/model/`. Its [README](beast/README.md) lists the movements and speeds. He strolls round the lake in the map: `map/tools/pack_beast.py` brings in a new model.
- [`tentacle/`](tentacle/): the lake monster's tentacle. Python that builds the model in Blender, and the game files in `tentacle/model/`. Its [README](tentacle/README.md) lists the movements.
- [`statues/`](statues/): David, the Venus de Milo and the other finds hidden round the lake: the models and the Blender scripts that make them. David and the Venus are CC BY-SA 4.0; its [README](statues/README.md) has the credits.
- [`people/`](people/): the regulars of the three pubs, 28 different figures. The Blender scripts that make them; its [README](people/README.md) says who is where and how to remake them.
- [`areas/`](areas/): the abandoned Onion Fayre, the ruined birds of prey centre, the scarecrows and the ghost railway halt with its train: the models and the Blender scripts that make them. Its [README](areas/README.md) lists the names, sizes and moving parts.
- [`arcade/`](arcade/): the three arcade machines and three fruit machines in the pubs: the cabinets, and the scripts that draw their games' pictures. Its [README](arcade/README.md) says what each game is and where its code lives.
- [`onions/`](onions/): the red onions that take life and the green ones that give it: the models and the Blender script that makes them. Its [README](onions/README.md) says how.
- [`chapel/`](chapel/): the paintings inside St Mary's, a van Gogh reading of the Sistine Chapel: the scripts that paint them. Its [README](chapel/README.md) says how.
- [`portrait/`](portrait/): the portrait that shows how much life is left, from well to a bare skull, and its frame: the Blender scripts that make the pictures. Its [README](portrait/README.md) says how.
- [`shops/`](shops/): the twelve shops of the Shambles, inside and out: the Blender scripts that make them. Its [README](shops/README.md) lists them and says how to remake them.
- [`puzzles/`](puzzles/): the wolf, goat, cabbage, ferryman and boat for the river crossing puzzle: the Python that carves them. Its [README](puzzles/README.md) says how. The four table puzzles themselves are in `map/src/puzzles/`.
- [`catacombs/`](catacombs/): the Newent Catacombs, a second game inside this one: how it is put together, and the scripts that make its pictures and bones. Its [README](catacombs/README.md) says how.
- [`catacombs-sound/`](catacombs-sound/): the orchestral music and the voices of the Newent Catacombs, the game within the game: the Python that writes and plays them. Its [README](catacombs-sound/README.md) says how.
- [`ending/`](ending/): the door that rises out of the lake, the ferry bell, the ferry and its pole: the model and the Blender script that makes it. Its [README](ending/README.md) says how.
- [`wiki/`](wiki/): two wiki-style pages for the game's website, one about the game and one that tells its lore as fact. Plain files, nothing to build. Its [README](wiki/README.md) says how to change them.

## Quick start

    cd map
    npm install
    npm run dev

## Rebuilding the town data

Needs Python with numpy, Pillow and shapely. From `map/`:

    python tools/build_data.py map-extracts public/data/world.json

## Data and credits

Full sources are in [`map/public/credits.html`](map/public/credits.html). In short: © OpenStreetMap contributors and Microsoft building footprints through the Overture Maps Foundation (ODbL); contains OS data © Crown copyright and database right 2026, and Environment Agency data, under the Open Government Licence v3.0; textures and models from Poly Haven (CC0); the Beast's voice made with Kokoro-82M (Apache License 2.0).

## Licence

No licence is given for this project's own code and assets: all rights reserved. Parts made by others keep their own licences, including the David and Venus de Milo models (CC BY-SA 4.0).

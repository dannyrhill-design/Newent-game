# Newent After Dark

A walkable, abandoned Newent at night: the whole town, from the Market House and St Mary's to the lake, the old station and the estates. Three.js, built with Vite.

    npm install
    npm run dev      # work on it
    npm test         # movement, placement and flash-safety checks
    npm run build    # writes dist/

- `src/world/`: town data, ground heights, collisions, line of sight. No graphics code, so game logic can use it alone.
- `src/build/`: turns that data into buildings, streets and plants.
- `src/fx/`: materials, sky, rain, mist, lightning, sound.
- `src/world/layout.js`: the town centre, placed by hand.
- `src/world/town.js`: everything else, worked out from the mapped outlines: what each building looks like (`LOOKS`, `STREET_LOOK`), known buildings (`KNOWN`), gardens, lamps, cars, trees.
- `src/world/names.js`: real names of public buildings and shops outside the terraces; the terraces' shop names are in `layout.js`.
- `src/minimap.js`: the map in the corner (press M for the bigger one).
- `src/stream.js`: builds the town in patches around the player and throws distant ones away.
- To cover more ground: widen `SIZE` in `tools/build_data.py` and run it again.
- `tools/thin_model.mjs`, `tools/pack_models.py`: prepare 3D models.
- `tools/build_data.py`: makes `public/data/world.json` from Overture Maps extracts and terrain tiles.
- `deploy/`: files for hosting it.

Add `?q=low`, `?q=medium` or `?q=high` to the address to force a picture quality.

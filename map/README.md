# Newent After Dark

A walkable, abandoned Newent at night: the centre round the Market House and St Mary's, and the whole of the lake. Three.js, built with Vite.

    npm install
    npm run dev      # work on it
    npm test         # movement, placement and weather checks
    npm run build    # writes dist/ and squeezes the model files (see vite.config.js); the online copy may hold 256 MB and 512 files in all

- `src/world/`: town data, ground heights, collisions, line of sight. No graphics code, so game logic can use it alone.
- `src/build/`: turns that data into buildings, streets and plants.
- `src/fx/`: materials, sky, snow, mist, sound.
- `src/world/layout.js`: the town centre, placed by hand from photographs. `src/build/houses.js` draws a front from its options: `ground: 'wdb'` sets out a window, a door and a bow window, and `paint`, `trim`, `lintel`, `parapet`, `arched` and others do the rest.
- `src/world/town.js`: everything else, worked out from the mapped outlines: what each building looks like (`LOOKS`, `STREET_LOOK`), known buildings (`KNOWN`), gardens, lamps, cars, trees.
- `src/world/names.js`: real names of public buildings and shops outside the terraces; the terraces' shop names are in `layout.js`.
- `src/world/orbs.js`, `src/world/beast.js`: how the lake orbs and the friendly Beast behave (no drawing in either, so they can be tested alone). `src/fx/orbs.js` and `src/fx/beast.js` draw them.
- `src/meeting.js`: what happens when you walk up to the Beast; `src/fx/closeup.js` draws his face. What he says, with captions, is in `src/world/speeches.js`; `nextSpeech` in `main.js` picks the line.
- `src/fx/title.js`: the view before the game begins, the whole town as a model in a snow globe, and the flight down through the glass to the street. First comes a short film (`src/world/film.js` has its times): the town in daylight, the globe closing over it, the ruin coming in. `look(rot, globe)` sets how far each has got, from 0 to 1. With `?test` the film is left out unless `film` is in the address too.
- `src/fx/globe.js`, `src/fx/figure.js`: the glass wall at the edge of the town, and the warping reflection of the player in it. `physics.js` keeps everyone inside.
- `src/world/shambles.js`, `src/build/shambles.js`: the maze of lanes between Church Street and Court Lane.
- `src/world/shops.js`, `src/build/shops.js`: the twelve shops of the Shambles. The first says which house and lane each door is on; the second loads the rooms, moves what moves in them and hangs the doors. The rooms stand 420 to 640 metres up and use the pubs' `Doors` and lamps. `src/world/shopfits.json` is written by [`shops/`](../shops/README.md); `tools/pack_shops.py` and then `tools/squeeze_shops.mjs` make the files in `public/models/shops`.
- `src/vendor/meshopt_decoder.js`: opens those files (meshoptimizer, MIT licence). It is the plain JavaScript version, because WebAssembly may be blocked where the game is hosted.
- `src/world/forest.js`, `src/build/forest.js`: the living forest between the church and the lake, where the trees with faces stand and how they look. `gape` says how far a mouth is open.
- `src/world/pockets.js`, `src/build/pubs.js`, `src/fx/pub.js`: the three pubs, bigger inside than out. Their rooms stand 300 metres and more above the town; `Doors` carries the player in and out, and `fx/pub.js` lights them on their own layer. `src/world/regulars.js` lists the places where people can sit or stand.
- `src/build/patrons.js`: the customers of the pubs, one model for each, seated by `CAST` in `src/world/regulars.js`. Their files are in `public/models/people`.
- `src/world/grounds.js`, `src/world/haunts.js`, `src/build/grounds.js`, `src/fx/haunting.js`: the places that are the game's own (Onion Fayre, birds of prey centre, scarecrow fields, railway halt): what stands where, how it behaves, how it is drawn and how it sounds. A place exists only once it is named in `OPEN`, and its models are in `public/models/places`.
- `src/stick.js`: the joystick on touch screens, and `tap`, for buttons that must work while the other thumb walks. `src/player.js` uses it to walk, `src/arcade/buttons.js` for the arcade machines. A game names its buttons in `touch`.
- `src/guide.js`: helps a walker on a touch screen round what they bump into, and through a doorway they are nearly lined up with. `src/player.js` asks it which way to turn.
- `src/actions.js`: look at something, press the space bar, and it happens. Every action is one `actions.add({ id, at, does, run })` in `main.js`, and can also need, give or take things, and be done only once. The comment at the top lists it all. What the player has and has done is kept in the browser.
- `src/world/lobbies.js`, `src/build/lobbies.js`: the five puzzles' lobbies, one room hung in five colours, where the curtains that lead to them are, and the flowers' revival. `src/build/posy.js` draws the flowers, from dead (0) to in bloom (1). `src/world/maze.js` is the curtain maze. `src/trials.js` runs a puzzle from its door to winning, failing or quitting; `src/quest.js` remembers what is solved, and whether the door has risen from the lake (`all` and `risen`). `src/flowers.js`: the small flowers on the screen and the map.
- `src/world/machines.js`, `src/build/machines.js`: the arcade machine and the fruit machine in each pub. `src/arcade/` holds the games: `openArcade` plays one over the whole page until Escape, and `attract` draws the machine's screen.
- `tools/pack_finds.py`: packs `.glb` models for the game. `--whole` keeps the pictures inside the model file, as for people and places.
- `src/world/raptors.js`, `src/build/raptors.js`: the birds at the birds of prey centre, sitting, circling and diving at the player. How often they dive, how long the warning is and how near counts as a strike are in `DIVE` at the top.
- `src/life.js`: the player's life, out of 100, and what takes and gives it: time, green onions, scarecrows, birds of prey, the Beast. It is shown as a portrait (`face` in `src/ui.js`, pictures in `public/portrait`, made in `../portrait`). Every number is in `RULES` at the top. `src/build/onions.js` draws the onions; `src/world/pickups.js` decides where they lie. At nothing `ui.over` shows Game Over, and its button calls `startOver`.
- `src/collection.js`: the hidden finds the player has collected by pressing space on them (press C to look). A rule can need one with `needs: 'find-david'`. Names and lines are in `FINDS` in `src/world/lakeside.js`, pictures in `public/finds/`.
- `src/ui.js`: the front page and the collection screen. "Start over" forgets the places found and the things collected and calls `startOver` in `main.js`.
- `src/world/pickups.js`: things that lie about the town and come back elsewhere after being picked up. `scatter` finds the places by rule, so they follow the map. `src/build/tokens.js` draws the game tokens; `src/purse.js` keeps the count of tokens and gold coins.
- `src/found.js`: remembers, in the browser, which rooms the player has found, for the mini map.
- `src/world/start.js`: picks a different street to begin on each visit.
- `src/build/interiors.js`: the insides of the Circle Club and St Mary's. Rooms are filed with `physics.addRoom`, and `physics.roomAt` says which one you are in, ready for the puzzles.
- `src/build/venues.js`: Chamber 22 and Newent Library, outside and in; where they stand is `VENUES` in `layout.js`. The other venues are `src/build/inns.js` (Black Dog, Red Lion, and the George, which stands in its terrace with `enter: 'george'`) and `src/build/surgery.js` (Holts Health Centre).
- `src/build/furnish.js`: tables, chairs, bar counters, fireplaces, see-through windows and hipped roofs, for any room. `src/build/art.js`: painted signs, pictures and posters, drawn in code.
- `tools/pack_beast.py`: turns a new `beast-of-newent.glb` into the files in `public/models/beast`, and `beast-face.glb` into `public/models/beast-face`. `tools/pack_speeches.py`: brings in his voice and writes `src/world/speeches.js` (usage at the top of each file).
- `src/fx/opening.js`: the announcement as you fly into the globe, with its captions. `tools/make_opening.py` makes the recording; the words, voice, reverb and echo are at its top. The flight (`FLIGHT` in `title.js`, `DOWN` in `main.js`) lasts as long as the words.
- `src/world/moods.js`, `src/fx/score.js`, `src/fx/music.js`, `src/fx/instruments.js`: the ambient music, composed live, and the instruments that play it. `src/fx/songs.js` writes the pubs' songs, which have a beat; `ROOM_MOODS` in `moods.js` says which room has which. Inside a pub you hear only its own band and what is in the room (`close` in `audio.js`): the town and its music are shut out at the door. `moods.js` says which part of town you are in, as a blend; `score.js` holds each mood's chords and loops (start here to change the music); `music.js` holds the instruments, echo and volume. Call `sound.music.duck(true)` while someone speaks and `duck(false)` after.
- `src/fx/organ.js`: the carousel's broken organ. Call `sound.organ({ x, z }, speed)` every frame.
- `src/world/ending.js`: the end of the story: where the door, the bell and the ferry's course lie, and what happens when. `src/build/ending.js` draws the door, the bell, the ferry and the Beast's pole, `src/build/redroom.js` the Red Room, and `src/fx/ending-sounds.js` makes their sounds. Under `npm run dev` only, `?ending` begins by the jetty with everything solved.
- `src/world/finale.js`: the last scene, second by second: the flight, day into night, and which fireworks go up when. `src/fx/finale.js` draws it as a scene of its own (ground, houses, trees, lake, sky), `src/fx/flyers.js` the butterflies, hummingbirds and petals, `src/fx/fireworks.js` the sparks, `src/fx/finale-sounds.js` birds and bangs.
- `src/fx/finale-music.js`: the ending's music, written in bars counted from the first firework (`FIREWORK`, in seconds of the scene). It waits if the scene falls behind, and goes round from there on.
- `src/world/saved.js`: whether Newent has been saved. If it has, the page builds the town in bright sunshine, clean and mended: `SAVED`, `either(ruined, saved)` and `worn(r, chance)` are used wherever the two differ, and `src/build/mended.js` makes the new boards; the restored fair is a model of its own, `places/fair`. Under `npm run dev` only, `?saved` shows it.
- `src/fx/show-music.js`: music for the Onion Fair ending, the full ending and the opening: the same tune in other clothes. A scene gives the times its parts begin (`SHOWS` lists them) and the bars are fitted to them. `src/fx/show-sounds.js`: their crowds, flowers, thaw, frost and breaking glass, and the doorway and big top in the town.
- `src/world/whisperers.js`, `src/fx/whispers.js`: the whispering trees. The first picks which tree speaks and when. The second plays the voices, which `tools/make_whispers.py` makes; what they say is at the top of that file.
- `src/minimap.js`: the map in the corner (press M for the bigger one).
- `src/stream.js`: builds the town in patches around the player and throws distant ones away.
- `src/world/arrange.js`: the map is a circle, the round glass of the snow globe (`CIRCLE`: middle and radius). The survey is cut up here and put back together so that everything fits: the lake is lifted out with its banks and turned, streets that led nowhere are left out, paths are laid across the joins (`JOINS`). `piece(from, to, turn)` moves any piece of ground. `src/world/area.js` says how far a place is from the glass.
- `src/build/doors.js`: the street doors of the nine places you can enter, one style each in `STYLES`. A builder hangs one with `b.door(kind, x, y, z, w, h)`. They stand shut and open by themselves as you come near.
- `src/world/lake.js`, `src/world/lakeside.js`: the shape of the lake, and what stands and grows round it. `FINDS` lists the hidden statues, bird baths and pergolas by id, with their clearings and solid parts; `src/build/finds.js` fetches and shows them (each is a group named after its id). `tools/pack_finds.py` prepares their models.
- `src/world/deep.js`: when and where a tentacle comes up; `src/fx/tentacle.js` draws it. `src/fx/water.js`: the lake's surface and reflections.
- `src/world/street.js`: overgrown gardens and scrub, telegraph poles, things left against walls; `src/build/street.js` draws them, and the pipes, aerials and lamps on the houses.
- To cover more ground than the survey: widen `SIZE` in `tools/build_data.py` and run it again.
- `tools/thin_model.mjs`, `tools/pack_models.py`: prepare 3D models.
- `tools/build_data.py`: makes `public/data/world.json` from Overture Maps extracts and terrain tiles.
- `deploy/`: files for hosting it.

Add `?q=low`, `?q=medium`, `?q=high` or `?q=ultra` to the address to force a picture quality. Ultra holds nothing back and is meant for a strong graphics card on the local network. The levels are `QUALITY` in `src/main.js`.

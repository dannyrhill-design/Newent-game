# People for the three pubs

Twenty-eight figures, each built once and used once: nine for the Black Dog (a 1500s tavern), ten for the George Hotel (a dream-like roadhouse) and nine for the Red Lion (a modern gastropub). All are original characters in those styles, not likenesses of real people or copies of film designs.

![The Black Dog](pictures/tavern.jpg)
![The George Hotel](pictures/roadhouse.jpg)
![The Red Lion](pictures/gastro.jpg)

## Who is where

The file name is the pub's room name and the spot the figure is posed for. The spot sets the height of the seat, table or bar.

| File | Who, and what they do |
|---|---|
| `tavern-hearth-1` | Huge orc in feathers, a leather jerkin and a hide kilt, drinking from a tankard |
| `tavern-hearth-2` | Hobbit smoking a long clay pipe |
| `tavern-long-1` | Dwarf in mail with a plaited red beard, telling a story |
| `tavern-long-2` | Orc woman with dreadlocks and shoulder armour, over her cup |
| `tavern-settle` | Old hobbit nodding off by the fire |
| `tavern-keeper` | Bald, bearded landlord polishing a tankard |
| `tavern-front-1` | Hobbit lass raising her mug |
| `tavern-side-2` | Hooded stranger watching the room |
| `tavern-fireside` | Fair-haired minstrel playing a lute |
| `roadhouse-singer` | Singer in midnight-blue satin |
| `roadhouse-guitar` | Silver-haired guitarist in a pale blue dinner jacket |
| `roadhouse-keys` | Keyboard player in dark red (the keyboard itself is the room's) |
| `roadhouse-drums` | Drummer in dark glasses (the kit is the room's, the sticks are his own) |
| `roadhouse-booth-1` | Man in a cream suit whose smile goes on too long |
| `roadhouse-booth-2` | Lady on a telephone whose cord has been cut |
| `roadhouse-stool-1` | Bandaged man drinking milk through a straw |
| `roadhouse-table-1` | Man in green who weeps, then laughs |
| `roadhouse-floor` | Woman dancing slowly by herself |
| `roadhouse-barman` | Very tall barman listening for something |
| `gastro-barman` | Tattooed bartender shaking a cocktail |
| `gastro-stool-1` | Craft beer fan with a red beard |
| `gastro-stool-2` | Man with a bun scrolling his phone |
| `gastro-wall-1`, `gastro-wall-2` | A couple: one tells the story, the other laughs over her wine |
| `gastro-front` | Freelancer with headphones, laptop and coffee |
| `gastro-middle-1` | Photographing a burger instead of eating it |
| `gastro-middle-2` | Eating a salad |
| `gastro-floor` | Waiter with a tray of drinks |

## The files

`<name>.glb` is the close-up version (32,000 to 60,000 triangles, 1.2 to 2.4 MB) and `<name>-far.glb` the one for a distance (under 5,000 triangles, about 0.25 MB).

- Metres, Y up, facing +Z, origin on the floor under the hips.
- One skin and one looping movement called `loop`. Start each at its own moment.
- WebP pictures inside the file; no Draco or meshopt, so Three.js's `GLTFLoader` needs nothing extra.
- What a figure holds is in the file. So are the telephone in `roadhouse-booth-2`, the laptop and coffee in `gastro-front`, the burger board in `gastro-middle-1` and the salad in `gastro-middle-2`, which rest on the room's table. Seats, tables and bars are not.

The models are not kept in this folder, because the map carries its own copies. The commands below remake them exactly.

## Making them again

Python 3.13 and Node, about two minutes on four cores:

    pip install -r requirements.txt
    ./get-data.sh          # the CC0 bodies, clothes and hair, into work/
    ./all.sh               # every figure into out/, then a check of the finished files

One figure: `cd src && python3 make.py gastro bartender`. The names are at the bottom of `src/tavern.py`, `src/roadhouse.py` and `src/gastro.py`. A pub as a Blender file: `python3 src/blend.py tavern`. To look at them, `npm install` in `view/`, then `node shots.mjs out.jpg "$(python3 row.py tavern 0)" 3`.

| `src/` | What it does |
|---|---|
| `tavern.py`, `roadhouse.py`, `gastro.py` | The characters: body, face, clothes, props and movement |
| `common.py` | Clothes, props and gestures that several of them share |
| `figure.py`, `body.py`, `mh.py`, `look.py` | Builds a person in Blender from the MakeHuman data, dresses them and draws the face |
| `parts.py`, `paint.py` | Extra shapes (armour, hair, beards, props) and the cloth, skin and leather pictures |
| `rig.py`, `anim.py` | Skeleton, reaching hands to places, and the loops |
| `export.py` | Writes the near and far files |
| `check.py` | Reads finished files back: does the loop join up, does anything jerk |

## Where they come from

The base bodies, face shapes, skins, some hair and some clothes are from [MakeHuman](http://www.makehumancommunity.org) and its community packs, all [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), so no credit is required. The rest is modelled and painted by the scripts here.

Courtesy credit line: *Pub people made in Blender from MakeHuman (Data Collection AB, Joel Palmius, Jonas Hauquier) and community clothes and hair by Margaret Toigo, Elvaerwyn, culturalibre, RehmanPolanski, aethelraed, mindfront and wdg, all CC0.*

The data comes through the packages [`ara3d-data`](https://www.npmjs.com/package/ara3d-data) 1.4.0 and [`makehuman`](https://pypi.org/project/makehuman/) 1.3.2. `ara3d-data` also holds motion capture from Carnegie Mellon with its own terms; it is not used here.

## The fortune teller

Madame Vesper, who asks the questions at the Circle Club's table, is made with the same tools but is not a pub customer. In `people/src/`, run `python3 fortune.py`; from `map/`, pack her with `python3 tools/pack_finds.py --whole ../people/out public/models/puzzles fortune-teller`. Her four movements are `loop`, `ask`, `right` and `wrong`. `ask` goes round for as long as she speaks; the game moves her lips itself. `right` claps and `wrong` cackles, at the times in `puzzles/voice/timing.json`.

## The happy crowd

Twenty ordinary townspeople for the endings: eight women, eight men and four children, light enough to show 150 or more at once. They share one material, tops, skirts and trousers get another colour each time a person is used, and everybody has the same movements.

![The crowd round the maypole](pictures/crowd.jpg)

`src/crowd.py` dresses them and `src/crowd_moves.py` holds the movements. `all.sh` makes them too. One person: `python3 crowd.py build woman-1`, then `python3 crowd.py pack`. From `map/`, `python3 tools/pack_finds.py --whole ../people/out/crowd public/models/crowd` puts the result in the game.

Each person comes in two sizes, about 5,300 and 1,200 triangles; the first is drawn within 14 m. Bone positions for every frame of every movement are worked out as the file loads and kept in one picture that the graphics card reads, so nothing but a position is sent for each person. That makes at most 40 draw calls, twice that with shadows.

### Using it (`map/src/build/crowd.js`)

```js
const crowd = await Crowd.load(base, { max: 200, shadows: true, near: 14 }); scene.add(crowd.group);
const p = crowd.add({ who: 'child', move: 'cheer', x, y, z, face });   // face in radians, 0 looks along +Z; `yaw` is the same
crowd.fill([{ x, z, yaw, who, move, start }, ...]);
p.x = 3; p.set({ move: 'dance' });                                      // a new movement blends in over 0.3 s
crowd.walk(p, [[x, z], ...], { gait: 'run', height: (x, z) => y, then: 'cheer' });
const ring = crowd.maypole({ x, y, z, count: 12, radius: 3 });          // a list of the dancers; crowd.hand(p) is where each holds a ribbon
crowd.beat = beats;                                                     // optional: dancers, clapping and cheering keep this time
crowd.update(dt, camera);                                               // every frame, before drawing
```

`who` is a name (`woman-1` to `-8`, `man-1` to `-8`, `child-1` to `-4`), a kind (`woman`, `man`, `child`), a list of these, or nothing for whoever has been used least. A person also takes `start` (0 to 1, how far into the movement), `rate`, `size`, `top`, `low` (colours), `seed`, and `matrix` in place of a position when they have to tilt.

| Movement | |
|---|---|
| `walk`, `run`, `skip` | On the spot; `crowd.walk` moves them at the speed their feet fit, or read `p.speed` (metres a second). Only children skip; grown-ups run instead |
| `chat`, `cheer`, `clap`, `dance`, `wave`, `awe` | Standing; in `awe` they look and point up |
| `browse`, `serve`, `throw` | In front of a stall, behind it (counter about 1 m), and throwing hoops with the right hand |
| `sit` | On a bench: y is the floor, the seat 0.46 m above it |
| `ride` | Astride: x, y, z is the pole at the height of the saddle, which is what `extras.seats` on the carousel gives. They sit just behind it and hold on |
| `slide` | Sitting with legs out and arms up: y is the surface they sit on |
| `maypole-l`, `maypole-r` | Used by `crowd.maypole`: skipping with the left or right hand raised, half a metre a beat |

Moves that follow `beat` count two beats to the bar. The paths and the maypole figure are plain numbers in `map/src/world/crowd.js`, tested in `map/tests/crowd.test.js`.

## The club night (Chamber 22)

Sixteen fans of Minneapolis funk dressed for about 1985 to 1992, a bartender, a DJ and a band of three. All invented; none is a likeness of a real person. They are drawn by the same `Crowd` class from a second file, `map/public/models/crowd/club.json`, with more triangles and larger pictures than the crowd of the fair because the player stands next to them.

![The club's dance floor](pictures/club.jpg)

```js
const club = await Crowd.load(base, { file: 'club', max: 60, near: 9 }); scene.add(club.group);
club.add({ who: 'fan-3', move: 'groove', x, y, z, face }); club.beat = beats; club.update(dt, camera);
```

`who`: `fan-1` to `fan-16`, or a kind: `woman` (fan-1 to 8), `man` (9 to 16), `staff` (`bartender`, `dj`), `band` (`singer`, `guitarist`, `keytar`). Always give `who` here, or the band ends up on the dance floor. fan-7, 8, 13 and 15 always hold a drink in the right hand.

| Move | Who | Where |
|---|---|---|
| `groove`, `bounce`, `hands`, `slink`, `dance` | fans | The dance floor; they follow `beat`. The DJ has `groove` and `hands` too |
| `cheer`, `clap` | fans | Facing the band |
| `chat`, `drink`, `walk` | fans | Standing about; `walk` with `club.walk` |
| `sit` | fans | Seat 0.46 m high, hips at 0 |
| `perch` | fans | Bar stool 0.78 m high, facing a bar 1.1 m high whose edge is about 0.3 m in front |
| `lean` | fans | The bar is on their left, its edge about 0.3 m away |
| `rail` | fans | Rail 1.05 m high, 0.4 m in front |
| `serve`, `shake`, `chat`, `drink` | bartender | Behind the bar |
| `decks` | dj | Desk 1.0 m high, records about 0.4 m in front |
| `sing` / `play`, `solo` | singer / guitarist, keytar | The stage; they carry their instruments |

A move somebody does not have falls back to `chat`, or to their first move. `src/club.py` dresses them (hair, ruffles, jackets, trinkets), `src/club_moves.py` holds the movements; build and pack them like the crowd, then `python3 tools/pack_finds.py --whole ../people/out/club public/models/crowd` from `map/`.

## The catacombs' people

Both need `npm ci` in `map/` for the packing step. Results belong in `map/src/catacombs/files/characters/`.

- `python src/lift.py`, then `node ../forsaken/src/squeeze.mjs out/lift-assistant.glb ../map/src/catacombs/files/characters/lift-assistant.glb`: the lift assistant. Movements `idle` (12 s, goes round), `talk` (made to `lift.mp3` and its word times in `voices.json`: start both together; it begins and ends in the pose of `idle`) and `bow` (4 s, an arm towards the lift on her left). If the recording changes, run it again; a new word needs its lip shapes in `SPELT`.
- `python src/souls.py build soul-1` and so on to `soul-16`, `python src/souls.py pack`, then `squeeze.mjs` as above: the wandering souls. One skeleton of 26 bones and one picture for all; clips `drift` (6 s), `idle` (8 s), `talk` (6 s), all going round. Each mesh node's `extras` say who it is and `scale`, how tall that one should be drawn beside the others. In `crowd.SET`, `mouth` and `soft` say how much the face is spared when triangles are taken away: more for the face leaves holes in the clothes.

## The second fifteen (29 December 2026)

`src/locals.py` holds five more for each pub, the ones who can tell you something: a goblin, a hobbit, an elf, a wise woman and a smith; a man listening to an onion, a woman with a candle, a card player, a man in the corner and an usherette; a chef, a critic, and three more diners. `src/you.py` is the player, lying down, for the scene when life runs out, and `src/hand_out.py` takes the Forsaken's hand out of his Blender file for the same scene. Those two are packed into `map/public/models/taken/`.

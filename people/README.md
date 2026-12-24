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

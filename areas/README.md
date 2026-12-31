# Models for the new areas

Four haunted places, made for the map in `map/`. The shapes are written as Python; Blender (headless, as the `bpy` package) thins the detailed carvings, bakes their carving and paint into pictures, and drapes the marquee and the scarecrows' clothes with its cloth simulation. `./all.sh` remakes everything.

| File in `model/` | Holds |
|---|---|
| `fayre.glb` | The abandoned Onion Fayre: carousel, arch, giant onion, three stalls, fallen marquee, helter-skelter, showman's wagon and small things |
| `fair.glb` | The same fair put right, by the same names and sizes, with a circus big top, a maypole, a big wheel, swing boats and a marquee that stands |
| `mews.glb` | The ruined birds of prey centre: five owls, perches, aviaries, a hut to walk into, benches, sign |
| `raptors.glb` | Six birds of prey, to sit or fly: kestrel, peregrine, goshawk, buzzard, red kite, golden eagle |
| `halt.glb` | Culver Street Halt: platform, shelter, sign, lamp, bench, signal, track, tunnel mouth, crossing gate |
| `train.glb` | The first ghost train: `ghost-engine` and `ghost-coach`. No longer in the game, whose train is now made by code (`map/src/build/creature.js`) |
| `scarecrows.glb` | Five scarecrows, their empty pole and a crow |

Metres, y up, fronts facing +Z, standing on y = 0 (track, tunnel and train: rail top at y = 0). Every object is a named node with a lighter copy called `<name>-far`; `extras.solid` gives a simple shape to bump into. Textures are WebP, so Three.js reads the files as they are. A child name that repeats in a file (`head`, `axle-1`) is renamed by Three.js, which keeps the true name in `userData.name`.

## Moving parts

- **Carousel**: child `turn` about Y; the mounts on their poles are its children.
- **Big top**: `curtain-l` and `curtain-r` hang from their outer edges, so scale or slide them along x to open the way in, 8.9 m in front of the middle, 2.4 m wide. A red glow lies behind them. `flag` turns about Y. There is nothing inside. Ropes reach 9 m.
- **Maypole**: no ribbons on it. `maypole-ribbon` is one white metre hanging down from its tie, to colour, stretch along Y and turn to a hand. The ties are on a ring of radius 0.62 m, 5.14 m up.
- **Big wheel**: `turn` about Z; `car-1` to `car-10` are its children and need the opposite turn to hang level. **Swing boats**: `boat-1` to `boat-3` about X, up to 0.9.
- **Riders**: `extras.seats` on the restored `mount-01` to `mount-12`, on the cars and on the boats gives where people sit, in that part's own metres, y up.
- **Helter-skelter**, restored: the middle of the slide at t = 0 (top) to 1 is height h = 7.35 - 6.85 t, angle a = 1.2 - 14.77 t, radius r = 2.12 - 0.078 h, at x = r cos a, z = -r sin a.
- **Owls**: `head` about Y, up to 135 degrees each way. `lid-l` and `lid-r` under it about X, 0 open to 1.2 shut. Material `eyes` glows. Perch tops: block 1.00, bow 0.60, stump 0.72, aviaries 1.50.
- **Birds of prey**, `raptor-<kind>`: drawn flying level with the middle of the body at 0. `body` holds `head`, `tail`, `folded` (shown when sitting) and `wing-l`, `wing-r`, each with a `tip-`; `legs` hang beside it. To seat one, tip `body` back 57 degrees, lift it 0.22 of the bird's length, turn `head` forward again, hide the wings and show `folded`. `-air` and `-sat` are the light copies for far off. Life size; the map draws them a quarter larger.
- **Engine**, running towards +Z: `axle-1` to `axle-3` turn about X by a = distance / 0.705. The rods stay level: `rod-l` at y = 0.705 + 0.305 cos a, z = 0.305 sin a; `rod-r` at y = 0.705 - 0.305 sin a, z = 0.305 cos a.
- **Coach**: `bogie-1`, `bogie-2`, each with two axles, wheel radius 0.50. Show `ghosts-a` or `ghosts-b`: the same passengers, looking elsewhere. 12.6 m behind the engine, centre to centre.
- **Signal**: `arm` about Z, 0.8 drops it. **Crossing gate**: `gate` about Y.
- **Scarecrows**: `scarecrow-1` to `-5` each hold a `-near` and a `-far` mesh on one skeleton. Bones and clips end in the figure's number: `head-1`, and the held poses `cross-1`, `stand-1`, `reach-1`, `stoop-1`, `peer-1`. In `cross` the toes hang 10 cm up, to go in front of `scarecrow-pole` (bar at 1.52).
- **Crow**: clips `loop` (perched, looking about) and `fly` (one wingbeat, 0.56 s).

## Scripts in `src/`

`lib.py` shapes, shade and the game file; `surfaces.py` textures; `sculpt.py` carving and baking; `fayre.py` and `rides.py`; `fair.py`, which runs the same code with `lib.NEW` set and clean surfaces; `mews.py` and `owls.py`; `raptors.py`; `halt.py`; `scarecrows.py` with `heads.py`, `clothes.py` and `crow.py`. They also use `statues/src/kit.py` and `tentacle/src/sdf.py`. A script given names makes only those: `python fayre.py carousel`.

## Real and invented

The timetable's last train, 13 July 1959, is the true closing date of Newent's railway, and the tunnel's 1885 is the year the line opened. The halt, the birds of prey centre as drawn here, the fair's names and all the signs are invented.

## Credits

Brick, concrete and slate from Poly Haven (CC0). Lettering: Rye, Sancreek, Smokum, Cabin and IM Fell English (SIL Open Font Licence). Everything else was made for this project.

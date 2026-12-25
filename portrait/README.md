# The portrait that shows how much life is left

One head in eleven stages, from well (100 life) down to a bare skull (0), and the frame it hangs in. The game shows them at the top left instead of a life bar, and fades from one stage into the next.

`./all.sh` remakes the lot in about eight minutes. Run `../people/get-data.sh` first: the head starts from the same data as the pub customers.

| File in `src/` | What it does |
|---|---|
| `face.py` | Builds the head and renders the stages you name: `python src/face.py 100 50 0`. Skin, dried flesh and skull are separate layers. As life falls the skin sinks onto the bone and is eaten away, then the flesh. When each thing happens is in the `curve(gone, ...)` lines, where `gone` runs from 0 (well) to 1 (nothing left) |
| `frame.py` | The gilt frame, with an onion on top |
| `sheet.py` | Lays the eleven faces side by side and writes `faces.webp` and `frame.webp` to `../map/public/portrait/`, under 100 KB together |

If the number or order of the stages changes, change `show` in `map/src/ui.js` and the `1100%` in `#life s, #life u` in `map/src/style.css`.

## Where it comes from

- The head, skin, eyes and hair: [MakeHuman](http://www.makehumancommunity.org), CC0. See [`people/README.md`](../people/README.md). It is nobody in particular.
- The skull and neck bones: BodyParts3D, © The Database Center for Life Science, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), as prepared by Human Atlas and Dagno in [`@dagno/anatomy-model`](https://www.npmjs.com/package/@dagno/anatomy-model) 0.1.2. Changed here: fitted to the head, joined and coloured. **The credit must stay** in `map/public/credits.html` for as long as the portrait is used.
- The scarf, the frame, and all the decay: made for this game.

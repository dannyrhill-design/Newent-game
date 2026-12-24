"""Bring the Beast's speeches into the game: his voice files, and src/world/speeches.js with their lengths and captions.

Usage: python3 tools/pack_speeches.py ../beast

Reads beast/voice/*.json and beast/model/voice/*.mp3, which beast/voice/speak.py makes. The matching movements are in beast-face.glb: run tools/pack_beast.py for those.
"""
import base64, json, pathlib, sys

beast, here = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent
out = here / 'public/models/beast-face/voice'; out.mkdir(parents=True, exist_ok=True)
SAYS = {'open': ['puzzles-are-open'], **{k: [f'{k}-1', f'{k}-2'] for k in ('market', 'library', 'surgery', 'club', 'church')}, 'done': ['done']}
lines = []
for key, names in SAYS.items():
    rows = []
    for n in names:
        d = json.loads((beast / f'voice/{n}.json').read_text()); name = 'open' if key == 'open' else n
        (out / f'{name}.json').write_text(json.dumps({'type': 'audio/mpeg', 'data': base64.b64encode((beast / f'model/voice/{n}.mp3').read_bytes()).decode()}))
        words = [*d['words'], [round(d['sounds'][-1][1] + .6, 2), '']]
        rows.append(f"    {{ clip: 'say_{name.replace('-', '_')}', sound: '{name}.json', length: {round(d['length'], 3)}, words: {json.dumps(words, ensure_ascii=False)} }},")
    lines += [f'  {key}: [', *rows, '  ],']
(here / 'src/world/speeches.js').write_text("""/**
 * Everything the Beast says when you walk up to him. Written by tools/pack_speeches.py; change the lines in beast/voice/speak.py.
 * `open` is for the first meeting, the five places are hints to the puzzle there, `done` is for when all are solved.
 * clip: the movement in models/beast-face. sound: in models/beast-face/voice. length: seconds. words: captions as [from, text].
 */
export const SPEECHES = {
""" + '\n'.join(lines) + """
};

/** The caption `t` seconds into a speech. */
export const caption = (speech, t) => speech.words.findLast(([from]) => t >= from)?.[1] ?? '';
""")
print(len([*out.glob('*.json')]), 'voices')

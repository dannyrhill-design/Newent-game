"""Bring the Beast's speeches into the game: his voice files, and src/world/speeches.js with their lengths and captions.

Usage: python3 tools/pack_speeches.py ../beast

Reads beast/voice/*.json and beast/model/voice/*.mp3, which beast/voice/speak.py makes. The matching movements: python beast/src/bake.py lines (see there).
Writes beast/voice/lines.tsv too: every line, how long it is, and its words.
"""
import base64, json, pathlib, re, sys

beast, here = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).resolve().parent.parent
out = here / 'public/models/beast-face/voice'; out.mkdir(parents=True, exist_ok=True)
order = re.findall(r"^    '([a-z0-9-]+)':", (beast / 'voice/speak.py').read_text(encoding='utf8'), re.M)
SAYS = {'open': ['puzzles-are-open'], **{n: [n] for n in order if n not in ('solve-the-puzzles', 'puzzles-are-open', 'ask-2', 'ask-3')}}
SAYS['ask'] = ['ask', 'ask-2', 'ask-3']   # he doesn't greet you with the same words every time
for old in out.glob('*.json'):
    if old.stem not in {'open', *(n for names in SAYS.values() for n in names)}: old.unlink()
lines = []
for key, names in SAYS.items():
    rows = []
    for n in names:
        d = json.loads((beast / f'voice/{n}.json').read_text()); name = 'open' if key == 'open' else n
        (out / f'{name}.json').write_text(json.dumps({'type': 'audio/mpeg', 'data': base64.b64encode((beast / f'model/voice/{n}.mp3').read_bytes()).decode()}))
        words = [*d['words'], [round(d['sounds'][-1][1] + .6, 2), '']]
        rows.append(f"    {{ clip: 'say_{name.replace('-', '_')}', sound: '{name}.json', length: {round(d['length'], 3)}, words: {json.dumps(words, ensure_ascii=False)} }},")
    lines += [f'  {key!r}: [', *rows, '  ],']
(here / 'src/world/speeches.js').write_text("""/**
 * Everything the Beast says when you walk up to him. Written by tools/pack_speeches.py; change the lines in beast/voice/speak.py.
 * `open` is for the first meeting and `ask` for every one after it. The rest are answers, see src/answers.js: where- a puzzle
 * still to do, and `done` when there is none; find- something still to be collected; hidden- what else there is; how-are-you, before he dances.
 * clip: the movement in models/beast-face. sound: in models/beast-face/voice. length: seconds. words: captions as [from, text].
 */
export const SPEECHES = {
""" + '\n'.join(lines) + """
};

/** The caption `t` seconds into a speech. */
export const caption = (speech, t) => speech.words.findLast(([from]) => t >= from)?.[1] ?? '';
""")
print(len([*out.glob('*.json')]), 'voices')
(beast / 'voice/lines.tsv').write_text('file\tseconds\twords\n' + ''.join(f"{n}\t{json.loads((beast / f'voice/{n}.json').read_text())['length']:.2f}\t{' '.join(w for _, w in json.loads((beast / f'voice/{n}.json').read_text())['words'])}\n" for names in SAYS.values() for n in names))

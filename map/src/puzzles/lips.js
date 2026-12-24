/**
 * How Madame Vesper's mouth moves with her voice. No drawing in here.
 * Each question comes with its sounds in order, as a letter for the shape of the mouth and when it starts, in hundredths
 * of a second: 'u10 o21 d27'. puzzles/voice/speak.py writes them, from the times the voice itself was made with.
 */
const SHAPES = {
  a: { open: 0.62, part: 0.04 }, e: { open: 0.4, stretch: 0.35, part: 0.05 }, i: { open: 0.2, stretch: 0.6, part: 0.07 }, o: { open: 0.42, pucker: 0.5 }, u: { open: 0.1, pucker: 0.85 }, // vowels
  m: { press: 0.8 }, f: { tuck: 0.7 }, t: { open: 0.24, part: 0.07 }, d: { open: 0.24, part: 0.04, stretch: 0.12 }, k: { open: 0.26 }, c: { open: 0.14, pucker: 0.42, part: 0.1 }, r: { open: 0.22, pucker: 0.42 }, '-': {},
};
const FIRM = { m: 5, f: 4, u: 1.6, o: 1.3, c: 1.4 }; // shapes that must be reached, however short: lips meet for an m
export const PARTS = ['open', 'part', 'stretch', 'pucker', 'press', 'tuck'];
const soft = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

/** 'u10 o21 d27' as [{ s, from, to }], in seconds. */
export function read(text) { const l = text.split(' ').map((w) => ({ s: w[0], from: w.slice(1) / 100 })); l.forEach((q, i) => { q.to = l[i + 1]?.from ?? Infinity; }); return l; }

/** The mouth `t` seconds into a question: how much of each of PARTS. Each sound begins to show a little before it is heard, and runs into the next. */
export function mouth(sounds, t) {
  const out = Object.fromEntries(PARTS.map((p) => [p, 0])); let all = 0; if (!sounds.length || t < sounds[0].from - 0.08) return out;
  for (const { s, from, to } of sounds) {
    if (t < from - 0.08) break; if (t > to + 0.07) continue; const k = soft((t - from + 0.08) / 0.1) * soft((to + 0.07 - t) / 0.1) * (FIRM[s] || 1); all += k; for (const p in SHAPES[s]) out[p] += SHAPES[s][p] * k;
  }
  const start = soft((t - sounds[0].from + 0.08) / 0.1); for (const p of PARTS) out[p] = all ? (out[p] / all) * start : 0; return out;
}

/** How hard a stressed word is landing, 0 to 1: moves her head and brows. */
export const stress = (beats, t) => beats.reduce((m, b) => Math.max(m, soft((t - b + 0.14) / 0.14) * soft((b + 0.34 - t) / 0.34)), 0);

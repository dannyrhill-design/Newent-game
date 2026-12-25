/**
 * The house bands. Unlike the rest of the town, the pubs and the club have proper tunes with a beat:
 *
 *   george    slow dream pop, for a dance hall with red curtains
 *   blackdog  dances and lute pieces for a tavern of about 1500
 *   redlion   an easy lounge trio, for a modern gastro pub
 *   glam      club funk of about 1990, for Chamber 22
 *
 * Every song is made up on the spot from the rules below, so none is a copy of a real one
 * and none comes round twice: chords are picked, a short tune is written over them, then it
 * is arranged into verses. All of it stays in F major, like the rest of the music.
 *
 * No sound is made here. `Band.advance` returns the notes that are due, and music.js plays them.
 */
const STEPS = [0, 2, 4, 5, 7, 9, 11];
/** MIDI note for a step of the F major scale: 0 is the F below middle C, 7 the F above it. */
export const pitch = (d) => 53 + 12 * Math.floor(d / 7) + STEPS[((d % 7) + 7) % 7];

const pick = (r, list) => list[Math.floor(r() * list.length)];
/** Chords are named by the step they stand on (0 F, 1 Gm, 2 Am, 3 Bb, 4 C, 5 Dm) and built in thirds. */
const inChord = (d, root) => [0, 2, 4].includes((((d - root) % 7) + 7) % 7);
const nearest = (d, root) => { for (const o of [0, 1, -1, 2, -2]) if (inChord(d + o, root)) return d + o; return d; };
/** The chord's lowest place at or above a step. */
const above = (root, from) => root + 7 * Math.ceil((from - root) / 7);

/**
 * Write a tune, one list of [step, beat, length] for each bar. `rhythms` are bars of [beat, length].
 * The shape of the first two bars is used again over later chords, which is what makes it sound
 * like a tune rather than wandering. It ends on a note of the last chord.
 */
export function melody(r, roots, rhythms, lo, hi) {
  const feel = [pick(r, rhythms), pick(r, rhythms)], shape = feel.map((bar) => bar.map(() => pick(r, [-2, -1, -1, 0, 1, 1, 2]))), out = []; let at = Math.round((lo + hi) / 2);
  roots.forEach((root, b) => {
    const last = b === roots.length - 1, bar = last ? feel[b % 2].slice(0, 1).map(([t]) => [t, 3 - t > 1 ? 3 - t : 1]) : feel[b % 2];
    out.push(bar.map(([beat, len], i) => {
      let to = at + shape[b % 2][i] * (b % 8 > 5 ? -1 : 1); if (to > hi) to = hi - 1; if (to < lo) to = lo + 1;
      if (i === 0 || len >= 1) to = nearest(to, root); at = to; return [to, beat, len];
    }));
  });
  return out;
}

class Bar {
  constructor(beats) { this.beats = beats; this.notes = []; }
  add(voice, midi, beat, len, vel, pan = 0) { this.notes.push({ voice, midi, beat, len, vel, pan }); return this; }
}

const GEORGE = {
  verse: [[0, 5, 3, 4], [0, 2, 3, 3], [5, 3, 0, 4], [0, 0, 5, 3]], chorus: [[3, 4, 2, 5], [3, 0, 1, 4], [5, 2, 3, 4]],
  // beats of a slow four, each split in three
  sung: [[[0, 1.6], [1.67, 0.33], [2, 1.7]], [[0.67, 0.33], [1, 1], [2, 0.67], [2.67, 1.2]], [[0, 2.6]], [[0, 0.67], [0.67, 0.33], [1, 2.4]]],
};

/** Slow drums and deep bass, a shivering guitar, strings, and a far-off voice with no words. */
function george(r) {
  const bpm = 60 + r() * 10, verse = pick(r, GEORGE.verse), chorus = pick(r, GEORGE.chorus), bars = [];
  const twice = (c) => [...c, ...c], sung = melody(r, twice(verse), GEORGE.sung, 6, 12), high = melody(r, twice(chorus), GEORGE.sung, 8, 14), lick = melody(r, verse, GEORGE.sung, 2, 8);
  const part = (roots, { drums = 1, tune, lead, strings = 1, full }) => roots.forEach((root, b) => {
    const bar = new Bar(4), low = above(root, -10), mid = above(root, -2), end = b % 4 === 3; bars.push(bar);
    if (strings) for (const [i, d] of [0, 2, 4, full ? 8 : 6].entries()) bar.add('strings', pitch(mid + d), 0, 4.5, 0.34 * strings, (i - 1.5) * 0.4);
    bar.add('bass', pitch(low), 0, 1.6, 0.7).add('bass', pitch(low), 1.67, 0.33, 0.45).add('bass', pitch(end ? low + 2 : low + 4), 2, 1.5, 0.6);
    [0, 2, 4, 7, 4, 2].forEach((d, i) => bar.add('twang', pitch(mid + d), i * 0.667, 3, i ? 0.32 : 0.46, -0.35));
    if (drums) {
      bar.add('kick', 36, 0, 0.5, 0.75).add('kick', 36, 1.67, 0.5, 0.4).add('kick', 36, 2, 0.5, 0.62).add('snare', 38, 1, 1, 0.6).add('snare', 38, 3, 1, 0.66);
      for (let i = 0; i < 12; i++) bar.add('ride', 51, i / 3, 0.3, i % 3 ? 0.2 : 0.36, 0.3);
      if (end) for (const t of [3.33, 3.67]) bar.add('snare', 38, t, 0.5, 0.35);
    }
    for (const [d, t, len] of tune?.[b] || []) bar.add('croon', pitch(d), t, len, 0.6);
    for (const [d, t, len] of lead?.[b] || []) bar.add('twang', pitch(d), t, len + 2, 0.62, 0.35);
  });
  part(verse, { drums: 0, lead: lick }); part(twice(verse), { tune: sung }); part(twice(chorus), { tune: high, full: true }); part(verse, { lead: lick }); part(twice(verse), { tune: sung }); part(twice(chorus), { tune: high, full: true }); part(verse, { lead: lick, drums: 0 });
  part([0], { drums: 0, tune: [[[7, 0, 3.5]]] });
  return { bpm, bars, gap: 5 };
}

const DANCE = [[[0, 1], [1, 0.33], [1.33, 0.33], [1.67, 0.33]], [[0, 0.67], [0.67, 0.33], [1, 0.67], [1.67, 0.33]], [[0, 0.33], [0.33, 0.33], [0.67, 0.33], [1, 1]], [[0, 0.67], [0.67, 0.33], [1, 1]]];
const STATELY = [[[0, 1.5], [1.5, 0.5], [2, 1], [3, 1]], [[0, 1], [1, 1], [2, 2]], [[0, 1], [1, 0.5], [1.5, 0.5], [2, 1], [3, 1]]];

/** A leaping dance for pipe, lute and drum over a drone, or a slow piece for lute, in the old modes. */
function blackdog(r) {
  const home = pick(r, [1, 1, 5, 4]), next = home === 4 ? 3 : home - 1, bars = [], quick = r() < 0.65; // the chord a step below home is the old way to end a line
  const grounds = [[home, home, next, home], [home, next, home, home], [home, home + 2, next, home]], line = () => { const g = pick(r, grounds); return [...g, ...g]; };
  if (quick) {
    const A = line(), B = line(), tuneA = melody(r, A, DANCE, 3, 10), tuneB = melody(r, B, DANCE, 5, 12), bpm = 100 + r() * 16;
    const play = (roots, tune, { pipe, drum, lute = 1 }) => roots.forEach((root, b) => {
      const bar = new Bar(2), low = above(root, -9); bars.push(bar); if (b % 2 === 0) for (const d of [0, 4]) bar.add('drone', pitch(above(home, -8) + d), 0, 4.3, 0.36, 0.25);
      for (const [d, t, len] of tune[b]) { if (pipe) bar.add('pipe', pitch(d + 7), t, len * 0.92, 0.5, 0.3); if (lute) bar.add('lute', pitch(d), t, 1.5, pipe ? 0.34 : 0.55, -0.3); }
      bar.add('lute', pitch(low), 0, 3, 0.5, -0.3).add('lute', pitch(low + 4), 1, 2, 0.36, -0.3); if (b % 2) bar.add('lute', pitch(low + 7), 1.67, 1, 0.3, -0.3);
      if (drum) { bar.add('tabor', 45, 0, 1, 0.42).add('tabor', 45, 0.67, 0.5, 0.26).add('tabor', 45, 1, 1, 0.42).add('tabor', 45, 1.67, 0.5, 0.3); if (drum > 1) for (const t of [0.33, 1.33]) bar.add('jingle', 80, t, 0.2, 0.3, 0.45); for (const t of drum > 1 ? [0, 1] : [1]) bar.add('jingle', 80, t, 0.2, 0.4, 0.45); }
    });
    play(A, tuneA, {}); play(A, tuneA, { pipe: 1, drum: 1 }); play(B, tuneB, { pipe: 1, drum: 1 }); play(B, tuneB, { pipe: 1, drum: 2 }); play(A, tuneA, { drum: 1 }); play(B, tuneB, { pipe: 1, drum: 2 }); play(A, tuneA, { pipe: 1, drum: 2 }); play(A, tuneA, { pipe: 1, drum: 2 });
    bars.push(new Bar(4).add('lute', pitch(above(home, -9)), 0, 4, 0.5, -0.3).add('lute', pitch(home), 0.04, 4, 0.42, -0.3).add('lute', pitch(home + 4), 0.08, 4, 0.4, -0.3).add('pipe', pitch(home + 14), 0, 2.4, 0.42, 0.3).add('tabor', 45, 0, 1, 0.42));
    return { bpm, bars, gap: 4 };
  }
  const A = line(), B = line(), tuneA = melody(r, A, STATELY, 3, 10), tuneB = melody(r, B, STATELY, 5, 12);
  const play = (roots, tune, pipe) => roots.forEach((root, b) => {
    const bar = new Bar(4), low = above(root, -9); bars.push(bar);
    [[0, 0], [4, 1], [7, 2], [4, 3]].forEach(([d, t]) => bar.add('lute', pitch(low + d), t, 4, t ? 0.3 : 0.46, -0.2));
    for (const [d, t, len] of tune[b]) { bar.add('lute', pitch(d), t, 3, 0.54, -0.2); if (pipe) bar.add('pipe', pitch(d + 7), t, len * 0.96, 0.36, 0.3); if (len >= 1.5 && r() < 0.5) bar.add('lute', pitch(d + 1), t + len - 0.5, 1, 0.3, -0.2).add('lute', pitch(d), t + len - 0.25, 1, 0.28, -0.2); }
  });
  play(A, tuneA); play(A, tuneA, true); play(B, tuneB); play(B, tuneB, true); play(A, tuneA, true); bars.push(new Bar(4).add('lute', pitch(above(home, -9)), 0, 5, 0.46, -0.2).add('lute', pitch(home), 0.08, 5, 0.4, -0.2).add('lute', pitch(home + 4), 0.17, 5, 0.38, -0.2).add('lute', pitch(home + 7), 0.27, 5, 0.38, -0.2));
  return { bpm: 72 + r() * 12, bars, gap: 4 };
}

const LOUNGE = {
  chords: [[1, 4, 0, 5], [3, 2, 1, 4], [5, 1, 4, 0], [3, 4, 2, 5], [0, 3, 1, 4]],
  tune: [[[0.5, 0.5], [1, 0.75], [1.75, 0.25], [2.5, 1.2]], [[0, 0.75], [0.75, 0.75], [1.5, 1.5]], [[1, 0.5], [1.5, 0.5], [2, 0.75], [2.75, 1]], [[0, 0.5], [0.5, 1.2], [2.5, 0.5], [3, 0.9]]],
};

/** Electric piano, double bass and brushes, with a guitar that joins and leaves. Meant to be talked over. */
function redlion(r) {
  const bpm = 86 + r() * 12, one = pick(r, LOUNGE.chords), two = pick(r, LOUNGE.chords.filter((c) => c !== one)), twice = (c) => [...c, ...c], bars = [], swing = 0.06;
  const tuneA = melody(r, twice(one), LOUNGE.tune, 5, 12), tuneB = melody(r, twice(two), LOUNGE.tune, 7, 14), late = (t) => (t * 2) % 1 ? t + swing : t;
  const comps = [[[0, 1.4], [1.5, 0.4], [2.75, 1]], [[0.5, 1], [2, 1.6]], [[0, 0.6], [1.5, 2]]];
  const part = (roots, { drums = 1, guitar, keys }) => roots.forEach((root, b) => {
    const bar = new Bar(4), low = above(root, -10), mid = above(root, -1), to = above(roots[(b + 1) % roots.length], -10); bars.push(bar);
    bar.add('upright', pitch(low), 0, 1.4, 0.62).add('upright', pitch(low + 4), 1.5, 0.5, 0.42).add('upright', pitch(low + (b % 2 ? 6 : 7)), 2, 0.9, 0.5).add('upright', pitch(to + (to > low ? -1 : 1)), 3.5 + swing / 2, 0.5, 0.42);
    for (const [t, len] of pick(r, comps)) for (const [i, d] of [2, 4, 6, 8].entries()) bar.add('keys', pitch(mid + d), late(t) + i * 0.012, len + 0.8, 0.27, -0.25);
    if (drums) {
      bar.add('kick', 36, 0, 0.4, 0.42).add('kick', 36, 2.5 + swing / 2, 0.4, 0.3).add('rim', 37, 1, 0.2, 0.34, 0.1).add('rim', 37, 3, 0.2, 0.36, 0.1); if (r() < 0.3) bar.add('rim', 37, 3.75 + swing, 0.2, 0.16, 0.1);
      for (let i = 0; i < 16; i++) bar.add('brush', 42, i / 4 + (i % 2 ? swing : 0), 0.2, [0.3, 0.12, 0.22, 0.14][i % 4], 0.35);
    }
    for (const [d, t, len] of guitar?.[b] || []) bar.add('nylon', pitch(d), late(t), len + 1, 0.5, 0.3);
    for (const [d, t, len] of keys?.[b] || []) bar.add('keys', pitch(d + 7), late(t), len + 0.6, 0.34, -0.15);
  });
  part(one, { drums: 0 }); part(twice(one), { guitar: tuneA }); part(twice(two), { guitar: tuneB }); part(twice(one), {}); part(twice(two), { keys: tuneB }); part(twice(one), { guitar: tuneA }); part(one, { drums: 0 });
  const end = new Bar(4); for (const [i, d] of [0, 4, 6, 8, 9].entries()) end.add('keys', pitch(d), i * 0.09, 4, 0.34, -0.2); bars.push(end.add('upright', pitch(-7), 0, 3, 0.55));
  return { bpm, bars, gap: 3 };
}

const GLAM = {
  vamp: [[5, 5, 5, 3], [1, 1, 4, 4], [5, 5, 3, 4], [1, 1, 1, 3]], chorus: [[3, 4, 5, 5], [3, 0, 4, 5], [1, 4, 0, 3], [3, 4, 2, 5]], slow: [[0, 2, 3, 4], [3, 2, 1, 4], [0, 5, 3, 4]],
  // sixteen to the bar. x is a hit, o a softer one
  kick: ['x.....x.x.....o.', 'x..x....x.x.....', 'x.....o.x..x....', 'x...x...x...x..o'], tock: ['..o..x....x..o..', 'o..x..o...x..x..', '...x..x....x..o.', 'x..o..x..o..x.o.'],
  scratch: ['..xo..x...xo..x.', 'x.o...xox.o...xo', '....x.xo....x.xo', 'o.x.o.x.o.xxo.x.'], stab: [[[0, 0.4], [0.75, 0.3], [2.5, 0.9]], [[1.5, 0.3], [1.75, 0.3], [3.5, 0.4]], [[0, 0.3], [0.5, 0.3], [1.25, 1.2]], [[0.75, 0.3], [1.5, 1.2], [3.25, 0.5]]],
  // [sixteenth, steps above the root, length in sixteenths]
  bass: [[[0, 0, 2], [3, 0, 1], [6, 7, 1], [8, 4, 2], [11, 6, 1], [14, 7, 1.5]], [[0, 0, 3], [4, 7, 1], [7, 6, 1], [10, 0, 1.5], [12, 2, 1], [14, 4, 1.5]], [[0, 0, 1], [2, 0, 1], [5, 7, 1], [8, 0, 2], [11, 4, 1], [13, 6, 1], [15, 7, 0.8]]],
  sung: [[[0.5, 0.5], [1, 0.5], [1.5, 1.1], [3, 0.5]], [[0, 0.75], [0.75, 0.75], [1.5, 1.6]], [[0.25, 0.5], [0.75, 0.25], [1, 1.4], [2.75, 0.75]], [[0, 0.5], [0.5, 0.25], [0.75, 0.75], [2, 0.5], [2.5, 1.2]]],
  slowly: [[[0, 1.6], [1.67, 0.33], [2, 1.7]], [[0.33, 0.67], [1, 0.67], [1.67, 2]], [[0, 0.67], [0.67, 0.67], [1.33, 2.2]]],
  solo: [[[0, 0.5], [0.5, 0.25], [0.75, 0.25], [1, 1.5], [2.75, 0.25], [3, 0.9]], [[0, 1.6], [1.75, 0.25], [2, 0.5], [2.5, 0.5], [3, 1]], [[0, 0.25], [0.25, 0.25], [0.5, 0.25], [0.75, 0.75], [1.5, 0.5], [2, 1.9]]],
};

/** A club band of about 1990: drum machine, rubber bass, clipped guitar, brassy synthesisers, a high voice with no words. Now and then a slow one. */
function glam(r) {
  const twice = (c) => [...c, ...c], bars = []; if (r() < 0.22) return slowGlam(r, twice);
  const bpm = 108 + r() * 12, vamp = pick(r, GLAM.vamp), chorus = pick(r, GLAM.chorus), late = 0.03 + r() * 0.04, kick = pick(r, GLAM.kick), tock = pick(r, GLAM.tock), scratch = pick(r, GLAM.scratch), riff = pick(r, GLAM.bass), stabs = [pick(r, GLAM.stab), pick(r, GLAM.stab)];
  const verse = melody(r, twice(vamp), GLAM.sung, 6, 12), hook = melody(r, twice(chorus), GLAM.sung, 9, 15), solo = melody(r, twice(vamp), GLAM.solo, 8, 17), at = (i) => i / 4 + (i % 2 ? late : 0);
  const hits = (line, f) => [...line].forEach((h, i) => { if (h !== '.') f(at(i), h === 'x' ? 1 : 0.55, i); });
  const part = (roots, { bass = 1, guitar = 1, sung, high, stab, wide, lead, quiet }) => roots.forEach((root, b) => {
    const bar = new Bar(4), low = above(root, -12), mid = above(root, 0), end = b % 4 === 3; bars.push(bar);
    hits(kick, (t, v) => bar.add('boom', 36, t, 0.3, 0.8 * v)); hits(tock, (t, v, i) => bar.add('tock', i % 3 ? 62 : 57, t, 0.2, 0.42 * v, 0.45)); for (const t of [1, 3]) { bar.add('gate', 38, t, 0.3, 0.7); if (!quiet) bar.add('clap', 39, t, 0.2, 0.42, -0.1); }
    for (let i = 0; i < 16; i++) bar.add(i % 8 === 6 ? 'open' : 'hat', 42, at(i), 0.2, [0.4, 0.14, 0.3, 0.18][i % 4], 0.25); if (end) for (const i of [13, 14, 15]) bar.add('gate', 38, at(i), 0.2, 0.2 + 0.1 * (i - 13));
    if (bass) for (const [i, d, len] of riff) bar.add('rubber', pitch(low + d), at(i), len / 4, i ? 0.6 : 0.78);
    if (guitar) hits(scratch, (t, v) => { for (const d of [4, 6, 8]) bar.add('scratch', pitch(mid + d), t, v > 0.9 ? 0.17 : 0.1, 0.4 * v, -0.5); });
    if (stab) for (const [t, len] of stabs[b % 2]) for (const [i, d] of [0, 2, 4, 6].entries()) bar.add('brassy', pitch(mid + d), t, len, 0.5, (i - 1.5) * 0.3);
    if (wide) for (const [i, d] of [0, 2, 4].entries()) bar.add('pad', pitch(mid + d), 0, 4.6, 0.5, (i - 1) * 0.6);
    for (const [d, t, len] of sung?.[b] || []) bar.add('coo', pitch(d), t, len, 0.6, 0.05); for (const [d, t, len] of high?.[b] || []) { bar.add('coo', pitch(d), t, len, 0.56, 0.15); bar.add('coo', pitch(d - 2), t, len, 0.36, -0.4); bar.add('coo', pitch(d - 4), t, len, 0.3, 0.5); }
    for (const [d, t, len] of lead?.[b] || []) bar.add('scream', pitch(d), t, len, 0.6, 0.15);
  });
  part(vamp, { bass: 0, guitar: 0, quiet: true }); part(vamp, {}); part(twice(vamp), { sung: verse }); part(twice(chorus), { high: hook, stab: 1, wide: 1 }); part(vamp, { guitar: 0 }); part(twice(vamp), { sung: verse, stab: 1 }); part(twice(chorus), { high: hook, stab: 1, wide: 1 }); part(twice(vamp), { lead: solo, wide: 1 }); part(twice(chorus), { high: hook, stab: 1, wide: 1 });
  const end = new Bar(4).add('boom', 36, 0, 0.3, 0.9).add('gate', 38, 0, 0.3, 0.7).add('rubber', pitch(above(vamp[0], -12)), 0, 0.6, 0.8); for (const [i, d] of [0, 2, 4, 6].entries()) end.add('brassy', pitch(above(vamp[0], 0) + d), 0, 0.7, 0.6, (i - 1.5) * 0.3); bars.push(end);
  return { bpm, bars, gap: 0.5 };
}

/** The slow one: lamps down, big reverb, and the guitar at the end. */
function slowGlam(r, twice) {
  const bars = [], bpm = 63 + r() * 7, one = pick(r, GLAM.slow), two = pick(r, GLAM.slow.filter((c) => c !== one)), low = melody(r, twice(one), GLAM.slowly, 6, 12), high = melody(r, twice(two), GLAM.slowly, 9, 15), solo = melody(r, twice(two), GLAM.solo, 9, 18);
  const part = (roots, { drums = 1, sung, high: up, lead }) => roots.forEach((root, b) => {
    const bar = new Bar(4), mid = above(root, 0), deep = above(root, -12); bars.push(bar); for (const [i, d] of [0, 2, 4, 6].entries()) bar.add('pad', pitch(mid + d), 0, 4.8, 0.52, (i - 1.5) * 0.45);
    [0, 4, 7, 9, 7, 4].forEach((d, i) => bar.add('keys', pitch(mid + d), (i * 2) / 3, 1.4, i ? 0.24 : 0.34, -0.3)); bar.add('rubber', pitch(deep), 0, 1.4, 0.55).add('rubber', pitch(deep + 4), 2.67, 0.9, 0.42);
    if (drums) { bar.add('boom', 36, 0, 0.4, 0.75).add('boom', 36, 2.33, 0.4, 0.5).add('gate', 38, 1, 0.4, 0.55).add('gate', 38, 3, 0.4, 0.6); for (let i = 0; i < 12; i++) bar.add('hat', 42, i / 3, 0.2, i % 3 ? 0.16 : 0.3, 0.25); for (const t of [1.67, 3.67]) bar.add('tock', 57, t, 0.2, 0.34, 0.45); }
    for (const [d, t, len] of sung?.[b] || []) bar.add('coo', pitch(d), t, len, 0.64); for (const [d, t, len] of up?.[b] || []) { bar.add('coo', pitch(d), t, len, 0.6, 0.1); bar.add('coo', pitch(d - 2), t, len, 0.34, -0.4); } for (const [d, t, len] of lead?.[b] || []) bar.add('scream', pitch(d), t, len, 0.62, 0.15);
  });
  part(one, { drums: 0 }); part(twice(one), { sung: low }); part(twice(two), { high }); part(twice(one), { sung: low }); part(twice(two), { lead: solo }); part(one, { drums: 0, sung: low }); return { bpm, bars, gap: 2 };
}

export const SONGS = { george, blackdog, redlion, glam };
/** Voices that keep time and have no note of their own. */
export const DRUMS = new Set(['kick', 'snare', 'ride', 'tabor', 'jingle', 'rim', 'brush', 'boom', 'gate', 'clap', 'hat', 'open', 'tock']);

/** Plays one song after another while anyone is there to hear it. Coming in starts a new song. */
export class Band {
  constructor(mood, random = Math.random) { this.mood = mood; this.random = random; this.on = false; this.waiting = []; this.played = []; this.count = 0; }

  /** How many beats have gone by at `now`. It only goes forward, and waits between songs. */
  beatAt(now) { const b = this.played.findLast((x) => x.from <= now); return b ? b.count + Math.min(b.beats, (now - b.from) / b.beat) : this.played[0]?.count ?? this.count; }

  /** Notes between `start` and `until`, in seconds. */
  advance(start, until, awake) {
    if (!awake) { this.on = false; this.waiting.length = 0; return []; }
    if (!this.on) { this.on = true; this.song = SONGS[this.mood](this.random); this.bar = 0; this.next = start + 0.5; }
    if (this.next < start - 8) { this.next = start; this.waiting.length = 0; }
    while (this.next < until) {
      const s = this.song, beat = 60 / s.bpm, bar = s.bars[this.bar++], r = this.random;
      for (const n of bar.notes) this.waiting.push({ mood: this.mood, voice: n.voice, midi: n.midi, at: this.next + n.beat * beat + r() * 0.014, len: n.len * beat, vel: n.vel * (0.88 + r() * 0.24), pan: n.pan });
      this.played.push({ from: this.next, beats: bar.beats, beat, count: this.count }); this.count += bar.beats; if (this.played.length > 4) this.played.shift();
      this.next += bar.beats * beat;
      if (this.bar === s.bars.length) { this.next += s.gap; this.song = SONGS[this.mood](r); this.bar = 0; }
    }
    const due = [], later = []; for (const n of this.waiting) if (n.at >= until) later.push(n); else if (n.at >= start - 0.001) due.push(n);
    this.waiting = later; return due;
  }
}

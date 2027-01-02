import { FinaleMusic, AHEAD, BAR, CHORDS, FIRST, MELODY, TUNE, bar } from './finale-music.js';

/**
 * Music for the scenes that play by themselves: the Onion Fair ending, the full ending, and the opening. All of it is
 * the tune of the last scene (finale-music.js) in other clothes, so that they belong together.
 *
 * A scene gives its own times, `marks`, in seconds. Each stretch between two of them is filled with a whole number of
 * bars, played a little faster or slower to fit, so a scene can be made longer or shorter without touching the music.
 */
const SCALE = [0, 2, 4, 5, 7, 9, 10], THIRD = 1 / 3;
/** The note `n` steps up or down the scale of F from `midi`. */
const step = (midi, n) => { let m = midi; for (let left = Math.abs(n); left; ) { m += Math.sign(n); if (SCALE.includes(m % 12)) left--; } return m; };

/** Notes for one bar, gathered with `put(voice, beat, midi, len, vel, pan)`; all in beats, four to a bar. */
function sheet(random) { const out = [], put = (voice, beat, midi, len, vel, pan = 0) => out.push({ voice, beat, midi, len, vel: vel * (0.92 + random() * 0.16), pan }); return { out, put }; }
const chordAt = (i, last) => { const [low, ...tones] = CHORDS[last ? 'C7' : TUNE[i % 16]]; return { low, tones }; }; // every stretch ends leaning on the next

/** The tune as a jig: each beat is three quick notes, or a long and a short. */
export function jig(i) {
  const tune = MELODY[i % 16], at = (b) => tune.findLast(([from]) => from <= b + 0.01), out = [];
  for (let b = 0; b < 4; b++) {
    const [from, m] = at(b), fresh = Math.abs(from - b) < 0.6, next = b < 3 ? at(b + 1)[1] : MELODY[(i + 1) % 16][0][1], way = Math.sign(next - m) || (b % 2 ? -1 : 1);
    if (!fresh) out.push([b, step(m, -2), THIRD], [b + THIRD, step(m, -1), THIRD], [b + 2 * THIRD, m, THIRD]); // where the tune rests, the fiddle runs
    else if ((i + b) % 3 === 2) out.push([b, m, THIRD], [b + THIRD, step(m, 1), THIRD], [b + 2 * THIRD, m, THIRD]);
    else out.push([b, m, 2 * THIRD], [b + 2 * THIRD, step(m, way), THIRD]);
  }
  return out;
}

/** What each stretch sounds like: (bar of it, how many bars it has, random) to notes. */
const STYLES = {
  /** Round the maypole. `wide` is from the air. */
  dance(i, n, random, wide = false) {
    const { out, put } = sheet(random), last = i === n - 1, { low, tones } = chordAt(i, last), full = i >= 4 || wide, other = (tones.find((m) => m % 12 === (low + 7) % 12) ?? tones[0]) - 12;
    for (const [b, m, l] of jig(i)) { put('lead', b, m, l * 0.9, 0.62, 0.2); if (full) put('pipe', b, m + (m < 79 ? 12 : 0), l * 0.85, 0.46, -0.35); if (wide && b % 1 === 0) put('bell', b, m + 12, 1.5, 0.2, 0.45); }
    for (let b = 0; b < 4; b++) {
      put('upright', b, b % 2 ? other : low, 0.55, 0.6); put('tabor', b, 60, 0.3, b % 2 ? 0.5 : 0.75, -0.1);
      for (const m of tones.slice(0, 3)) { put('squeeze', b + 2 * THIRD, m, 0.26, 0.4, -0.25); put('nylon', b, m, 0.4, 0.22, 0.4); } for (let k = 0; k < 3; k++) put('jingle', b + k * THIRD, 60, 0.1, k ? 0.13 : 0.24, 0.3);
      if (b % 2) put('clap', b, 60, 0.1, 0.4, 0);
    }
    if (wide) tones.forEach((m, j) => { put('strings', 0, m, 4.3, 0.36, (j - 1.5) * 0.4); if (j % 2) put('choir', 0, m, 4.3, 0.3, (j - 2) * 0.3); });
    if (last) { put('sweep', 2, 60, 2, 0.35); [0, 1, 2, 3, 4, 5].forEach((k) => put('tabor', 2 + k * THIRD, 60, 0.2, 0.3 + k * 0.08)); }
    return out;
  },
  rise: (i, n, random) => STYLES.dance(i, n, random, true),
  /** Up to the first firework, as in the lake's ending: some daylight if there is time for it, then four bars of climbing. */
  dusk: (i, n, random) => bar(Math.max(FIRST, i - n), random),
  full: (i, n, random) => bar(i, random),
  words: (i, n, random) => bar(8 + i, random),
  /** A music box waking up. */
  flowers(i, n, random) {
    const { out, put } = sheet(random), { tones } = chordAt(i, i === n - 1), k = i / Math.max(1, n - 1);
    for (const [b, m, l] of MELODY[i % 16]) put('bell', b, m + 12, l + 1.5, 0.34 + 0.1 * k, 0.1); [0, 1, 2, 3].forEach((j) => put('glass', j + 0.5, tones[[0, 2, 1, 3][j]] + 12, 3, 0.18 + 0.1 * k, j % 2 ? 0.5 : -0.5));
    if (i) tones.slice(0, 3).forEach((m, j) => put('strings', 0, m, 4.5, 0.08 + 0.2 * k, (j - 1) * 0.5)); if (i > 1) [tones[0], tones[1], tones[2], tones[3]].forEach((m, j) => put('nylon', j, m, 2, 0.24, -0.4 + j * 0.25)); return out;
  },
  /** Sunlight over the fields: the harp and strings from the lake's daylight. */
  scarecrows(i, n, random) { const out = bar(-11 + (i % 6), random); return i < n - 1 ? out : out.filter((x) => x.voice !== 'nylon').concat(bar(-1, random).filter((x) => x.voice === 'nylon' || x.voice === 'sweep')); },
  /** Down the main street behind the band, keeping something back for the end. */
  street(i, n, random) {
    const { out, put } = sheet(random); for (let j = 0; j < 8; j++) put('snare', j / 2, 60, 0.2, j % 2 ? 0.1 : 0.2, 0.1); if (i === n - 1) put('sweep', 0, 60, 4, 0.4);
    return bar(i % 16, random).filter((x) => !/^(choir|crash|jingle|snare)$/.test(x.voice)).map((x) => ({ ...x, vel: x.vel * 0.85 })).concat(out);
  },
  /** Further and further back, everything holding its breath. Nothing rings on past the end of it. */
  globe(i, n, random) {
    const { out, put } = sheet(random), k = (i + 1) / n, up = Math.round((i / Math.max(1, n - 1)) * 5), last = i === n - 1, len = last ? 3.6 : 4.4;
    for (const [j, m] of [60, 65, 67, 72].entries()) { put('strings', 0, step(m, up), len, 0.26 + 0.24 * k, (j - 1.5) * 0.4); put('choir', 0, step(m, up), len, 0.2 + 0.24 * k, (1.5 - j) * 0.3); } put('bass', 0, 36, len, 0.5);
    for (let j = 0; j < (last ? 7 : 8); j++) put('bell', j / 2, step([72, 77, 79, 84][j % 4], up), 0.9, 0.12 + 0.14 * k, j % 2 ? 0.6 : -0.6); if (k > 0.5) for (let j = 0; j < 15; j++) put('timpani', j / 4, 36, 0.3, 0.05 + 0.2 * k * (j / 15)); if (last) put('sweep', 0, 60, 3.7, 0.7); return out;
  },
  /** For the glass alone. */
  hush: () => [],
  /** The town as it was: the tune on a pipe, out for a walk. */
  day(i, n, random) {
    const { out, put } = sheet(random), { low, tones } = chordAt(i, false);
    for (const [b, m, l] of MELODY[i % 16]) { put('pipe', b, m, l * 0.95, 0.62, 0.15); put('lead', b, m - 12, l * 0.95, 0.3, -0.3); } [low + 12, ...tones, tones[2], tones[3], tones[1]].slice(0, 8).forEach((m, j) => put('nylon', j / 2, m, 1.2, 0.42, j % 2 ? 0.45 : -0.45));
    tones.slice(0, 3).forEach((m, j) => put('strings', 0, m, 4.3, 0.24, (j - 1) * 0.5)); put('bass', 0, low, 1.8, 0.55); put('bass', 2, low, 1.8, 0.45); for (const b of [1, 3]) { put('brush', b, 60, 0.2, 0.3, 0.2); put('jingle', b, 60, 0.2, 0.14, 0.3); } return out;
  },
  /** Something closes over it. The tune goes on inside, small and far away. */
  caught(i, n, random) {
    const { out, put } = sheet(random); for (const [j, m] of [77, 81, 84, 89].entries()) { put('glass', j * 0.25, m, 8, 0.5, -0.6 + j * 0.4); put('glass', 2 + j * 0.25, step(m, 1), 6, 0.3, 0.6 - j * 0.4); }
    for (const [b, m, l] of MELODY[8 + (i % 8)]) put('bell', b, m + 12, l, 0.16 * (1 - i / (n + 1)), 0); for (const m of [46, 57, 65]) put('strings', 0, m, 4.5, 0.24, 0); return out;
  },
  /** Snow. It sinks out of tune as it goes (see `sag`). */
  decay(i, n, random) {
    const { out, put } = sheet(random), k = i / Math.max(1, n - 1), low = [38, 34, 43, 36][i % 4]; put('hum', 0, low, 5.5, 0.4 + 0.15 * k); for (const m of [[57, 62, 65], [53, 58, 62], [55, 58, 65], [52, 58, 60]][i % 4]) put('reed', 0, m, 5, 0.5 * (1 - 0.6 * k), (m - 58) / 8);
    if (i % 2 === 0) MELODY[0].slice(0, 3).forEach(([b, m]) => put('bell', b * 1.3, m, 4, 0.26 * (1 - 0.5 * k), -0.3 + b * 0.2)); put('bowed', 1, low + 24, 7, 0.4 * k + 0.1, 0.5); return out;
  },
  after(i, n, random) { const { out, put } = sheet(random); put('hum', 0, 38, 6, 0.7); return out; },
};

/** A modern fairground: the same tune over a dance beat, quicker than the rest. */
const HOOK = [[0, 0], [0.75, 2], [1.5, 1], [2, 3], [2.75, 2], [3.5, 1]];
Object.assign(STYLES, {
  /** The doors bursting open: one great crash. */
  doors(i, n, random) { const { out, put } = sheet(random); put('crash', 0, 60, 5, 0.6); put('boom', 0, 60, 0.4, 0.9); put('hey', 0.5, 60, 0.5, 0.5, 0.3); put('sweep', 0.5, 60, 1.4, 0.5); return out; },
  /** `full`: 0 at the station, 1 among the crowd, 2 from the air. */
  neon(i, n, random, full = 0) {
    const { out, put } = sheet(random), last = i === n - 1 && n > 1, { low, tones } = chordAt(i, last), root = low < 40 ? low : low - 12, break_ = full === 1 && i % 8 === 7;
    for (let b = 0; b < 4; b++) { if (!break_ || b < 2) put('kick', b, 60, 0.3, 0.95); if (b % 2) { put('clap', b, 60, 0.2, 0.7); put('snare', b, 60, 0.2, 0.26); } put('open', b + 0.5, 60, 0.2, 0.42, 0.25); for (const q of [0, 0.25, 0.75]) put('hat', b + q, 60, 0.1, q ? 0.16 : 0.24, -0.3); }
    for (let b = 0; b < 8; b++) put('rubber', b / 2 + (b % 2 ? 0 : 0.25), root + 12 + (b % 4 === 3 ? 12 : 0), 0.24, 0.62); for (const b of [0.5, 1.5, 2.5, 3.5]) for (const [j, m] of tones.slice(0, 3).entries()) put('brassy', b, m, 0.22, 0.32, (j - 1) * 0.5);
    HOOK.forEach(([b, j], k) => put('organ', b, tones[(j + (i % 2) * (k % 2)) % tones.length] + 12, 0.45, 0.42, 0.45)); if (full || i % 8 >= 4) for (const [b, m, l] of MELODY[i % 16]) { put('lead', b, m, l * 0.9, 0.62, -0.05); if (full) put('bell', b, m + 12, 1, 0.26, 0.3); if (full === 2) put('pipe', b, m + (m < 79 ? 12 : 0), l * 0.9, 0.34, -0.4); }
    if (full === 2) tones.forEach((m, j) => { put('strings', 0, m, 4.2, 0.34, (j - 1.5) * 0.4); if (j % 2) put('choir', 0, m, 4.2, 0.3, (j - 2) * 0.3); }); if (i % 8 === 0) put('crash', 0, 60, 4, 0.42, 0.2); if (i % 4 === 3) put('hey', 3, 65, 0.4, 0.4, i % 8 === 3 ? -0.4 : 0.4); if (last || i % 8 === 7) { put('sweep', 2, 60, 2, 0.36); for (let k = 0; k < 8; k++) put('snare', 2 + k / 4, 60, 0.1, 0.12 + k * 0.05); } return out;
  },
  crowd: (i, n, random) => STYLES.neon(i, n, random, 1),
  above: (i, n, random) => STYLES.neon(i, n, random, 2),
});

/** For each scene: its stretches as [the mark it begins at, how it sounds]. The last goes round until `stop`, unless the scene is `once`. `bar`: seconds to a bar, if not the usual. */
const SHOWS = {
  fair: { parts: [['dance', 'dance'], ['rise', 'rise'], ['dusk', 'dusk'], ['fireworks', 'full'], ['words', 'words']] },
  full: { parts: [['flowers', 'flowers'], ['scarecrows', 'scarecrows'], ['fair', 'dance'], ['street', 'street'], ['globe', 'globe'], ['shatter', 'hush'], ['after', 'full']] },
  birds: { parts: [['depart', 'depart'], ['gallop', 'gallop'], ['race', 'race'], ['crash', 'hush'], ['soar', 'soar'], ['dusk', 'dusk'], ['first', 'full'], ['words', 'words']] },
  journey: { parts: [['doors', 'doors'], ['station', 'neon'], ['rise', 'crowd'], ['high', 'above'], ['words', 'above']], bar: 1.875 },
  opening: { parts: [['day', 'day'], ['globe', 'caught'], ['decay', 'decay'], ['menu', 'after']], once: true, sag: true },
};
const SILENCE = 2.6; // seconds left to the breaking glass

/** The bars of a scene: { style, i, n, at, long }, and where the last part begins. */
export function plan(kind, marks) {
  const show = SHOWS[kind]; if (!show) throw new Error(`no music for ${kind}`); const all = kind === 'full' ? { ...marks, after: marks.shatter + SILENCE } : marks, bars = [], { bar: long_ = BAR } = show;
  show.parts.forEach(([name, style], k) => {
    const at = all[name]; if (!Number.isFinite(at)) throw new Error(`${kind}: the mark ${name} is missing`); const end = all[show.parts[k + 1]?.[0]]; if (end === undefined) { bars.push({ style, i: 0, n: 1, at, long: long_ }); return; }
    if (!(end > at)) throw new Error(`${kind}: ${name} must come before ${show.parts[k + 1][0]}`); const tidy = style === 'full' && Math.abs(end - at - 8 * BAR) < 5, n = tidy ? 8 : Math.max(1, Math.round((end - at) / long_)), long = (end - at) / n; // the words come with the second half of the tune, if they can
    for (let i = 0; i < n; i++) bars.push({ style, i, n, at: at + i * long, long });
  });
  return { bars, bar: long_, once: !!show.once, sag: !!show.sag };
}

const RIDE_CHORDS = [[38, 62, 65, 69], [38, 62, 65, 69], [34, 62, 65, 70], [36, 60, 64, 67], [38, 62, 65, 69], [41, 60, 65, 69], [34, 58, 62, 65], [33, 61, 64, 69]]; // D minor, and at the end of every eight bars the pull back to it
Object.assign(STYLES, {
  /** The birds of prey ending: the wheels taking up their rhythm, then going round the town in it, then nothing held back. `push`: 0, 1, 2. */
  depart(i, n, random, push = 0) {
    const { out, put } = sheet(random), [low, ...tones] = RIDE_CHORDS[i % 8], k = n > 1 ? i / (n - 1) : 1, last = i === n - 1;
    const wheels = push ? 4 : i < n / 3 ? 1 : 2, up = push === 2 ? 2 * Math.floor(i / 2) : 0; // the last part climbs a tone every two bars
    for (let b = 0; b < 4 * wheels; b++) { const strong = b % wheels === 0; put('tabor', b / wheels, 60, 0.2, (strong ? 0.6 : 0.3) * (0.55 + 0.2 * push + 0.25 * k), b % 2 ? 0.25 : -0.25); if (push) put('bowed', b / wheels, low + up + (b % 4 === 3 ? 19 : 12), 0.24, 0.32 + 0.1 * push, 0.4); }
    put('hum', 0, low + up, 4.3, 0.5); tones.forEach((m, j) => put('strings', 0, m + up - (push ? 0 : 12), 4.4, (push ? 0.26 : 0.1) + 0.14 * k + 0.05 * push, (j - 1) * 0.5)); for (let b = 0; b < 4; b++) if (push) put('upright', b, low + up, 0.5, 0.6);
    if (push) [[0, 2], [1.5, 1], [2, 2], [3, 1]].forEach(([b, j]) => put('lead', b, tones[(j + i) % 3] + up + 12, 0.9, 0.3 + 0.12 * push, 0.1)); else if (i % 2) put('bell', 0, tones[2] + 12, 4, 0.24, -0.4);
    if (push === 2) { tones.forEach((m, j) => put('choir', 0, m + up, 4.3, 0.3, (j - 1) * 0.4)); for (let b = 0; b < 8; b++) put('jingle', b / 2, 60, 0.1, 0.2, 0.3); } if (last) put('sweep', 1, 60, 3, 0.3 + 0.1 * push); return out;
  },
  gallop: (i, n, random) => STYLES.depart(i, n, random, 1),
  race: (i, n, random) => STYLES.depart(i, n, random, 2),
  /** In the air over the town. */
  soar: (i, n, random) => bar(-11 + (i % 6), random),
});

export const notes = ({ style, i, n }, random = Math.random) => STYLES[style](i, n, random);

export class ShowMusic extends FinaleMusic {
  /** `kind`: 'fair', 'full', 'birds', 'journey' or 'opening'. `marks`: when each part begins, in seconds of the scene; see SHOWS. */
  constructor(ctx, out, kind, marks, random = Math.random) { super(ctx, out, random); this.marks = marks; this.plan = plan(kind, marks); }

  start() { if (this.on) return; super.start(); this.n = null; this.next = null; this.played = []; this.count = 0; this.flat?.stop(); this.flat = null; }

  /** The bar `n`, which may be past the end of the plan: then it is one of the last part, going round. */
  bar(n) { const { bars, once, bar } = this.plan, last = bars.length - 1; return n <= last ? bars[n] : once ? null : { ...bars[last], i: n - last, at: bars[last].at + (n - last) * bar }; }

  /** Every frame, with the scene's time in seconds. It can begin anywhere in the scene. */
  update(t) {
    if (!this.on) return; const now = this.ctx.currentTime, { bars, sag } = this.plan;
    if (this.n === null) { const n = bars.findIndex((b) => b.at >= t - 0.1); this.n = n < 0 ? bars.length - 1 + Math.max(0, Math.ceil((t - bars.at(-1).at) / this.plan.bar)) : n; if (n < 0 && this.plan.once && t > bars.at(-1).at + 1) this.n = bars.length; this.next = now + Math.max(0.05, (this.bar(this.n)?.at ?? t) - t); }
    if (sag) this.sag(t, now);
    while (this.next < now + AHEAD) {
      let b = this.bar(this.n); if (!b) return; this.next = Math.max(this.next, now + 0.03); let { long } = b;
      if (this.n < bars.length) { // keep with a scene that falls behind or jumps ahead
        let late = now + b.at - t - this.next; while (late < -b.long / 2 && this.n < bars.length - 1) { late -= b.at; b = this.bar(++this.n); late += b.at; }
        if (late > b.long / 2 && this.n > 0) { if (this.played.length === 0) { this.next += late; late = 0; if (this.next >= now + AHEAD) return; } else { late -= b.at; b = this.bar(--this.n); late += b.at; } }
        long = b.long * Math.max(0.85, Math.min(1.18, 1 + late / b.long));
      }
      for (const { beat, voice, midi, len, vel, pan } of notes(b, this.random)) this.play(voice, midi, this.next + (beat * long) / 4, (len * long) / 4, vel, pan);
      this.played.push({ from: this.next, long, count: this.count }); this.count += 4; if (this.played.length > 6) this.played.shift(); this.next += long; this.n++;
    }
  }

  /** How many beats have gone by, for anyone dancing to it. The jig has three quick steps to each. */
  get beat() { const now = this.ctx.currentTime, b = this.played?.findLast((x) => x.from <= now); return b ? b.count + 4 * Math.min(1, (now - b.from) / b.long) : 0; }

  /** In the opening everything slides out of tune as the snow comes, up to a minor third. */
  sag(t, now) {
    if (!this.flat) { this.flat = this.ctx.createConstantSource(); this.flat.offset.value = 0; this.flat.connect(this.waver); this.flat.connect(this.vibrato); this.flat.start(); }
    const { decay, menu } = this.marks, k = Math.min(1, Math.max(0, (t - decay) / (menu - decay))); this.flat.offset.setTargetAtTime((-300 * k * k) / this.waver.gain.value, now, 0.2);
  }

  stop(seconds = 2) { super.stop(seconds); const { flat } = this; this.flat = null; if (flat) flat.stop(this.ctx.currentTime + seconds); }

  /** A squeeze box: two reeds not quite in tune. */
  squeeze(f, t, len, vel, out) { const g = this.swelled(t, len + 0.05, vel * 0.09, 0.15, 0.3), lid = this.filter('lowpass', 2600); lid.connect(g).connect(out); for (const d of [-9, 9]) this.tone(this.waves.reed, f, t, t + len + 0.05, lid, d); }
}

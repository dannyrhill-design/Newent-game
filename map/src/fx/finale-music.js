import { Instruments, hertz } from './instruments.js';

/**
 * The music of the ending. One tune in F major, first only hinted at while you float up in daylight, then gathering as
 * the sun goes down, and played in full from the first firework.
 *
 * It is written in bars counted from that firework: bar 0 begins at FIREWORK seconds of the scene's clock, and the
 * tune's second half, bar 8, just as the words appear. Bars before 0 are the daylight. From 0 it goes round for ever.
 */
export const BAR = 2.25, FIREWORK = 44, FIRST = -19, DUSK = -4, ROUND = 24;
export const AHEAD = 0.7; // seconds a bar is handed over before it begins, so a slow frame can't be heard

/** Each chord: its bass, then its notes in the middle of the piano. */
export const CHORDS = {
  F: [41, 60, 65, 69, 72], 'F/A': [45, 60, 65, 69, 72], 'F/C': [48, 60, 65, 69, 72], Fadd9: [41, 60, 65, 67, 69], Bb: [46, 58, 62, 65, 70], Bbmaj7: [46, 57, 62, 65, 69], Gm7: [43, 58, 62, 65, 70],
  C: [48, 60, 64, 67, 72], 'C/E': [40, 60, 64, 67, 72], C7: [36, 58, 64, 67, 72], Csus: [36, 60, 65, 67, 70], Dm: [38, 57, 62, 65, 69], Dm7: [38, 60, 62, 65, 69],
};
const DAY = ['Fadd9', 'Fadd9', 'Bbmaj7', 'Bbmaj7', 'F/A', 'Dm7', 'Bbmaj7', 'Csus', 'F', 'F/A', 'Bb', 'Dm7', 'Gm7', 'Bb', 'F/C'], GATHER = ['Gm7', 'Bb', 'Csus', 'C7'];
export const TUNE = ['F', 'C/E', 'Dm', 'Bb', 'F/A', 'Gm7', 'Bb', 'C', /* the words */ 'F', 'Bb', 'F/A', 'C', 'Dm', 'Gm7', 'F/C', 'C7', /* a breath */ 'Dm', 'Bb', 'F/A', 'C/E', 'Gm7', 'Dm', 'Bb', 'C7'];

/** The tune, bar by bar: [beat, note, beats]. */
export const MELODY = [
  [[0, 72, 1], [1, 77, 1], [2, 81, 1.5], [3.5, 79, 0.5]], [[0, 79, 1.5], [1.5, 77, 0.5], [2, 76, 1], [3, 72, 1]], [[0, 74, 1], [1, 77, 1], [2, 81, 1.5], [3.5, 82, 0.5]], [[0, 82, 1], [1, 81, 0.5], [1.5, 79, 0.5], [2, 77, 2]],
  [[0, 81, 1], [1, 84, 1], [2, 84, 1.5], [3.5, 82, 0.5]], [[0, 82, 1.5], [1.5, 81, 0.5], [2, 79, 1], [3, 77, 1]], [[0, 74, 1], [1, 77, 1], [2, 79, 1], [3, 81, 1]], [[0, 79, 3], [3, 76, 0.5], [3.5, 79, 0.5]],
  [[0, 84, 2], [2, 81, 1], [3, 84, 1]], [[0, 86, 2], [2, 82, 1], [3, 86, 1]], [[0, 84, 1.5], [1.5, 82, 0.5], [2, 81, 2]], [[0, 79, 1], [1, 81, 1], [2, 82, 1], [3, 84, 1]],
  [[0, 86, 1.5], [1.5, 84, 0.5], [2, 81, 1], [3, 77, 1]], [[0, 79, 1], [1, 81, 1], [2, 82, 1], [3, 79, 1]], [[0, 81, 1.5], [1.5, 79, 0.5], [2, 77, 1], [3, 74, 1]], [[0, 79, 2], [2, 76, 1], [3, 79, 1]],
  [[0, 77, 3], [3, 76, 1]], [[0, 74, 4]], [[0, 72, 2], [2, 77, 2]], [[0, 76, 4]], [[0, 74, 2], [2, 77, 2]], [[0, 81, 3], [3, 79, 1]], [[0, 77, 2], [2, 79, 2]], [[0, 79, 4]],
];
/** Scraps of it, heard in the daylight as if from far off: bar, then as above. */
const HINTS = { 2: [[1, 77, 1], [2, 81, 2]], 3: [[1, 79, 2.5]], 6: [[1, 77, 1], [2, 81, 1.5], [3.5, 82, 0.5]], 7: [[0, 79, 3]], 9: [[0, 72, 1], [1, 77, 1], [2, 81, 1.5], [3.5, 79, 0.5]], 10: [[0, 77, 3]], 12: [[0, 74, 1], [1, 77, 1], [2, 82, 2]], 13: [[0, 81, 1.5], [1.5, 79, 0.5], [2, 77, 2]], 14: [[0, 81, 3.5]] };

/** Everything played in bar `n`: { beat, voice, midi, len (beats), vel, pan }. `random` only shades how hard. */
export function bar(n, random = Math.random) {
  const out = [], put = (voice, beat, midi, len, vel, pan = 0) => out.push({ voice, beat, midi, len, vel: vel * (0.92 + random() * 0.16), pan });
  const chord = (tones, list) => list.forEach(([voice, vel, len = 4.3, up = 0]) => tones.forEach((m, i) => put(voice, 0, m + up, len, vel, (i - 1.5) * 0.35)));
  if (n < DUSK) { // daylight: a harp going up and down, a little more joining in every few bars
    const i = n - FIRST, k = i / 14, [low, ...t] = CHORDS[DAY[i]], run = [low + 12, t[0], t[1], t[2], t[3], t[1] + 12, t[2] + 12, t[1] + 12];
    run.forEach((m, j) => put('nylon', j / 2, m, 2.2, 0.26 + 0.16 * k + (j % 4 ? 0 : 0.06), -0.5 + j * 0.13)); if (i > 3) [t[2] + 12, t[3] + 12].forEach((m, j) => put('glass', [0.75, 2.75][j], m + (i % 2 ? 12 : 0), 5, 0.16 + 0.12 * k, j ? 0.65 : -0.65));
    t.forEach((m, j) => put('strings', 0, m, 4.5, 0.1 + 0.2 * k, (j - 1.5) * 0.4)); if (i > 1) put('bass', 0, low, 3.8, 0.3 + 0.3 * k); if (i > 7) for (const m of [t[1], t[3]]) put('choir', 0, m, 4.6, 0.14 + 0.16 * k, m === t[1] ? -0.3 : 0.3);
    for (const [b, m, l] of HINTS[i] || []) { put('pipe', b, m, l * 0.95, 0.4 + 0.12 * k, 0.15); if (i > 8) put('horn', b, m - 12, l, 0.24, -0.2); }
    return out;
  }
  if (n < 0) { // the sun goes down: everything climbs, faster and louder
    const i = n - DUSK, k = (i + 1) / 4, [low, ...tones] = CHORDS[GATHER[i]]; chord(tones, [['strings', 0.2 + 0.18 * k], ['choir', 0.14 + 0.16 * k]]); put('bass', 0, low, 4, 0.45);
    const steps = i < 2 ? 8 : 16, ladder = [...tones, ...tones.map((m) => m + 12)]; for (let j = 0; j < steps; j++) put('nylon', (j * 4) / steps, ladder[Math.floor((j / steps) * 8)], 1.2, 0.34 + 0.2 * k, -0.6 + (1.2 * j) / steps);
    [[72, 74], [74, 77], [77, 79], [79, 82]][i].forEach((m, j) => put('horn', j * 2, m - 12, 2, 0.24 + 0.24 * k, -0.2)); if (i > 1) for (let j = 0; j < 16; j++) put('timpani', j / 4, 36, 0.5, (i - 2 + j / 16) * 0.11 + 0.03);
    if (i === 3) { put('sweep', 0, 60, 4, 0.75); [72, 74, 76, 77, 79, 81, 82, 84].forEach((m, j) => put('bell', 2 + j / 4, m, 1, 0.2 + j * 0.03, -0.4 + j * 0.1)); }
    return out;
  }
  const i = n % ROUND, lap = Math.floor(n / ROUND), calm = i >= 16, words = i >= 8 && !calm, [low, ...tones] = CHORDS[TUNE[i]], tune = MELODY[i], fifth = tones[0] % 12 === low % 12 ? tones[2] : tones[0];
  chord(tones, calm ? [['strings', 0.34], ['choir', 0.3]] : [['strings', 0.46], ['choir', words ? 0.46 : 0.26]]);
  if (calm) { // room to look at the sky, with the harp back from the daylight
    [low + 12, ...tones, tones[1] + 12, tones[2] + 12, tones[1] + 12].forEach((m, j) => put('nylon', j / 2, m, 2, 0.42, -0.5 + j * 0.14)); put('bass', 0, low, 3.8, 0.5);
    for (const [b, m, l] of tune) { put(lap % 2 ? 'horn' : 'pipe', b, lap % 2 ? m - 12 : m, l * 0.97, lap % 2 ? 0.5 : 0.62, 0.1); put('bell', b, m + 12, 2, 0.13, 0.4); }
    if (i > 21) for (let j = 0; j < 8; j++) put('timpani', j / 2, 36, 0.5, 0.1 + (i - 22) * 0.1 + j * 0.012); if (i === 23) put('sweep', 0, 60, 4, 0.6);
    return out;
  }
  for (const [b, m, l] of tune) { put('horn', b, m - 12, l * 0.96, 0.85, -0.2); put('lead', b, m, l * 0.98, 0.85, 0.15); put('bell', b, m + 12, 2, words ? 0.36 : 0.26, 0.35); if (words) put('horn', b, tones.map((x) => x - 12).concat(tones).filter((x) => x < m - 14).at(-1), l * 0.96, 0.34, 0.45); }
  for (const [b, m, l] of [[0, low, 1.4], [1.5, low, 0.5], [2, fifth - 12 > 47 ? fifth - 24 : fifth - 12, 1], [3, low, 0.9]]) put('bass', b, m, l, 0.6);
  for (let j = 0; j < 8; j++) { put('nylon', j / 2, tones[[0, 2, 3, 1, 2, 3, 1, 2][j]] + (j % 2 ? 12 : 0), 0.8, 0.4, j % 2 ? 0.6 : -0.6); put('jingle', j / 2, 60, 0.2, j % 2 ? 0.26 : 0.15, 0.3); }
  for (const b of [0, 2]) put('kick', b, 60, 0.3, 0.42); for (const b of [1, 3]) { put('snare', b, 60, 0.3, 0.26, 0.05); put('tabor', b, 60, 0.3, 0.3, -0.1); }
  if (i % 8 === 0) { put('crash', 0, 60, 6, 0.5, 0.2); put('timpani', 0, 41, 2, 0.6); } if (i % 8 === 7) for (let j = 0; j < 4; j++) put('snare', 3 + j / 4, 60, 0.2, 0.14 + j * 0.05); if (i % 4 === 3) put('timpani', 3, 36, 1, 0.4);
  return out;
}

/** Plays it. `out` is where the sound goes; it follows the music's volume by itself. */
export class FinaleMusic extends Instruments {
  constructor(ctx, out, random = Math.random) { super(ctx, random); this.out = out; this.on = false; }

  start() {
    if (this.on) return; const c = this.ctx, gain = (v) => { const g = c.createGain(); g.gain.value = v; return g; }; this.on = true; this.n = FIRST; this.next = null;
    // one desk per performance, so that fading one out never touches the next
    const all = gain(1.05), ceiling = c.createDynamicsCompressor(); ceiling.threshold.value = -10; ceiling.knee.value = 10; ceiling.ratio.value = 4; ceiling.attack.value = 0.01; ceiling.release.value = 0.3;
    this.hall ??= this.space(3.6, 2.2); const room = c.createConvolver(), send = this.filter('highpass', 200); room.buffer = this.hall; send.connect(room).connect(all); all.connect(ceiling).connect(this.out);
    const dry = gain(1), wet = gain(0.34), mouth = gain(1); dry.connect(all); dry.connect(wet).connect(send); for (const [f, q, v] of [[520, 3, 1], [1050, 5, 0.55], [2700, 8, 0.12]]) mouth.connect(this.filter('bandpass', f, q)).connect(gain(v)).connect(dry); // the choir sings "ah"
    this.desk = { all, dry, mouth, ceiling };
  }

  /** Every frame, with the scene's time in seconds. */
  update(t) {
    if (!this.on) return; const now = this.ctx.currentTime; this.next ??= now + Math.max(0.05, FIREWORK + FIRST * BAR - t);
    while (this.next < now + AHEAD) {
      let long = BAR; this.next = Math.max(this.next, now + 0.03);
      if (this.n <= 0) { // the scene can fall behind on a slow machine: stay with it, so that bar 0 meets the first firework
        let late = now + FIREWORK + this.n * BAR - t - this.next; // how much later than planned this bar should begin
        while (late < -BAR / 2 && this.n < 0) { this.n++; late += BAR; }
        if (late > BAR / 2 && this.n > FIRST) { this.n--; late -= BAR; } // play the last bar again
        if (this.n < 0) long = BAR * Math.max(0.92, Math.min(1.12, 1 + late / BAR));
      }
      for (const { beat, voice, midi, len, vel, pan } of bar(this.n, this.random)) this.play(voice, midi, this.next + (beat * long) / 4, (len * long) / 4, vel, pan);
      this.next += long; this.n++;
    }
  }

  play(voice, midi, t, len, vel, pan) { const p = this.ctx.createStereoPanner(); p.pan.value = pan; p.connect(voice === 'choir' ? this.desk.mouth : this.desk.dry); this[voice](hertz(midi), t, len, vel, p); }

  /** Fade out over `seconds` and let go of everything. */
  stop(seconds = 2) {
    if (!this.on) return; this.on = false; const { all, ceiling } = this.desk, t = this.ctx.currentTime; this.desk = null;
    all.gain.setValueAtTime(all.gain.value, t); all.gain.linearRampToValueAtTime(0, t + seconds); setTimeout(() => ceiling.disconnect(), seconds * 1000 + 300);
  }

  /** Brass: the brightness comes a moment after the note, and more of it the harder it is blown. */
  horn(f, t, len, vel, out) {
    const g = this.swelled(t, len + 0.1, vel * 0.16, Math.min(0.3, 0.06 / len), Math.min(0.5, 0.14 / len)), lid = this.filter('lowpass', f, 0.8), top = Math.min(6000, f * (2 + vel * 6)); lid.frequency.setValueAtTime(f * 1.2, t); lid.frequency.linearRampToValueAtTime(top, t + 0.09); lid.frequency.setTargetAtTime(top * 0.6, t + 0.12, 0.3);
    lid.connect(g).connect(out); for (const d of [-7, 6]) this.tone('sawtooth', f, t, t + len + 0.1, lid, d);
  }

  /** Violins together on the tune. */
  lead(f, t, len, vel, out) { const g = this.swelled(t, len + 0.12, vel * 0.13, Math.min(0.3, 0.07 / len), Math.min(0.5, 0.15 / len)), lid = this.filter('lowpass', 6500); lid.connect(g).connect(out); for (const d of [-13, -4, 5, 12]) this.tone('sawtooth', f, t, t + len + 0.12, lid, d, this.vibrato); }

  bell(f, t, len, vel, out) { for (const [k, v, d] of [[1, 0.2, 1], [2.76, 0.07, 0.4], [5.4, 0.025, 0.15]]) { if (f * k > 15000) continue; const g = this.struck(t, 0.003, len * d, v * vel); g.connect(out); this.tone('sine', f * k, t, t + len * d * 1.6, g); } }

  timpani(f, t, len, vel, out) { this.thump(t, f * 2.2, f * 2, 1.1, vel * 0.5, out); this.puff(t, 'lowpass', 500, 0.6, 0.05, vel * 0.3, out); }

  crash(f, t, len, vel, out) { const s = this.ctx.createBufferSource(), b = this.filter('highpass', 4200), g = this.struck(t, 0.004, len, vel * 0.2); s.buffer = this.breath; s.loop = true; s.connect(b).connect(g).connect(out); s.start(t, this.random() * 4); s.stop(t + len * 1.4); }

  /** A cymbal rolled louder and louder, up to the next bar. */
  sweep(f, t, len, vel, out) { const s = this.ctx.createBufferSource(), b = this.filter('highpass', 3000), g = this.ctx.createGain(); s.buffer = this.breath; s.loop = true; g.gain.value = 0; g.gain.setValueAtTime(0.0005, t); g.gain.exponentialRampToValueAtTime(vel * 0.16, t + len); g.gain.setTargetAtTime(0, t + len, 0.15); s.connect(b).connect(g).connect(out); s.start(t, this.random() * 4); s.stop(t + len + 1); }
}

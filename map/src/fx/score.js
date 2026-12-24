import { Band, SONGS } from './songs.js';

/**
 * The composer. It writes the music as you walk and never repeats itself.
 *
 * The method is the one Brian Eno described for "Music for Airports" and
 * "Discreet Music": a handful of single notes and short phrases, each going round
 * on a loop of its own length. The lengths don't divide into one another, so the
 * notes keep meeting in new ways. On top of that, loops sit out at random, and each
 * mood drifts between a few chords.
 *
 * Every chord uses only the notes of F major, and each mood leans on a different one of
 * them. That is why any two moods can sound together while they blend.
 *
 * The pubs are the exception: they have bands with a beat, in songs.js.
 *
 * No sound is made here. `advance` returns the notes that are due, and music.js plays them.
 */

/**
 * chords: MIDI notes, low to high. A loop names a place in the chord, so it follows when the chord changes.
 * hold: seconds a chord lasts, from and to.
 * loops: `every` is the loop's length in seconds; `play` is [place in chord, seconds after the phrase starts];
 * `bed` loops are the long notes underneath, which come in early when you arrive.
 */
export const SCORE = {
  // Market House and the old streets: felt piano, unhurried and warm
  square: {
    chords: [[41, 48, 57, 60, 64, 67, 69, 72], [46, 53, 57, 62, 65, 69, 72, 74], [38, 45, 57, 60, 65, 67, 69, 77], [36, 43, 58, 60, 65, 67, 70, 74]], hold: [48, 90],
    loops: [
      { voice: 'pad', bed: true, every: 17.3, len: 15, vel: 0.5, play: [[0, 0], [1, 1.4]] },
      { voice: 'pad', bed: true, every: 23.9, len: 17, vel: 0.34, play: [[3, 0], [5, 2.2]], pan: 0.3 },
      { voice: 'piano', every: 13.7, len: 8, vel: 0.62, chance: 0.9, play: [[4, 0], [6, 1.9], [5, 3.4]], pan: -0.2 },
      { voice: 'piano', every: 21.1, len: 9, vel: 0.5, chance: 0.85, play: [[7, 0], [5, 2.7]], pan: 0.35 },
      { voice: 'piano', every: 18.4, len: 9, vel: 0.55, chance: 0.8, play: [[2, 0], [3, 0.9]], pan: -0.4 },
      { voice: 'piano', every: 31.3, len: 11, vel: 0.6, chance: 0.75, play: [[0, 0]] },
    ],
  },
  // The town once it is saved: a harp of glass and piano turning over the brightest chords of the key
  day: {
    chords: [[41, 48, 57, 60, 65, 69, 72, 77], [46, 53, 58, 62, 65, 70, 74, 77], [48, 55, 60, 64, 67, 72, 76, 79], [41, 53, 57, 60, 65, 67, 72, 81]], hold: [18, 34],
    loops: [
      { voice: 'pad', bed: true, every: 13.1, len: 13, vel: 0.44, play: [[0, 0], [2, 0.8]] },
      { voice: 'pad', bed: true, every: 17.9, len: 15, vel: 0.32, play: [[4, 0], [5, 1.6]], pan: 0.3 },
      { voice: 'piano', every: 7.3, len: 6, vel: 0.56, chance: 0.92, play: [[4, 0], [5, 0.42], [6, 0.84], [7, 1.68]], pan: -0.2 },
      { voice: 'piano', every: 9.7, len: 6, vel: 0.5, chance: 0.88, play: [[7, 0], [6, 0.84], [5, 1.26]], pan: 0.3 },
      { voice: 'piano', every: 12.3, len: 8, vel: 0.52, chance: 0.85, play: [[1, 0], [2, 0.42], [3, 0.84]], pan: -0.35 },
      { voice: 'ripple', every: 21.7, len: 5, vel: 0.3, chance: 0.8, play: [[2, 0], [3, 0.16], [4, 0.32], [5, 0.48], [6, 0.64], [7, 0.8]], pan: 0.4 },
      { voice: 'glass', every: 15.1, len: 6, vel: 0.3, chance: 0.75, play: [[7, 0], [6, 0.63]], pan: 0.45 },
    ],
  },
  // St Mary's and the graves: voices without words, one long note each
  church: {
    chords: [[46, 53, 58, 62, 65, 69, 72, 74], [41, 53, 57, 60, 65, 67, 72, 76], [50, 53, 57, 62, 65, 69, 74, 77]], hold: [60, 105],
    loops: [
      { voice: 'organ', bed: true, every: 19.7, len: 18, vel: 0.5, play: [[0, 0]] },
      { voice: 'choir', bed: true, every: 17.9, len: 9.5, vel: 0.5, chance: 0.9, play: [[2, 0]], pan: -0.45 },
      { voice: 'choir', bed: true, every: 20.1, len: 9, vel: 0.5, chance: 0.9, play: [[4, 0]], pan: 0.4 },
      { voice: 'choir', every: 25.6, len: 10, vel: 0.44, chance: 0.85, play: [[5, 0]], pan: -0.15 },
      { voice: 'choir', every: 31.8, len: 9, vel: 0.36, chance: 0.8, play: [[6, 0]], pan: 0.6 },
      { voice: 'choir', every: 29.3, len: 8, vel: 0.3, chance: 0.7, play: [[7, 0]], pan: -0.6 },
      { voice: 'choir', every: 23.3, len: 11, vel: 0.5, chance: 0.8, play: [[1, 0]], pan: 0.1 },
    ],
  },
  // The lake: water itself, then drips, ripples and glass over it, high and open to go with the orbs
  lake: {
    chords: [[48, 55, 62, 67, 72, 74, 79, 81], [43, 50, 62, 65, 69, 74, 77, 84], [41, 48, 60, 67, 69, 76, 79, 84]], hold: [40, 80],
    loops: [
      { voice: 'lapping', bed: true, every: 11.9, len: 15, vel: 0.85, play: [[2, 0]], pan: -0.45 },
      { voice: 'lapping', bed: true, every: 16.7, len: 19, vel: 0.72, play: [[4, 0]], pan: 0.5 },
      { voice: 'deep', bed: true, every: 18.7, len: 17, vel: 0.5, play: [[0, 0], [1, 2.6]] },
      { voice: 'deep', bed: true, every: 26.3, len: 18, vel: 0.36, play: [[3, 0], [2, 4.1]], pan: -0.3 },
      { voice: 'drop', every: 6.7, len: 1.1, vel: 0.5, chance: 0.75, play: [[5, 0], [7, 0.31]], pan: 0.6 },
      { voice: 'drop', every: 7.9, len: 1.3, vel: 0.44, chance: 0.75, play: [[4, 0]], pan: -0.65 },
      { voice: 'drop', every: 12.1, len: 1, vel: 0.38, chance: 0.7, play: [[6, 0], [5, 0.19], [7, 0.52], [6, 1.37]], pan: 0.1 },
      { voice: 'ripple', every: 19.3, len: 5, vel: 0.4, chance: 0.85, play: [[2, 0], [3, 0.17], [4, 0.33], [5, 0.52], [6, 0.74], [7, 1.02], [6, 1.38], [5, 1.85], [4, 2.5]], pan: -0.35 },
      { voice: 'ripple', every: 33.1, len: 5.5, vel: 0.36, chance: 0.8, play: [[7, 0], [6, 0.2], [5, 0.43], [4, 0.7], [3, 1.05], [2, 1.5]], pan: 0.4 },
      { voice: 'glass', every: 14.9, len: 8, vel: 0.4, chance: 0.75, play: [[7, 0], [4, 1.1]], pan: 0.45 },
      { voice: 'glass', every: 22.1, len: 8, vel: 0.34, chance: 0.7, play: [[3, 0]], pan: -0.2 },
    ],
  },
  // The estates: two slow tunes going round a long echo, lonely but not unkind
  homes: {
    chords: [[38, 45, 57, 60, 64, 65, 69, 72], [46, 53, 58, 60, 62, 65, 69, 74], [43, 50, 58, 62, 65, 69, 70, 74], [45, 52, 57, 60, 64, 67, 69, 76]], hold: [55, 100],
    loops: [
      { voice: 'pad', bed: true, every: 21.7, len: 19, vel: 0.55, play: [[0, 0], [1, 3.1]] },
      { voice: 'pad', bed: true, every: 27.1, len: 18, vel: 0.36, play: [[2, 0]], pan: -0.35 },
      { voice: 'reed', every: 24.7, len: 4.2, vel: 0.5, chance: 0.85, play: [[4, 0], [6, 2.4], [5, 4.6], [3, 7.1]], pan: 0.3 },
      { voice: 'reed', every: 32.9, len: 4.8, vel: 0.42, chance: 0.8, play: [[7, 0], [6, 3.3]], pan: -0.3 },
      { voice: 'piano', every: 37.3, len: 9, vel: 0.34, chance: 0.7, play: [[3, 0], [4, 2.1]], pan: 0.5 },
    ],
  },
  // The old railway: low hum, distant struck and bowed metal
  railway: {
    chords: [[31, 43, 50, 58, 62, 65, 70, 72], [36, 43, 50, 55, 60, 62, 67, 74], [38, 45, 50, 57, 62, 65, 67, 72]], hold: [60, 110],
    loops: [
      { voice: 'hum', bed: true, every: 20.3, len: 19, vel: 0.6, play: [[0, 0], [1, 4.3]] },
      { voice: 'bowed', bed: true, every: 28.9, len: 14, vel: 0.42, play: [[2, 0]], pan: -0.5 },
      { voice: 'bowed', every: 34.1, len: 13, vel: 0.36, chance: 0.85, play: [[4, 0], [5, 5.2]], pan: 0.5 },
      { voice: 'metal', every: 19.1, len: 11, vel: 0.44, chance: 0.75, play: [[3, 0]], pan: 0.65 },
      { voice: 'metal', every: 27.7, len: 12, vel: 0.38, chance: 0.7, play: [[6, 0], [4, 1.7]], pan: -0.65 },
    ],
  },
  // Fields and the edge of town: hardly music at all, dark and wide
  fields: {
    chords: [[33, 45, 52, 57, 62, 64, 67, 69], [38, 45, 50, 57, 60, 64, 65, 69], [34, 46, 53, 57, 60, 65, 69, 72]], hold: [70, 120],
    loops: [
      { voice: 'hum', bed: true, every: 23.1, len: 22, vel: 0.62, play: [[0, 0], [1, 5.9]] },
      { voice: 'air', bed: true, every: 31.7, len: 20, vel: 0.46, play: [[2, 0]], pan: 0.45 },
      { voice: 'air', every: 38.3, len: 18, vel: 0.36, chance: 0.85, play: [[4, 0], [3, 6.3]], pan: -0.5 },
      { voice: 'bowed', every: 43.9, len: 13, vel: 0.24, chance: 0.7, play: [[6, 0]], pan: 0.6 },
      { voice: 'glass', every: 35.9, len: 9, vel: 0.2, chance: 0.6, play: [[7, 0]], pan: -0.7 },
    ],
  },
  // The abandoned Onion Fayre: a musical box running down, over an uneasy floor. The carousel's own organ is in organ.js
  fayre: {
    chords: [[38, 45, 53, 57, 64, 65, 69, 72], [43, 50, 53, 58, 64, 67, 70, 74], [41, 48, 52, 57, 60, 67, 72, 76]], hold: [45, 80],
    loops: [
      { voice: 'hum', bed: true, every: 21.1, len: 20, vel: 0.5, play: [[0, 0], [1, 5.1]] },
      { voice: 'pad', bed: true, every: 25.3, len: 19, vel: 0.3, play: [[2, 0], [4, 2.7]], pan: 0.35 },
      { voice: 'glass', every: 13.3, len: 4, vel: 0.34, chance: 0.8, play: [[5, 0], [7, 0.48], [6, 1], [5, 1.58], [4, 2.24], [3, 3.02]], pan: -0.45 },
      { voice: 'glass', every: 17.9, len: 5, vel: 0.28, chance: 0.7, play: [[7, 0], [6, 0.55], [7, 1.18]], pan: 0.55 },
      { voice: 'bowed', every: 33.7, len: 12, vel: 0.3, chance: 0.8, play: [[3, 0]], pan: 0.1 },
    ],
  },
  // The ruined birds of prey centre: hollow calls across empty aviaries
  birds: {
    chords: [[43, 50, 57, 62, 67, 69, 74, 77], [38, 45, 57, 60, 65, 69, 72, 77], [36, 43, 55, 62, 65, 67, 74, 79]], hold: [50, 90],
    loops: [
      { voice: 'air', bed: true, every: 19.9, len: 18, vel: 0.5, play: [[0, 0], [1, 3.4]] },
      { voice: 'air', bed: true, every: 27.7, len: 19, vel: 0.4, play: [[2, 0]], pan: 0.5 },
      { voice: 'pipe', every: 15.7, len: 2.6, vel: 0.36, chance: 0.8, play: [[6, 0], [4, 1.3]], pan: -0.6 },
      { voice: 'pipe', every: 22.9, len: 3.4, vel: 0.28, chance: 0.75, play: [[7, 0], [6, 0.7], [4, 1.9]], pan: 0.65 },
      { voice: 'metal', every: 31.1, len: 9, vel: 0.26, chance: 0.7, play: [[3, 0]], pan: 0.2 },
    ],
  },
  // Among the scarecrows: dry plucked strings and something drawn across a wire
  scarecrows: {
    chords: [[33, 45, 52, 57, 60, 64, 65, 69], [34, 41, 53, 57, 58, 64, 65, 69], [38, 45, 52, 57, 58, 62, 65, 69]], hold: [55, 95],
    loops: [
      { voice: 'hum', bed: true, every: 22.3, len: 21, vel: 0.56, play: [[0, 0]] },
      { voice: 'bowed', bed: true, every: 26.9, len: 14, vel: 0.36, play: [[2, 0], [4, 6.1]], pan: -0.45 },
      { voice: 'lute', every: 11.9, len: 3, vel: 0.42, chance: 0.75, play: [[5, 0], [6, 0.23], [3, 1.4]], pan: 0.5 },
      { voice: 'lute', every: 18.1, len: 3.5, vel: 0.36, chance: 0.7, play: [[1, 0], [2, 0.9]], pan: -0.3 },
      { voice: 'air', every: 34.3, len: 16, vel: 0.36, chance: 0.8, play: [[7, 0]], pan: 0.3 },
    ],
  },
  // The Circle Club: a worn electric piano, remembering a dance
  club: {
    chords: [[41, 53, 57, 60, 64, 67, 69, 72], [43, 53, 58, 62, 65, 69, 70, 74], [36, 52, 58, 62, 64, 67, 69, 74], [38, 53, 57, 60, 64, 65, 69, 72]], hold: [21, 34],
    loops: [
      { voice: 'keys', bed: true, every: 10.7, len: 8, vel: 0.5, play: [[1, 0], [2, 0.07], [3, 0.15], [4, 0.26]], pan: -0.15 },
      { voice: 'keys', bed: true, every: 21.3, len: 9, vel: 0.5, play: [[0, 0]] },
      { voice: 'keys', every: 15.1, len: 5, vel: 0.42, chance: 0.85, play: [[6, 0], [7, 0.9], [5, 1.7]], pan: 0.35 },
      { voice: 'keys', every: 24.1, len: 6, vel: 0.36, chance: 0.75, play: [[7, 0], [6, 0.8], [5, 1.5], [4, 2.7]], pan: 0.2 },
      { voice: 'pad', bed: true, every: 18.9, len: 18, vel: 0.42, play: [[3, 0], [5, 1.2]], pan: -0.4 },
    ],
  },
  // The red room before the end: a double bass that is in no hurry, brushes, and something behind the curtains
  redroom: {
    chords: [[38, 45, 53, 57, 60, 64, 69, 74], [34, 41, 53, 57, 60, 62, 69, 76], [40, 46, 55, 58, 62, 65, 70, 74], [33, 45, 52, 58, 60, 64, 67, 74]], hold: [26, 44],
    loops: [
      { voice: 'hum', bed: true, every: 18.7, len: 18, vel: 0.5, play: [[0, 0]] },
      { voice: 'upright', bed: true, every: 9.7, len: 1.5, vel: 0.62, play: [[0, 0], [1, 1.42], [2, 2.86], [1, 5.1]], pan: -0.1 },
      { voice: 'brush', bed: true, every: 9.7, len: 0.2, vel: 0.22, chance: 0.9, play: [[0, 1.42], [0, 2.4], [0, 2.86], [0, 5.1]], pan: 0.3 },
      { voice: 'keys', every: 15.1, len: 7, vel: 0.34, chance: 0.85, play: [[3, 0], [4, 0.1], [5, 0.22], [7, 1.9]], pan: 0.35 },
      { voice: 'bowed', every: 24.3, len: 12, vel: 0.3, chance: 0.85, play: [[6, 0], [5, 4.7]], pan: -0.5 },
      { voice: 'choir', every: 33.1, len: 9, vel: 0.2, chance: 0.75, play: [[4, 0], [6, 1.8]], pan: 0.1 },
    ],
  },
};

const HEARD = 0.015; // a mood with less than this share stays silent

export class Score {
  constructor(random = Math.random) {
    this.random = random; this.time = null;
    this.parts = Object.entries(SCORE).map(([mood, m]) => ({ mood, m, chord: Math.floor(random() * m.chords.length), change: 0, awake: false, waiting: [], loops: m.loops.map((l) => ({ l, next: 0 })) }));
    this.bands = Object.keys(SONGS).map((mood) => new Band(mood, random));
  }

  between([a, b]) { return a + this.random() * (b - a); }

  /**
   * Notes that begin before `until` (seconds, on the caller's clock), given how much of each mood is present.
   * Each is { mood, voice, midi, at, len, vel, pan }. Silent moods keep turning quietly, so they never start from the top.
   */
  advance(until, shares) {
    const notes = [], first = this.time === null, from = first ? until : this.time;
    if (until < from) return notes;
    // after a long gap, such as a hidden tab, carry on from now rather than playing everything missed
    const start = until - from > 2 ? until : from; this.time = until;
    for (const p of this.parts) {
      const share = shares[p.mood] || 0, awake = share > HEARD;
      if (first) { p.change = until + this.between(p.m.hold); for (const o of p.loops) o.next = until + this.random() * o.l.every; }
      if (awake && !p.awake) p.loops.filter((o) => o.l.bed).forEach((o, i) => { o.next = Math.min(o.next, start + i * 1.5 + this.random() * 1.5); });
      p.awake = awake;
      while (p.change < until) { p.chord = (p.chord + 1 + Math.floor(this.random() * (p.m.chords.length - 1))) % p.m.chords.length; p.change = Math.max(p.change, start) + this.between(p.m.hold); }
      for (const o of p.loops) {
        while (o.next < until) {
          const at = o.next, { l } = o; o.next += l.every * (0.985 + this.random() * 0.03); // like tape, never quite the same length twice
          if (!awake || at < start || this.random() > (l.chance ?? 1)) continue;
          for (const [place, after] of l.play) {
            const swing = after ? after * (0.94 + this.random() * 0.12) : 0;
            p.waiting.push({ mood: p.mood, voice: l.voice, midi: p.m.chords[p.chord][place], at: at + swing, len: l.len * (0.9 + this.random() * 0.2), vel: l.vel * (0.8 + this.random() * 0.3), pan: Math.max(-1, Math.min(1, (l.pan || 0) + (this.random() - 0.5) * 0.2)) });
          }
        }
      }
      if (!awake) p.waiting.length = 0;
      else if (p.waiting.length) { const later = []; for (const n of p.waiting) if (n.at >= until) later.push(n); else if (n.at >= start - 0.001) notes.push(n); p.waiting = later; }
    }
    for (const b of this.bands) notes.push(...b.advance(start, until, (shares[b.mood] || 0) > HEARD));
    return notes.sort((a, b) => a.at - b.at);
  }
}

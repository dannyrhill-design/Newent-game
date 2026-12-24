import { Whisperers } from '../world/whisperers.js';

/**
 * The trees' voices, backwards in the way of the Black Lodge in Twin Peaks. There the actors learnt their
 * lines in reverse and the film was then run backwards, so the words come out the right way round but every
 * sound swells up from nothing and stops dead. The same is done here: a mouth made of noise and three moving
 * resonances says the sounds in reverse order in an echoing room, and the result is turned round.
 *
 * Nothing is recorded. Each voice sits at its own tree, and keeps coming from there as you turn and walk.
 */
const VOWELS = { ah: [780, 1300, 2700], ee: [340, 2450, 3200], oo: [390, 980, 2450], eh: [620, 1950, 2700], ih: [440, 2150, 2800], oh: [540, 980, 2550], uh: [670, 1300, 2600], er: [530, 1450, 1900] };
const SOFT = { n: [310, 1500, 2600], ng: [300, 1950, 2500], m: [290, 1050, 2300], w: [350, 720, 2350], l: [400, 1200, 2800], r: [420, 1200, 1700], y: [320, 2350, 3100] };
const HISSES = { s: [6400, 1.6, 0.5], z: [6000, 1.6, 0.38], sh: [3100, 1.4, 0.7], f: [7200, 0.6, 0.16], th: [6800, 0.6, 0.14], v: [6200, 0.6, 0.12], h: [1500, 0.5, 0.2] };
const STOPS = { t: [4600, 0.5], d: [3800, 0.34], k: [2300, 0.5], g: [1900, 0.34], p: [1000, 0.45], b: [850, 0.3] };

/** Every speech sound there is. */
export const SOUNDS = new Set(['-', ...[VOWELS, SOFT, HISSES, STOPS].flatMap(Object.keys)]);

const LOUD = 0.85;

/** What they say, as speech sounds. A dash is a breath between words. The ones listed in OFTEN come up twice as much. */
const OFTEN = ['t ih t - m ah uh oo s', 't sh ah k uh - k ah ah n', 's m eh l - m ah ee - s ah k s'];
const OTHERS = [
  'k uh m - k l oh s er', 'w ee - s ee ee - y oo', 's eh ee v - n y oo eh n t', 'l uh k - b ih h ah ee n d - y oo', 'th ih s - w eh ee', 'h uh sh sh',
  'k oh l d - k uh s t er d', 'm ah ee - eh l b oh - ih z - s ih ng ih ng', 'h oo - b uh t er d - th uh - m oo oo n', 'uh n y uh n z', 'm ah ee n d - th uh - b ah d sh er',
  'th uh - d ah f uh d ih l z - n oh oh', 'th uh - s oo p - ih z - w ah t sh ih ng', 'w eh t - t r ah oo z er z', 'f ah l oh - th uh - g oo s', 'p ih k l d - eh g z', 'n oh t - t oo d eh ee',
];
export const PHRASES = [...OFTEN, ...OFTEN, ...OTHERS].map((p) => p.split(' '));

/** Say a list of speech sounds in `c` from time `t0`, into `out`. Returns when it ends. */
function speak(c, out, noise, sounds, t0, r) {
  const slow = 1.25 + r() * 0.35, size = 0.86 + r() * 0.26, gain = (v) => { const g = c.createGain(); g.gain.value = v; return g; }, filter = (f, q) => { const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; return b; };
  const breath = c.createBufferSource(), throat = c.createOscillator(), croak = gain(0.055), low = 95 + r() * 70; breath.buffer = noise; breath.loop = true; throat.type = 'sawtooth'; throat.frequency.value = low; throat.connect(croak); // mostly breath, with a little voice under it
  const mouth = gain(0), hissGain = gain(0), hiss = filter(5000, 1), tubes = [[5, 1.5], [9, 1.5], [9, 0.8]].map(([q, v]) => { const b = filter(1000, q); breath.connect(b); croak.connect(b); b.connect(gain(v)).connect(mouth); return b; });
  breath.connect(hiss).connect(hissGain).connect(out); mouth.connect(out);
  let t = t0; const shape = (f, at, quick) => tubes.forEach((b, i) => b.frequency.setTargetAtTime(f[i] * size, at, quick)), level = (g, v, at, quick) => g.gain.setTargetAtTime(v, at, quick);
  for (const s of sounds) {
    let len;
    if (VOWELS[s]) { len = (0.13 + r() * 0.06) * slow; shape(VOWELS[s], t, 0.028); level(mouth, 0.95, t, 0.012); level(mouth, 0.4, t + len * 0.45, 0.07); level(hissGain, 0, t, 0.015); throat.frequency.setTargetAtTime(low * (0.75 + r() * 0.75), t, 0.06); } // struck hard, then falling away: turned round, it swells
    else if (SOFT[s]) { len = 0.085 * slow; shape(SOFT[s], t, 0.02); level(mouth, 0.34, t, 0.02); level(hissGain, 0, t, 0.015); }
    else if (HISSES[s]) { const [f, q, v] = HISSES[s]; len = (s === 's' || s === 'sh' ? 0.14 : 0.08) * slow; hiss.frequency.setTargetAtTime(f * size, t, 0.006); hiss.Q.setTargetAtTime(q, t, 0.006); level(hissGain, v, t, 0.012); level(hissGain, v * 0.5, t + len * 0.5, 0.05); level(mouth, 0.05, t, 0.02); }
    else if (STOPS[s]) { const [f, v] = STOPS[s]; len = 0.115 * slow; level(mouth, 0, t, 0.008); level(hissGain, 0, t, 0.008); hiss.frequency.setTargetAtTime(f * size, t + 0.03, 0.004); hiss.Q.setTargetAtTime(1.2, t + 0.03, 0.004); level(hissGain, v, t + 0.05, 0.003); level(hissGain, 0, t + 0.06, 0.022); }
    else { len = 0.1 * slow; level(mouth, 0.02, t, 0.03); level(hissGain, 0, t, 0.02); }
    t += len;
  }
  level(mouth, 0, t, 0.05); level(hissGain, 0, t, 0.05); breath.start(t0, r() * 3); breath.stop(t + 0.4); throat.start(t0); throat.stop(t + 0.4);
  return t;
}

export class Whispers {
  /** `out` is where the sound goes, `noise` a buffer of white noise a few seconds long. */
  constructor(ctx, out, noise, random = Math.random) { this.ctx = ctx; this.out = out; this.noise = noise; this.random = random; this.who = new Whisperers(random); this.live = []; this.onWhisper = null; this.takes = []; this.rates = new WeakMap(); this.ready = this.rehearse(); }

  /** Work out every phrase in the background, one after another. Trees use the ones that are done. */
  async rehearse() { for (const p of [...PHRASES].sort(() => this.random() - 0.5)) this.takes.push(await this.backwards(p)); }

  /** The sounds said in reverse order in an echoing room, then the whole thing turned round. */
  async backwards(sounds) {
    const rate = this.ctx.sampleRate, tail = 0.9, Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new Offline(1, Math.ceil((sounds.length * 0.32 + 0.4 + tail) * rate), rate), r = this.random;
    const all = c.createGain(), room = c.createConvolver(), wet = c.createGain(), echo = c.createBuffer(1, Math.round(tail * rate), rate), e = echo.getChannelData(0); for (let i = 0; i < e.length; i++) e[i] = (r() * 2 - 1) * Math.exp((-5.5 * i) / e.length);
    room.buffer = echo; wet.gain.value = 0.5; all.connect(c.destination); all.connect(room).connect(wet).connect(c.destination);
    const said = speak(c, all, this.noise, [...sounds].reverse(), 0.02, r), done = (await c.startRendering()).getChannelData(0), n = Math.min(done.length, Math.round((said + tail) * rate)), out = this.ctx.createBuffer(1, n, rate), d = out.getChannelData(0); let peak = 0, power = 0;
    for (let i = 0; i < n; i++) { d[i] = done[n - 1 - i]; peak = Math.max(peak, Math.abs(d[i])); power += d[i] * d[i]; }
    const k = Math.min(0.9 / peak, 0.13 / Math.sqrt(power / n)); for (let i = 0; i < n; i++) d[i] *= k * Math.min(1, i / (0.05 * rate)); // all about as loud as each other
    return out;
  }

  /** Call every frame. `trees` are { x, y, z } at the mouth; one that moves takes its voice with it. */
  update(dt, ear, yaw, trees) {
    this.listen(ear, yaw); const t = this.ctx.currentTime; this.live = this.live.filter((v) => v.until > t);
    for (const v of this.live) this.put(v.place, v.tree);
    const w = this.who.update(dt, ear, yaw, this.takes.length ? trees : [], this.takes.length); if (!w) return;
    const { seconds, place } = this.say(this.takes[w.phrase], w.tree, w.near); this.who.lasts(seconds); this.live.push({ tree: w.tree, place, until: t + seconds + 1 }); this.onWhisper?.(w.tree, seconds);
  }

  listen(ear, yaw) {
    const l = this.ctx.listener, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (!l.positionX) { l.setPosition(ear.x, ear.y, ear.z); l.setOrientation(fx, 0, fz, 0, 1, 0); return; } // older Firefox and Safari
    const t = this.ctx.currentTime; for (const [p, v] of [[l.positionX, ear.x], [l.positionY, ear.y], [l.positionZ, ear.z], [l.forwardX, fx], [l.forwardY, 0], [l.forwardZ, fz], [l.upX, 0], [l.upY, 1], [l.upZ, 0]]) this.heard ? p.setTargetAtTime(v, t, 0.02) : p.setValueAtTime(v, t);
    this.heard = true;
  }

  put(place, { x, y, z }) { if (place.positionX) { place.positionX.value = x; place.positionY.value = y; place.positionZ.value = z; } else place.setPosition(x, y, z); }

  /** Play one from a tree. Every tree has its own pitch. Returns how long it takes and the voice's place. */
  say(take, tree, near = 0.5) {
    const c = this.ctx, t = c.currentTime + 0.03, s = c.createBufferSource(), leaves = c.createBiquadFilter(), loud = c.createGain(), place = c.createPanner(); if (!this.rates.has(tree)) this.rates.set(tree, 0.84 + this.random() * 0.3);
    s.buffer = take; s.playbackRate.value = this.rates.get(tree); leaves.type = 'lowpass'; leaves.frequency.value = 2600 + near * 7000; loud.gain.value = LOUD; // bark and leaves take the edge off a far voice
    place.panningModel = 'HRTF'; place.distanceModel = 'inverse'; place.refDistance = 3; place.rolloffFactor = 1.1; this.put(place, tree);
    s.connect(leaves).connect(loud).connect(place).connect(this.out); s.start(t); s.onended = () => setTimeout(() => place.disconnect(), 100);
    return { seconds: take.duration / s.playbackRate.value, place };
  }
}

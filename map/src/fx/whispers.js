import { Whisperers } from '../world/whisperers.js';

/**
 * The trees' voices. A whisper is breath shaped by a mouth, so each is made from noise pushed
 * through three moving resonances, one set of positions for each speech sound. Nothing is recorded.
 * The words are really there, but only half heard. Each voice sits at its own tree, and keeps
 * coming from there as you turn and walk.
 */
const VOWELS = { ah: [780, 1300, 2700], ee: [340, 2450, 3200], oo: [390, 980, 2450], eh: [620, 1950, 2700], ih: [440, 2150, 2800], oh: [540, 980, 2550], uh: [670, 1300, 2600], er: [530, 1450, 1900] };
const SOFT = { n: [310, 1500, 2600], m: [290, 1050, 2300], w: [350, 720, 2350], l: [400, 1200, 2800], r: [420, 1200, 1700], y: [320, 2350, 3100] };
const HISSES = { s: [6400, 1.6, 0.5], z: [6000, 1.6, 0.38], sh: [3100, 1.4, 0.7], f: [7200, 0.6, 0.16], th: [6800, 0.6, 0.14], v: [6200, 0.6, 0.12], h: [1500, 0.5, 0.2] };
const STOPS = { t: [4600, 0.5], d: [3800, 0.34], k: [2300, 0.5], g: [1900, 0.34], p: [1000, 0.45], b: [850, 0.3] };

/** A dash is a breath between words. */
export const PHRASES = ['w ee - s ee ee - y oo', 'k uh m - k l oh s er', 'th ih s - w eh ee', 'h uh sh sh', 's t eh ee', 'l ih s eh n', 'h oo z - th eh er', 'd oh n t - g oh oh', 's eh ee v - n y oo eh n t', 'b ih h ah ee n d - y oo oo', 'w ee - r ih m eh m b er', 'n oh t - uh l oh oh n', 'sh sh sh', 'f ah ee n d - ih t'].map((p) => p.split(' '));

export class Whispers {
  /** `out` is where the sound goes, `noise` a buffer of white noise a few seconds long. */
  constructor(ctx, out, noise, random = Math.random) { this.ctx = ctx; this.out = out; this.noise = noise; this.random = random; this.who = new Whisperers(random); this.live = []; this.onWhisper = null; }

  /** Call every frame. `trees` are { x, y, z } at the mouth; one that moves takes its voice with it. */
  update(dt, ear, yaw, trees) {
    this.listen(ear, yaw); const t = this.ctx.currentTime; this.live = this.live.filter((v) => v.until > t);
    for (const v of this.live) this.put(v.place, v.tree);
    const w = this.who.update(dt, ear, yaw, trees, PHRASES.length); if (!w) return;
    const { seconds, place } = this.say(PHRASES[w.phrase], w.tree, w.near); this.who.lasts(seconds); this.live.push({ tree: w.tree, place, until: t + seconds + 1 }); this.onWhisper?.(w.tree, seconds);
  }

  listen(ear, yaw) {
    const l = this.ctx.listener, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (!l.positionX) { l.setPosition(ear.x, ear.y, ear.z); l.setOrientation(fx, 0, fz, 0, 1, 0); return; } // older Firefox and Safari
    const t = this.ctx.currentTime; for (const [p, v] of [[l.positionX, ear.x], [l.positionY, ear.y], [l.positionZ, ear.z], [l.forwardX, fx], [l.forwardY, 0], [l.forwardZ, fz], [l.upX, 0], [l.upY, 1], [l.upZ, 0]]) this.heard ? p.setTargetAtTime(v, t, 0.02) : p.setValueAtTime(v, t);
    this.heard = true;
  }

  put(place, { x, y, z }) { if (place.positionX) { place.positionX.value = x; place.positionY.value = y; place.positionZ.value = z; } else place.setPosition(x, y, z); }

  filter(type, f, q) { const b = this.ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }

  /** Whisper a list of speech sounds from a tree. Returns how long it takes and the voice's place. */
  say(sounds, tree, near = 0.5) {
    const c = this.ctx, r = this.random, t0 = c.currentTime + 0.03, slow = 1.3 + r() * 0.6, size = 0.86 + r() * 0.26, gain = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
    const breath = c.createBufferSource(); breath.buffer = this.noise; breath.loop = true;
    const mouth = gain(0), hissGain = gain(0), hiss = this.filter('bandpass', 5000, 1), all = gain(1.15 + r() * 0.4), tubes = [[5, 1.5], [9, 1.5], [9, 0.8]].map(([q, v]) => { const b = this.filter('bandpass', 1000, q); breath.connect(b).connect(gain(v)).connect(mouth); return b; });
    breath.connect(hiss).connect(hissGain).connect(all); mouth.connect(all);
    let t = t0; const shape = (f, at, quick) => tubes.forEach((b, i) => b.frequency.setTargetAtTime(f[i] * size, at, quick)), level = (g, v, at, quick) => g.gain.setTargetAtTime(v, at, quick);
    sounds.forEach((s, i) => {
      const fade = 1 - 0.35 * (i / sounds.length), end = i === sounds.length - 1 ? 1.7 : 1; let len;
      if (VOWELS[s]) { len = (0.13 + r() * 0.06) * slow * end; shape(VOWELS[s], t, 0.028); level(mouth, 0.85 * fade, t, 0.025); level(hissGain, 0, t, 0.015); }
      else if (SOFT[s]) { len = 0.08 * slow; shape(SOFT[s], t, 0.02); level(mouth, 0.3 * fade, t, 0.02); level(hissGain, 0, t, 0.015); }
      else if (HISSES[s]) { const [f, q, v] = HISSES[s]; len = (s === 's' || s === 'sh' ? 0.15 : 0.09) * slow * end; hiss.frequency.setTargetAtTime(f * size, t, 0.006); hiss.Q.setTargetAtTime(q, t, 0.006); level(hissGain, v * fade, t, 0.025); level(mouth, 0.05, t, 0.02); }
      else if (STOPS[s]) { const [f, v] = STOPS[s]; len = 0.1 * slow; level(mouth, 0, t, 0.008); level(hissGain, 0, t, 0.008); hiss.frequency.setTargetAtTime(f * size, t + 0.03, 0.004); hiss.Q.setTargetAtTime(1.2, t + 0.03, 0.004); level(hissGain, v * fade, t + 0.05, 0.003); level(hissGain, 0, t + 0.062, 0.012); }
      else { len = 0.09 * slow; level(mouth, 0.03, t, 0.03); level(hissGain, 0, t, 0.02); }
      t += len;
    });
    level(mouth, 0, t, 0.07); level(hissGain, 0, t, 0.07);
    // bark and leaves take the edge off a far voice, and each has a faint double, as if the tree were hollow
    const leaves = this.filter('lowpass', 2600 + near * 7000, 0.5), hollow = c.createDelay(0.3), again = gain(0.34), place = c.createPanner(); hollow.delayTime.value = 0.07 + r() * 0.08;
    place.panningModel = 'HRTF'; place.distanceModel = 'inverse'; place.refDistance = 3; place.rolloffFactor = 1.1; this.put(place, tree);
    all.connect(leaves).connect(place).connect(this.out); leaves.connect(hollow).connect(again).connect(place);
    breath.start(t0, r() * 3); breath.stop(t + 0.5); breath.onended = () => setTimeout(() => place.disconnect(), 500);
    return { seconds: t - t0, place };
  }
}

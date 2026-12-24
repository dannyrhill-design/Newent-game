import { Whisperers, lips, speaking } from '../world/whisperers.js';

/**
 * The trees' voices. The echo of a large room swells up before each phrase instead of trailing after it, as in the
 * Black Lodge in Twin Peaks.
 * The phrases are synthetic speech, made ready by tools/make_whispers.py. Each voice sits at its own
 * tree, and keeps coming from there as you turn and walk.
 */
const LOUD = 0.7;

export class Whispers {
  /** `out` is where the sound goes, `phrases` what `loadPhrases` returned or a promise of it. */
  constructor(ctx, out, phrases, random = Math.random) { this.ctx = ctx; this.out = out; this.random = random; this.who = new Whisperers(random); this.live = []; this.onWhisper = null; this.takes = []; this.rates = new WeakMap(); this.ready = this.prepare(phrases); }

  /** Phrases marked `often` go in twice, so they come up twice as much. */
  async prepare(phrases) { for (const p of await phrases) { const take = await this.ctx.decodeAudioData(Uint8Array.from(atob(p.data), (c) => c.charCodeAt(0)).buffer); const one = { take, lead: p.lead, lips: lips(take.getChannelData(0), take.sampleRate, p.lead) }; this.takes.push(one); if (p.often) this.takes.push(one); } }

  /** Call every frame. `trees` are { x, y, z } at the mouth; one that moves takes its voice with it. */
  update(dt, ear, yaw, trees) {
    this.listen(ear, yaw); const t = this.ctx.currentTime; this.live = this.live.filter((v) => v.until > t);
    for (const v of this.live) { this.put(v.place, v.tree); if (!v.told && t >= v.words) { v.told = true; this.onWhisper?.(v.tree, v.until - 1 - v.words); } } // the mouth moves with the words, not with the echo before them
    const w = this.who.update(dt, ear, yaw, this.takes.length ? trees : [], this.takes.length); if (!w) return;
    const said = this.takes[w.phrase], { seconds, lead, place } = this.say(said, w.tree, w.near); this.who.lasts(seconds); this.live.push({ tree: w.tree, place, said, from: t + 0.03, rate: this.rates.get(w.tree), words: t + lead, until: t + seconds + 1 });
  }

  /** The faces that go with the voices, now: [{ tree, here, open }]. See `speaking` in world/whisperers.js. */
  faces() { const t = this.ctx.currentTime; return this.live.map((v) => ({ tree: v.tree, ...speaking((t - v.from) * v.rate, v.said.lead, v.said.lips) })); }

  listen(ear, yaw) {
    const l = this.ctx.listener, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (!l.positionX) { l.setPosition(ear.x, ear.y, ear.z); l.setOrientation(fx, 0, fz, 0, 1, 0); return; } // older Firefox and Safari
    const t = this.ctx.currentTime; for (const [p, v] of [[l.positionX, ear.x], [l.positionY, ear.y], [l.positionZ, ear.z], [l.forwardX, fx], [l.forwardY, 0], [l.forwardZ, fz], [l.upX, 0], [l.upY, 1], [l.upZ, 0]]) this.heard ? p.setTargetAtTime(v, t, 0.02) : p.setValueAtTime(v, t);
    this.heard = true;
  }

  put(place, { x, y, z }) { if (place.positionX) { place.positionX.value = x; place.positionY.value = y; place.positionZ.value = z; } else place.setPosition(x, y, z); }

  /** Play one from a tree. Every tree has its own pitch. Returns how long it takes, when in it the words begin, and the voice's place. */
  say({ take, lead }, tree, near = 0.5) {
    const c = this.ctx, t = c.currentTime + 0.03, s = c.createBufferSource(), leaves = c.createBiquadFilter(), loud = c.createGain(), place = c.createPanner(); if (!this.rates.has(tree)) this.rates.set(tree, 0.92 + this.random() * 0.14);
    s.buffer = take; s.playbackRate.value = this.rates.get(tree); leaves.type = 'lowpass'; leaves.frequency.value = 5000 + near * 7000; loud.gain.value = LOUD; // bark and leaves take the edge off a far voice
    place.panningModel = 'HRTF'; place.distanceModel = 'inverse'; place.refDistance = 5; place.rolloffFactor = 0.9; this.put(place, tree);
    s.connect(leaves).connect(loud).connect(place).connect(this.out); s.start(t); s.onended = () => setTimeout(() => place.disconnect(), 100);
    const rate = s.playbackRate.value; return { seconds: take.duration / rate, lead: lead / rate, place };
  }
}

export const loadPhrases = (url) => fetch(url).then((r) => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); });

/**
 * What the Beast dances to when you ask how he is: ten bars of 1990s eurodance, made up for this game by tools/make_eurodance.py.
 * BEAT: seconds; thirteen frames of film. BEATS: how many. The steps to it are in beast/src/jig.py, which keeps the same bars.
 */
export const BEAT = 13 / 30, BEATS = 40, LONG = BEAT * BEATS, TRACK = 'sounds/eurodance.mp3';
const LOUD = 0.75, SLACK = 0.5; // how far picture and sound may be apart, in seconds, before the sound is begun again; anything less, and the picture follows the sound

/** Plays it. `sound`: the game's. Call `update` with how far the dance has got; it returns how far the music has, which is what he should dance to. Music that is not called for any more stops by itself. */
export class JigTune {
  constructor(sound, base = '') { this.sound = sound; this.url = base + TRACK; }

  /** Fetches the track, once; worth calling a little before the dance. */
  async load() { return (this.coming ??= fetch(this.url).then((r) => { if (!r.ok) throw new Error(`${this.url}: ${r.status}`); return r.arrayBuffer(); }).then((b) => this.sound.ctx.decodeAudioData(b)).then((b) => { this.take = b; }).catch((e) => { this.coming = null; this.failed = true; console.warn('No music for the dance:', e); })); }

  update(t) {
    const { ctx, cabinet } = this.sound; if (!ctx || t >= LONG) return t; if (!this.take) { if (!this.failed) this.load(); return t; }
    clearTimeout(this.idle); this.idle = setTimeout(() => this.stop(), 600); if (ctx.state !== 'running') return t;
    if (this.src) { const heard = ctx.currentTime - this.from; if (Math.abs(heard - t) < SLACK) return Math.max(t, heard); }
    this.stop(0.01); const s = (this.src = ctx.createBufferSource()), g = (this.out = ctx.createGain()), now = ctx.currentTime;
    s.buffer = this.take; g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(LOUD, now + (t > 0.1 ? 0.06 : 0.005)); s.connect(g).connect(cabinet); s.start(now, t); this.from = now - t; s.onended = () => g.disconnect(); return t;
  }

  stop(fade = 0.08) { clearTimeout(this.idle); const { src, out } = this; if (!src) return; this.src = this.out = null; const c = this.sound.ctx; out.gain.cancelScheduledValues(c.currentTime); out.gain.setTargetAtTime(0, c.currentTime, fade); src.stop(c.currentTime + fade * 6); }
}

import { read } from './lips.js';

const EACH = 10; // questions in a file, as puzzles/voice/speak.py packs them
const bytes = (text) => { const s = atob(text), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b.buffer; };

/** Madame Vesper's voice: fetches her questions a few at a time and her cheers and cackles, says one, and knows how far into it she is. */
export class Voice {
  constructor(base, ctx, out) { this.base = base; this.ctx = ctx; this.files = new Map(); this.line = null; this.at = 0; this.node = null; this.still = false; if (ctx) { this.level = ctx.createGain(); this.level.gain.value = 0.9; this.level.connect(out || ctx.destination); } }

  file(name) { if (!this.files.has(name)) this.files.set(name, fetch(`${this.base}models/puzzles/voice/${name}.json`).then((r) => { if (!r.ok) throw new Error(`${r.status}`); return r.json(); })); return this.files.get(name); }
  async ready(row) { const line = { ...row, sounds: read(row.lips), sound: null }; if (this.ctx) line.sound = await this.ctx.decodeAudioData(bytes(row.sound)).catch(() => null); return line; }
  /** What she does at an answer: { right1, right2, right3: cheers and claps, wrong1, wrong2, wrong3: cackles }. Empty if they cannot be had. */
  async replies() { try { return Object.fromEntries(await Promise.all((await this.file('replies')).map(async (row) => [row.name, await this.ready(row)]))); } catch { return {}; } }
  /** Question number n, whose words are `ask`: { ask, length, sounds, beats, sound }. Null if there is no recording of those words. */
  async get(n, ask) {
    const f = `${Math.floor(n / EACH)}`.padStart(2, '0'); try { const row = (await this.file(f))[n % EACH]; return row?.ask === ask ? await this.ready(row) : null; } catch { this.files.delete(f); return null; }
  }

  say(line) { this.stop(); this.line = line; this.at = 0; if (!this.still) this.play(); }
  play() { const { line, ctx } = this; if (!line?.sound || !ctx || this.at >= line.length) return; const n = (this.node = ctx.createBufferSource()), g = (this.fade = ctx.createGain()); n.buffer = line.sound; n.connect(g); g.connect(this.level); n.start(0, this.at); this.began = ctx.currentTime - this.at; }
  hush() { if (!this.node) return; const t = this.ctx.currentTime; this.fade.gain.setTargetAtTime(0, t, 0.025); this.node.stop(t + 0.15); this.node = null; }
  stop() { this.hush(); this.line = null; }
  /** The question before leaving is up: hold the breath, and carry on from there. */
  rest(on) { if (on === this.still) return; this.still = on; if (on) this.hush(); else this.play(); }
  /** One moment. The sound card's clock leads while there is sound, so that lips and voice cannot drift apart. */
  update(dt) { if (!this.line || this.still) return; this.at = this.node && this.ctx.state === 'running' ? Math.max(this.at, this.ctx.currentTime - this.began - (this.ctx.outputLatency || 0)) : this.at + dt; if (this.at >= this.line.length) { this.node = null; this.line = null; } }
  close() { this.stop(); const l = this.level; if (l) setTimeout(() => l.disconnect(), 300); }
}

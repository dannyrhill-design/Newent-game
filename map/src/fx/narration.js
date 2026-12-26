import WORDS from '../narration.json' with { type: 'json' };

const LATE = 1; // seconds behind its time at which a line is left out, rather than said over the wrong picture
const UNDER = 0.4; // how loud the music stays beneath the voice

/** The lines of a scene, each { at, text, long, data }: when, from src/narration.json; the recording, from tools/make_narration.py. */
export const script = (scene, takes) => WORDS[scene].map((l, i) => { if (takes[i]?.text !== l.text) throw new Error(`Not recorded: ${l.text}`); return { ...takes[i], ...l }; });

/** What is being said `t` seconds into a scene. */
export const lineAt = (lines, t) => lines.find((l) => t >= l.at && t < l.at + l.long)?.text ?? '';

/**
 * The narrator, over the film that begins a new game and over the three endings. Every line has its own recording and starts
 * at its own second of the scene, so the voice keeps with the picture however slowly that is drawn.
 */
export class Narration {
  /** `base`: where the recordings are; `caption` shows a line of text under the picture. */
  constructor(sound, base, caption) { Object.assign(this, { sound, base, caption, coming: new Map(), scene: null, live: [], level: 1 }); }

  /** Fetch a scene's recordings ahead of time. */
  ready(scene) {
    if (!this.coming.has(scene)) this.coming.set(scene, fetch(`${this.base}narration-${scene}.json`).then((r) => { if (!r.ok) throw new Error(`Narration: ${r.status}`); return r.json(); }).then((takes) => script(scene, takes)).catch((e) => { this.coming.delete(scene); throw e; }));
    return this.coming.get(scene);
  }

  /** The scene begins. If the recordings are still on their way, the lines whose time has passed are left out. `choose` may pick some of them and give them other times. */
  async begin(scene, choose = (lines) => lines) {
    this.stop(0); const mine = (this.scene = { lines: null, next: 0 });
    try { const lines = await this.ready(scene); if (this.scene === mine) mine.lines = choose(lines); } catch (e) { console.warn('No narration:', e); }
  }

  /** Whether the recordings are here, and whether the last of them has been said `t` seconds into the scene. */
  get here() { return !!this.scene?.lines; }
  done(t) { const l = this.scene?.lines?.at(-1); return !this.scene || (!!l && t > l.at + l.long) || this.scene.lines?.length === 0; }

  /** Every frame, `t` seconds into the scene. `shown`: with captions. `level` is then how loud the music should be, 0 to 1. */
  update(t, dt, shown = true) {
    const { lines } = this.scene ?? {}; if (!lines) return;
    while (lines[this.scene.next]?.at <= t) { const l = lines[this.scene.next++]; if (t - l.at < LATE) this.say(l); }
    const text = lineAt(lines, t); this.caption(shown ? text : ''); this.level += ((text && this.sound.ctx ? UNDER : 1) - this.level) * (1 - Math.exp(-dt * (text ? 4 : 0.9)));
  }

  /** Lines may overlap, so that the echo of one hangs on into the next. */
  async say({ data }) {
    const { ctx, cabinet } = this.sound, mine = this.scene; if (!ctx) return;
    try {
      const take = await ctx.decodeAudioData(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer); if (this.scene !== mine) return;
      const s = ctx.createBufferSource(), g = ctx.createGain(), one = { s, g }; s.buffer = take; g.gain.value = 1.15; s.connect(g).connect(cabinet); /* the town itself is silent during these scenes */ s.onended = () => { g.disconnect(); this.live = this.live.filter((x) => x !== one); }; this.live.push(one); s.start();
    } catch (e) { console.warn('A line was not heard:', e); }
  }

  /** The scene is over, or has been skipped. Its recordings are let go. */
  stop(seconds = 0.4) {
    if (!this.scene) return; this.scene = null; this.coming.clear(); this.caption(''); this.level = 1;
    for (const { s, g } of this.live) { const t = this.sound.ctx.currentTime; g.gain.setTargetAtTime(0, t, seconds / 4 + 0.005); s.stop(t + seconds + 0.02); } this.live = [];
  }
}

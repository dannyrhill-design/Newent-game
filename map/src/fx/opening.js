/** What is being said `t` seconds into the announcement. `lines` are [from, text]; after `end` nothing is. */
export const spokenAt = ({ lines, end }, t) => (t === null || t >= end ? '' : lines.findLast(([from]) => t >= from)?.[1] ?? '');

/**
 * The announcement as you fly into the globe. The recording is made by tools/make_opening.py. It goes on through the
 * landing, and however the flight is cut short; only the menu, the Beast or starting over end it early.
 */
export class Opening {
  /** `caption` shows a line of text under the picture. */
  constructor(sound, url, caption) { this.sound = sound; this.url = url; this.caption = caption; this.turn = 0; this.mine = null; this.words = null; }

  async load() { this.words = await this.sound.record(this.url); }

  /** Call from the click that begins the game, after `sound.start`: browsers allow no sound before it. */
  async begin() {
    const turn = ++this.turn; try { await (this.loading ??= this.load()); } catch (e) { this.loading = null; console.warn('No announcement:', e); return; }
    if (turn !== this.turn || !this.sound.ctx) return;
    this.sound.music?.duck(true); const said = this.sound.say(this.url); this.mine = this.sound.saying; await said.catch((e) => { console.warn('No announcement:', e); this.stop(); });
  }

  /** Every frame. Shows the words, and brings the music back once they are over. */
  update() {
    if (!this.mine) return; if (this.sound.saying !== this.mine) { this.mine = null; return; } // the Beast has taken over, with the caption and the music
    const t = this.sound.said(); this.caption(spokenAt(this.words, t)); if (t !== null && t >= this.words.end) { this.sound.music?.duck(false); this.mine = null; }
  }

  stop() { this.turn++; if (!this.mine) return; if (this.sound.saying === this.mine) { this.sound.hush(); this.sound.music?.duck(false); this.caption(''); } this.mine = null; }
}

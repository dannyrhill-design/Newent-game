/**
 * The two endings are films, made beforehand. Where they are is in catacombs/films.json, which can be changed without
 * building the game again. If a film can't be had, its words are shown instead, so the game always ends.
 */
const WORDS = { triumph: ['Newent is His', 'The seven vials are poured. The stone wakes. He rises, and the bells of the town above ring by themselves.\n\nYou came down of your own will. You will not be going back up.'], failure: ['You have failed.', 'The Forsaken is dead.'] };
const LATER = 3300; // milliseconds from the first line of the failure to the second, as in its film and in catacombs.css
export class Films {
  constructor(base = './') { this.base = base; this.about = null; this.ready = {}; }
  read() { return (this.about ??= fetch(`${this.base}catacombs/films.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null)); }
  /** The tallest that the screen, the line and the quality chosen are good for. */
  static size(sizes, { quality, coarse, height = screen.height * devicePixelRatio, line = navigator.connection } = {}) { const slow = line?.saveData || /(^|-)(2g|3g)$/.test(line?.effectiveType || '') || (line?.downlink && line.downlink < 5), most = coarse || slow || quality === 'low' ? 720 : quality === 'medium' ? Math.min(1440, Math.max(720, height * 1.15)) : 1e4, all = [...sizes].sort((a, b) => b - a); return all.find((s) => s <= most) ?? all.at(-1); }
  /** Begin to fetch one, some time before it is wanted. */
  async prepare(name, how) {
    if (this.ready[name]) return this.ready[name]; return (this.ready[name] = this.read().then((a) => { if (!a?.[name]) return null; const v = document.createElement('video'), base = new URL(a.base, new URL(this.base, location.href)); v.playsInline = true; v.preload = 'auto'; v.src = new URL(`${name}-${Films.size(a[name].sizes, how)}.mp4`, base).href; v.broken = new Promise((f) => { v.addEventListener('error', () => { v.failed = true; f(); }, { once: true }); }); v.load(); return v; }));
  }
  /** Plays it over everything. Resolves once it is over, leaving the last, black picture up. */
  async show(name, host, { volume = 1, ...how } = {}) {
    const v = await this.prepare(name, how); if (v && !v.failed) {
      v.volume = volume; host.append(v); const over = new Promise((f) => v.addEventListener('ended', () => f('seen'), { once: true })), skip = new Promise((f) => { this.skip = () => { v.pause(); f('skipped'); }; }); let stuck; const wait = new Promise((f) => { stuck = setInterval(() => { if (v.currentTime === v.lastTime && !v.paused && ++v.still > 20) f('stuck'); else if (v.currentTime !== v.lastTime) v.still = 0; v.lastTime = v.currentTime; }, 1000); });
      try { await Promise.race([v.play(), v.broken]); } catch { v.controls = true; } const how_ = v.failed ? 'broken' : await Promise.race([over, skip, wait, v.broken.then(() => 'broken')]); clearInterval(stuck); const seen = v.currentTime > 5; v.pause(); v.removeAttribute('src'); v.load(); v.remove(); this.skip = null; if (how_ === 'seen' || how_ === 'skipped' || (how_ === 'broken' && seen && name === 'failure')) return how_;
    }
    const d = document.createElement('div'), h = document.createElement('h2'), p = document.createElement('p'); d.className = `words ${name}`; [h.textContent, p.textContent] = WORDS[name]; d.append(h, p); host.append(d); if (name === 'failure') [0, LATER].forEach((after, i) => setTimeout(() => { try { const u = new SpeechSynthesisUtterance(WORDS.failure[i]); u.rate = 0.7; u.pitch = 0.3; u.volume = volume; speechSynthesis.speak(u); } catch { /* no voice */ } }, after)); await new Promise((f) => setTimeout(f, name === 'failure' ? LATER + 4500 : 4500)); return 'words';
  }
}

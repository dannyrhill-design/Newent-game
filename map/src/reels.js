import { Films } from './catacombs/films.js';

/**
 * The cut scenes as films made beforehand (cutscenes/ in the repository): the opening, the Beast's lines and the flowers.
 * Which of them there are, and where, is in films/films.json, which can be changed without building the game again:
 * a name, or { id, sizes } for one that comes in sizes of its own.
 *
 * The game's own scene always goes on underneath, and the film is laid over it, in step with it: `follow`. So its sounds,
 * its captions and what happens next are the game's as ever, and where a film is missing, late or broken you simply see the scene.
 * Only the opening runs by itself, with its own sound: `run`.
 */
const LATE = 0.18; // seconds a film may be off before it is moved to where it should be

/** What is said in the opening, for those who read it: [from, to, text]. The times are those of cutscenes/src/tell.py. */
export const WORDS = [
  [1, 6.5, 'A thousand years ago, this valley belonged to something older than the stars.'],
  [7, 10.2, 'All he ever asked was that they kneel.'],
  [10.2, 13.4, 'Then one winter’s night, a few of them stood up.'],
  [13.9, 17.3, 'They had fire, and they had five magic flowers.'],
  [17.3, 19.1, 'It was enough.'],
  [19.1, 21.8, 'They buried the Forsaken, deep.'],
  [24, 26.8, 'They built a town on top of him.'],
  [26.8, 28.7, 'A merry little place.'],
  [28.7, 31.3, 'And after a while, it forgot.'],
  [31.6, 33.4, 'He didn’t.'],
  [33.4, 37.8, 'And in the winter of twenty twenty-seven, he began to dream.'],
  [38.3, 40.7, 'He dreamed of glass.'],
  [40.7, 43.6, 'And inside the dream, Newent went dark.'],
  [44.1, 47.9, 'Do not kneel to the Forsaken.'],
  [47.9, 53.4, 'Solve the puzzles, and save Newent from eternal darkness.'],
  [53.4, 55.8, 'Seek the Beast.'],
  [55.8, 57.2, 'He can help.'],
];
export const wordsAt = (t) => WORDS.find(([a, b]) => t >= a && t < b)?.[2] ?? '';

export class Reels {
  /** `host`: the element the films are shown in. `how()`: what decides their size, see Films.size. */
  constructor({ base = './', host, how = () => ({}), get = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)), make = () => document.createElement('video'), at = globalThis.location?.href }) { Object.assign(this, { base, host, how, get, make, at }); this.made = new Map(); this.now = null; this.running = false; }

  about() { return (this.known ??= this.get(new URL(`${this.base}films/films.json`, this.at).href).catch(() => null)); }

  /** Begin to fetch one, some time before it is wanted. Only the last few are kept, enough for every answer the Beast has ready. */
  prepare(name) {
    if (this.made.has(name)) return this.made.get(name).coming; const r = { name, film: null }; this.made.set(name, r);
    for (const [n, old] of this.made) if (this.made.size > 6 && n !== name && old !== this.now) this.forget(n);
    return (r.coming = this.about().then((a) => {
      const f = a?.films?.find((f) => (f.id ?? f) === name); if (!f || this.made.get(name) !== r) return null; const v = this.make(); v.playsInline = v.muted = true; v.preload = 'auto'; v.addEventListener('error', () => { r.film = null; if (this.now === r) this.clear(); }); v.src = new URL(`${name}-${Films.size(f.sizes ?? a.sizes, this.how())}.mp4`, new URL(a.base, this.at)).href; r.film = v; v.load(); return v;
    }));
  }

  forget(name) { const r = this.made.get(name); this.made.delete(name); if (r?.film) { r.film.pause(); r.film.removeAttribute('src'); r.film.load(); r.film = null; } }

  /** Could it be shown this moment? */
  ready(name) { return (this.made.get(name)?.film?.readyState ?? 0) >= 3; }

  /** Resolves when it can be shown, or after so many milliseconds. */
  async wait(name, ms) { const until = Date.now() + ms, v = await Promise.race([this.prepare(name), new Promise((f) => setTimeout(f, ms))]); while (v && !this.ready(name) && this.made.get(name)?.film && Date.now() < until) await new Promise((f) => setTimeout(f, 100)); return this.ready(name); }

  put(name) { const r = this.made.get(name); if (this.now === r) return r.film; this.clear(); this.now = r; if (this.host.dataset) this.host.dataset.film = name; this.host.replaceChildren(r.film); return r.film; }

  /**
   * Every picture of the scene it belongs to. `t`: how far that has got, `seen`: 0 to 1. Holds while `t` stands still.
   * Tells whether it covers everything, so that nothing need be drawn under it.
   */
  follow(name, t, seen) {
    if (this.now?.name !== name) { if (!this.ready(name)) { this.clear(); this.prepare(name); return false; } this.held = 0; this.last = -1; } const v = this.put(name), still = t === this.last; this.last = t; this.held = still ? this.held + 1 : 0;
    if (this.held > 2) { if (!v.paused) v.pause(); } else if (!still) { if (Math.abs(v.currentTime - t) > LATE && !v.seeking) v.currentTime = t; if (v.paused && !v.ended) v.play()?.catch(() => {}); }
    this.host.style.opacity = seen; return seen >= 1 && v.readyState >= 2;
  }

  /** The opening, by itself. `over` is called at its end, or with false if it breaks off. */
  run(name, { volume = 1, muted = false } = {}, over) {
    const v = this.put(name); this.running = true; this.over = over; this.host.style.opacity = 1; v.currentTime = 0; v.volume = volume; v.muted = muted; v.onended = () => this.ended(true); v.play()?.catch(() => { v.muted = true; v.play()?.catch(() => this.ended(false)); }); return v;
  }
  ended(whole) { if (!this.running) return; this.running = false; const f = this.over; this.over = null; f?.(whole); }

  get t() { return this.now?.film?.currentTime ?? 0; }
  hear(volume = 1) { const v = this.now?.film; if (v) { v.muted = false; v.volume = volume; } }
  hold(on) { const v = this.now?.film; if (!v || !this.running) return; if (on) v.pause(); else v.play()?.catch(() => {}); }

  /** Its last picture goes slowly, and leaves the game. */
  melt(seconds) { const r = this.now; if (!r) return; this.running = false; this.now = null; const v = r.film; this.made.delete(r.name); this.host.style.transition = `opacity ${seconds}s ease-in`; this.host.offsetWidth; this.host.style.opacity = 0; this.melting = setTimeout(() => { v?.remove(); this.host.style.transition = ''; }, seconds * 1000 + 100); }

  clear() { if (!this.now) return; const { name } = this.now; const broke = this.running; this.now = null; this.running = false; clearTimeout(this.melting); this.host.style.transition = ''; this.host.style.opacity = 0; this.host.replaceChildren(); this.forget(name); if (broke) { const f = this.over; this.over = null; f?.(false); } }
}

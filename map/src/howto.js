import LINES from './howto.json' with { type: 'json' };

/**
 * "How to play": an old document that unrolls over the page, read aloud by an old wizard while the words he is at light up.
 * The words are in howto.json and always show. Nothing here is fetched until it is first opened: the parchment and engravings
 * (tools/draw_howto.py), the typefaces, and the voice (tools/make_howto.py, to be run again when the words change).
 */

/** The lines for this player: some are about keys, some about a touch screen. Each keeps its number, by which its recording is found. */
export const linesFor = (touch) => LINES.map((line, n) => ({ ...line, n })).filter((l) => !l.for || l.for === (touch ? 'touch' : 'keys'));
/** Which word is being said `t` seconds into a line, -1 before the first. */
export const wordAt = (starts, t) => { let i = -1; while (i + 1 < starts.length && starts[i + 1] <= t) i++; return i; };
/** Seconds of quiet between one line and the next. */
export const rest = (line) => (line.is === 'title' ? 0.5 : line.is === 'head' ? 0.35 : line.is === 'motto' ? 0.9 : 0.8);

/** Reads lines aloud, one after another. Knows nothing of the page: `onWord(line, word)` says where it is, `onState` when that changes ('reading', 'still' or 'done'). */
export class Reader {
  constructor(lines, takes, ctx) { this.lines = lines; this.takes = takes; this.ctx = ctx; this.out = ctx.createGain(); this.out.connect(ctx.destination); this.heard = new Map(); this.line = 0; this.from = 0; this.state = 'still'; this.turn = 0; }

  sound(i) { const n = this.lines[i]?.n; if (n === undefined) return null; if (!this.heard.has(n)) this.heard.set(n, this.ctx.decodeAudioData(Uint8Array.from(atob(this.takes[n].data), (c) => c.charCodeAt(0)).buffer)); return this.heard.get(n); }

  /** Seconds into the line that is being read; below nought in the quiet before it. */
  get at() { return this.state === 'reading' && this.began !== undefined ? this.ctx.currentTime - this.began - (this.ctx.outputLatency || 0) : this.from; }

  async read(i = this.line, from = 0, wait = 0) {
    const turn = ++this.turn; this.cut(); this.line = i; this.from = from; this.began = undefined; this.become('reading');
    try { if (this.ctx.state === 'suspended') await this.ctx.resume(); const buffer = await this.sound(i); if (turn !== this.turn) return; this.sound(i + 1)?.catch?.(() => {});
      const s = this.source = this.ctx.createBufferSource(); s.buffer = buffer; s.connect(this.out); const start = this.ctx.currentTime + 0.03 + wait; this.began = start - from; s.start(start, from);
      s.onended = () => { if (turn !== this.turn) return; if (i + 1 < this.lines.length) this.read(i + 1, 0, rest(this.lines[i])); else { this.turn++; this.line = 0; this.from = 0; this.become('done'); } };
    } catch (e) { if (turn === this.turn) { this.turn++; this.become('still'); } console.warn('The reader stopped:', e); }
  }

  /** Stops where he is. He goes on from the beginning of the word he was at. */
  pause() { if (this.state !== 'reading') return; const starts = this.takes[this.lines[this.line].n].words, w = wordAt(starts, this.at); this.from = w < 0 ? 0 : starts[w]; this.turn++; this.cut(); this.become('still'); }
  resume() { return this.read(this.line, this.from); }
  cut() { if (this.source) { this.source.onended = null; try { this.source.stop(); } catch { /* not begun */ } this.source = null; } }
  become(state) { if (this.state !== state) { this.state = state; this.onState?.(state); } }
}

/** `volume()`: how loud he should be, 0 to 1. `still()`: no moving about, please. `onOpen` and `onClose`: for hushing the town. */
export function bindHowTo({ base = './', volume = () => 1, still = () => false, onOpen, onClose } = {}) {
  const box = document.querySelector('#howto'), page = box.querySelector('.page'), sheet = box.querySelector('.words'), [play, again, close] = box.querySelectorAll('.tools button'), hint = box.querySelector('.tools small');
  let open = false, back = null, reader = null, fetching = null, words = [], lit = null, passed = 0, handled = -1e9, ours = 0, ctx = null, dead = false;
  const touch = matchMedia('(pointer: coarse)').matches, lines = linesFor(touch);

  const write = () => {
    let side = 0; sheet.replaceChildren(...lines.map((l, i) => {
      const e = document.createElement(l.is === 'title' ? 'h2' : l.is === 'head' ? 'h3' : 'p'); e.className = `${l.is}${l.big ? ' big' : ''}${l.last ? ' last' : ''}`; if (l.is === 'title') e.id = 'howtotitle';
      if (l.picture) { const p = document.createElement('img'); p.src = `${base}howto/${l.picture}.webp`; p.alt = ''; p.className = side++ % 2 ? 'left' : 'right'; e.append(p); }
      words[i] = l.text.split(' ').map((w, k) => { const s = document.createElement('span'); s.textContent = w; s.dataset.at = `${i} ${k}`; e.append(s, ' '); return s; }); return e;
    }));
  };
  const type = async () => { const t = await (await fetch(`${base}howto/type.json`)).json(); await Promise.all(Object.entries(t).map(async ([k, d]) => document.fonts.add(await new FontFace(`Howto ${k}`, Uint8Array.from(atob(d), (c) => c.charCodeAt(0)).buffer).load()))); };
  const voice = async () => { const r = await fetch(`${base}howto/voice.json`); if (!r.ok) throw new Error(`voice: ${r.status}`); const takes = await r.json(); if (lines.some((l) => takes[l.n]?.says !== l.text)) throw new Error('the voice says something else'); return takes; };

  const say = () => { const s = reader?.state; play.disabled = !reader; play.textContent = dead ? 'No voice today' : !reader ? 'Fetching the reader' : s === 'reading' ? 'Pause' : s === 'done' || (!reader.line && !reader.from) ? 'Read to me' : 'Read on'; again.hidden = !reader || (s !== 'reading' && !reader.line && !reader.from); };
  const light = (line, word) => { // everything up to the word is read, and the word itself glows
    const to = line < 0 ? null : words[line]?.[word]; if (to === lit) return; lit?.classList.remove('now'); lit = to; to?.classList.add('now');
    const all = words.flat(), n = to ? all.indexOf(to) + 1 : 0; for (let i = Math.min(n, passed); i < Math.max(n, passed); i++) all[i].classList.toggle('read', i < n); passed = n; if (to) follow(to);
  };
  /** Keeps the word in the upper part of the view, but leaves the page alone for a while once the player has moved it. */
  const follow = (e, now = false) => {
    if (!now && performance.now() - handled < 4000) return; const r = e.getBoundingClientRect(), tall = page.clientHeight; if (!now && r.top > tall * 0.18 && r.bottom < tall * 0.55) return;
    ours = performance.now(); page.scrollTo({ top: page.scrollTop + r.top - tall * 0.32, behavior: still() ? 'auto' : 'smooth' });
  };
  const watch = () => { if (!open) return; if (reader?.state === 'reading') { reader.out.gain.value = volume(); const t = reader.at, w = wordAt(reader.takes[reader.lines[reader.line].n].words, t); if (w >= 0) light(reader.line, w); } requestAnimationFrame(watch); };
  const from = (line, word) => { if (!reader) return; handled = -1e9; reader.read(line, reader.takes[lines[line].n].words[word]); };
  const toggle = () => { if (!reader) return; if (reader.state === 'reading') reader.pause(); else { handled = -1e9; reader.resume(); } };

  const show = async () => {
    if (open) return; open = true; back = document.activeElement; if (!words.length) write(); box.hidden = false; document.body.classList.add('unrolled'); box.classList.remove('open'); page.scrollTop = 0; light(-1); handled = -1e9; onOpen?.(); say(); close.focus({ preventScroll: true }); requestAnimationFrame(watch);
    if (!reader) { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume().catch(() => {}); } // made in the press that opened the page, or a browser would keep it silent
    fetching ??= { type: type().catch((e) => console.warn('No old letters:', e)), voice: voice() };
    await Promise.race([fetching.type, new Promise((f) => setTimeout(f, 1200))]); if (!open) return; void box.offsetWidth; box.classList.add('open');
    try { const takes = await fetching.voice; reader ??= Object.assign(new Reader(lines, takes, ctx), { onState: say }); dead = false; } catch (e) { console.warn('No reader:', e); dead = true; fetching = null; say(); return; }
    if (!open) return; say(); if (reader.state !== 'reading') reader.read(0, 0, still() ? 0.3 : 1.2);
  };
  const hide = () => { if (!open) return; open = false; reader?.pause(); if (reader) { reader.line = reader.from = 0; reader.state = 'still'; } box.hidden = true; document.body.classList.remove('unrolled'); onClose?.(); back?.focus?.({ preventScroll: true }); back = null; };

  play.onclick = toggle; again.onclick = () => { handled = -1e9; page.scrollTo({ top: 0 }); light(-1); reader?.read(0); }; close.onclick = hide;
  sheet.onclick = (e) => { const s = e.target.closest('span'); if (s?.dataset.at && !String(getSelection())) from(...s.dataset.at.split(' ').map(Number)); };
  const byHand = () => { handled = performance.now(); }; for (const k of ['wheel', 'touchmove']) page.addEventListener(k, byHand, { passive: true }); page.addEventListener('pointerdown', (e) => { if (e.target === page) byHand(); });
  page.addEventListener('scroll', () => { if (performance.now() - handled < 1500 && performance.now() - ours > 1000) byHand(); }, { passive: true }); // still gliding from a flick
  document.addEventListener('visibilitychange', () => { if (document.hidden && open) reader?.pause(); });
  addEventListener('keydown', (e) => { // nothing typed here reaches the town
    if (!open) return; e.stopPropagation(); const move = { ArrowDown: 90, ArrowUp: -90, PageDown: page.clientHeight * 0.8, PageUp: page.clientHeight * -0.8, Home: -1e6, End: 1e6 }[e.code];
    if (move) { e.preventDefault(); byHand(); page.scrollBy({ top: move, behavior: still() || e.repeat ? 'auto' : 'smooth' }); }
    else if (e.code === 'Tab') { e.preventDefault(); const all = [play, again, close].filter((b) => !b.hidden && !b.disabled), i = all.indexOf(document.activeElement); all[(i + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus(); }
    else if (e.repeat) e.preventDefault(); else if (e.code === 'Escape') { e.preventDefault(); hide(); } else if (e.code === 'Space') { e.preventDefault(); toggle(); }
  }, true);
  addEventListener('keyup', (e) => { if (open && e.code === 'Space') e.preventDefault(); }, true); // or the space bar would press the button as well
  hint.textContent = touch ? 'Tap any word to hear it from there.' : 'Click any word to hear it from there. Space pauses, Esc closes.';
  return { show, hide, get open() { return open; }, get reader() { return reader; } };
}

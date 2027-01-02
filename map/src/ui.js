import { flower } from './flowers.js';
import { FULL, NEEDED } from './collection.js';
import { PUZZLES } from './world/lobbies.js';
import { tap } from './stick.js';
import { bindHowTo } from './howto.js';

const DEFAULTS = { name: '', count: true, quality: 'medium', calm: false, volume: 0.8, music: 0.7, sensitivity: 1, brightness: 1, flip: false, swap: false, steer: true };
export const JEFF = 'Jeff';
const $ = (q) => document.querySelector(q);

/** Title screen, pause menu and settings. */
export function bindUI() {
  let s = { ...DEFAULTS, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, quality: matchMedia('(pointer: coarse)').matches ? 'low' : 'medium' };
  try { s = { ...s, ...JSON.parse(localStorage.getItem('newent') || '{}') }; } catch { /* private browsing */ }
  if (!/^(low|medium|high|ultra)$/.test(s.quality)) s.quality = DEFAULTS.quality;
  const image = (q) => ({ image: q === 'low' ? 'mobile' : 'desktop', detail: q === 'low' ? DEFAULTS.quality : q }); // what the page calls each quality (QUALITY in main.js, which also decides how hard it snows)
  const form = $('form'), body = document.body; let cb = {}, noteTimer, shownFor;
  for (const [k, v] of Object.entries({ ...s, ...image(s.quality) })) { const f = form.elements[k]; if (f) f.type === 'checkbox' ? (f.checked = v) : (f.value = v); }
  // the front of the menu has only what everybody needs; everything else is on a second page behind "More options"
  const page = (more) => { form.classList.toggle('more', more); form.scrollTop = 0; $('#detail').hidden = form.elements.image.value === 'mobile'; }, turn = (more) => { page(more); $(more ? '#back' : '#more').focus({ preventScroll: true }); };
  $('#more').onclick = () => { calmDown(); turn(true); }; $('#back').onclick = () => turn(false); page(false);
  // whether the button can be pressed is the state's business alone (loading hides the whole menu), so that no way into the game can leave it switched off
  const enter = () => { if (!/^(ready|paused|film)$/.test(body.dataset.state)) return; body.dataset.state = 'playing'; window.newest?.begin(); document.activeElement?.blur(); cb.enter?.(); };
  const pause = () => { if (body.dataset.state !== 'playing') return; body.dataset.state = 'paused'; page(false); $('#enter').textContent = 'Return to game'; again.hidden = false; cb.leave?.(); $('#enter').focus(); };
  // the portrait: the eleven faces lie side by side in one picture, from well to bare bone, and between two of them the next fades in
  const layers = $('#life').querySelectorAll('s, u'); let seen = 100, turning = 0;
  const show = (n) => { seen = n; const k = (100 - n) / 10, a = Math.min(9, Math.floor(k)); layers.forEach((e, i) => { e.style.backgroundPositionX = `${(a + i) * 10}%`; }); layers[1].style.opacity = k - a; };
  const face = (to) => { cancelAnimationFrame(turning); const from = seen, t0 = performance.now(), long = Math.min(1600, Math.abs(to - from) * 60); if (long < 100 || s.calm) return show(to); const next = (t) => { const k = Math.min(1, Math.max(0, t - t0) / long); show(from + (to - from) * k); if (k < 1) turning = requestAnimationFrame(next); }; turning = requestAnimationFrame(next); };
  /** What the player is called: Jeff, unless they say otherwise. */
  const called = () => s.name.trim() || JEFF, label = () => { $('#tag').textContent = called(); }; label();
  form.onsubmit = (e) => { e.preventDefault(); enter(); };
  form.oninput = (e) => { const f = form.elements; const was = s.quality; s = { count: f.count.checked, name: f.name.value.slice(0, 16), quality: f.image.value === 'mobile' ? 'low' : f.detail.value, calm: f.calm.checked, volume: +f.volume.value, music: +f.music.value, sensitivity: +f.sensitivity.value, brightness: +f.brightness.value, flip: f.flip.checked, swap: f.swap.checked, steer: f.steer.checked }; try { localStorage.setItem('newent', JSON.stringify(s)); } catch { /* private browsing */ } label(); s.quality !== was ? cb.quality?.(s.quality) : cb.settings?.(s); };
  // restarting forgets the places found and the things collected, so when there are any it asks first
  const again = $('#again'), calmDown = () => { again.classList.remove('sure'); again.textContent = 'Restart'; $('#lose').textContent = ''; };
  again.onclick = () => { const { places = 0, finds = 0, tokens = 0, coins = 0, reds = 0, solved = 0 } = cb.progress?.() || {}, lost = [places && (places === 1 ? 'the one place you have found' : `the ${places} places you have found`), finds && (finds === 1 ? 'the one thing you have collected' : `the ${finds} things you have collected`), tokens && (tokens === 1 ? 'your game token' : `your ${tokens} game tokens`), solved && (solved === 1 ? 'the one puzzle you have solved' : `the ${solved} puzzles you have solved`), coins && (coins === 1 ? 'your gold coin' : `your ${coins} gold coins`), reds && (reds === 1 ? 'your red token' : `your ${reds} red tokens`)].filter(Boolean); if (lost.length && !again.classList.contains('sure')) { again.classList.add('sure'); again.textContent = 'Yes, restart'; $('#lose').textContent = `This forgets ${lost.length > 1 ? `${lost.slice(0, -1).join(', ')} and ${lost.at(-1)}` : lost[0]}, and puts you somewhere new with full life. Your settings stay.`; return; } calmDown(); body.dataset.state = 'loading'; cb.again?.(); };
  $('#enter').addEventListener('click', calmDown);
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && form.classList.contains('more') && /^(ready|paused)$/.test(body.dataset.state)) return turn(false); if (e.code === 'Escape' || e.code === 'KeyP') pause(); });
  tap($('#pause'), pause);
  // the collection: a picture of each thing found, and a gap for each one still out there
  const shelf = $('#collection'); let shut = null, from = null;
  const closeShelf = () => { if (!shut) return; const f = shut; shut = null; shelf.hidden = true; from?.focus?.(); from = null; f(); };
  const openShelf = (finds, has, pictures, worn, onClose) => {
    if (shut) return; shut = onClose; from = body.dataset.state === 'playing' ? null : document.activeElement; const n = finds.filter((f) => has(f.id)).length;
    shelf.querySelector('p').textContent = `${n || 'None'}${n ? ' collected' : ' collected yet'}.${n === finds.length ? ' There are no more.' : ` Any ${NEEDED} are enough to save Newent. To do everything, find ${FULL} and solve every puzzle.`}`;
    shelf.querySelector('ul').replaceChildren(...finds.map((f) => { const li = document.createElement('li'), put = (tag, o) => li.append(Object.assign(document.createElement(tag), o)); if (has(f.id)) { put('img', { src: `${pictures}${f.id}.webp`, alt: '' }); put('b', { textContent: f.name }); put('small', { textContent: f.about }); } else { li.className = 'gap'; put('i', {}); put('b', { textContent: 'Not found yet' }); } return li; }));
    const on = shelf.querySelector('.worn'); on.hidden = !worn.length; on.querySelector('dl').replaceChildren(...worn.flatMap((w) => [Object.assign(document.createElement('dt'), { textContent: w.name }), Object.assign(document.createElement('dd'), { textContent: w.about })]));
    shelf.hidden = false; shelf.scrollTop = 0; shelf.querySelector('button').focus({ preventScroll: true });
  };
  shelf.querySelector('button').onclick = closeShelf; for (const b of document.querySelectorAll('.finds')) tap(b, () => cb.collection?.());
  addEventListener('keydown', (e) => { if (!shut) return; e.stopPropagation(); if (e.code === 'Tab') { e.preventDefault(); shelf.querySelector('button').focus(); } if (/^(Escape|KeyC)$/.test(e.code) && !e.repeat) { e.preventDefault(); closeShelf(); } }, true); // nothing typed here reaches the town
  const howto = bindHowTo({ base: import.meta.env?.BASE_URL, volume: () => s.volume, still: () => s.calm, onOpen: () => cb.reading?.(true), onClose: () => cb.reading?.(false) }); $('#help').onclick = howto.show;
  // the totals for everyone, asked for each time the page is opened; without an answer there is no such part of the page
  const tell = async () => { const t = await cb.totals?.(), box = $('#totals'); box.hidden = !t; if (!t) return; for (const e of box.querySelectorAll('[data-total]')) e.textContent = t[e.dataset.total].toLocaleString('en-GB'); const day = new Date(t.since); box.querySelector('small').textContent = isNaN(day) ? '' : `Counted since ${day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}.`; };
  const about = $('#about'); $('#who').onclick = () => { calmDown(); about.showModal(); tell(); }; about.querySelector('button').onclick = () => about.close(); // Escape closes it too, and the browser keeps the keys inside it
  // a question with two answers. Escape is the same as no; asking null takes the question away unanswered
  const box = $('#ask'); let answer = null; const settle = (yes) => { if (!answer) return; const f = answer; answer = null; box.hidden = true; f(yes); }, [yes, no] = box.querySelectorAll('button'); yes.onclick = () => settle(true); no.onclick = () => settle(false);
  const ask = (title, text, y, n, f) => { if (title === null) { answer = null; box.hidden = true; return; } answer = f; box.querySelector('h2').textContent = title; box.querySelector('p').textContent = text; yes.textContent = y; no.textContent = n; box.hidden = false; no.focus({ preventScroll: true }); };
  addEventListener('keydown', (e) => { if (!answer) return; e.stopPropagation(); if (e.code === 'Tab' || /^Arrow/.test(e.code)) { e.preventDefault(); (document.activeElement === no ? yes : no).focus(); } if (e.repeat) { e.preventDefault(); return; } if (e.code === 'Escape' || e.code === 'KeyN') { e.preventDefault(); settle(false); } if (e.code === 'KeyY') { e.preventDefault(); settle(true); } }, true);
  // the questions for the Beast: a number, or the arrows and Enter, or a press. Escape still stops the game, and they are there again after it
  let asking = null; const chosen = (id) => { if (!asking || body.dataset.state !== 'playing') return; const { f } = asking; asking = null; $('#questions').hidden = true; document.activeElement?.blur(); f(id); };
  addEventListener('keydown', (e) => {
    if (!asking || body.dataset.state !== 'playing') return; const all = [...$('#questions').querySelectorAll('button')], at = all.indexOf(document.activeElement), n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1], step = { ArrowDown: 1, KeyS: 1, ArrowUp: -1, KeyW: -1, Tab: e.shiftKey ? -1 : 1 }[e.code]; if (e.code === 'Escape' || e.code === 'KeyP') return;
    e.stopPropagation(); if (step) { e.preventDefault(); if (!e.repeat) all[at < 0 ? (step > 0 ? 0 : all.length - 1) : (at + step + all.length) % all.length].focus(); } else if (!e.repeat && n && asking.list[n - 1]) { e.preventDefault(); chosen(asking.list[n - 1].id); } else if (e.repeat || !/^(Enter|Space)$/.test(e.code)) e.preventDefault();
  }, true);
  return {
    settings: s, howto, called, on: (c) => (cb = c), pause, enter,
    progress: (k, label) => { $('#bar').style.transform = `scaleX(${Math.min(1, k)})`; if (label) $('#status').textContent = label; },
    /** The front page. With nothing begun there is only a game to start; otherwise it can be returned to or restarted. */
    ready: (says) => { page(false); const fresh = !!cb.fresh?.() || !!says; body.dataset.state = 'ready'; $('#enter').textContent = says || (fresh ? 'Start' : 'Return to game'); again.hidden = fresh; $('#enter').focus({ preventScroll: true }); },
    /** After an ending: how many have been found, and, if any are left, whether to search for them. `f` is called if so. null takes it away. */
    others: (news, f) => { const o = $('#others'), [yes, no] = o.querySelectorAll('button'); o.hidden = !news; if (!news) return; o.querySelector('h2').textContent = news.title; o.querySelector('p').textContent = news.text; yes.hidden = no.hidden = !news.ask; no.onclick = () => { o.hidden = true; $('#enter').focus({ preventScroll: true }); }; yes.onclick = () => { o.hidden = true; calmDown(); body.dataset.state = 'loading'; f(); }; },
    /** While the film is on. `mute`: the browser allows no sound yet, so there is a button that starts it. */
    film: (on, mute = false) => { if (on) body.dataset.state = 'film'; $('#film').hidden = !on; $('#hear').hidden = !mute; },
    onFilm: ({ skip, hear }) => { const listen = () => { $('#hear').hidden = true; hear(); }; $('#skip').onclick = skip; $('#hear').onclick = listen; addEventListener('keydown', (e) => { if (body.dataset.state !== 'film' || e.repeat || !/^(Space|Enter|Escape)$/.test(e.code)) return; e.preventDefault(); e.stopPropagation(); if (e.target.id === 'hear' && e.code !== 'Escape') listen(); else skip(); }, true);  document.addEventListener('pointerdown', () => { if (body.dataset.state === 'film' && document.pointerLockElement) skip(); }); /* with the mouse held for the walk, the button can't be pointed at */ },
    /** The menu's music is waiting for a first press, anywhere. */
    silent: (on) => { $('#sound').hidden = !on; },
    fail: (m) => { body.dataset.state = 'failed'; $('#status').textContent = m; },
    note: (t, seconds = 4.2) => { const n = $('#note'); n.textContent = t; n.classList.add('on'); clearTimeout(noteTimer); noteTimer = setTimeout(() => n.classList.remove('on'), seconds * 1000); },
    caption: (t) => { if ($('#caption').textContent !== t) $('#caption').textContent = t; }, meeting: (on) => body.classList.toggle('meeting', on),
    /** One of the endings: 'room' takes everything off the screen but the way to walk and what the space bar does, 'scene' that too, and '' puts it all back. */
    ending: (part) => { body.classList.toggle('ending', !!part); body.classList.toggle('scene', part === 'scene'); },
    /** The last words, then how to go on; nothing takes them away. */
    saved: (words = '', more = '') => { const s = $('#saved'), [p, small] = s.children; if (p.textContent !== words) p.textContent = words; if (small.textContent !== more) small.textContent = more; if (words) s.offsetWidth; s.classList.toggle('on', !!words); s.classList.toggle('done', !!more); },
    collection: openShelf, collected: (n) => { for (const b of document.querySelectorAll('.finds')) b.textContent = `Collection, ${n}`; },
    /** What you can ask the Beast: `list` of { id, asks }. `f` is called with the id of the one chosen, or null for none. An empty list takes the questions away. */
    questions: (list, f, title = 'Ask the Beast') => {
      const q = $('#questions'), row = q.querySelector('ol'); asking = list?.length ? { list, f } : null; q.hidden = !asking; if (!asking) return; q.querySelector('h2').textContent = title; q.querySelector(':scope > button').hidden = title === 'Salad?';
      row.replaceChildren(...list.map(({ id, asks }, i) => { const li = document.createElement('li'), b = document.createElement('button'), k = document.createElement('kbd'); b.type = 'button'; k.textContent = i + 1; b.append(k, asks); b.onclick = () => chosen(id); li.append(b); return li; })); q.querySelector(':scope > button').onclick = () => chosen(null); row.querySelector('button').focus({ preventScroll: true });
    },
    /** Life: how much, how much it just moved by (0 for no show of it), and whether something is drinking it. */
    wears: ({ eye, hat }) => { const m = $('#life'); m.classList.toggle('eye', eye); m.classList.toggle('hat', hat); },
    life: (n, by = 0) => { const m = $('#life'); m.setAttribute('aria-valuenow', n); face(n); m.classList.toggle('low', n <= 30); m.classList.toggle('bare', n <= 45); const still = () => { for (const e of [m, $('#hurt')]) e.classList.remove('lost', 'won'); }; if (!by) still(); if (Math.abs(by) > 1) { clearTimeout(shownFor); shownFor = setTimeout(still, 1700); for (const [e, c] of [[m, by < 0 ? 'lost' : 'won'], [$('#hurt'), by < 0 ? 'lost' : 'won']]) { e.classList.remove('lost', 'won'); void e.offsetWidth; e.classList.add(c); } m.lastElementChild.textContent = `${by < 0 ? '−' : '+'}${Math.abs(by)}`; } },
    /** Time is taking it, too: a red shimmer round the portrait. */
    /** Something did you good: the shimmer flares green, even when there was nothing to mend. */
    gave: () => { const m = $('#life'); clearTimeout(shownFor); m.classList.remove('lost', 'won'); void m.offsetWidth; m.lastElementChild.textContent = ''; m.classList.add('won'); shownFor = setTimeout(() => { for (const e of [m, $('#hurt')]) e.classList.remove('lost', 'won'); }, 1700); },
    ebb: (on) => { $('#life').classList.toggle('ebbing', on); },
    drain: (on) => { $('#hurt').classList.toggle('drain', on); $('#life').classList.toggle('drain', on); },
    /** The end of the game. The button waits a moment, so that a key already held down does not press it. */
    over: (how) => { if (body.dataset.state !== 'playing') return; body.dataset.state = 'over'; cb.leave?.(); $('#how').textContent = how; $('#ended').textContent = `Game Over, ${called()}`; const o = $('#over'), b = o.querySelector('button'); o.hidden = false; b.disabled = true; setTimeout(() => { b.disabled = false; b.focus({ preventScroll: true }); }, 1400); b.onclick = () => { o.hidden = true; body.dataset.state = 'loading'; cb.again?.(); }; },
    purse: ({ tokens, coins, reds }) => { const p = $('#purse'), put = (n, kind, name) => { const b = document.createElement('i'); b.className = kind; b.title = name; p.append(b, `${n}`); }; p.replaceChildren(); p.hidden &&= !tokens && !coins && !reds; /* once there has been one, it says 0 when they are gone */ if (!p.hidden) put(tokens, 'token', 'Game tokens'); if (coins) put(coins, 'coin', 'Gold coins'); if (reds) put(reds, 'red', 'Red tokens'); },
    act: (t) => { const b = $('#act'); b.hidden = !t; if (t) b.lastElementChild.textContent = t; }, /** The button that opens the map to teleport by, there only while it can be done. */
    jump: (on, price) => { const b = $('#jump'), n = b.querySelector('b'); if (b.hidden === on) b.hidden = !on; if (n.textContent !== `${price}`) { n.textContent = price; b.setAttribute('aria-label', `Teleport for ${price} tokens`); } }, warping: (on) => body.classList.toggle('warping', on), onJump: (f) => tap($('#jump'), (e) => { e.currentTarget.blur(); f(); }), onAct: (f) => tap($('#act'), (e) => { e.currentTarget.blur(); f(); }), arcade: (on) => { $('#arcade').hidden = !on; return $('#arcade'); },
    /** The five flowers under the portrait, once the puzzles are open: grey until solved. `wait` is one that is solved but still coming to life, and `fresh` one that has just done so. */
    flowers: (quest, wait = null, fresh = null) => {
      const row = $('#flowers'), lit = (p) => quest.solved.has(p.id) && p.id !== wait; row.hidden = !quest.open; if (!row.children.length) row.innerHTML = PUZZLES.map((p) => `<li>${flower(p.flower)}</li>`).join('');
      PUZZLES.forEach((p, i) => { const li = row.children[i]; li.className = `${lit(p) ? 'lit' : ''}${p.id === fresh ? ' fresh' : ''}`; li.title = `${p.place}: ${lit(p) ? 'solved' : 'not solved yet'}`; li.setAttribute('aria-label', li.title); });
    },
    /** While you are in a puzzle: the way to quit it, and the time left if `t` gives one. null when it is over. */
    clock: (t, low = false) => { const c = $('#trial'); c.hidden = t === null; body.classList.toggle('trial', t !== null); if (t === null) return; const b = c.querySelector('b'); if (b.textContent !== t) b.textContent = t; b.hidden = !t; c.classList.toggle('low', low); },
    onQuit: (f) => tap($('#trial button'), (e) => { e.currentTarget.blur(); f(); }),
    ask,
    fps: (f, k) => { $('#fps').textContent = `${Math.round(f)} fps, ${Math.round(k * 100)}% size`; },
  };
}

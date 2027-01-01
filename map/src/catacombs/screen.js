import { tap } from '../stick.js';

/** Everything on the screen that isn't the picture: the front page and pause menu, the clock, the vials, captions, the map. */
const $ = (q) => document.querySelector(q);
export function bindScreen(settings) {
  const body = document.body, form = $('#menu'), field = form.elements; let on = {}, s = settings, timer;
  for (const [k, v] of Object.entries(s)) if (field[k]) field[k].type === 'checkbox' ? (field[k].checked = v) : (field[k].value = v);
  const state = (v) => { body.dataset.state = v; }, is = (v) => body.dataset.state === v;
  const go = () => { if (!is('ready') && !is('paused')) return; state('playing'); window.newest?.begin(); document.activeElement?.blur(); on.enter?.(); }, pause = () => { if (!is('playing')) return; state('paused'); $('#enter').textContent = 'Go on'; $('#again').hidden = false; on.leave?.(); $('#enter').focus({ preventScroll: true }); };
  form.onsubmit = (e) => { e.preventDefault(); go(); }; form.oninput = (e) => { const f = field; s = { quality: f.quality.value, calm: f.calm.checked, volume: +f.volume.value, music: +f.music.value, sensitivity: +f.sensitivity.value, brightness: +f.brightness.value, flip: f.flip.checked, swap: f.swap.checked, steer: f.steer.checked }; on.settings?.(s, e.target.name); };
  addEventListener('keydown', (e) => { if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') { if (body.classList.contains('charted')) return map(false); pause(); } if (e.code === 'KeyM' && is('playing')) map(!body.classList.contains('charted')); if (e.code === 'Space' && is('playing')) on.act?.(); });
  const sure = $('#again'), sureOff = () => { sure.classList.remove('sure'); sure.textContent = 'Start over'; }; sure.onclick = () => { if (!sure.classList.contains('sure')) { sure.classList.add('sure'); sure.textContent = 'Yes, forget this game'; return; } on.again?.(); }; $('#enter').addEventListener('click', sureOff);
  const home = $('#home'); home.onclick = () => on.home?.(); const map = (big) => { body.classList.toggle('charted', big); $('#map').setAttribute('aria-pressed', big); on.map?.(big); }; tap($('#map'), (e) => { e.currentTarget?.blur?.(); map(!body.classList.contains('charted')); }); tap($('#act'), (e) => { e.currentTarget?.blur?.(); on.act?.(); }); tap($('#pause'), pause);
  const vials = $('#vials'); vials.innerHTML = Array.from({ length: 7 }, () => '<li><svg viewBox="0 0 20 34" aria-hidden="true"><path class="in" d="M4 15h12v13a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M7 2h6M8 3v7L3 14v14a5 5 0 0 0 5 5h4a5 5 0 0 0 5-5V14l-5-4V3" fill="none"/></svg></li>').join('');
  return {
    on: (o) => Object.assign(on, o), state, is, pause, go, get settings() { return s; }, map,
    progress: (k, label) => { $('#bar').style.transform = `scaleX(${Math.min(1, k)})`; if (label) $('#status').textContent = label; },
    ready: (goingOn, says) => { state('ready'); const b = $('#enter'); b.disabled = false; b.textContent = says || (goingOn ? 'Continue' : 'Go below'); $('#again').hidden = !goingOn; b.focus({ preventScroll: true }); },
    fail: (m) => { state('failed'); $('#status').textContent = m; },
    clock: (t, late) => { const c = $('#clock'); if (c.textContent !== t) c.textContent = t; c.classList.toggle('late', late); },
    vials: (n, fresh) => { [...vials.children].forEach((li, i) => { li.className = `${i < n ? 'full' : ''}${fresh && i === n - 1 ? ' fresh' : ''}`; }); vials.setAttribute('aria-label', `${n} of 7 vials found`); },
    act: (t) => { const b = $('#act'); b.hidden = !t; if (t) b.lastElementChild.textContent = t; },
    note: (t, sec = 4.5) => { const n = $('#note'); n.textContent = t; n.classList.add('on'); clearTimeout(timer); timer = setTimeout(() => n.classList.remove('on'), sec * 1000); },
    caption: (t) => { if ($('#caption').textContent !== t) $('#caption').textContent = t; }, place: (t) => { $('#map span').textContent = t; }, fps: (t) => { $('#fps').textContent = t; },
    canvas: () => $('#map canvas'), film: () => { state('film'); return $('#film'); }, skippable: (f) => { const b = $('#skip'); b.hidden = !f; b.onclick = f; }, close: (f) => { const b = $('#close'); $('#skip').hidden = true; b.hidden = false; b.classList.add('on'); b.onclick = f; b.focus({ preventScroll: true }); },
  };
}

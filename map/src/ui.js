const DEFAULTS = { quality: 'medium', weather: 'random', calm: false, volume: 0.8, music: 0.7, sensitivity: 1, brightness: 1 };
const $ = (q) => document.querySelector(q);

/** Title screen, pause menu and settings. */
export function bindUI() {
  let s = { ...DEFAULTS, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, quality: matchMedia('(pointer: coarse)').matches ? 'low' : 'medium' };
  try { s = { ...s, ...JSON.parse(localStorage.getItem('newent') || '{}') }; } catch { /* private browsing */ }
  if (s.weather === 'rain') s.weather = 'snow'; // saved before the snow came
  const form = $('form'), body = document.body; let cb = {}, noteTimer;
  for (const [k, v] of Object.entries(s)) { const f = form.elements[k]; if (f) f.type === 'checkbox' ? (f.checked = v) : (f.value = v); }
  const enter = () => { if (body.dataset.state !== 'ready' && body.dataset.state !== 'paused') return; body.dataset.state = 'playing'; document.activeElement?.blur(); cb.enter?.(); };
  const pause = () => { if (body.dataset.state !== 'playing') return; body.dataset.state = 'paused'; $('#enter').textContent = 'Go back out'; cb.leave?.(); $('#enter').focus(); };
  form.onsubmit = (e) => { e.preventDefault(); enter(); };
  form.oninput = (e) => { const f = form.elements; s = { quality: f.quality.value, weather: f.weather.value, calm: f.calm.checked, volume: +f.volume.value, music: +f.music.value, sensitivity: +f.sensitivity.value, brightness: +f.brightness.value }; try { localStorage.setItem('newent', JSON.stringify(s)); } catch { /* private browsing */ } e.target.name === 'quality' ? cb.quality?.(s.quality) : cb.settings?.(s); };
  addEventListener('keydown', (e) => { if (e.code === 'Escape' || e.code === 'KeyP') pause(); });
  $('#pause').onclick = pause; $('#torch').onclick = () => cb.torch?.();
  return {
    settings: s, on: (c) => (cb = c), pause,
    progress: (k, label) => { $('#bar').style.transform = `scaleX(${Math.min(1, k)})`; if (label) $('#status').textContent = label; },
    ready: () => { body.dataset.state = 'ready'; $('#enter').disabled = false; $('#enter').focus({ preventScroll: true }); },
    fail: (m) => { body.dataset.state = 'failed'; $('#status').textContent = m; },
    note: (t) => { const n = $('#note'); n.textContent = t; n.classList.add('on'); clearTimeout(noteTimer); noteTimer = setTimeout(() => n.classList.remove('on'), 4200); },
    caption: (t) => { if ($('#caption').textContent !== t) $('#caption').textContent = t; }, meeting: (on) => body.classList.toggle('meeting', on),
    torch: (on) => $('#torch').setAttribute('aria-pressed', on), fps: (f, k) => { $('#fps').textContent = `${Math.round(f)} fps, ${Math.round(k * 100)}% size`; },
  };
}

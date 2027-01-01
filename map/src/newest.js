/**
 * Sees to it that you play the newest version. A phone often brings a page back just as it was, days later, without asking the website.
 *
 * Every build leaves its own mark in its pages and in `version.json` (`stamp` in vite.config.js), and writes this function into the
 * head of each page, so that it works even where the rest of an old copy no longer does. It asks for `version.json` past everything
 * that is kept: when the page opens, when you come back to it, and every quarter of an hour. If there is a newer one, and you haven't
 * begun to play, the page is fetched again under an address nobody can have kept. Once you have begun it never takes the game away from
 * you: the menu then offers it. No imports in here, and nothing outside the function: it is turned into text.
 */
export function newest(build, w = window) {
  const { document: d, location: l } = w, MARK = 'v', url = new URL(l.href), tried = url.searchParams.get(MARK), EVERY = 15 * 60e3;
  if (tried !== null) { url.searchParams.delete(MARK); w.history.replaceState(w.history.state, '', url.href); }
  let begun = false, going = false, last = 0;
  const offer = () => { const o = d.querySelector('#newer'); if (o) { o.hidden = false; o.onclick = go; } };
  let next = null; const go = () => { if (going) return; going = true; const u = new URL(l.href); u.searchParams.set(MARK, `${next}.${Math.floor(Date.now() / 60e3).toString(36)}`); l.replace(u.href); };
  const look = async () => {
    last = Date.now(); let found; const stop = new AbortController(), late = w.setTimeout(() => stop.abort(), 4000);
    try { const r = await w.fetch(`./version.json?${Math.floor(last / 60e3).toString(36)}`, { cache: 'no-store', signal: stop.signal }); found = r.ok ? (await r.json()).build : null; } catch { /* no connection, or an old website: play on */ } finally { w.clearTimeout(late); }
    if (typeof found !== 'string' || !/^[0-9a-f]{8,}$/.test(found) || found === build || going) return false;
    if (tried?.split('.')[0] === found) return false; // it was fetched afresh and is still the old one: the new one isn't all there yet
    next = found; if (begun) { offer(); return false; } go(); return true;
  };
  const again = () => { if (!d.hidden && Date.now() - last > 60e3) look(); };
  d.addEventListener('visibilitychange', again); w.addEventListener('pageshow', (e) => { if (e.persisted) look(); }); w.setInterval(() => { if (Date.now() - last > EVERY) again(); }, 60e3);
  const first = look();
  return { look, begin: () => { begun = true; }, /** Settles once the first look is over; never, if the page is about to be fetched again. Waits no longer than `most` milliseconds. */ settled: (most = 1500) => Promise.race([first.then((leaving) => (leaving ? new Promise(() => {}) : null)), new Promise((ok) => { w.setTimeout(ok, most); })]) };
}

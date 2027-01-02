/**
 * Every file of the game is asked for under an address that changes when the file does: `sounds/rain.mp3?h=1a2b3c4d`. The website, and the
 * network in front of it, keep each address for a month, so without this a changed file with the same name would stay the old one
 * until somebody cleared it there; and with it an unchanged one is never fetched again.
 *
 * The build (`stamp` in vite.config.js) works out the marks and writes this function, with them, into `assets/marks-*.js`, which each page
 * loads first. So nothing else in the code has to know, and while you work on the game there are no marks. Pictures that a stylesheet
 * asks for by itself don't pass through here. No imports, and nothing outside the function: it is turned into text.
 * `all`: path to mark.
 */
export function marks(all, w = window) {
  const base = w.document.baseURI, root = new URL('.', base).href;
  const at = (u) => {
    const s = u instanceof URL ? u.href : u; if (typeof s !== 'string' || /^(data|blob):/.test(s)) return u;
    let url; try { url = new URL(s, base); } catch { return u; } if (url.search || !url.href.startsWith(root)) return u;
    const name = url.href.slice(root.length).split('#')[0]; if (!Object.hasOwn(all, name)) return u; url.search = `?h=${all[name]}`; return url.href;
  };
  const fetch = w.fetch; w.fetch = function (what, how) { if (what instanceof w.Request) { const to = at(what.url); return fetch.call(w, to === what.url ? what : new w.Request(to, what), how); } return fetch.call(w, at(what), how); };
  for (const Kind of [w.HTMLMediaElement, w.HTMLImageElement]) { const own = Object.getOwnPropertyDescriptor(Kind.prototype, 'src'); Object.defineProperty(Kind.prototype, 'src', { ...own, set(u) { own.set.call(this, at(u)); } }); }
  const Audio = w.Audio; w.Audio = function (src) { const a = new Audio(); a.preload = 'auto'; if (src !== undefined) a.src = src; return a; }; w.Audio.prototype = Audio.prototype;
  return at;
}

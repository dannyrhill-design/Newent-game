/**
 * How many games have been played on the website, by everyone: the four totals on the About page. The website's side is
 * deploy/newent-count/index.php. All that is sent is which of the four it is, and the ticket the server gave when that game
 * began, without which its ending doesn't count. Anywhere but on the website nothing is sent and nothing is shown, and
 * if the server can't be reached the game goes on as if this were not here. Used by both the town and the catacombs.
 */
const KEY = 'newent-count', SITE = /^(www\.)?thenewenthorror\.uk$/, FROM = { endings: 'games', completed: 'entered' };
const kept = { read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private browsing */ } } };

export class Counter {
  /** `on`: false while testing. */
  constructor({ on = true, at = globalThis.location, store = kept, get = (...a) => fetch(...a) } = {}) { this.on = on && SITE.test(at?.hostname ?? ''); this.url = this.on ? new URL('/newent-count/index.php', at.href).href : ''; this.store = store; this.get = get; }

  async ask(body) { const r = await this.get(this.url, body ? { method: 'POST', body: new URLSearchParams(body), keepalive: true, signal: AbortSignal.timeout(8000) } : { cache: 'no-store', signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(`count: ${r.status}`); return r.json(); }
  put(what, o) { this.store.write({ ...this.store.read(), [what]: o }); }

  /** A game has begun: 'games' or 'entered'. Counted once for each `id`, however often the game is stopped and gone on with; tried again next time if it can't be now. */
  async begin(what, id = '') { if (!this.on || this.busy || this.store.read()?.[what]?.id === id) return; this.busy = true; try { const { ticket } = await this.ask({ what }); this.put(what, { id, ticket }); } catch { /* it is only a count */ } finally { this.busy = false; } }
  /** It has come to a good end: 'endings' or 'completed'. May be called over and over; it counts once a game. */
  async end(what) { const of = FROM[what], o = this.on && this.store.read()?.[of]; if (!o?.ticket) return; this.put(of, { id: o.id }); try { await this.ask({ what, ticket: o.ticket }); } catch { /* it is only a count */ } }
  /** The next one is a new game. */
  forget(what) { if (this.on) this.put(what, null); }
  /** { games, endings, entered, completed, since }, or null if they can't be had. */
  async totals() { if (!this.on) return null; try { const t = await this.ask(); return ['games', 'endings', 'entered', 'completed'].every((k) => Number.isSafeInteger(t[k])) ? t : null; } catch { return null; } }
}

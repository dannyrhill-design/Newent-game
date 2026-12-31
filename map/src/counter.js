/**
 * How many games have been played on the website, by everyone: the four totals on the About page, and what their owner sees on a page of their own: which endings,
 * and how the puzzles go. The website's side is deploy/newent-count/index.php. All that is sent is what happened (a game began, an ending, a puzzle won
 * or lost and in how many seconds), and the ticket the server gave when that game began, without which nothing counts. Nothing about the player is. Anywhere but on the website nothing is sent and nothing is shown, and
 * if the server can't be reached the game goes on as if this were not here. Used by both the town and the catacombs.
 */
const KEY = 'newent-count', SITE = /^(www\.)?thenewenthorror\.uk$/, FROM = { endings: 'games', completed: 'entered' };
const kept = { read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private browsing */ } }, clear() { try { localStorage.removeItem(KEY); } catch { /* private browsing */ } } };

export class Counter {
  /** `on`: false while testing. */
  constructor({ on = true, at = globalThis.location, store = kept, get = (...a) => fetch(...a) } = {}) { this.on = on && SITE.test(at?.hostname ?? ''); this.url = this.on ? new URL('/newent-count/index.php', at.href).href : ''; this.store = store; this.get = get; this.last = Promise.resolve(); }

  /** The player's own choice, in the settings: with it off nothing is sent, and the ticket is thrown away. The totals can still be read. */
  allow(yes) { this.off = !yes; if (this.off) this.store.clear?.(); }

  async ask(body) { if (body && this.off) throw new Error('not to be counted'); const r = await this.get(this.url, body ? { method: 'POST', body: new URLSearchParams(body), keepalive: true, signal: AbortSignal.timeout(8000) } : { cache: 'no-store', signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error(`count: ${r.status}`); return r.json(); }
  put(what, o) { if (!this.off) this.store.write({ ...this.store.read(), [what]: o }); }

  /** A game has begun: 'games' or 'entered'. Counted once for each `id`, however often the game is stopped and gone on with; tried again next time if it can't be now. */
  async begin(what, id = '') { if (!this.on || this.off || this.busy || this.store.read()?.[what]?.id === id) return; this.busy = true; try { const { ticket } = await this.ask({ what }); this.put(what, { id, ticket }); } catch { /* it is only a count */ } finally { this.busy = false; } }
  /** One after another, so that nothing overtakes the end of its game, which uses the ticket up. */
  send(body) { return (this.last = this.last.then(() => this.ask(body)).catch(() => { /* it is only a count */ })); }
  /** It has come to a good end: 'endings' (and `id`, which) or 'completed'. May be called over and over; it counts once a game. */
  async end(what, id) { const of = FROM[what], o = this.on && this.store.read()?.[of]; if (!o?.ticket) return; this.put(of, { id: o.id }); await this.send({ what, ticket: o.ticket, ...(id && { id }) }); }
  /** A go at a puzzle is over: `how` is 'won', 'lost' or 'quit'. Which go it was in this game is kept here. */
  async tried(id, how, seconds) { const o = this.on && this.store.read()?.games; if (!o?.ticket) return; const goes = { ...o.goes, [id]: (o.goes?.[id] ?? 0) + 1 }; this.put('games', { ...o, goes }); await this.send({ what: 'tried', ticket: o.ticket, id, how, seconds: Math.max(0, Math.round(seconds)), go: goes[id] }); }
  /** Some time spent in the catacombs, and how it ended: 'triumph', 'failure' or 'left'. */
  async below(how, seconds) { const o = this.on && this.store.read()?.entered; if (!o?.ticket || (how === 'left' && seconds < 1)) return; await this.send({ what: 'below', ticket: o.ticket, how, seconds: Math.max(0, Math.round(seconds)) }); }
  /** What the owner has changed of the numbers in tuning.js, or null. */
  async settings() { if (!this.on) return null; try { const { settings } = await this.ask(); return settings && typeof settings === 'object' ? settings : null; } catch { return null; } }
  /** The next one is a new game. */
  forget(what) { if (this.on) this.put(what, null); }
  /** { games, endings, entered, completed, since }, or null if they can't be had. */
  async totals() { if (!this.on) return null; try { const t = await this.ask(); return ['games', 'endings', 'entered', 'completed'].every((k) => Number.isSafeInteger(t[k])) ? t : null; } catch { return null; } }
}

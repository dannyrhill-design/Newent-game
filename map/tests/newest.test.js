import test from 'node:test';
import assert from 'node:assert/strict';
import { newest } from '../src/newest.js';

const OLD = 'aaaaaaaaaaaa', NEW = 'bbbbbbbbbbbb', soon = () => new Promise((ok) => { setTimeout(ok, 5); });
/** A page at `at` whose website now has `there`. */
function page(at, there) {
  const on = {}, went = [], asked = [], button = { hidden: true }, hear = (k, f) => { (on[k] ??= []).push(f); }, w = { went, asked, button, there };
  Object.assign(w, {
    location: { href: at, replace: (u) => went.push(u) }, history: { state: null, replaceState: (_, __, u) => { w.location.href = u; } }, document: { hidden: false, addEventListener: hear, querySelector: () => button },
    addEventListener: hear, setInterval() {}, setTimeout: (f, t) => { const i = setTimeout(f, t); i.unref(); return i; }, clearTimeout, fire: (k, e = {}) => on[k].forEach((f) => f(e)),
    fetch: async (u, o) => { asked.push([u, o.cache]); if (w.there === undefined) throw new TypeError('no connection'); return w.there === null ? { ok: false } : { ok: true, json: async () => ({ build: w.there }) }; },
  }); return w;
}

test('the newest copy is left alone, and the website is asked past everything kept', async () => {
  const w = page('https://a.uk/play/', NEW), n = newest(NEW, w); await n.settled(); assert.deepEqual(w.went, []); assert.match(w.asked[0][0], /^\.\/version\.json\?\w+$/); assert.equal(w.asked[0][1], 'no-store');
});
test('an old copy is changed for the new one as it opens, with the rest of its address', async () => {
  const w = page('https://a.uk/play/?show=lake&back=admin', NEW); newest(OLD, w); await soon(); assert.equal(w.went.length, 1); const u = new URL(w.went[0]); assert.equal(u.searchParams.get('show'), 'lake'); assert.equal(u.searchParams.get('back'), 'admin'); assert.ok(u.searchParams.get('v').startsWith(`${NEW}.`));
});
test('it never goes round in circles, and leaves a clean address', async () => {
  const w = page(`https://a.uk/play/?show=&v=${NEW}.abc`, NEW); newest(OLD, w); await soon(); assert.deepEqual(w.went, []); assert.equal(w.location.href, 'https://a.uk/play/?show=');
});
test('without a connection, or on a website that has no version to tell, you play on', async () => {
  for (const there of [undefined, null, '<html>', 7]) { const w = page('https://a.uk/play/', there); await newest(OLD, w).settled(); assert.deepEqual(w.went, []); }
});
test('once you play it is offered in the menu, not forced on you', async () => {
  const w = page('https://a.uk/play/', OLD), n = newest(OLD, w); await n.settled(); n.begin(); w.there = NEW; await n.look(); assert.deepEqual(w.went, []); assert.equal(w.button.hidden, false); w.button.onclick(); assert.equal(w.went.length, 1);
});
test('a page brought back from memory looks again', async () => {
  const w = page('https://a.uk/play/', OLD); await newest(OLD, w).settled(); w.there = NEW; w.fire('pageshow', { persisted: false }); await soon(); assert.equal(w.went.length, 0); w.fire('pageshow', { persisted: true }); await soon(); assert.equal(w.went.length, 1);
});

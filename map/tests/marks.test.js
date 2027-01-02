import test from 'node:test';
import assert from 'node:assert/strict';
import { marks } from '../src/marks.js';

/** A page at `at`, which writes down what is asked for. */
function page(at) {
  const asked = [], kind = () => class { set src(u) { asked.push(u); } get src() { return asked.at(-1); } }, Media = kind(); class Request { constructor(u, from) { this.url = typeof u === 'string' ? u : u.url; this.from = from; } }
  return { asked, document: { baseURI: at }, Request, HTMLMediaElement: Media, HTMLImageElement: kind(), Audio: class extends Media {}, fetch: (u) => { asked.push(u.url ?? u); return u; } };
}
const ALL = { 'sounds/a.mp3': '11111111', 'films/films.json': '22222222' }, AT = 'https://a.uk/play/?show=lake';

test('a file is asked for under its mark, however it is asked for', () => {
  const w = page(AT); marks(ALL, w); const to = 'https://a.uk/play/sounds/a.mp3?h=11111111';
  w.fetch('./sounds/a.mp3'); w.fetch(new URL('https://a.uk/play/sounds/a.mp3')); const from = new w.Request('https://a.uk/play/sounds/a.mp3'), sent = w.fetch(from); assert.equal(sent.from, from, 'with all that was asked along with it');
  new w.HTMLImageElement().src = 'sounds/a.mp3'; new w.HTMLMediaElement().src = './sounds/a.mp3'; const a = new w.Audio('./sounds/a.mp3'); assert.ok(a instanceof w.HTMLMediaElement); assert.deepEqual(w.asked, Array(6).fill(to));
});
test('what has no mark is left as it was', () => {
  const w = page(AT); marks(ALL, w); const as = ['./version.json?x', './sounds/b.mp3', './sounds/a.mp3?own', 'https://b.uk/play/sounds/a.mp3', 'https://a.uk/sounds/a.mp3', 'data:audio/mp3;base64,AA', 'blob:https://a.uk/1', './constructor'];
  for (const u of as) w.fetch(u); assert.deepEqual(w.asked, as);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { Counter } from '../src/counter.js';

const at = (href) => new URL(href), SITE = 'https://thenewenthorror.uk/play/', store = (o = null) => ({ read: () => o, write: (v) => { o = structuredClone(v); } });
const server = () => { const asked = []; return { asked, get: async (url, o) => { asked.push(o.body ? Object.fromEntries(o.body) : 'totals'); return { ok: true, json: async () => ({ games: 3, endings: 2, entered: 1, completed: 0, ticket: `t${asked.length}` }) }; } }; };

test('a game is counted once, and its ending once, until a new one begins', async () => {
  const s = server(), c = new Counter({ at: at(SITE), store: store(), get: s.get }); await c.end('endings'); assert.equal(s.asked.length, 0);
  await Promise.all([c.begin('games'), c.begin('games')]); await c.begin('games'); await Promise.all([c.end('endings'), c.end('endings')]); await c.begin('games'); assert.deepEqual(s.asked, [{ what: 'games' }, { what: 'endings', ticket: 't1' }]);
  c.forget('games'); await c.begin('games'); assert.equal(s.asked.length, 3); await c.begin('entered', 7); await c.begin('entered', 7); await c.begin('entered', 8); await c.end('completed'); assert.deepEqual(s.asked.slice(3), [{ what: 'entered' }, { what: 'entered' }, { what: 'completed', ticket: 't5' }]);
});

test('nothing is sent from anywhere but the website, or while testing', async () => {
  for (const o of [{ at: at('http://localhost:5173/') }, { at: at('https://claude.ai/x') }, { at: at('https://thenewenthorror.uk.example.com/') }, { at: at(SITE), on: false }]) { const s = server(), c = new Counter({ store: store(), get: s.get, ...o }); await c.begin('games'); await c.end('endings'); assert.equal(await c.totals(), null); assert.equal(s.asked.length, 0); }
});

test('with the server gone, or answering nonsense, the game goes on, and the count is tried again', async () => {
  let up = false; const s = server(), c = new Counter({ at: at(SITE), store: store(), get: async (...a) => { if (!up) throw new TypeError('offline'); return s.get(...a); } }); await c.begin('games'); await c.end('endings'); assert.equal(await c.totals(), null); up = true; await c.begin('games'); assert.equal(s.asked.length, 1); assert.equal((await c.totals()).games, 3);
  for (const r of [{ ok: false, status: 404 }, { ok: true, json: async () => ({}) }, { ok: true, json: async () => { throw new SyntaxError('<html>'); } }]) assert.equal(await new Counter({ at: at(SITE), store: store(), get: async () => r }).totals(), null);
});

const php = spawnSync('php', ['-v']).status === 0;
test('the website\'s side counts, and cannot easily be pushed up', { skip: !php && 'PHP is not installed here' }, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'count-')), file = path.join(dir, 'totals.php'), code = fs.readFileSync(new URL('../deploy/newent-count/index.php', import.meta.url), 'utf8'); fs.writeFileSync(path.join(dir, 'index.php'), code.replace('const MOST = 300;', 'const MOST = 5;'));
  const port = 20000 + Math.floor(Math.random() * 20000), run = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', dir], { stdio: 'ignore', env: { ...process.env, PHP_CLI_SERVER_WORKERS: '4' }, detached: true }); t.after(() => { process.kill(-run.pid); fs.rmSync(dir, { recursive: true }); });
  const ask = (body, { host = 'thenewenthorror.uk', origin = 'https://thenewenthorror.uk', page = '/index.php' } = {}) => new Promise((f, no) => { const data = body && new URLSearchParams(body).toString(), r = http.request({ host: '127.0.0.1', port, path: page, method: body ? 'POST' : 'GET', headers: { Host: host, ...(origin && { Origin: origin }), ...(data && { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': data.length }) } }, (a) => { let s = ''; a.on('data', (d) => { s += d; }).on('end', () => { let o = null; try { o = JSON.parse(s); } catch { /* not ours */ } f({ code: a.statusCode, o, s, cache: a.headers['cache-control'] }); }); }); r.on('error', no); r.end(data); });
  for (let i = 0; ; i++) { try { await ask(); break; } catch (e) { if (i > 50) throw e; await new Promise((f) => setTimeout(f, 60)); } }
  const none = await ask(), { since, ...totals } = none.o; assert.deepEqual(totals, { games: 0, endings: 0, entered: 0, completed: 0 }); assert.match(since, /^\d{4}-\d\d-\d\d$/); assert.equal(none.cache, 'no-store');
  assert.equal((await ask(null, { host: 'drhmusic.com' })).code, 404); assert.equal((await ask({ what: 'games' }, { origin: 'https://example.com' })).code, 403); assert.equal((await ask({ what: 'games' }, { origin: '' })).code, 403); assert.equal((await ask({ what: 'secret' })).code, 400); assert.equal((await ask({ 'what[]': 'games' })).code, 400);
  const many = await Promise.all(Array.from({ length: 8 }, () => ask({ what: 'games' }))); assert.deepEqual(many.map((r) => r.code).sort(), [200, 200, 200, 200, 200, 429, 429, 429]); assert.equal((await ask()).o.games, 5); // at once, and none lost
  const { ticket } = many.find((r) => r.code === 200).o, below = (await ask({ what: 'entered' })).o.ticket; assert.equal((await ask({ what: 'endings', ticket })).code, 403); // a moment after it began
  assert.equal((await ask({ what: 'endings' })).code, 403);
  const read = () => fs.readFileSync(file, 'utf8'), secret = JSON.parse(read().split('\n')[1]).secret, { createHmac } = await import('node:crypto'), aged = (kind, ago, key = secret) => { const s = `${kind}.${Math.floor(Date.now() / 1000) - ago}.${'0123456789abcdef'}`; return `${s}.${createHmac('sha256', key).update(s).digest('hex').slice(0, 32)}`; };
  assert.equal((await ask({ what: 'endings', ticket: aged('games', 600, 'guess') })).code, 403); assert.equal((await ask({ what: 'completed', ticket: aged('games', 600) })).code, 403); assert.equal((await ask({ what: 'completed', ticket: below })).code, 403);
  const old = aged('games', 600); assert.equal((await ask({ what: 'endings', ticket: old })).code, 200); assert.equal((await ask({ what: 'endings', ticket: old })).code, 409); const now = (await ask()).o; assert.deepEqual([now.games, now.endings, now.entered, now.completed], [5, 1, 1, 0]);
  for (const page of ['/totals.php', '/lock.php']) { const r = await ask(null, { page }); assert.ok(!r.s.includes(secret) && !/games/.test(r.s), page); } assert.ok(!/127\.0\.0\.1/.test(read())); // nothing of the secret or the visitors
  fs.writeFileSync(file, 'broken'); assert.equal((await ask()).code, 503); assert.equal((await ask({ what: 'entered' })).code, 503); assert.equal(read(), 'broken'); // never quietly begun again from nought
});

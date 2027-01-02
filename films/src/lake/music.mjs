/** The lake ending film's music: the game's own (map/src/fx/finale-music.js), played bar by bar into a file, with a last chord at 80 s.
 *  node films/src/lake/music.mjs <out.f32>   (48 kHz, two channels, left then right) */
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire('/opt/')('playwright'), SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../map/src/fx'), LONG = 86;
const server = http.createServer((q, r) => { const f = path.join(SRC, path.basename(q.url)); if (!f.endsWith('.js') || !fs.existsSync(f)) { r.setHeader('content-type', 'text/html'); return r.end('<p>'); } r.setHeader('content-type', 'text/javascript'); r.end(fs.readFileSync(f)); }).listen(0); await new Promise((d) => server.on('listening', d));
const browser = await chromium.launch(), page = await browser.newPage(); await page.goto(`http://localhost:${server.address().port}/`);
const out = await page.evaluate(async (LONG) => {
  const { FinaleMusic, bar, BAR, FIREWORK, FIRST, CHORDS } = await import('/finale-music.js'); let s = 7; const random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ctx = new OfflineAudioContext(2, LONG * 48000, 48000), m = new FinaleMusic(ctx, ctx.destination, random); m.start();
  for (let n = FIRST; n < 16; n++) for (const { beat, voice, midi, len, vel, pan } of bar(n, random)) m.play(voice, midi, FIREWORK + (n + beat / 4) * BAR, (len * BAR) / 4, vel, pan);
  const end = FIREWORK + 16 * BAR, [low, ...t] = CHORDS.F; // home
  for (const [v, k] of [['strings', .5], ['choir', .5]]) t.forEach((x, i) => m.play(v, x, end, 2.4, k, (i - 1.5) * .35)); m.play('bass', low, end, 2.4, .6, 0); m.play('timpani', 41, end, 2, .7, 0); m.play('crash', 60, end, 5, .55, .2);
  for (const [v, x, k] of [['lead', 77, .8], ['horn', 65, .8], ['horn', 60, .4], ['bell', 89, .35], ['bell', 84, .25]]) m.play(v, x, end, 2.2, k, 0);
  const b = await ctx.startRendering(), a = new Float32Array(b.length * 2); a.set(b.getChannelData(0)); a.set(b.getChannelData(1), b.length);
  const u = new Uint8Array(a.buffer); let str = ''; for (let i = 0; i < u.length; i += 32768) str += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(str);
}, LONG);
fs.writeFileSync(process.argv[2], Buffer.from(out, 'base64')); await browser.close(); server.close();

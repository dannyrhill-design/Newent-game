// node shoot.mjs jobs.json: draws models at chosen moments with a flat camera and saves every frame as a clear .png, through Three.js in a headless browser
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve(import.meta.dirname, '../..');
const s = http.createServer((q, a) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { a.writeHead(e ? 404 : 200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript' }[path.extname(f)] ?? 'application/octet-stream' }); a.end(e ? '' : d); }); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 300)); }); p.on('pageerror', (e) => console.log(String(e)));
await p.goto(`http://localhost:${s.address().port}/arcade/src/shoot.html`); await p.waitForFunction(() => window.shoot);
for (const j of JSON.parse(fs.readFileSync(process.argv[2]))) { fs.mkdirSync(j.out, { recursive: true }); for (const [i, f] of j.frames.entries()) { const u = await p.evaluate(([j, f]) => window.shoot(j, f), [{ ...j, frames: 0 }, f]); fs.writeFileSync(`${j.out}/${String(i).padStart(3, '0')}.png`, Buffer.from(u.split(',')[1], 'base64')); } }
await b.close(); s.close();

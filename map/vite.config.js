import fs from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { build, defineConfig } from 'vite';

/** Squeezes the shapes inside the built models, about a quarter off the whole site. The game unpacks them (`glb` in src/build/props.js). */
const squeeze = () => ({
  name: 'squeeze-models', apply: 'build',
  closeBundle() {
    const HEAD = 'data:application/octet-stream;base64,', dir = path.resolve('dist/models');
    for (const name of fs.readdirSync(dir, { recursive: true })) {
      if (!name.endsWith('.json')) continue; const file = path.join(dir, name), text = fs.readFileSync(file, 'utf8'), at = text.indexOf(HEAD); if (at < 0) continue;
      const from = at + HEAD.length, to = text.indexOf('"', from), small = deflateSync(Buffer.from(text.slice(from, to), 'base64'), { level: 9 }).toString('base64');
      if (small.length < to - from) fs.writeFileSync(file, `${text.slice(0, at)}data:application/octet-stream;deflate;base64,${small}${text.slice(to)}`);
    }
  },
});

/**
 * Ties the shops' many small pictures into one file, `pictures.json`: the online copy may hold 512 files in all.
 * A model whose `sheaf` names that file finds its pictures there (`packed` in src/build/props.js).
 */
const tie = () => ({
  name: 'tie-pictures', apply: 'build',
  closeBundle() {
    const dir = path.resolve('dist/models/shops'), from = path.join(dir, 'textures'), all = {}; if (!fs.existsSync(from)) return;
    for (const name of fs.readdirSync(from)) all[`textures/${name}`] = fs.readFileSync(path.join(from, name)).toString('base64');
    for (const name of fs.readdirSync(dir)) { if (!name.endsWith('.json')) continue; const file = path.join(dir, name), doc = JSON.parse(fs.readFileSync(file, 'utf8')); for (const im of doc.images || []) if (!all[im.uri]) throw new Error(`${name} wants ${im.uri}`); fs.writeFileSync(file, JSON.stringify({ ...doc, sheaf: 'pictures.json' })); }
    fs.writeFileSync(path.join(dir, 'pictures.json'), JSON.stringify(all)); fs.rmSync(from, { recursive: true });
  },
});

/** Fills in the About page: the version from package.json, and the day of the last change to the code, so that nobody has to remember to. */
const about = () => ({
  name: 'about',
  transformIndexHtml(html) {
    let day = new Date(); try { day = new Date(execFileSync('git', ['log', '-1', '--format=%cI'], { encoding: 'utf8' }).trim()); } catch { /* built from a copy without its history */ }
    return html.replace('%VERSION%', JSON.parse(fs.readFileSync('package.json', 'utf8')).version).replace('%RELEASED%', day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' }));
  },
});

/** The catacombs are a page and a script of their own, put beside the town's, so that nobody fetches them before going down. What both use, such as the lift's assistant, has the same name and is kept once. */
const catacombs = () => ({
  name: 'catacombs', apply: 'build',
  async closeBundle() { await build({ ...shared, configFile: false, publicDir: false, logLevel: 'warn', build: { ...shared.build, emptyOutDir: false, rolldownOptions: { ...shared.build.rolldownOptions, input: 'catacombs.html' } } }); },
});

// Relative paths, so the built folder works at any address or sub-folder.
const shared = { base: './', build: { target: 'es2022', chunkSizeWarningLimit: 2400, rolldownOptions: { output: { codeSplitting: false } } } };
export default defineConfig({ ...shared, plugins: [about(), squeeze(), tie(), catacombs()] });

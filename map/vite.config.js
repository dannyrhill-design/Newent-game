import fs from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'node:zlib';
import { defineConfig } from 'vite';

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

// Relative paths, so the built folder works at any address or sub-folder.
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1200 }, plugins: [squeeze()] });

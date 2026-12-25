import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (n) => JSON.parse(fs.readFileSync(new URL(`../public/models/places/${n}.json`, import.meta.url))), names = (d) => new Set(d.scenes[0].nodes.map((i) => d.nodes[i].name));

test('the restored fair has everything the ruined one shows, and what the endings need', () => {
  const fair = read('fair'), now = names(fair), parts = new Set(fair.nodes.map((n) => n.name));
  for (const n of names(read('fayre'))) if (!/^onion-string/.test(n)) assert.ok(now.has(n), n);
  for (const n of ['big-top', 'maypole', 'maypole-ribbon', 'big-wheel', 'swing-boats']) for (const k of [n, `${n}-far`]) assert.ok(now.has(k), k);
  for (const n of ['turn', 'curtain-l', 'curtain-r', 'car-1', 'car-10', 'boat-1', 'boat-3']) assert.ok(parts.has(n), n);
  assert.equal(fair.nodes.filter((n) => /^mount-/.test(n.name) && n.extras?.seats?.length).length, 24, 'a seat on every mount, near and far');
});

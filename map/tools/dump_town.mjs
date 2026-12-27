// What the films' town is built from: every plot in the centre, the lie of the land, and the streets. node tools/dump_town.mjs OUT.json
import { readFileSync, writeFileSync } from 'node:fs';
import { Terrain } from '../src/world/terrain.js';
import { plots, WALL_OF } from '../src/build/houses.js';
import { MARKET_HOUSE } from '../src/world/layout.js';
const survey = JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url))), t = new Terrain(survey), box = { x0: -140, x1: 230, z0: -240, z1: 90, step: 1 }, h = [];
for (let z = box.z0; z <= box.z1; z += box.step) for (let x = box.x0; x <= box.x1; x += box.step) h.push(+t.height(x, z).toFixed(3));
writeFileSync(process.argv[2], JSON.stringify({ plots: plots(t), walls: WALL_OF, market: { ...MARKET_HOUSE, y: t.height(MARKET_HOUSE.x, MARKET_HOUSE.z) }, box, height: h }));

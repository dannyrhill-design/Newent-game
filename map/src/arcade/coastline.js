/**
 * COASTLINE FEVER. An open car, a dog, and a road that forks four times: fifteen stretches of country, five ends.
 * z runs along the road, 200 to a segment. Across, 1 is half the width of the road.
 */
import { says } from './buttons.js';
import { W, H, drawing, picture, sprite, text } from './machine.js';
import { Cabinet, Bits, clamp, lerp, rnd, pickOne, disc, sky } from './cabinet.js';
import * as songs from './songs.js';
import FRAMES from './art/coastline.js';
import sheetUrl from './art/coastline.webp';
import titleUrl from './art/title-coastline.webp';

const SEG = 200, HALF = 1700, EYE = 1000, LENS = 0.84, SKYLINE = 122, TALL = 150, SEEN = 150, CAR = 800, TOP = 12000; // TOP is 293 km/h
const WIDEN = 80, PART = 190, APART = 11, STRETCH = 2350; // the fork, and how long each stretch is, in segments
const RADIO = [songs.seaSalt, songs.lastFerry, songs.openTop], sheet = picture(sheetUrl);
/** How much bigger than its picture each thing by the road stands. */
const SIZE = { palm: 2.3, pine: 2.2, cypress: 2.2, tree: 2, autumn: 2.1, bush: 1.2, broom: 1.2, rock: 1.3, redrock: 2.2, cactus: 1.4, parasol: 1.3, parasol2: 1.3, hut: 1.9, house: 2.3, windmill: 3, lighthouse: 2.8, arrow: 1.5, orange: 1.7, fish: 1.7, moonboard: 1.7, sunflowers: 1.5, lavender: 1.7, ruin: 2, snowpine: 2.2, deadtree: 2.1, grave: 1, turnip: 1.5, lamp: 2.2, market: 2.8, gull: 1 };
const SOFT = new Set(['bush', 'broom', 'lavender', 'sunflowers', 'gull']);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => Math.round(lerp(v, b[i], t))), css = (c, a) => (a === undefined ? `rgb(${c.join()})` : `rgba(${c.join()},${a})`);

/** The country. sky top to bottom, two greens, the haze, hills behind, and what stands by the road: [thing, how often, how near, how far]. */
const T = (name, sk, ground, haze, back, things, more = {}) => ({ name, sky: sk.map(hex), ground: ground.map(hex), haze: hex(haze), back, things, road: ['#74747e', '#6c6c76'], edge: ['#f4f4f4', '#d83a3a'], line: '#f4f4f4', ...more });
const LAND = [
  T('BRINE BEACH', ['#1a6ae0', '#58b0f4', '#c8f0ff'], ['#f0d898', '#e8ce88'], '#d8f0ff', ['sea', '#2a7ad0', '#58b8a0'], [['palm', 7, 1.35, 1.6], ['parasol', 13, 1.9, 3], ['parasol2', 17, 2, 3.4], ['hut', 41, 2.2, 2.6], ['orange', 97, 1.6, 1.7], ['gull', 31, 2, 5]], { sea: true }),
  T('ORANGE GROVE', ['#2a80e8', '#88c8f8', '#fff0d0'], ['#7ab848', '#6eac3e'], '#e8f4d8', ['hills', '#7aa8c8', '#5a9858'], [['tree', 6, 1.35, 1.9], ['house', 53, 2.3, 2.8], ['bush', 9, 1.3, 3], ['orange', 83, 1.6, 1.7], ['tree', 7, 2.4, 4.4]]),
  T('RED CANYON', ['#2a60c8', '#e8a878', '#ffe0a8'], ['#d88a50', '#cc7e46'], '#ffd8a8', ['mesa', '#c06a4a', '#a04a34'], [['redrock', 7, 1.45, 2.1], ['redrock', 9, 2.6, 4.6], ['cactus', 11, 1.4, 2.6], ['fish', 89, 1.6, 1.7]]),
  T('LAVENDER DOWNS', ['#3a58c8', '#a898e8', '#ffd8e8'], ['#88a858', '#7e9e50'], '#e8d0e8', ['hills', '#8a80c0', '#6a8a68'], [['lavender', 3, 1.35, 1.6], ['lavender', 3, 2.2, 5], ['cypress', 19, 1.5, 1.7], ['house', 61, 2.6, 3], ['orange', 107, 1.6, 1.7]]),
  T('MILL FLATS', ['#3a90e8', '#a8d8f8', '#f4fbe8'], ['#8ac050', '#80b648'], '#e0f0e0', ['flat', '#90b8c8', '#78a860'], [['windmill', 37, 2, 2.6], ['sunflowers', 5, 1.35, 1.7], ['broom', 9, 1.4, 4], ['fish', 101, 1.6, 1.7]]),
  T('CACTUS PLAIN', ['#6a3aa0', '#f08a5a', '#ffd878'], ['#e0a860', '#d49c54'], '#ffc888', ['mesa', '#a84a5a', '#7a3450'], [['cactus', 5, 1.35, 2.2], ['rock', 13, 1.5, 3.4], ['redrock', 29, 2.4, 4], ['ruin', 71, 2.2, 2.8], ['orange', 113, 1.6, 1.7]]),
  T('PINE PASS', ['#2a58a8', '#80b0d8', '#e0eef4'], ['#4a7a48', '#427040'], '#c8dce4', ['peaks', '#6a88b0', '#3a5a58'], [['pine', 4, 1.35, 1.9], ['pine', 5, 2.4, 4.8], ['rock', 17, 1.4, 2.4], ['fish', 109, 1.6, 1.7]]),
  T('SUNFLOWER ROAD', ['#2a78d8', '#98d0f0', '#fff4c0'], ['#a8b848', '#9cae40'], '#f8f0c0', ['hills', '#88b0b8', '#80a050'], [['sunflowers', 2, 1.3, 1.6], ['sunflowers', 4, 2.4, 5], ['house', 67, 2.4, 2.9], ['tree', 23, 1.5, 2.4], ['orange', 97, 1.6, 1.7]]),
  T('OLD STONES', ['#4a4aa8', '#e898a0', '#ffe0b0'], ['#a8a058', '#9c944e'], '#f0d0b8', ['hills', '#a07a9a', '#807858'], [['ruin', 13, 1.7, 2.6], ['cypress', 7, 1.4, 1.7], ['bush', 9, 1.4, 4], ['moonboard', 101, 1.6, 1.7]]),
  T('HARBOUR NIGHT', ['#060a30', '#1a2a70', '#5a4a98'], ['#2a4a50', '#244248'], '#2a2a60', ['town', '#141a48', '#0e1236'], [['lamp', 9, 1.25, 1.27], ['palm', 13, 1.8, 2.2], ['house', 23, 2.5, 3.2], ['lighthouse', 97, 2.6, 3.4], ['moonboard', 73, 1.6, 1.7]], { night: true, sea: true, road: ['#44445a', '#3e3e54'] }),
  T('SNOW LINE', ['#5a88c0', '#b8d4ec', '#ffffff'], ['#f0f6fc', '#e2ecf6'], '#ecf4fc', ['peaks', '#a8c0dc', '#d0e0f0'], [['snowpine', 4, 1.35, 1.9], ['snowpine', 5, 2.4, 5], ['rock', 23, 1.5, 2.4], ['hut', 71, 2.3, 2.8]], { edge: ['#e84a4a', '#3a5ac8'], snow: true }),
  T('AUTUMN WOOD', ['#4a70b0', '#e8c098', '#ffe8b8'], ['#b88a40', '#ac7e38'], '#f4d8a8', ['hills', '#b88a78', '#98683a'], [['autumn', 4, 1.35, 1.8], ['autumn', 5, 2.4, 5], ['house', 59, 2.5, 3], ['broom', 13, 1.4, 3]], { leaves: true }),
  T('CYPRESS HILL', ['#3a48b0', '#f0a078', '#ffe898'], ['#90a848', '#849c40'], '#ffdca0', ['hills', '#b0809a', '#708048'], [['cypress', 3, 1.35, 1.6], ['ruin', 41, 2.4, 3], ['house', 47, 2.6, 3.2], ['lavender', 7, 2, 4]]),
  T('LAMPLIGHT CITY', ['#0a0626', '#3a1a68', '#a83a78'], ['#30304a', '#2a2a42'], '#482458', ['town', '#1c1240', '#120a2c'], [['lamp', 5, 1.22, 1.24], ['house', 7, 2.2, 2.6], ['fish', 43, 1.7, 1.8], ['orange', 53, 1.7, 1.8]], { night: true, road: ['#4a4660', '#444058'] }),
  T('NEWENT BY MOONLIGHT', ['#04081c', '#101c44', '#304878'], ['#1e3430', '#1a2e2a'], '#24345a', ['church', '#10183a', '#0a1028'], [['deadtree', 6, 1.4, 2], ['grave', 7, 1.5, 3.4], ['turnip', 13, 1.25, 1.3], ['deadtree', 9, 2.6, 5], ['moonboard', 83, 1.6, 1.7]], { night: true, moon: true, road: ['#3c3e52', '#36384c'], edge: ['#9aa0b8', '#4a4e68'] }),
];
const first = (row) => (row * (row + 1)) / 2; // the number of the leftmost stretch in a row

/** The hills and clouds behind, painted once for each stretch and slid sideways in bends. */
const backs = new Map();
function behind(n) {
  if (backs.has(n)) return backs.get(n); const L = LAND[n], [kind, far, near] = L.back, w = 768, layers = []; let q = n * 977 + 13; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; const wave = (x, a, b, c, p) => Math.sin((x / w) * 6.2832 * a + p) * b + Math.sin((x / w) * 6.2832 * a * 2 + p * 2.7) * c;
  for (const [i, colour] of [far, near].entries()) {
    const [c, g] = drawing(w, 90), p = r() * 6; g.fillStyle = colour; for (let x = 0; x < w; x++) {
      let h = i ? 10 + wave(x, 3, 5, 3, p) : 24 + wave(x, 2, 11, 5, p); if (kind === 'peaks' && !i) { const t = ((x + p * 40) % 96) / 96, u = ((x + p * 71) % 154) / 154; h = Math.max(24 + (1 - Math.abs(t - 0.5) * 2) * 30, 16 + (1 - Math.abs(u - 0.5) * 2) * 48); } if (kind === 'mesa') { const t = Math.sin((x / w) * 6.2832 * (i ? 5 : 3) + p); h = i ? 8 + clamp(t * 40, 0, 14) : 12 + clamp(t * 60, 0, 34) + (Math.sin(x * 0.7) > 0.6 ? 1 : 0); } if (kind === 'sea') h = i ? 0 : 9; if (kind === 'flat') h = i ? 6 + wave(x, 4, 1.5, 1, p) : 9 + wave(x, 2, 2, 1, p); if (kind === 'town') { const k = Math.floor(x / (i ? 14 : 22)), z = Math.abs(Math.sin(k * 12.9898 + n + i) * 43758.5) % 1; h = i ? 8 + z * 16 : 18 + z * 40; } if (kind === 'church') h = i ? 10 + wave(x, 3, 4, 2, p) : 20 + wave(x, 2, 9, 4, p);
      h = Math.round(h); g.fillStyle = colour; g.fillRect(x, 90 - h, 1, h); if (kind === 'peaks' && !i && h > 44) { g.fillStyle = '#f4f8ff'; g.fillRect(x, 90 - h, 1, Math.min(h - 40, 10 + (x % 3))); } if (kind === 'town' && x % 5 < 2) for (let y = 90 - h + 3; y < 88; y += 5) if (Math.abs(Math.sin(x * 3.1 + y * 7.7 + n)) > 0.62) { g.fillStyle = i ? '#ffd87a' : '#8a7ac0'; g.fillRect(x, y, 1, 2); }
    }
    if (kind === 'sea' && !i) for (let k = 0; k < 160; k++) { g.fillStyle = k % 3 ? '#5aa8e8' : '#e8f8ff'; g.fillRect(r() * w, 82 + r() * 8, 3 + r() * 9, 1); } if (kind === 'sea' && !i) { g.fillStyle = near; for (let x = 200; x < 470; x++) { const h = 9 + Math.sin(((x - 200) / 270) * 3.14) * 16 + Math.sin(x * 0.06) * 2; g.fillRect(x, 90 - h, 1, h - 7); } }
    if (kind === 'church' && i) for (const x of [180, 560]) { g.fillStyle = near; g.fillRect(x, 58, 14, 32); g.beginPath(); g.moveTo(x - 2, 59); g.lineTo(x + 7, 16); g.lineTo(x + 16, 59); g.fill(); g.fillRect(x + 14, 70, 34, 20); g.fillStyle = '#ffd87a'; g.fillRect(x + 22, 76, 3, 6); g.fillRect(x + 32, 76, 3, 6); } layers.push(c);
  }
  const [c, g] = drawing(w, 70); if (L.night) for (let i = 0; i < 90; i++) { g.fillStyle = i % 5 ? '#8a96d8' : '#ffffff'; g.fillRect(Math.floor(r() * w), Math.floor(r() * 66), 1, 1); } else for (let i = 0; i < 7; i++) { const x = 40 + i * 104 + r() * 30, y = 18 + r() * 34; for (let k = 0; k < 6; k++) { const a = (k - 2.5) * 11 + r() * 6, rr = 5 + r() * 6 - Math.abs(k - 2.5); disc(g, x + a, y + 3, rr, css(mix(L.sky[1], [255, 255, 255], 0.45))); } for (let k = 0; k < 5; k++) disc(g, x + (k - 2) * 10, y, 5 + r() * 4 - Math.abs(k - 2), '#ffffff'); g.clearRect(x - 60, y + 6, 120, 20); } layers.push(c); backs.set(n, layers); return layers;
}
const boards = new Map();
/** The banner over the road. */
function board(s) { let b = boards.get(s); if (!b) { const [c, g] = drawing(200, 26); g.fillStyle = '#1a2a6a'; g.fillRect(0, 0, 200, 26); g.fillStyle = '#ffd84a'; g.fillRect(0, 0, 200, 3); g.fillRect(0, 23, 200, 3); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { g.fillStyle = '#fff'; g.fillRect(i * 5, 3 + j * 5, 5, 5); g.fillRect(170 + i * 5, 3 + j * 5, 5, 5); } text(g, s, 100, 9, '#fff', { to: 0.5 }); b = { c, s }; if (s) boards.set(s, b); } return b.c; }

export class Coastline extends Cabinet {
  constructor(synth) { super(synth, { id: 'coastline', title: picture(titleUrl), colour: '#8af0e8', first: 500000, help: says(['ARROWS STEER   Z GAS', 'X BRAKE   C GEAR   ESC LEAVE'], []), touch: { buttons: [['Gas', 'KeyZ'], ['Brake', 'KeyX'], ['Gear', 'KeyC']] }, tunes: { title: songs.coastTitle, over: songs.over, name: songs.letters } }); this.bits = new Bits(); this.pick = 0; }
  begin(demo) {
    Object.assign(this, { segs: [], node: 0, row: 0, path: [0], z: 0, x: 0, v: 0, steer: 0, time: 68, clock: 0, pt: 0, turn: 0, side: 0, spin: 0, hop: 0, shake: 0, traffic: [], gear: 1, own: false, slide: 0, laps: [], lap: 0, note: null, from: 0, blend: 1, off: false, passed: 0, bits: new Bits() }); this.motor = this.tyres = null;
    if (demo) { const row = Math.floor(rnd(4)); this.node = first(row) + Math.floor(rnd(row + 1)); this.row = row; this.from = this.node; this.phase = 'drive'; this.v = 7000; } else this.phase = 'radio';
    this.y0 = 0; this.stretch(this.node, 0); if (demo) this.z = 300 * SEG;
  }
  resume() { this.time = 55; this.phase = 'drive'; this.v = 0; this.spin = 0; this.hop = 0; this.x = 0; this.s.play(RADIO[this.pick]); }
  // ---------------------------------------------------------------- the road
  /** Lay one stretch after what is there. mid: where the middle of the road now runs. */
  stretch(n, mid) {
    const segs = this.segs, start = segs.length, L = LAND[n], row = this.row, hard = 0.7 + row * 0.22; let y = this.y0;
    const add = (curve, y1, more) => { const s = { i: segs.length, curve, y0: y, y1, mid, n, things: [], ...more }; y = y1; segs.push(s); return s; }, ease = (a, b, t) => a + (b - a) * (0.5 - Math.cos(t * Math.PI) / 2);
    const road = (a, b, c, curve, rise = 0) => { const from = y, all = a + b + c; for (let i = 0; i < all; i++) add(i < a ? curve * (i / a) ** 2 : i < a + b ? curve : curve * (1 - ease(0, 1, (i - a - b) / c)), ease(from, from + rise * SEG, (i + 1) / all)); };
    if (!start) road(0, 90, 0, 0); else road(0, 40, 0, 0); let d = pickOne([-1, 1]), base = 0; const end = start + STRETCH;
    while (segs.length < end - 160) { const k = rnd(), long = Math.round(rnd(24, 60)), c = rnd(2.4, 4.6) * hard, lift = () => { const up = base > 14 ? -1 : base < -14 ? 1 : pickOne([-1, 1]), v = Math.round(rnd(8, 22) * (0.7 + row * 0.12)) * up; base += v; return v; }; if (k < 0.12) road(20, long, 20, 0, lift()); else if (k < 0.5) { road(30, long, 30, c * d, rnd() < 0.5 ? lift() : 0); d = -d; } else if (k < 0.72) { road(26, long / 2 | 0, 26, c * d, lift()); road(26, long / 2 | 0, 26, -c * d, lift()); } else if (k < 0.86) { for (let i = 0; i < 4; i++) road(9, 4, 9, 0, i % 2 ? -5 : 5); } else { road(34, long, 34, c * 1.25 * d); d = -d; } }
    road(20, Math.max(20, end - segs.length - 40), 20, 0, -base * 0.5); const last = row === 4;
    if (!last) for (let i = 0; i < WIDEN + PART; i++) { const f = (t) => (t <= WIDEN ? ease(0, 1, t / WIDEN) : ease(1, APART, (t - WIDEN) / PART)); add(0, y, { a0: f(i), a1: f(i + 1), fork: i < WIDEN ? 0 : 1 }); } else for (let i = 0; i < 260; i++) add(0, y, { over: i });
    this.y0 = y; this.end = segs.length; this.forkAt = last ? 1e9 : segs.length - PART; this.goal = last ? segs.length - 260 : 1e9; const beat = last ? this.goal : segs.length;
    for (const [k, every, near, far] of L.things) for (let i = start + 6 + Math.floor(rnd(every)); i < beat; i += Math.max(1, Math.round(every * rnd(0.85, 1.15)))) for (const s of every > 25 ? [pickOne([-1, 1])] : [-1, 1]) { const g = segs[i], a = g.a0 || 0; if (L.sea && s < 0 && near > 1.7 && k !== 'gull' && !L.night) continue; if (L.sea && s < 0 && far > 2.4 && k !== 'gull') continue; g.things.push({ k, x: s * (a + rnd(near, far)), flip: s < 0 }); }
    if (!last) for (let i = 8; i < WIDEN; i += 14) { const g = segs[this.forkAt - WIDEN + i]; g.things = [{ k: 'arrow', x: -(g.a0 + 1.3) }, { k: 'arrow', x: g.a0 + 1.3, flip: true }]; } if (!last) { const g = segs[this.forkAt + 40]; g.things.push({ k: 'arrow', x: -0.42 }, { k: 'arrow', x: 0.42, flip: true }); }
    if (!start) { segs[24].gate = 'START'; for (const s of [-1, 1]) segs[22].things = [{ k: 'lighthouse', x: -2.2 }, { k: 'hut', x: 2 }]; } else segs[start].gate = 'CHECKPOINT'; if (last) { segs[this.goal].gate = n === 14 ? 'NEWENT' : 'GOAL'; const s = segs[this.goal + 60]; for (let i = 6; i < 200; i += 9) for (const q of [-1, 1]) segs[this.goal + i].things.push({ k: n === 14 ? pickOne(['turnip', 'lamp']) : pickOne(L.things.slice(0, 2))[0], x: q * 1.5, flip: q < 0 }); s.things.push({ k: n === 14 ? 'market' : 'house', x: 2.4 }, { k: 'house', x: -2.6, flip: true }); if (n === 14) segs[this.goal + 90].things.push({ k: 'market', x: -2.5, flip: true }); }
    for (let i = start + (start ? 50 : 160); i < beat - 120; i += Math.round(rnd(52, 96) / hard)) this.traffic.push({ k: pickOne(['tiny', 'tiny2', 'van', 'van2', 'lorry', 'coach', 'coupe', 'coupe2']), z: i * SEG, x: pickOne([-0.64, 0, 0.64]), v: TOP * rnd(0.36, 0.56), side: pickOne([-1, 1]) });
  }
  seg(z) { return this.segs[clamp(Math.floor(z / SEG), 0, this.segs.length - 1)]; }
  /** Where the middle of our road runs at z. */
  middle(z, side = this.side) { const s = this.seg(z); if (s.a0 === undefined) return s.mid; const t = (z / SEG) % 1; return s.mid + side * lerp(s.a0, s.a1, t); }
  // ------------------------------------------------------------------ each step
  step(dt, pad, s) {
    this.clock += dt; this.pt += dt; this.shake = Math.max(0, this.shake - dt); this.bits.update(dt); this.blend = Math.min(1, this.blend + dt * 0.55); if (this.note && (this.note.t -= dt) < 0) this.note = null; const d = pad.down, h = pad.hit;
    if (this.phase === 'radio') { if (h.left || h.right) { this.pick = (this.pick + (h.left ? 2 : 1)) % 3; s.sfx('pick'); } s.play(RADIO[this.pick]); if ((h.a || h.b || h.start) && this.pt > 0.3) { s.sfx('go'); s.stop(); this.phase = 'ready'; this.pt = 0; } return; }
    this.motor ??= s.drone('engine'); this.tyres ??= s.drone('skid');
    if (this.phase === 'ready') { const n = Math.floor(this.pt / 0.9), was = Math.floor((this.pt - dt) / 0.9); if (n !== was && n < 4) s.sfx(n === 3 ? 'beeep' : 'beep'); const rev = d.a || d.up ? 1 : 0; this.rev = lerp(this.rev || 0, rev, dt * 5); this.motor(60 + this.rev * 150, 0.1); if (this.pt > 2.7) { this.phase = 'drive'; this.pt = 0; s.play(RADIO[this.pick]); this.say('GO!', 1); } return; }
    if (this.phase === 'goal') { this.v = Math.max(0, this.v - 5200 * dt); this.x = lerp(this.x, 0.2, dt * 0.8); this.steer = lerp(this.steer, this.v > 500 ? -0.6 : 0, dt * 2); this.z += this.v * dt; this.motor(50 + this.v / 60, 0.08); this.tyres(900, this.v > 3000 ? 0.12 : 0); if (this.pt > 4.6) { this.motor(40, 0); this.tyres(900, 0); s.play(songs.coastEnd); this.won(); } this.road(dt, s); return; }
    if (this.phase === 'drive') { this.time -= dt; this.lap += dt; if (this.time < 10 && Math.ceil(this.time) !== Math.ceil(this.time + dt)) s.sfx('beep'); if (this.time <= 0) { this.time = 0; this.phase = 'out'; this.pt = 0; this.say('TIME UP', 4); } }
    if (this.phase === 'out' && (this.v < 200 && this.pt > 1.6 || this.pt > 5)) { this.motor(40, 0); this.tyres(900, 0); this.lost(); return; }
    // the car
    const gas = (d.a || d.up) && this.phase === 'drive', brake = d.b || d.down, seg = this.seg(this.z), part = this.v / TOP; if (h.c) { this.own = true; this.gear = 1 - this.gear; s.sfx('pick'); } if (!this.own) this.gear = part > 0.44 ? 1 : part < 0.4 ? 0 : this.gear;
    if (this.spin > 0) { this.spin -= dt; this.v = Math.max(0, this.v - 5200 * dt); this.hop = Math.max(0, this.hop + this.hv * dt); this.hv -= 700 * dt; if (this.hop === 0 && this.hv < -40) this.hv = -this.hv * 0.4; this.x = clamp(this.x + this.push * dt, -2.6, 2.6); this.push *= 0.985; if (rnd() < 0.5) this.bits.add(W / 2 + rnd(-40, 40), 262, 2, { c: ['#fff', '#c8c8d0', '#8a8a92'], v: 50, up: 60, g: -20, size: 3 }); if (this.spin <= 0) { this.v = 0; this.hop = 0; this.x = clamp(this.x, -0.5, 0.5); this.steer = 0; } }
    else {
      const max = this.gear ? 1 : 0.6, pull = this.gear ? (part < 0.35 ? 0.13 : 0.3 * (1 - part * 0.72)) : part < max ? 0.4 : -0.5; this.v += (gas ? pull : -0.13) * TOP * dt; if (brake) this.v -= TOP * 0.75 * dt; const want = (d.right ? 1 : 0) - (d.left ? 1 : 0); this.steer = clamp(lerp(this.steer, want, dt * (want ? 6 : 9)), -1, 1); const grip = Math.min(1, part * 2.2);
      this.x += (this.steer * 1.8 * grip - seg.curve * part * part * 0.36) * dt; this.slide = lerp(this.slide, Math.abs(seg.curve * part) > 2.6 && Math.abs(this.steer) > 0.5 || (brake && part > 0.4) ? 1 : 0, dt * 8); this.tyres(780 + part * 300, this.slide * 0.13 * (this.v > 1500 ? 1 : 0));
      const edge = this.edge(); this.off = edge > 0; if (this.off) { const lim = TOP * 0.32; if (this.v > lim) this.v -= (this.v - lim) * 2.2 * dt; if (this.v > 1500) { this.shake = 0.05; if (rnd() < 0.6) this.bits.add(W / 2 + rnd(-46, 46), 264, 2, { c: LAND[seg.n].ground.map((c) => css(c)), v: 60, up: 50, size: 3 }); } } else if (this.slide > 0.5 && this.v > 5000 && rnd() < 0.5) this.bits.add(W / 2 + pickOne([-40, 40]), 264, 1, { c: ['#e8e8f0', '#c0c0c8'], v: 26, up: 24, g: -30, size: 3 });
      this.v = clamp(this.v, 0, TOP); this.x = clamp(this.x, -3, 3);
    }
    const rpm = this.gear ? 62 + part * 168 : 62 + (part / 0.6) * 168; this.motor(rpm * (gas ? 1 : 0.92), this.spin > 0 ? 0.04 : gas ? 0.13 : 0.08); this.score += this.v * dt * 0.018 * (this.off ? 0.2 : 1); this.road(dt, s);
  }
  /** How far off the tarmac we are. */
  edge() { const g = this.seg(this.z), a = g.a0; if (a === undefined || this.side) return Math.abs(this.x) - 1; return Math.max(Math.abs(this.x) - 1 - a, a - 1 - Math.abs(this.x)); }
  /** Move on along the road, past or into whatever is there. */
  road(dt, s) {
    const from = Math.floor(this.z / SEG); if (this.phase !== 'goal') this.z += this.v * dt; const to = Math.min(this.segs.length - 1, Math.floor(this.z / SEG)), sg = this.segs[to]; this.turn += sg.curve * (this.v / TOP) * dt * 46;
    if (!this.side && to >= this.forkAt) { this.side = this.x >= 0 ? 1 : -1; this.x -= this.side * this.segs[to].a0; const next = first(this.row + 1) + (this.node - first(this.row)) + (this.side > 0 ? 1 : 0); this.next = next; const mid = this.segs[to].mid + this.side * APART; this.row++; this.edgeAt = this.end; this.stretch(next, mid); this.traffic = this.traffic.filter((c) => c.z > this.z - 3000); }
    if (this.side && to >= this.edgeAt) { this.from = this.node; this.node = this.next; this.path.push(this.node); this.side = 0; this.blend = 0; this.laps.push(this.lap); this.lap = 0; const more = [0, 54, 53, 52, 52][this.row]; this.time = Math.min(99, this.time + more); this.score += 20000; s.sfx('check'); this.say(`+${more} SECONDS`, 2.4); }
    if (this.phase === 'drive' && to >= this.goal) { this.phase = 'goal'; this.pt = 0; this.laps.push(this.lap); this.bonus = Math.round(this.time) * 5000; this.score += this.bonus + 100000; s.stop(); s.sfx('check'); s.sfx('woof'); this.say(this.node === 14 ? 'HOME!' : 'GOAL!', 9); }
    for (const c of this.traffic) c.z += c.v * dt * (this.phase === 'ready' ? 0 : 1); const here = this.middle(this.z) + this.x;
    if (this.spin <= 0 && this.phase !== 'goal') {
      for (const c of this.traffic) { const gap = c.z - this.z; if (gap < 320 && gap > -160 && !c.hit) { const cx = this.carX(c), dx = here - cx; if (Math.abs(dx) < (c.k === 'lorry' || c.k === 'coach' ? 0.36 : 0.3) && this.v > c.v) { c.hit = 0.6; const fast = this.v - c.v; if (fast > TOP * 0.5) this.crash(Math.sign(dx) || 1, s); else { this.v = c.v * 0.62; this.x += Math.sign(dx) * 0.08; s.sfx('smack'); s.sfx('horn'); this.shake = 0.3; c.v = Math.min(TOP * 0.7, c.v * 1.15); } } } if (c.hit) c.hit = Math.max(0, c.hit - dt); if (!c.done && gap < -200) { c.done = true; this.passed++; this.score += 2000; } }
      if (this.off && this.v > 1200) for (let i = from; i <= to; i++) for (const o of this.segs[i].things) { if (SOFT.has(o.k)) continue; const wide = (FRAMES[o.k][o.k.replace(/2$/, '')][0][2] * SIZE[o.k] * 0.16) / 290 + 0.13; if (Math.abs(here - this.segs[i].mid - o.x) < wide) { if (this.v > TOP * 0.27) this.crash(o.x < here - this.segs[i].mid ? 1 : -1, s, true); else { this.v = 0; this.x -= Math.sign(o.x) * 0.3; s.sfx('hit'); } return; } }
    }
    if (this.traffic.length && this.traffic[0].z < this.z - 60000) this.traffic.shift();
  }
  carX(c) { const g = this.seg(c.z); return (g.a0 === undefined ? g.mid : g.mid + c.side * lerp(g.a0, g.a1, (c.z / SEG) % 1)) + c.x; }
  crash(dir, s, hard) { this.spin = hard ? 2.4 : 1.9; this.hv = hard ? 230 : 140; this.push = dir * (hard ? 0.9 : 0.6); if (hard) this.push = -Math.sign(this.x) * 0.8; this.shake = 0.5; this.v *= 0.7; s.sfx('crash'); s.sfx('woof'); this.tyres(900, 0); this.bits.add(W / 2, 240, 40, { c: ['#fff', '#ffd84a', '#ff7a3a', '#c8c8d0'], v: 200 }); }
  say(s, t) { this.note = { s, t }; }
  // ------------------------------------------------------------------ playing itself
  bot() {
    const o = {}; if (this.phase === 'radio') return { a: this.pt > 1 }; if (this.phase !== 'drive') return o; o.a = true; const look = this.seg(this.z + this.v * 0.35), here = this.middle(this.z) + this.x, g = this.seg(this.z + this.v * 0.5); this.want ??= 0; if (g.a0 !== undefined && !this.side) { this.way ??= pickOne([-1, 1]); this.want = this.way * Math.max(0.5, g.a0); } else { this.way = undefined; const lanes = [-0.64, 0, 0.64], free = lanes.map((l) => { let f = 1e6; for (const c of this.traffic) { const gap = c.z - this.z; if (gap > -300 && gap < 9000 && Math.abs(this.carX(c) - this.middle(c.z) - l) < 0.42) f = Math.min(f, gap); } return f; }); let best = 0; lanes.forEach((l, i) => { if (free[i] - Math.abs(l - this.x) * 1500 > free[best] - Math.abs(lanes[best] - this.x) * 1500) best = i; }); this.want = lanes[best]; if (free[best] < 1500 && this.v > 7500) o.b = true; }
    const e = this.want - this.x + look.curve * (this.v / TOP) ** 2 * 0.1; if (e > 0.05) o.right = true; else if (e < -0.05) o.left = true; if (Math.abs(look.curve) > 5 && this.v > 10200) o.a = false; return o;
  }
  report() { return [this.mode, this.phase, this.node, 't' + Math.round(this.time), 'v' + Math.round((this.v / TOP) * 293), 'passed' + this.passed].join(' '); }
  key() { return [this.mode, this.phase, this.node, this.spin > 0].join(); }
  // ------------------------------------------------------------------ drawing
  paint(g) {
    const z = this.z, base = this.seg(z), L = LAND[this.node], O = LAND[this.from], b = this.blend; g.save(); if (this.shake > 0) g.translate(Math.round(rnd(-1.5, 1.5)), Math.round(rnd(-1.5, 1.5)));
    const tz = (z + CAR) / SEG, ps = this.seg(z + CAR), camY = lerp(ps.y0, ps.y1, tz % 1) + EYE, line = SKYLINE;
    sky(g, L.sky.map((c, i) => mix(O.sky[i], c, b)), line + 14); if (L.moon && b > 0.5) { g.globalAlpha = 0.2; disc(g, 262, 54, 34, '#cfd8ff'); g.globalAlpha = 1; disc(g, 262, 54, 24, '#eef0ff'); disc(g, 254, 48, 5, '#cfd4ee'); disc(g, 270, 61, 7, '#d4d8f0'); }
    for (const [n, a] of b < 1 ? [[this.from, 1], [this.node, b]] : [[this.node, 1]]) { const [far, near, cl] = behind(n); g.globalAlpha = a; for (const [c, k, y] of [[cl, 0.35, line - 112], [far, 0.6, line - 88], [near, 1, line - 86]]) { const o = ((Math.round(this.turn * k + (k === 0.35 ? this.clock * 2 : 0)) % 768) + 768) % 768; g.drawImage(c, -o, y); g.drawImage(c, 768 - o, y); } } g.globalAlpha = 1;
    // the ground, near to far
    const cam = (this.middle(z + CAR) + this.x) * HALF, pct = (z % SEG) / SEG; let acc = 0, dx = -(base.curve * pct), clip = H + 30; const seen = []; g.fillStyle = css(mix(L.ground[0], L.haze, 0.6)); g.fillRect(0, line, W, H - line);
    for (let n = 0; n < SEEN; n++) {
      const s = this.segs[base.i + n]; if (!s) break; const z0 = s.i * SEG - z, z1 = z0 + SEG, a0 = acc, a1 = acc + dx; acc += dx; dx += s.curve; s.clip = clip; if (z0 <= 60) { continue; } const k0 = LENS / z0, k1 = LENS / z1, y0 = line + k0 * (camY - s.y0) * TALL, y1 = line + k1 * (camY - s.y1) * TALL; s.k = k0; s.sy = y0; s.ax = a0; seen.push(s); if (y1 >= y0 || y1 >= clip) continue;
      const t = LAND[s.n], alt = Math.floor(s.i / 3) % 2, fog = clamp((n / SEEN) ** 2.2 * 1.05, 0, 0.92), tint = (c) => css(fog > 0.03 ? mix(typeof c === 'string' ? hex(c) : c, t.haze, fog) : typeof c === 'string' ? hex(c) : c); const X0 = (u) => W / 2 + k0 * (u * HALF - cam - a0) * 192, X1 = (u) => W / 2 + k1 * (u * HALF - cam - a1) * 192, top = Math.floor(y1), base0 = Math.max(top + 1, Math.floor(y0)), low = Math.min(clip, base0);
      g.fillStyle = tint(t.ground[alt]); g.fillRect(0, top, W, low - top); const quad = (u0, u1, v0, v1, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(X0(u0), base0); g.lineTo(X0(u1), base0); g.lineTo(X1(v1), top); g.lineTo(X1(v0), top); g.fill(); };
      if (t.sea) { const m = s.mid - (s.a0 || 0), q = Math.sin(s.i * 0.21) * 0.12; quad(m - 60, m - 2.7 + q, m - 60, m - 2.7 + q, tint(t.night ? '#101c50' : alt ? '#2a8ad8' : '#3494e0')); quad(m - 2.7 + q, m - 2.55 + q, m - 2.7 + q, m - 2.55 + q, tint(t.night ? '#6a78c0' : '#f4ffff')); }
      const mids = s.a0 === undefined ? [[s.mid, s.mid]] : [[s.mid - s.a0, s.mid - s.a1], [s.mid + s.a0, s.mid + s.a1]]; for (const [p, q] of mids) quad(p - 1.09, p + 1.09, q - 1.09, q + 1.09, tint(t.edge[alt])); for (const [p, q] of mids) quad(p - 1, p + 1, q - 1, q + 1, tint(t.road[alt])); if (alt) for (const [p, q] of mids) for (const o of [-0.333, 0.333]) quad(p + o - 0.018, p + o + 0.018, q + o - 0.018, q + o + 0.018, tint(t.line)); clip = Math.min(clip, top);
    }
    // what stands on it, far to near
    for (const c of this.traffic) { const i = Math.floor(c.z / SEG) - base.i; if (i >= 0 && i < SEEN) { const s = this.segs[base.i + i]; if (s) (s.cars ??= []).push(c); } } let mine = false;
    for (let i = seen.length - 1; i >= 0; i--) { const s = seen[i]; if (!mine && s.i * SEG < z + CAR) { this.car(g); mine = true; } const n = s.i - base.i, dim = clamp((n / SEEN - 0.72) / 0.28, 0, 1); g.globalAlpha = 1 - dim * 0.9; const at = (u) => W / 2 + s.k * (u * HALF - cam - s.ax) * 192;
      if (s.gate) { const half = 1.32 * HALF * s.k * 192, x = at(s.mid), h = half * 1.25, y = s.sy, thick = Math.max(1, half * 0.05); this.cut(g, s, () => { g.fillStyle = '#d8dce8'; g.fillRect(x - half - thick, y - h, thick * 2, h); g.fillRect(x + half - thick, y - h, thick * 2, h); g.drawImage(board(s.gate), x - half, y - h, half * 2, half * 0.26); }); }
      if (!s.cars && !s.things.length) continue; for (const o of s.things) { const f = FRAMES[o.k][o.k.replace(/2$/, '')][0], k = s.k * 1100 * SIZE[o.k]; this.cut(g, s, () => sprite(g, sheet, f, at(s.mid + o.x), s.sy - (o.k === 'gull' ? 110 * s.k * 1100 + Math.sin(this.clock * 3 + o.x) * 6 : 0), o.flip, k)); }
      if (s.cars) { for (const c of s.cars.sort((p, q) => q.z - p.z)) { const f0 = (c.z % SEG) / SEG, zz = c.z - z, k = LENS / zz, y = line + k * (camY - lerp(s.y0, s.y1, f0)) * TALL, x = W / 2 + k * (this.carX(c) * HALF - cam - s.ax) * 192, view = clamp(Math.round(2 + (x - W / 2) / 170 - s.curve * 0.16), 0, 4), m = FRAMES[c.k][`drive${view}`]; this.cut(g, s, () => sprite(g, sheet, m[0], x, y, false, k * 880)); } s.cars = null; }
    }
    g.globalAlpha = 1; for (const s of seen) s.cars = null; if (!mine) this.car(g); if (L.snow || L.leaves) for (let i = 0; i < 34; i++) { const q = (this.clock * (0.5 + this.v / TOP) + i * 0.137) % 1, a = i * 2.4, r = q * q * 260; g.fillStyle = L.snow ? '#fff' : ['#e8a03a', '#c8602a', '#f0c85a'][i % 3]; g.fillRect(W / 2 + Math.cos(a) * r * 1.2, line - 20 + Math.sin(a) * r + q * 40, 1 + q * 2.4, 1 + q * 2.4); }
    this.bits.draw(g); g.restore(); this.panel(g);
  }
  /** Draw something hidden by the hill in front of it. */
  cut(g, s, f) { if (s.sy > s.clip + 1) { g.save(); g.beginPath(); g.rect(-9, -9, W + 18, s.clip + 9); g.clip(); f(); g.restore(); } else f(); }
  car(g) {
    const m = FRAMES.roadster, y = 266 - this.hop, x = W / 2, k = 0.8; g.fillStyle = 'rgba(10,10,20,.35)'; g.fillRect(x - 44, 260, 88, 6); if (this.spin > 0) { sprite(g, sheet, m.spin[Math.floor((this.spin * 11) % 8)], x, y, false, k); return; } const lean = this.phase === 'goal' && this.v < 600 ? 0 : this.steer, i = clamp(Math.round(2 - lean * 1.9), 0, 4), f = m[`drive${i}`][this.v > 100 ? Math.floor(this.clock * 24) % 2 : 0], bump = this.v > 3000 && Math.floor(this.clock * 18) % 3 === 0 ? 1 : 0; sprite(g, sheet, f, x, y - bump, false, k);
  }
  panel(g) {
    if (this.phase === 'radio') { this.radio(g); return; } const kph = Math.round((this.v / TOP) * 293), low = this.time < 10; text(g, 'TIME', 10, 6, '#ffd84a'); text(g, Math.ceil(this.time), 10, 17, low && this.clock % 0.5 < 0.25 ? '#ff4a4a' : '#fff', { k: 2 }); text(g, 'SCORE', W / 2, 6, '#ffd84a', { to: 0.5 }); text(g, Math.round(this.score), W / 2, 17, '#fff', { to: 0.5 }); text(g, `TOP ${Math.max(this.best.top, Math.round(this.score))}`, W - 8, 6, '#8af0e8', { to: 1 });
    this.map(g, W - 50, 20, 4); text(g, kph, 62, 262, '#fff', { to: 1, k: 2 }); text(g, 'KM/H', 66, 270, '#ffd84a'); for (let i = 0; i < 18; i++) { g.fillStyle = '#0a0a18'; g.fillRect(7 + i * 5, 279, 5, 6); g.fillStyle = i < (kph / 293) * 18 ? (i > 14 ? '#ff4a4a' : i > 10 ? '#ffd84a' : '#5af07a') : '#2a2a40'; g.fillRect(8 + i * 5, 280, 3, 4); } text(g, this.gear ? 'HI' : 'LO', W - 10, 270, this.gear ? '#ff8a5a' : '#5af07a', { to: 1, k: 2 }); if (this.clock < 14 && this.row === 0 && !this.own) text(g, says('C: GEAR', 'GEAR'), W - 10, 256, '#c8c8e0', { to: 1 });
    if (this.phase === 'ready') { const n = Math.floor(this.pt / 0.9); for (let i = 0; i < 3; i++) { disc(g, W / 2 - 28 + i * 28, 78, 12, '#0a0a18'); disc(g, W / 2 - 28 + i * 28, 78, 10, i < n ? '#ff3a3a' : '#3a1a24'); } text(g, LAND[0].name, W / 2, 104, '#fff', { to: 0.5 }); }
    const s = this.seg(this.z + 90 * SEG); if (this.phase === 'drive' && !this.side && s.a0 !== undefined && this.row < 4) { const a = first(this.row + 1) + this.node - first(this.row); if (this.clock % 0.6 < 0.45) { text(g, '<', 14, 92, '#ffd84a', { k: 2 }); text(g, '>', W - 14, 92, '#ffd84a', { k: 2, to: 1 }); } text(g, LAND[a].name.slice(0, 19), 34, 88, '#fff'); text(g, LAND[a + 1].name.slice(0, 19), W - 34, 102, '#fff', { to: 1 }); }
    if (this.blend < 1 && this.clock > 5) text(g, LAND[this.node].name, W / 2, 62, '#fff', { to: 0.5, k: LAND[this.node].name.length > 16 ? 1 : 2 }); if (this.note) text(g, this.note.s, W / 2, 84, '#ffd84a', { to: 0.5, k: 2 }); if (this.phase === 'goal' && this.pt > 1) text(g, `TIME BONUS ${this.bonus}`, W / 2, 110, '#fff', { to: 0.5 });
  }
  /** The fifteen stretches as a small triangle, lying on its side. */
  map(g, x, y, k) { for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) { const n = first(r) + i, on = this.path.includes(n), px = x + r * k * 2.2, py = y + 4 * k + (i * 2 - r) * k * 0.95; g.fillStyle = '#0a0a18'; g.fillRect(px - 1, py - 1, k + 2, k + 2); g.fillStyle = n === this.node && this.clock % 0.5 < 0.3 ? '#fff' : on ? '#ffd84a' : '#4a5a8a'; g.fillRect(px, py, k, k); } }
  radio(g) {
    g.fillStyle = 'rgba(8,10,40,.6)'; g.fillRect(0, 0, W, H); text(g, 'PICK A TUNE', W / 2, 40, '#fff', { to: 0.5, k: 2 }); g.fillStyle = '#15151f'; g.fillRect(52, 84, 280, 96); g.fillStyle = '#3a3a4c'; g.fillRect(54, 86, 276, 4); g.fillStyle = '#f0c878'; g.fillRect(96, 100, 192, 34); g.fillStyle = '#4a2a1a'; for (let i = 0; i < 25; i++) g.fillRect(102 + i * 7.5, 104, 1, i % 5 ? 5 : 10); RADIO.forEach((r, i) => { g.fillStyle = '#4a2a1a'; g.fillRect(126 + i * 64, 104, 3, 12); }); this.dial = lerp(this.dial ?? 126, 126 + this.pick * 64, 0.14); g.fillStyle = '#d82a2a'; g.fillRect(Math.round(this.dial), 101, 3, 32); for (const x of [74, 310]) { disc(g, x, 117, 14, '#0a0a12'); disc(g, x, 117, 11, '#8a8a9c'); disc(g, x, 117, 8, '#5a5a6c'); const a = this.dial * 0.06; g.fillStyle = '#fff'; g.fillRect(x + Math.cos(a) * 6, 117 + Math.sin(a) * 6, 2, 2); } text(g, RADIO[this.pick].name, W / 2, 150, '#5af0c8', { to: 0.5, k: 2 });
    for (let i = 0; i < 5; i++) { const q = (this.clock * 0.7 + i * 0.2) % 1; text(g, i % 2 ? '~' : '*', 100 + i * 46 + Math.sin(q * 6 + i) * 8, 84 - q * 26, '#ffd84a', { edge: null }); } text(g, 'LEFT RIGHT TO TUNE   Z TO DRIVE', W / 2, 204, '#fff', { to: 0.5 });
  }
  ending(g, t) {
    if (t < 0.02) this.bits.list = []; const n = this.node, L = LAND[n]; sky(g, L.sky, 150); const [far, near, cl] = behind(n); g.drawImage(cl, -40, 10); g.drawImage(far, -120, 62); g.drawImage(near, -60, 64); g.fillStyle = css(L.ground[0]); g.fillRect(0, 150, W, H); g.fillStyle = L.road[0]; g.fillRect(0, 206, W, 60); g.fillStyle = '#f4f4f4'; g.fillRect(0, 204, W, 2); g.fillRect(0, 266, W, 2); const put = (k, x, y, s, f) => sprite(g, sheet, FRAMES[k][k.replace(/2$/, '')][0], x, y, f, s);
    if (L.moon) { disc(g, 320, 34, 20, '#eef0ff'); put('market', 270, 200, 1); put('lamp', 170, 202, 1); put('deadtree', 40, 198, 1, true); put('grave', 90, 196, 0.8); } else { put(L.things[0][0], 330, 200, 1); put(L.things[1][0], 46, 200, 1, true); put(L.things[0][0], 270, 184, 0.7); put('house', 200, 190, 0.8); } sprite(g, sheet, FRAMES.roadster.spin[2], 190, 250); const stop = (this.path || [0]).map((q) => LAND[q].name);
    g.fillStyle = 'rgba(6,8,30,.62)'; g.fillRect(8, 8, W - 16, 86); ({ 10: ['THE DOG HAS NEVER SEEN SNOW.', 'THE DOG IS NOT IMPRESSED.'], 11: ['LEAVES ALL OVER THE BACK SEAT.', 'NOBODY MINDS.'], 12: ['DINNER IS LATE AND LONG', 'AND NOBODY LOOKS AT THE TIME.'], 13: ['EVERY LIGHT IN TOWN IS GREEN.', 'ONE MORE TIME ROUND, THEN.'], 14: ['ALL ROADS COME BACK TO NEWENT.', 'IT HAS BEEN EXPECTING YOU.'] }[n] || ['THE END OF THE ROAD.', '']).forEach((w, i) => { if (t > 0.6 + i * 0.9) text(g, w, W / 2, 16 + i * 13, '#fff', { to: 0.5 }); });
    if (t > 2.4) stop.forEach((w, i) => text(g, w, 20 + (i > 2 ? 190 : 0), 48 + (i % 3) * 11, '#8af0e8')); if (t > 3) text(g, `SCORE ${Math.round(this.score)}`, W / 2, 82, '#ffd84a', { to: 0.5 });
  }
  tally() { this.score = Math.round(this.score / 10) * 10; super.tally(); }
}

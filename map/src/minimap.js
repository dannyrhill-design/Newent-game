/** The little map in the corner: a drawing of the town, and an arrow for the player. */
import { flowerURL } from './flowers.js';
import { AREA, MIDDLE, OUTLINE, past } from './world/area.js';
import { LINE, under } from './world/line.js';

const SCALE = 1.5, SPAN = 230, ALL = AREA.x1 - AREA.x0 + 16; // drawing pixels per metre; metres across the small map, and the big one, which shows the whole round town
const ROAD = { secondary: 8, tertiary: 7, residential: 6, unclassified: 5.5, service: 3.5 };

/** Everything that keeps still, drawn once. */
function drawTown(data, shapes, trails, forest) {
  const [cx, cz] = data.center, S = SCALE, half = data.size / 2, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = data.size * S;
  const X = (x) => (x - cx + half) * S, Z = (z) => (z - cz + half) * S;
  const trace = (pts, close) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); if (close) g.closePath(); };
  // only the part of town that is in the game
  trace(OUTLINE, true); g.save(); g.clip(); g.fillStyle = 'rgba(16, 22, 24, .3)'; g.fillRect(0, 0, c.width, c.height); g.lineJoin = g.lineCap = 'round';
  for (const a of data.areas) { if (a.cls === 'farmland' || a.cls === 'industrial') continue; trace(a.pts, true); g.fillStyle = /cemetery|grave/.test(a.cls) ? 'rgba(70, 82, 72, .3)' : 'rgba(62, 88, 66, .3)'; g.fill(); }
  if (forest.length) { const xs = forest.map((p) => p[0]), zs = forest.map((p) => p[1]), fx = Math.min(...xs), fz = Math.min(...zs), fw = Math.max(...xs) - fx, fh = Math.max(...zs) - fz; trace(forest, true); g.fillStyle = 'rgba(26, 58, 34, .75)'; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(70, 110, 66, .55)'; for (let i = 0; i < 2600; i++) { const a = (i * 0.61803) % 1, b = (i * 0.75488) % 1; g.beginPath(); g.arc(X(fx + a * fw), Z(fz + b * fh), 1.6 * S, 0, 7); g.fill(); } g.restore(); }
  g.strokeStyle = '#31506a'; g.lineWidth = 1.6 * S; for (const s of data.streams) { trace(s); g.stroke(); }
  g.fillStyle = '#31506a'; for (const l of data.lakes) { trace(l.pts, true); g.fill(); }
  g.setLineDash([3, 4]); g.strokeStyle = '#6b6a60'; g.lineWidth = 1.2 * S; for (const p of data.paths) { trace(p); g.stroke(); } g.setLineDash([]);
  g.strokeStyle = '#d8c48c'; g.lineWidth = 2.2 * S; for (const p of trails) { trace(p); g.stroke(); }
  for (const [extra, colour] of [[1.6, '#11161a'], [0, '#7d7a6e']]) for (const r of data.roads) { if (!ROAD[r.cls]) continue; trace(r.pts); g.strokeStyle = colour; g.lineWidth = (ROAD[r.cls] + extra) * S; g.stroke(); }
  // the railway: a dark line with sleepers across it, and only dots where it is under the fayre; and its one platform
  const rail = (deep) => { let run = []; const runs = [run]; for (let z = 0; z <= LINE.long + 4; z += 4) { if (under(z, 0) === deep) run.push(LINE.put(0, z)); else if (run.length) runs.push((run = [])); } return runs.filter((r) => r.length > 1); };
  const lay = (runs, colour, wide, dash) => { g.strokeStyle = colour; g.lineWidth = wide * S; g.lineCap = 'butt'; g.setLineDash(dash.map((q) => q * S)); for (const r of runs) { trace(r); g.stroke(); } g.setLineDash([]); g.lineCap = 'round'; };
  lay(rail(false), '#11161a', 3.4, []); lay(rail(false), '#c9b8a0', 3.4, [0.9, 2.1]); lay(rail(false), '#8d8478', 1.1, []); lay(rail(true), 'rgba(201, 184, 160, .5)', 1.2, [2, 5]);
  const P = LINE.platform; trace([[P.x, P.z0], [P.x, P.z1], [P.x - P.deep, P.z1], [P.x - P.deep, P.z0]].map(([x, z]) => LINE.put(x, z)), true); g.fillStyle = '#b3282d'; g.fill();
  for (const { pts, name } of shapes) { trace(pts, true); g.fillStyle = name ? '#d9b26a' : '#a39c8a'; g.fill(); }
  g.restore(); trace(OUTLINE, true); g.strokeStyle = 'rgba(216, 196, 140, .5)'; g.lineWidth = 2; g.stroke();
  return { canvas: c, X, Z };
}

/** A lit doorway: a building you have been inside. */
function door(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.shadowColor = 'rgba(255, 190, 90, .9)'; g.shadowBlur = 7 * s; g.fillStyle = '#ffc861'; g.strokeStyle = '#11161a'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(-5, 7); g.lineTo(-5, -3); g.arc(0, -3, 5, Math.PI, 0); g.lineTo(5, 7); g.closePath(); g.stroke(); g.fill(); g.shadowBlur = 0; g.fillStyle = '#3a2a12'; g.beginPath(); g.moveTo(-2.6, 7); g.lineTo(-2.6, -2.5); g.arc(0, -2.5, 2.6, Math.PI, 0); g.lineTo(2.6, 7); g.closePath(); g.fill(); g.restore();
}

/** Something you have collected: a small pale stone. */
function gem(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.shadowColor = 'rgba(150, 215, 255, .95)'; g.shadowBlur = 7 * s; g.fillStyle = '#bfe6ff'; g.strokeStyle = '#11161a'; g.lineWidth = 2.4; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(0, -7); g.lineTo(5.2, 0); g.lineTo(0, 7); g.lineTo(-5.2, 0); g.closePath(); g.stroke(); g.fill(); g.shadowBlur = 0; g.fillStyle = '#6fa9cc'; g.beginPath(); g.moveTo(0, -7); g.lineTo(5.2, 0); g.lineTo(0, 7); g.closePath(); g.fill(); g.restore();
}

/** The Beast: a small pair of wings, with a pointer when he is off the edge of the map. */
function wings(g, p, s) {
  g.save(); g.translate(p.x, p.y); g.scale(s, s); if (p.off) { g.save(); g.rotate(p.turn); g.fillStyle = '#c9f27a'; g.beginPath(); g.moveTo(13, 0); g.lineTo(8.5, -4); g.lineTo(8.5, 4); g.closePath(); g.fill(); g.restore(); }
  g.shadowColor = 'rgba(190, 255, 110, .95)'; g.shadowBlur = 8 * s; g.fillStyle = '#c9f27a'; g.strokeStyle = '#11161a'; g.lineWidth = 2.4; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(0, -3); g.quadraticCurveTo(4, -8, 9.5, -5.5); g.quadraticCurveTo(8, -1.5, 8.5, 2.5); g.quadraticCurveTo(5, 0.5, 2.6, 3); g.lineTo(0, 7); g.lineTo(-2.6, 3); g.quadraticCurveTo(-5, 0.5, -8.5, 2.5); g.quadraticCurveTo(-8, -1.5, -9.5, -5.5); g.quadraticCurveTo(-4, -8, 0, -3); g.closePath(); g.stroke(); g.fill(); g.restore();
}

/** Something lying about to be picked up: a dot. */
function dot(g, x, y, s, colour) { g.fillStyle = '#11161a'; g.beginPath(); g.arc(x, y, 3.6 * s, 0, 7); g.fill(); g.fillStyle = colour; g.beginPath(); g.arc(x, y, 2.5 * s, 0, 7); g.fill(); }

/** Something that calls to you: rings spread from it while it does, and off the edge of the map it has a pointer. `draw` is the thing itself. */
function calling(g, p, s, pulse, draw, green = false) {
  const [rgb, fill, glow] = green ? ['96, 255, 120', '#5dff7a', 'rgba(80, 255, 110, .95)'] : ['255, 214, 110', '#ffd24a', 'rgba(255, 200, 80, .95)'];
  g.save(); g.translate(p.x, p.y); g.scale(s, s); const t = (performance.now() / 1800) % 1; if (pulse) for (const k of [t, (t + 0.5) % 1]) { g.strokeStyle = `rgba(${rgb}, ${0.9 * (1 - k)})`; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 8 + 11 * k, 0, 7); g.stroke(); }
  if (p.off) { g.save(); g.rotate(p.turn); g.fillStyle = fill; g.beginPath(); g.moveTo(14.5, 0); g.lineTo(10, -4); g.lineTo(10, 4); g.closePath(); g.fill(); g.restore(); }
  g.shadowColor = glow; g.shadowBlur = 8 * s; g.fillStyle = fill; g.strokeStyle = '#11161a'; g.lineWidth = 2.6; g.lineJoin = 'round'; draw(g); g.restore();
}
/** The bell on the jetty. */
const bell = (g) => { g.beginPath(); g.moveTo(-8, 5); g.quadraticCurveTo(-5, 2, -5, -3); g.quadraticCurveTo(-4.6, -8, 0, -8.6); g.quadraticCurveTo(4.6, -8, 5, -3); g.quadraticCurveTo(5, 2, 8, 5); g.closePath(); g.stroke(); g.fill(); g.shadowBlur = 0; g.beginPath(); g.arc(0, 7.2, 2.3, 0, 7); g.stroke(); g.fill(); };
/** The big top, in red and white stripes, with a flag. */
const tent = (g) => {
  const side = (x) => { g.lineTo(x * 9, -1.5); g.lineTo(x * 7.6, 7); }; g.beginPath(); g.moveTo(0, -8); g.lineTo(9, -1.5); g.lineTo(7.6, 7); g.lineTo(-7.6, 7); g.lineTo(-9, -1.5); g.closePath(); g.stroke(); g.fillStyle = '#fff3dc'; g.fill(); g.shadowBlur = 0; g.fillStyle = '#d8342c';
  for (const x of [-1, -0.2, 0.6]) { g.beginPath(); g.moveTo(0, -8); side(x); g.lineTo((x + 0.4) * 7.6, 7); g.lineTo((x + 0.4) * 9, -1.5); g.closePath(); g.fill(); } g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -8); g.lineTo(0, -12.5); g.stroke(); g.beginPath(); g.moveTo(0, -12.5); g.lineTo(4.5, -11); g.lineTo(0, -9.6); g.closePath(); g.fill();
};
/** The eagle at the birds of prey centre, wings out. */
const eagle = (g) => { g.beginPath(); g.moveTo(0, -7); g.quadraticCurveTo(2.6, -6.5, 2.4, -3); g.quadraticCurveTo(6, -7, 11, -6); g.quadraticCurveTo(9.5, 0, 3, 2); g.lineTo(4, 8); g.lineTo(-4, 8); g.lineTo(-3, 2); g.quadraticCurveTo(-9.5, 0, -11, -6); g.quadraticCurveTo(-6, -7, -2.4, -3); g.quadraticCurveTo(-2.6, -6.5, 0, -7); g.closePath(); g.stroke(); g.fill(); };
/** The train, seen from the front. */
const train = (g) => { g.beginPath(); g.moveTo(-8, 6); g.lineTo(-6, 2); g.arc(0, -1, 6.2, Math.PI * 0.85, Math.PI * 0.15); g.lineTo(6, 2); g.lineTo(8, 6); g.closePath(); g.stroke(); g.fill(); g.shadowBlur = 0; g.fillStyle = '#11161a'; g.beginPath(); g.arc(0, -1, 2.4, 0, 7); g.fill(); g.fillRect(-1.6, -11, 3.2, 3.6); };
/** Where the Beast says one of the hidden things is: green, and it swells and shrinks. */
const here = (g) => { g.beginPath(); g.arc(0, 0, 5.6 + 1.5 * Math.sin(performance.now() / 160), 0, 7); g.stroke(); g.fill(); };
const SIGNS = { bell, tent, eagle, train, here };

/** A puzzle solved: its flower. */
const drawn = {}, picture = (kind) => (drawn[kind] ??= Object.assign(new Image(), { src: flowerURL(kind) })), bloom = (g, x, y, s, kind) => { const i = picture(kind); if (!i.complete || !i.naturalWidth) return; const r = 10 * s; g.save(); g.shadowColor = 'rgba(0, 0, 0, .95)'; g.shadowBlur = 5 * s; g.drawImage(i, x - r, y - r, r * 2, r * 2); g.restore(); };

/** Where you are about to go: a ring with a dot in it. */
function target(g, x, y, s) { for (const [w, c] of [[6, '#11161a'], [2.6, '#fff']]) { g.strokeStyle = c; g.lineWidth = w * s; g.beginPath(); g.arc(x, y, 11 * s, 0, 7); g.stroke(); } dot(g, x, y, s * 1.3, '#fff'); }

export class MiniMap {
  /** `shapes`: building outlines `{pts, name}`; `places`: `{x, z, name}`; `street(x, z)`: the name of the street there. */
  constructor(el, data, shapes, places, street, trails = [], forest = []) {
    this.el = el; this.canvas = el.querySelector('canvas'); this.label = el.querySelector('span'); this.town = drawTown(data, shapes, trails, forest);
    this.places = places; this.street = street; this.big = false; this.wait = 0; this.name = null; this.mark = null;
  }

  /** The whole town on another canvas, for choosing a place on. `mark`, { x, z }, is drawn as a target. */
  copy(canvas) { return Object.assign(Object.create(MiniMap.prototype), this, { canvas, label: {}, big: true, mark: null }); }

  /** Is this in the town? */
  holds(x, z) { return past(x, z) < 0; }

  /** What is under a point of the screen, { x, z }, on a big map. null off the town. */
  place(px, py) { const b = this.canvas.getBoundingClientRect(), k = ALL / b.width, x = MIDDLE[0] + (px - b.left - b.width / 2) * k, z = MIDDLE[1] + (py - b.top - b.height / 2) * k; return this.holds(x, z) ? { x, z } : null; }

  /** Small in the corner, or the whole neighbourhood with names. */
  toggle() { this.big = !this.big; this.el.classList.toggle('big', this.big); this.el.setAttribute('aria-pressed', this.big); this.wait = 0; }

  /** `beast`: { x, z } or null. `found`: the rooms you have been in, and `got`: the things you have collected, { x, z, name }. `dots`: what is lying about, [{ items: [{ x, z }], colour, sign, big, pulse, near }], `sign` being one of SIGNS; the big ones show at the rim when they are off the map, and the near ones on top of the arrow. `blooms`: the puzzles solved, { x, z, flower }; they take the place of the doorway there. */
  update(dt, x, z, yaw, beast = null, found = [], got = [], dots = [], blooms = []) {
    if ((this.wait -= dt) > 0) return; this.wait = 0.05;
    const c = this.canvas, ratio = Math.min(2, devicePixelRatio || 1), px = Math.round(c.clientWidth * ratio); if (!px) return;
    if (c.width !== px) c.width = c.height = px;
    const g = c.getContext('2d'), { canvas, X, Z } = this.town, span = this.big ? ALL : SPAN, k = px / (span * SCALE), mid = px / 2, [mx, mz] = this.big ? MIDDLE : [x, z], me = { x: mid + ((x - mx) * px) / span, y: mid + ((z - mz) * px) / span };
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px); g.globalAlpha = this.big ? 0.8 : 0.72; // the town shows through; the arrow and names stay solid
    g.drawImage(canvas, 0, 0, canvas.width, canvas.height, mid - X(mx) * k, mid - Z(mz) * k, canvas.width * k, canvas.height * k); g.globalAlpha = 1;
    const place = (list) => list.map((f) => this.spot(f, mx, mz, px / span, ratio, px)).filter((p) => this.big || !p.off), solved = blooms.map((f) => ({ ...this.spot(f, mx, mz, px / span, ratio, px), flower: f.flower })).filter((p) => this.big || !p.off), spots = place(found.filter((f) => !blooms.some((b) => b.place === f.name))), gems = place(got);
    if (this.big) this.names(g, mx, mz, px / span, ratio, px, [{ x: me.x - 14 * ratio, y: me.y - 14 * ratio, w: 28 * ratio, h: 28 * ratio }, ...[...spots, ...gems, ...solved].map((p) => ({ x: p.x - 9 * ratio, y: p.y - 11 * ratio, w: 18 * ratio, h: 22 * ratio }))]);
    for (const { items, colour, big, near } of dots) if (colour && !near) for (const i of items) { const p = this.spot(i, mx, mz, px / span, ratio, px); if (!p.off || big) dot(g, p.x, p.y, ratio * (big ? 1.5 : 1), colour); }
    for (const p of spots) door(g, p.x, p.y, ratio); for (const p of gems) gem(g, p.x, p.y, ratio); for (const p of solved) bloom(g, p.x, p.y, ratio, p.flower); if (beast) { const p = this.spot(beast, mx, mz, px / span, ratio, px); wings(g, p, ratio); } for (const d of dots) if (SIGNS[d.sign]) for (const i of d.items) calling(g, this.spot(i, mx, mz, px / span, ratio, px), ratio, d.pulse, SIGNS[d.sign], d.sign === 'here');
    if (this.mark) { const p = this.spot(this.mark, mx, mz, px / span, ratio, px); target(g, p.x, p.y, ratio); }
    g.save(); g.translate(me.x, me.y); g.rotate(-yaw); g.scale(ratio, ratio); // north is up; the arrow turns with the player
    g.fillStyle = 'rgba(255, 214, 140, .2)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 34, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); g.fill();
    g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.6); g.lineTo(-6.5, 7); g.closePath(); g.lineWidth = 2.5; g.strokeStyle = '#11161a'; g.stroke(); g.fillStyle = '#ff7a4d'; g.fill(); g.restore();
    for (const { items, colour, near } of dots) if (colour && near) for (const i of items) { const p = this.spot(i, mx, mz, px / span, ratio, px); dot(g, p.x, p.y, ratio * 1.2, colour); } // these only show close by, where the arrow would hide them
    const name = this.street(x, z); if (name !== this.name) { this.name = name; this.label.textContent = name; }
  }

  /** Where something sits on the map; if it is off the map, the nearest place on the rim, and which way it lies. */
  spot(p, x, z, k, ratio, px) {
    let u = (p.x - x) * k, v = (p.z - z) * k; const room = px / 2 - 13 * ratio, far = Math.hypot(u, v), off = far > room, turn = Math.atan2(v, u); if (off) { u *= room / far; v *= room / far; } return { x: px / 2 + u, y: px / 2 + v, off, turn };
  }

  /** Names of known places, leaving out any that would sit on top of another. */
  names(g, x, z, k, ratio, px, taken = []) {
    const size = 11 * ratio, used = [...taken]; g.font = `${size}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3 * ratio; g.strokeStyle = '#11161a'; g.fillStyle = '#f2ead6';
    const near = this.places.map((p) => ({ ...p, d: Math.hypot(p.x - x, p.z - z) })).sort((a, b) => !!b.first - !!a.first || a.d - b.d);
    for (const p of near) {
      const u = px / 2 + (p.x - x) * k, v = px / 2 + (p.z - z) * k, w = g.measureText(p.name).width + 6 * ratio, b = { x: u - w / 2, y: v - size * 0.7, w, h: size * 1.4 };
      if (Math.max(Math.abs(b.x - px / 2), Math.abs(b.x + b.w - px / 2)) ** 2 + (v - px / 2) ** 2 > (px / 2) ** 2 || used.some((q) => b.x < q.x + q.w && q.x < b.x + b.w && b.y < q.y + q.h && q.y < b.y + b.h)) continue;
      used.push(b); g.strokeText(p.name, u, v); g.fillText(p.name, u, v);
    }
  }
}

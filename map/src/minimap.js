/** The little map in the corner: a drawing of the town, and an arrow for the player. */
import { AREA } from './world/area.js';

const SCALE = 1.5, SPAN = 230; // drawing pixels per metre; metres across the small map
const ROAD = { secondary: 8, tertiary: 7, residential: 6, unclassified: 5.5, service: 3.5 };

/** Everything that keeps still, drawn once. */
function drawTown(data, shapes, trails) {
  const [cx, cz] = data.center, S = SCALE, half = data.size / 2, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = data.size * S;
  const X = (x) => (x - cx + half) * S, Z = (z) => (z - cz + half) * S;
  const trace = (pts, close) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); if (close) g.closePath(); };
  // only the part of town that is in the game
  g.beginPath(); g.roundRect(X(AREA.x0), Z(AREA.z0), (AREA.x1 - AREA.x0) * S, (AREA.z1 - AREA.z0) * S, AREA.round * S); g.save(); g.clip(); g.fillStyle = 'rgba(16, 22, 24, .3)'; g.fillRect(0, 0, c.width, c.height); g.lineJoin = g.lineCap = 'round';
  for (const a of data.areas) { if (a.cls === 'farmland' || a.cls === 'industrial') continue; trace(a.pts, true); g.fillStyle = /cemetery|grave/.test(a.cls) ? 'rgba(70, 82, 72, .3)' : 'rgba(62, 88, 66, .3)'; g.fill(); }
  g.strokeStyle = '#31506a'; g.lineWidth = 1.6 * S; for (const s of data.streams) { trace(s); g.stroke(); }
  g.fillStyle = '#31506a'; for (const l of data.lakes) { trace(l.pts, true); g.fill(); }
  g.setLineDash([3, 4]); g.strokeStyle = '#6b6a60'; g.lineWidth = 1.2 * S; for (const p of data.paths) { trace(p); g.stroke(); } g.setLineDash([]);
  g.strokeStyle = '#d8c48c'; g.lineWidth = 2.2 * S; for (const p of trails) { trace(p); g.stroke(); }
  for (const [extra, colour] of [[1.6, '#11161a'], [0, '#7d7a6e']]) for (const r of data.roads) { if (!ROAD[r.cls]) continue; trace(r.pts); g.strokeStyle = colour; g.lineWidth = (ROAD[r.cls] + extra) * S; g.stroke(); }
  for (const { pts, name } of shapes) { trace(pts, true); g.fillStyle = name ? '#d9b26a' : '#a39c8a'; g.fill(); }
  g.restore(); g.beginPath(); g.roundRect(X(AREA.x0), Z(AREA.z0), (AREA.x1 - AREA.x0) * S, (AREA.z1 - AREA.z0) * S, AREA.round * S); g.strokeStyle = 'rgba(216, 196, 140, .5)'; g.lineWidth = 2; g.stroke();
  return { canvas: c, X, Z };
}

export class MiniMap {
  /** `shapes`: building outlines `{pts, name}`; `places`: `{x, z, name}`; `street(x, z)`: the name of the street there. */
  constructor(el, data, shapes, places, street, trails = []) {
    this.el = el; this.canvas = el.querySelector('canvas'); this.label = el.querySelector('span'); this.town = drawTown(data, shapes, trails);
    this.places = places; this.street = street; this.big = false; this.wait = 0; this.name = null;
  }

  /** Small in the corner, or the whole neighbourhood with names. */
  toggle() { this.big = !this.big; this.el.classList.toggle('big', this.big); this.el.setAttribute('aria-pressed', this.big); this.wait = 0; }

  update(dt, x, z, yaw) {
    if ((this.wait -= dt) > 0) return; this.wait = 0.05;
    const c = this.canvas, ratio = Math.min(2, devicePixelRatio || 1), px = Math.round(c.clientWidth * ratio); if (!px) return;
    if (c.width !== px) c.width = c.height = px;
    const g = c.getContext('2d'), { canvas, X, Z } = this.town, span = this.big ? 720 : SPAN, k = px / (span * SCALE), mid = px / 2;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px); g.globalAlpha = this.big ? 0.8 : 0.72; // the town shows through; the arrow and names stay solid
    g.drawImage(canvas, 0, 0, canvas.width, canvas.height, mid - X(x) * k, mid - Z(z) * k, canvas.width * k, canvas.height * k); g.globalAlpha = 1;
    if (this.big) this.names(g, x, z, px / span, ratio, px);
    g.translate(mid, mid); g.rotate(-yaw); g.scale(ratio, ratio); // north is up; the arrow turns with the player
    g.fillStyle = 'rgba(255, 214, 140, .2)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 34, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); g.fill();
    g.beginPath(); g.moveTo(0, -9); g.lineTo(6.5, 7); g.lineTo(0, 3.6); g.lineTo(-6.5, 7); g.closePath(); g.lineWidth = 2.5; g.strokeStyle = '#11161a'; g.stroke(); g.fillStyle = '#ff7a4d'; g.fill();
    const name = this.street(x, z); if (name !== this.name) { this.name = name; this.label.textContent = name; }
  }

  /** Names of known places, leaving out any that would sit on top of another. */
  names(g, x, z, k, ratio, px) {
    const size = 11 * ratio, used = [{ x: px / 2 - 14 * ratio, y: px / 2 - 14 * ratio, w: 28 * ratio, h: 28 * ratio }]; g.font = `${size}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3 * ratio; g.strokeStyle = '#11161a'; g.fillStyle = '#f2ead6';
    const near = this.places.map((p) => ({ ...p, d: Math.hypot(p.x - x, p.z - z) })).sort((a, b) => !!b.first - !!a.first || a.d - b.d);
    for (const p of near) {
      const u = px / 2 + (p.x - x) * k, v = px / 2 + (p.z - z) * k, w = g.measureText(p.name).width + 6 * ratio, b = { x: u - w / 2, y: v - size * 0.7, w, h: size * 1.4 };
      if (b.x < 0 || b.y < 0 || b.x + b.w > px || b.y + b.h > px || used.some((q) => b.x < q.x + q.w && q.x < b.x + b.w && b.y < q.y + q.h && q.y < b.y + b.h)) continue;
      used.push(b); g.strokeText(p.name, u, v); g.fillText(p.name, u, v);
    }
  }
}

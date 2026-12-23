import * as THREE from 'three';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const SOUND = 343; // metres a second, so thunder arrives late

/**
 * Light snow that comes and goes at random, settling and slowly thinning again, cloud
 * over the moon, and lightning. Holds state only; rendering reads from it.
 */
export class Weather {
  constructor(random = Math.random) {
    this.random = random; this.mode = 'random'; this.reducedFlashing = false;
    this.snow = 0.65; this.target = 0.65; this.lie = 0.6; this.wet = 0.4; this.cloud = 0.5; this.moon = 1; this.flash = 0; this.time = 0;
    this.nextChange = 90; this.nextStrike = 14; this.strike = null; this.onStrike = null; this.onThunder = null; this.pending = [];
    this.direction = new THREE.Vector3(1, 0.35, 0);
  }

  setMode(m) {
    this.mode = m;
    if (m === 'dry') this.target = 0; else if (m === 'snow') this.target = 0.75; else if (m === 'storm') { this.target = 1; this.nextStrike = Math.min(this.nextStrike, 2.5); } else this.nextChange = 4;
  }

  lightning(distance = 250 + this.random() * this.random() * 3200) {
    const a = this.random() * Math.PI * 2, near = 1 - Math.min(1, distance / 3600), pulses = [];
    if (this.reducedFlashing) pulses.push({ at: 0, k: 0.3, soft: true });
    else { let t = 0; const n = 1 + Math.floor(this.random() * 2.6); for (let i = 0; i < n; i++) { pulses.push({ at: t, k: i ? 0.4 + this.random() * 0.5 : 1 }); t += 0.36 + this.random() * 0.3; } } // never more than three flashes a second
    this.strike = { t: 0, pulses, power: 0.35 + 0.65 * near, distance };
    this.direction.set(Math.cos(a), 0.28 + near * 0.4, Math.sin(a)).normalize();
    this.pending.push({ in: distance / SOUND, distance });
    this.onStrike?.(this.strike, this.direction);
  }

  update(dt) {
    this.time += dt;
    if (this.mode === 'random' && (this.nextChange -= dt) <= 0) {
      const r = this.random(); this.target = this.target > 0.05 ? (r < 0.45 ? 0 : 0.35 + r * 0.6) : r < 0.75 ? 0.35 + this.random() * 0.65 : 0;
      this.nextChange = this.target ? 60 + this.random() * 90 : 25 + this.random() * 45;
    }
    this.snow += (this.target - this.snow) * (1 - Math.exp(-dt / 6)); if (this.snow < 0.004) this.snow = 0;
    this.lie = Math.min(0.85, Math.max(0.35, this.lie + (this.snow > 0.05 ? this.snow * dt / 200 : -dt / 500)));
    const drift = 0.5 + 0.32 * Math.sin(this.time * 0.043) + 0.18 * Math.sin(this.time * 0.117 + 1.3);
    this.cloud += (Math.min(1, 0.22 + drift * 0.5 + this.snow * 0.2) - this.cloud) * Math.min(1, dt * 0.3);
    this.moon = 1 - 0.68 * smooth(0.45, 0.95, this.cloud);
    if (this.mode !== 'dry') {
      const gap = this.mode === 'storm' ? 7 : 34 - this.snow * 8;
      if ((this.nextStrike -= dt) <= 0) { if (this.mode === 'storm' || this.snow > 0.25 || this.random() < 0.5) this.lightning(); this.nextStrike = gap * (0.5 + this.random() * 1.5); }
    }
    this.flash = 0;
    if (this.strike) {
      const s = this.strike; s.t += dt; let live = false;
      for (const p of s.pulses) { const x = s.t - p.at; if (x < (p.soft ? 2.4 : 0.6)) live = true; if (x < 0) continue; this.flash += p.k * s.power * (p.soft ? smooth(0, 0.5, x) * smooth(2.4, 0.7, x) : Math.exp(-x * 9.5) * Math.min(1, x / 0.012)); }
      if (!live) this.strike = null;
    }
    this.pending = this.pending.filter((p) => ((p.in -= dt) > 0 ? true : (this.onThunder?.(p.distance), false)));
  }
}

/** A forked bolt, drawn far away in the sky and shown only during a flash. */
export class Bolt {
  constructor() {
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 11, 16), side: THREE.DoubleSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.mesh.frustumCulled = false; this.mesh.visible = false;
  }

  strike(dir, eye) {
    const a = Math.atan2(dir.z, dir.x), D = 420, o = new THREE.Vector3(Math.cos(a) * D, 0, Math.sin(a) * D).add(eye), side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), pos = [];
    const seg = (p, q, w) => { const n = new THREE.Vector3(q.y - p.y, 0, 0); const s = side.clone().multiplyScalar(w), up = new THREE.Vector3(0, w * Math.sign(n.x || 1) * 0.3, 0); const A = p.clone().add(s), B = p.clone().sub(s), C = q.clone().sub(s).add(up), E = q.clone().add(s).add(up); for (const v of [A, B, C, A, C, E]) pos.push(v.x, v.y, v.z); };
    const walk = (u, y, w, drift, depth) => {
      let p = o.clone().addScaledVector(side, u).setY(y);
      while (y > (depth ? 60 : -5) && w > 0.12) {
        y -= 6 + Math.random() * 13; u += drift + (Math.random() - 0.5) * 17; const q = o.clone().addScaledVector(side, u).setY(y); seg(p, q, w); p = q;
        if (depth < 3 && Math.random() < (depth ? 0.1 : 0.22)) walk(u, y, w * 0.45, (Math.random() - 0.5) * 16, depth + 1); if (depth) w *= 0.88;
      }
    };
    walk((Math.random() - 0.5) * 60, 265, 0.95, (Math.random() - 0.5) * 5, 0);
    this.mesh.geometry.dispose(); this.mesh.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  }
}

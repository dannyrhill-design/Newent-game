const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Light snow that comes and goes at random, settling and slowly thinning again, and
 * cloud over the moon. Holds state only; rendering reads from it.
 */
export class Weather {
  /** `fine`: a summer's day that stays one, for the saved town. */
  constructor(random = Math.random, fine = false) {
    this.fine = fine;
    this.random = random; this.mode = 'random';
    this.snow = 0.65; this.target = 0.65; this.lie = 0.6; this.wet = 0.4; this.cloud = 0.5; this.moon = 1; this.time = 0;
    this.nextChange = 90; if (fine) Object.assign(this, { snow: 0, target: 0, lie: 0, wet: 0, cloud: 0.3 });
  }

  setMode(m) {
    this.mode = m;
    if (m === 'dry') this.target = 0; else if (m === 'snow') this.target = 0.75; else this.nextChange = 4;
  }

  update(dt) {
    this.time += dt; if (this.fine) return;
    if (this.mode === 'random' && (this.nextChange -= dt) <= 0) {
      const r = this.random(); this.target = this.target > 0.05 ? (r < 0.45 ? 0 : 0.35 + r * 0.6) : r < 0.75 ? 0.35 + this.random() * 0.65 : 0;
      this.nextChange = this.target ? 60 + this.random() * 90 : 25 + this.random() * 45;
    }
    this.snow += (this.target - this.snow) * (1 - Math.exp(-dt / 6)); if (this.snow < 0.004) this.snow = 0;
    this.lie = Math.min(0.85, Math.max(0.35, this.lie + (this.snow > 0.05 ? this.snow * dt / 200 : -dt / 500)));
    const drift = 0.5 + 0.32 * Math.sin(this.time * 0.043) + 0.18 * Math.sin(this.time * 0.117 + 1.3);
    this.cloud += (Math.min(1, 0.22 + drift * 0.5 + this.snow * 0.2) - this.cloud) * Math.min(1, dt * 0.3);
    this.moon = 1 - 0.68 * smooth(0.45, 0.95, this.cloud);
  }
}

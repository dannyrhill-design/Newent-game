import { W, H } from './machine.js';
/** Stands in for a game that is not ready. */
export class Waiting {
  constructor(title, colour) { Object.assign(this, { title, colour, t: 0 }); }
  update(dt) { this.t += dt; }
  demo(dt) { this.t += dt; }
  draw(g) { g.fillStyle = '#08060e'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.fillStyle = this.colour; g.font = 'bold 28px monospace'; g.fillText(this.title, W / 2, 130, W - 30); if (this.t % 1 < 0.6) { g.fillStyle = '#fff'; g.font = '12px monospace'; g.fillText('COMING SOON', W / 2, 180); } }
}

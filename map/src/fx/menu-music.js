/**
 * The front page's music (tools/make_menu_music.py): on while the menu is on the screen, before the game and whenever it is stopped.
 * A browser may refuse to play anything before the first press of a button or a key; then it begins with that, and `onSilent` is told,
 * so that the page can say so.
 */
export const MENU = /^(ready|paused)$/, LOUD = 0.75;
export class MenuMusic {
  constructor(url, { onSilent = () => {}, onPlay = () => {}, body = document.body } = {}) {
    Object.assign(this, { url, body, onSilent, onPlay, level: 0, k: 0, low: 1, on: false, silent: false });
    new MutationObserver(() => this.look()).observe(body, { attributes: true, attributeFilter: ['data-state'] });
    // after the press has done what it does: if it was Start, there is nothing to begin
    for (const e of ['click', 'keyup']) addEventListener(e, () => { if (this.silent) setTimeout(() => this.look(true)); });
    document.addEventListener('visibilitychange', () => this.look(true)); this.look();
  }
  /** `volume` and `music` as in the settings. */
  set(volume, music) { const was = this.level; this.level = Math.min(1, volume * music ** 1.2 * LOUD); this.fade(); if (!was !== !this.level) this.look(true); }
  /** Under somebody's voice, or not. */
  duck(on) { this.low = on ? 0.25 : 1; this.slide(); }
  look(again = false) {
    const on = MENU.test(this.body.dataset.state) && !document.hidden && this.level > 0; if (on === this.on && !(again && on && this.silent)) return; this.on = on;
    if (!on) { this.hush(false); this.slide(); return; }
    this.track ??= Object.assign(new Audio(this.url), { loop: true }); if (this.k === 0) this.fade();
    this.track.play().then(() => { if (!this.on) return this.slide(); this.hush(false); this.onPlay(true); this.slide(); }, (e) => { if (this.on && e?.name === 'NotAllowedError') this.hush(true); });
  }
  hush(silent) { if (silent === this.silent) return; this.silent = silent; this.onSilent(silent); }
  fade() { if (this.track) this.track.volume = Math.min(1, this.level * this.k); }
  /** In over about two seconds, out in less than one; then it stops, and the next time it goes on from there. */
  slide() {
    clearInterval(this.timer); this.timer = setInterval(() => {
      const to = this.on ? this.low : 0, d = to - this.k; this.k = Math.abs(d) < 0.05 ? to : this.k + Math.sign(d) * (d > 0 ? 0.025 : 0.07); this.fade();
      if (this.k === to) { clearInterval(this.timer); if (!to) { this.track?.pause(); this.onPlay(false); } }
    }, 50);
  }
}

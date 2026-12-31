import { PUZZLES } from './world/lobbies.js';
import { TUNING, inWords } from './tuning.js';

/**
 * The five puzzles while they are being played: going in from the lobby, the maze's clock, stopping with Q (which asks
 * first), and what comes of it. Winning takes you back to the lobby, where the flowers come to life.
 * Quitting or failing takes you out to somewhere else in town, to find your way back and try again.
 *
 * Everything it needs is handed to it: `quest`, `halls`, `view` (build/lobbies.js), `player`, `ui`, `sound`,
 *   load()        gives openPuzzle, the maker of the four puzzles at a table (src/puzzles)
 *   stage(on)     clears the screen for one of those, and gives the element to draw it in; or gives the town its screen back
 *   freeze(on)    stops the town where it stands while a question is asked
 *   away(p)       puts the player somewhere else in town, and may take its time
 *   count(id, how, seconds)  is told how each go ended (counter.js)
 *   settings()    what a puzzle at a table wants to know: { ctx, out, base, calm, quality }
 * No drawing code in here.
 */
const NUMBER = ['No', 'One', 'Two', 'Three', 'Four'];
export const time = (s) => { const t = Math.max(0, Math.ceil(s)); return `${Math.floor(t / 60)}:${`${t % 60}`.padStart(2, '0')}`; };

export const STILL = 3; // seconds of standing still at a junction of the maze before the ghostly finger comes

export class Trials {
  constructor(o) { Object.assign(this, o); this.now = null; this.asking = false; this.blooming = null; this.quest.onChange = () => this.show(); this.show(); }

  show(lit = null) { this.ui.flowers(this.quest, this.blooming, lit); }

  /** How this go ended, for whoever counts them. */
  told(how) { const n = this.now; this.count?.(n.p.id, how, (performance.now() - n.began) / 1000); }

  /** The door to the puzzle, in the lobby you are standing in. */
  enter() {
    const p = this.halls.at; if (!p || this.now || this.halls.going) return;
    if (!this.quest.open) return this.ui.note('It will not open. Find the Beast by the lake: only he can open the puzzles.');
    this.halls.go(this.player, () => (p.id === 'market' ? this.maze(p) : this.table(p)));
  }

  maze(p) { this.halls.toMaze(this.player, p); this.now = { p, began: performance.now(), left: TUNING.mazeSeconds, beat: 0, rest: { x: 0, z: 0, t: 0 } }; this.ui.clock(time(TUNING.mazeSeconds)); this.ui.note(`Find the sunflowers in the middle. You have ${inWords(TUNING.mazeSeconds)}.`); }

  async table(p) {
    const mine = (this.now = { p, began: performance.now(), game: null });
    try {
      const open = await this.load(); if (this.now !== mine) return; const host = this.stage(true); this.ui.clock('');
      const game = await open(p.id, { host, ...this.settings(), onEnd: (how) => { if (this.now === mine) this.ended(how); } }); if (this.now === mine) mine.game = game; else game?.close?.();
    } catch (e) { console.error(e); if (this.now !== mine) return; this.now = null; this.ui.clock(null); this.stage(false); this.ui.note('That door has stuck. Try it again.'); }
  }

  /** A puzzle at a table is over and has cleared itself away. */
  ended(how) { const { p } = this.now; this.told(how === 'won' ? 'won' : 'lost'); this.now = null; this.ui.clock(null); this.stage(false); how === 'won' ? this.win(p) : this.lose(p, 'failed'); }

  /** Q: are you sure? The clock stops while you think. */
  quit() {
    const n = this.now; if (!n || this.asking || this.halls.going || this.halls.busy) return; this.asking = true; n.game ? n.game.pause(true) : this.freeze(true);
    this.ui.ask('Leave the puzzle?', 'You will lose this try, and find yourself somewhere else in Newent.', 'Leave', 'Keep playing', (yes) => {
      this.asking = false; if (this.now !== n) return; if (!n.game) this.freeze(false); if (!yes) return n.game?.pause(false); this.told('quit');
      this.now = null; this.ui.clock(null); if (n.game) { n.game.close(); this.stage(false); } this.lose(n.p, 'quit');
    });
  }

  win(p) {
    this.blooming = p.id; const fresh = this.quest.solve(p.id);
    this.halls.go(this.player, () => {
      this.halls.toLobby(this.player, p, true); this.player.held = true; this.sound.bloom();
      this.view.revive(() => {
        this.player.held = false; this.blooming = null; this.show(p.id); const n = this.quest.left.length, all = `The ${p.flowers} are alive again.`;
        this.ui.note(!fresh ? all : n ? `${all} ${NUMBER[n]} ${n === 1 ? 'puzzle' : 'puzzles'} to go.` : `${all} That is all five puzzles solved. Something is stirring in the lake. Follow the gold bell on your map.`, n ? undefined : 9);
      });
    });
  }

  lose(p, why) {
    this.halls.go(this.player, async () => { this.halls.leave(); this.player.held = true; try { await this.away(p); } finally { this.player.held = false; } this.ui.note(`${{ time: 'Your time ran out.', failed: 'You did not solve it.', quit: 'You left the puzzle.' }[why]} Find your way back to ${p.place.replace(/^The /, 'the ')} to try again.`); });
  }

  /** One moment of the maze. Only while the player is free to walk. */
  update(dt) {
    const n = this.now; if (!n || !this.halls.maze || this.halls.going || this.player.held) return;
    if (this.halls.home(this.player.pos)) { this.told('won'); this.now = null; this.ui.clock(null); return this.win(n.p); }
    n.left -= dt; if (n.left <= 0) { this.told('lost'); this.now = null; this.ui.clock(null); this.sound.gong(); return this.lose(n.p, 'time'); }
    const { pos, yaw, pitch } = this.player, r = n.rest; if (Math.hypot(pos.x - r.x, pos.z - r.z) > 0.12) n.rest = { x: pos.x, z: pos.z, t: 0 }; else r.t += dt; // looking about still counts as standing still
    this.view.point(n.rest.t >= STILL ? this.halls.wayOn(pos) : null, yaw, pitch);
    this.ui.clock(time(n.left), n.left <= 30); const s = Math.ceil(n.left); if (n.left <= 10 && s !== n.beat) { n.beat = s; this.sound.heartbeat(); }
  }

  /** Drop whatever is going on. */
  reset() { const n = this.now; this.now = this.blooming = null; this.asking = false; this.ui.clock(null); this.ui.ask(null); if (n?.game) { n.game.close(); this.stage(false); } this.view.stop(); this.halls.reset(); this.show(); }
}

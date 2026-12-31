/**
 * Newent Kebab House, on Cheapside. Its shutters are down until the Beast has opened the puzzles and
 * something has been collected; then it is lit and open, for one order only. What is ordered decides the
 * rest: anything fills you up, but a chicken burger with no salad brings out a door in the wall that no
 * shop should have. No drawing code in here.
 */
export const KEBAB = { id: 'kebab', name: 'Newent Kebab House', w: 7.4, d: 8.5, h: 3, up: 800, door: { x: 1.6, w: 1.1 } };
/** Its place in the street, as the town plan has it, and where along its front the shop is. */
export const SHOPFRONT = { x: 65.9449, z: -16.5312, dx: -0.824, dz: 0.566, from: 0.3, to: 6.1, door: 1.15, proud: 0.3 };
/** Where things are in the room: x across it, z = 0 the street side, -z further in. */
export const INSIDE = { counter: { x0: -2.1, x1: 3.7, z: -4.35 }, man: { x: 0.35, z: -5.25 }, order: { x: 0.35, z: -3.5 }, taco: { z: -2.35, half: 0.92, high: 2.3 } };

/** The street door: its middle, the way out, and half its width. */
export function kebabDoor(p = SHOPFRONT) { const nx = -p.dz, nz = p.dx, u = p.door, out = p.proud + 0.2; return { x: p.x + p.dx * u + nx * out, z: p.z + p.dz * u + nz * out, nx, nz, half: 0.5 }; }

/** What such shops sell: three of these are on offer at a time, beside the chicken burger that always is. */
export const MENU = ['Lamb doner and salad', 'Chicken doner wrap', 'Chicken shish kebab', 'Lamb shish kebab', 'Lamb kofte in pitta', 'Mixed kebab', 'Newent Special Kebab', 'Nine inch Margherita', 'Hot wings and chips', 'Doner meat and chips', 'Halloumi wrap', 'Garlic bread with cheese'];
export const BURGER = { id: 'burger', asks: 'Chicken burger and chips' };

/** What he says. Each is a file of its own in public/sounds/kebab. */
export const LINES = {
  nom: 'Nom nom nom.', hello: "We're almost closing. What you would like?", good: 'Very good choice, my friend. Here you are. Enjoy.', salad: 'Salad?', yes: 'Salad, of course. Here you are. Good for the heart.', no: 'Ahhh, a contender! We have been expecting you.', bye: 'We are closed now, my friend. Good night.', go: 'Go on. They are hungry.',
};

const KEY = 'newent-kebab', kept = { read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private browsing */ } } };
/** Seconds: the flesh swells out of the wall, waits, and gives way. */
export const TACO = { grow: 3.4, wait: 1.5, open: 5.2 };

export class KebabHouse {
  /** `ready()`: may it open at all yet? `random` picks the three dishes. */
  constructor({ ready, store = kept, random = Math.random }) { this.ready = ready; this.store = store; this.random = random; this.served = store.read()?.served === true; this.t = -1; this.contender = false; this.onMoment = null; }

  /** Lights on, door unlocked. Once you have been served it shuts behind you: `within` is whether you are still inside. */
  open(within = false) { return within || (!this.served && this.ready()); }

  /** Three dishes, all different, and the burger somewhere among them. */
  menu() { const left = [...MENU], out = []; while (out.length < 3) out.push(left.splice(Math.floor(this.random() * left.length), 1)[0]); const all = out.map((asks, i) => ({ id: `dish-${i}`, asks })); all.splice(Math.floor(this.random() * 4), 0, BURGER); return all; }

  /** One order, and one only. `what`: 'fed', or 'contender' for a burger with nothing on it. */
  serve(what) { if (this.served) return false; this.served = true; this.store.write({ served: true }); if (what === 'contender') { this.contender = true; this.t = 0; } return true; }

  /** The door in the wall. `grown` and `gape` run from 0 to 1. */
  get grown() { return this.t < 0 ? 0 : Math.min(1, this.t / TACO.grow); }
  get gape() { return this.t < 0 ? 0 : Math.min(1, Math.max(0, (this.t - TACO.grow - TACO.wait) / TACO.open)); }
  update(dt) { if (this.t < 0) return; const was = this.t; this.t += dt; for (const [name, at] of [['swell', 0.01], ['shiver', TACO.grow], ['split', TACO.grow + TACO.wait], ['flood', TACO.grow + TACO.wait + TACO.open * 0.44], ['spill', TACO.grow + TACO.wait + TACO.open * 0.35], ['open', TACO.grow + TACO.wait + TACO.open]]) if (was < at && this.t >= at) this.onMoment?.(name); }

  /** Has somebody at x, z in the room walked into it? */
  entered(x, z) { return this.gape >= 1 && x < -KEBAB.w / 2 + 0.95 && Math.abs(z - INSIDE.taco.z) < INSIDE.taco.half; }

  /** Out in the street again. */
  leave() { this.t = -1; this.contender = false; }
  forget() { this.served = false; this.leave(); this.store.write({ served: false }); }
}

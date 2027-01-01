/**
 * Newent Kebab House, on Cheapside. Its shutters are down until the Beast has opened the puzzles and
 * something has been collected; then it is lit and open, for one order only. What is ordered decides the
 * rest: anything fills you up, but after a chicken burger with no salad somebody cuts a way in from the other
 * side of the wall. No drawing code in here.
 */
export const KEBAB = { id: 'kebab', name: 'Newent Kebab House', w: 7.4, d: 8.5, h: 3, up: 800, door: { x: 1.6, w: 1.1 } };
/** Its place in the street, as the town plan has it, and where along its front the shop is. */
export const SHOPFRONT = { x: 65.9449, z: -16.5312, dx: -0.824, dz: 0.566, from: 0.3, to: 6.1, door: 1.15, proud: 0.3 };
/** Where things are in the room: x across it, z = 0 the street side, -z further in. */
export const INSIDE = { counter: { x0: -2.1, x1: 3.7, z: -4.35 }, man: { x: 0.35, z: -5.25 }, order: { x: 0.35, z: -3.5 }, way: { z: -2.2, half: 0.92, high: 2.3, deep: 5 } };

/** The street door: its middle, the way out, and half its width. */
export function kebabDoor(p = SHOPFRONT) { const nx = -p.dz, nz = p.dx, u = p.door, out = p.proud + 0.2; return { x: p.x + p.dx * u + nx * out, z: p.z + p.dz * u + nz * out, nx, nz, half: 0.5 }; }

/** What such shops sell: three of these are on offer at a time, beside the chicken burger that always is. */
export const MENU = ['Lamb doner and salad', 'Chicken doner wrap', 'Chicken shish kebab', 'Lamb shish kebab', 'Lamb kofte in pitta', 'Mixed kebab', 'Newent Special Kebab', 'Nine inch Margherita', 'Hot wings and chips', 'Doner meat and chips', 'Halloumi wrap', 'Garlic bread with cheese'];
export const BURGER = { id: 'burger', asks: 'Chicken burger and chips' };

/** What he says. Each is a file of its own in public/sounds/kebab. */
export const LINES = {
  nom: 'Nom nom nom.', hello: "Ah, come in, come in. We're almost closing. So, what you would like?", good: 'Very good choice, my friend. There you go. Enjoy!', salad: 'Salad?', yes: 'Salad, of course. There you go. Is good for the heart.', no: "Ahhh, a contender! We've been expecting you.", bye: "Sorry, my friend, we're closed now. Good night, eh?", go: "Go on, go on. They're hungry.", wall: "Look to your right, my friend. No, no, the wall. It's been waiting for you.",
};

const KEY = 'newent-kebab', kept = { read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { /* private browsing */ } } };
const clamp = (v) => Math.min(1, Math.max(0, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/**
 * The way to the Food Fight, as one scene, in seconds. You are seen from behind, at the counter; he speaks and shows you the wall on
 * your right; a blade comes through it three quarters of the way up and cuts down; the wall, which is skin by now, tears open,
 * and what was behind it falls out; then you walk in, to the static at the far end, and through.
 */
export const WAY = { no: 0.5, wall: 4.75, point: 5.8, turn: 6.9, cut: 10.4, cutEnd: 15.2, breath: 15.3, open: 16.6, flood: 17.5, opened: 21.2, go: 21.6, walk: 23.3, bend: 30.8, through: 33.2 };
export const MOMENTS = ['no', 'wall', 'cut', 'breath', 'open', 'flood', 'opened', 'go', 'bend', 'through'];
/** Where you stand meanwhile, and where the blade starts: metres, in the room. */
export const STAND = { x: 0.3, z: -3.3 }, BLADE = { from: 2.25, to: 0.05 };
const EYE = 1.6, END = KEBAB.w / 2 + INSIDE.way.deep, W = INSIDE.way.z;
// where the eye is and what it looks at: [second, at, to]
const VIEWS = [[0, [1.25, 1.74, -1.2], [0.3, 1.34, -5.2]], [WAY.turn, [1.1, 1.7, -1.55], [0.4, 1.34, -5.2]], [WAY.turn + 1.9, [0.3, EYE, -2.5], [3.7, 1.95, W]], [WAY.cut + 0.6, [0.55, EYE, -2.4], [3.7, 2.05, W]], [WAY.cutEnd, [0.75, EYE, -2.3], [3.7, 1.15, W]], [WAY.open, [0.7, EYE, -2.3], [3.7, 1.25, W]], [WAY.flood + 0.9, [0.05, EYE + 0.02, -2.35], [3.7, 1.1, W]], [WAY.walk, [0, EYE, -2.3], [3.9, 1.3, W]]];
/** The picture at `t`: { at, to }, in the room. From `walk` on it is you, walking. `steps` counts your footsteps. */
export function view(t) {
  if (t >= WAY.walk) { const k = clamp((t - WAY.walk) / (WAY.through - WAY.walk)), go = k * k * 0.35 + k * 0.65, x = (END - 0.1) * go, steps = x / 0.66, mid = ease(0, 0.3, k), look = Math.sin(Math.PI * clamp((k - 0.38) / 0.5) * 3) * ease(0.38, 0.5, k) * ease(0.92, 0.8, k); return { at: [x, EYE - 0.03 * mid + 0.028 * Math.abs(Math.sin(steps * Math.PI)), -2.3 + (W + 2.3) * mid + 0.02 * Math.sin(steps * Math.PI)], to: [x + 3.4, 1.34 + 0.25 * ease(0.75, 1, k) + 0.3 * look * look, W + 1.9 * look], steps }; }
  let i = VIEWS.findIndex((v) => v[0] > t); if (i < 1) i = 1; const [a, p, q] = VIEWS[i - 1], [b, r, s] = VIEWS[i], k = ease(a, b, t), mix = (m, n) => m.map((v, j) => v + (n[j] - v) * k); return { at: mix(p, r), to: mix(q, s), steps: 0 };
}

export class KebabHouse {
  /** `ready()`: may it open at all yet? `random` picks the three dishes. */
  constructor({ ready, store = kept, random = Math.random }) { this.ready = ready; this.store = store; this.random = random; this.served = store.read()?.served === true; this.t = -1; this.contender = false; this.onMoment = null; }

  /** Lights on, door unlocked. Once you have been served it shuts behind you: `within` is whether you are still inside. */
  open(within = false) { return within || (!this.served && this.ready()); }

  /** Three dishes, all different, and the burger somewhere among them. */
  menu() { const left = [...MENU], out = []; while (out.length < 3) out.push(left.splice(Math.floor(this.random() * left.length), 1)[0]); const all = out.map((asks, i) => ({ id: `dish-${i}`, asks })); all.splice(Math.floor(this.random() * 4), 0, BURGER); return all; }

  /** One order, and one only. `what`: 'fed', or 'contender' for a burger with nothing on it. */
  serve(what) { if (this.served) return false; this.served = true; this.store.write({ served: true }); if (what === 'contender') { this.contender = true; this.t = 0; } return true; }

  /** The scene is on. Both of these run from 0 to 1: how far the blade has come, and how far the wound stands open; then how far the static gives. */
  get on() { return this.contender && this.t >= 0 && this.t < WAY.through; }
  get cut() { const k = clamp((this.t - WAY.cut) / (WAY.cutEnd - WAY.cut)); return k + 0.045 * Math.sin(k * 21) * (1 - k) * k * 4; }
  get gape() { return clamp((this.t - WAY.open) / (WAY.opened - WAY.open)); }
  get bend() { return ease(WAY.bend, WAY.through, this.t); }
  get through() { return this.contender && this.t >= WAY.through; }
  update(dt) { if (this.t < 0 || this.through) return; const was = this.t; this.t += dt; for (const name of MOMENTS) if (was < WAY[name] && this.t >= WAY[name]) this.onMoment?.(name); }
  /** Enough of it: straight to the other side. */
  skip() { if (this.on) this.t = WAY.through; }

  /** Out in the street again. */
  leave() { this.t = -1; this.contender = false; }
  forget() { this.served = false; this.leave(); this.store.write({ served: false }); }
}

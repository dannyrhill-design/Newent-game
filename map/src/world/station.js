import { LINE } from './line.js';

/**
 * Culver Street Station: what stands on its platform, in the railway's own metres (line.js). It is the only station on the line,
 * and nobody built it: it grew. Ribs and a backbone hold up its roof, and between them somebody has hung red curtains, laid a zigzag
 * floor and left the lamps on. What it looks like is in build/station.js.
 */
const { platform: p } = LINE, FRONT = p.x + p.deep / 2, BACK = p.x - p.deep / 2, N = 10;
/** Where each rib of the roof comes up. */
const RIBS = Array.from({ length: N }, (_, i) => p.z0 + 1 + ((p.z1 - p.z0 - 2) * i) / (N - 1));

export const STATION = {
  front: FRONT, back: BACK, ribs: RIBS, high: 4.1,
  chairs: [{ x: -5.75, z: 115.4, turn: 0.35 }, { x: -5.75, z: 119.4, turn: -0.35 }], lamp: { x: -6.2, z: 117.4 }, telly: { x: -6.05, z: 105.5 }, phone: { x: -6.2, z: 128.5 }, booth: { x: -5.7, z: 135.5, r: 1.05 }, clock: { z: 124 }, signs: [101, 111, 131],
  /** Lights: `up` metres over the platform. */
  lights: [{ x: -5.9, z: 117.4, up: 1.5, power: 2.6, tint: [1, 0.66, 0.34] }, { x: -5.2, z: 105.5, up: 1.2, power: 2.4, tint: [0.62, 0.8, 1] }, { x: -4.5, z: 135.5, up: 1.7, power: 3.4, tint: [1, 0.34, 0.12] }, ...[100, 110.5, 126.5, 140].map((z) => ({ x: -5.4, z, up: 2.7, power: 3, tint: [1, 0.16, 0.1] }))],
};
STATION.solids = [...STATION.chairs.map((c) => ({ ...c, long: 1, wide: 1, h: 0.95 })), { ...STATION.lamp, long: 0.36, wide: 0.36, h: 1.7 }, { ...STATION.telly, long: 0.8, wide: 0.7, h: 1.3 }, { ...STATION.phone, long: 0.5, wide: 0.5, h: 0.9 }, { ...STATION.booth, long: 1.9, wide: 1.9, h: 2.8 }];

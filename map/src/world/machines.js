/**
 * The arcade machine in each pub: x and z are the middle of its back in the room (see
 * regulars.js for how a room is measured) and `face` is the way its screen looks. `glow` is how
 * bright its lit parts are, to suit the light in the room. The
 * games themselves are in src/arcade.
 */
export const MACHINES = {
  roadhouse: { x: 12.5, z: -0.5, face: -2.356, glow: 0.8 },
  tavern: { x: -9.95, z: -0.55, face: 2.356, glow: 0.85 },
  gastro: { x: -11.95, z: -14.4, face: 0.785, glow: 0.45 },
};
/** The fruit machine beside each of them. */
export const FRUITS = {
  roadhouse: { x: 12.94, z: -2.15, face: -1.571, glow: 0.8 },
  tavern: { x: -10.44, z: -2.2, face: 1.571, glow: 0.85 },
  gastro: { x: -12.44, z: -12.85, face: 1.571, glow: 0.45 },
};
export const FRUIT_SIZE = { w: 0.7, d: 0.64, h: 1.76, screen: 1.12 };
export const SIZE = { w: 0.75, d: 0.95, h: 1.88, screen: 1.31 };

/**
 * The arcade machine in each pub: x and z are the middle of its back in the room (see
 * regulars.js for how a room is measured) and `face` is the way its screen looks. The
 * games themselves are in src/arcade.
 */
export const MACHINES = {
  roadhouse: { x: 12.5, z: -0.5, face: -2.356 },
  tavern: { x: -9.95, z: -0.55, face: 2.356 },
  gastro: { x: -11.95, z: -14.4, face: 0.785 },
};
export const SIZE = { w: 0.75, d: 0.95, h: 1.85, screen: 1.35 };

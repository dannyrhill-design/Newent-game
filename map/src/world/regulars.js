/**
 * Where people can be in each pub. x and z are metres in the room (0 is under its front
 * wall's middle, -z goes in), `y` the floor they stand on, `seat` the height of what they
 * sit on above it, `face` the way they look: 0 is towards the front wall (+z), a quarter
 * turn is +x. No drawing code in here.
 */
const L = -Math.PI / 2, R = Math.PI / 2, IN = Math.PI, OUT = 0;
export const SPOTS = {
  roadhouse: [ // stage 0.62 high; the bar's top is at 1.16, its front at x 10.6
    { id: 'singer', kind: 'stage', x: -2, z: -17.2, y: 0.62, face: OUT }, { id: 'guitar', kind: 'stage', x: -4.4, z: -17.7, y: 0.62, face: 0.15 }, { id: 'keys', kind: 'stage', x: 0.85, z: -18, y: 0.62, face: -0.3 }, { id: 'drums', kind: 'stage', x: -2, z: -19.1, y: 0.62, seat: 0.5, face: OUT },
    { id: 'booth-1', kind: 'booth', x: -12, z: -4.25, y: 0, seat: 0.5, face: IN }, { id: 'booth-2', kind: 'booth', x: -12, z: -8, y: 0, seat: 0.5, face: OUT }, { id: 'booth-3', kind: 'booth', x: -12.1, z: -6.6, y: 0, seat: 0.5, face: IN },
    { id: 'stool-1', kind: 'stool', x: 10.05, z: -6.55, y: 0, seat: 0.8, face: R }, { id: 'stool-2', kind: 'stool', x: 10.05, z: -10.35, y: 0, seat: 0.8, face: R }, { id: 'barman', kind: 'stand', x: 11.75, z: -8.4, y: 0, face: L },
    { id: 'table-1', kind: 'seat', x: -2.6, z: -7.52, y: 0, seat: 0.46, face: IN }, { id: 'table-2', kind: 'seat', x: 4.98, z: -9.3, y: 0, seat: 0.46, face: L }, { id: 'floor', kind: 'stand', x: -1.2, z: -14.6, y: 0, face: IN }, { id: 'corner', kind: 'stand', x: -2.6, z: -2.2, y: 0, face: 2.6 }, { id: 'curtain', kind: 'stand', x: 6.2, z: -16.6, y: 0, face: -0.3 },
  ],
  tavern: [ // benches 0.47 high at boards 0.75 high, 0.29 from hips to the edge; the plank bar's top is at 1.06
    { id: 'long-1', kind: 'bench', x: -6.32, z: -9, y: 0, seat: 0.47, face: R }, { id: 'long-2', kind: 'bench', x: -4.88, z: -10.3, y: 0, seat: 0.47, face: L }, { id: 'long-3', kind: 'bench', x: -4.88, z: -8.3, y: 0, seat: 0.47, face: L }, { id: 'hearth-3', kind: 'bench', x: 2.3, z: -7.48, y: 0, seat: 0.47, face: IN }, { id: 'hearth-1', kind: 'bench', x: 0.4, z: -7.48, y: 0, seat: 0.47, face: IN }, { id: 'hearth-2', kind: 'bench', x: 2, z: -8.92, y: 0, seat: 0.47, face: OUT },
    { id: 'side-1', kind: 'bench', x: 6.18, z: -9.9, y: 0, seat: 0.47, face: R }, { id: 'side-2', kind: 'bench', x: 7.62, z: -8.6, y: 0, seat: 0.47, face: L }, { id: 'front-1', kind: 'bench', x: 0.5, z: -4.72, y: 0, seat: 0.47, face: OUT }, { id: 'front-2', kind: 'bench', x: 2.7, z: -3.28, y: 0, seat: 0.47, face: IN },
    { id: 'settle', kind: 'seat', x: -1.9, z: -13.1, y: 0, seat: 0.48, face: R }, { id: 'keeper', kind: 'stand', x: 8.85, z: -3.2, y: 0, face: L }, { id: 'bar', kind: 'stand', x: 7.1, z: -4.4, y: 0, face: R }, { id: 'fireside', kind: 'stand', x: 3.1, z: -12.3, y: 0, face: -2.5 },
  ],
  gastro: [ // tables 0.75 high; the bar's top is at 1.17, its edge 0.36 from a stool's middle
    { id: 'stool-1', kind: 'stool', x: -9.05, z: -9.25, y: 0, seat: 0.8, face: L }, { id: 'stool-2', kind: 'stool', x: -9.05, z: -6.1, y: 0, seat: 0.8, face: L }, { id: 'barman', kind: 'stand', x: -11.1, z: -7.7, y: 0, face: R }, { id: 'chef', kind: 'stand', x: 3, z: -13.75, y: 0, face: OUT },
    { id: 'wall-1', kind: 'booth', x: 12.15, z: -4.65, y: 0, seat: 0.51, face: L }, { id: 'wall-2', kind: 'seat', x: 10.45, z: -4.67, y: 0, seat: 0.45, face: R }, { id: 'wall-3', kind: 'booth', x: 12.15, z: -8.55, y: 0, seat: 0.51, face: L }, { id: 'front', kind: 'booth', x: 6.4, z: -0.34, y: 0, seat: 0.51, face: IN },
    { id: 'middle-1', kind: 'seat', x: 0.84, z: -8.2, y: 0, seat: 0.45, face: OUT }, { id: 'middle-2', kind: 'seat', x: 0.84, z: -6.6, y: 0, seat: 0.45, face: IN }, { id: 'middle-3', kind: 'seat', x: 5.24, z: -7.4, y: 0, seat: 0.45, face: OUT }, { id: 'middle-4', kind: 'seat', x: 5.96, z: -5.8, y: 0, seat: 0.45, face: IN }, { id: 'burner', kind: 'seat', x: -8.5, z: -2, y: 0, seat: 0.45, face: 0.4 }, { id: 'floor', kind: 'stand', x: -2.6, z: -4.6, y: 0, face: 2.4 },
  ],
};

/** The same for the club in Chamber 22, whose crowd is drawn by build/crowd.js. The balcony is 3.6 up; bars are 1.1 high, stools 0.78. */
SPOTS.glam = [
  { id: 'bar-east', kind: 'stand', x: 13.5, z: -17.5, y: 0, face: L }, { id: 'bar-west', kind: 'stand', x: -13.5, z: -17.5, y: 0, face: R }, { id: 'bar-up', kind: 'stand', x: 7.5, z: -1.3, y: 3.6, face: IN },
  { id: 'dj', kind: 'stand', x: 11.4, z: -26.95, y: 0.5, face: OUT },
];

SPOTS.kebab = [{ id: 'attendant', kind: 'stand', x: 0.35, z: -5.2, y: 0, face: OUT }];

/** Who is in tonight: the places that have somebody in them, one model each in public/models/people. */
export const CAST = {
  roadhouse: ['singer', 'guitar', 'keys', 'drums', 'booth-1', 'booth-2', 'stool-1', 'table-1', 'floor', 'barman', 'booth-3', 'stool-2', 'table-2', 'corner', 'curtain'],
  kebab: ['attendant'],
  gastro: ['barman', 'stool-1', 'stool-2', 'wall-1', 'wall-2', 'front', 'middle-1', 'middle-2', 'floor', 'chef', 'wall-3', 'burner', 'middle-3', 'middle-4'],
  tavern: ['hearth-1', 'hearth-2', 'long-1', 'long-2', 'settle', 'keeper', 'front-1', 'side-2', 'fireside', 'side-1', 'front-2', 'bar', 'long-3', 'hearth-3'],
};

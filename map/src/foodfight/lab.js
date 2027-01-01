import * as THREE from 'three';
import { Post } from '../fx/post.js';
import { Ink } from './ink.js';
import { Room } from './room.js';
import { Figure } from './people.js';
import { Forsaken } from './forsaken.js';
import { foods } from './food.js';
import { cel } from './toon.js';

/** For looking at the drawings by themselves (food-lab.html, not part of the game): `lab.shoot(x, y, z, tx, ty, tz, club)`. */
const canvas = document.querySelector('canvas'), R = new THREE.WebGLRenderer({ canvas, antialias: false }), t0 = performance.now(); R.setSize(innerWidth, innerHeight, false); R.toneMapping = THREE.NoToneMapping; R.info.autoReset = false;
const post = new Post(R, null, { cx: 0, cz: 0, half: 1 }); post.configure({ steps: 8, samples: 4 }); post.setSize(innerWidth, innerHeight); const ink = new Ink(post), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.1, 80); scene.background = new THREE.Color('#0a0612');
const room = new Room('/'), t1 = performance.now(), cast = Object.fromEntries(['horse', 'lips', 'event', 'blob'].map((id, i) => { const f = new Figure(id); scene.add(f.root); return [id, { fig: f, f: { x: -3 + i * 2, z: 2.5, yaw: Math.PI, went: 0, speed: 5, hands: [], down: 0, safe: 0 } }]; })); scene.add(room.group); const him = new Forsaken(); scene.add(him.group); const t2 = performance.now();
Object.entries(foods()).forEach(([k, g], i) => { const m = new THREE.Mesh(g, cel({ shine: 0.7, side: THREE.DoubleSide })); m.position.set(-1.4 + i * 0.4, 1.2, 4.4); m.rotation.y = 0.5; scene.add(m); });
window.lab = { ink, R, him, cast, room, scene, camera, shoot(x, y, z, a, b, c, club = 0, T = 3.3, mood = '', beat = 0.6, cheer = 0.3) { for (const { fig, f } of Object.values(cast)) for (let i = 0; i < 12; i++) fig.update(0.05, T + i * 0.05, f, beat, mood); for (let i = 0; i < 30; i++) him.update(0.03, T + i * 0.03, lab.b ?? 0, cheer); room.update(1, T, club, beat, cheer); room.uCheer.value = cheer; camera.position.set(x, y, z); camera.lookAt(a, b, c); R.info.reset(); ink.render(scene, camera, T, club); return `${R.info.render.triangles} triangles, ${R.info.render.calls} calls; room ${Math.round(t1 - t0)} ms, people ${Math.round(t2 - t1)} ms`; } }; lab.heavy = () => { const l = []; scene.traverse((o) => { if (o.geometry) l.push([Math.round(((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3) * (o.count || 1)), o.parent.type, o.count || 1, o.position.x.toFixed(1)].join(' ')); }); const s = {}; for (const [k, { fig }] of Object.entries(cast)) { let n = 0; fig.root.traverse((o) => { if (o.geometry) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); s[k] = Math.round(n); } return JSON.stringify(s) + l.sort((a, b) => parseInt(b) - parseInt(a)).slice(0, 22).join('\n'); }; document.body.dataset.state = 'ready';

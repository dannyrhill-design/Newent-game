import * as THREE from 'three';
import { Crowd } from './crowd.js';
import { litToo, ROOM_LAYER } from '../fx/pub.js';
import { CLUBBERS, danceAt } from '../world/clubbers.js';

/** The people in the club, in Chamber 22: fetched when you come near its door, and dancing to its beat. */
export class Clubbers {
  /** `at`: where the room's own zero is in the town. `few`: fewer on the floor, and the light copies sooner. */
  constructor(room, at, base, { renderer, scene, camera, physics, few = false }) { Object.assign(this, { room, at, base, renderer, scene, camera, physics, few, crowd: null, asked: null }); }

  load() { return (this.asked ??= this.fetch().catch((e) => { console.warn('Nobody in the club:', e); })); }

  async fetch() {
    const { at, few } = this, crowd = await Crowd.load(this.base, { file: 'club', max: CLUBBERS.length, near: few ? 4.5 : 8, shadows: false }); crowd.materials.forEach(litToo); crowd.group.position.set(at.x, at.y, at.z);
    let floor = 0; this.list = CLUBBERS.filter((o) => !few || !o.dances || floor++ < 14).map((o, i) => ({ o, i, p: crowd.add({ seed: 100 + i, ...o }) }));
    const spot = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vUv; void main(){ float d = length(vUv - .5) * 2.; gl_FragColor = vec4(0., 0., 0., .62 * smoothstep(1., .1, d)); }' }), this.list.length); // the dark under their feet
    this.list.forEach(({ o }, i) => spot.setMatrixAt(i, new THREE.Matrix4().makeScale(0.95, 1, 0.95).setPosition(o.x, o.y + 0.014, o.z))); spot.renderOrder = 1; spot.frustumCulled = false; crowd.group.add(spot);
    crowd.group.traverse((o) => o.layers.set(ROOM_LAYER)); const eye = this.camera.clone(); eye.layers.set(ROOM_LAYER); await this.renderer.compileAsync(crowd.group, eye, this.scene); this.room.group.add(crowd.group);
    for (const { o } of this.list) if (o.move !== 'sit' && o.move !== 'perch' && o.y !== 0.9) this.physics.addBox({ x: at.x + o.x, z: at.z + o.z, hx: 0.2, hz: 0.2, y0: at.y + o.y, y1: at.y + o.y + 1.7, pocket: true, seeThrough: true });
    this.crowd = crowd;
  }

  /** `d`: metres from the club's street door. */
  near(d) { if (d < 30) this.load(); }

  /** Where somebody's head is, by their number in CLUBBERS, or null while they are not here. */
  head(n) { const e = this.crowd && this.list.find((l) => l.o === CLUBBERS[n]); if (!e) return null; const p = new THREE.Vector3().setFromMatrixPosition(this.crowd.head(e.p, new THREE.Matrix4(), 0.1)); return { x: this.at.x + p.x, y: this.at.y + p.y, z: this.at.z + p.z }; }

  update(dt, beat) {
    this.load(); const { crowd } = this; if (!crowd) return; crowd.beat = beat;
    for (const { o, i, p } of this.list) if (o.dances) p.set({ move: danceAt(i, beat) }); else if (o.solos) p.set({ move: Math.floor(beat / 32 + i * 0.37) % 3 === 2 ? o.solos : o.move });
    crowd.update(dt, this.camera);
  }
}

import * as THREE from 'three';
import { octopus, EYES, LAIR } from '../build/octopus.js';
import { BREATHE, dream } from './chapel.js';

/**
 * The octopus at the end of St Mary's: skin like a real one's, spots that open and close and colours that run over it in
 * waves, on something that is plainly full of air: shiny, seamed, creaking in and out. Its eyes follow you.
 */
const MOVE = /* glsl */`
uniform float uDream, uFloor; attribute vec3 aSway; attribute vec4 aBody; varying vec4 vBody; varying vec3 vSkin; ${BREATHE}
vec3 swell(vec3 p, vec3 n){
  float t = uDream, along = aBody.x, id = aBody.y, breath = sin(t * .8) * .5 + .5;
  p += n * ((along < .002 ? .075 : .03 * (1. - along)) * breath + .010 * sin(t * 1.7 + along * 26. + id * 2.)) * step(aBody.w, 1.5);
  float a = t * (.42 + .05 * id) + id * 1.9 - along * 3.2; p += aSway * vec3(sin(a), sin(a * 1.13 + 1.), cos(a * .9)); return p; }`;

function skin(level) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.34, clearcoat: level === 'low' ? 0 : 1, clearcoatRoughness: 0.09, envMapIntensity: 1.4 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, dream);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${MOVE}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvBody = aBody; vSkin = position; transformed = swell(position, normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', /* glsl */`#include <common>
      uniform float uDream, uGlow, uShade; varying vec4 vBody; varying vec3 vSkin; float high_;
      vec3 h33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
      // spots: how far from the middle of the nearest one, how far from its edge, and which one it is
      vec3 cells(vec3 p){ vec3 i = floor(p), f = fract(p); float a = 9., b = 9., w = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++){ vec3 o = vec3(x, y, z), h = h33(i + o), d = o + h - f; float q = dot(d, d); if (q < a){ b = a; a = q; w = h.x; } else if (q < b) b = q; } return vec3(sqrt(a), sqrt(b) - sqrt(a), w); }
      vec3 dye(float t){ return .5 + .5 * cos(6.2832 * (t + vec3(0., .33, .67))); }`)
      .replace('#include <map_fragment>', /* glsl */`
        { float t = uDream, along = vBody.x, id = vBody.y, under = smoothstep(.55, .95, cos(vBody.z * 6.2832)) * step(.002, along);
          vec3 q = vSkin + .25 * sin(vSkin.yzx * 2.1 + t * .12) + .05 * sin(vSkin.zxy * 13.) + .025 * sin(vSkin.yzx * 31.); vec3 big = cells(q * 3.1), small = ${level === 'low' ? 'vec3(.5, .5, 0.)' : 'cells(q * 11.)'};
          float wave = sin(dot(vSkin, vec3(1.1, 1.7, .8)) * 1.5 - t * .9 + big.z * 2.) * .5 + .5; // the flush that runs over it
          float hue = .55 + .30 * wave + .22 * sin(vSkin.y * .7 + t * .17) + .10 * big.z + id * .02;
          vec3 base = mix(vec3(.30, .035, .06), dye(hue) * vec3(.95, .55, .9), .72), spot = dye(hue + .42) * vec3(1., .8, .5) + .05;
          float open = mix(.18, .52, wave) + .06 * sin(t * .7 + big.z * 40.), blot = smoothstep(open, open - .20, big.x), ring = smoothstep(.10, .0, abs(big.x - open - .05)), fine = smoothstep(.34, .16, small.x) * (.35 + .65 * step(.45, small.z));
          vec3 c = mix(base, spot, blot * .85); c = mix(c, vec3(.05, .01, .12), ring * .8); c = mix(c, c * .35 + dye(hue + .2) * .12, fine * .55); c *= mix(.82, 1.06, smoothstep(0., .22, big.y));
          c = mix(c, vec3(.96, .70, .62) * mix(vec3(1.), dye(hue + .1) + .4, .35), under * .85);
          high_ = small.x * -.010 * (1. - under) + smoothstep(.0, .3, big.y) * .010;
          if (vBody.w > .5 && vBody.w < 1.5){ float r = vBody.z; c = mix(vec3(1., .80, .70), dye(along * 2.4 - t * .22 + id * .13), smoothstep(.35, .62, r) * .85); c *= mix(1., .16, smoothstep(.62, 1., r)); high_ = 0.; }
          if (vBody.w > 1.5){ c = vec3(.93, .92, .86); high_ = 0.; }
          else if (vBody.w < .5){ // welded seams, puckered on both sides, as on anything blown up
            float n = along < .002 ? 8. : 4., pole = along < .002 ? smoothstep(.0002, .0005, along) * smoothstep(.0018, .00145, along) : 1., u = abs(fract(vBody.z * n + (along < .002 ? 0. : .5)) - .5) / n * (along < .002 ? 7. : 1.6), run = along < .002 ? vSkin.y * 1. : along * 7.; float seam = smoothstep(.030, .012, u), pull = smoothstep(.22, .02, u) * (1. - seam);
            if (id > 8.5){ seam = 0.; pull = 0.; float w = fract(dot(vSkin, vec3(.6, 1., .8)) * 1.6); seam = smoothstep(.05, .02, abs(w - .5)); pull = 0.; }
            c = mix(c, c * .45 + vec3(.10, .02, .08), seam * pole); seam *= pole; pull *= pole; high_ += seam * .012 - pull * .016 * (.5 + .5 * sin(run * 62.)); }
          diffuseColor.rgb = clamp(c, 0., 1.4) * uShade; }`)
      .replace('#include <normal_fragment_maps>', /* glsl */`
        { vec3 sx_ = dFdx(vViewPosition), sy_ = dFdy(vViewPosition), r1_ = cross(sy_, normal), r2_ = cross(normal, sx_); float d_ = dot(sx_, r1_); vec2 h_ = vec2(dFdx(high_), dFdy(high_)) * (1. - smoothstep(7., 18., length(vViewPosition))); normal = normalize(abs(d_) * normal + sign(d_) * (h_.x * r1_ + h_.y * r2_)); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * diffuseColor.rgb * .16 * uGlow;');
  };
  return m;
}

/** An octopus's eye: gold flecks, and a pupil that is a level bar. The ball turns; the lid slides over it. */
function eye() {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2 });
  m.userData.u = { uLid: { value: 0 }, uWide: { value: 0.5 } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, dream, m.userData.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = normalize(position);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float uDream, uGlow, uShade, uWide; float gleam_;').replace('#include <map_fragment>', /* glsl */`
      { vec2 p = vAt.xy; float r = length(p), a = atan(p.y, p.x); float fibre = .5 + .5 * sin(a * 38. + 5. * sin(a * 7.) + r * 9.);
        vec3 iris = mix(vec3(1., .46, .015), vec3(.55, .02, .10), smoothstep(.25, .66, r + .08 * sin(uDream * .5))) * (.35 + .65 * fibre); iris = mix(iris, vec3(.10, 1., .75) * .8, .5 * smoothstep(.06, .0, abs(r - .40 - .05 * sin(uDream * .8))));
        vec3 c = mix(iris, vec3(.46, .36, .22), smoothstep(.70, .76, r)); c *= mix(1., .12, smoothstep(.06, .0, abs(r - .72)));
        float bar = max(abs(p.x) - .52, abs(p.y + .06 * cos(p.x * 5.)) - mix(.09, .20, uWide)); c = mix(c, vec3(.004), smoothstep(.02, -.01, bar)); if (vAt.z < 0.) c = vec3(.5, .2, .3); gleam_ = smoothstep(-.01, .03, bar) * step(r, .72); diffuseColor.rgb = c * uShade; }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * gleam_ * .45 * uGlow;');
  }; return m;
}

export class Octopus {
  /** `frame`: the church's own axes in the town (church.js). */
  constructor(frame, level) {
    this.group = new THREE.Group(); this.group.matrixAutoUpdate = false; this.level = level; this.frame = frame; this.back = frame.clone().invert(); this.eyes = []; this.t = 0; this.blink = 4; this.look = new THREE.Vector3(26, 2.3, LAIR.z); this.seen = new THREE.Vector3();
  }

  /** Made when you first come near, as it is a lot of points. */
  make() {
    if (this.made) return; this.made = true; const lift = this.frame, body = new THREE.Mesh(octopus({ rough: this.level === 'low' }).applyMatrix4(lift), skin(this.level)); body.geometry.attributes.aSway.applyMatrix4(new THREE.Matrix4().extractRotation(lift)); body.receiveShadow = true; body.frustumCulled = true; body.geometry.computeBoundingSphere(); body.geometry.boundingSphere.radius += 0.6; this.group.add(body); this.body = body;
    const ball = new THREE.SphereGeometry(1, 40, 28), m = eye(), lid = new THREE.SphereGeometry(1.09, 32, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), hide = new THREE.MeshPhysicalMaterial({ color: 0x6a1238, roughness: 0.35, clearcoat: this.level === 'low' ? 0 : 1, clearcoatRoughness: 0.1, side: THREE.DoubleSide }); this.pupil = m.userData.u;
    for (const e of EYES) {
      const socket = new THREE.Group(), out = new THREE.Vector3(...e.out).normalize(); socket.position.set(...e.at).applyMatrix4(lift); const o = new THREE.Mesh(ball, m); o.scale.setScalar(e.r);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(e.r * 1.02, e.r * 0.24, 14, 40), hide), lids = [1, -1].map((s) => { const q = new THREE.Mesh(lid, hide); q.scale.setScalar(e.r); socket.add(q); q.userData.s = s; return q; });
      const aim = out.clone().transformDirection(lift); socket.lookAt(socket.position.clone().add(aim)); rim.position.z = e.r * 0.22; socket.add(rim, o); socket.updateMatrix(); this.group.add(socket); this.eyes.push({ socket, ball: o, lids, rest: aim, turn: new THREE.Quaternion() });
    }
  }

  /** `at`: your eyes, in the town. */
  update(dt, near, at, calm) {
    this.group.visible = near < 60; if (near > 45 || !this.group.visible) return; this.make(); this.t += dt;
    if ((this.blink -= dt) < -0.32) this.blink = 3 + Math.random() * 6; const shut = this.blink < 0 && !calm ? Math.sin(Math.min(1, -this.blink / 0.32) * Math.PI) : 0;
    this.seen.lerp(at, Math.min(1, dt * 1.8)); if (this.seen.distanceTo(at) > 30) this.seen.copy(at);
    const close = Math.max(0, 1 - near / 14); this.pupil.uWide.value += ((0.15 + 0.85 * close) - this.pupil.uWide.value) * Math.min(1, dt * 1.5);
    for (const { socket, ball, lids } of this.eyes) {
      const p = socket.worldToLocal(this.seen.clone()).normalize(); if (p.z < 0.5) { const k = Math.hypot(p.x, p.y) || 1, w = Math.sqrt(0.75); p.set((p.x / k) * w, (p.y / k) * w, 0.5); } ball.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), p);
      const follow = Math.asin(Math.max(-1, Math.min(1, p.y))) * 0.75; for (const q of lids) q.rotation.x = (q.userData.s > 0 ? -0.5 + shut * 0.62 : Math.PI + 0.78 - shut * 0.74) - follow; // the upper lid hangs a little, even wide awake
    }
  }
}

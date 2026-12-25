import * as THREE from 'three';
import { weatherise } from './materials.js';
import { SAVED, either } from '../world/saved.js';

const RINGS = 8, PAD = 8, STEP = 0.5;
const SEEN = new THREE.Frustum(), M = new THREE.Matrix4(), BOX = new THREE.Box3(), LOW = new THREE.Vector3(), HIGH = new THREE.Vector3();
export const MIRROR = 1; // the layer that shows in the lake's reflection

/** A chart of the lake: red is metres to the water's edge (-8 to 8), green the depth of the water (0 to 2.5). Shared by the water and the mud round it. */
export function lakeChart(terrain) {
  const l = terrain.lake, w = Math.ceil((l.x1 - l.x0 + PAD * 2) / STEP), h = Math.ceil((l.z1 - l.z0 + PAD * 2) / STEP), d = new Uint8Array(w * h * 4), byte = (v) => Math.round(255 * Math.min(1, Math.max(0, v)));
  for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 4) { const x = l.x0 - PAD + (i + 0.5) * STEP, z = l.z0 - PAD + (j + 0.5) * STEP, e = l.edge(x, z); d[o] = byte(e / 16 + 0.5); d[o + 1] = byte((e > 2 ? 0 : e < -9.5 ? 2 : l.y - terrain.height(x, z)) / 2.5); d[o + 3] = 255; }
  const map = new THREE.DataTexture(d, w, h); map.minFilter = map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  return { gLake: { value: map }, gLakeAt: { value: new THREE.Vector4(l.x0 - PAD, l.z0 - PAD, 1 / (w * STEP), 1 / (h * STEP)) }, gLakeY: { value: l.y } };
}

/** The lake's surface: brown shallows that clear at the edge, scum and floating leaves, wind on open water, rings where something stirs, and the far bank mirrored. */
export class LakeWater {
  constructor(terrain, chart, size) {
    const l = terrain.lake; this.lake = l; this.rings = Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, 99, 0)); this.next = 0; this.size = size; this.turn = 0;
    this.u = { ...chart, tMirror: { value: null }, uMirrorVP: { value: new THREE.Matrix4() }, uMirror: { value: 0 }, uRing: { value: this.rings } };
    this.material = weatherise(new THREE.MeshStandardMaterial({ color: 0x0a0c08, roughness: 0.07, metalness: 0, transparent: true, envMapIntensity: 1.5 }), { porous: 0, snow: 0, key: 'lake' }, (s) => {
      Object.assign(s.uniforms, this.u);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D gLake, tMirror; uniform vec4 gLakeAt, uRing[${RINGS}]; uniform mat4 uMirrorVP; uniform float uMirror;`)
        .replace('#include <normal_fragment_maps>', /* glsl */`
        vec2 q_ = vWPos.xz; vec2 ch_ = texture2D(gLake, (q_ - gLakeAt.xy) * gLakeAt.zw).rg; float edge_ = ch_.r * 16. - 8., deep_ = ch_.g * 2.5;
        float breeze_ = smoothstep(.42, .75, vnoise(q_ * .045 + uTime * .02) * .7 + vnoise(q_ * .16 - uTime * .035) * .3) * smoothstep(.5, 5., -edge_);
        vec2 slope_ = vec2(0.);
        { vec2 a = q_ * 2.3 + vec2(uTime * .34, uTime * .21), b = q_ * 5.1 - vec2(uTime * .5, -uTime * .36); float e = .06;
          float h0 = vnoise(a) + .45 * vnoise(b), hx = vnoise(a + vec2(e * 2.3, 0.)) + .45 * vnoise(b + vec2(e * 5.1, 0.)), hz = vnoise(a + vec2(0., e * 2.3)) + .45 * vnoise(b + vec2(0., e * 5.1));
          slope_ += vec2(hx - h0, hz - h0) / e * (.0035 + .022 * breeze_); }
        for (int i = 0; i < ${RINGS}; i++) { vec4 g = uRing[i]; if (g.w <= 0.) continue; vec2 d = q_ - g.xy; float r = length(d) + .001, f = g.z * 1.25, w = r - f, amp = g.w * exp(-w * w * (1.6 / (1. + g.w * 4.))) * exp(-g.z * .32) * smoothstep(0., .4, g.z) / (1. + r * .12); slope_ += d / r * amp * cos(w * (9. - 5. * clamp(g.w, 0., 1.))) * .55; }
        normal = normalize((viewMatrix * vec4(-slope_.x, 1., -slope_.y, 0.)).xyz);`)
        .replace('#include <opaque_fragment>', /* glsl */`
        if (deep_ < .004) discard;
        float cosv_ = clamp(dot(normal, normalize(vViewPosition)), 0., 1.), fres_ = .022 + .978 * pow(1. - cosv_, 5.);
        float murk_ = 1. - exp(-deep_ * ${either('2.6', '1.5')});
        // scum and last autumn's leaves gather by the banks and in the lee
        float scum_ = ${SAVED ? '0. * ' : ''}smoothstep(.56, .8, vnoise(q_ * .5 + 4.) * .55 + vnoise(q_ * 2.6) * .3 + .32 * smoothstep(-4.5, -.2, edge_)) * smoothstep(0., .5, -edge_);
        vec2 cell_ = floor(q_ * 5.), in_ = fract(q_ * 5.) - .5; float pick_ = h21(cell_ + 3.); in_ -= (vec2(h21(cell_ + 7.), h21(cell_ + 13.)) - .5) * .5;
        float leaf_ = ${SAVED ? '0. * ' : ''}step(pick_, .02 + .30 * smoothstep(.52, .75, vnoise(q_ * .35 + 20.)) * smoothstep(-9., -.4, edge_)) * (1. - smoothstep(.20, .25, length(in_ * vec2(1., 1.6 + pick_)) + .05 * vnoise(q_ * 60.)));
        vec3 body_ = mix(${either('vec3(.030, .026, .013), vec3(.0065, .0085, .006)', 'vec3(.085, .150, .110), vec3(.018, .085, .105)')}, smoothstep(.15, 1.4, deep_)), lit_ = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, unit_ = lit_ / max(diffuseColor.rgb, vec3(1e-3));
        vec3 mirror_ = reflectedLight.indirectSpecular;
        if (uMirror > 0.) { vec4 m = uMirrorVP * vec4(vWPos, 1.); vec2 uv = m.xy / m.w * .5 + .5 + vec2(slope_.x, slope_.y) * vec2(.55, .9); uv = clamp(uv, .002, .998); vec3 c = texture2D(tMirror, uv).rgb * .5 + (texture2D(tMirror, uv + vec2(.0016, .003)).rgb + texture2D(tMirror, uv - vec2(.0016, .003)).rgb) * .25; mirror_ = mix(mirror_, min(c, vec3(8.)) * fres_, uMirror); }
        vec3 top_ = mix(vec3(.050, .060, .022), vec3(.10, .062, .028) * (.6 + .8 * pick_), leaf_);
        float cover_ = max(scum_ * .5, leaf_);
        outgoingLight = mix(body_ * unit_ * murk_ + mirror_ + reflectedLight.directSpecular, top_ * unit_, cover_);
        diffuseColor.a = max(cover_, 1. - (1. - murk_) * (1. - fres_)) * smoothstep(.004, .05, deep_);
        #include <opaque_fragment>`);
    });
    const pts = l.pts.map(([x, z], i) => { const [ax, az] = l.pts[(i + l.pts.length - 1) % l.pts.length], [bx, bz] = l.pts[(i + 1) % l.pts.length], q = Math.hypot(bx - ax, bz - az), n = [(bz - az) / q, -(bx - ax) / q], s = l.signed(x + n[0] * 0.5, z + n[1] * 0.5) > 0 ? 1 : -1; return new THREE.Vector2(x + n[0] * 1.9 * s, z + n[1] * 1.9 * s); });
    const pos = pts.flatMap((p) => [p.x, l.y, p.y]), idx = THREE.ShapeUtils.triangulateShape(pts, []).flatMap(([a, b, d]) => { const s = (pts[b].x - pts[a].x) * (pts[d].y - pts[a].y) - (pts[b].y - pts[a].y) * (pts[d].x - pts[a].x); return s < 0 ? [a, b, d] : [a, d, b]; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, this.material); this.mesh.name = 'lake'; this.mesh.receiveShadow = true; this.mesh.renderOrder = -1;
    this.eye = new THREE.PerspectiveCamera(); this.eye.layers.set(MIRROR); this.target = size ? new THREE.WebGLRenderTarget(size, size >> 1, { type: THREE.HalfFloatType }) : null; this.u.tMirror.value = this.target?.texture || null;
  }

  /** Something stirs the water here: `strength` about 0.1 for a drip, 1 for something huge. */
  ring(x, z, strength = 0.3) { this.rings[this.next].set(x, z, 0, strength); this.next = (this.next + 1) % RINGS; }

  /** How far the camera is from the water, in metres. */
  away(p) { const l = this.lake, dx = Math.max(l.x0 - p.x, 0, p.x - l.x1), dz = Math.max(l.z0 - p.z, 0, p.z - l.z1); return Math.hypot(dx, dz); }

  update(dt, eye) {
    for (const g of this.rings) if (g.w > 0 && (g.z += dt) > 14) g.w = 0;
    if ((this.turn -= dt) < 0) { this.turn = 0.7 + Math.random() * 2.6; const a = Math.random() * 6.283, d = 4 + Math.random() * 26, x = eye.x + Math.cos(a) * d, z = eye.z + Math.sin(a) * d; if (this.lake.edge(x, z) < -0.8) this.ring(x, z, 0.05 + Math.random() * 0.12); } // fish, drips from the branches
  }

  /** Draw the far bank and sky upside down for the reflection. Every other frame is enough. */
  reflect(renderer, scene, camera) {
    const l = this.lake, near = this.target && this.away(camera.position) < 45 && camera.position.y > l.y + 0.2; this.u.uMirror.value += ((near ? 1 : 0) - this.u.uMirror.value) * 0.2; if (!near) { if (this.u.uMirror.value < 0.02) this.u.uMirror.value = 0; return; }
    // no need of it with your back to the water; it is drawn afresh the moment you turn round
    if (!SEEN.setFromProjectionMatrix(M.multiplyMatrices(camera.projectionMatrix, M.copy(camera.matrixWorld).invert())).intersectsBox(BOX.set(LOW.set(l.x0, l.y - 0.2, l.z0), HIGH.set(l.x1, l.y + 0.2, l.z1)))) { this.stale = true; return; }
    if ((this.odd = !this.odd) && this.u.uMirror.value > 0.9 && !this.stale) return; this.stale = false;
    const e = this.eye, dir = camera.getWorldDirection(new THREE.Vector3()), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion); e.position.copy(camera.position); e.position.y = 2 * l.y - camera.position.y; dir.y *= -1; up.y *= -1;
    e.up.copy(up); e.lookAt(e.position.clone().add(dir)); e.projectionMatrix.copy(camera.projectionMatrix); e.updateMatrixWorld(true);
    // cut off everything below the water, so the bank is not seen from inside
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(l.y - 0.03)).applyMatrix4(e.matrixWorldInverse), c = new THREE.Vector4(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant), P = e.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(c.x) + P[8]) / P[0], (Math.sign(c.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    this.u.uMirrorVP.value.multiplyMatrices(e.projectionMatrix, e.matrixWorldInverse); c.multiplyScalar(2 / c.dot(q)); P[2] = c.x; P[6] = c.y; P[10] = c.z + 1; P[14] = c.w; e.projectionMatrixInverse.copy(e.projectionMatrix).invert();
    const shadows = renderer.shadowMap.autoUpdate, was = renderer.getRenderTarget(); renderer.shadowMap.autoUpdate = false; this.mesh.visible = false; renderer.setRenderTarget(this.target); renderer.clear(); renderer.render(scene, e); renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = shadows; this.mesh.visible = true;
  }
}
/** Have an object, and all that is in it, show in the lake. */
export const mirrored = (o) => { o.traverse((q) => q.layers.enable(MIRROR)); return o; };

import * as THREE from 'three';
import { AREA, MIDDLE, OUTLINE, past, inward } from '../world/area.js';
import { MOON_DIR } from './sky.js';
import { Figure, GLASS } from './figure.js';
import { SAVED, either } from '../world/saved.js';

const TOP = 250, NEAR = 26, ROWS = [-3, 0, 0.6, 1.3, 2.2, 3.5, 5, 8, 12, 18, 26, 38, 54, 74, 98, 124, 150, 175, 198, 218, 234, 245, 249.5, 250];

/** The outline of the area, about every `step` metres. */
function rim(step) { return OUTLINE.flatMap(([ax, az], i) => { const [bx, bz] = OUTLINE[(i + 1) % OUTLINE.length], n = Math.ceil(Math.hypot(bx - ax, bz - az) / step); return Array.from({ length: n }, (_, k) => [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]); }); }

/**
 * The town stands inside a snow globe. This is the glass: a wall you can walk up to,
 * curving over to a dome, with your own reflection in it (see figure.js).
 */
export class Globe {
  /** `size`: pixels across the reflection; 0 shows only the figure, small. */
  constructor(terrain, size) {
    const pts = rim(3), n = pts.length, pos = [], normal = [], tall = [], index = [], [cx, cz] = MIDDLE, hx = (AREA.x1 - AREA.x0) / 2, hz = (AREA.z1 - AREA.z0) / 2;
    const at = ([x, z], g, h) => { const s = Math.min(1, Math.max(0, h / TOP)), k = Math.sqrt(1 - s * s), a = Math.atan2((z - cz) / hz, (x - cx) / hx), ox = Math.cos(a) * hx, oz = Math.sin(a) * hz; return [cx + (x - cx + (ox - x + cx) * s) * k, g * (1 - s) + h, cz + (z - cz + (oz - z + cz) * s) * k]; };
    const ground = pts.map(([x, z]) => terrain.height(x, z)); ground.forEach((_, i) => { let s = 0; for (let k = -2; k <= 2; k++) s += ground[(i + k + n) % n]; tall[i] = s / 5; }); const base = tall.slice(); tall.length = 0;
    for (const h of ROWS) for (let i = 0; i <= n; i++) { const p = pts[i % n], g = base[i % n], v = at(p, g, h), e = at(p, g, h + 0.5), q = pts[(i + 1) % n], w = pts[(i + n - 1) % n], t = new THREE.Vector3(q[0] - w[0], 0, q[1] - w[1]), up = h > 249 ? new THREE.Vector3(cx - v[0], 0, cz - v[2]).add(new THREE.Vector3(0, 1e-4, 0)) : new THREE.Vector3(e[0] - v[0], e[1] - v[1], e[2] - v[2]); pos.push(...v); normal.push(...t.cross(up).normalize().multiplyScalar(1).toArray()); tall.push(h); }
    for (let r = 0; r + 1 < ROWS.length; r++) for (let i = 0; i < n; i++) { const a = r * (n + 1) + i, b = a + n + 1; index.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', pos, 3], ['normal', normal, 3], ['tall', tall, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); g.setIndex(index);
    this.figure = new Figure(); this.size = size || 320; this.whole = size > 0; this.near = 99; this.away = 99;
    this.u = { uTime: { value: 0 }, uMoon: { value: 1 }, uMoonDir: { value: MOON_DIR }, tSelf: { value: null }, tSelfDepth: { value: null }, uSelfVP: { value: new THREE.Matrix4() }, uSelf: { value: 0 }, uNF: { value: new THREE.Vector2(0.05, 70) }, uBreath: { value: new THREE.Vector4(0, 0, 0, 0) } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: true, side: THREE.DoubleSide, vertexShader: 'attribute float tall; varying vec3 vP, vN; varying float vH; void main(){ vP = position; vN = normal; vH = tall; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: /* glsl */`
      varying vec3 vP, vN; varying float vH; uniform float uTime, uMoon, uSelf; uniform vec3 uMoonDir; uniform vec4 uBreath; uniform vec2 uNF; uniform sampler2D tSelf, tSelfDepth; uniform mat4 uSelfVP;
      float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * n2(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
      float blob(vec3 d, vec3 c, float w){ return smoothstep(cos(w), cos(w * .72), dot(d, normalize(c))); }
      // a room, far too big and out of focus: a lit doorway, a window, a string of lights
      vec3 room(vec3 d){ vec3 c = mix(vec3(.0045, .0055, .008), vec3(.0022, .0026, .0045), smoothstep(-.1, .8, d.y));
        c += vec3(1., .5, .17) * (.030 * blob(d, vec3(-.9, .24, .32), .34) + .012 * blob(d, vec3(-.8, .3, .55), .5));
        c += vec3(.34, .5, .9) * .013 * blob(d, vec3(.75, .42, -.62), .3);
        for (int i = 0; i < 9; i++){ float f = float(i); vec3 q = vec3(sin(f * .21 - 2.6), .27 + .06 * sin(f * 1.3) + .05 * abs(f - 4.) * .3, cos(f * .21 - 2.6)); c += (.6 + .4 * sin(uTime * .5 + f * 2.)) * mix(vec3(.9, .25, .1), vec3(.9, .7, .25), fract(f * .37)) * .02 * blob(d, q, .05); } return c; }
      // or, once Newent is saved, the hills and a summer sky
      vec3 fields(vec3 d){ float a = atan(d.z, d.x), hill = .035 + .05 * n2(vec2(a * 3., 1.)) + .02 * n2(vec2(a * 11., 5.)); vec3 up = mix(vec3(.42, .60, .80), vec3(.055, .19, .53), pow(max(d.y, 0.), .5)); float c = fbm(d.xz / (max(d.y, 0.) + .16) * 1.1); up = mix(up, vec3(.92, .93, .93), smoothstep(.52, .8, c) * .75 * smoothstep(0., .12, d.y)); vec3 low = mix(mix(vec3(.10, .20, .05), vec3(.26, .30, .08), smoothstep(.45, .55, n2(vec2(a * 9., d.y * 42.)))), vec3(.30, .45, .55), .45); return mix(low, up, smoothstep(hill - .004, hill + .004, d.y)); }
      void main(){
        vec3 ray = vP - cameraPosition; float dist = length(ray); ray /= dist; vec3 N = normalize(vN); if (dot(N, ray) > 0.) N = -N;
        float along = atan(vP.z, vP.x) * 340.; vec2 g = vec2(along, vP.y);
        N = normalize(N + .02 * vec3(n2(g * .35) - .5, n2(g.yx * .3 + 7.) - .5, n2(g * .35 + 19.) - .5)); // blown glass is never quite flat
        float c = clamp(-dot(ray, N), 0., 1.), fres = .05 + .95 * pow(1. - c, 5.); vec3 r = reflect(ray, N);
        // the night inside, thrown back: snow below, dark roofs, the glow of the mist
        float roofs = .06 + .10 * n2(vec2(atan(r.z, r.x) * 9., 3.)); vec3 sky = mix(vec3(.022, .030, .046), vec3(.005, .008, .016), smoothstep(0., .7, r.y));
        vec3 back = mix(vec3(.030, .038, .055) * (.4 + .6 * uMoon), mix(vec3(.010, .013, .019), sky, smoothstep(roofs - .03, roofs + .05, r.y)), smoothstep(-.06, .02, r.y));
        back += vec3(.62, .74, 1.) * uMoon * (pow(max(dot(r, uMoonDir), 0.), 420.) * 1.6 + pow(max(dot(r, uMoonDir), 0.), 24.) * .035);
        ${SAVED ? 'back = fields(r);' : ''}
        // what is really there, when you are close enough to see it
        if (uSelf > 0.) { vec4 q = uSelfVP * vec4(vP, 1.); vec2 u = q.xy / q.w * .5 + .5;
          u += (vec2(n2(vP.xy * 1.7 + vP.z * 1.7 + uTime * .11), n2(vP.yx * 2.1 + vP.z - uTime * .09)) - .5) * .022;
          vec2 e = smoothstep(vec2(0.), vec2(.06), u) * smoothstep(vec2(0.), vec2(.06), 1. - u); vec3 s = vec3(0.); float w = 0., far = 0.;
          for (int i = 0; i < 8; i++){ float a = float(i) * 2.4, k = sqrt(float(i) / 8.); vec2 o = vec2(cos(a), sin(a) * 1.6) * k * .0045; float z = texture2D(tSelfDepth, u + o).r; z = z > .99999 ? 999. : uNF.x * uNF.y / (uNF.y - z * (uNF.y - uNF.x)); float m = exp(-max(z - dist, 0.) / 13.); s += mix(back, min(texture2D(tSelf, u + o, 1.).rgb, vec3(.6)), m); w += 1.; }
          back = mix(back, s / w * .85 + .0015, uSelf * e.x * e.y * smoothstep(${NEAR}., ${NEAR - 14}., dist)); }
        float k = clamp(${either('.42', '.10')} + fres, 0., 1.); vec3 col = mix(${either('room', 'fields')}(ray), back, k);
        // frost creeps up from the snow, with finer feathers above it; old smears catch the light
        float f1 = fbm(g * vec2(.9, .7)), f2 = fbm(g * vec2(5., 3.4) + f1 * 5.), bank = smoothstep(.16, .0, vH - .75 * f1 + .02), frost = smoothstep(2.6 * f1 + .5, .1, vH) * smoothstep(.34, .60, f2 + .28 * smoothstep(1.2, .2, vH));
        float feather = pow(1. - abs(2. * fbm(g * vec2(2.2, 1.5) + vec2(f2 * 1.5, 0.)) - 1.), 9.) * smoothstep(.45, .72, fbm(g * .23)) * smoothstep(7., 1.5, vH); vec3 cold = vec3(.46, .60, .86) * (.10 + .30 * uMoon) * .15;
        float smear = smoothstep(.52, .8, fbm(vec2(along * .5 + vP.y * .35, vP.y * .12))) * .10, breath = uBreath.w * exp(-dot(vP - uBreath.xyz, vP - uBreath.xyz) * 7.) * (.75 + .25 * f2);
        col = mix(col, cold * 1.15, clamp(frost * .62 + feather * .35 + smear + breath * .55, 0., .9) * ${either('1.', '0.')}); col = mix(col, cold * (1.5 + .5 * f2), bank * ${either('1.', '0.')});
        // the long curved highlights that tell you it is a globe
        float az = atan(vP.z - ${MIDDLE[1].toFixed(1)}, vP.x - ${MIDDLE[0].toFixed(1)}), hi = vH / ${TOP}.; float arc = smoothstep(.05, .0, abs(hi - .52 - .05 * sin(az * 2.))) * smoothstep(.62, .25, abs(az + 2.1)) + .7 * smoothstep(.018, 0., abs(hi - .66)) * smoothstep(.4, .15, abs(az + 2.2)) + .5 * smoothstep(.03, 0., abs(hi - .4)) * smoothstep(.3, .1, abs(az - .9));
        float gl = pow(max(dot(normalize(vec3(r.x, r.y * .16, r.z)), normalize(vec3(uMoonDir.x, .06, uMoonDir.z))), 0.), 900.) * smoothstep(-.02, .5, r.y); col += vec3(.62, .74, 1.) * gl * .05 * uMoon; // the moon, drawn out down the curve of the wall
        vec3 shine = vec3(.60, .74, 1.) * (arc * .020 * (.4 + .6 * uMoon) + fres * .010);
        float a = mix(1., .06 + .5 * fres, smoothstep(7., 46., vH)); a = max(a, .0); gl_FragColor = vec4(mix(col, col * .5 + shine / max(a, .06), smoothstep(7., 46., vH)), a);
      }` })); this.mesh.name = 'glass'; this.mesh.frustumCulled = false; this.mesh.renderOrder = -5; // before the lake and the lights, so they are drawn in front of it
    this.eye = new THREE.PerspectiveCamera(); this.whole ? this.eye.layers.enable(GLASS) : this.eye.layers.set(GLASS);
    this.target = new THREE.WebGLRenderTarget(this.size, Math.round(this.size * 0.75), { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthTexture: new THREE.DepthTexture(this.size, Math.round(this.size * 0.75), THREE.UnsignedIntType) }); this.u.tSelf.value = this.target.texture; this.u.tSelfDepth.value = this.target.depthTexture;
  }

  /** Are you facing it? */
  faced(player) { const [nx, nz] = inward(player.pos.x, player.pos.z); return Math.sin(player.yaw) * nx + Math.cos(player.yaw) * nz > 0.72; }

  update(dt, time, player, eye, moon) {
    const d = (this.near = -past(player.pos.x, player.pos.z)), u = this.u; u.uTime.value = time; u.uMoon.value = moon; if (d > NEAR + 14) this.figure.settle();
    const show = d < NEAR ? 1 : 0; u.uSelf.value += (show - u.uSelf.value) * Math.min(1, dt * 3); if (!show && u.uSelf.value < 0.02) u.uSelf.value = 0; if (u.uSelf.value > 0) this.figure.update(dt, player);
    const n = inward(player.pos.x, player.pos.z), b = u.uBreath.value; b.w += ((d < 0.9 ? 0.55 + 0.45 * Math.sin(time * 1.5) : 0) - b.w) * Math.min(1, dt * (d < 0.9 ? 1.2 : 0.25)); if (d < 1.4) b.set(eye.x - n[0] * d, eye.y - 0.1, eye.z - n[1] * d, b.w);
  }

  /** Draw what the nearest stretch of glass throws back. Every other frame is enough. */
  reflect(renderer, scene, camera) {
    if (!this.u.uSelf.value) return; if ((this.odd = !this.odd) && this.u.uSelf.value > 0.9) return;
    const p = camera.position, d = -past(p.x, p.z), [nx, nz] = inward(p.x, p.z), N = new THREE.Vector3(nx, 0, nz), e = this.eye, dir = camera.getWorldDirection(new THREE.Vector3()); if (d < 0.02) return;
    e.position.copy(p).addScaledVector(N, -2 * d); dir.addScaledVector(N, -2 * dir.dot(N)); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion); up.addScaledVector(N, -2 * up.dot(N)); e.up.copy(up); e.lookAt(e.position.clone().add(dir));
    e.fov = camera.fov; e.aspect = camera.aspect; e.near = this.u.uNF.value.x; e.far = this.u.uNF.value.y; e.updateProjectionMatrix(); e.updateMatrixWorld(true); this.u.uSelfVP.value.multiplyMatrices(e.projectionMatrix, e.matrixWorldInverse);
    // nothing between the glass and the far side of it
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(N, p.clone().addScaledVector(N, -d + 0.03)), was = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate, clips = renderer.clippingPlanes;
    renderer.shadowMap.autoUpdate = false; renderer.clippingPlanes = [plane]; this.mesh.visible = false; scene.add(this.figure.group); this.figure.group.updateMatrixWorld(true);
    renderer.setRenderTarget(this.target); renderer.clear(); renderer.render(scene, e);
    scene.remove(this.figure.group); this.mesh.visible = true; renderer.clippingPlanes = clips; renderer.setRenderTarget(was); renderer.shadowMap.autoUpdate = shadows;
  }
}

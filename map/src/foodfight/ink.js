import * as THREE from 'three';

/** Puts the ink round everything. The depth of a flat surface changes evenly across the picture, so wherever it does not there is an edge. Then the glow, and out to the screen without the town's grain and grey. */
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
export class Ink {
  constructor(post) {
    this.post = post; const u = { tColor: { value: null }, tDepth: { value: null }, uPx: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2(0.1, 80) }, uLine: { value: new THREE.Color('#1a0d22') } };
    this.lines = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, depthTest: false, depthWrite: false, fragmentShader: /* glsl */`
      varying vec2 vUv; uniform sampler2D tColor, tDepth; uniform vec2 uPx, uNF; uniform vec3 uLine; float D(vec2 o){ return 1. - texture2D(tDepth, vUv + o * uPx).r; }
      void main(){ vec3 c = texture2D(tColor, vUv).rgb; float d = D(vec2(0.)) + 1e-7, z = uNF.x / d, e = 0.;
        float a = D(vec2(1., 0.)) + D(vec2(-1., 0.)) - 2. * d, b = D(vec2(0., 1.)) + D(vec2(0., -1.)) - 2. * d, p = D(vec2(.7, .7)) + D(vec2(-.7, -.7)) - 2. * d, q = D(vec2(.7, -.7)) + D(vec2(-.7, .7)) - 2. * d;
        float back = max(max(a, b), max(p, q)) / d, fold = -min(min(a, b), min(p, q)) / d; e = max(smoothstep(.035, .09, back), .8 * smoothstep(.03, .08, fold)); e *= mix(1., .5, smoothstep(9., 34., z)) * step(z, 70.);
        gl_FragColor = vec4(mix(c, uLine * (.25 + .4 * c), e), 1.); }` });
    this.out = new THREE.ShaderMaterial({ uniforms: { tColor: { value: null }, uFlash: { value: 0 }, uFade: { value: 0 }, uHurt: { value: 0 }, uRush: { value: 0 }, uSnow: { value: 0 }, uDim: { value: 1 }, uTime: { value: 0 }, uWide: { value: 1 } }, vertexShader: VERT, depthTest: false, depthWrite: false, fragmentShader: /* glsl */`
      varying vec2 vUv; uniform sampler2D tColor; uniform float uDim, uFlash, uFade, uHurt, uRush, uSnow, uTime, uWide; float h(float n){ return fract(sin(n) * 43758.5); }
      void main(){ vec2 p = vUv - .5; vec3 c = texture2D(tColor, vUv + p * uHurt * .06 * sin(uTime * 31.)).rgb; c = c / (1. + max(vec3(0.), c - .8) * .75); c *= 1. - dot(p, p) * .35; float l = dot(c, vec3(.3, .6, .1)); c = max(mix(vec3(l), c, 1.13), 0.);
        // hit: the lines that rush in from the edges of a comic's frame
        if (uHurt > 0.) { float a = atan(p.y, p.x * uWide) * 14., id = floor(a), r = length(p * vec2(uWide, 1.)); float s = smoothstep(.0, .1, r - mix(.95, .42, h(id + floor(uTime * 14.)) * uHurt)) * step(abs(fract(a) - .5), .42); c = mix(c, vec3(1., .96, .9), s * uHurt); }
        // thrown at you: speed lines. And what is left of the static you came in through
        if (uRush > 0.) { float a = atan(p.y, p.x * uWide) * 23., id = floor(a), r = length(p * vec2(uWide, 1.)) / max(uWide, 1.); float s = smoothstep(.0, .06, r - mix(.62, .3, h(id + floor(uTime * 12.) * 7.) * uRush)) * step(h(id * 3.1 + floor(uTime * 12.)), .55) * (1. - smoothstep(.1, .5, abs(fract(a) - .5))); c = mix(c, vec3(1., .98, 1.), s * uRush * .85); }
        if (uSnow > 0.) { vec2 g = floor(vUv * vec2(uWide, 1.) * 210.); c = mix(c, vec3(.5, .6, .74) * h(dot(g, vec2(12.9898, 78.233)) * .013 + floor(uTime * 24.) * .37), uSnow); }
        c *= uDim; c = mix(c, vec3(1.), uFlash); c *= 1. - uFade; gl_FragColor = vec4(pow(max(c, 0.), vec3(1. / 2.2)), 1.); }` });
  }
  render(scene, camera, time, club = 0) {
    const { post } = this, R = post.renderer, u = this.lines.uniforms, o = this.out.uniforms, w = post.scene.width, h = post.scene.height, k = Math.max(1, h / 900); u.uPx.value.set(k / w, k / h); u.uNF.value.set(camera.near, camera.far);
    R.setRenderTarget(post.scene); R.clear(); R.render(scene, camera); u.tColor.value = post.scene.texture; u.tDepth.value = post.scene.depthTexture; post.pass(this.lines, post.mix); const b = post.bloom, was = [b.strength, b.radius, b.threshold]; b.strength = 0.16 + 0.34 * club; b.radius = 0.6; b.threshold = 1.05; b.render(R, null, post.mix, 0, false); [b.strength, b.radius, b.threshold] = was; o.tColor.value = post.mix.texture; o.uTime.value = time; o.uWide.value = w / h; post.pass(this.out, null);
  }
  dispose() { this.lines.dispose(); this.out.dispose(); }
}

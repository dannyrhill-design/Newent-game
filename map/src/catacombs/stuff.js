import * as THREE from 'three';

/**
 * What things are made of. Each stuff is a few lines of shader that paint one tile: colour, height, roughness and metal.
 * The graphics card draws it into two pictures the first time a room needs it, so nothing is downloaded, and the pictures
 * are thrown away when no room near by uses it any more. Every stuff is drawn by the same program, so walking into a new
 * kind of room never makes the browser stop to build one.
 *
 *   size   metres across one tile          paint   GLSL: p is 0 to 1 across the tile; sets col, h (0 to 1), rough, metal, ao
 *   bump   metres from the lowest to the highest point
 * A colour of 0xFFFFFF or so is meant to be tinted by whoever uses it.
 */
const S = (size, bump, paint, more = {}) => ({ size, bump, paint, ...more });
const WOOD = 'vec2 q = vec2(p.x * 1., p.y); float w = fbm(vec2(p.x * 3. + .35 * pn(p * vec2(2., 1.), vec2(2., 1.)), p.y * 1.), vec2(3., 1.)), ring = .5 + .5 * sin(TAU * (p.x * 9. + 1.3 * pn(vec2(p.x * 3., p.y * 2.), vec2(3., 2.)))), fine = pn(vec2(p.x * 160., p.y * 5.), vec2(160., 5.)); ';
const PLANK = (n, m) => `float row = floor(p.x * ${n}.), id = hash(vec2(row, 3.)), y = p.y * ${m}. + id * 7., cell = mod(floor(y), ${m}.), k = hash(vec2(row, cell)), ex = min(fract(p.x * ${n}.), 1. - fract(p.x * ${n}.)) / ${n}., ey = min(fract(y), 1. - fract(y)) / ${m}.; float seam = smoothstep(0., .0035, ex) * smoothstep(0., .0025, ey); `;
const BLOCKS = (nx, ny, gap) => `float row = floor(p.y * ${ny}.), sh = mod(row, 2.) * .5 + .13 * hash(vec2(row, 9.)), x = p.x * ${nx}. + sh, id = hash(vec2(mod(floor(x), ${nx}.), row)); vec2 f = vec2(fract(x), fract(p.y * ${ny}.)); vec2 e = min(f, 1. - f) / vec2(${nx}., ${ny}.); float wob = .4 * ${gap} * pn(p * 24., vec2(24.)), edge = smoothstep(${gap} * .5, ${gap} * 1.9, min(e.x, e.y) + wob); `;
export const STUFF = {
  // stone
  stone: S(3, 0.022, BLOCKS(4, 6, 0.004) + 'float n = fbm(p * 8., vec2(8.)), g = pn(p * 90., vec2(90.)); h = edge * (.62 + .25 * n + .12 * g + .1 * id); col = mix(0x4a443a, mix(0x9a9080, 0xb8ab94, id) * (.62 + .55 * n), edge) * (.9 + .15 * g); rough = .9; ao = .45 + .55 * edge;'),
  rough: S(2.6, 0.07, 'vec3 v = vor(p * 7., vec2(7.)); float n = fbm(p * 6., vec2(6.)), g = fbm(p * 28., vec2(28.)); h = smoothstep(0., .35, v.y - v.x) * .5 + n * .35 + g * .15; col = mix(0x2b2823, 0x7d7466, h) * (.75 + .4 * v.z); rough = .93; ao = .35 + .65 * smoothstep(.1, .6, h);'),
  ashlar: S(3.2, 0.008, BLOCKS(3, 5, 0.002) + 'float n = fbm(p * 5., vec2(5.)), g = pn(p * 130., vec2(130.)); h = edge * (.85 + .1 * n + .05 * g); col = mix(0x8d8168, mix(0xd6cbb2, 0xe6dcc4, id) * (.82 + .25 * n), edge); rough = .78; ao = .6 + .4 * edge;'),
  flags: S(3, 0.016, BLOCKS(3, 4, 0.004) + 'float n = fbm(p * 6., vec2(6.)), g = pn(p * 80., vec2(80.)), wear = fbm(p * 3. + 7., vec2(3.)); h = edge * (.7 + .2 * n + .1 * g); col = mix(0x2a2722, mix(0x6f695e, 0x8b8272, id) * (.6 + .6 * n), edge); rough = mix(.88, .52, wear * edge); ao = .5 + .5 * edge;'),
  marble: S(3, 0.0004, 'vec2 w = vec2(fbm(p * 3., vec2(3.)), fbm(p * 3. + 5., vec2(3.))) - .5; vec2 q = p + .22 * w + .03 * (vec2(fbm(p * 16., vec2(16.)), fbm(p * 16. + 9., vec2(16.))) - .5); float a = abs(pn(q * vec2(3., 5.), vec2(3., 5.)) - .5) * 2., b = abs(pn(q * vec2(9., 14.) + 3., vec2(9., 14.)) - .5) * 2., n = fbm(p * 4., vec2(4.)), m = fbm(p * 2. + 2., vec2(2.)), v = pow(1. - a, 26.) * .55 * m * 1.6 + pow(1. - a, 5.) * .16 + pow(1. - b, 34.) * .4 * n; col = mix(vec3(.93, .92, .9) * (.84 + .18 * n), vec3(.42, .39, .37), clamp(v, 0., 1.)); h = .5; rough = .16 + .1 * n;'),
  marblefloor: S(2.4, 0.0015, 'vec2 g = p * 4., c = floor(g), f = fract(g); float k = mod(c.x + c.y, 2.), id = hash(c); vec2 e = min(f, 1. - f); float edge = smoothstep(.004, .014, min(e.x, e.y)), dia = step(.86, abs(f.x - .5) + abs(f.y - .5)); vec2 q = p + id + .1 * fbm(p * 5., vec2(5.)); float v = pow(1. - abs(pn(q * 7., vec2(7.)) * 2. - 1.), 12.); vec3 lt = mix(0xe8dfcf, 0x9d8f80, v), dk = mix(0x1b1a1e, 0x8b8a8c, v * .8), rd = mix(0x6d2a22, 0xc9a08c, v * .7); col = mix(mix(lt, dk, k), rd, dia) * mix(.45, 1., edge); h = edge; rough = mix(.7, .13, edge); '),
  inlay: S(4, 0.001, 'vec2 q = p * 2., f = abs(fract(q) - .5), c = floor(q); float k = mod(c.x + c.y, 2.), dia = f.x + f.y, ed = max(f.x, f.y), n = fbm(p * 6., vec2(6.)); vec2 w = p + .12 * vec2(fbm(p * 5., vec2(5.)), fbm(p * 5. + 4., vec2(5.))); float v = pow(1. - abs(pn(w * vec2(9., 13.), vec2(9., 13.)) - .5) * 2., 22.) * .7 + pow(1. - abs(pn(w * 5., vec2(5.)) - .5) * 2., 6.) * .2; vec3 a = mix(0xd6cbb6, 0x9b8c78, v), b = mix(0x4c1f1a, 0x9a6f60, v), d = mix(0x1d2a26, 0x6f8279, v), y = mix(0xb08d57, 0x7b5c33, v); col = a; if (dia < .46) col = k > .5 ? b : d; if (dia < .43) col = a; if (ed < .19) col = k > .5 ? d : b; if (dia < .15) col = y; if (ed > .455) col = d; if (ed > .485) col = y; float j = min(min(abs(dia - .46), abs(dia - .43)), min(abs(ed - .455), abs(ed - .485))); j = min(j, abs(ed - .19)); col *= (.82 + .24 * n) * mix(.62, 1., smoothstep(0., .004, j)); h = .5; rough = .15 + .12 * n;'),
  cobble: S(2, 0.03, 'vec3 v = vor(p * 12., vec2(12.)); float e = smoothstep(.02, .3, v.y - v.x), n = fbm(p * 12., vec2(12.)); h = e * (.8 + .2 * n); col = mix(0x24211d, mix(0x625a4f, 0x8a8071, v.z) * (.7 + .4 * n), e); rough = .85; ao = .4 + .6 * e;'),
  // walls
  plaster: S(3, 0.004, 'float n = fbm(p * 5., vec2(5.)), g = fbm(p * 40., vec2(40.)); h = .6 * n + .4 * g; col = vec3(.86) * (.82 + .22 * n) * (.95 + .08 * g); rough = .92;'),
  limewash: S(3, 0.012, 'float n = fbm(p * 4., vec2(4.)), g = fbm(p * 22., vec2(22.)), m = fbm(p * 2. + 7., vec2(2.)), cr = (1. - smoothstep(.0, .007, abs(pn(p * 5. + .5 * g, vec2(5.)) - .5))) * smoothstep(.52, .66, m), off = smoothstep(.60, .66, fbm(p * 5. + 3., vec2(5.)) * .75 + g * .25), damp = smoothstep(.45, .8, fbm(p * vec2(6., 2.) + 1., vec2(6., 2.))); h = .55 * n + .35 * g - cr * .3 - off * .35; col = mix(0xb3a994, 0xe0d8c4, n) * (.85 + .2 * g) * (1. - .45 * cr) * (1. - .28 * damp); col = mix(col, 0x8a7458 * (.8 + .4 * g), off * .75); rough = .96; ao = 1. - .4 * cr;'),
  damask: S(1.1, 0.0008, 'vec2 q = p * 2., c = floor(q), f = fract(q) - .5; f.x = abs(f.x); if (mod(c.x, 2.) > .5) f.y = f.y; float d = length(f * vec2(1., .72)), a = atan(f.y, f.x), pet = .26 + .09 * cos(a * 5.) * smoothstep(.0, .25, d), leaf = abs(f.x - .33 - .1 * sin(f.y * 6.283)) - .035 * (1. + cos(f.y * 12.566)), m = 1. - smoothstep(.0, .015, min(abs(d - pet) - .028, min(d - .1, leaf))); m = max(m, (1. - smoothstep(0., .01, abs(d - .19) - .012))); float th = .5 + .5 * sin(p.y * TAU * 300.); col = vec3(mix(.42, .9, m)) * (.94 + .06 * th); h = m; rough = mix(.75, .42, m);'),
  stripe: S(1.2, 0.0004, 'float s = p.x * 6., f = fract(s), k = step(.5, f), pin = smoothstep(.03, .0, abs(f - .06)) + smoothstep(.03, .0, abs(f - .44)); float n = pn(p * 200., vec2(200.)); col = vec3(mix(.92, .55, k)) * (1. - .35 * pin) * (.95 + .05 * n); h = .5; rough = .7;'),
  brick: S(1.8, 0.012, BLOCKS(8, 24, 0.0035) + 'float n = fbm(p * 12., vec2(12.)), g = pn(p * 120., vec2(120.)); h = edge * (.75 + .25 * g); col = mix(0xa39a8c, mix(0x7c3322, 0xb05a3c, id) * (.65 + .5 * n), edge); rough = .9; ao = .55 + .45 * edge;'),
  whitebrick: S(1.8, 0.01, BLOCKS(8, 24, 0.003) + 'float n = fbm(p * 9., vec2(9.)); h = edge * (.8 + .2 * n); col = vec3(.9) * (.84 + .18 * n) * mix(.75, 1., edge); rough = .6; ao = .7 + .3 * edge;'),
  // wood
  oak: S(1.6, 0.0015, WOOD + 'col = mix(0x4a2d17, 0x9a6b3d, clamp(.25 + .5 * ring * w + .35 * fine, 0., 1.)); h = .5 + .3 * fine; rough = .5 + .15 * fine;'),
  mahogany: S(1.6, 0.0004, WOOD + 'col = mix(0x2a0d07, 0x7c3218, clamp(.15 + .55 * ring * w + .3 * fine, 0., 1.)); h = .5 + .2 * fine; rough = .2 + .1 * fine;'),
  paint: S(1.6, 0.0008, WOOD + 'col = vec3(.93) * (.94 + .05 * fine + .03 * w); h = .4 + .3 * fine; rough = .42;'),
  boards: S(2.4, 0.004, PLANK(14, 2) + 'float g = pn(vec2(p.x * 240., p.y * 9. + k * 5.), vec2(240., 9.)), n = fbm(vec2(p.x * 14., p.y * 3.) + 0., vec2(14., 3.)); col = mix(0x3a2210, 0x8b5c33, clamp(k * .5 + .3 * n + .3 * g, 0., 1.)) * mix(.25, 1., seam); h = seam * (.85 + .15 * g); rough = .45 + .2 * n; ao = .5 + .5 * seam;'),
  parquet: S(1.6, 0.0014, 'vec2 q = p * 4., c = floor(q), f = fract(q); if (mod(c.x + c.y, 2.) > .5) f = f.yx; float n = 5., row = floor(f.x * n), k = hash(vec2(row, 0.) + c * 9.), ex = min(fract(f.x * n), 1. - fract(f.x * n)) / n, ey = min(f.y, 1. - f.y), seam = smoothstep(0., .018, min(ex, ey)), g = pn(vec2(f.x * 60. + k * 20., f.y * 4.), vec2(977.)), l = k * .6 + g * .4; col = mix(0x5b3517, 0xb07b42, l) * mix(.3, 1., seam); h = seam; rough = .22 + .15 * g;'),
  // metal
  gilt: S(0.8, 0.0016, 'float n = fbm(p * 7., vec2(7.)), g = fbm(p * 40., vec2(40.)), wear = smoothstep(.62, .8, n); col = mix(mix(0xc8912f, 0xf6d27a, g), 0x6b3a1c, wear * .7); h = .6 * n + .4 * g; rough = .27 + .25 * n; metal = 1. - .5 * wear; ao = .7 + .3 * n;'),
  brass: S(0.8, 0.0004, 'float n = fbm(p * 5., vec2(5.)), g = pn(p * vec2(4., 200.), vec2(4., 200.)); col = mix(0x8d6a2c, 0xd8b365, n); h = .5 + .3 * g; rough = .22 + .25 * n; metal = 1.;'),
  silver: S(0.8, 0.0003, 'float n = fbm(p * 6., vec2(6.)); col = mix(0x8f8d88, 0xe4e2dc, n); h = .5; rough = .16 + .2 * n; metal = 1.;'),
  iron: S(1, 0.002, 'float n = fbm(p * 9., vec2(9.)), g = fbm(p * 50., vec2(50.)); col = mix(0x17161a, 0x3d3a3a, n) + smoothstep(.62, .8, g * n * 1.8) * 0x4a2412; h = .5 * n + .5 * g; rough = .48 + .3 * n; metal = .75;'),
  steel: S(1, 0.0004, 'float n = fbm(p * 5., vec2(5.)), g = pn(p * vec2(300., 6.), vec2(300., 6.)); col = vec3(.56, .58, .6) * (.8 + .25 * n); h = .5 + .2 * g; rough = .3 + .15 * g; metal = 1.;'),
  // cloth, leather and paper
  velvet: S(0.7, 0.002, 'float n = fbm(p * 6., vec2(6.)), g = pn(p * 160., vec2(160.)); col = vec3(.8) * (.6 + .5 * n) * (.85 + .2 * g); h = n * .8 + g * .2; rough = .95;'),
  linen: S(0.5, 0.0006, 'float a = sin(p.x * TAU * 110.), b = sin(p.y * TAU * 110.), n = fbm(p * 5., vec2(5.)); h = .5 + .25 * a * b; col = vec3(.93) * (.86 + .1 * n + .05 * a * b); rough = .92;'),
  brocade: S(0.6, 0.0012, 'vec2 q = p * 3., f = fract(q + vec2(0., mod(floor(q.x), 2.) * .5)) - .5; float d = length(f), a = atan(f.y, f.x), m = 1. - smoothstep(.0, .02, abs(d - .27 - .07 * cos(a * 6.)) - .03); m = max(m, 1. - smoothstep(.08, .1, d)); float th = sin((p.x + p.y) * TAU * 90.); col = mix(vec3(.55), vec3(1., .86, .55), m) * (.9 + .1 * th); h = m; rough = mix(.85, .4, m); metal = m * .35;'),
  leather: S(0.8, 0.002, 'vec3 v = vor(p * 38., vec2(38.)); float n = fbm(p * 5., vec2(5.)); h = smoothstep(0., .4, v.y - v.x); col = vec3(.85) * (.62 + .42 * n) * (.8 + .2 * h); rough = .42 + .2 * n;'),
  rug: S(3, 0.003, 'vec2 f = abs(p - .5) * 2.; float e = max(f.x, f.y), a = atan(p.y - .5, p.x - .5), d = length(f); vec2 g = fract(p * 24.) - .5; float dm = abs(g.x) + abs(g.y), th = pn(p * 220., vec2(220.)); vec3 red = 0x6d1a18, blue = 0x16244a, crm = 0xd9c69a, grn = 0x2c4a36; col = red; if (dm < .26) col = mix(blue, grn, step(.5, hash(floor(p * 24.)))); if (dm < .12) col = crm; float med = .52 + .06 * cos(a * 16.); if (d < med) col = blue; if (d < med - .05) col = crm; if (d < med - .09) col = red; if (d < med - .09 && dm < .2) col = crm; if (d < .16 + .03 * cos(a * 8.)) col = blue; if (e > .74) { col = blue; if (dm < .3) col = red; if (dm < .13) col = crm; } if (e > .72 && e < .745 || e > .93 && e < .955) col = crm; if (e > .955) col = red; col *= .75 + .4 * th; h = th; rough = .97;'),
  carpet: S(1, 0.003, 'vec2 q = p * 5., f = fract(q) - .5; float d = abs(f.x) + abs(f.y), th = pn(p * 180., vec2(180.)), m = smoothstep(.02, .0, abs(d - .34)) + step(d, .1); col = vec3(mix(.55, 1., clamp(m, 0., 1.))) * (.72 + .4 * th); h = th; rough = .98;'),
  paper: S(1, 0.0006, 'float n = fbm(p * 7., vec2(7.)), g = pn(p * 260., vec2(260.)); col = mix(0xd9c9a2, 0xf0e6cc, n) * (.93 + .08 * g); h = g; rough = .9;'),
  pages: S(0.2, 0.0008, 'float g = pn(p * vec2(3., 200.), vec2(3., 200.)); col = 0xe6d7b0 * (.65 + .4 * g); h = g; rough = .9;'),
  // toys
  plastic: S(1, 0.0003, 'float n = pn(p * 60., vec2(60.)), s = fbm(p * 4., vec2(4.)); col = vec3(.95) * (.93 + .06 * s); h = .5 + .2 * n; rough = .3 + .1 * s;'),
  vinyl: S(1, 0.0012, 'float a = sin(p.x * TAU * 70.) * sin(p.y * TAU * 70.), n = fbm(p * 5., vec2(5.)); col = vec3(.92) * (.9 + .1 * n); h = .5 + .2 * a + .3 * n; rough = .28 + .12 * n;'),
  foam: S(2, 0.004, 'vec2 q = p * 2., f = fract(q), w = .03 * vec2(sin(f.y * TAU * 4.), sin(f.x * TAU * 4.)); vec2 e = min(f + w, 1. - f - w); float edge = smoothstep(.0, .012, min(abs(e.x), abs(e.y))), d = pn(p * 130., vec2(130.)); vec2 c = floor(q); col = vec3(.93) * mix(.6, 1., edge) * (.9 + .1 * d); h = edge * (.8 + .2 * d); rough = .82;'),
  turf: S(1.2, 0.012, 'float g = pn(p * vec2(150., 90.), vec2(150., 90.)), n = fbm(p * 6., vec2(6.)); h = g; col = mix(0x1d3a12, 0x5f8f35, g * .7 + n * .3); rough = .95; ao = .5 + .5 * g;'),
  chips: S(1.5, 0.014, 'vec3 v = vor(p * vec2(38., 26.), vec2(38., 26.)); float e = smoothstep(0., .35, v.y - v.x); h = e * (.4 + .6 * v.z); col = mix(0x2b1a0e, mix(0x6e4a2a, 0xa9794a, v.z), e); rough = .95; ao = .4 + .6 * e;'),
  net: S(0.24, 0.004, 'vec2 q = vec2(p.x + p.y, p.x - p.y) * 1., f = abs(fract(q) - .5); float m = smoothstep(.4, .44, max(f.x, f.y)); col = vec3(.9); h = m; rough = .8; hole = m;'),
  // earth, water's edge and gardens
  sand: S(2.4, 0.02, 'float r = sin((p.y * 14. + .9 * fbm(p * 4., vec2(4.))) * TAU), n = fbm(p * 6., vec2(6.)), g = pn(p * 400., vec2(400.)); h = .5 + .22 * r * n + .25 * n; col = mix(0xb08a55, 0xe6c892, n * .6 + g * .4); rough = .97;'),
  soil: S(1.6, 0.04, 'float n = fbm(p * 9., vec2(9.)), g = fbm(p * 40., vec2(40.)); vec3 v = vor(p * 20., vec2(20.)); h = .5 * n + .3 * g + .2 * v.z; col = mix(0x1a100a, 0x513723, h) * (.8 + .3 * v.z); rough = 1.; ao = .4 + .6 * h;'),
  terracotta: S(1.2, 0.002, 'float n = fbm(p * 6., vec2(6.)), g = pn(p * 90., vec2(90.)), salt = smoothstep(.58, .8, fbm(p * 4. + 3., vec2(4.))); col = mix(mix(0x8c4527, 0xc9774c, n), 0xd9cdb8, salt * .5) * (.92 + .1 * g); h = .5 * n + .5 * g; rough = .9;'),
  quarry: S(1.8, 0.003, 'vec2 q = p * 6., c = floor(q), f = fract(q), e = min(f, 1. - f); float edge = smoothstep(.01, .035, min(e.x, e.y)), id = hash(c), n = fbm(p * 10., vec2(10.)); col = mix(0x5d5548, mix(0x8a3e26, 0xb8623e, id) * (.75 + .35 * n), edge); if (mod(c.x + c.y, 2.) > .5) col = mix(0x5d5548, mix(0xc9b48c, 0xdcc9a3, id) * (.8 + .25 * n), edge); h = edge; rough = mix(.9, .38, edge); ao = .6 + .4 * edge;'),
  tiles: S(1, 0.002, 'vec2 q = p * 12., c = floor(q), f = fract(q), e = min(f, 1. - f); float edge = smoothstep(.02, .09, min(e.x, e.y)), id = hash(c), n = fbm(p * 5., vec2(5.)); col = mix(vec3(.62), vec3(.72 + .28 * id), edge) * (.9 + .12 * n); h = edge + .1 * id; rough = mix(.85, .1, edge); ao = .7 + .3 * edge;'),
  mosaic: S(1.6, 0.0016, 'vec2 q = p * 48., c = floor(q), f = fract(q), e = min(f, 1. - f); float edge = smoothstep(.04, .16, min(e.x, e.y)), id = hash(c); vec2 g = (c + .5) / 48.; float wv = g.y * 6. + .16 * sin(g.x * TAU * 4.), b = fract(wv); vec3 k = b < .3 ? mix(0x0f3b66, 0x1c6b8f, id) : b < .5 ? mix(0xd8b24a, 0xf2d98a, id) : b < .8 ? mix(0x1b7f86, 0x59b7ac, id) : mix(0xe8e2d0, 0xffffff, id); col = mix(0x6c675c, k, edge); h = edge; rough = mix(.9, .16, edge); metal = (b >= .3 && b < .5 ? .7 : 0.) * edge; ao = .7 + .3 * edge;'),
  goldmosaic: S(1.2, 0.0016, 'vec2 q = p * 44., c = floor(q), f = fract(q), e = min(f, 1. - f); float edge = smoothstep(.04, .18, min(e.x, e.y)), id = hash(c); col = mix(0x4a3512, mix(0xb98424, 0xffdf8c, id), edge); h = edge * (.6 + .4 * id); rough = mix(.9, .2 + .2 * id, edge); metal = edge * .95; ao = .6 + .4 * edge;'),
  bark: S(1, 0.03, 'float r = pn(vec2(p.x * 16. + 1.5 * pn(p * vec2(4., 6.), vec2(4., 6.)), p.y * 26.), vec2(16., 26.)), n = fbm(p * 14., vec2(14.)); h = .6 * r + .4 * n; col = mix(0x2a1c10, 0x86694a, h); rough = .95; ao = .4 + .6 * h;'),
  leaf: S(1, 0.004, 'float x = abs(p.x - .5) * 2., mid = smoothstep(.06, .0, x), side = pow(abs(sin((p.y * 14. + x * 3.) * 3.14159)), 18.), n = fbm(p * 6., vec2(6.)); col = vec3(.78) * (.7 + .4 * n) + vec3(.16, .2, .06) * max(mid, side * .5); h = .5 - .4 * mid - .2 * side; rough = .38 + .2 * n;', { both: true }),
  petal: S(1, 0.001, 'float n = fbm(vec2(p.x * 12., p.y * 2.), vec2(12., 2.)); col = vec3(.95) * (.8 + .25 * n); h = n; rough = .6;', { both: true }),
  bone: S(0.6, 0.003, 'float n = fbm(p * 6., vec2(6.)), g = fbm(p * 34., vec2(34.)), crk = smoothstep(.02, .0, abs(pn(p * 9. + n, vec2(9.)) - .5)); col = mix(0x8b7650, 0xe2d5b3, n * .7 + g * .3) * (1. - .55 * crk); h = .5 * n + .4 * g - .2 * crk; rough = .74;'),
  concrete: S(3, 0.004, 'float n = fbm(p * 5., vec2(5.)), g = pn(p * 120., vec2(120.)); col = mix(0x5d5b57, 0x9c988f, n) * (.92 + .1 * g); h = .5 * n + .5 * g; rough = .88;'),
  lino: S(1.2, 0.0004, 'vec2 q = p * 4., c = floor(q); float k = mod(c.x + c.y, 2.), n = fbm(p * 20., vec2(20.)); vec2 e = min(fract(q), 1. - fract(q)); float edge = smoothstep(0., .012, min(e.x, e.y)); col = mix(mix(0xe9e4d6, 0x24262a, k), vec3(.5), .12 * n) * mix(.6, 1., edge); h = edge; rough = .24 + .1 * n;'),
  wax: S(0.5, 0.001, 'float n = fbm(p * 5., vec2(5.)); col = mix(0xe6d6ae, 0xfbf3dc, n); h = n; rough = .45;'),
  glaze: S(1, 0.0002, 'float n = fbm(p * 4., vec2(4.)); col = vec3(.96) * (.95 + .05 * n); h = .5; rough = .08;'),
  delft: S(0.5, 0.0002, 'vec2 f = fract(p * 2.) - .5; float d = length(f), a = atan(f.y, f.x), m = 1. - smoothstep(0., .014, abs(d - .3 - .05 * cos(a * 7.)) - .012); m = max(m, 1. - smoothstep(0., .014, abs(d - .13 - .06 * cos(a * 5.)) - .018)); m = max(m, 1. - smoothstep(.0, .01, abs(d - .43) - .006)); m = max(m, step(.62, pn(p * 28., vec2(28.))) * step(.3, d) * .4); col = mix(vec3(.93, .94, .95), 0x24408c, m); h = .5; rough = .08;'),
  black: S(1, 0.0002, 'float n = fbm(p * 5., vec2(5.)); col = vec3(.02) * (.8 + .4 * n); h = .5; rough = .12 + .1 * n;'),
  plain: S(1, 0.0002, 'col = vec3(1.); h = .5; rough = .6;'),
};

/** Clear things and shining ones, which have no pictures. The tint of a `lit` thing is the colour it shines in. */
const SPECIAL = {
  glass: { colour: [0.9, 0.95, 0.95], opacity: 0.2, rough: 0.04, shine: 4 }, crystal: { colour: [1, 0.97, 0.92], opacity: 0.55, rough: 0.05, shine: 5 }, pane: { colour: [0.5, 0.62, 0.6], opacity: 0.16, rough: 0.05, shine: 3 },
  mirror: { metal: 1, colour: [0.62, 0.58, 0.5], rough: 0.16, shine: 1.5 }, lit: { lit: 1 }, bright: { lit: 6 },
};
const literal = (s) => s.replace(/0x([0-9a-fA-F]{6})/g, (_, h) => `vec3(${[0, 2, 4].map((i) => ((parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2).toFixed(4)).join(', ')})`);
const NOISE = /* glsl */`precision highp float; precision highp int; const float TAU = 6.2831853;
  uint mixed(uvec2 v) { v = v * 1664525u + 1013904223u; v.x += v.y * 1664525u; v.y += v.x * 1664525u; v ^= v >> 16u; v.x += v.y * 1664525u; return v.x ^ (v.x >> 16u); }
  float hash(vec2 p) { return float(mixed(uvec2(ivec2(floor(p + .01)) + 9973)) >> 8u) / 16777215.; }
  float pn(vec2 p, vec2 per) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); vec2 a = mod(i, per), b = mod(i + 1., per); return mix(mix(hash(a), hash(vec2(b.x, a.y)), f.x), mix(hash(vec2(a.x, b.y)), hash(b), f.x), f.y); }
  float fbm(vec2 p, vec2 per) { float s = 0., a = .5333; for (int i = 0; i < 4; i++) { s += a * pn(p, per); p *= 2.; per *= 2.; a *= .5; } return s; }
  vec3 vor(vec2 p, vec2 per) { vec2 i = floor(p), f = p - i; float a = 9., b = 9., id = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), c = mod(i + g, per); vec2 o = g + vec2(hash(c), hash(c + 57.)) * .86 + .07 - f; float d = length(o); if (d < a) { b = a; a = d; id = hash(c + 131.); } else if (d < b) b = d; } return vec3(a, b, id); }`;

/** Draws the stuffs, and keeps count of who is using them. */
export class Stuffs {
  /** `size`: dots across a picture. `images`: name -> address, for the paintings, which are downloaded. */
  constructor(renderer, { size = 1024, aniso = 8, images = {} } = {}) {
    Object.assign(this, { renderer, size, aniso, images }); this.kept = new Map(); this.clock = 0;
    this.scene = new THREE.Scene(); this.eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.sheet = new THREE.Mesh(g); this.sheet.frustumCulled = false; this.scene.add(this.sheet);
    const one = (...c) => { const t = new THREE.DataTexture(new Uint8Array(c), 1, 1); t.needsUpdate = true; return t; }; this.flat = one(128, 128, 166, 0); this.white = one(255, 255, 255, 255); this.metal = one(128, 128, 255, 255); this.loader = new THREE.TextureLoader();
    this.shared = { uTime: { value: 0 } };
  }

  program(name) {
    const s = STUFF[name], one = `void one(vec2 p, out vec3 col, out float h, out float rough, out float metal, out float ao, out float hole) { p = fract(p); col = vec3(.5); h = .5; rough = .8; metal = 0.; ao = 1.; hole = 1.; ${literal(s.paint)} }`;
    return new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { uBump: { value: s.bump / s.size }, uDots: { value: this.size } }, vertexShader: 'in vec3 position; out vec2 p; void main() { p = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `${NOISE}\n${one}\nin vec2 p; uniform float uBump, uDots; layout(location = 0) out vec4 a; layout(location = 1) out vec4 b;
      void main() { vec3 c, d; float h, hx, hy, r, m, o, q, e = 1. / uDots, r2, m2, o2; one(p, c, h, r, m, o, q); one(p + vec2(e, 0.), d, hx, r2, m2, o2, r2); one(p + vec2(0., e), d, hy, r2, m2, o2, r2); vec2 n = vec2(h - hx, h - hy) * uBump / e; n /= sqrt(1. + dot(n, n)); a = vec4(clamp(c, 0., 1.) * o, q); b = vec4(n * .5 + .5, clamp(r, .04, 1.), m); }` });
  }

  /** The material for a stuff; asked for by its name, or `picture:name` for a painting. */
  get(name) {
    let k = this.kept.get(name); if (!k) { k = SPECIAL[name] ? this.special(name) : name.startsWith('picture:') ? this.picture(name.slice(8)) : this.make(name); this.kept.set(name, k); } k.used = ++this.clock; return k.material;
  }

  material(map, extra, side) { const m = new THREE.MeshStandardMaterial({ map, normalMap: extra, vertexColors: true, roughness: 1, metalness: 1, envMapIntensity: 1, side }); dress(m, this.shared); return m; }

  make(name) {
    const s = STUFF[name]; if (!s) throw new Error(`No stuff is called ${name}`);
    const t = new THREE.WebGLRenderTarget(this.size, this.size, { count: 2, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); t.textures[0].colorSpace = THREE.SRGBColorSpace; for (const x of t.textures) { x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = this.aniso; }
    const m = this.material(t.textures[0], t.textures[1], s.both ? THREE.DoubleSide : THREE.FrontSide); m.name = name; if (name === 'net') { m.alphaTest = 0.5; m.side = THREE.DoubleSide; }
    return { name, material: m, target: t, drawn: false };
  }

  /** Paint what has been asked for and not yet been drawn: `n` of them at most. Returns how many are left. */
  async draw(n = 1) {
    for (const k of this.kept.values()) { if (k.drawn || !k.target || k.busy) continue; if (n-- <= 0) return true; k.busy = true; const p = this.program(k.name); this.sheet.material = p; await this.renderer.compileAsync(this.scene, this.eye); this.sheet.material = p; if (!this.kept.has(k.name)) { p.dispose(); continue; } const was = this.renderer.getRenderTarget(); this.renderer.setRenderTarget(k.target); this.renderer.render(this.scene, this.eye); this.renderer.setRenderTarget(was); p.dispose(); k.drawn = true; k.busy = false; }
    return false;
  }

  special(name) { const o = SPECIAL[name], m = this.material(this.white, o.metal ? this.metal : this.flat, THREE.FrontSide); if (o.metal) { m.color.setRGB(...o.colour); m.roughness = o.rough; m.envMapIntensity = o.shine; } else if (o.lit) { m.emissive.setScalar(o.lit); m.color.setScalar(0); m.userData.lit = true; dress(m, this.shared, true); } else { m.color.setRGB(...o.colour); m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; m.roughness = o.rough / 0.65; m.envMapIntensity = o.shine; } m.name = name; return { name, material: m, drawn: true }; }

  picture(name) {
    const url = this.images[name], k = { name, drawn: true }, map = url ? this.loader.load(url, () => { k.material.color.setScalar(1); k.loaded?.(); }, undefined, () => { k.loaded?.(); }) : null; if (map) { map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = this.aniso; map.wrapS = map.wrapT = THREE.RepeatWrapping; k.ready = new Promise((f) => { k.loaded = f; }); }
    const lean = this.images[`${name}-n`], also = lean && this.loader.load(lean); if (also) { also.wrapS = also.wrapT = THREE.RepeatWrapping; also.anisotropy = this.aniso; k.also = also; } // a picture with a shape
    k.material = this.material(map || this.white, also || this.flat, THREE.FrontSide); if (map && name.startsWith('goya')) { k.material.emissive.setScalar(0.55); k.material.emissiveMap = map; } k.material.name = `picture:${name}`; k.map = map; return k;
  }

  /** Everything named has its pictures. */
  async ready(names) { for (const n of names) this.get(n); let turn = 0; while (names.some((n) => { const k = this.kept.get(n); return k && !k.drawn; }) && turn++ < 400) { await this.draw(1); await new Promise((f) => setTimeout(f)); } await Promise.all(names.map((n) => this.kept.get(n)?.ready)); }

  /** Throw away what is not in `used`, a set of names. */
  sweep(used) { for (const [name, k] of this.kept) if (!used.has(name) && !k.busy) { k.target?.dispose(); k.map?.dispose(); k.also?.dispose(); k.material.dispose(); this.kept.delete(name); } }
  /** Bytes of pictures on the graphics card. */
  get bytes() { let n = 0; for (const k of this.kept.values()) n += k.target ? this.size * this.size * 8 * 1.333 : k.map?.image ? k.map.image.width * k.map.image.height * 4 * 1.333 : 0; return n; }
  dispose() { this.sweep(new Set()); this.sheet.geometry.dispose(); for (const t of [this.flat, this.white, this.metal]) t.dispose(); }
}

/** Teaches three.js's own material to read both of a stuff's pictures: which way it leans, how rough and how much metal, from the second. */
export function dress(m, shared, lit = false) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'vec4 also = texture2D(normalMap, vNormalMapUv); float roughnessFactor = roughness * also.b;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * also.a;').replace('#include <normal_fragment_maps>', 'vec2 lean = (also.xy * 2. - 1.) * normalScale; normal = normalize(tbn * vec3(lean, sqrt(max(0., 1. - dot(lean, lean)))));');
    if (lit) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;');
  };
  m.customProgramCacheKey = () => (lit ? 'catacombs-lit' : 'catacombs');
}

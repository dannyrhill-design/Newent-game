import { TOUCHES } from './world/touches.js';
import { TouchView } from './build/touches.js';
import { Clues, speakers } from './clues.js';
import { Marks } from './build/marks.js';
import { KINDS } from './world/clues.js';
import { TOUCH_SOUNDS } from './fx/touch-sounds.js';
import * as THREE from 'three';
import { Finds } from './build/finds.js';
import { Terrain } from './world/terrain.js';
import { Moods, sunny as brighter } from './world/moods.js';
import { Physics } from './world/physics.js';
import { TERRACES, MARKET_HOUSE, CHURCH, VENUES } from './world/layout.js';
import { town as layTown } from './world/town.js';
import { Stream } from './stream.js';
import { slim } from './build/pictures.js';
import { fillStream } from './build/chunks.js';
import { Batch, frameAt, still } from './build/batch.js';
import { plots, house, houseSolids } from './build/houses.js';
import { club } from './build/interiors.js';
import { venue, houseRoom } from './build/venues.js';
import { artSheet } from './build/art.js';
import { planShambles, inShambles, toWorld, XS, ZS } from './world/shambles.js';
import { livingKit, watching, mutter } from './build/forest.js';
import { Doors, streetDoors, POCKETS } from './world/pockets.js';
import { KEBAB, KebabHouse, LINES as SAYS, SHOPFRONT, STAND, WAY, kebabDoor, view as kebabView } from './world/kebab.js';
import { siteOf } from './build/venues.js';
import { kebabFront, doner } from './build/kebab.js';
import { Wound, WOUND_SOUNDS } from './fx/wound.js';
import { BackView, shows as gesture } from './fx/back-view.js';
import { StreetDoors } from './build/doors.js';
import { PubLight, pubMaterials, ROOM_LAYER } from './fx/pub.js';
import { pubs, write } from './build/pubs.js';
import { HallsView, REVIVAL, curtainWays } from './build/lobbies.js';
import { Halls, LOBBY, PUZZLES, entrances, hallSolids } from './world/lobbies.js';
import { Quest } from './quest.js';
import { Trials } from './trials.js';
import { Groans } from './fx/groans.js';
import { FOREST } from './world/forest.js';
import { GREEN, GROUNDS, atStation, groundAt } from './world/grounds.js';
import { LINE, railY, under } from './world/line.js';
import { RailwayView, stationLights } from './build/railway.js';
import { CANDLE, Carousel, Crows, GhostTrain, Owls, Scarecrows } from './world/haunts.js';
import { GroundsView } from './build/grounds.js';
import { Haunting } from './fx/haunting.js';
import { Actions } from './actions.js';
import { Collection, EVERY, FULL, NEEDED, called as spoken } from './collection.js';
import { FRUIT, TITLES, attract, openArcade } from './arcade/index.js';
import { Purse } from './purse.js';
import { Taken, TAKEN_SOUNDS } from './fx/taken.js';
import mineUrl from './catacombs/files/sound/mine.mp3?url';
import hatUrl from './catacombs/files/sound/my-hat.mp3?url';
import { Keepsake, waltz } from './fx/keepsake.js';
import { Pickups, scatter } from './world/pickups.js';
import { Tokens } from './build/tokens.js';
import { Machines } from './build/machines.js';
import { Raptors } from './world/raptors.js';
import { Life, RULES, OUT } from './life.js';
import { OnionsView } from './build/onions.js';
import { Patrons } from './build/patrons.js';
import { CLUB } from './build/club.js';
import { unveil } from './build/portraits.js';
import { Clubbers } from './build/clubbers.js';
import { GratefulView } from './build/grateful.js';
import { ClubShow, clubMaterials } from './fx/club.js';
import { CAST } from './world/regulars.js';
import { shambles, SHAMBLES_SIGNS } from './build/shambles.js';
import { SHOPS, shopDoors } from './world/shops.js';
import { ShopRooms, ShopFronts } from './build/shops.js';
import SHOPFITS from './world/shopfits.json' with { type: 'json' };
import { Orbs } from './world/orbs.js';
import { OrbLights } from './fx/orbs.js';
import { Beast, network } from './world/beast.js';
import { BeastView } from './fx/beast.js';
import { CloseUp } from './fx/closeup.js';
import { Meeting } from './meeting.js';
import { AWAY, Answers, QUESTIONS, SHOWN } from './answers.js';
import { Jig } from './fx/jig.js';
import { JigTune, LONG as DANCE } from './fx/jig-tune.js';
import { Counter } from './counter.js';
import { MenuMusic } from './fx/menu-music.js';
import { tuneFrom } from './tuning.js';
import { SPEECHES, caption } from './world/speeches.js';
import { Reels, wordsAt } from './reels.js';
import { share } from './fx/lights.js';
import { marketHouse } from './build/marketHouse.js';
import { groundMask, water, MASK_SPAN } from './build/ground.js';
import { signAtlas, kiosk, ringSeat, boundaryWalls, models, debris } from './build/props.js';
import { church, churchyard, vileOne, vileWords } from './build/church.js';
import { BELOW, WayBelow, fromBelow } from './below.js';
import { BOOTS, EYE, HAT, WEAR, Wearables } from './wearables.js';
import { HIDDEN, WEARER, WearView } from './build/wear.js';
import { Storm, answer } from './fx/storm.js';
import { ChapelPaint } from './fx/chapel.js';
import { Octopus } from './fx/octopus.js';
import { ivy, treeKit, evergreenKit, litterKit } from './build/vegetation.js';
import { loadMaterials, weather as shared } from './fx/materials.js';
import { sky, MOON_DIR } from './fx/sky.js';
import { Thaw } from './fx/thaw.js';
import { snow } from './fx/snow.js';
import { Post, DepthView } from './fx/post.js';
import { Weather } from './fx/weather.js';
import { Sound } from './fx/audio.js';
import { startingPlaces, pickStart } from './world/start.js';
import { Player } from './player.js';
import { Watcher } from './watcher.js';
import { LakeWater, lakeChart, mirrored, MIRROR } from './fx/water.js';
import { GLASS } from './fx/figure.js';
import { BEHIND_SOUNDS, Behind, STARE } from './fx/behind.js';
import { Globe } from './fx/globe.js';
import { Deep } from './world/deep.js';
import { TentacleView } from './fx/tentacle.js';
import { Ending, CALL, FERRY, RISE, ROOM, onTheBank, places as endingPlaces, roomSolids } from './world/ending.js';
import { EndingView } from './build/ending.js';
import { RedRoom, STANDS } from './build/redroom.js';
import { EndingSounds } from './fx/ending-sounds.js';
import { floraKit, giantKit } from './build/lakeside.js';
import { bindUI } from './ui.js';
import { tap } from './stick.js';
import { Title, descend, miniature } from './fx/title.js';
import { Finale } from './fx/finale.js';
import { FinaleMusic } from './fx/finale-music.js';
import { FinaleSounds } from './fx/finale-sounds.js';
import { winning } from './world/wins.js';
import { Way } from './world/way.js';
import { Doorway, pickDoorway } from './world/doorway.js';
import { DoorwayView } from './build/doorway.js';
import { BigTopView } from './build/bigtop.js';
import { Revival } from './fx/revival.js';
import { EAGLE, RISE as RISING, Roost } from './world/birds.js';
import { HALT } from './world/haunts.js';
import { EagleView } from './build/eagle.js';
import { BirdRide } from './fx/bird-ride.js';
import { FILM as LAST, LastTrain } from './fx/journey.js';
import { ConductorView } from './build/conductor.js';
import { Journey, spot } from './world/journey.js';
import { RideSounds } from './fx/ride-sounds.js';
import { SEEK, Seen, advice, isErrand, news } from './world/endings.js';
import { mended } from './world/saved.js';
import { PLACES } from './world/revival.js';
import { FairFinale } from './fx/fair-finale.js';
import { ShowMusic } from './fx/show-music.js';
import { ShowSounds, TownSounds } from './fx/show-sounds.js';
import { FILM } from './world/film.js';
import { Opening } from './fx/opening.js';
import { Narration } from './fx/narration.js';
import { MiniMap } from './minimap.js';
import { bindTeleport, fare } from './teleport.js';
import { Warp } from './fx/warp.js';
import { Landing } from './world/landing.js';
import { foundBefore, keepFound } from './found.js';
import { nearestFirst } from './fx/order.js';
import { NAMES } from './world/names.js';
import { Flyers } from './fx/flyers.js';
import { FoodFight } from './foodfight/index.js';
import { after } from './world/scenes.js';
import { SAVED, ALONE, SCENE, TRIALS, TRYING, carry, either } from './world/saved.js';

const LANDMARK = /SHAMBLES$|CHURCH|CHAMBER|MARKET HOUSE|LOURDES|LIBRARY|HALL|SCHOOL|HOTEL|LION|DOG|ARMS|HEALTH|FIRE|COMMUNITY|CO-OP|CHAPEL/; // named first when the big map is crowded
const BASE = import.meta.env.BASE_URL;
await window.newest?.settled(); // an old copy of the page is changed for the newest before anything is begun
const params = new URLSearchParams(location.search), FILMED = 'newent-film'; // kept for one opening of the page, when a saved town has just been started over
document.body.classList.toggle('saved', SAVED); if (SAVED) { document.querySelector('header p').textContent = 'The town and its lake, on the morning after you saved them.'; document.querySelector('canvas').setAttribute('aria-label', 'Newent in the sunshine'); }
const ENDING = TRYING === 'ending', LOOKING = TRYING === 'saved', SOLVED = TRYING && !/^(fair|birds|journey|scene)$/.test(TRYING), lent = (o) => (TRYING ? { read: () => o, write: (v) => { o = v; } } : undefined); // `?ending`, `?fair`, `?birds`, `?journey` and `?full` under `npm run dev` only: to look at one of the last parts of the game, as if what it takes had been done. Nothing of it is kept
/** "Mobile" on the front page is low; "Desktop" is medium, or what is chosen under More options. `heft`: how hard it snows, 1 if it doesn't say. */
export const QUALITY = {
  low: { mirror: 0, glass: 0, ratio: 0.75, steps: 14, samples: 0, moon: 2048, snow: 5000, heft: 0.6, plants: 0.5, lamps: 3, far: 125, views: 1024, slim: true },
  medium: { mirror: 896, glass: 768, ratio: 1, steps: 22, samples: 2, moon: 4096, snow: 12000, plants: 0.8, lamps: 5, far: 170 },
  high: { mirror: 1280, glass: 1152, ratio: 1.5, steps: 32, samples: 4, moon: 4096, snow: 20000, plants: 1, lamps: 6, far: 210 },
  // for a computer with a strong graphics card, playing from the local network: nothing held back, and never made smaller to keep up
  ultra: { mirror: 2048, glass: 2048, ratio: 2, least: 1.5, steps: 48, samples: 8, moon: 8192, snow: 36000, plants: 1.4, lamps: 12, far: 240, views: 4096, still: true },
};

/** Just outside a door, looking at it. */
const outside = ({ x, z, nx, nz }) => ({ x: x + nx * 1.1, z: z + nz * 1.1, yaw: Math.atan2(nx, nz) });

async function start() {
  const counter = new Counter({ on: !TRYING && !params.has('test') }); tuneFrom(counter);
  const ui = bindUI(), saved = ui.settings;
  const level = QUALITY[params.get('q')] ? params.get('q') : saved.quality, Q = QUALITY[level];
  const canvas = document.querySelector('canvas'); slim(!!Q.slim);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); } catch { return ui.fail('This browser can\'t open 3D graphics (WebGL 2). Try a current version of Chrome, Edge, Firefox or Safari, with hardware acceleration switched on.'); }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = true; renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = false; renderer.debug.checkShaderErrors = import.meta.env.DEV; // asking after each shader makes the browser stop and wait for it
  Q.samples = Math.min(Q.samples, renderer.capabilities.maxSamples); Q.moon = Math.min(Q.moon, renderer.capabilities.maxTextureSize);
  renderer.setOpaqueSort(nearestFirst); const aniso = Math.min({ low: 2, ultra: 16 }[level] || 8, renderer.capabilities.getMaxAnisotropy());

  let done = 0; const total = 28 + 12 + 5 + 1, tick = () => ui.progress(++done / (total + 7));
  const [survey, mats, gltf] = await Promise.all([fetch(`${BASE}data/world.json`).then((r) => { if (!r.ok) throw new Error('world.json: ' + r.status); return r.json(); }).then((d) => (tick(), d)), loadMaterials(BASE, tick, aniso), models(BASE, tick)]);
  const pause = async (label) => { ui.progress(++done / (total + 7), label); await new Promise((r) => setTimeout(r)); };

  // --- the town
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(68, 1, 0.08, 900), terrain = new Terrain(survey), data = terrain.data, physics = new Physics(terrain);
  const names = [...new Set(TERRACES.flatMap((t) => t.plots.flatMap((p) => [p.shop, p.label, p.plate])).filter(Boolean).concat('KINGS ARMS', 'THE OLD CHAPEL', 'REDWOOD HOUSE', 'IVY HOUSE', 'The Library', 'BLACK DOG', 'Red Lion', 'BROAD STREET', 'MARKET SQUARE', 'GEORGE HOTEL', 'COMMERCIAL AND POSTING HOUSE', 'CIRCA 1649', ...SHAMBLES_SIGNS, VENUES.map((v) => v.name), NAMES.map((n) => n[2])))], signs = signAtlas(names, 'sign', 64); mats.sign = signs.material; mats.art = artSheet();
  // Everything is added in patches with a middle and a radius, so what is far off in the mist can be skipped.
  // radius -1: small things on the ground, seen only close to.
  const patches = [], add = (o, x, z, radius, reach) => { scene.add(o); if (o.userData.built) still(o); patches.push({ o, x, z, radius, reach }); };
  await pause('Raising the houses');
  const hung = [], fires = [], built = plots(terrain), rows = new Map();
  for (const p of built) { if (!rows.has(p.terrace)) rows.set(p.terrace, { b: Object.assign(new Batch(), { small: new Batch() }), ivy: [], plots: [] }); const t = rows.get(p.terrace); t.ivy.push(...house(t.b, p, signs)); t.plots.push(p); houseSolids(p, terrain, physics); if (p.enter) { const b = new Batch(), c = p.enter === true ? club(b, p) : houseRoom(b, p, terrain, physics, signs), x = p.x + (p.dx * p.w + p.dz * p.depth) / 2, z = p.z + (p.dz * p.w - p.dx * p.depth) / 2; add(b.build(mats), x, z, 9, 45); fires.push(...c.lights); hung.push(...b.doors, ...t.b.doors.splice(0)); } }
  for (const v of VENUES) { const b = new Batch(), c = venue(b, v, terrain, physics, signs), x = v.x + (v.dx * v.w - v.dz * -v.depth) / 2, z = v.z + (v.dz * v.w + v.dx * -v.depth) / 2; add(b.build(mats), x, z, Math.max(16, v.w * 0.6)); add(b.inside.build(mats, { castShadow: false }), x, z, v.w * 0.55, 42); fires.push(...c.lights); hung.push(...b.doors); }
  await pause('Leaning the Shambles together');
  let lane; { const plan = planShambles(terrain, physics), b = Object.assign(new Batch(), { small: new Batch() }), c = shambles(b, plan, signs), [x, z] = toWorld((XS[0] + XS[11]) / 2, (ZS[0] + ZS[9]) / 2); add(b.build(mats), x, z, 27); add(b.small.build(mats, { castShadow: false }), x, z, 24, 14); fires.push(...c.lights); lane = { doors: shopDoors(plan.houses), fronts: c.fronts }; }
  await pause('Framing the Market House');
  const hall = new Batch(), mh = marketHouse(hall, terrain, physics); rows.set('market-house', { b: hall, ivy: mh.ivy, plots: [] });
  const street = new Batch(); boundaryWalls(street, terrain, physics);
  const box = { x: 6.3, z: 4.05 }; kiosk(street, box.x, terrain.height(box.x, box.z), box.z, 2.4, physics);
  ringSeat(street, 8.7, terrain.height(8.7, 5.6), 5.6, physics); add(street.build(mats), -10, -90, 250);
  await pause('Ringing the changes');
  const minster = new Batch(), yard = new Batch(), stMary = church(minster, terrain, physics); churchyard(yard, terrain, physics); mats.vile = vileWords();
  fires.push(...stMary.lights, ...mh.lights);
  hung.push(...hall.doors, ...minster.doors); const gates = new StreetDoors(hung, mats); for (const d of gates.list) add(d.group, d.place.x, d.place.z, 2, 110);
  const nave = minster.build(mats), panes = nave.children.filter((o) => o.name === 'moonglass'); add(nave, 88, -118, 30, 320); const paint = new ChapelPaint(BASE, stMary.floor, aniso, (t) => renderer.initTexture(t)), altar = new Octopus(stMary.frame, level), chapel = minster.inside.build(paint.mats, { castShadow: false }); chapel.add(altar.group); add(chapel, 88, -118, 20, 30); add(yard.build(mats), 97, -112, 48);
  for (const t of rows.values()) {
    const from = patches.length;
    const mid = t.plots.map((p) => [p.x + (p.dx * p.w) / 2, p.z + (p.dz * p.w) / 2]), n = mid.length || 1, x = mid.reduce((s, m) => s + m[0], 0) / n, z = mid.reduce((s, m) => s + m[1], 0) / n, radius = 12 + Math.max(0, ...mid.map((m) => Math.hypot(m[0] - x, m[1] - z)));
    if (t.b.small) add(t.b.small.build(mats, { castShadow: false }), x, z, radius, 32); add(t.b.build(mats), x, z, radius); t.b = null; const green = ivy(t.ivy, Q.plants); if (green) add(green, x, z, radius); Object.assign(t, { x, z, radius, stands: patches.slice(from, green ? -1 : undefined).map((p) => p.o) });
  }
  await pause('Laying out the streets');
  const town = layTown(data, terrain, physics), plates = signAtlas([...town.plates, 'NEWENT', 'NEWENT LAKE', 'DEEP WATER', 'NO SWIMMING'], 'plates', 48); mats.plates = plates.material; const lamps = town.lamps;
  const tomb = new Batch(), red = town.grounds.of('red-grave')[0], vile = vileOne(tomb, red); add(tomb.build(mats), red.x, red.z, 2, 90); fires.push(vile.fire);
  const strewn = patches.length; debris(add, gltf, terrain); const rubbish = patches.slice(strewn).map((p) => p.o); water(terrain, mats.water, add); const chart = lakeChart(terrain), lake = new LakeWater(terrain, chart, Q.mirror); Object.assign(mats.ground.userData.u, chart); add(lake.mesh, (terrain.lake.x0 + terrain.lake.x1) / 2, (terrain.lake.z0 + terrain.lake.z1) / 2, 180);
  const mask = groundMask(terrain, town), gu = mats.ground.userData.u; gu.gMask.value = Object.assign(new THREE.CanvasTexture(mask.canvas), { colorSpace: THREE.NoColorSpace, anisotropy: 4 }); gu.gSize.value = MASK_SPAN; gu.gAt.value.set(NaN, 0);
  /** Repaint the ground map when the player nears the edge of the last one. */
  const repaint = (x, z) => { const at = gu.gAt.value, room = MASK_SPAN / 2 - Q.far - 12; if (Math.max(Math.abs(at.x - x), Math.abs(at.y - z)) < room) return; at.set(Math.round(x), Math.round(z)); mask.draw(at.x, at.y); gu.gMask.value.needsUpdate = true; };
  const stream = new Stream(scene); const orbs = new Orbs({ homes: town.orbs, surface: town.surface, physics, trees: town.lakeTrees }), wisps = new OrbLights(orbs, terrain, town.surface); if (!SAVED) add(wisps.group, 78, -252, 215, Q.far); const beast = new Beast({ seed: 1 + Math.floor(Math.random() * 1e6), spots: network(town.trails, (x, z) => town.stroll(x, z) && terrain.roadEdge(x, z) > 1.5 && !physics.blocked(x, z, 0.45)), physics, terrain }), him = new BeastView(beast); scene.add(him.group); const wood = treeKit(terrain, mats.bark, renderer); fillStream(stream, { town, terrain, mats, signs, plates, gltf, far: Q.far, plants: Q.plants, kits: { trees: wood, giants: giantKit(terrain, mats.bark), flora: floraKit(terrain, gltf.fern_02), dark: evergreenKit(terrain), living: livingKit(mats.bark), litter: litterKit(terrain, physics, Q.plants) } });
  let came = fromBelow(); const begins = startingPlaces(terrain, physics), HOME = came ? outside(lane.doors.coffins) : ENDING ? onTheBank(endingPlaces(terrain.lake, town.decks)) : TRYING === 'birds' ? { x: -14, z: -300, yaw: -1.03 } : TRYING === 'journey' ? { ...((p) => ({ x: p.x, z: p.z, yaw: 0 }))(spot('step')) } : pickStart(begins, physics, terrain, Math.random, beast.pos); // somewhere different every visit
  /** Have everything round a spot built before it is seen. */
  const ready = (x, z) => { repaint(x, z); stream.update(x, z); while (stream.work(1000)); };
  await pause(either('Letting it rot', 'Mowing the grass')); repaint(HOME.x, HOME.z); stream.update(HOME.x, HOME.z); for (let k = 0; stream.work(60) && k < 400; k++) await new Promise((q) => setTimeout(q));
  const flame = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10).scale(1, 2.6, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.6, 1.4) })); flame.position.copy(mh.candle).y += 0.0; scene.add(flame);

  // --- light
  const VIEW = 78; // metres of moonlight worked out in detail each way
  const heavens = sky(); scene.add(heavens.mesh); const globe = new Globe(terrain, Q.glass); scene.add(globe.mesh);
  const moon = new THREE.DirectionalLight(SAVED ? 0xfff0d6 : 0xa9c1ff, 1); // the sun, once Newent is saved
  for (const [l, size, span] of [[moon, Q.moon, VIEW]]) {
    l.castShadow = true; l.shadow.mapSize.set(size, size); Object.assign(l.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: 290 }); l.shadow.camera.updateProjectionMatrix(); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.05; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; scene.add(l, l.target);
  }
  const ambient = SAVED ? new THREE.HemisphereLight(0xa9cbff, 0x6b6a4a, 0.2) : new THREE.HemisphereLight(0x5d7199, 0x1c1a17, 0.2); scene.add(ambient);
  const candle = new THREE.PointLight(0xff9a45, 3, 11, 1.8); candle.position.copy(mh.candle).y += 0.05; candle.castShadow = level !== 'low'; candle.shadow.mapSize.set(512, 512); candle.shadow.camera.near = 0.12; candle.shadow.bias = -0.002; candle.shadow.normalBias = 0.03; candle.shadow.autoUpdate = false; candle.shadow.needsUpdate = true; scene.add(candle);
  const booth = new THREE.PointLight(0xfff0c8, 0, 6, 1.9); booth.position.set(box.x, terrain.height(box.x, box.z) + 2, box.z); scene.add(booth);
  const pool = Array.from({ length: Q.lamps }, () => { const l = new THREE.PointLight(0xffb878, 0, 24, 1.7); scene.add(l); return l; });

  // --- baked views used by the mist, snow and damp ground
  await pause(either('Waiting for dark', 'Waiting for the sun'));
  const HALF = 80, above = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, 0, 60); above.up.set(0, 0, -1);
  const fromMoon = new THREE.OrthographicCamera(-VIEW, VIEW, VIEW, -VIEW, 1, 290), roofs = new DepthView(Q.views || 2048), moonward = new DepthView(Q.views || 2048), unseen = [heavens.mesh, globe.mesh, wisps.group, him.group, ...panes]; // left out of the shelter and moonbeam maps
  shared.uCoverInfo.value.set(HALF, 40, 60); const here = new THREE.Vector3(NaN, 0, 0), moonVP = new THREE.Matrix4();
  /** Keep the shadows, shelter and moonbeams centred near the player, moving them in strides. */
  const alone = (draw) => { const shown = unseen.map((o) => o.visible), was = shared.uCover.value; unseen.forEach((o) => { o.visible = false; }); shared.uCover.value = blank; draw(); shared.uCover.value = was; unseen.forEach((o, i) => { o.visible = shown[i]; }); };
  const VIEWS = [
    () => { moon.target.position.copy(here); moon.position.copy(MOON_DIR).multiplyScalar(140).add(here); moon.shadow.needsUpdate = true; },
    () => { above.position.set(here.x, here.y + 40, here.z); above.lookAt(here); above.updateMatrixWorld(true); alone(() => roofs.draw(renderer, scene, above)); shared.uCover.value = roofs.texture; shared.uCoverInfo.value.y = here.y + 40; shared.uCoverAt.value.set(here.x, here.z); },
    () => { fromMoon.position.copy(MOON_DIR).multiplyScalar(140).add(here); fromMoon.lookAt(here); fromMoon.updateMatrixWorld(true); alone(() => moonward.draw(renderer, scene, fromMoon)); moonVP.multiplyMatrices(fromMoon.projectionMatrix, fromMoon.matrixWorldInverse); },
  ]; let undrawn = [];
  /** `walking`: one view a frame, so that no single frame has to draw the town four times over. Each view goes with a middle of its own, so none has to wait for the others. */
  const recentre = (x, z, walking = false) => {
    if (!(Math.abs(x - here.x) < 15 && Math.abs(z - here.z) < 15)) { here.set(Math.round(x / 12) * 12, 0, Math.round(z / 12) * 12); here.y = terrain.bare(here.x, here.z); undrawn = [...VIEWS]; }
    if (walking) undrawn.shift()?.(); else for (const draw of undrawn.splice(0)) draw();
  };
  const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true; shared.uCover.value = blank;
  canvas.addEventListener('webglcontextrestored', () => { stream.again(here.x, here.z); undrawn = [...VIEWS]; }); // the town's own shapes are not kept once the graphics card has them
  const cull = (x, z) => { for (const p of patches) p.o.visible = Math.hypot(p.x - x, p.z - z) - Math.max(p.radius, 0) < (p.reach || (p.radius < 0 ? 58 : Q.far)); repaint(x, z); stream.update(x, z); };
  scene.updateMatrixWorld(true); mirrored(heavens.mesh); mirrored(globe.mesh); mirrored(wisps.group); mirrored(him.group); scene.traverse((o) => { if (o.isLight) { o.layers.enable(MIRROR); o.layers.enable(GLASS); } });
  const N = data.n, heights = new Uint16Array(N * N * 2), half = THREE.DataUtils.toHalfFloat; // height, and how far past the edge of town
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * N + i; heights[o * 2] = half(terrain.heights[o]); heights[o * 2 + 1] = half(terrain.edge[o]); }
  const terrainTex = new THREE.DataTexture(heights, N, N, THREE.RGFormat, THREE.HalfFloatType); terrainTex.minFilter = terrainTex.magFilter = THREE.LinearFilter; terrainTex.needsUpdate = true;
  const post = new Post(renderer, terrainTex, terrain); post.configure(Q); post.u.uFar.value = Q.far; post.u.tMoon.value = moonward.texture; post.u.uMoonVP.value = moonVP; post.u.uMoonDir.value.copy(MOON_DIR); post.u.uHaze.value.setRGB(0.42, 0.60, 0.80);
  const flurry = snow(Q.snow); scene.add(flurry.group); unseen.push(flurry.group); cull(HOME.x, HOME.z); recentre(HOME.x, HOME.z);
  post.u.uLamp = flurry.u.uLamp; post.u.uLampCol = flurry.u.uLampCol; post.fog.uniforms.uLamp = flurry.u.uLamp; post.fog.uniforms.uLampCol = flurry.u.uLampCol;

  // reflections: the street as seen from where you begin
  flurry.group.visible = false;
  const cubeRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cube = new THREE.CubeCamera(0.3, 700, cubeRT); cube.position.set(HOME.x, terrain.height(HOME.x, HOME.z) + 3, HOME.z); scene.add(cube);
  const pm = new THREE.PMREMGenerator(renderer), dark = pm.fromScene(new THREE.Scene()); scene.environment = dark.texture; // nothing to reflect yet, but the shaders are then the ones the town goes on using, and not built twice
  moon.intensity = SAVED ? 3.4 : 1.5; if (SAVED) ambient.intensity = 1.8; cube.update(renderer, scene); scene.environment = pm.fromCubemap(cubeRT.texture).texture; pm.dispose(); dark.dispose(); flurry.group.visible = !SAVED;

  // --- the map in the corner
  const box4 = (p) => { const ax = p.dx * p.w, az = p.dz * p.w, bx = p.dz * p.depth, bz = -p.dx * p.depth; return [[p.x, p.z], [p.x + ax, p.z + az], [p.x + ax + bx, p.z + az + bz], [p.x + bx, p.z + bz]]; }, middle = (q) => [q.reduce((s, c) => s + c[0], 0) / 4, q.reduce((s, c) => s + c[1], 0) / 4];
  const called = (p) => p.label || (p.shop && p.shop !== 'TO LET' ? p.shop : '') || (p.name ? p.name.toUpperCase() : ''), outlines = [...built, ...VENUES, ...town.buildings].map((p) => ({ pts: box4(p), name: called(p) }));
  const mk = MARKET_HOUSE, hallAt = (a, c) => [mk.x + mk.dx * a - mk.dz * c, mk.z + mk.dz * a + mk.dx * c]; outlines.push({ pts: [hallAt(-mk.length / 2, -mk.width / 2), hallAt(mk.length / 2, -mk.width / 2), hallAt(mk.length / 2, mk.width / 2), hallAt(-mk.length / 2, mk.width / 2)], name: 'MARKET HOUSE' });
  const cAt = (a, c) => [CHURCH.x + CHURCH.dx * a + CHURCH.dz * c, CHURCH.z + CHURCH.dz * a - CHURCH.dx * c]; outlines.push({ pts: [cAt(-6, 0), cAt(32, 0), cAt(32, 17), cAt(-6, 17)], name: "ST MARY'S CHURCH" }); outlines.push({ pts: [[0, 0], [11, 0], [11, 9], [0, 9]].map(([a, k]) => toWorld(XS[a], ZS[k])), name: 'THE SHAMBLES' });
  const places = outlines.filter((o) => o.name).map((o) => { const [x, z] = middle(o.pts); return { x, z, name: o.name, first: LANDMARK.test(o.name) }; }).filter((p) => !/^\d/.test(p.name)); places.push({ x: 78, z: -252, name: 'NEWENT LAKE', first: true }, { x: 60, z: -185, name: 'THE LIVING FOREST', first: true }, ...Object.values(GROUNDS).map((g) => ({ x: g.at[0], z: g.at[1], name: g.title, first: true }))); for (let i = places.length; i--;) if (terrain.beyond(places[i].x, places[i].z) > 0) places.splice(i, 1);
  const streetAt = (x, z) => { if (inShambles(x, z)) return 'The Shambles'; if (town.inForest(x, z)) return 'The Living Forest'; const g = groundAt(x, z); if (g && (g !== 'halt' || atStation(x, z))) return GROUNDS[g].name; let best = '', bd = 45; for (const r of terrain.roads) if (r.name) for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))), d = Math.hypot(ax + ux * t - x, az + uz * t - z) - r.hw; if (d < bd) { bd = d; best = r.name; } } return best; };
  const map = new MiniMap(document.querySelector('#map'), data, outlines, places, streetAt, town.trails, FOREST); tap(document.querySelector('#map'), () => { map.toggle(); document.activeElement?.blur(); }); const foldMap = () => { if (map.big) map.toggle(); }; // walking off on a phone puts the big map away

  // --- the pubs, bigger inside than out
  const street2 = { ...streetDoors(built.find((p) => p.enter === 'george')), kebab: kebabDoor() }, pubMats = clubMaterials(pubMaterials(mats), mats), taverns = pubs(street2, terrain, physics, signs, pubMats), doors = new Doors({ ...street2, ...lane.doors }, terrain, [...POCKETS, KEBAB, ...SHOPS]), pubLight = new PubLight(scene, Math.min(Q.moon, 2048)); let pub = null, crackle = 0, trifles = null, clues = null, talk = null, telling = null, hushed = () => {};
  const shops = new ShopRooms(lane.doors, SHOPFITS, physics, BASE, { renderer, scene, camera, light: pubLight }); Object.assign(taverns, shops.all); doors.ready = (q) => { const r = q.id === 'kebab' ? true : shops.ready(q.id); if (r === null) ui.note('The door is stuck. Try it again.'); return r; };
  for (const t of Object.values(taverns)) { t.group.visible = false; t.group.updateMatrixWorld(true); scene.add(t.group); }
  const clubShow = new ClubShow(taverns.glam, doors.list.find((d) => d.id === 'glam'), CLUB, pubMats, { spots: level === 'low' ? 90 : 160 });
  const clubbers = new Clubbers(taverns.glam, doors.list.find((d) => d.id === 'glam'), BASE, { renderer, scene, camera, physics, few: level === 'low' });
  const patrons = new Patrons(CAST, taverns, doors.list, BASE, { renderer, scene, camera, physics, light: pubLight });
  const machines = new Machines(taverns, doors.list, physics, attract, BASE, { renderer, scene, camera, light: pubLight });
  /** Stand in a room with its own light, or back in the town. */
  const stand = (in_) => { if (pub) pub.group.visible = false; pub = in_; if (pub) { pub.group.visible = true; unveil(pub, BASE); } pubLight.use(pub); camera.layers.set(pub ? ROOM_LAYER : 0); camera.fov = wide; camera.updateProjectionMatrix(); }, swap = (to) => { trifles?.clear(); stand(to ? taverns[to.id] : null); }; doors.onSwap = swap;
  // the Kebab House: its front in the street, shut and open, the doner that turns, and the wall that opens (its rules are in world/kebab.js)
  const kebabY = terrain.height(street2.kebab.x, street2.kebab.z), kebabParts = kebabFront(kebabY), kebabRoom = doors.list.find((d) => d.id === 'kebab'), kebabLight = [[1.6, [1, 0.12, 0.5]], [4.4, [0.55, 0.6, 1]], [3.2, [1, 0.75, 0.4]]].map(([u, tint], i) => ({ x: SHOPFRONT.x + SHOPFRONT.dx * u - SHOPFRONT.dz * (i === 2 ? 1.1 : 0.9), y: kebabY + (i === 2 ? 1.4 : 2.7), z: SHOPFRONT.z + SHOPFRONT.dz * u + SHOPFRONT.dx * (i === 2 ? 1.1 : 0.9), power: 5, tint, off: true })), kebabGroups = {};
  for (const [k, b] of Object.entries(kebabParts)) { const g = b.build(pubMats); for (const m of g.children) { if (mats[m.name]) m.material = mats[m.name]; else if (m.name !== 'neon') m.material = ({ paint: mats.pale, gloss: mats.pale })[m.name] || m.material; if (m.name === 'neon') m.castShadow = false; } add(g, SHOPFRONT.x - 2.5, SHOPFRONT.z + 1.7, 5, k === 'stays' ? undefined : 90); kebabGroups[k] = g; } fires.push(...kebabLight);
  { const s = siteOf({ ...SHOPFRONT, room: KEBAB.name }, kebabY, terrain, physics, signs), { from, to, door, proud } = SHOPFRONT; s.solid(from, door - 0.5, 0, proud, -1, 3.4); s.solid(door + 0.5, to, 0, proud, -1, 3.4); }
  const spits = [-1.7, -0.55].map((x, i) => { const g = doner(pubMats, 0.95, 3 + i, i ? [0.6, 0.36, 0.14] : [0.46, 0.18, 0.07]); g.position.set(kebabRoom.x + x, kebabRoom.y + 1.1, kebabRoom.z - KEBAB.d + 0.47); taverns.kebab.group.add(g); return g; });
  const wound = new Wound(taverns.kebab.group, kebabRoom, taverns.kebab.lamps, { calm: saved.calm, low: level === 'low' }), yourBack = new BackView(taverns.kebab.group, { x: kebabRoom.x + STAND.x, y: kebabRoom.y, z: kebabRoom.z + STAND.z }, BASE, { renderer, camera, scene });
  // --- the five lobbies and the curtain maze: rooms of the same kind, and the curtains that lead to them
  const quest = new Quest(PUZZLES.map((p) => p.id), lent({ open: !SCENE, solved: SOLVED ? PUZZLES.map((p) => p.id) : [], risen: ENDING, saved: LOOKING })), ways = entrances(built.find((p) => p.enter === true), {}); for (const p of PUZZLES) { const w = ways[p.id], r = physics.rooms.find((q) => q.name === p.place); w.y = physics.ground(w.x + w.nx * 0.7, w.z + w.nz * 0.7, r.y0 + 0.5); }
  const halls = new Halls(ways), hallView = new HallsView(halls, pubMats, pubLight); hallSolids(physics, halls); hallView.group.visible = false; scene.add(hallView.group); halls.onSwap = () => stand(halls.at && hallView.enter(halls.at, halls.maze, { alive: quest.solved.has(halls.at.id), open: quest.open }));
  for (const w of curtainWays(ways)) { add(w.group, w.x, w.z, 2, 45); fires.push(w.light); }
  for (const [id, tint, power] of [['roadhouse', [1, 0.12, 0.2], 2.4], ['tavern', [1, 0.5, 0.18], 3], ['gastro', [1, 0.72, 0.42], 1.8], ['glam', [0.75, 0.16, 1], 3]]) { const d = street2[id], b = new Batch(), y = physics.ground(d.x - d.nx * 0.3, d.z - d.nz * 0.3), club = id === 'glam', h = club ? 3.12 : 2.02, w = club ? 0.86 : 0.55; b.frame(frameAt(d.x - d.nx * 0.42, y, d.z - d.nz * 0.42, d.nz, -d.nx)); b.quad('neon', [-w, 0, 0], [w, 0, 0], [w, h, 0], [-w, h, 0], undefined, tint.map((v) => v * (id === 'gastro' ? 0.22 : 0.55))); if (club) { write(b, 'CHAMBER', 3.2, 2.35, 0.56, 0.235, [5.2, 3.7, 0.25]); write(b, '22', 3.2, 1.5, 0.56, 0.62, [5.2, 3.7, 0.25]); fires.push({ x: d.x + d.nz * 3.2 + d.nx * 0.9, y: y + 2.1, z: d.z - d.nx * 3.2 + d.nz * 0.9, power: 2.6, tint: [1, 0.8, 0.12] }); } const g = b.build(pubMats, { castShadow: false }); g.children[0].material = pubMats.neon; add(g, d.x, d.z, 2, 60); fires.push({ x: d.x + d.nx * 0.5, y: y + 1.7, z: d.z + d.nz * 0.5, power, tint }); }

  // --- life
  const sound = new Sound(), wx = new Weather(Math.random, SAVED, Q.heft), player = new Player(camera, physics, canvas), watcher = new Watcher(scene, physics, mh.window); unseen.push(watcher.roamer, watcher.window);
  window.addEventListener('pointerdown', () => sound.ctx && sound.start());
  // the doorways a joystick is helped through: into the pubs, shops and lobbies, the doors that stand open to the street, and back out of the room you are in
  const doorways = [...doors.list.map(({ out }) => out), ...Object.values(ways), ...gates.list.map(({ place, group: { matrix: { elements: m } } }) => { const n = Math.hypot(m[8], m[10]) || 1; return { x: place.x, z: place.z, y: place.y, nx: m[8] / n, nz: m[10] / n, half: 0.5 }; })];
  player.guide.doorways = () => { const q = doors.inside; if (q) return [{ x: q.x + q.door.x, z: q.z, y: q.y, nx: 0, nz: 1, half: q.door.w / 2 }]; if (halls.maze) return []; if (halls.at) { const o = halls.origin(halls.at); return [{ ...o, nx: 0, nz: 1, half: LOBBY.door / 2 }]; } return doorways; };
  player.place(HOME.x, HOME.z, HOME.yaw, 0.04);
  const railway = new RailwayView(town.grounds, mats, add, { scene, anisotropy: aniso });
  const grounds = new GroundsView(town.grounds, null, BASE, { renderer, scene, camera, terrain, anisotropy: aniso });
  const fronts = new ShopFronts(lane.fronts, BASE, (m) => grounds.weather(m), { renderer, scene, camera }); for (const g of Object.values(fronts.groups)) add(g, g.userData.at[0], g.userData.at[2], 2, 20);
  let fade = 1, fadeTo = 0, sinceCull = 1, sinceKnock = 9, touched = false, scaleK = 1, playing = false, clock = 0, lit = [];
  sound.setVolume(saved.volume, saved.music); const menuMusic = new MenuMusic(`${BASE}sounds/menu.mp3`, { onSilent: (on) => ui.silent(on), onPlay: (on) => sound.behind(on) }); menuMusic.set(saved.volume, saved.music); let calm = saved.calm;
  watcher.onVanish = () => sound.whisper(); const deep = new Deep(terrain.lake), arms = new TentacleView(deep, lake); arms.sound = sound.deep; scene.add(arms.group);
  orbs.onTouch = (o) => { const d = Math.hypot(o.x - camera.position.x, o.y - camera.position.y, o.z - camera.position.z); if (d < 14) sound.chime(1 - d / 14); };
  for (const f of town.finds) if (f.light && f.model) { const [u, v, w] = f.light; fires.push({ x: f.x + f.dz * u + f.dx * w, y: f.y + v, z: f.z - f.dx * u + f.dz * w, power: f.glow || 1.5 }); }
  for (const f of town.faces) if (f.lit) fires.push({ x: f.x + Math.sin(f.yaw) * 1.9 * f.s, y: f.y + 0.8, z: f.z + Math.cos(f.yaw) * 1.9 * f.s, power: 1.7, tint: [0.35, 1, 0.55] }); const groans = new Groans(town.faces, sound), mouths = town.faces.map((f) => ({ x: f.x + Math.sin(f.yaw) * 0.6 * f.s, y: f.y + 1.45 * f.s, z: f.z + Math.cos(f.yaw) * 0.6 * f.s, tree: f }));
  // the four haunted places: what moves in them, and the lamps still burning there
  const plan = town.grounds, carousel = GROUNDS.fayre && new Carousel(plan.of('carousel')[0]), owls = new Owls(plan.items, terrain), crows = new Scarecrows(plan.items, terrain, physics), birds = new Crows(plan.items), train = new GhostTrain(1 + Math.floor(Math.random() * 1e6)), raptors = new Raptors(plan.items, terrain, physics, 1 + Math.floor(Math.random() * 1e6)), haunting = new Haunting(sound);
  for (const i of plan.items) if (/^(stall|marquee)/.test(i.name)) fires.push({ x: i.x + i.fx * (i.name === 'marquee' ? 0 : 0.35), y: i.y + 2.05, z: i.z + i.fz * (i.name === 'marquee' ? 0 : 0.35), power: 1.5, tint: [1, 0.6, 0.27] });
  for (const i of plan.items) if (i.name === 'fayre-arch') fires.push({ x: i.x + i.fx * 1.8, y: i.y + 3.1, z: i.z + i.fz * 1.8, power: 2.6, tint: [1, 0.62, 0.3] });
  for (const i of plan.items) if (i.lit) fires.push({ x: i.x + i.fx * 0.3, y: i.y + i.h - 0.35, z: i.z + i.fz * 0.3, power: 2, tint: [1, 0.55, 0.22] }); fires.push(...stationLights(plan.platform.y));
  for (const i of plan.items) if (i.name === 'scarecrow-pole') { const { x, z } = CANDLE(i); fires.push({ x: x + i.fx * 0.25, y: terrain.height(x, z) + 0.62, z: z + i.fz * 0.25, power: 1.5, tint: [1, 0.56, 0.22] }); }
  if (carousel) for (let k = 0; k < 4; k++) fires.push({ x: carousel.item.x + 3.9 * Math.cos(k * 1.571 + 0.4), y: carousel.item.y + 3.7, z: carousel.item.z + 3.9 * Math.sin(k * 1.571 + 0.4), power: 3.4, tint: [1, 0.55, 0.22] }); const headlamp = { x: 0, y: -50, z: 9999, power: 5, tint: [0.62, 0.86, 1] }, cab = { x: 0, y: -50, z: 9999, power: 3, tint: [0.4, 1, 0.75] }; fires.push(headlamp, cab);
  owls.onCall = (o) => haunting.hoot(o); crows.onRustle = (o, d) => haunting.rustle(o, d); crows.onNotice = (o, d) => haunting.notice(o, d); train.onDue = () => haunting.due(); train.onNear = () => haunting.sing(LINE.wrap(train.at + 70)); train.onCall = () => haunting.whistle(0, 1, train.at); train.onBeat = (z) => haunting.chuff(z); train.onThrough = () => haunting.through();
  const wearer = SAVED ? null : crows.list.find((q) => q.look === WEARER.look && q.field === 'butts'); /* the scarecrow with the hat */ grounds.life = { carousel, owls, crows, birds, train, raptors }; birds.onCaw = (c) => haunting.caw(c);
  // the ending: the door in the lake, the bell, the ferry and the Red Room (`purse` and `quest` say when)
  const purse = new Purse(lent({ tokens: 2, coins: 1, reds: TRYING === 'journey' ? 1 : 0 })), ending = new Ending({ lake: terrain.lake, decks: town.decks, quest, purse, beast }), endingSounds = new EndingSounds(sound), finale = new EndingView(ending, lake, arms, endingSounds); scene.add(finale.group); fires.push(...Object.values(finale.fires)); deep.clear = [{ ...ending.at.door, r: 17 }, { ...ending.at.dock, r: 13 }];
  const redRoom = new RedRoom(pubMats, ending.at.door); scene.add(redRoom.group); roomSolids(physics, ending.at, STANDS);
  // the big top, once the finds have been collected: another way into the same room (world/way.js)
  const bigTop = new Way({ at: { ...GREEN, y: terrain.height(GREEN.x, GREEN.z) }, room: ending.at.door, due: () => false, near: 'The curtains of the big top are open. Go in.', far: 'A circus has come to the Onion Fayre. Follow the striped tent on your map.' }), bigTopView = new BigTopView(bigTop), townSounds = new TownSounds(sound); scene.add(bigTopView.group); fires.push(...bigTopView.fires);
  // the end-game doorway, once there is nothing left to find or solve: a third way in, somewhere in the streets (world/doorway.js)
  const doorway = new Doorway({ room: ending.at.door, due: () => false }), doorwayView = new DoorwayView(doorway); scene.add(doorwayView.group); fires.push(...doorwayView.fires); doorway.choose = (from) => pickDoorway(begins, physics, terrain, from);
  // the eagle at the birds of prey centre and the train that stops, for ten finds and puzzles left to do (world/birds.js)
  const roost = new Roost({ train }), eagleView = new EagleView(roost, terrain); scene.add(eagleView.group); fires.push(...eagleView.fires);
  // the bell, the conductor and the last train, for every find and a red token (world/journey.js)
  const journey = new Journey({ train, due: () => false }), conductor = new ConductorView(journey); scene.add(conductor.group); fires.push(...conductor.fires);
  const hatFire = { x: 0, y: -50, z: 9999, power: 1.6, tint: [0.3, 1, 0.5] }; fires.push(hatFire);
  let seek = null; for (const f of fires) Object.assign(f, { colour: new THREE.Color(...(f.tint || [1, 0.62, 0.3])), seed: (f.x * 7.3 + f.z * 3.1) % 50, reach: 13, weight: 1, base: f.power });
  let shade = 3; const moods = new Moods(data); let mood = {}, sinceMood = 1;
  let room = null, mist = 1; const found = new Set(foundBefore()), rooms = [...new Map(physics.rooms.filter((r) => !r.puzzle).slice().reverse().map((r) => [r.name, { name: r.name, x: r.x, z: r.z }])).values()]; // the rooms you have been in, this visit or an earlier one
  const surface = () => (room?.name === "St Mary's Church" ? 'stone' : /Butcher|Tallow/.test(room?.name) ? 'stone' : player.pos.y > terrain.height(player.pos.x, player.pos.z) + 0.25 ? 'wood' : !room && wx.lie > 0.45 ? 'snow' : 'stone'); player.onStep = () => sound.step(surface(), true);
  let ascent = null, lifted = -1, music = null, birdsong = null, people = null, nextCheer = 0, over = false; const WHITE = 1.7, NIGHT = /^(birds|journey)$/; // the last scene, once there is one; how long the light has had you; its music and its other sounds
  let wide = 68; const resize = () => { const r = Math.min(Math.max(devicePixelRatio, Q.least || 0), Q.ratio) * scaleK; renderer.setPixelRatio(1); renderer.setSize(Math.round(innerWidth * r), Math.round(innerHeight * r), false); camera.aspect = innerWidth / innerHeight; camera.fov = wide = innerWidth < innerHeight ? 82 : 68; camera.updateProjectionMatrix(); post.setSize(Math.round(innerWidth * r), Math.round(innerHeight * r)); }; addEventListener('resize', resize); resize();
  // some embedded pages refuse to capture the mouse: dragging works there instead
  const noLock = () => { if (player.enabled) ui.note('Hold the mouse button and drag to look around.'); };
  /** Nothing found, won or begun yet: going out from here is a new game, which begins with the film. `watched`: it has been shown for this one. */
  const fresh = () => SCENE === 'opening' || !SAVED && !quest.open && !found.size && !collection.size && !purse.tokens && !purse.coins && !purse.reds, noFilm = params.has('test') && !params.has('film'); let watched = false;
  const lockMouse = () => { try { canvas.requestPointerLock()?.catch?.(noLock); } catch { noLock(); } };
  // the cut scenes made beforehand, laid over the game's own. The opening is one too, and ends where you begin: `landed`
  const reels = new Reels({ base: BASE, host: document.querySelector('#reel'), how: () => ({ quality: level, coarse: matchMedia('(pointer: coarse)').matches }) }), OPENING = 'opening', unmoving = () => matchMedia('(prefers-reduced-motion: reduce)').matches; let landed = false;
  addEventListener('visibilitychange', () => reels.hold(document.hidden));
  counter.allow(saved.count);
  ui.on({
    totals: () => counter.totals(),
    fresh, enter: () => { if (title?.on && fresh() && !watched && !noFilm) return showFilm(true); counter.begin('games'); sound.start(); player.enabled = true; if (ascent?.filmed) reels.hold(false); if (!player.touch) lockMouse(); if (landed) { landed = false; arrive(1); reels.melt(2.6); } else if (title?.on && ALONE && !SAVED && SCENE !== 'opening') { if (SCENE) return void showScene(SCENE); arrive(1); intoLight(ALONE); } else if (title?.on) { player.held = true; ui.meeting(true); title.enter(matchMedia('(prefers-reduced-motion: reduce)').matches); if (SCENE || (!TRYING && !SAVED)) opening.begin(); } else playing = true; },
    leave: () => { opening.stop(); if (ascent?.filmed) reels.hold(true); if (ascent?.on || lifted >= 0) sound.ctx?.suspend(); if (title?.on || arriving < 1) arrive(1); player.enabled = false; player.keys.clear(); if (document.pointerLockElement) document.exitPointerLock(); },
    settings: (s) => { counter.allow(s.count); sound.setVolume(s.volume, s.music); menuMusic.set(s.volume, s.music); calm = s.calm; player.sensitivity = s.sensitivity; thumbs(s); brighten(s.brightness); }, quality: () => afresh(TRYING, ['q']),
    progress: () => ({ places: found.size, finds: collection.size, tokens: purse.tokens, coins: purse.coins, reds: purse.reds, solved: quest.solved.size }), collection: () => showCollection(), reading: (on) => { sound.game(on, 0); menuMusic.duck(on); }, /* the town holds its breath while the old document is read out */ again: () => { sound.start(); startOver().catch((e) => { console.error(e); location.reload(); }); },
  });
  function thumbs({ flip, swap, steer }) { player.steer = steer; player.flip = flip; player.swap = swap; document.body.classList.toggle('swapped', swap); } // whether the joystick turns you, which way a drag does, and which side the joystick is on
  player.sensitivity = saved.sensitivity; thumbs(saved); player.stick.onPush = ({ held }) => { if (held) foldMap(); };
  /** Out in the sunshine, or in one of the rooms it comes into: not the pubs, the lobbies and the Beast's close-up, which keep lights of their own. */
  function sunny() { return SAVED && !pub && !meeting.face; }
  let glow = 1, bright = saved.brightness ?? 1; function brighten(k = bright) { bright = k; post.final.uniforms.uExposure.value = (ascent?.on && ascent.exposure ? ascent.exposure : ascent?.on || sunny() ? SAVED ? 1.9 * glow : 1.55 : 4.4) * k; }
  if (!SAVED) brighten();
  addEventListener('keydown', (e) => { if (!player.enabled || e.repeat || foodFight.on) return; if (e.code === 'KeyM') map.toggle(); if (e.code === 'KeyC') showCollection(); });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && player.enabled && !player.touch && !game && below.state !== 'asking' && !meeting.asks) ui.pause(); });
  canvas.addEventListener('pointerdown', () => { if (playing && player.enabled && !player.touch && !game && !meeting.asks && !document.pointerLockElement) lockMouse(); });

  // look at something and press the space bar
  const actions = new Actions((a, b) => physics.lineOfSight(a, b), lent({ has: /^[fbj]/.test(TRYING) ? town.finds.slice(0, { fair: NEEDED, journey: EVERY }[TRYING] ?? FULL).map((f) => `find-${f.id}`) : SCENE === 'death-hat' ? [HAT] : [], done: [] })); let game = null; actions.onSay = ui.note; actions.onChange = (a, says) => { player.near = !!a; ui.act(says); };
  const act = () => { if (playing && player.enabled && !player.held && !game && !foodFight.on) actions.press(); }; ui.onAct(act); addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat && !e.target.closest?.('input,select,button')) act(); });

  // what can be worn: the eye and the boots, hidden in their shops, and the hat that only the eye can tell from any other
  const wear = new Wearables(actions), wearView = new WearView({ wear, shops, wearer, fire: hatFire, scene, base: BASE, weather: (m) => grounds.weather(m) }), storm = new Storm(scene, sound);
  { const put = (id, name, says) => { const h = HIDDEN[name]; actions.add({ id, at: () => shops.at(h.shop, { at: [h.at[0], h.at[1] + h.aim, h.at[2]] }), size: 0.24, reach: 1.9, when: () => doors.inside?.id === h.shop && !!wearView.made[name], gives: id, once: true, does: { eye: 'Take the green glass eye', boots: 'Put on the dusty boots' }[name], says, run: () => sound.ctx && sound.close(() => sound.chime(1)) }); };
    put(EYE, 'eye', 'It is cold, and then it is not. You can see further now, and one or two things that nobody else can.'); put(BOOTS, 'boots', 'These ones were waiting for you. You are quicker on your feet.');
    if (wearer) actions.add({ id: HAT, at: () => wearView.hatAt, size: 0.35, reach: 1.9, when: () => wear.eye && !!wearView.made.hat, gives: HAT, once: true, does: 'Take the glowing hat', says: 'It fits. High up, something turns away. No bird of prey will touch you now.', run: () => sound.chime(1) }); }

  // the hidden finds: space adds one to the collection, and C shows what is in it while the town waits
  const collection = new Collection(town.finds, actions, { eye: () => ({ x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: player.yaw, pitch: player.pitch }), there: (id) => !!seek?.has(id), added: (f, { size: n, finds: all }) => { sound.chime(1); storm.begin(answer(n, all.length), calm); tally(); const name = spoken(f), what = name[0].toUpperCase() + name.slice(1); ui.note(n === all.length ? `${what}. That is ${n}, and there are no more.` : n > FULL ? `${what}. You have found ${n}.` : n === FULL ? `${what}. That is ${n}.${quest.all ? '' : ' Something stirs at the birds of prey centre.'}` : n === NEEDED && !quest.all ? `${what}. That is ${n}, and ${n} is enough. But ${FULL}, with every puzzle solved, would be better still.` : `${what}. That is ${n}.${n > 1 ? '' : player.touch ? ' See your collection in the menu.' : ' Press C to see your collection.'}`, n === NEEDED || n === FULL ? 7 : undefined); } });
  /** Which of the endings is open now, or ''. */
  const open = () => winning({ puzzles: quest.all, finds: collection.size, reds: purse.reds, ended: quest.saved, past: quest.past }); journey.due = () => open() === 'journey' && roost.state === 'sleep'; ending.due = () => open() === 'lake'; ending.reset(); bigTop.due = () => open() === 'fair'; doorway.due = () => open() === 'full'; roost.due = () => open() === 'birds'; if (!TRYING) roost.reset();
  const tally = () => ui.collected(collection.size); tally();
  const showCollection = () => {
    const out = playing && player.enabled; if (game || meeting.on || (player.enabled && (!playing || player.held))) return;
    if (out) { game = {}; player.held = true; player.keys.clear(); player.vel.set(0, 0, 0); actions.look(null); if (document.pointerLockElement) document.exitPointerLock(); }
    ui.collection(collection.finds, (id) => collection.has(id), `${BASE}finds/`, wear.worn, () => { if (!out) return; game = null; player.keys.clear(); player.held = false; last = performance.now(); if (player.enabled && !player.touch) lockMouse(); });
  };

  // the five puzzles. The four at a table have the whole screen, like the arcade machines; the maze is walked, and only stops while you are asked if you mean to quit
  const freeze = (on) => { if (on) { game = {}; player.held = true; player.keys.clear(); player.vel.set(0, 0, 0); actions.look(null); if (document.pointerLockElement) document.exitPointerLock(); } else { game = null; player.keys.clear(); player.held = false; last = performance.now(); if (player.enabled && !player.touch) lockMouse(); } };
  /** Put the player down somewhere else in town, { x, z, yaw }, once it has been built there. */
  const travel = async (to) => { repaint(to.x, to.z); stream.update(to.x, to.z); for (let k = 0; stream.work(30) && k < 400; k++) await new Promise((q) => setTimeout(q)); player.place(to.x, to.z, to.yaw, 0.04, to.y); cull(to.x, to.z); recentre(to.x, to.z); };
  const trials = new Trials({ count: (...a) => counter.tried(...a), quest, halls, view: hallView, player, ui, sound, freeze, load: async () => (await import('./puzzles/index.js')).openPuzzle, stage: (on) => { sound.game(on); freeze(on); return ui.arcade(on); }, settings: () => ({ ctx: sound.ctx, out: sound.cabinet, base: BASE, calm, quality: level }),
    away: (p) => travel(pickStart(begins, physics, terrain, Math.random, halls.ways[p.id])) });
  ui.onQuit(() => trials.quit()); addEventListener('keydown', (e) => { if (!trials.now || trials.asking || e.repeat || !player.enabled) return; if (e.code === 'KeyQ' || (e.code === 'Escape' && trials.now.game)) { e.preventDefault(); e.stopPropagation(); trials.quit(); } }, true);
  for (const p of PUZZLES) { const o = halls.origin(p); actions.add({ id: `puzzle-${p.id}`, at: { x: o.x, y: o.y + 1.25, z: o.z - LOBBY.size + 0.1 }, size: 0.75, reach: 1.7, when: () => halls.at === p && !halls.maze && !halls.going, does: () => (quest.solved.has(p.id) ? 'Play the puzzle again' : 'Enter the puzzle'), run: () => trials.enter() }); }
  const blooms = () => PUZZLES.filter((p) => quest.solved.has(p.id) && p.id !== trials.blooming).map((p) => ({ x: ways[p.id].x, z: ways[p.id].z, flower: p.flower, place: p.place }));

  // the arcade machines: the game has the whole screen, and the town waits, until Escape
  const leaveGame = () => { game = null; ui.arcade(false); sound.game(false); player.keys.clear(); player.held = false; last = performance.now(); if (player.enabled && !player.touch) lockMouse(); if (slot.dropped) { slot.dropped = slot.won = false; behold(); return; } if (slot.won) { slot.won = false; ui.note(purse.coins === 1 ? 'You have a gold coin. Keep it safe.' : `You have ${purse.coins} gold coins. Keep them safe.`); } };
  const slot = { left: () => purse.tokens, pay: () => purse.spend('tokens'), prize: () => { purse.add('coins'); slot.won = true; }, red: () => { purse.add('reds'); slot.dropped = true; keepsake.ready().catch(() => {}); setTimeout(() => game?.close?.(), 1300); } }; purse.onChange = ui.purse; ui.purse(purse);
  // something odd has dropped out of a fruit machine: a close look at it, with the town waiting
  const keepsake = new Keepsake(renderer, BASE, { low: level === 'low', calm: calm || matchMedia('(prefers-reduced-motion: reduce)').matches }), behold = () => {
    const mine = 'You have a red token. Nothing in town seems to take it. Keep it safe.'; freeze(true); keepsake.ready().then(() => { hush(); keepsake.begin(); ui.meeting(true); sound.music?.duck?.(true); waltz(sound); narration.begin('token'); }).catch((e) => { console.error(e); freeze(false); ui.note(mine, 7); });
    keepsake.onEnd = () => { if (SCENE) return void goBack(); narration.stop(0.3); sound.music?.duck?.(false); ui.meeting(false); brighten(); freeze(false); ui.note(mine, 7); };
  };
  { const on = (e) => { if (!keepsake.on || !playing) return; if (e.type === 'keydown' && !/^(Space|Enter|Escape)$/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && keepsake.free) keepsake.end(); }; addEventListener('keydown', on, true); addEventListener('pointerdown', on, true); }
  const playGame = (id, fruit = false) => { if (!purse.tokens) return ui.note('It wants a game token. They are the little gold dots on your map.'); player.held = true; player.keys.clear(); player.vel.set(0, 0, 0); actions.look(null); sound.game(true); const host = ui.arcade(true); game = {}; if (document.pointerLockElement) document.exitPointerLock(); try { game = openArcade(id, { fruit, slot, host, ctx: sound.ctx, out: sound.cabinet, onExit: leaveGame }); } catch (e) { console.error(e); leaveGame(); ui.note('This machine is out of order.'); } };
  for (const [all, names, fruit] of [[machines.all, TITLES, false], [machines.fruits, FRUIT, true]]) for (const m of Object.values(all)) actions.add({ id: `${m.kind}-${m.id}`, at: m.screen, size: fruit ? 0.42 : 0.55, reach: 1.7, when: () => doors.inside?.id === m.id && !!m.far, does: `Play ${names[m.id]}, one token`, run: () => playGame(m.id, fruit) });

  // game tokens lie about the town: walk over one to pick it up, and after a while there is another somewhere else
  const spots = scatter({ terrain, town, physics }), taken = new Set(), tokens = new Pickups({ spots, count: 30, back: 90, taken }), brass = new Tokens(tokens); scene.add(brass.mesh); unseen.push(brass.mesh); const dots = [{ items: tokens.items, colour: '#ffcf4a' }, { items: [], colour: '#ff4a3a', big: true }, { items: [], sign: 'bell', big: true }, { items: [], sign: 'tent', big: true, pulse: true }, { items: [], colour: '#7fd0ff', near: true }, { items: [], sign: 'eagle', big: true }, { items: [], sign: 'train', big: true, pulse: true }, { items: [], sign: 'here', big: true, pulse: true }];
  const [ENGINE] = [LINE.put(0, HALT - 1.2)].map(([x, z]) => ({ x, z })); // the front of the train, where it waits
  const gather = (dt) => { tokens.update(dt, player.pos); dots[0].items = tokens.items; dots[1].items = ending.lift ? [ending.at.door] : doorway.calling ? [doorway.at] : []; dots[2].items = ending.calling || ending.show ? [ending.at.bell] : []; dots[2].pulse = ending.calling; dots[3].items = bigTop.calling ? [GREEN] : []; dots[5].items = roost.lift ? [EAGLE] : []; dots[6].items = roost.lost ? [ENGINE] : []; if (journey.up) { dots[2].items = [spot('bell')]; dots[2].pulse = journey.rings; } const t = !room && tokens.near(player.pos, 0.85); if (!t || !tokens.take(t)) return; purse.add('tokens'); sound.chime(1); ui.note(purse.tokens === 1 ? 'A game token. The machines in the pubs take them.' : `${purse.tokens} game tokens.`); };

  // life: it ebbs away with time, green onions about the town give some back, red ones are poison, scarecrows drink it and birds of prey strike (the numbers are in life.js)
  const clearing = spots.filter((s) => s.room >= 1.5); // red ones only where there is room to walk round them
  const onions = { red: new Pickups({ spots: clearing, count: either(OUT.red, 0), back: 60, away: 45, taken }), green: new Pickups({ spots, count: either(OUT.green, 0), back: 75, away: 45, taken }) }, life = new Life(lent({ told: [] })), onionView = new OnionsView(onions, BASE, { renderer, scene, camera, anisotropy: aniso }); let drinking = false;
  const LESSON = { ebb: 'Newent is draining the life out of you, a little every minute you are out of doors. Green onions give some back, and the Beast gives it all.', get red() { return `Red onions are poison. Each one takes ${-RULES.red} life.`; }, get green() { return `Green onions give you ${RULES.green} life.`; }, scarecrow: 'The scarecrow is drinking your life. Get away from it.', get raptor() { return `That cry means a dive. Dodge it, or it takes ${-RULES.raptor} life.`; } }, ENDS = { ebb: 'Newent drained the last of your life.', red: 'A poisonous red onion took the last of your life.', scarecrow: 'A scarecrow drank the last of your life.', raptor: 'A bird of prey took the last of your life.' };
  const freshOnions = (pos) => { for (const k of Object.values(onions)) k.clear(pos, 12); }; freshOnions(HOME); ui.life(life.shown);
  life.onTake = (o, kind) => { onionView.burst(o, kind); kind === 'red' ? sound.sting() : sound.heal(); if (life.first(kind)) ui.note(LESSON[kind]); };
  // your life runs out: you are taken under the ground (fx/taken.js), and only then does the screen say so
  const sunk = new Taken(renderer, BASE, { low: level === 'low', calm: calm || matchMedia('(prefers-reduced-motion: reduce)').matches }), behind = new Behind(renderer, BASE, { low: level === 'low', calm: calm || matchMedia('(prefers-reduced-motion: reduce)').matches });
  let claimed = sunk; const takeMe = (how, by = sunk) => {
    claimed = by; const noises = by === behind ? BEHIND_SOUNDS : TAKEN_SOUNDS; freeze(true); hushed(); const late = new Promise((_, no) => { setTimeout(() => no(new Error('too slow')), 4000); }), over = () => { if (SCENE) return void goBack(); ui.meeting(false); ui.caption(''); game = null; player.held = false; sound.music?.duck?.(false); brighten(); ui.over(how); };
    claimed.onMoment = (k) => { if (k === 'hat') ui.caption('My hat!'); if (!sound.ctx) { if (k === 'words') ui.caption('You are mine!'); return; } if (k === 'hat') sound.tell(hatUrl).catch((e) => console.warn('No voice:', e)); if (noises[k]) sound.close(() => noises[k](sound)); if (k === 'words') { ui.caption('You are mine!'); sound.tell(mineUrl).catch((e) => console.warn('No voice:', e)); } };
    claimed.onEnd = over; Promise.race([claimed.ready(wear.hat), late]).then(() => { hush(); claimed.begin(wear.hat); ui.meeting(true); sound.music?.duck?.(true); }).catch((e) => { console.warn('Straight to the end:', e); over(); });
  };
  { const on = (e) => { if (!claimed.on || !playing) return; if (e.type === 'keydown' && !/^(Space|Enter|Escape)$/.test(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat && claimed.free) claimed.end(); }; addEventListener('keydown', on, true); addEventListener('pointerdown', on, true); }
  // stand at the glass and look at yourself for a whole minute, touching nothing, and somebody comes to look with you (fx/behind.js)
  const gaze = { t: 0, x: 0, z: 0, yaw: 0, pitch: 0 }; for (const e of ['keydown', 'pointerdown', 'wheel', 'touchstart']) addEventListener(e, () => { gaze.t = 0; }, { passive: true, capture: true });
  const stare = (dt) => {
    const p = player, still = Math.hypot(p.pos.x - gaze.x, p.pos.z - gaze.z) < 0.004 && Math.abs(p.yaw - gaze.yaw) < 0.002 && Math.abs(p.pitch - gaze.pitch) < 0.002; Object.assign(gaze, { x: p.pos.x, z: p.pos.z, yaw: p.yaw, pitch: p.pitch });
    if (!still || globe.near > 2.2 || !p.enabled || !globe.faced(p)) { gaze.t = 0; return; } const was = gaze.t; gaze.t += dt; if (was < 20 && gaze.t >= 20) behind.ready().catch(() => {}); if (was < 48 && gaze.t >= 48 && sound.ctx) sound.slide('sine', 38, 44, 0.16, 9, 0, 0, 3);
    if (gaze.t > STARE) { gaze.t = 0; sound.over(); takeMe('You looked at yourself for too long, and somebody looked back.', behind); }
  };
  life.onChange = (n, by, cause) => { ui.life(n, by); if (n && n <= 45) sunk.ready(wear.hat).catch(() => {}); if (cause === 'ebb' && n && life.first('ebb')) ui.note(LESSON.ebb); }; life.onGive = () => ui.gave(); life.onOver = (cause) => { ui.drain((drinking = false)); sound.over(); takeMe(ENDS[cause] || 'Your life has run out.'); };
  raptors.onCry = (q, dive) => { haunting.cry(q, dive); if (dive && life.first('raptor')) ui.note(LESSON.raptor); }; raptors.onMiss = (q) => haunting.swoop(q, false);
  raptors.onStrike = (q) => { haunting.swoop(q, true); raptors.shed?.(q); sound.sting(); life.add(RULES.raptor, 'raptor'); };
  /** One moment of it, while you are out and about. */
  const sheltered = () => SAVED || !!room || !!doors.inside || !!halls.at || !!trials.now || ending.inRoom || bigTop.inRoom || doorway.inRoom || !!player.seat || lifted >= 0; // where time costs nothing: every building, the puzzle rooms and the maze, and from the ferry on
  let shimmers = false; const live = (dt) => {
    if (SAVED) return; // there is no such thing as losing life in the saved town
    const ebbing = !sheltered(); if (ebbing) life.ebb(dt); if (ebbing !== shimmers) ui.ebb((shimmers = ebbing)); if (life.over) return;
    if (!room && fade < 0.3) life.update(dt, player.pos, either(crows.list, NOBODY), onions); const now = !room && life.drained && !life.over; if (now !== drinking) { ui.drain((drinking = now)); if (now && life.first('scarecrow')) ui.note(LESSON.scarecrow); }
    sound.drain(now, life.now, dt); for (const k of Object.values(onions)) k.update(dt, player.pos);
  };

  // teleporting: five tokens, one more each time, and you are anywhere on the map you like. Not out of a puzzle, off the ferry or out of the Red Room
  const landing = new Landing({ terrain, physics, town }), atWill = () => playing && player.enabled && !player.held && !player.seat && !game && !meeting.on && !life.over && arriving >= 1 && lifted < 0 && !trials.now && !halls.maze && !halls.going && !doors.going && !ending.inRoom && !bigTop.inRoom && !doorway.inRoom;
  const fillMap = (m, dt) => { const at = halls.at ? ways[halls.at.id] : doors.inside || player.pos; dots[4].items = collection.near(at, wear.sees); if (playing && player.enabled && wear.fresh(dots[4].items, collection.left, at)) sound.ping(); m.update(dt, at.x, at.z, player.yaw, him.ready && beast.about ? beast.pos : null, rooms.filter((r) => found.has(r.name)), collection.got, dots, blooms()); };
  const whereabouts = (x, z) => streetAt(x, z) || (terrain.lake.signed(x, z) < 15 ? 'Newent Lake' : 'Newent');
  const teleport = bindTeleport({ map, draw: (m) => fillMap(m, 1), find: (x, z) => landing.near(x, z), name: whereabouts, from: () => (halls.at ? ways[halls.at.id] : doors.inside || player.pos) });
  const warp = new Warp(brass.mesh, post.final.uniforms); scene.add(warp.group); unseen.push(warp.group);
  const jump = () => {
    const price = fare(purse.jumps); if (!atWill()) return; if (purse.tokens < price) return ui.note(`Teleporting takes ${price} game tokens now. You have ${purse.tokens || 'none'}.`);
    freeze(true); teleport.open(price, purse.tokens, player.touch, (to) => {
      freeze(false); if (!to) return; player.held = true; purse.jumps++; purse.spend('tokens', price); foldMap(); ui.note(''); ui.warping(true); sound.warp('out', price);
      warp.begin({ price, gentle: calm || matchMedia('(prefers-reduced-motion: reduce)').matches,
        move: async () => { sound.warp('through'); doors.reset(); halls.reset(); if (pub) stand(null); room = null; await travel({ ...to, yaw: landing.facing(to) }); for (const k of Object.values(onions)) k.clear(to, 3); /* never straight onto a poisonous one */ },
        land: () => { sound.warp('in'); ui.warping(false); ui.note(`${whereabouts(to.x, to.z)}. ${purse.tokens ? `You have ${purse.tokens} game ${purse.tokens === 1 ? 'token' : 'tokens'} left` : 'That was the last of your tokens'}, and the next jump takes ${fare(purse.jumps)}.`, 6); },
        done: () => { player.held = false; player.keys.clear(); camera.fov = wide; camera.updateProjectionMatrix(); } });
    });
  };
  ui.onJump(jump); addEventListener('keydown', (e) => { if (e.code === 'KeyT' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) jump(); });

  for (const s of Object.values(shops.all)) { for (const a of [s.fit.act, ...(s.fit.more || [])]) if (a && a.name !== 'gates') actions.add({ id: `shop-${s.id}${a.name ? `-${a.name}` : ''}`, at: () => shops.at(s.id, a), size: a.size, reach: 1.9, when: () => doors.inside?.id === s.id, does: a.does, says: a.says, run: () => { if (a.opens) s.movers.toggle(a.opens); if (sound.ctx) sound.close(() => (a.sound === 'rumble' ? sound.burst(sound.brown, 'lowpass', 140, 40, 1.4, 2.6, 0, 0.5) : a.sound === 'tick' ? [...Array(14).keys()].forEach((i) => sound.tick(i % 3, i * 0.11))  : sound.creak(0.05))); } }); }
  // little things to touch, which change nothing: a jar whose leaves dance, a crocodile that purrs (world/touches.js)
  // the people in the pubs and the club who have something to tell you: clues.js has the rules, world/clues.js the words
  clues = new Clues({ beast: () => quest.open, past: (about) => ({ eye: () => wear.eye, boots: () => wear.boots, hat: () => wear.hat, doors: () => actions.done.has(BELOW), grave: () => below.known, train: () => seen.list.includes('journey'), beast: () => quest.open, five: () => collection.size >= 5, ten: () => collection.size >= 10, eleven: () => !collection.left.length, any: () => false, fact: () => false })[about]?.() ?? (quest.solved.has(about) || collection.has(about)) });
  const marks = new Marks(scene), headOf = (room, id) => (room === 'glam' ? clubbers.head(Number(id)) : patrons.head(room, id));
  /** Who is speaking to you: their words on the screen until they are done, and their lips moving. */
  hushed = () => { if (!telling) return; telling = null; patrons.speaks = null; ui.caption(''); sound.hush(); sound.music?.duck?.(false); };
  talk = (T, dt) => {
    clues.update(dt); if (clues.venue !== (doors.inside && speakers[doors.inside.id] ? doors.inside.id : null)) { hushed(); clues.enter(doors.inside?.id); }
    marks.update(clues.marks.map((m) => ({ kind: m.kind, at: headOf(clues.venue, m.id) })).filter((m) => m.at), T, dt);
    if (telling) { telling.t += dt; const t = telling.t - telling.lead; patrons.speaks = { id: telling.id, k: t > 0 && telling.t < telling.long ? Math.max(0, 0.45 + 0.4 * Math.sin(t * 17) + 0.3 * Math.sin(t * 7.3)) : 0 }; if (telling.t > telling.long + 1.6) hushed(); }
  };
  const lengths = fetch(`${BASE}sounds/clues/clues.json`).then((r) => r.json()).catch(() => ({}));
  for (const [room, all] of Object.entries(speakers)) for (const id of Object.keys(all)) {
    const at = () => (doors.inside?.id === room && clues.mark(id) ? headOf(room, id) : null);
    actions.add({ id: `ask-${room}-${id}`, at, size: 0.5, reach: 2.6, kept: false, does: () => `Ask about ${KINDS[clues.mark(id)?.kind]?.for}`, run: async () => {
      const c = clues.ask(id); if (!c) return; hushed(); const mine = (telling = { id, t: -1e9, lead: 0, long: 0 }), [lead, long] = (await lengths)[c.id]?.[c.voice] ?? [0, c.says.length * 0.07]; if (telling !== mine) return;
      sound.music?.duck?.(true); await sound.tell(`${BASE}sounds/clues/${c.id}-${c.voice}.mp3`, c.rate).catch((e) => console.warn('No voice:', e)); if (telling !== mine) return; Object.assign(mine, { t: 0, lead: lead / c.rate, long: long / c.rate }); ui.caption(c.says); } });
  }
  trifles = new TouchView(scene);
  for (const [id, list] of Object.entries(TOUCHES)) { const d = doors.list.find((q) => q.id === id); list.forEach((o, i) => { const put = ([x, y, z]) => ({ x: d.x + x, y: d.y + y, z: d.z + z }), at = put(o.at); actions.add({ id: `touch-${id}-${i}`, at, size: o.size, reach: 1.9, does: o.does, says: o.says, kept: false, when: () => doors.inside === d, run: () => {
    if (o.fx) trifles.begin(o.fx, o.from ? put(o.from) : at, camera.position, o.from ? d.y : player.pos.y); if (o.stir) shops.all[id]?.movers?.stir(o.stir); if (o.lamps) pubLight.wink(o.lamps); if (sound.ctx && o.sound) sound.close(() => TOUCH_SOUNDS[o.sound](sound)); } }); }); }
  // Newent Kebab House: one order, taken at the counter, and what may come of it
  const kebabSound = (id) => `${BASE}sounds/kebab/${id}.mp3`, kebabHouse = new KebabHouse({ store: lent({}), ready: () => !SAVED && quest.open && collection.size > 0 }); street2.kebab.shut = () => !kebabHouse.open(); let ordering = false, nextNom = 2; const nomTake = {};
  // the Food Fight, on the other side of that door: a hall, a picture and sounds of its own (src/foodfight). Afterwards you are in the street, and the shop is shut
  const foodFight = new FoodFight({ player, post, sound, ui, base: BASE, freeze, low: level === 'low', onEnd: (how, seconds) => {
    counter.tried('food', how, seconds); kebabHouse.leave(); wound.reset(); const { x, z, nx, nz } = kebabDoor(); doors.reset(); room = null; stand(null); travel({ x: x + nx * 1.6, z: z + nz * 1.6, yaw: Math.atan2(nx, nz) }).catch(console.error); life.add(RULES.most, 'food'); fade = 1; fadeTo = 0; last = performance.now(); ui.note(how === 'won' ? 'You won the Food Fight! The shop is dark. Nobody will ever believe you.' : how === 'lost' ? 'The kebab shop is shut. You are full of cake, and nobody will ever believe you.' : 'The kebab shop is shut. You feel strangely well fed.', 8);
  } });
  /** He says one of his lines: heard, written, and his lips move. Resolves when he has done. */
  const heSays = async (id) => { const long = (await (nomTake.long ??= fetch(`${BASE}sounds/kebab/voices.json`).then((r) => r.json()).catch(() => ({}))))[id] ?? 2.5; hushed(); const mine = (telling = { id: 'attendant', t: -1e9, lead: 0, long: 0 }); sound.music?.duck?.(true); await sound.tell(kebabSound(id)).catch((e) => console.warn('No voice:', e)); if (telling !== mine) return; Object.assign(mine, { t: 0, long }); if (!kebabHouse.on) ui.note('', 0); ui.caption(SAYS[id]); await new Promise((f) => setTimeout(f, long * 1000 + 250)); };
  const handOver = async (line) => { kebabHouse.serve('fed'); life.add(RULES.most, 'food'); sound.heal(true); freeze(false); ordering = false; await heSays(line); };
  /** No salad. The scene that follows is one of the game's own: you are held, and the camera goes where world/kebab.js says (`kebabs`, below). */
  const contend = () => { wound.reset(); yourBack.ready(); kebabHouse.serve('contender'); player.held = true; player.keys.clear(); player.vel.set(0, 0, 0); player.place(kebabRoom.x + STAND.x, kebabRoom.z + STAND.z, 0, 0, kebabRoom.y + 0.2); stepped = 0; askedOn = -9; ui.meeting(true); };
  const order = async () => {
    if (ordering) return; if (kebabHouse.served) return heSays('bye'); ordering = true; freeze(true); yourBack.ready(); await heSays('hello');
    ui.questions(kebabHouse.menu(), async (id) => {
      if (!id) { ordering = false; return freeze(false); } if (id !== 'burger') return handOver('good');
      await heSays('salad'); ui.questions([{ id: 'yes', asks: 'Yes, please' }, { id: 'no', asks: 'No salad' }], async (a) => { if (a !== 'no') return handOver('yes'); freeze(false); ordering = false; contend(); }, 'Salad?');
    }, 'What will it be?');
  };
  let splats = 0, stepped = 0, askedOn = -9; wound.onSplat = (size) => { if (sound.ctx && splats < 5) { splats++; sound.close(() => WOUND_SOUNDS.splat(sound, size)); } };
  kebabHouse.onMoment = (k) => { if (sound.ctx && WOUND_SOUNDS[k]) sound.close(() => WOUND_SOUNDS[k](sound)); if (k === 'no' || k === 'wall' || k === 'go') heSays(k).catch(console.error); if (k === 'breath') foodFight.prepare(); };
  // one press might be a mistake, and this is only ordered once: the second one skips it
  { const on = (e) => { if (!kebabHouse.on || !player.enabled || (e.type === 'keydown' && !/^(Space|Enter)$/.test(e.code)) || e.repeat) return; e.preventDefault(); e.stopImmediatePropagation(); if (kebabHouse.t < 1.5) return; if (kebabHouse.t - askedOn < 4) return kebabHouse.skip(); askedOn = kebabHouse.t; document.body.classList.add('skips'); ui.note(player.touch ? 'Tap again to skip' : 'Press again to skip', 3.5); }; addEventListener('keydown', on, true); canvas.addEventListener('pointerdown', on, true); }
  actions.add({ id: 'kebab-order', at: () => patrons.head('kebab', 'attendant'), size: 0.6, reach: 2.6, kept: false, when: () => doors.inside?.id === 'kebab' && !ordering && !kebabHouse.contender, does: () => (kebabHouse.served ? 'Say good night' : 'Order something to eat'), run: () => order().catch((e) => { console.error(e); ordering = false; ui.questions(); freeze(false); }) });
  /** The scene of the wall, if it is on: the picture, his arm, your back, your footsteps, and at the end of it the Food Fight. */
  const contest = (dt, T) => {
    const k = kebabHouse, { t } = k, on = k.contender && !foodFight.on, late = Math.min(t, WAY.through); if (on) { const v = kebabView(late), at = (p) => [kebabRoom.x + p[0], kebabRoom.y + p[1], kebabRoom.z + p[2]], a = camera.aspect; camera.position.set(...at(v.at)); camera.lookAt(...at(v.to)); camera.fov = a < 1 ? Math.min(86, (Math.atan(0.62 / a) * 360) / Math.PI) : 58; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); if (Math.floor(v.steps) > stepped) { stepped = Math.floor(v.steps); if (sound.ctx) sound.close(() => WOUND_SOUNDS.step(sound, stepped)); } }
    const arm = on ? Math.max(0, Math.min(1, (t - WAY.point) / 0.9, (WAY.cut + 1.5 - t) / 1)) : 0; gesture(patrons.rooms.kebab[0].on?.body, arm * arm * (3 - 2 * arm), T); yourBack.update(T, on, Math.max(0, Math.min(1, (t - WAY.turn + 0.4) / 1)));
    wound.update(dt, T, on ? { cut: k.cut, gape: k.gape, bend: k.bend, poured: t - WAY.flood } : { cut: 0, gape: 0, bend: 0, poured: 0 }, camera.position); if (on && k.through) { hushed(); document.body.classList.remove('skips'); ui.meeting(false); ui.note(''); camera.fov = wide; camera.updateProjectionMatrix(); foodFight.begin(); }
  };
  /** One moment of it: who is open, who is heard from the street, and what is happening to the wall. */
  const kebabs = (dt, T) => {
    const within = doors.inside?.id === 'kebab', lit_ = kebabHouse.open(within), d = Math.hypot(street2.kebab.x - player.pos.x, street2.kebab.z - player.pos.z), buzz = calm || Math.sin(T * 1.7) + Math.sin(T * 4.3) > -1.72 ? 1 : 0.25; kebabGroups.shut.visible = !lit_; kebabGroups.open.visible = lit_; for (const f of kebabLight) { f.off = !lit_; f.power = 2.6 * buzz; }
    if (within) { for (const [i, s] of spits.entries()) s.rotation.y = T * (i ? 0.5 : 0.42); splats = Math.max(0, splats - dt * 14); if (player.enabled) kebabHouse.update(dt); contest(dt, T); }
    else { if (kebabHouse.contender && !foodFight.on) { kebabHouse.leave(); wound.reset(); ui.meeting(false); } if (lit_ && !room && playing && player.enabled && d < 34 && sound.ctx && (nextNom -= dt) < 0) { nextNom = 7 + Math.random() * 6; const id = Math.random() < 0.6 ? 'nom' : 'nom-2'; (nomTake[id] ??= fetch(kebabSound(id)).then((r) => r.arrayBuffer()).then((b) => sound.ctx.decodeAudioData(b))).then((take) => { const c = sound.ctx, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), from = sound.from(street2.kebab.x, street2.kebab.z); s.buffer = take; g.gain.value = 1.5 * from.k; p.pan.value = from.pan; s.connect(g).connect(p).connect(sound.out); s.start(); if (d < 22) { ui.caption(SAYS.nom); setTimeout(() => ui.caption(''), 2200); } }).catch(() => { nomTake[id] = null; }); } }
  };
  // the way down to the catacombs: the red grave, the great doorway, the lift and the choice (below.js)
  const below = new WayBelow({ actions, shops, sound, ui, mats: pubMats, stone: vile, eye: () => wear.eye, where: () => player.pos, physics, renderer, scene, camera, leave: (to) => { location.href = to; }, hold: (on, mouse) => { if (on) { player.held = true; player.keys.clear(); player.vel.set(0, 0, 0); actions.look(null); if (mouse && document.pointerLockElement) document.exitPointerLock(); } else { player.held = false; if (player.enabled && !player.touch) lockMouse(); } } }); below.at = () => doors.inside?.id;
  const flick = (t, s) => { const a = Math.sin(t * 7.1 + s) * Math.sin(t * 3.3 + s * 2) + Math.sin(t * 23.7 + s * 3) * 0.35; const cut = Math.sin(t * 0.37 + s) * Math.sin(t * 0.91 + s * 1.7); return cut > 0.62 ? (a > 0.3 ? 0.5 : 0.04) : 0.86 + a * 0.1; };
  const lampGlow = new THREE.Color(0xffb878), lampCol = new THREE.Color(1, 0.62, 0.30), uL = flurry.u.uLamp.value, uC = flurry.u.uLampCol.value;

  // walking up to the Beast: he fills the screen, says his piece, and is somewhere else by the lake when it clears
  const opening = new Opening(sound, `${BASE}sounds/opening.json`, ui.caption); opening.loading = opening.load(); opening.loading.catch(() => { opening.loading = null; }); // `begin` asks for it again
  const narration = new Narration(sound, `${BASE}sounds/`, ui.caption); if (fresh() && !noFilm) narration.ready('film').catch(() => {}); // `begin` asks again
  // the last scene: into the light, and up. What is in it is in fx/finale.js; its times are in world/finale.js
  /** Church Street as it is once saved, put up beside the ruined one, house by house. `mark` says which is there, by the sunshine. */
  function* raise(mark) {
    if (raise.done) return; raise.done = true; const fresh = mended(() => signAtlas(names, 'sign', 64)), own = { ...mats, sign: fresh.material };
    for (const id of ['church-street-north', 'opposite-apse', 'church-street-south', 'church-street-mid-north', 'george-row', 'church-street-mid-south', 'black-dog', 'church-street-east-north', 'church-street-end']) {
      const t = rows.get(id), b = Object.assign(new Batch(), { small: new Batch() }); if (!t) continue; for (const p of t.plots) { mended(() => house(b, p, fresh)); yield; }
      const large = mended(() => b.build(own)), small = mended(() => b.small.build(own, { castShadow: false })); for (const o of t.stands) mark(o, 1); for (const [o, reach] of [[large], [small, 32]]) { mark(o, 2); o.updateMatrixWorld(true); add(o, t.x, t.z, t.radius, reach); } yield;
    }
    for (const o of rubbish) mark(o, 1);
    for (const { sun: [x, z] } of Object.values(PLACES)) { // the leaves of whatever trees can be seen, which come out in the sunshine
      const near = [...new Map([...town.chunks.values()].flatMap((c) => c.trees).filter((t) => Math.hypot(t[0] - x, t[1] - z) < (level === 'low' ? 60 : 95)).map((t) => [`${t[0]},${t[1]}`, t])).values()]; yield; for (const o of wood.leaves(near)) { mark(o, 2); o.updateMatrixWorld(true); add(o, x, z, 60, 90); } yield;
    }
  }
  /** What the full ending plays with: the town itself (fx/revival.js). */
  const stage = ({ buildings, trees, lamps: lit_ }) => ({ scene, camera, renderer, terrain, post, weather: shared, moon, ambient, heavens, grounds, crows, halls, hallView, stand, raise, moonlight: () => wx.moon, globe: () => ({ terrain, buildings, trees, lamps: lit_, mats }),
    go: (x, z) => stream.update(x, z), settle: (x, z, high) => { for (const o of [him.group, wisps.group, onionView.group, brass.mesh, watcher.roamer, globe.mesh]) if (o) o.visible = false; cull(x, z); while (stream.work(1000)); here.x = NaN; recentre(x, z); if (high) moon.position.set(...high).normalize().multiplyScalar(140).add(moon.target.position); moon.shadow.needsUpdate = true; lit = lamps.filter((l) => l.top !== undefined && Math.hypot(l.x - x, l.z - z) < Q.far); },
    /** The town drawn round somebody who is carried through it at speed. `now`: all of it at once, while nobody can see. */
    ride: (x, z, dt, now = false) => {
      if (now) { ridden = { x: NaN, z: NaN }; train.hidden = true; here.x = NaN; } if (!(Math.hypot(ridden.x - x, ridden.z - z) < 8)) { ridden = { x, z }; cull(x, z); for (const o of [him.group, wisps.group, onionView.group, brass.mesh, watcher.roamer, globe.mesh, arms.group]) o.visible = false; lit = lamps.filter((l) => l.top !== undefined && Math.hypot(l.x - x, l.z - z) < Q.far); }
      if (now) { while (stream.work(1000)); recentre(x, z); } else if (undrawn.length || Math.hypot(here.x - x, here.z - z) > 30) recentre(x, z, true); raptors.update(dt, null); if (eagleView.update(dt, clock, camera.position, Q.far, canvas.height, calm)) moon.shadow.needsUpdate = true;
    },
    /** The train itself, standing with its front at `z`; or, with null, gone from sight because you are on it. */
    show: (z, speed = 0) => { train.hidden = z === null; if (z !== null) Object.assign(train, { at: z, waiting: true, speed }); },
    leave: () => { train.hidden = false; for (const o of [him.group, wisps.group, onionView.group, brass.mesh, globe.mesh, arms.group]) o.visible = true; },
    /** The town by itself for a moment, with nobody in it: snow, clouds, crows and lamps. `dawn`: how much of the night has gone. */
    tick: (dt, dawn, more = []) => {
      const T = (shared.uTime.value = clock), night = 1 - dawn, at = camera.position, sources = [...more]; wx.update(dt); shared.uWet.value = wx.wet; shared.uSnow.value = Math.max(0.6, wx.lie); stream.work(3.5); stream.tick(clock); grounds.update(dt, at, Q.far); owls.update(dt, at); birds.update(dt, at); railway.update(clock, train.hidden);
      heavens.u.uTime.value = T; heavens.u.uCloud.value = wx.cloud * night; heavens.mesh.position.copy(at); post.u.uTime.value = T; post.u.uMoon.value = wx.moon; post.u.uMist.value = 1.15 - 0.2 * wx.snow; mats.moonglass.emissiveIntensity = 0.12 + 0.78 * dawn; booth.intensity = 0;
      for (const l of lit) { l.k = l.glow === 'dead' ? 0 : 0.92 * night; l.bulb?.material.color.setRGB(26 * l.k + 0.6, (l.iron ? 13 : 11) * l.k + 0.6, (l.iron ? 4.6 : 2.2) * l.k + 0.55); if (l.glass) l.glass.material.emissiveIntensity = l.k * 0.55; if (l.k > 0.01) sources.push({ x: l.px, y: l.top - 0.2, z: l.pz, colour: lampGlow, haze: lampCol, reach: 24, power: l.k * (l.iron ? 26 : 42), halo: l.k, weight: 1 }); }
      if (night > 0.01) for (const f of fires) if (!f.room && Math.hypot(f.x - at.x, f.z - at.z) < 60) sources.push({ ...f, power: f.base * 1.4 * night, halo: 0.12 * night }); share(sources, at, pool, uL, uC); candle.intensity = 4.2 * night; for (const i of [6, 7]) uL[i].w = 0;
      flurry.u.uEye.value.copy(at); flurry.u.uMoon.value = wx.moon; flurry.update(wx.snow * Math.max(0, 1 - 1.4 * dawn), T, 2 * Math.tan((camera.fov * Math.PI) / 360) / canvas.height);
    },
    /** The same in one of the lobbies. */
    inside: (dt) => { stream.work(6); pubMats.time.value = clock; hallView.update(dt, camera.position, canvas.height); pubLight.update(clock, calm, uL, uC); post.u.uTime.value = clock; post.u.uMoon.value = 0; post.u.uMist.value = pub.haze; scene.environmentIntensity = 0.12; } });
  const seen = new Seen(TRYING ? '' : quest.ended, TRYING ? { read: () => [], write() {} } : undefined); // the endings ever found here
  let how = 'lake', ridden = null; // which of them it is; where the town was last drawn round, on the train
  /** The scene for each ending, all of them made like `Finale`. */
  const loadEagle = () => eagleView.load(renderer, scene, camera, (m, what) => (/glow|claw/.test(what) ? m : grounds.weather(m) || m), aniso);
  const SCENES = { lake: (o) => new Finale({ ...o, from: ending.at.door }), fair: (o) => new FairFinale({ ...o, items: town.grounds.items, base: BASE }), birds: ({ low, calm: still, ...o }) => new BirdRide({ town: stage(o), view: eagleView, birds: () => grounds.file('raptors'), ...o, low, calm: still }), journey: ({ low, calm: still, ...o }) => new LastTrain({ town: stage(o), reels, items: town.grounds.items, base: BASE, ...o, low, calm: still }), full: ({ low, calm: still, ...o }) => new Revival({ town: stage(o), items: town.grounds.items, base: BASE, low, calm: still }) };
  /** Built while you walk about in the red room, so that it is there when you step into the light. */
  const readyAscent = () => { if (ascent) return ascent.ready; const a = (ascent = SCENES[how]({ terrain, ...wholeTown(), low: level === 'low', calm: calm || matchMedia('(prefers-reduced-motion: reduce)').matches, renderer })); a.onShell = (s, wait, d, pan) => birdsong?.rocket(wait, d, pan); a.onBurst = (s, d, pan) => birdsong?.bang(s, d, pan); a.flyers.onDart = (p, i) => { if (i < 3) birdsong?.hum(Math.max(-1, Math.min(1, p.x / 3))); }; a.update(0, camera.aspect, canvas.height); a.t = 0; return (a.ready = Promise.resolve(a.loaded).then(() => renderer.compileAsync(a.scene, a.eye || a.camera)).then(() => { a.compiled = true; })); };
  /** The light has you. `kind`: the ending this is. */
  const intoLight = (kind) => { if (lifted >= 0) return; hush(); if (ascent && how !== kind) { ascent.dispose(); ascent = null; } how = kind; lifted = 0; player.held = true; player.keys.clear(); actions.look(null); ui.meeting(true); ui.ending('scene'); ui.note(''); if (sound.ctx) { sound.game(true, 0); birdsong = new FinaleSounds(sound); if (NIGHT.test(kind)) { people = new RideSounds(sound); if (kind === 'birds') people.board(); } else birdsong.light(); } narration.ready(kind).catch(() => {}); if (!NIGHT.test(kind)) readyAscent(); /* nobody waits in the red room for those: it is made once the screen is dark */ };
  ending.onLight = () => intoLight('lake'); bigTop.onLight = () => intoLight('fair'); doorway.onLight = () => intoLight('full');
  /** The music and the crowd of the fair, once the last train has come out there. */
  const emerge = () => { people?.crash(); people?.stop(1.5); people = null; if (!sound.ctx) return; const { emerge: at, ...T } = ascent.times, out = sound.ctx.createGain(); out.gain.value = sound.musicVolume; out.connect(sound.cabinet); music = new ShowMusic(sound.ctx, out, 'journey', { doors: T.dance - at, station: T.dance - at + 1.875, rise: T.rise - at, high: T.high - at, words: T.words - at }); music.gain = out; music.start(); people = new ShowSounds(sound); };
  const beginAscent = () => { ascent.begin(ui.settings.volume, !sound.ctx); if (how === 'journey') { if (ascent.filmed) people = null; else people?.whistle(0.8, 0.9); Object.assign(ascent, { onEmerge: emerge, onInstead: () => { narration.begin(how); if (sound.ctx) people = new RideSounds(sound); } }); } if (!ascent.filmed) narration.begin(how); brighten(); post.final.uniforms.uJoy.value = 1; post.final.uniforms.uFade.value = post.final.uniforms.uDread.value = 0; if (sound.ctx && how !== 'journey') { const out = sound.ctx.createGain(); out.gain.value = sound.musicVolume; out.connect(sound.cabinet); music = how === 'lake' ? new FinaleMusic(sound.ctx, out) : new ShowMusic(sound.ctx, out, how, /^(full|birds)$/.test(how) ? ascent.times : { dance: ascent.times.dance, rise: ascent.times.rise, dusk: ascent.times.dusk, fireworks: ascent.times.first, words: ascent.times.words }); music.gain = out; music.start(); if (how !== 'lake') people ??= new ShowSounds(sound); } if (how === 'full') ascent.onSound = (what, ...more) => people?.[what](...more); if (how === 'birds') Object.assign(ascent, { onCrash: () => people?.crash(), onBreath: () => people?.breathe(), onRoar: () => people?.roar(), onDepart: () => people?.whistle(0.8, 0.4) }); };
  /** One moment of it. Stopping the game stops everything here, and going on goes on. */
  const ascend = (dt) => {
    if (!player.enabled) return; const u = post.final.uniforms; clock += dt; ascent.beat = music?.beat ?? null; ascent.update(dt, camera.aspect, post.scene.height); if (ascent.draw) brighten(); const { t } = ascent, T = ascent.times; u.uFade.value = ascent.veil || 0; u.uWhite.value = Math.max(ascent.white, over ? (u.uWhite.value = Math.min(1, u.uWhite.value + dt / 1.6)) : 0); if (!over && !ascent.filmed) narration.update(t, dt, !sound.ctx || !sound.volume); /* nothing on the screen but the picture, unless it can't be heard */ if (music) { music.gain.gain.value = sound.musicVolume * narration.level; music.update(ascent.since ?? t); } birdsong?.update(dt, ascent.day); if (people && NIGHT.test(how) && !(how === 'journey' && ascent.flying)) { people.ride(ascent.going); if (ascent.flying) people.fly(dt, ascent.day); } else if (people && how === 'full') { people.crowd(ascent.level.crowd); people.thaw(ascent.level.thaw); people.update(dt); } else if (people) { people.crowd(Math.max(0.25, 1 - Math.max(0, t - T.rise) / 45)); people.update(dt); if (t > nextCheer) { nextCheer = t + 5 + Math.random() * 7; if (t > 2 && t < T.dusk) people.cheer(Math.random() * 1.4 - 0.7); } }
    if (!over && t > T.words) quest.save(how), TRYING || seen.add(how), counter.end('endings', how), ui.saved('You saved Newent', t > T.press ? (player.touch ? 'Tap to go back to the beginning' : 'Press Space to go back to the beginning') : ''); if (over && u.uWhite.value === 1) { over = false; (SAVED ? backToStart() : wakeUp()).catch((e) => { console.error(e); location.reload(); }); }
  };
  /** Open the page afresh, so that the town is built again for whatever has been kept. `as`: what a developer is trying. */
  const afresh = (as, drop = []) => { const u = new URL(location); for (const k of [...TRIALS, ...drop]) u.searchParams.delete(k); if (as) u.searchParams.set(as, ''); const same = u.search === location.search; if (u.href !== location.href) location.replace(u); if (same) location.reload(); return new Promise(() => {}); };
  /** After the last words: Newent as it is now, in the sunshine. Shown all the same in a preview, or where nothing can be kept. */
  const goBack = () => { location.replace(new URL(after(location), location.href)); return new Promise(() => {}); };
  const wakeUp = async () => { player.enabled = false; if (ALONE) { return goBack(); } document.body.dataset.state = 'loading'; await pause('The sun is coming up'); if (!TRYING) carry(true); return afresh(TRYING && 'saved'); };
  /** Back to how things were before the light. */
  const endAscent = () => { narration.stop(1); music?.stop(1); birdsong?.stop(1); people?.stop(1); music = birdsong = people = null; nextCheer = 0; over = false; lifted = -1; if (ascent) { ascent.dispose(); ascent = null; } ui.saved(); ui.ending(''); sound.game(false); brighten(); Object.assign(post.final.uniforms.uJoy, { value: 0 }); post.final.uniforms.uWhite.value = 0; };
  const enough = () => { if (ascent?.on && !over && player.enabled && ascent.t > ascent.times.press) { over = true; ui.saved(); narration.stop(1.2); music?.stop(1.8); birdsong?.stop(1.8); people?.stop(1.8); music = birdsong = people = null; } }; addEventListener('keydown', (e) => { if (!e.repeat && /^(Space|Enter)$/.test(e.code)) enough(); }); canvas.addEventListener('pointerdown', enough);
  const portrait = new CloseUp(), voice = (s) => `${BASE}models/beast-face/voice/${s.sound}`; let speech = SPEECHES.open[0];
  /** What he says first: the opening line until he has opened the puzzles, and after that he asks for a question. Its film is fetched while you are still on your way to him. */
  const foresee = () => { const some = SPEECHES[quest.open ? 'ask' : 'open'], s = some[meeting.met % some.length]; reels.prepare(reelOf(s)); return s; }, reelOf = (s) => `beast-${s.clip === 'say_open' ? 'puzzles-are-open' : s.sound.replace('.json', '')}`;
  const prepareSpeech = (s, soft = false) => { speech = s; portrait.say(s.clip, soft); meeting.length = s.length; }, jig = new Jig(), tune = new JigTune(sound, BASE), JIG = 'beast-jig';
  const answers = new Answers({ quest, collection, hidden: { grave: () => below.known, doors: () => actions.done.has(BELOW), token: () => purse.reds > 0 } });
  /** His face is here: the questions, with an answer to each already chosen so that its film can be on its way. One question, and then he is gone for a while. */
  const askHim = () => {
    const ready = Object.fromEntries(QUESTIONS.map(({ id }) => [id, answers.to(id)])); for (const a of Object.values(ready)) reels.prepare(reelOf(SPEECHES[a.line][0])); if (!SAVED) reels.prepare(JIG); if (document.pointerLockElement) document.exitPointerLock();
    ui.questions(QUESTIONS, (id) => { if (!player.touch) lockMouse(); asked = true; if (!id) { shows = null; meeting.leave(); return; } const a = ready[id], s = SPEECHES[a.line][0]; shows = a.find || null; if (a.dances) tune.load(); prepareSpeech(s, true); meeting.answer(s.length, !!a.dances && !!jig.ready); });
  };
  let asked = false, shows = null, shown = null; // whether this meeting had its question; the collectable he told of; and the one that is on the map now
  /** The collectable he told of: a ping, and the map opens by itself for a few seconds with a green marker on it, which stays a while longer. */
  const pointOut = (f) => { shown = { f, t: 0, mine: !map.big }; dots[7].items = [f]; sound.ping(); if (shown.mine) map.toggle(); }, unmark = () => { if (shown?.mine && map.big && shown.t < SHOWN.map) map.toggle(); shown = null; dots[7].items = []; };
  const marking = (dt) => { if (!shown) return; const was = shown.t; shown.t += dt; if (was < SHOWN.map && shown.t >= SHOWN.map && shown.mine && map.big) map.toggle(); if (shown.t >= SHOWN.marker || collection.has(shown.f.id)) unmark(); };
  const meeting = new Meeting({ length: speech.length, clock: () => sound.said(), speak: (t) => { sound.say(voice(speech), t).catch((e) => console.warn('No voice:', e)); }, hush: () => sound.hush(), jig: DANCE, onAsk: askHim, onDance: () => ui.caption(''), moved: () => { if (SCENE) return void goBack(); tune.stop(); ui.questions(); ui.caption(''); ui.meeting(false); const first = !quest.open; if (asked) beast.vanish(AWAY); else beast.slipAway(camera.position); orbs.scatter(); player.held = false; sound.music?.duck?.(false); const more = SAVED ? 0 : Math.round(life.add(RULES.beast, 'beast')); if (more) sound.heal(true); ui.note(`${more ? 'The Beast has given you back all your life. ' : ''}${quest.begin() ? 'The five puzzles are open. ' : ''}He has ${asked ? 'vanished' : 'slipped away'}. ${ending.up ? 'Ring the bell on the jetty, and he will bring the ferry.' : asked ? 'In half a minute he will be back, somewhere else by the lake.' : 'He will be somewhere else by the lake. Find him again, and you can ask him a question.'}`, first ? 7 : undefined); asked = false; if (shows) pointOut(shows); shows = null; } });

  // the ending. Its rules are in world/ending.js; here is what you see, hear and can do
  ending.onSay = ui.note; ending.onRise = () => { finale.reset(); endingSounds.rise(ending.at.door, RISE); ui.note('Something is coming up out of the lake.'); }; ending.onBell = () => { endingSounds.appear(); ui.note('A door stands in the lake. Ring the bell on the jetty, under the golden light, to call the ferry.', 9); };
  ending.onToll = (d) => { if (!room) endingSounds.toll(ending.at.bell, d, CALL.heard); }; ending.onRing = () => endingSounds.bell(ending.at.bell); ending.onLeaves = (open) => endingSounds.leaves(ending.at.door, open); ending.onAsk = (yes) => endingSounds.grunt(yes);
  const seated = () => { const q = ending.seat(0, FERRY.you, FERRY.floor); q.turned = ending.boat.turned; return q; }, facing = (x, z) => Math.atan2(player.pos.x - x, player.pos.z - z);
  ending.onEnter = () => { how = 'lake'; ui.ending('room'); player.ride(null); stand(redRoom.room); player.place(ending.at.door.x, ending.at.door.z + ROOM.size / 2 - 1.5, 0, 0, ROOM.up + 1); endingSounds.curtain(); setTimeout(readyAscent, 60); };
  ending.onLeave = () => { ui.ending(''); stand(null); player.ride(seated); player.update(0); player.yaw = ending.boat.yaw + Math.PI; player.pitch = 0; endingSounds.curtain(); cull(player.pos.x, player.pos.z); recentre(player.pos.x, player.pos.z); };
  { const { bell, shore } = ending.at, out = () => !room && !player.seat, him_ = () => beast.aboard && { x: beast.pos.x, y: beast.pos.y + 1.5, z: beast.pos.z };
    actions.add({ id: 'ferry-bell', at: { x: bell.x + Math.sin(bell.yaw) * 0.45, y: bell.y + 1.85, z: bell.z + Math.cos(bell.yaw) * 0.45 }, size: 0.95, reach: 2.8, when: () => out() && ending.up && ending.state === 'away' && him.ready, does: 'Ring the bell', run: () => ending.ring() });
    actions.add({ id: 'ferry-board', at: () => ending.boat && ending.seat(0, 2, 1.1), size: 1.8, reach: 2.6, when: () => out() && ending.state === 'waiting', does: 'Step aboard', run: () => { ending.board(); player.ride(seated); player.update(0); player.yaw = facing(beast.pos.x, beast.pos.z); player.pitch = 0; endingSounds.step(); ui.note('Ask the Beast to take you to the door.'); } });
    actions.add({ id: 'ferry-beast', at: him_, size: 0.9, reach: 3.4, when: () => !!player.seat && ending.state === 'waiting' && !ending.asking, does: 'Ask the Beast to take you to the door', run: () => ending.ask() });
    actions.add({ id: 'ferry-ashore', at: { x: shore.x, y: ending.at.y + 1, z: shore.z }, size: 1.2, reach: 3.6, when: () => !!player.seat && ending.state === 'waiting', does: 'Step ashore', run: () => { const yaw = player.yaw; ending.ashore(); player.ride(null); player.place(shore.x, shore.z, yaw, player.pitch); endingSounds.step(); } }); }
  bigTop.onSay = ui.note; bigTop.onRise = () => { townSounds.tent(GREEN, bigTop.rise); ui.note('Something striped is going up beyond the arch.'); }; bigTop.onCall = (d) => { if (!room) endingSounds.circus(GREEN, d); };
  bigTop.onEnter = () => { how = 'fair'; townSounds.tent(GREEN, 3, 0.25); ui.ending('room'); stand(redRoom.room); player.place(ending.at.door.x, ending.at.door.z + ROOM.size / 2 - 1.5, 0, 0, ROOM.up + 1); endingSounds.curtain(); setTimeout(readyAscent, 60); };
  bigTop.onLeave = ({ x, z, yaw }) => { ui.ending(''); stand(null); player.place(x, z, yaw, 0); endingSounds.curtain(); cull(x, z); recentre(x, z); };
  doorway.onSay = ui.note; doorway.onRise = () => { townSounds.rise(doorway.at, doorway.rise); setTimeout(() => townSounds.thud(doorway.at), doorway.rise * 1000); ui.note('Something is coming up through the road.'); }; doorway.onCall = (d) => { if (!room) endingSounds.toll(doorway.at, d, 400); };
  doorway.onEnter = () => { how = 'full'; ui.ending('room'); stand(redRoom.room); player.place(ending.at.door.x, ending.at.door.z + ROOM.size / 2 - 1.5, 0, 0, ROOM.up + 1); endingSounds.curtain(); setTimeout(readyAscent, 60); }; doorway.onLeave = bigTop.onLeave;
  roost.onSay = ui.note; roost.onRise = () => { townSounds.rise(EAGLE, RISING); ui.note('The ground shakes. Something is rising at the birds of prey centre, and its birds will not harm you now.', 9); }; roost.onUp = () => { townSounds.thud(EAGLE); haunting.cry({ ...EAGLE, kind: 'eagle' }, true); };
  roost.onStopped = () => { haunting.whistle(0, 1.6); ui.note('The train has stopped at Culver Street. Find it.', 9); tell('train'); }; roost.onWhistle = () => { if (!room) haunting.whistle(0, 1.3); }; train.onBrake = () => haunting.brakes(); train.onStop = () => haunting.halted();
  actions.add({ id: 'train-board', at: { ...ENGINE, y: railY(HALT) + 1.9 }, size: 1.9, reach: 3.4, when: () => roost.waiting && !room && eagleView.ready && lifted < 0, does: 'Climb on to its back', run: () => intoLight('birds') });
  journey.onRise = () => { reels.prepare(LAST); ui.note('The red token is warm. Somewhere to the south, a station bell stirs by itself. It is on your map.', 10); if (sound.ctx) endingSounds.appear(); };
  journey.onNear = () => { endingSounds.appear(); endingSounds.bell(spot('bell')); ui.note('A conductor stands beside a bell. There was nobody here before.', 7); };
  journey.onRing = () => { endingSounds.bell(spot('bell')); haunting.whistle(2.2, 0.8); ui.note('The conductor looks up the line.', 6); };
  journey.onDoor = () => { endingSounds.leaves(spot('door'), true); ui.note('The conductor holds the door, and says nothing at all.', 7); }; journey.onShut = () => endingSounds.leaves(spot('door'), false); journey.onAway = () => intoLight('journey');
  { const out = () => !room && !player.seat && lifted < 0; actions.add({ id: 'station-bell', at: () => conductor.mouth, size: 0.7, reach: 2.6, when: () => out() && conductor.ready && journey.rings, does: 'Ring the bell', run: () => journey.ring() });
    actions.add({ id: 'station-door', at: () => { const s = spot('door'); return { ...s, y: s.y + 1.4 }; }, size: 1, reach: 3.4, when: () => out() && journey.open, does: 'Get in and sit down', run: () => { ui.note(''); hush(); actions.look(null); journey.board(player.pos, player.yaw); player.ride(() => journey.seat(player.yaw)); endingSounds.step(); } }); }
  // the narrator in the streets, outside any scene: `aside` is how long this has been going on
  let aside = null, errand = null; const tell = (scene, choose) => { narration.begin(scene, choose); aside = 0; sound.music?.duck?.(true); };
  const hush = () => { if (aside === null) return; aside = null; narration.stop(0.3); sound.music?.duck?.(false); };
  const speakUp = (dt) => { if (errand && playing && arriving >= 1 && player.enabled && !opening.mine && fade < 0.3) { const e = errand; errand = null; tell('seek', (lines) => advice(lines, e)); } if (aside === null || !player.enabled) return; if (narration.here) aside += dt; narration.update(aside, dt); if (narration.done(aside)) hush(); };
  /** The statue in the Red Room. */
  const furnish = () => (redRoom.asked ??= redRoom.load(BASE, renderer, scene, camera).catch((e) => console.warn('No statue in the Red Room:', e)));
  /** Fetched only once it is this ending that is open. */
  const fetchEnding = () => (finale.asked ??= Promise.all([finale.load(BASE, renderer, scene, camera), furnish()]).catch((e) => { console.warn('The door is stuck in the mud:', e); setTimeout(() => { finale.asked = null; }, 15000); }));
  /** One moment of it. */
  const conclude = (dt) => { if (journey.due()) conductor.load(renderer, scene, camera, (m) => grounds.weather(m) || m); if (player.enabled) journey.update(dt, playing ? player.pos : null, !player.held && fade < 0.3 && !room && aside === null && lifted < 0 && conductor.ready); train.door = journey.door; journey.push(player.pos); conductor.update(dt, clock, camera.position, Q.far, calm);
    if (ending.due() && him.ready) fetchEnding(); const free = player.enabled && !player.held && fade < 0.3; ending.update(dt, playing && finale.ready && (!room || ending.inRoom) ? player.pos : null, free);
    if (bigTop.due()) { bigTopView.load(BASE, renderer, scene, camera, (m) => grounds.weather(m)); furnish(); } bigTop.update(dt, playing && bigTopView.ready && (!room || bigTop.inRoom) ? player.pos : null, free); if (!room) bigTop.push(player.pos); if (doorway.due()) { doorwayView.load(BASE, renderer, scene, camera); furnish(); } doorway.update(dt, playing && doorwayView.ready && (!room || doorway.inRoom) ? player.pos : null, free); if (!room) doorway.push(player.pos); if (pub === redRoom.room) redRoom.update(clock, canvas.height, calm);
    if (roost.due()) loadEagle(); if (eagleView.ready || roost.state !== 'sleep') roost.update(dt, playing ? player.pos : null, free && !doors.inside && !halls.at && aside === null && lifted < 0); raptors.tame = roost.tame || wear.hat; if (!room) roost.push(player.pos); if (eagleView.update(dt, clock, camera.position, Q.far, canvas.height, calm)) moon.shadow.needsUpdate = true; speakUp(dt); };

  // before the first step outside: the whole town in its snow globe, then down through the glass to the street
  /** One moment in the four places. */
  const NOBODY = []; // whoever is not there
  const haunt = (dt) => {
    const at = camera.position; if (carousel) { carousel.update(dt); sound.organ(carousel.item, Math.abs(carousel.speed) / 0.46); } owls.update(dt, at); if (!SAVED) crows.update(dt, { x: at.x, y: at.y, z: at.z, yaw: player.yaw, half: Math.atan(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect) }); crows.push(player.pos); birds.update(dt, at); raptors.update(dt, !SAVED && raptors.seen && player.enabled && !player.held && !life.over && fade < 0.3 ? player.pos : null); if (GROUNDS.halt) { train.update(dt, at); haunting.rumble(train); } railway.update(clock, false); grounds.update(dt, at, Q.far); if (grounds.moved) { grounds.moved = false; moon.shadow.needsUpdate = true; }
    for (const [f, back, up] of [[headlamp, -1.2, 1.9], [cab, 7.4, 2.1]]) { const z = train.at - back; Object.assign(f, train.running && !under(z) ? { x: LINE.put(0, z)[0], z: LINE.put(0, z)[1], y: train.y(z) + up } : { y: -50, z: 9999 }); }
  };
  let title = null, arriving = 1; const DOWN = 4.8;
  const arrive = (k = 0) => { quieten(1); if (title?.on) { title.dispose(); if (!SAVED) { brighten(); post.final.uniforms.uJoy.value = 0; } } playing = true; arriving = k; fade = k < 1 ? 1 : 0; fadeTo = 0; if (k >= 1) { player.held = false; ui.meeting(false); if (SCENE === 'opening') { const t = setInterval(() => { if (opening.mine) return; clearInterval(t); setTimeout(goBack, 1500); }, 500); } if (came) ui.note('Newent Above. The lift has gone back down without you.'); came = null; } };
  // the film that begins a new game: the town as it was, the globe closing over it, and the ruin coming in. Its picture is `title`'s, its times are in world/film.js
  let score = null;
  /** Its music, from wherever it has got to. A browser allows none before the first click or key. */
  const strike = () => { if (score || !title?.film || !sound.ctx) return; sound.game(true, 0); const out = sound.ctx.createGain(); out.gain.value = sound.musicVolume; out.connect(sound.cabinet); score = { t: title.film.t, music: new ShowMusic(sound.ctx, out, 'opening', FILM), sounds: new ShowSounds(sound), rung: false, frozen: false }; score.music.gain = out; score.music.start(); };
  const quieten = (seconds) => { if (!score) return; score.music.stop(seconds); score.sounds.stop(seconds); score = null; sound.game(false); };
  const accompany = (dt) => {
    if (!score) return; const t = (score.t = title.film ? title.film.t : score.t + dt), { music, sounds } = score; music.gain.gain.value = sound.musicVolume * narration.level; music.update(t); sounds.crowd(0.22 * Math.max(0, 1 - Math.max(0, t - FILM.globe + 1) / 4)); sounds.update(dt);
    if (!score.rung && t > FILM.globe) { score.rung = true; if (t < FILM.decay) sounds.globe(); } if (!score.frozen && t > FILM.decay) { score.frozen = true; if (t < FILM.menu - 2) sounds.freeze(FILM.menu - t); } if (t > FILM.menu + 5) quieten(1);
  };
  /** `click`: this comes from a press of the button, so there can be sound, and the mouse can be had for the walk that follows. */
  const showFilm = (click = false, waited = false) => { watched = true; if (reels.ready(OPENING) && !unmoving()) return showReel(click); if (click && !waited && !unmoving() && reels.made.has(OPENING)) { /* it is on its way: a moment's patience, and not the older opening */ sound.start(); if (!player.touch) lockMouse(); ui.film(true, !sound.ctx); fade = 1; fadeTo = 1; return void reels.wait(OPENING, 6000).then(() => { fadeTo = 0; if (document.body.dataset.state === 'film') showFilm(true, true); }); } narration.begin('film'); fade = 1; title.sun.shadow.needsUpdate = title.moon.shadow.needsUpdate = true; title.play(matchMedia('(prefers-reduced-motion: reduce)').matches); if (click) { sound.start(); if (!player.touch) lockMouse(); } ui.film(true, !sound.ctx); if (sound.ctx) { sound.start(); strike(); } };
  /** The same story as a film made beforehand. It ends in the snow at the very place where you begin, so there is no flight after it. */
  const showReel = (click) => {
    if (click) { sound.start(); if (!player.touch) lockMouse(); } if (sound.ctx) sound.game(true, 0); ui.film(true, !sound.ctx);
    reels.run(OPENING, { volume: ui.settings.volume, muted: !sound.ctx }, (whole) => { ui.caption(''); if (!whole) return filmOver(); ui.film(false); if (!sound.ctx) { reels.melt(1.2); return ui.ready(); } sound.game(false); landed = true; ui.enter(); });
  };
  /** From the film straight down into the town, unless nobody has pressed anything yet: then the menu, as browsers allow no sound before that. */
  const filmOver = () => { ui.film(false); narration.stop(0.8); if (!sound.ctx) return ui.ready(); sound.game(false); quieten(2.5); ui.enter(); };
  ui.onFilm({ skip: () => { if (reels.running) return reels.clear(); if (!title?.film) return; title.finish(); quieten(1.2); filmOver(); }, hear: () => { sound.start(); if (reels.running) { sound.game(true, 0); reels.hear(ui.settings.volume); } else strike(); } });
  const skip = () => { if (player.enabled && (title?.t > 0.5 || (!title?.on && arriving < 1))) arrive(1); }; // no need to sit through it
  addEventListener('keydown', (e) => { if (!e.repeat && /^(Space|Enter)$/.test(e.code)) skip(); }); canvas.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') skip(); });

  function update(dt, real = dt) {
    ui.jump(!foodFight.on && purse.tokens >= fare(purse.jumps) && atWill(), fare(purse.jumps)); if (reels.running) { clock += dt; stream.work(3); ui.caption(wordsAt(reels.t)); return; } opening.update(); if (ascent?.on) { ascend(Math.min(real, 0.25)); return; }
    if (foodFight.on) { clock += dt; foodFight.update(real); return; }
    if (title?.on) { const film = title.film; clock += dt; wx.update(dt); if (!film) stream.work(3); if (film) narration.update(film.t, real); const there = title.update(Math.min(real, 0.1), clock, camera.aspect, camera.fov, post.scene.height); post.final.uniforms.uDread.value = 0; post.final.uniforms.uFade.value = Math.max(fade = Math.max(0, fade - dt / 2.2), title.fade); sound.update(dt, { snow: wx.snow, covered: false, time: clock, church: toChurch(), moods: mood, fine: SAVED }); accompany(real); if (film && !title.film) filmOver(); if (there) arrive(title.still ? 0.999 : 0); return; }
    if (claimed.on) { clock += dt; claimed.update(Math.min(real, 0.1), camera.aspect); post.final.uniforms.uDread.value = 0; post.final.uniforms.uFade.value = claimed.fade; if (claimed.t > claimed.times.end) claimed.end(); return; }
    if (keepsake.on) { clock += dt; keepsake.update(Math.min(real, 0.1), camera.aspect); narration.update(keepsake.t, real); post.final.uniforms.uDread.value = post.final.uniforms.uFade.value = 0; if (keepsake.t > 14) keepsake.end(); return; }
    if (meeting.on) meeting.update(real, playing && !player.enabled); else if (playing && player.enabled && !warp.on && portrait.ready && sound.takes?.has(voice(speech)) && him.ready && beast.about && !beast.aboard && !ending.dark && fade < 0.05 && meeting.meets(camera.position, beast, physics)) { player.held = true; asked = false; shows = null; prepareSpeech(foresee()); meeting.begin(quest.open); ui.meeting(true); sound.music?.duck?.(true); }
    if (meeting.face && meeting.waiting && !portrait.idle) portrait.say('face_idle', true); if (meeting.dancing) { if (playing && !player.enabled) tune.stop(); else meeting.t = tune.update(meeting.t); jig.update(meeting.t, camera.aspect); }
    if (meeting.face || meeting.dancing) { clock += dt; if (meeting.face) { portrait.update(meeting.t, camera.aspect, clock, meeting.asks); ui.caption(caption(speech, meeting.t)); } post.final.uniforms.uDread.value = 0; post.final.uniforms.uFade.value = meeting.fade; sound.update(dt, { snow: wx.snow, covered: true, time: clock, church: toChurch(), moods: mood, fine: SAVED }); return; }
    clock += dt; wx.update(dt); if (playing) { conclude(dt); player.pace = wear.pace; player.update(dt); doors.update(dt, player); halls.update(dt, player); if (player.enabled) trials.update(dt); gates.update(dt, player.pos); if (him.ready) beast.push(player.pos); } else player.sync(0);
    if (arriving < 1) { arriving = Math.min(1, arriving + real / DOWN); if (arriving < 1) descend(camera, arriving); else arrive(1); }
    if (warp.on) { warp.update(Math.min(real, 0.1), player.pos, camera, canvas.height); camera.position.y += warp.lift; camera.fov = wide * warp.wide; camera.updateProjectionMatrix(); }
    if (playing) { below.update(dt); below.carry(camera); }
    camera.updateMatrixWorld();
    // the glass at the edge of the world
    globe.update(dt, clock, player, camera.position, wx.moon); sinceKnock += dt; if (playing && globe.near < 0.5) { if (!touched) { touched = true; sinceKnock = 0; sound.glass(); ui.note('Glass. The whole town is under it.'); } } else if (globe.near > 1.2 && sinceKnock > 1.5) touched = false; if (playing && !SAVED) stare(real);
    recentre(player.pos.x, player.pos.z, true); if ((sinceCull += dt) > 0.3) { sinceCull = 0; cull(player.pos.x, player.pos.z); lit = SAVED ? [] : lamps.filter((l) => l.top !== undefined && Math.abs(l.x - player.pos.x) < Q.far && Math.abs(l.z - player.pos.z) < Q.far); }
    stream.work(3.5); stream.tick(clock);
    fade += Math.sign(fadeTo - fade) * Math.min(Math.abs(fadeTo - fade), dt / (fadeTo ? 1.1 : 2.2));

    const T = shared.uTime.value = clock; shared.uWet.value = wx.wet; shared.uSnow.value = wx.lie;
    if (SAVED) { const indoors = room && (!room.over || player.pos.y - terrain.height(player.pos.x, player.pos.z) > 1.8); moon.intensity = 3.4; const deepShade = inShambles(player.pos.x, player.pos.z, 1) ? 9 : town.inForest(player.pos.x, player.pos.z) ? 4.2 : 3; shade += (deepShade - shade) * Math.min(1, dt * 1.6); glow += ((indoors ? 1.5 : 1 + Math.max(0, shade - 4.2) * 0.06) - glow) * Math.min(1, dt * 1.6); ambient.intensity = indoors ? 8 : shade; /* eyes get used to the shade of the lanes and the trees */ scene.environmentIntensity = indoors ? 1.4 : 1; }
    else { moon.intensity = 2.3 * wx.moon; ambient.intensity = (room && !room.over ? 0.5 : 0) + 0.55 + 0.35 * wx.moon; scene.environmentIntensity = 0.9 * (0.55 + 0.45 * wx.moon); }
    storm.update(dt, camera, player.yaw, (x, z) => terrain.height(x, z)); if (storm.k && (!room || room.over)) { moon.intensity += 9 * storm.k; ambient.intensity += 3.5 * storm.k; } heavens.u.uFlash.value.setRGB(0.5 * storm.k, 0.58 * storm.k, 0.85 * storm.k);
    wearView.update(T, doors.inside?.id, camera.position, calm); mats.vile.visible = wear.eye || below.known; mats.vile.emissiveIntensity = 1.1 + 0.4 * Math.sin(T * 1.3); vile.fire.off = !mats.vile.visible;
    heavens.u.uTime.value = T; heavens.u.uCloud.value = wx.cloud; heavens.mesh.position.copy(camera.position);
    for (const l of lit) {
      l.k = l.glow === 'dead' ? 0 : l.glow === 'flicker' && !calm ? flick(T, l.seed) : 0.92 + 0.05 * Math.sin(T * 1.7 + l.seed); if (!l.iron) l.k *= 0.9;
      l.bulb?.material.color.setRGB(26 * l.k, (l.iron ? 13 : 11) * l.k, (l.iron ? 4.6 : 2.2) * l.k); if (l.glass) l.glass.material.emissiveIntensity = l.k * 0.55;
    }
    const inside = physics.roomAt(player.pos.x, camera.position.y, player.pos.z); if (inside?.name !== room?.name) { room = inside; if (room?.puzzle && playing) { if (!halls.maze && !trials.blooming) ui.note(room.name); } else if (room && playing) { const isNew = !found.has(room.name); if (isNew) { found.add(room.name); if (!TRYING) keepFound(found); } ui.note(isNew ? `${room.name}. It's on your map now.` : room.name); } }
    if ((sinceMood += dt) > 0.25) { sinceMood = 0; mood = moods.at(player.pos.x, player.pos.z, room?.name); if (SAVED) mood = brighter(mood); }
    // walls don't stop these lights, so street lamps are put out indoors, and candles while you are away from their door
    const sources = [], lakeside = !SAVED && wisps.group.visible;
    if (!room || room.over) for (const l of lit) if (l.glow !== 'dead') { const s = (l.source ??= { colour: lampGlow, haze: lampCol, reach: 24, weight: 1 }); s.x = l.px; s.y = l.top - (l.iron ? 0.12 : 0.2); s.z = l.pz; s.power = l.k * (l.iron ? 26 : 42); s.halo = l.k; sources.push(s); }
    for (const f of fires) { if (f.off || (SAVED && !f.room)) continue; const d = Math.hypot(f.x - camera.position.x, f.z - camera.position.z), away = f.room ? (room ? (f.room === room.name ? 1 : 0) : Math.min(1, Math.max(0, (15 - d) / 5))) : room && !room.over ? 0 : Math.min(1, Math.max(0, (60 - d) / 10)); if (!away) continue; const w = 0.86 + 0.09 * Math.sin(T * 8.3 + f.seed) * Math.sin(T * 5.1 + f.seed) + 0.05 * Math.sin(T * 16 + f.seed); f.power = f.base * w * away * 1.6; f.halo = 0.12 * w * away * (f.mist ?? 1); sources.push(f); }
    beast.update(dt, playing ? camera.position : null); him.update(dt, camera.position, Q.far, !moon.shadow.needsUpdate); if (finale.update(dt, camera.position, him, calm, canvas.height)) moon.shadow.needsUpdate = true; if (bigTopView.update(dt, T, camera.position, Q.far, canvas.height)) moon.shadow.needsUpdate = true; if (doorwayView.update(dt, T, camera.position, Q.far, canvas.height, calm)) moon.shadow.needsUpdate = true; seek?.update(camera.position); if (playing && !room) haunt(dt); else haunting.rumble({ running: false });
    if (lakeside) { const h = watcher.roamer, b = beast.pos; orbs.update(dt, [...deep.bodies(), ...(ending.lift ? [{ x: ending.at.door.x, z: ending.at.door.z, y0: terrain.lake.y - 1, y1: terrain.lake.y + 8, r: 3 }] : []), ...(ending.boat ? [{ x: ending.boat.x, z: ending.boat.z, y0: terrain.lake.y - 1, y1: terrain.lake.y + 5, r: 5 }] : []), { x: b.x, z: b.z, y0: b.y, y1: b.y + 2.3, r: 0.9 }, { x: player.pos.x, z: player.pos.z, y0: player.pos.y, y1: player.pos.y + 1.8, r: 0.32 }, ...(h.visible ? [{ x: h.position.x, z: h.position.z, y0: h.position.y, y1: h.position.y + 1.9, r: 0.36 }] : [])], him.ready && beast.about && !beast.aboard ? beast : null); wisps.update(camera); sources.push(...wisps.sources); }
    if (playing) gather(dt); brass.mesh.visible = !pub; if (!pub) { brass.update(T, camera.position, Q.far); if (!room || room.over) sources.push(...brass.sources); }
    { const { nave: n, chancel: c } = stMary.inside, d = Math.hypot(n.x - camera.position.x, n.z - camera.position.z); if (d < 45 && !altar.made) { altar.make(); renderer.compileAsync(chapel, camera, scene).catch(() => {}); } paint.update(dt, d, calm, SAVED); if (!pub) altar.update(dt, d < 26 ? Math.min(d, Math.hypot(c.x - camera.position.x, c.z - camera.position.z)) : d, camera.position, calm); }
    share(sources, camera.position, pool, uL, uC);
    const cf = 0.82 + 0.1 * Math.sin(T * 9.1) * Math.sin(T * 5.3) + 0.08 * Math.sin(T * 17); candle.intensity = 4.2 * cf; flame.scale.set(1, 0.85 + cf * 0.25, 1);
    mats.stain.emissiveIntensity = 0.035 * (0.8 + 0.2 * Math.sin(T * 1.9) * Math.sin(T * 0.7)) * (Math.sin(T * 0.11) > 0.2 ? 1 : 0.25);
    booth.intensity = SAVED ? 0 : 1.6 * (calm ? 1 : flick(T * 1.3, 40)); mats.opal.emissiveIntensity = booth.intensity * 0.55;
    uL[6].set(mh.candle.x, mh.candle.y, mh.candle.z, Math.hypot(camera.position.x - mh.candle.x, camera.position.z - mh.candle.z) < 7 && camera.position.y > mh.hall.y ? cf : 0); uC[6].setRGB(0.35, 0.16, 0.05); uL[7].set(box.x, booth.position.y, box.z, booth.intensity * 0.25); uC[7].setRGB(0.9, 0.8, 0.6);
    post.u.uTime.value = T; post.u.uMoon.value = wx.moon; mist += ((room && !room.over ? 0.4 : 1) - mist) * Math.min(1, dt * 1.5); post.u.uMist.value = (1.15 - 0.2 * wx.snow) * mist; mats.moonglass.emissiveIntensity = SAVED ? 0.9 : 0.05 + 0.12 * wx.moon; flurry.u.uEye.value.copy(camera.position); flurry.u.uMoon.value = wx.moon; flurry.update(journey.indoors ? 0 : wx.snow, T, 2 * Math.tan((camera.fov * Math.PI) / 360) / canvas.height);
    watching.value.copy(camera.position); lake.update(dt, camera.position); sound.ear = { x: camera.position.x, z: camera.position.z, yaw: player.yaw }; if (playing && !room && !SAVED) groans.update(T, camera.position); if (playing && !meeting.on) sound.trees.update(dt, camera.position, player.yaw, room || SAVED ? NOBODY : mouths); mutter(sound.trees.faces()); deep.update(dt, !SAVED && playing && arms.ready && !room ? player.pos : null, player.yaw); arms.update(dt, camera.position, canvas.height, wx.moon); if (playing) { marking(dt); fillMap(map, dt); }
    if (pub) { // the pub's own light, and none of the night's
      pubMats.time.value = T; hallView.update(dt, camera.position, canvas.height); { const f = wide * (1 - 0.55 * hallView.zoom); if (Math.abs(f - camera.fov) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); } } if (pub === taverns.glam) { clubShow.update(dt, sound.music?.beat ?? null, calm); clubbers.update(dt, clubShow.beat); pubLight.place(); } pubLight.update(T, calm, uL, uC); trifles.update(dt, camera.position); if (doors.inside) { patrons.update(dt, doors.inside.id, camera.position); machines.update(T, doors.inside.id, camera.position); shops.update(T, dt, doors.inside.id, camera.position, player.yaw); if (doors.inside.id === 'clocks' && playing && sound.ctx && Math.floor(T) !== ticked) { ticked = Math.floor(T); sound.close(() => sound.tick(ticked % 2)); } } post.u.uMoon.value = 0; post.u.uMist.value = pub.haze; scene.environmentIntensity = 0.12;
      if (pub === taverns.tavern && (crackle -= dt) < 0) { crackle = 0.04 + Math.random() ** 3 * 0.5; const f = pub.lamps.find((l) => l.reach === 17); sound.crackle(Math.hypot(f.x - camera.position.x, f.z - camera.position.z)); }
    }
    else { clubbers.near(Math.hypot(street2.glam.x - camera.position.x, street2.glam.z - camera.position.z)); shops.near(camera.position); fronts.near(camera.position); }
    kebabs(dt, T); talk(T, dt); ui.wears(wear);
    actions.look(playing && player.enabled && !player.held && !journey.aboard && fade < 0.3 ? { x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: player.yaw, pitch: player.pitch, easy: player.touch } : null);
    if (playing && player.enabled && !player.held) live(dt); if (!pub) onionView.update(dt, camera.position, calm);
    if (playing && !pub && !SAVED) watcher.update(dt, camera, wx.moon);
    const wd = watcher.roamer.visible ? watcher.roamer.position.distanceTo(camera.position) : 99, dread = Math.max(Math.max(0, 1 - (wd - 9) / 9) * 0.6, pub || SAVED ? 0 : train.chill); post.final.uniforms.uDread.value += (dread - post.final.uniforms.uDread.value) * Math.min(1, dt * 1.5);
    post.final.uniforms.uFade.value = Math.max(fade, warp.veil, meeting.fade, doors.veil, below.veil, halls.veil, ending.veil, bigTop.veil, doorway.veil); sound.update(dt, { snow: wx.snow, covered: covered(), time: T, church: toChurch(), moods: mood, fine: SAVED }); if (SAVED) summer(dt);
    if (lifted >= 0 && player.enabled) { lifted += dt; const k = Math.min(1, lifted / WHITE); post.final.uniforms[NIGHT.test(how) ? 'uFade' : 'uWhite'].value = k * k; if (k === 1 && !ascent && NIGHT.test(how) && lifted > WHITE + 0.1) readyAscent().catch((e) => { console.error(e); location.reload(); }); if (k === 1 && ascent?.compiled) beginAscent(); }
  }
  // the people of the saved town, out in the streets to thank you
  const grateful = SAVED ? new GratefulView({ base: BASE, terrain, physics, trails: town.trails, renderer, scene, camera, sound, sun: MOON_DIR, label: document.querySelector('#thanks'), level }) : null; if (grateful) unseen.push(grateful.group);
  let ticked = 0, air = null, song = null, murmur = null;
  /** The saved town's own company: butterflies, hummingbirds and blossom round you wherever you walk, and birds singing. */
  const summer = (dt) => {
    if (!air) { air = new Flyers({ butterflies: level === 'low' ? 14 : 26, birds: 3, petals: level === 'low' ? 60 : 130, calm }); air.group.name = 'summer'; air.group.traverse((o) => o.layers.set(0)); scene.add(air.group); unseen.push(air.group); air.onDart = (p, i) => { if (!i && !room && playing) song?.hum(Math.max(-1, Math.min(1, p.x / 3))); }; }
    const out = playing && !room && !ascent?.on; grateful.update(dt, player.pos, !pub && !ascent?.on, playing && player.enabled && !player.held && !room && !player.seat && !meeting.on && fade < 0.3); air.group.visible = out; if (out) air.update(60 + clock, dt, camera, post.scene.height / (2 * Math.tan((camera.fov * Math.PI) / 360)), { day: 1, glow: 0, night: 0, sun: moon });
    if (!sound.ctx) return; murmur ??= new ShowSounds(sound); murmur.crowd(out && !meeting.on && grateful.folk ? 0.3 * grateful.folk.warmth(player.pos) : 0); murmur.update(dt); song ??= new FinaleSounds(sound); song.out.gain.setTargetAtTime(out && !meeting.on ? 0.75 : 0, sound.ctx.currentTime, 0.5); song.update(dt, out ? 0.6 : 0);
  };
  const toChurch = () => { const dx = stMary.door.x - camera.position.x, dz = stMary.door.z - camera.position.z, d = Math.hypot(dx, dz) || 1; return { near: Math.max(0, 1 - d / 160), pan: ((dx * Math.cos(player.yaw) - dz * Math.sin(player.yaw)) / d) * 0.7 }; };
  const covered = () => { if (room) return true; const c = MARKET_HOUSE, rx = camera.position.x - c.x, rz = camera.position.z - c.z; return Math.abs(rx * c.dx + rz * c.dz) < c.length / 2 && Math.abs(-rx * c.dz + rz * c.dx) < c.width / 2; };
  const render = () => { renderer.info.reset(); if (foodFight.on) return foodFight.draw(); if (SAVED && !ascent?.on) { brighten(); post.final.uniforms.uJoy.value = sunny() ? 1 : 0; } if (ascent?.on) { if (ascent.draw) ascent.draw(post, clock); else { ascent.reflect(renderer); post.portrait(ascent.scene, ascent.camera, clock); } } else if (title?.on) { post.final.uniforms.uExposure.value = title.exposure * bright; post.final.uniforms.uJoy.value = title.joy; post.portrait(title.scene, title.camera, clock); } else if (claimed.on) { post.final.uniforms.uExposure.value = 1.7 * bright; post.portrait(claimed.scene, claimed.camera, clock); } else if (keepsake.on) { post.final.uniforms.uExposure.value = 1.5 * bright; post.portrait(keepsake.scene, keepsake.camera, clock); } else if (meeting.face) post.portrait(portrait.scene, portrait.camera, clock); else if (meeting.dancing) post.portrait(jig.scene, jig.camera, clock); else { if (!room) { lake.reflect(renderer, scene, camera); globe.reflect(renderer, scene, camera); } post.render(scene, camera); } };

  /** Lays the film over the scene it was made of, if there is one of either. True if nothing else can be seen. */
  const cut = () => {
    if (reels.running) return true; if (meeting.dancing) return !SAVED /* the film is of the dark lake; once the sun shines there, he dances in it */ && reels.follow(JIG, meeting.t, 1 - meeting.fade); if (meeting.face && !meeting.waiting) return reels.follow(reelOf(speech), meeting.t, 1 - meeting.fade);
    const t = hallView.playing; if (t !== null && trials.blooming) return reels.follow(hallView.p.flower, t, Math.min(1, t / 0.6, Math.max(0, (REVIVAL - t) / 0.5)) * (1 - fade));
    if (reels.now) reels.clear(); if (!playing) return false;
    if (trials.now) reels.prepare(trials.now.p.flower); else if (him.ready && beast.about && !beast.aboard && Math.hypot(beast.pos.x - player.pos.x, beast.pos.z - player.pos.z) < 45) foresee(); return false;
  };
  // keep it smooth: drop the picture size a little when frames run long
  let last = 0, sum = 0, warned = false; const times = [];
  const frame = (now) => {
    if ((game && !claimed.on && !keepsake.on && !ordering) || ui.howto.open) { last = now; return; } // stopped, but for a scene that plays meanwhile, or the man at the counter
    if (now - last < 30 && document.body.dataset.state === 'paused') return; // half as often behind the menu, to spare the battery
    const raw = Math.max(0, now - last) / 1000; last = now; /* `last` may have been set since this frame's own time: time never runs backwards */ const dt = Math.min(0.05, raw || 0.016); update(dt, Math.min(0.5, raw || 0.016)); if (!cut()) render();
    if (raw < 0.5 && !document.hidden && document.body.dataset.state !== 'paused') { sum += raw; times.push(raw); }
    if (sum > 2.5) { const fps = times.length / sum, usual = 1 / times.sort((a, b) => a - b)[times.length >> 1]; sum = times.length = 0; ui.fps(fps, scaleK); if (Q.still) { if (fps < 24 && !warned && playing) { warned = true; ui.note('Ultra is heavy going here. Desktop detail High, under More options, will run more smoothly.'); } return; } const to = fps < 42 ? scaleK * Math.min(0.88, Math.max(0.65, Math.sqrt(usual / 52))) /* far too slow: get there in one step or two, not ten */ : fps > 57 ? scaleK * 1.07 : scaleK, k = Math.min(1, Math.max(0.5, to)); if (Math.abs(k - scaleK) > 0.03) { scaleK = k; resize(); } }
  };
  await pause('Listening'); await renderer.compileAsync(scene, camera); update(0.016); render();
  /** One of world/scenes.js by itself, for the owner's page. The town waits behind it until what it needs is here. */
  const showScene = async (id) => {
    const till = (f) => new Promise((done) => { const t = setInterval(() => { if (f()) { clearInterval(t); done(); } }, 150); }), p = PUZZLES.find((q) => `flower-${q.id}` === id); ui.note('One moment.', 60);
    if (id === 'beast' || id === 'jig') await waking; else if (/^death/.test(id)) await sunk.ready(wear.hat); else if (id === 'glass') await behind.ready(); else if (id === 'token') await keepsake.ready();
    arrive(1); ui.note(''); player.held = true;
    if (/^death/.test(id)) return takeMe(''); if (id === 'glass') return takeMe('', behind); if (id === 'token') return behold();
    if (p) { trials.win(p); await till(() => trials.blooming === null); return goBack(); }
    if (id === 'taco') { const room_ = doors.list.find((q) => q.id === 'kebab'); doors.inside = room_; swap(room_); contend(); await till(() => foodFight.on && !foodFight.welcoming && foodFight.t > 2.5); return goBack(); }
    if (id === 'sudden') { await foodFight.prepare(); await till(() => foodFight.finale()); return goBack(); }
    prepareSpeech(id === 'jig' ? SPEECHES['how-are-you'][0] : foresee()); meeting.begin(false); meeting.dances = id === 'jig' && !!jig.ready; if (meeting.dances) { tune.load(); reels.prepare(JIG); } ui.meeting(true); sound.music?.duck?.(true);
  };
  /** Every house, tree and lamp, for the snow globe and for the last scene. */
  const wholeTown = () => {
    const seen = new Set(), trees = [];
    for (const [x, z, h, fir] of [...town.lakeTrees.map((t) => [t.x, t.z, t.y1 - t.y0 + 1]), ...[...town.chunks.values()].flatMap((c) => [...c.trees.map(([x, z, k]) => [x, z, 11 * k]), ...c.evergreens.map(([x, z, , h]) => [x, z, h, true])])]) { const k = `${Math.round(x)},${Math.round(z)}`; if (!seen.has(k)) { seen.add(k); trees.push({ x, z, h: Math.min(16, Math.max(3, h)), tall: h, fir }); } }
    return { buildings: miniature([...built, ...VENUES.map((v) => ({ ...v, y: terrain.height(v.x, v.z) })), ...town.buildings], box4, { pts: outlines.find((o) => o.name === 'MARKET HOUSE').pts, y: mh.base }, { at: (a, c) => cAt(a, -c), y: Math.min(...[[0, 0], [21, 0], [35, -17], [0, -23]].map(([a, c]) => terrain.height(...cAt(a, -c)))) }), trees, lamps: lamps.filter((l) => l.glow !== 'dead') };
  };
  /** The town in its snow globe, as it is seen before going out. `now`: a new game has just been asked for, so begin with how it came to be there. */
  const openGlobe = async (now = false) => {
    title = new Title({ terrain, ...wholeTown(), home: HOME, mats, renderer, ruin: !SAVED, low: level === 'low' }); title.u.uPetals.value = SAVED ? 1 : 0; clock = 0;
    watched = false; try { if (sessionStorage.getItem(FILMED)) now = true; sessionStorage.removeItem(FILMED); const e = JSON.parse(sessionStorage.getItem(SEEK)); sessionStorage.removeItem(SEEK); if (!SAVED && isErrand(e)) { errand = e; narration.ready('seek').catch(() => {}); } } catch { /* it is only a film */ }
    const film = fresh() && !noFilm; if (film && !unmoving()) { reels.prepare(OPENING); if (now) await reels.wait(OPENING, 6000); } if (film) title.look(0.5, 0.5); await renderer.compileAsync(title.scene, title.camera); if (film) { title.update(0, 0, camera.aspect, camera.fov, post.scene.height); render(); title.look(1, 1); title.sun.shadow.needsUpdate = title.moon.shadow.needsUpdate = true; } // everything drawn once while nobody can see, so that nothing has to be fetched on the way
    now &&= film; if (now) showFilm(); update(0.016); render(); if (!now) ui.ready(ALONE && (SAVED ? 'Start' : SCENE ? 'Show the scene' : 'Show the ending') || (errand && 'Go on searching')); ui.others(SAVED && !now && !ALONE ? news(seen) : null, () => { sound.start(); errand = { just: quest.ended, next: seen.next(quest.ended) }; searchOn().catch((e) => { console.error(e); location.reload(); }); });
  };
  /** Back at the snow globe, to begin from a new place with everything found and solved as it was. */
  const backToStart = async (now = false) => {
    player.enabled = false; document.body.dataset.state = 'loading'; ui.meeting(false); if (document.pointerLockElement) document.exitPointerLock(); await pause('Turning it over'); endAscent();
    if (title?.on) title.dispose(); warp.stop(); ui.warping(false); playing = false; arriving = 1; room = null; doors.reset(); player.ride(null); ending.reset(); finale.reset(); bigTop.reset(); doorway.reset(); below.reset(); hush(); roost.reset(); journey.reset(); stand(null); meeting.reset(); tune.stop(); ui.questions(); unmark(); shows = null; beast.gone = 0; sound.music?.duck?.(false); ui.caption(''); ui.note(''); player.held = false;
    beast.slipAway(camera.position); orbs.scatter(); Object.assign(HOME, pickStart(begins, physics, terrain, Math.random, player.pos)); player.place(HOME.x, HOME.z, HOME.yaw, 0.04); life.reset(); raptors.reset(); storm.stop(); wear.shown = null; ui.drain((drinking = false)); for (const k of Object.values(onions)) k.reset(); freshOnions(HOME);
    await pause(either('Letting it rot', 'Mowing the grass')); repaint(HOME.x, HOME.z); stream.update(HOME.x, HOME.z); for (let k = 0; stream.work(60) && k < 400; k++) await new Promise((q) => setTimeout(q)); cull(HOME.x, HOME.z); recentre(HOME.x, HOME.z);
    await pause(either('Shaking the snow', 'Opening the curtains')); await openGlobe(now);
  };
  /** Forget everything found, and begin again. */
  const startOver = async () => { opening.stop(); if (TRYING) return afresh(TRYING); /* the real game is left as it was */ counter.forget('games'); found.clear(); keepFound(found); actions.forget(); clues.forget(); tally(); purse.forget(); tokens.reset(); quest.forget(); trials.reset(); life.reset(); kebabHouse.forget(); wound.reset(); if (SAVED) { carry(false); try { sessionStorage.setItem(FILMED, '1'); if (errand) sessionStorage.setItem(SEEK, JSON.stringify(errand)); } catch { /* it is only a film */ } return afresh(''); } await backToStart(true); };
  /** Look for another ending: Newent goes dark again, but what was solved, found and collected is kept. What was worn has to be found again. */
  const searchOn = () => { counter.forget('games'); quest.goOn(seen.list); actions.drop([EYE, BOOTS, HAT]); life.reset(); carry(false); try { if (errand) sessionStorage.setItem(SEEK, JSON.stringify(errand)); } catch { /* only words */ } return afresh(''); };
  if (ALONE === 'birds') await loadEagle();
  await pause(either('Shaking the snow', 'Opening the curtains')); await openGlobe();
  { const eye = camera.clone(); eye.layers.set(ROOM_LAYER); for (const { group } of [...Object.values(taverns), hallView, redRoom]) renderer.compileAsync(group, eye, scene).catch(() => {}); } // only the rooms: the rest of the town is never seen by their light
  onionView.begin(); grateful?.load();
  const waking = him.load(BASE, renderer, scene, camera).catch((e) => console.warn('The Beast stayed at home:', e)).then(() => Promise.all([portrait.load(BASE, renderer), ...Object.values(SPEECHES).flat().map((s) => sound.record(voice(s)))])).then(() => jig.load(him, portrait, renderer, stirring.then(() => arms.model))).catch((e) => console.warn('The Beast has lost his tongue:', e));
  const finds = new Finds(town.finds, BASE, { renderer, scene, camera, anisotropy: aniso }); seek = finds;
  const stirring = arms.load(BASE, renderer, scene, camera).catch((e) => console.warn('Nothing stirs in the lake:', e));
  if (params.has('test')) window.newent = { kebabHouse, wound, yourBack, contend, heSays,  kebabGroups, kebabLight, foodFight, order, gaze, behind, takeMe, get claimed() { return claimed; }, clues, get telling() { return telling; }, meeting, wear, wearView, storm, trifles, pubLight, answers, jig, journey, conductor, keepsake, slot, behold, reels, cut, below, vile, roost, eagleView, seen, tell, get aside() { return aside; }, get lifted() { return lifted; }, warp, grateful, teleport, jump, landing, doorway, doorwayView, shared, mats, pubMats, heavens, moon, ambient, get ascent() { return ascent; }, readyAscent, enough, ending, bigTop, bigTopView, open, intoLight, finale, redRoom, fetchEnding, stand, opening, narration, PUZZLES, quest, halls, hallView, trials, ways, gates, life, onions, onionView, startOver, actions, collection, showCollection, machines, playGame, purse, tokens, brass, get game() { return game; }, patrons, carousel, owls, crows, birds, train, raptors, grounds, haunting, mouths, taverns, clubbers, clubShow, shops, fronts, doors, swap, globe, found, rooms, finds, town, map, stream, ready, repaint, update, render, player, wx, physics, terrain, camera, watcher, scene, renderer, lamps, mh, stMary, lake, deep, arms, patches, cull, recentre, post, built, orbs, wisps, fires, beast, him, waking, prepareSpeech, SPEECHES, stirring, meeting, portrait, sound, HOME, get title() { return title; }, get arriving() { return arriving; }, QUALITY, level, play: () => { arrive(1); }, info: () => ({ ...renderer.info.render, ...renderer.info.memory }) };
  if (!params.has('test') || params.has('live')) renderer.setAnimationLoop(frame); // `?test&live`: the real loop as well, for what only goes wrong in that
}

start().catch((e) => { console.error(e); bindUI().fail('The town failed to load. Reload the page, and if it keeps happening check that the whole site folder was copied to the server.'); });

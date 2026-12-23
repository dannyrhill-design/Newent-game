import { along, beside } from './streets.js';

/**
 * Where everything stands. Metres from the Market House: x east, z south.
 *
 * Frontages follow the open building outlines and the street centrelines.
 * The open data has gaps and merges whole terraces into single shapes, so fronts
 * are split and drawn from about a hundred public photographs (see credits.html):
 * storeys, walls, paint, roofs, dormers, bays, arches and how the ground floor is
 * set out. Plots marked `listed` also follow the listed building's description.
 * Widths are best fits. A few plots no photograph shows are still invented.
 * Shop names are real, in the order of the council's 2025 survey of Newent's shops;
 * where each one starts and stops along its terrace is a best fit.
 * Terraces with a `street` are strung along its centreline between two distances.
 * Each terrace runs left to right as seen from the street.
 */
export const MARKET_HOUSE = { x: -2.23, z: -0.15, dx: 0.791, dz: 0.612, length: 9.57, width: 6.8 };

const h = (w, storeys, wall, roof, o = {}) => ({ w, storeys, wall, roof, ...o });

/** Paint colours, taken from photographs. */
const OCHRE = [1.05, 0.88, 0.56], LIME = [1.05, 1.03, 0.98], CREAM = [1.04, 0.98, 0.82], PINK = [1.02, 0.7, 0.72], ROSE = [0.95, 0.52, 0.5], SKY = [0.62, 0.86, 0.95], RED = [1.05, 0.88, 0.8], DARK = [0.72, 0.62, 0.58];
const WHITE = [0.95, 0.94, 0.9], BLACK = [0.08, 0.08, 0.085], GREEN = [0.12, 0.27, 0.23], WINE = [0.36, 0.09, 0.13], NAVY = [0.14, 0.18, 0.34];
const whitelint = { lintel: WHITE, trim: WHITE }, plain = { lintel: null, trim: WHITE };

export const TERRACES = [
  { id: 'court-lane-corner', from: [-9.5, -19.2], to: [2.6, -15.4], depth: 8.5, plots: [
    h(3.5, 2, 'plaster', 'slate', { shop: 'SPAR', paint: CREAM, parapet: 3, windows: 2, front: [0.4, 0.4, 0.42], trim: WHITE }), h(3.1, 3, 'whitebrick', 'slate', { shop: 'A CUT ABOVE', paint: LIME, parapet: 1, windows: 2, lintel: BLACK, trim: WHITE, front: WHITE }), h(6.1, 3, 'timber', 'slate', { shop: 'GOOCH SPORTS', paint: LIME, front: WHITE, trim: WHITE, jetty: 0.35, sag: 0.25, cross: true })] },
  { id: 'church-street-north', from: [6.4, -16.2], to: [48, -42.5], depth: 8.5, plots: [
    h(8, 2, 'whitebrick', 'clay', { shop: 'SEYMOUR NEWS', paint: LIME, windows: 3, lintel: [0.5, 0.3, 0.24], trim: WHITE, front: WINE, sag: 0.12 }),
    h(6.6, 2, 'brick', 'slate', { shop: 'THE PATCHWORK BASKET', plate: 'CHURCH STREET', paint: RED, cross: 'plain', arched: true, windows: 3, trim: WHITE, front: WHITE }),
    h(6.6, 2, 'brick', 'clay', { shop: 'THE RUNCIBLE SPOON', paint: DARK, windows: 2, ...whitelint, front: BLACK, sag: 0.2 }),
    h(5, 3, 'whitebrick', 'clay', { paint: LIME, windows: 1, ...plain, shop: 'TO LET', front: BLACK, sag: 0.15 }),
    h(7, 2, 'brick', 'slate', { shop: 'IDEAL CARPETS', windows: 3, ...whitelint, front: WINE }),
    h(7.2, 2, 'brick', 'slate', { shop: 'TO LET', windows: 2, ...whitelint, front: WHITE }),
    h(8.6, 3, 'brick', 'clay', { shop: 'NEWENT PILATES STUDIO', windows: 2, trim: WHITE, lintel: [0.5, 0.36, 0.3], front: GREEN })] },
  { id: 'church-street-mid-north', street: 'church', side: -1, s: [65, 97], off: 5.9, depth: 8.5, plots: [
    h(7, 3, 'brick', 'clay', { shop: "ERROL'S COURTYARD CAFE", windows: 2, trim: WHITE, lintel: [0.5, 0.36, 0.3], front: BLACK }),
    h(9.5, 3, 'whitebrick', 'clay', { shop: 'SHAMBLES CHARITY SHOP', paint: CREAM, windows: 3, lintel: GREEN, trim: WHITE, front: GREEN, dormers: 1, sag: 0.15, listed: '20 Church Street' }),
    h(5, 2, 'whitebrick', 'clay', { paint: CREAM, ground: 'a', dormers: 1, windows: 1, lintel: GREEN, trim: WHITE }), h(10, 2, 'whitebrick', 'slate', { label: 'DFEGA SOLICITORS', paint: CREAM, ground: 'bdwb', windows: 3, trim: WHITE, lintel: BLACK })] },
  { id: 'opposite-apse', from: [18.6, -13.2], to: [10.1, -7.7], depth: 6.4, plots: [
    h(10.1, 2, 'brick', 'clay', { shop: 'BOMBAY KITCHEN', ivy: 0.3, sag: 0.2, sideWindows: true })] },
  { id: 'church-street-south', from: [48.6, -30], to: [20.4, -14.9], depth: 9, plots: [
    h(8, 2, 'whitebrick', 'slate', { shop: 'TO LET', paint: LIME, cross: 'plain', windows: 2, trim: WHITE, lintel: null, front: WHITE }),
    h(4.4, 2, 'whitebrick', 'clay', { shop: 'AJ BARBERS', paint: LIME, windows: 1, bays: 1.7, trim: WHITE, front: BLACK, cornice: BLACK }), h(4.4, 2, 'whitebrick', 'clay', { shop: 'SIZZLING WOK', paint: LIME, windows: 1, bays: 2, trim: WHITE, front: WINE, cornice: BLACK }),
    h(3.6, 2, 'whitebrick', 'clay', { shop: 'NEW START CAT RESCUE', paint: LIME, windows: 1, bays: 1.6, trim: WHITE, front: BLACK, cornice: BLACK }), h(3.2, 2, 'plaster', 'clay', { shop: "PEGGY'S SANDWICH BAR", paint: LIME, trim: WHITE }),
    h(5, 2, 'brick', 'clay', { shop: 'COBBLERS', dormers: 2, ...whitelint, listed: '7 Church Street' }), h(3.8, 3, 'plaster', 'clay', { shop: 'NERDS BARBERS', paint: LIME, trim: WHITE, listed: '5 Church Street' })] },
  { id: 'george-row', street: 'church', side: 1, s: [99, 58], off: 5.9, depth: 9, plots: [
    h(4.9, 2, 'timber', 'clay', { paint: OCHRE, ground: 'dw', windows: 1, cross: true, barge: WHITE, trim: WHITE, ivy: 0.2, listed: '25 and 27 Church Street' }), h(4.9, 2, 'timber', 'clay', { paint: OCHRE, ground: 'dw', windows: 1, cross: true, barge: WHITE, trim: WHITE }), h(5, 2, 'timber', 'clay', { paint: OCHRE, ground: 'wd', windows: 1, cross: true, barge: WHITE, trim: WHITE }),
    h(13, 3, 'brick', 'clay', { label: 'THE GEORGE HOTEL', ground: 'wwab', windows: 4, paint: DARK, band: WHITE, trim: WHITE, lintel: null, base: BLACK, sag: 0.12 }),
    h(13, 2, 'brick', 'clay', { label: 'NEWENT BARBERS SHOP', dormers: 3, windows: 5, ground: 'dwwdw', paint: RED, ...whitelint, cornice: BLACK, listed: '17 and 19 Church Street' })] },
  { id: 'church-street-mid-south', street: 'church', side: 1, s: [148, 107], off: 6.2, depth: 9, plots: [
    h(8, 3, 'brick', 'clay', { paint: RED, windows: 2, ground: 'dw', ...whitelint }), h(6.4, 2, 'whitebrick', 'clay', { paint: LIME, dormers: 1, windows: 2, ground: 'wd', ...plain, base: BLACK, sag: 0.2 }),
    h(9.6, 3, 'timber', 'clay', { paint: LIME, base: BLACK, ground: 'wdw', windows: 3, gable: true, jetty: 0.2, trim: WHITE, sag: 0.2, listed: '33 Church Street' }), h(10.4, 3, 'plaster', 'slate', { paint: CREAM, windows: 4, ground: 'wdww', doorcase: true, lintel: null, cornice: WHITE, trim: WHITE }),
    h(6.6, 2, 'brick', 'slate', { shop: 'TO LET', windows: 2, ...whitelint, cornice: WHITE, front: WHITE })] },
  { id: 'black-dog', street: 'church', side: 1, s: [199, 154], off: 6.4, depth: 9, plots: [
    h(16.6, 2, 'whitebrick', 'clay', { sign: 'dog', label: 'THE BLACK DOG', paint: CREAM, base: BLACK, windows: 4, ground: 'wwdww', cornice: BLACK, trim: WHITE, lintel: null, sideWindows: true, sag: 0.12, listed: 'The Black Dog' }),
    h(9, 2, 'brick', 'clay', { label: 'TIME HAIRDRESSING', paint: RED, ground: 'bdwdw', windows: 3, band: WHITE, keystones: true, ...whitelint, listed: '45 and 47 Church Street' }), h(5.8, 3, 'brick', 'clay', { paint: RED, ground: 'wd', doorcase: true, windows: 2, keystones: true, ...whitelint, listed: '43 Church Street' }),
    h(6.6, 2, 'whitebrick', 'clay', { paint: CREAM, dormers: 1, ground: 'wd', ...plain, listed: '39 and 41 Church Street' }), h(6.6, 2, 'whitebrick', 'clay', { paint: LIME, dormers: 1, ground: 'dw', base: BLACK, ...plain, listed: '39 and 41 Church Street' })] },
  { id: 'church-street-east-north', street: 'church', side: -1, s: [168, 184], off: 6.6, depth: 8.5, plots: [
    h(11, 3, 'plaster', 'clay', { paint: OCHRE, windows: 4, ground: 'wwdw', quoins: true, cornice: [0.5, 0.48, 0.42], trim: WHITE, hipped: true, sideWindows: true, label: 'CHURCH HOUSE', listed: 'Church House' }), h(5, 3, 'plaster', 'clay', { paint: OCHRE, windows: 1, ground: 'wd', quoins: true, trim: WHITE, listed: 'Church House' })] },
  { id: 'church-street-end', street: 'church', side: -1, s: [184.4, 204], off: 6.4, depth: 8, plots: [
    h(14, 2, 'timber', 'clay', { dormers: 2, windows: 4, ground: 'wdwdw', base: NAVY, trim: WHITE, sag: 0.35, paint: LIME, listed: '30 and 32 Church Street' }), h(6, 2, 'timber', 'clay', { cross: true, jetty: 0.35, windows: 1, paint: LIME, trim: WHITE, listed: '30 and 32 Church Street' })] },
  { id: 'church-street-far-end', street: 'church', side: -1, s: [212, 236], off: 7, depth: 8.5, plots: [
    h(9, 2, 'whitebrick', 'slate', { ivy: 0.4 }), h(8, 2, 'plaster', 'clay', { sag: 0.25 }), h(8, 2, 'brick', 'clay', {})] },
  { id: 'broad-street-south', from: [-14.1, -13.7], to: [-64.3, -20.8], depth: 9, plots: [
    h(12, 2, 'brick', 'clay', { label: 'THE RED LION', plate: 'BROAD STREET', paint: DARK, ground: 'wwdww', windows: 3, sideWindows: true, ...whitelint, sag: 0.15, listed: 'The Red Lion' }),
    h(9.5, 2, 'plaster', 'clay', { shop: 'CRUSTY LOAF BAKERY', paint: CREAM, windows: 2, tall: 0.4, dormers: 1, front: GREEN, trim: WHITE, listed: '4 and 6 Broad Street' }),
    h(14.5, 2, 'brick', 'clay', { label: 'BANK HOUSE', paint: RED, dormers: 2, windows: 5, ground: 'wwdww', doorcase: true, tall: 0.4, quoins: true, steps: true, pediment: true, ...whitelint, keystones: true, listed: '8 Broad Street' }),
    h(4, 3, 'whitebrick', 'slate', { shop: 'EASY LIVING SOLUTIONS', paint: LIME, windows: 2, trim: WHITE, lintel: null, parapet: 1 }), h(3.8, 3, 'whitebrick', 'slate', { shop: 'VIP NAILS', paint: LIME, windows: 2, trim: WHITE, lintel: null, parapet: 1 }), h(8, 2, 'plaster', 'clay', { shop: 'MANNA HOUSE', paint: CREAM, trim: WHITE, dormers: 1, sideWindows: true, listed: 'corner of Culver Street' })] },
  { id: 'culver-corner', from: [-77, -18.5], to: [-85.8, -45.5], depth: 8.5, plots: [
    h(6, 2, 'whitebrick', 'clay', { shop: 'THE TUDOR FISH & CHIP SHOP', paint: LIME, trim: WHITE, front: BLACK, windows: 1, bars: [4, 3], lintel: null, cross: true, tall: 0.3, listed: '14 Broad Street' }),
    h(5, 2, 'whitebrick', 'clay', { shop: 'SMITHS OF NEWENT', paint: LIME, windows: 1, arched: true, trim: WHITE, front: [0.1, 0.3, 0.55], dormers: 1, listed: '16 Broad Street' }),
    h(7, 2, 'plaster', 'clay', { paint: CREAM, trim: WHITE, ground: 'wdw', dormers: 1, windows: 3, listed: '18 Broad Street' }), h(10.4, 4, 'brick', 'slate', { paint: RED, windows: 5, ground: 'wwdww', doorcase: true, quoins: true, ...whitelint, cornice: WHITE, ivy: 0.3, listed: '20 Broad Street' })] },
  { id: 'culver-street-west', from: [-83, 9.4], to: [-79.6, -11.6], depth: 7.5, plots: [
    h(6.4, 2, 'brick', 'clay', { paint: RED, ground: 'dw', windows: 2, trim: WHITE, lintel: [0.5, 0.34, 0.28] }), h(9.2, 2, 'timber', 'clay', { paint: LIME, ground: 'wdb', base: BLACK, windows: 2, dormers: 2, door: [0.7, 0.36, 0.46], trim: WHITE, sag: 0.35, listed: '5 Culver Street' }),
    h(5.7, 2, 'timber', 'clay', { paint: ROSE, ground: 'dw', windows: 2, trim: WHITE, sag: 0.25, listed: '1 Culver Street' })] },
  { id: 'culver-street-east', from: [-67.6, -10.6], to: [-75.8, 36.4], depth: 7.5, plots: [
    h(6.2, 2, 'brick', 'clay', { paint: RED, ground: 'dw', windows: 2, ...plain, sag: 0.1 }), h(6.2, 2, 'brick', 'clay', { paint: RED, ground: 'wd', windows: 2, ...plain }), h(6.4, 2, 'brick', 'clay', { paint: DARK, ground: 'dw', windows: 2, ...plain, sag: 0.15 }),
    h(5, 2, 'plaster', 'clay', { paint: SKY, ground: 'wd', windows: 1, trim: WHITE }), h(7, 2, 'plaster', 'clay', { paint: ROSE, ground: 'wdw', windows: 2, trim: WHITE }), h(6, 2, 'plaster', 'clay', { paint: CREAM, ground: 'dw', windows: 2, trim: WHITE }),
    h(11, 2, 'whitebrick', 'clay', { paint: CREAM, ground: 'wwda', windows: 4, dormers: 2, tall: 0.5, trim: WHITE, lintel: null, sag: 0.15 })] },
  { id: 'square-west', from: [-16.2, 5.6], to: [-15.1, -4.4], depth: 8.5, plots: [
    h(10.1, 2, 'brick', 'clay', { plate: 'MARKET SQUARE', paint: RED, arched: true, windows: 4, ground: 'wdww', trim: WHITE, lintel: null, sag: 0.1, listed: true })] },
  { id: 'square-south', from: [6.6, 18], to: [-11.1, 8.1], depth: 8.5, plots: [
    h(6.6, 3, 'brick', 'slate', { paint: RED, windows: 2, ground: 'wd', lintel: BLACK, trim: WHITE, plate: 'JOE MEEK WAS BORN HERE' }), h(6.8, 3, 'brick', 'slate', { paint: RED, windows: 2, ground: 'dw', lintel: BLACK, trim: WHITE }), h(6.9, 2, 'timber', 'clay', { paint: LIME, shop: 'TO LET', front: BLACK, windows: 2, dormers: 1, trim: WHITE, sag: 0.2, listed: true })] },
  { id: 'square-south-west', from: [-11.1, 8.1], to: [-17.8, 6.7], depth: 8.5, plots: [h(6.8, 2, 'timber', 'clay', { paint: LIME, shop: 'TO LET', front: BLACK, windows: 2, dormers: 1, trim: WHITE, listed: true })] },
  { id: 'bury-bar-lane', from: [17.7, 25.7], to: [9.4, 21.4], depth: 12, plots: [h(9.3, 2, 'brick', 'slate', { label: 'ALBION HOUSE', paint: RED, ground: 'wdw', windows: 3, surrounds: true, doorcase: true, door: [0.12, 0.3, 0.55], ...whitelint, cornice: WHITE, hipped: true, tall: 0.3, listed: 'Albion House' })] },
  { id: 'bury-bar-lane-north', from: [20.5, 0], to: [38.6, 20.6], depth: 5.2, plots: [
    h(5, 2, 'plaster', 'clay', { paint: LIME, ground: 'dw', windows: 1, trim: WHITE, sag: 0.15 }), h(9, 2, 'plaster', 'clay', { shop: 'TO LET', paint: LIME, windows: 2, bars: [4, 2], front: [0.75, 0.62, 0.08], trim: WHITE }), h(6.7, 2, 'brick', 'clay', { paint: RED, ground: 'wd', windows: 2, trim: WHITE }), h(6.7, 2, 'brick', 'clay', { paint: DARK, ground: 'dw', windows: 2, trim: WHITE })] },
  { id: 'broad-street-north', from: [-36, -28], to: [-18.6, -29.2], depth: 9, plots: [
    h(9, 2, 'plaster', 'clay', { shop: 'FLOWERCRAFT FLORIST', paint: OCHRE, front: WHITE, trim: WHITE, windows: 2, dormers: 2, listed: '9 to 17 Broad Street' }), h(8.4, 3, 'whitebrick', 'clay', { shop: 'ASHTON & DANIEL OPTOMETRIST', paint: CREAM, windows: 3, front: WHITE, trim: WHITE, lintel: null, base: BLACK, sag: 0.2, listed: '3 and 5 Broad Street' })] },
  { id: 'broad-street-north-west', from: [-60, -38.5], to: [-38, -29.5], depth: 9, plots: [
    h(8, 2, 'brick', 'clay', { label: 'NEWENT CIRCLE CLUB', enter: true, paint: DARK, windows: 3, trim: WHITE, lintel: null }), h(4, 2, 'plaster', 'clay', { shop: 'TO LET', paint: LIME, front: WHITE, windows: 1, dormers: 1, trim: WHITE }), h(4, 2, 'plaster', 'clay', { shop: 'GO LOCAL', paint: LIME, front: WHITE, windows: 1, dormers: 1, trim: WHITE }), h(7.7, 3, 'plaster', 'clay', { shop: 'DAY LEWIS PHARMACY', paint: OCHRE, front: WHITE, windows: 2, hipped: true, trim: WHITE })] },
  { id: 'broad-street-bend', street: 'broad', side: 1, s: [134, 80], off: 6.4, depth: 9, plots: [
    h(8, 2, 'whitebrick', 'clay', { shop: 'GREAT OAKS HOSPICE SHOP', paint: OCHRE, front: [0.3, 0.12, 0.12], trim: WHITE, windows: 2, lintel: null, listed: '39 Broad Street' }), h(9, 2, 'whitebrick', 'clay', { shop: 'ZAZA PIZZA', paint: LIME, front: GREEN, trim: WHITE, windows: 3, lintel: null, dormers: 2 }),
    h(7.5, 2, 'plaster', 'clay', { shop: 'YOU BY MICA B', paint: LIME, front: WHITE, trim: WHITE, jetty: 0.3, dormers: 1, listed: '35 Broad Street' }), h(8, 2, 'timber', 'clay', { shop: 'INGRAMS', paint: LIME, trim: WHITE, front: BLACK, jetty: 0.35, dormers: 1, sag: 0.3, listed: '31 and 33 Broad Street' }),
    h(6, 2, 'plaster', 'clay', { shop: "SMITH'S FUNERAL SERVICES", paint: CREAM, trim: WHITE, dormers: 1, listed: '29 Broad Street' }), h(14, 2, 'brick', 'clay', { shop: 'PREMIER EXPRESS', paint: RED, ...whitelint, front: WHITE, dormers: 3, windows: 5, listed: '27 Broad Street' })] },
  { id: 'broad-street-top-east', street: 'broad', side: 1, s: [181, 145], off: 6.6, depth: 9, plots: [
    h(9, 2, 'brick', 'clay', { paint: RED, ground: 'wdw', cross: 'plain', trim: WHITE }), h(10, 2, 'brick', 'clay', { shop: 'TO LET', paint: RED, cross: 'plain', ...whitelint, front: [0.35, 0.1, 0.1] }), h(8, 2, 'whitebrick', 'slate', { shop: "NICO'S HAIR", paint: LIME, trim: WHITE, lintel: null, sag: 0.15 }), h(9, 3, 'plaster', 'slate', { shop: 'KAM WAH', paint: CREAM, trim: WHITE })] },
  { id: 'broad-street-top-west', street: 'broad', side: -1, s: [128, 147], off: 7, depth: 9, plots: [
    h(5, 3, 'whitebrick', 'slate', { shop: 'GMT COMPUTING', paint: LIME, windows: 1, trim: WHITE, lintel: null, front: GREEN }), h(5, 3, 'whitebrick', 'slate', { shop: "BROADY'S HAIR & BEAUTY", paint: LIME, windows: 1, trim: WHITE, lintel: null, front: GREEN }), h(4.5, 3, 'brick', 'slate', { shop: 'THE NEWENT TANDOORI', windows: 2, trim: WHITE, lintel: null, front: [0.3, 0.55, 0.48] }), h(4.5, 3, 'brick', 'slate', { shop: 'THE CHILLOUT ZONE', windows: 2, trim: WHITE, lintel: null })] },
  { id: 'high-street-foot', street: 'high', side: 1, s: [34, 5], off: 6, depth: 9, plots: [
    h(7, 2, 'whitebrick', 'clay', { shop: 'GOOD NEWS CENTRE', paint: LIME, front: [0.24, 0.17, 0.12], windows: 2, dormers: 1, trim: WHITE, lintel: null, listed: "Verger's House" }), h(5, 2, 'timber', 'clay', { paint: LIME, cross: true, jetty: 0.35, windows: 1, ground: 'w', sag: 0.2, listed: "Verger's House" }),
    h(9.4, 2, 'brick', 'clay', { label: 'CHIDLEY HOUSE', paint: DARK, windows: 2, ground: 'wdw', arched: true, doorcase: true, trim: WHITE, sag: 0.3, listed: "house beside the Verger's House" }), h(7.6, 2, 'brick', 'slate', { shop: 'STEVE GOOCH', front: GREEN, windows: 2, hipped: true })] },
  { id: 'devonia', street: 'high', side: 1, s: [131, 95], off: 6.5, depth: 9, plots: [
    h(9, 2, 'whitebrick', 'clay', { paint: CREAM, sag: 0.25 }), h(13, 2, 'plaster', 'slate', { paint: LIME, dormers: 3, windows: 5, ground: 'wwdww', trim: WHITE, listed: 'Devonia' }), h(7, 2, 'brick', 'clay', { ivy: 0.4, trim: WHITE }), h(7, 2, 'brick', 'slate', { trim: WHITE })] },
  { id: 'high-street-west', street: 'high', side: -1, s: [42, 95], off: 6.6, depth: 9, plots: [
    h(9, 2, 'brick', 'slate', { plate: 'HIGH STREET', shop: 'TO LET', paint: RED, sideWindows: true, dormers: 2, windows: 2, tall: 0.4, ...whitelint, front: WHITE }), h(11, 2, 'brick', 'slate', { paint: RED, windows: 4, ground: 'wdwdw', dormers: 2, trim: WHITE }), h(10, 3, 'plaster', 'slate', { paint: CREAM, windows: 4, ground: 'wdwd', trim: WHITE }), h(9, 3, 'brick', 'slate', { paint: DARK, windows: 3, ground: 'wda', trim: WHITE }), h(14, 2, 'brick', 'clay', { paint: RED, windows: 5, ground: 'wdwdw', dormers: 2, trim: WHITE })] },
  { id: 'high-street-cottages', street: 'high', side: -1, s: [99, 135], off: 6.6, depth: 8, plots: [
    h(11, 2, 'timber', 'clay', { label: 'LINWOOD COTTAGE', paint: LIME, ground: 'bdww', windows: 3, dormers: 2, steps: true, trim: WHITE, sag: 0.3, listed: 'Linwood Cottage' }), h(5.4, 2, 'timber', 'clay', { paint: LIME, cross: true, jetty: 0.3, windows: 1, ground: 'wd', trim: WHITE, listed: 'Noent House' }), h(6.6, 2, 'plaster', 'slate', { paint: CREAM, ground: 'dw', windows: 2, trim: WHITE }), h(5.4, 2, 'plaster', 'clay', { paint: [0.52, 0.52, 0.5], ground: 'wd', windows: 1, trim: WHITE }), h(7.6, 2, 'whitebrick', 'clay', { label: 'THE OLD MALT HOUSE', paint: CREAM, ground: 'wdw', windows: 2, hipped: true, door: [0.8, 0.68, 0.38], trim: WHITE, lintel: null })] },
  { id: 'malthouse', street: 'high', side: -1, s: [140, 190], off: 6.6, depth: 9.5, plots: [
    h(14, 2, 'brick', 'clay', { label: 'THE MALT HOUSE', paint: RED, dormers: 2, windows: 3, ground: 'wdw', doorcase: true, ...whitelint, cornice: [0.75, 0.52, 0.42], listed: 'The Malthouse' }), h(20, 2, 'brick', 'clay', { paint: DARK, dormers: 3, windows: 6, ground: 'wwdwdww', steps: true, trim: WHITE, lintel: null, sag: 0.2, listed: 'The Poplars and the Mulberry Tree' }), h(16, 2, 'plaster', 'clay', { paint: CREAM, dormers: 1, windows: 5, ground: 'wdwww', trim: WHITE, sag: 0.2, listed: 'Shirley House' })] },
  { id: 'high-street-far-east', street: 'high', side: 1, s: [190, 148], off: 7, depth: 9, plots: [
    h(8, 2, 'brick', 'slate', { paint: DARK, windows: 2, bays: 1.9, dormers: 1, ground: 'wd', band: WHITE, trim: WHITE, lintel: null }), h(8, 2, 'brick', 'clay', { paint: RED, windows: 2, ground: 'wda', trim: WHITE }), h(9, 2, 'plaster', 'clay', { paint: [1.02, 0.88, 0.78], windows: 3, ground: 'wdw', trim: WHITE, sag: 0.25 }), h(16, 2, 'whitebrick', 'slate', { paint: LIME, tall: 0.6, dormers: 3, windows: 3, ground: 'abdw', sideWindows: true, trim: WHITE, lintel: null })] },
];

/** Brick and stone boundary walls, as polylines. */
export const WALLS = [
  { pts: [[-10, -27.5], [-12.5, -45], [-12, -62]], h: 1.8 },
  { pts: [[-21.6, -37], [-22.6, -50]], h: 1.8 },
  { pts: [[21, 29], [27, 38]], h: 1.4 },
  { pts: [[50.6, -47.4], [44, -62], [36, -78]], h: 1.9, gap: 0.6 },
  { pts: [[56.2, -51], [49, -66]], h: 1.8 },
  { pts: [[84, -70], [72, -92], [57, -112], [55, -140]], h: 1.6, gap: 0.5 },
  { pts: [[55, -140], [70, -153], [112, -158]], h: 1.6, gap: 0.35 },
  { pts: [[138.6, -101.5], [131.5, -128], [112, -158]], h: 1.7 },
  { pts: [[177.5, -100.5], [190, -106], [204, -111.5], [218, -112.5], [232, -102]], h: 1.5, gap: 0.4 },
  { pts: [[213, -127], [214, -142]], h: 1.6 },
  { pts: [[-62, -42.8], [-55, -52], [-46, -62]], h: 1.9 },
  { pts: [[-98.5, -110], [-90, -113]], h: 1.8 },
  { pts: [[-103, -139], [-86, -142]], h: 1.8 },
  { pts: [[-116.6, -176], [-119.5, -186], [-124.5, -197]], h: 1.9 }, // the forecourt of Redwood House, open where the drive goes in
  { pts: [[-129.5, -206], [-131, -209.5]], h: 1.9 },
  { pts: [[-131, -163], [-146, -152]], h: 1.7 },
  { pts: [[-131, -178], [-146, -166]], h: 1.7 },
  { pts: [[-117.5, -178], [-108, -181]], h: 1.8 },
  { pts: [[-166, -218], [-178, -211]], h: 1.8 },
  { pts: [[-136, -222], [-126, -227]], h: 1.8, gap: 0.5 },
  { pts: [[-17.8, 6.9], [-24.5, 5.5]], h: 2.2 },
];

/** Front left corner, direction and size of a mapped outline, given its middle and the way it faces. */
const outline = (cx, cz, nx, nz, w, depth) => { const l = Math.hypot(nx, nz), n = [nx / l, nz / l], dx = n[1], dz = -n[0]; return { x: cx + (n[0] * depth - dx * w) / 2, z: cz + (n[1] * depth - dz * w) / 2, dx, dz, w, depth }; };
const venue = (v, door, out) => { const at = (x, z) => [v.x + v.dx * x - v.dz * z, v.z + v.dz * x + v.dx * z]; return { ...v, door, way: [...at(door, 1.4), ...at(door, out)] }; };
/** Two more buildings to walk into, on their mapped outlines. `door` is how far along the front the way in is; `way` the path up to it. */
export const VENUES = [
  { name: 'CHAMBER 22', room: 'Chamber 22', kind: 'chamber', ...venue(outline(-113.4, -57.4, 0.86, -0.51, 11.5, 19.7), 5.75, 14) },
  { name: 'NEWENT LIBRARY', room: 'Newent Library', kind: 'library', ...venue(outline(-120.5, -110.4, 0.897, -0.442, 26.5, 7.3), 13.2, 3.4) },
];

/** glow: 'steady' | 'flicker' | 'dead'. Positions checked against the kerb line. */
export const LAMPS = [
  { x: 3.6, z: -2.3, glow: 'flicker' },
  { x: -10.6, z: -10.6, glow: 'steady' },
  { x: 22.4, z: -25.3, glow: 'flicker' },
  { x: -36, z: -18.6, glow: 'steady' },
  { x: 12.6, z: 10.6, glow: 'dead' },
  { x: 41.3, z: -28.5, glow: 'steady' },
  { x: 24.4, z: 25.5, glow: 'flicker' },
  { x: -18.6, z: -24.2, glow: 'dead' },
  ...[['church', 58, -1, 'steady'], ['church', 80, 1, 'dead'], ['church', 113, -1, 'flicker'], ['church', 126, 1, 'steady'], ['church', 150, -1, 'dead'], ['church', 170, 1, 'steady'], ['church', 186, -1, 'flicker'], ['church', 206, 1, 'steady'], ['church', 228, -1, 'dead'],
    ['broad', 71, 1, 'flicker'], ['broad', 90, -1, 'steady'], ['broad', 108, 1, 'dead'], ['broad', 124, -1, 'steady'], ['broad', 141, 1, 'flicker'], ['broad', 158, -1, 'steady'], ['broad', 175, 1, 'dead'],
    ['high', 20, -1, 'steady'], ['high', 41, 1, 'flicker'], ['high', 64, -1, 'dead'], ['high', 88, 1, 'steady'], ['high', 112, -1, 'flicker'], ['high', 137, 1, 'dead'], ['high', 160, -1, 'steady'], ['high', 186, 1, 'flicker'],
  ].map(([street, s, side, glow]) => { const [x, z] = beside(street, s, side, 4.1); return { x, z, glow }; }),
  { x: 82.4, z: -99.5, glow: 'flicker' },
];

export const TREES = [
  [25, 1, 1.15], [33, 9, 0.9], [38, -4, 1.2], [29, -5, 0.8], [2, 33, 1], [22, 34, 1.2], [-9, 27, 1.1], [-22, 16, 1], [-7, -35, 1], [-27, -46, 1.2],
  [12, -36, 1], [-5, -52, 1.1], [44, 14, 1.2], [36, 33, 1], [-24, 30, 1.2], [62, -72, 1], [48, 0, 1], [59.1, -18.8, 1.2], [-44, -44, 1], [6, 47, 1.2], [8.7, 5.6, 0.72],
  // churchyard and beyond
  [98, -84, 1.35], [128, -101, 1.2], [116, -138, 1.3], [66, -121, 1.25], [80, -149, 1.4], [121, -150, 1.2], [140, -124, 1.1], [152, -130, 1.2], [41, -92, 1.1], [62, -80, 1],
  [208, -104, 1.2], [231, -90, 1.1], [222, -132, 1.2], [238, -122, 1.2], [166, -133, 1.1], [196, -78, 1.2],
  [-52, -60, 1.1], [-70, -84, 1.2], [-62, -104, 1.3], [-66, -8, 0], [-100, -10, 1.2], [-128, -48, 1.2], [-98, -40, 1], [-130, -118, 1.3], [-120, -124, 1.1],
  [-156, -166, 1.2], [-92, -190, 1.3], [-104, -206, 1.2], [-122, -232, 1.3], [-160, -196, 1.1], [-176, -224, 1.2], [-150, -282, 1.3], [-166, -300, 1.2], [-212, -300, 1.2], [-196, -334, 1.3], [-222, -326, 1.2], [-184, -330, 1.2],
].filter((t) => t[2]);

/** Yews and cypresses, dark all winter: x, z, height, width. */
export const EVERGREENS = [
  [96.6, -73.8, 7.5, 3.4], [86.4, -77.5, 7, 3.2], [74, -104, 9, 4.6], [94.5, -94, 5.5, 2.2], [81.6, -98.6, 4.5, 1.7], [110, -92, 10, 5], [130, -112, 15, 4.6], [122, -128, 9, 5], [66, -146, 14, 4.4], [98, -152, 10, 5.4], [134, -140, 13, 4],
  [48, -100, 12, 4], [-88, -150, 9, 4.5], [-134, -140, 13, 4.2], [-90, -158, 12, 4], [-140, -270, 13, 4.4], [-216, -312, 14, 4.6],
];

/** St Mary's: `x, z` is the south-west corner of the nave and (dx,dz) runs east along it. From the mapped outline. */
export const CHURCH = { x: 76.1, z: -111.4, dx: 0.985, dz: -0.172 };
export const CHURCHYARD = {
  bounds: [[94, -71], [137, -101], [130.5, -128], [111, -156], [71, -151], [56.5, -139], [58.5, -112], [73.5, -92], [85, -71.5]],
  paths: [[[93.5, -66.5], [91.6, -74], [86.6, -98], [85.6, -105.6]], [[86.8, -98], [104, -107], [120, -119], [121, -130]]],
  /** Railed front along Church Street, from here to here. */
  front: [104.5, 164], gate: [92.35, -71.36],
};

export const CARS = [
  { x: 25, z: -20.4, a: 1.03 }, { x: -24.1, z: -16.7, a: 1.72 }, { x: 24.6, z: 13.6, a: -0.72 }, { x: -46, z: -21.9, a: 1.85 }, { x: -12.4, z: 3.4, a: 0.12 },
  ...[['church', 75, 1], ['church', 121, -1], ['church', 160, 1], ['broad', 86, 1], ['broad', 137, -1], ['high', 28, 1], ['high', 74, -1], ['high', 122, 1], ['high', 171, -1]].map(([street, s, side], i) => {
    const [x, z] = beside(street, s, side, 1.9), p = along(street, s);
    return { x, z, a: Math.atan2(p.dx, p.dz) + (i % 3 - 1) * 0.07 };
  }),
];

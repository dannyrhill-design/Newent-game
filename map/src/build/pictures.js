import * as THREE from 'three';

/**
 * Pictures for the surfaces of things, kept as small in memory as they can be. A picture takes sixteen times or more the
 * room it did as a file once it is unpacked, and the graphics card has a copy of its own: so ours is let go as soon as the
 * card has it, and on a phone the picture is made smaller first.
 */
const MOST = { colour: Infinity, detail: Infinity }; // pixels along the longer side; `detail` is bumps and shine, which are hard to see on a small screen
export function slim(on) { MOST.colour = on ? 1024 : Infinity; MOST.detail = on ? 512 : Infinity; }
export const most = (colour) => (colour ? MOST.colour : MOST.detail);

/** How big a picture of w by h is to be, if no side may be longer than `limit`. */
export function fitted(w, h, limit) { const k = Math.min(1, limit / Math.max(w, h)); return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))]; }

const PLAIN = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' };
async function unpack(blob, limit, more = {}) {
  const whole = await createImageBitmap(blob, { ...PLAIN, ...more }), [w, h] = fitted(whole.width, whole.height, limit); if (w === whole.width && h === whole.height) return whole;
  try { const small = await createImageBitmap(whole, { ...PLAIN, resizeWidth: w, resizeHeight: h, resizeQuality: 'high' }); whole.close(); return small; } catch { return whole; } // an old browser that can't: as it came
}

/**
 * Let go of our copy of a texture's picture once the graphics card has it. Should the card ever ask again (it was thrown
 * away and is wanted after all, or a phone took the card's memory back while you were in another app), `make` gives a new one:
 * three.js asks a picture whether it is `complete` only when it is about to hand it over.
 */
export function lend(texture, make) {
  const { source } = texture;
  texture.onUpdate = () => {
    const was = source.data; if (!was || was.lent) return; let asked = false; const { width, height, depth } = was;
    source.data = { lent: true, width, height, depth, get complete() { if (!asked) { asked = true; make().then((got) => { source.data = got; source.needsUpdate = true; }, (e) => { asked = false; console.warn('A picture could not be made again:', e); }); } return false; } };
    was.close?.();
  };
  return texture;
}

/** A texture from the bytes of a picture file. `colour`: whether it is what a surface looks like, and not how it is shaped; `more`: for createImageBitmap. */
export async function picture(blob, { colour = true, ...more } = {}) {
  const make = () => unpack(blob, most(colour), more), t = new THREE.Texture(await make()); t.needsUpdate = true; return lend(t, make);
}

/** A smaller copy of a drawing, and the drawing itself let go. */
export function shrunk(c, k) {
  const out = Object.assign(document.createElement('canvas'), { width: Math.round(c.width * k), height: Math.round(c.height * k) }), g = out.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, out.width, out.height); c.width = c.height = 0; return out;
}

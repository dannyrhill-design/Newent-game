import { packed } from '../build/props.js';

/** One of the puzzles' own models, ready for the scene. */
export async function model(stage, name) { const g = await packed(`${stage.base}models/puzzles/`, `${name}.json`); g.scene.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return g; }

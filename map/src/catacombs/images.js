/** Every file the catacombs can ask for, by name. Each address carries a mark of what is in the file, so an old copy is never used for a new one, and nothing is asked for that isn't there. */
const all = import.meta.glob('./files/**/*.*', { query: '?url', import: 'default', eager: true });
export const FILES = Object.fromEntries(Object.entries(all).map(([k, url]) => [k.replace('./files/', ''), url]));
export const PICTURES = Object.fromEntries(Object.entries(FILES).filter(([k]) => k.startsWith('pictures/')).map(([k, url]) => [k.replace(/^pictures\/|\.\w+$/g, ''), url]));
export const MODELS = Object.fromEntries(Object.entries(FILES).filter(([k]) => k.startsWith('models/')).map(([k, url]) => [k.replace(/^models\/|\.\w+$/g, ''), url]));
export const FIGURES = Object.fromEntries(Object.entries(FILES).filter(([k]) => k.startsWith('characters/')).map(([k, url]) => [k.replace(/^characters\/|\.\w+$/g, ''), url]));

/**
 * Every cut scene, for the owner's own page (deploy/newent-count/admin.php reads public/scenes.json, which must name these): `?show=death` and so
 * on opens the town, plays that one by itself, and goes back. Nothing is kept and nothing is counted. The endings have names of their own (saved.js, wins.js).
 */
export const SCENES = ['opening', 'beast', 'jig', 'flower-market', 'flower-library', 'flower-surgery', 'flower-club', 'flower-church', 'token', 'taco', 'sudden', 'death', 'death-hat', 'glass'];
/** Where to go when it is over: the owner's page if it was opened from there, or else the page of endings. */
export const after = ({ search = '' } = {}) => (new URLSearchParams(search).get('back') === 'admin' ? '/newent-count/admin.php#scenes' : './endings.html');

import fs from 'node:fs';
import { Terrain } from '../src/world/terrain.js';
import { Physics } from '../src/world/physics.js';
import { town as layTown } from '../src/world/town.js';
import { MIDWAY, GROUNDS, groundAt, GREEN } from '../src/world/grounds.js';
import { past } from '../src/world/area.js';
import { LINE } from '../src/world/line.js';
const t=new Terrain(JSON.parse(fs.readFileSync(new URL('../public/data/world.json', import.meta.url)))),p=new Physics(t),town=layTown(t.data,t,p);
const g=[];for(let o=60;o>=-60;o-=2){let r='';for(let s=-30;s<=124;s+=2){const[x,z]=MIDWAY.at(s,o);r+=t.lake?.signed(x,z)<0?'~':past(x,z)>0?'X':t.roadEdge(x,z)<0.3?'R':t.pathLines.distance(x,z)<0.9?'p':Math.abs(LINE.take(x,z)[0])<2.5?'=':groundAt(x,z)==='fayre'?'f':groundAt(x,z)?'g':'.'}g.push(String(o).padStart(4)+' '+r)}
console.log(g.join('\n'));
for(const a of [-40,-20,0,20,40]){console.log(a,[-10,10,30,50,70,90].map(s=>t.height(...MIDWAY.at(s,a)).toFixed(1)).join(' '))}
console.log('finds',town.finds.map(f=>[f.id,...MIDWAY.take(f.x,f.z).map(Math.round)]).filter(f=>f[1]>-30&&f[1]<120&&Math.abs(f[2])<60));

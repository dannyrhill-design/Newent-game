(async()=>{const N=window.newent,T=N.terrain; const circ=(await import('/src/world/area.js')); const arr=(await import('/src/world/arrange.js'));
const o=new Out('town'); const gu=N.mats.ground.userData.u;
const G={pos:[],nor:[],shore:[]}; const lk=gu.gLakeAt.value, lt=gu.gLake.value.image;
const shore=(x,z)=>{ const u=(x-lk.x)*lk.z,v=(z-lk.y)*lk.w; if(u<=0||v<=0||u>=1||v>=1) return 9; const W=lt.width,H=lt.height,i=Math.min(W-1,u*W|0),j=Math.min(H-1,v*H|0),k=lt.data.length/(W*H); let r=lt.data[(j*W+i)*k]; if(lt.data instanceof Uint8Array||lt.data instanceof Uint8ClampedArray) r/=255; else if(lt.data instanceof Uint16Array) r=(await_half(r)); return r*16-8; };
const await_half=(h)=>{const s=(h>>15)?-1:1,e=(h>>10)&31,f=h&1023;return e?s*2**(e-15)*(1+f/1024):s*2**-14*f/1024;};
const ground=(m)=>{ const g=m.geometry,p=g.attributes.position.array,n=g.attributes.normal.array,k=g.attributes.keep.array,ix=g.index.array; for(let t=0;t<ix.length;t+=3){ let poly=[ix[t],ix[t+1],ix[t+2]].map(i=>[p[i*3],p[i*3+1],p[i*3+2],n[i*3],n[i*3+1],n[i*3+2],k[i]]); if(poly.every(v=>v[6]<0)) continue; if(poly.some(v=>v[6]<0)){ const q=[]; for(let a=0;a<poly.length;a++){ const A=poly[a],B=poly[(a+1)%poly.length]; if(A[6]>=0)q.push(A); if((A[6]>=0)!==(B[6]>=0)){ const s=A[6]/(A[6]-B[6]); q.push(A.map((v,i)=>v+(B[i]-v)*s)); } } poly=q; } for(let a=1;a+1<poly.length;a++) for(const v of [poly[0],poly[a],poly[a+1]]){ G.pos.push(v[0],v[1],v[2]); G.nor.push(v[3],v[4],v[5]); G.shore.push(shore(v[0],v[2])); } } };
const flushG=()=>{ if(!G.pos.length) return; G.parts=(G.parts||[]); G.parts.push({pos:o.buf(Float32Array.from(G.pos)),nor:o.buf(Float32Array.from(G.nor)),shore:o.buf(Float32Array.from(G.shore))}); G.pos=[];G.nor=[];G.shore=[]; };
for(const p of N.patches){ if(p.o===N.wisps.group||p.o===N.lake.mesh) continue; o.add(p.o,'patch'); }
o.add(N.lake.mesh,'lake');
const bad={}; for(const j of N.stream.jobs){ const r=Math.round(j.radius),re=Math.round(j.reach),f=j.from; let tag=null;
 if(r===22&&re===110) tag='ground'; else if(r===22&&re===48) tag='litter'; else if(r===22&&re===10) tag='tree'; else if(r===11&&re===6) tag='tree'; else if(r===11&&re===7) tag='living'; else if(r===22&&re===60) tag='flora'; else if(r===22&&re===20) tag='sedge'; else if(r===46&&re===210) tag='build'; else if(r===46) tag='street'; else if(r===91) tag='coarse'; else continue;
 const live=j.state==='ready'; let out; if(live) out=j.objects; else { const g=j.make(); let s; do s=g.next(); while(!s.done); out=(s.value||[]).filter(Boolean); }
 for(const x of out){ if(x.name==='ground'){ if(tag==='ground') ground(x); else { x.geometry.userData=0; o.add(x,'coarse'); } } else o.add(x,tag); } if(tag==='ground'&&G.pos.length>3e6) flushG(); }
flushG(); const extra={ground:G.parts,span:560,circle:arr.CIRCLE,middle:circ.MIDDLE,outline:circ.OUTLINE,lakeY:T.lake.y,lakePts:T.lake.pts};
N.repaint(NaN,0); const at=gu.gAt.value; at.set(NaN,0); N.repaint(circ.MIDDLE[0],circ.MIDDLE[1]); extra.maskAt=at.toArray();
const c=gu.gMask.value.image; await o.post('mask.png',await new Promise(r=>c.toBlob(r,'image/png'))); await o.post('extra.json',JSON.stringify(extra));
return await o.done(); })()

(async()=>{
const three=await import('/node_modules/.vite/deps/three.js').catch(()=>null);
window.record=async(id,name,secs,plan,fps=24)=>{
 document.querySelector('#host').replaceChildren(); const {openPuzzle}=await import('/src/puzzles/index.js'); const p=await openPuzzle(id,{host:document.querySelector('#host'),base:'./',quality:'high',onEnd(){}}); const st=p.stage,g=p.game; window.cur=p; st.walking=1; st.live=true;
 const S=(dt)=>{ st.time+=0; st.step?st.step(dt):0; };
 const o=new Out(name); const frames=Math.round(secs*fps); await plan.setup?.(p,S);
 const list=[]; st.scene.updateMatrixWorld(true); st.scene.traverse(m=>{ if((m.isMesh)&&m.geometry?.attributes.position&&!(m.material.visible===false)) list.push(m); });
 const T=list.map(()=>[]), D=new Map(), V=list.map(()=>[]); const lights=[]; st.scene.traverse(l=>{ if(l.isLight) lights.push(l); }); const L=lights.map(()=>[]);
 const v=new (list[0].position.constructor)();
 for(let f=0;f<frames;f++){ for(const [t,fn] of plan.at||[]) if(Math.round(t*fps)===f) await fn(p); S(1/fps); st.scene.updateMatrixWorld(true);
  list.forEach((m,i)=>{ let vis=true; for(let q=m;q;q=q.parent) vis&&=q.visible; V[i].push(vis?1:0); T[i].push(...m.matrixWorld.elements);
   if(m.isSkinnedMesh||m.morphTargetInfluences){ if(m.isSkinnedMesh) m.skeleton.update(); const n=m.geometry.attributes.position.count,a=new Float32Array(n*3); for(let k=0;k<n;k++){ m.getVertexPosition(k,v); v.applyMatrix4(m.matrixWorld); a[k*3]=v.x;a[k*3+1]=v.y;a[k*3+2]=v.z; } (D.get(i)||D.set(i,[]).get(i)).push(o.buf(a)); } });
  lights.forEach((l,i)=>L[i].push(l.intensity)); }
 const items=[]; for(let i=0;i<list.length;i++){ const m=list[i]; const e={tag:'p',name:m.name,g:o.geo(m.geometry),m:(Array.isArray(m.material)?m.material:[m.material]).map(q=>o.mat(q)),x:T[i].slice(0,16),skin:!!m.isSkinnedMesh}; if(m.isInstancedMesh){ e.im=o.buf(m.instanceMatrix.array.slice(0,m.count*16)); if(m.instanceColor) e.ic=o.buf(Float32Array.from(m.instanceColor.array.slice(0,m.count*3))); e.count=m.count; } const mv=T[i].some((q,k)=>Math.abs(q-T[i][k%16])>1e-6); if(mv) e.T=o.buf(Float32Array.from(T[i])); const vv=V[i].some(q=>q!==V[i][0]); if(vv) e.V=V[i]; else if(!V[i][0]) continue; if(D.has(i)) e.D=D.get(i); o.objs.push(e); }
 await o.post('extra.json',JSON.stringify({view:st.view,frames,fps,cam:{p:st.camera.position.toArray(),fov:st.camera.fov},lights:lights.map((l,i)=>({t:l.type,c:l.color.toArray(),I:L[i],p:l.getWorldPosition(v.clone()).toArray(),to:l.target?l.target.getWorldPosition(v.clone()).toArray():null,angle:l.angle,pen:l.penumbra,dist:l.distance}))}));
 return await o.done(); };
return 'rec ready'; })()

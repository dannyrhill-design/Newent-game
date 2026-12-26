const { chromium } = require('playwright'); const fs=require('fs'), http=require('http');
// boots the game once and keeps it; runs any script posted to :5301/run in the page; saves posts to :5301/save/<name>
(async()=>{
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--js-flags=--max-old-space-size=8000']});
 const p=await b.newPage({viewport:{width:640,height:360}}); p.setDefaultTimeout(600000);
 p.on('console',m=>fs.appendFileSync('/tmp/trailer-page.log',m.text()+'\n')); p.on('pageerror',e=>fs.appendFileSync('/tmp/trailer-page.log','ERR '+e+'\n'));
 const t=Date.now(); const page=process.argv[2]||'?test&q=high', port=+process.argv[3]||5301; // for the puzzles: 'puzzle-lab.html?id=club&q=high' 5302
 // stop the draw loop: frames only when asked for
 await p.addInitScript(()=>{ const r=window.requestAnimationFrame.bind(window); let n=0; window.__q=[]; window.requestAnimationFrame=f=>{ window.__q.push(f); return 1; }; window.__raf=r; });
 await p.goto('http://127.0.0.1:5199/'+page); await p.waitForFunction(()=>window.newent||(location.pathname.includes('puzzle-lab')&&document.querySelector('canvas')),null,{timeout:600000,polling:500}); console.log('ready',Date.now()-t);
 http.createServer(async(req,res)=>{ res.setHeader('Access-Control-Allow-Origin','*'); res.setHeader('Access-Control-Allow-Headers','*'); if(req.method==='OPTIONS') return res.end();
  const c=[]; for await(const d of req)c.push(d); const body=Buffer.concat(c);
  if(req.url.startsWith('/save/')){ const f=(process.env.TRAILER_WORK||require('path').join(__dirname,'..','work'))+'/out/'+decodeURIComponent(req.url.slice(6)); fs.mkdirSync(require('path').dirname(f),{recursive:true}); if(req.headers['x-append']) fs.appendFileSync(f,body); else fs.writeFileSync(f,body); return res.end('ok'); }
  try{ const r=await p.evaluate(body.toString()); res.end(typeof r==='string'?r:JSON.stringify(r)??'undefined'); }catch(e){ res.end('ERR '+e); }
 }).listen(port);
})();

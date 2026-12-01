// Headless logic test of the page script (browser APIs stubbed). Usage: node scripts/test_zones.js
const fs=require('fs'),vm=require('vm'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const code=html.match(/<script>\n(const DATA[\s\S]*?)<\/script>/)[1];
const stub=()=>new Proxy(function(){},{get:(t,p)=>p==='then'?undefined:(p===Symbol.toPrimitive?()=> '':stub()),apply:()=>stub(),set:()=>true});
const ctx={__m:+(process.env.M??10),__near:process.env.NEAR==="1",document:stub(),L:stub(),Image:function(){},console,Uint8Array,Uint32Array,Int32Array,Int16Array,Math,JSON,Object,Set,Array,Promise,String,Number,parseInt};
vm.createContext(ctx);vm.runInContext(code,ctx);
vm.runInContext(`loadTerrain=(r)=>Promise.resolve(new Uint8Array(require('fs').readFileSync('/tmp/terrain_'+r+'.bin')));paintOverlay=()=>'';`,Object.assign(ctx,{require}) && ctx);
const run=async(name,type,ver,time)=>{
  ctx.__a=[name,type,ver,time];
  const out=await vm.runInContext(`(async()=>{const [n,ty,v,tm]=__a;state.ver=v;state.time=tm;state.margin=(globalThis.__m??10);state.near=!!globalThis.__near;state.target={n,keys:byName[n]};state.type=ty;results=compute();const o={};
    for(const reg of Object.keys(RG)){state.region=reg;const Z=await buildZones(results);o[reg]=Z.zones.map(z=>({n:z.n,tier:z.tier,area:PAGES[z.area],sl:z.sliver,pct:+z.pct.toFixed(2),comp:z.info.comp,approx:z.confArea<.5}))}
    return {cells:results.filter(r=>r.present).length,iso:results.filter(r=>r.present&&r.comp===0).length,zones:o}})()`,ctx);
  console.log(name,type,ver,time,JSON.stringify(out));
};
(async()=>{
  for(const [n,t,v,tm] of [['mankey','fighting','scarlet','day'],['mankey','fighting','scarlet','any'],['tarountula','bug','scarlet','any'],['gible','dragon','violet','any'],['charcadet','fire','scarlet','any'],['frigibax','dragon','scarlet','any']]) await run(n,t,v,tm);
})();

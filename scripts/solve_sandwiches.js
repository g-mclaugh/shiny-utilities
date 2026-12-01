// Port of cecilbowen/pokemon-sandwich-simulator helper.js (getTastesAndDeliciousness/getSkills/getTypes/getEffects)
// then brute-force the simplest recipe per (type, Herba pair) that yields Sparkling+Encounter+Title Lv3 of that type.
const fs=require('fs'),path=require('path');const RAW=path.join(__dirname,'..','data','raw');
const J=f=>JSON.parse(fs.readFileSync(path.join(RAW,f),'utf8'));
const FILL=J('sim_fillings.json'),COND=J('sim_condiments.json');
const SKILLS=["Egg","Catch","Exp","Item","Raid","Sparkling","Title","Humungo","Teensy","Encounter"];
const TASTES=["Sweet","Salty","Sour","Bitter","Hot"],TASTE_MAP={Sweet:1,Salty:2,Sour:3,Bitter:4,Hot:0};
const TYPES=["Normal","Fighting","Flying","Poison","Ground","Rock","Bug","Ghost","Steel","Fire","Water","Grass","Electric","Psychic","Ice","Dragon","Dark","Fairy"];
const TP=J('sim_taste-powers.json'),DEL=[-500,0,20,100,0,0],LV=[1,200,400];
const prime=n=>[2,3,5,7,11][n]??1;
const FM={};FILL.forEach(f=>FM[f.name]=f);const CM={};COND.forEach(c=>CM[c.name]=c);
function evalSandwich(fills,conds,hasBread=true,minPlayers=1){ // fills:[{f,pieces}] conds:[condiment objs]
  const tp={};TASTES.forEach(t=>tp[t]={type:TASTE_MAP[t],point:0});
  const fmap={};
  for(const {f,pieces} of fills){fmap[f.name]=(fmap[f.name]||0)+pieces;for(const t of f.tastes)tp[t.flavor].point+=t.amount*pieces}
  for(const c of conds)for(const t of c.tastes)tp[t.flavor].point+=t.amount;
  const players=Math.max(minPlayers,1,Math.ceil(fills.length/6),Math.ceil(conds.length/4));
  let lim=13;if(players===3)lim=19;else if(players===4)lim=25;
  let del=1,ch=false;
  for(const p of Object.values(fmap))if(p>=lim){del=0;ch=true;break}
  if(!ch){if(Object.values(tp).every(t=>t.point>=100)){del=3;ch=true}
    if(!ch){const total=fills.map(x=>x.f.pieces).reduce((a,b)=>a+b,0);const on=Object.values(fmap).reduce((a,b)=>a+b,0)+(hasBread?1:0);if(total-on<=fills.length){del=2}}}
  const tastes=Object.entries(tp).map(([k,v])=>({name:k,type:v.type,point:v.point})).sort((a,b)=>b.point-a.point);
  // skills
  const sp={};SKILLS.forEach((s,i)=>sp[s]={type:i+1,power:0});
  const herba=conds.filter(c=>/herba/i.test(c.name)).length;
  if(herba>=1)sp.Title.power+=10000;if(herba>=2)sp.Sparkling.power+=20000;
  for(const {f,pieces} of fills)for(const p of f.powers)sp[p.type].power+=p.amount*pieces;
  for(const c of conds)for(const p of c.powers)sp[p.type].power+=p.amount;
  for(const it of TP){let a=1,b=1;for(let j=0;j<it.tastes.length;j++){a*=prime(it.tastes[j]);b*=prime(tastes[j].type)}
    if(a===b){sp[SKILLS[it.skillType-1]].power+=it.power;break}}
  const skills=Object.entries(sp).map(([k,v])=>({name:k,type:v.type,power:v.power})).sort((a,b)=>b.power-a.power);
  // types
  const ty={};TYPES.forEach((t,i)=>ty[t]={type:i,power:0});
  for(const {f,pieces} of fills)for(const t of f.types)ty[t.type].power+=t.amount*pieces;
  for(const c of conds)for(const t of c.types)ty[t.type].power+=t.amount;
  TYPES.forEach(t=>ty[t].power+=DEL[del]);
  const tl=Object.entries(ty).map(([k,v])=>({name:k,type:v.type,power:v.power})).sort((a,b)=>b.power-a.power);
  let ft=[];
  if(del===0){ft=tl.slice(0,3)}else{
    ft.push(tl[0]);if(ft[0].power>300)ft.push(tl[0]);if(ft[0].power>500)ft.push(tl[0]);
    const three=tl.slice(0,3).map(o=>({...o}));let rate=3;for(const t of three){t.power=parseInt(t.power/rate,10);if(rate===3)t.power-=20;rate--}
    three.sort((a,b)=>b.power-a.power);let i=0;while(ft.length<3)ft.push(three[i++])}
  // effects
  const eff=[];let tc=0,sn=0;
  for(let i=0;i<skills.length;i++){if(eff.length>=3)break;const s=skills[i];const lvl=(p=>p>=LV[2]?3:p>=LV[1]?2:p>=LV[0]?1:0)(ft[tc].power);
    if(s.power<=0||lvl===0)break;
    for(let j=0;j<3;j++){if(sn===3)break;if(eff[i])continue;eff.push({name:SKILLS[s.type-1],type:s.type===1?'':TYPES[ft[tc].type],level:lvl});tc++;sn++}}
  return {effects:eff,del};
}
const isLv3=(eff,type)=>['Sparkling','Title','Encounter'].every(n=>eff.some(e=>e.name===n&&e.type===type&&e.level===3));
module.exports={evalSandwich,FM,CM,TYPES,isLv3};
if(require.main!==module){}else{
// ---- validation 1: official pokemon.com recipes (1 filling at full pieces + 2 Herba)
const OFF=JSON.parse(fs.readFileSync(path.join(__dirname,'..','data','official_recipes.json'),'utf8'));
let bad=0;for(const [t,[f,a,b]] of Object.entries(OFF)){const T=t[0].toUpperCase()+t.slice(1);
  const r=evalSandwich([{f:FM[f],pieces:FM[f].pieces}],[CM[a],CM[b]]);const ok=isLv3(r.effects,T);if(!ok){bad++;console.log('OFFICIAL MISMATCH',t,JSON.stringify(r.effects))}}
console.log('official recipes validated:',Object.keys(OFF).length-bad,'/',Object.keys(OFF).length);
// ---- validation 2: simulator community recipes
let n=0,m=0;for(const f of ['sim_auto-gen-level-3.json','sim_enc2.json','sim_misc.json']){for(const x of J(f)){
  const [,fl,cd]=x.recipe.split('_');const fills=fl.split(',').filter(Boolean).map(s=>{const i=s.lastIndexOf('-');return {f:FM[s.slice(0,i)],pieces:+s.slice(i+1)}});
  if(fills.some(q=>!q.f))continue;const conds=(cd||'').split(',').filter(Boolean).map(s=>CM[s]);if(conds.some(c=>!c))continue;
  const r=evalSandwich(fills,conds);const exp=x.result.split('/').map(p=>p.split(','));n++;
  const exMap=exp.map(([a,t,l])=>a+'|'+t+'|'+l).sort().join();const got=r.effects.map(e=>({Egg:'Egg',Catch:'Catch'}[e.name]||e.name)+'|'+e.type+'|'+e.level).sort().join();
  if(exMap===got)m++;}}
console.log('simulator recipes reproduced:',m,'/',n);
// ---- solve
const HERBA=['Sweet','Salty','Sour','Bitter','Spicy'];const pairs=[];for(let i=0;i<5;i++)for(let j=i;j<5;j++)pairs.push([HERBA[i],HERBA[j]]);
const plain=COND.filter(c=>!/herba/i.test(c.name));
const out={};
for(const T of TYPES){out[T.toLowerCase()]={};
  const pool=FILL.filter(f=>f.types.some(t=>t.type===T&&t.amount>0)).sort((a,b)=>b.types.find(t=>t.type===T).amount-a.types.find(t=>t.type===T).amount);
  const combos=[];const P=pool.length;
  for(let i=0;i<P;i++){combos.push([pool[i]]);for(let j=i+1;j<P;j++){combos.push([pool[i],pool[j]]);for(let k=j+1;k<P;k++)combos.push([pool[i],pool[j],pool[k]])}}
  const cs=[[]];plain.forEach((c,i)=>{cs.push([c]);for(let j=i+1;j<plain.length;j++)cs.push([c,plain[j]])});
  cs.sort((a,b)=>a.length-b.length);combos.sort((a,b)=>a.length-b.length);
  for(const [h1,h2] of pairs){const H=[CM[h1+' Herba Mystica'],CM[h2+' Herba Mystica']];let best=null;
    for(const fs_ of combos){if(best&&fs_.length>best.fills.length)break;
      for(const c of cs){const cost=fs_.length+c.length;if(best&&cost>=best.cost)continue;
        const r=evalSandwich(fs_.map(f=>({f,pieces:f.pieces})),[...c,...H]);
        if(isLv3(r.effects,T)){best={cost,fills:fs_,conds:c}}}}
    if(best)out[T.toLowerCase()][h1+'+'+h2]={f:best.fills.map(f=>[f.name,f.pieces]),c:best.conds.map(c=>c.name)}}
  console.log(T,Object.keys(out[T.toLowerCase()]).join(' '))}
fs.writeFileSync(path.join(__dirname,'..','data','sandwich_solved.json'),JSON.stringify(out));
}

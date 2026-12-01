// Solve outbreak sandwiches per type using the validated engine in solve_sandwiches.js
// GET : Encounter Power Lv2 of type T (simplest, no Herba needed)
// HUNT: Sparkling Power Lv3 of type T with NO Encounter Power among the effects (per Herba pair)
const path=require('path');const fs=require('fs');
const ROOT=path.join(__dirname,'..');
const {evalSandwich,FM,CM,TYPES}=require('./solve_sandwiches.js');
const FILL=Object.values(FM),COND=Object.values(CM);
const plain=COND.filter(c=>!/herba/i.test(c.name));
const HERBA=['Sweet','Salty','Sour','Bitter','Spicy'];const pairs=[];for(let i=0;i<5;i++)for(let j=i;j<5;j++)pairs.push([HERBA[i],HERBA[j]]);
const has=(eff,n,T,lv)=>eff.some(e=>e.name===n&&e.type===T&&(lv==null||e.level===lv));

// ---- GET search: repeated fillings with 1-piece or full-piece variants (matches how community Lv2 recipes are built)
function solveGet(T){
  const top=FILL.filter(f=>f.types.some(t=>t.type===T&&t.amount>0)).sort((a,b)=>b.types.find(t=>t.type===T).amount*b.pieces-a.types.find(t=>t.type===T).amount*a.pieces).slice(0,6);
  const vars=[];top.forEach(f=>{vars.push({f,pieces:1});if(f.pieces>1)vars.push({f,pieces:f.pieces})});
  const cl=[[]];plain.forEach((c,i)=>{cl.push([c]);for(let j=i;j<plain.length;j++)if(j!==i)cl.push([c,plain[j]])});
  cl.sort((a,b)=>a.length-b.length);
  let best=null;const V=vars.length;
  const rec=(start,cur,max)=>{
    if(cur.length){for(const c of cl){const cost=cur.length+c.length;if(best&&cost>=best.cost)continue;
      const r=evalSandwich(cur,c);
      if(r.effects.some(e=>e.name==='Encounter'&&e.type===T&&e.level===2))best={cost,fills:cur.map(x=>x.f.name+(x.pieces===1&&x.f.pieces>1?' (1 piece)':'')),conds:c.map(x=>x.name),effects:r.effects.map(e=>(e.name+' '+(e.type||'')).trim()+' Lv'+e.level)}}}
    if(cur.length>=max)return;
    for(let i=start;i<V;i++)rec(i,[...cur,vars[i]],max)};
  for(let max=1;max<=6;max++){rec(0,[],max);if(best)break}
  return best}
const out={};
for(const T of TYPES){
  const pool=FILL.filter(f=>f.types.some(t=>t.type===T&&t.amount>0)).sort((a,b)=>b.types.find(t=>t.type===T).amount-a.types.find(t=>t.type===T).amount);
  const combos=[];const P=pool.length;
  for(let i=0;i<P;i++){combos.push([pool[i]]);for(let j=i+1;j<P;j++){combos.push([pool[i],pool[j]]);for(let k=j+1;k<P;k++)combos.push([pool[i],pool[j],pool[k]])}}
  const cs=[[]];plain.forEach((c,i)=>{cs.push([c]);for(let j=i+1;j<plain.length;j++)cs.push([c,plain[j]])});
  cs.sort((a,b)=>a.length-b.length);combos.sort((a,b)=>a.length-b.length);
  const solve=(extra,ok)=>{let best=null;
    for(const fs_ of combos){if(best&&fs_.length>best.fills.length)break;
      for(const c of cs){const cost=fs_.length+c.length;if(best&&cost>=best.cost)continue;
        const r=evalSandwich(fs_.map(f=>({f,pieces:f.pieces})),[...c,...extra]);
        if(ok(r.effects)){best={cost,fills:fs_.map(f=>f.name),conds:[...c.map(x=>x.name),...extra.map(x=>x.name)],effects:r.effects.map(e=>(e.name+' '+(e.type||'')).trim()+' Lv'+e.level)}}}}
    return best};
  const o={get:solveGet(T),hunt:{}};
  for(const [h1,h2] of pairs){const H=[CM[h1+' Herba Mystica'],CM[h2+' Herba Mystica']];
    o.hunt[h1+'+'+h2]=solve(H,e=>has(e,'Sparkling',T,3)&&!e.some(x=>x.name==='Encounter'))}
  out[T.toLowerCase()]=o;
  console.error(T,o.get?o.get.cost:null,Object.values(o.hunt).filter(Boolean).length+'/15 hunt');
}
fs.writeFileSync(path.join(ROOT,'data','outbreak_sandwiches.json'),JSON.stringify(out));

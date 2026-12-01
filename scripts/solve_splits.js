// Multiplayer split: each player has <=6 fillings, <=4 condiments, and MUST add >=1 of each.
// Distribute a recipe across N players; add "neutral" extras (validated: recipe still gives Lv3 Sparkling/Encounter/Title of its type).
const fs=require('fs'),path=require('path');const {evalSandwich,FM,CM,isLv3}=require('./solve_sandwiches.js');
const D=path.join(__dirname,'..','data');
const solved=JSON.parse(fs.readFileSync(path.join(D,'sandwich_solved.json')));
const off=JSON.parse(fs.readFileSync(path.join(D,'official_recipes.json')));
const plainC=Object.values(CM).filter(c=>!/herba/i.test(c.name)),allF=Object.values(FM);
// neutral-candidate order: cheap/common first (stable)
const candC=['Salt','Pepper','Butter','Mayonnaise','Ketchup','Mustard','Vinegar','Olive Oil','Yogurt','Jam','Marmalade','Cream Cheese','Peanut Butter','Whipped Cream','Horseradish','Wasabi','Chili Sauce','Curry Powder'].map(n=>CM[n]).filter(Boolean);
const candF=['Cucumber','Lettuce','Tomato','Cheese','Rice','Tofu','Onion','Pickle','Basil','Apple','Banana','Ham','Bacon'].map(n=>FM[n]).filter(Boolean).concat(allF);
const cap=(F,C,N)=>{ // returns players or null
  const P=Array.from({length:N},()=>({f:[],c:[],xf:[],xc:[]}));
  const H=C.filter(c=>/herba/i.test(c.name)),O=C.filter(c=>!/herba/i.test(c.name));
  H.forEach((h,i)=>P[i%N].c.push(h));
  const lc=()=>P.reduce((m,p)=>p.c.length<m.c.length?p:m);
  O.forEach(c=>{const p=lc();if(p.c.length>=4)return;p.c.push(c)});
  F.forEach((f,i)=>{let p=P.reduce((m,q)=>q.f.length<m.f.length?q:m);if(p.f.length>=6)return;p.f.push(f)});
  return P};
function build(F,C,type,N){
  const base=cap(F,C,N);
  if(base.reduce((a,p)=>a+p.f.length,0)!==F.length||base.reduce((a,p)=>a+p.c.length,0)!==C.length)return null;
  const needC=base.filter(p=>!p.c.length).length,needF=base.filter(p=>!p.f.length).length;
  const tryExtras=(i)=>{ // choose neutral extras for players lacking; brute force small
    const lackC=base.map((p,k)=>p.c.length?-1:k).filter(k=>k>=0),lackF=base.map((p,k)=>p.f.length?-1:k).filter(k=>k>=0);
    const chosenC=[],chosenF=[];
    const rec=(ci,fi)=>{
      if(ci<lackC.length){for(const c of candC.slice(0,10)){chosenC[ci]=c;if(rec(ci+1,fi))return true}return false}
      if(fi<lackF.length){for(const f of candF.slice(0,25)){chosenF[fi]=f;if(rec(ci,fi+1))return true}return false}
      const players=base.map((p,k)=>({f:p.f.slice(),c:p.c.slice(),xf:p.xf.slice(),xc:p.xc.slice()}));
      lackC.forEach((k,j)=>{players[k].c.push(chosenC[j]);players[k].xc.push(chosenC[j].name)});
      lackF.forEach((k,j)=>{players[k].f.push(chosenF[j]);players[k].xf.push(chosenF[j].name)});
      const allF=players.flatMap(p=>p.f),allC=players.flatMap(p=>p.c);
      const r=evalSandwich(allF.map(f=>({f,pieces:f.pieces})),allC,true,N);
      if(!isLv3(r.effects,type))return false;
      tryExtras.res=players;return true};
    return rec(0,0)};
  if(!tryExtras())return null;
  return tryExtras.res.map(p=>({f:p.f.map(f=>f.name),c:p.c.map(c=>c.name),xf:p.xf,xc:p.xc}))}
const T=t=>t[0].toUpperCase()+t.slice(1);
function process(type,F,C){ // F,C arrays of objects (C includes herba)
  const p0=Math.max(1,Math.ceil(F.length/6),Math.ceil(C.length/4));const split={};
  for(let N=p0;N<=4;N++){const r=build(F,C,T(type),N);if(r)split[N]=r}
  return {p0,split}}
let nOff=0,nSol=0,fail=0;const outOff={};
for(const [type,[f,a,b]] of Object.entries(off)){outOff[type]=process(type,[FM[f]],[CM[a],CM[b]]);nOff++;if(!Object.keys(outOff[type].split).length)fail++}
for(const type of Object.keys(solved))for(const k of Object.keys(solved[type])){
  const r=solved[type][k];const [h1,h2]=k.split('+');
  const F=r.f.map(([n])=>FM[n]),C=r.c.map(n=>CM[n]).concat([CM[h1+' Herba Mystica'],CM[h2+' Herba Mystica']]);
  const res=process(type,F,C);r.p0=res.p0;r.s=res.split;nSol++;if(!Object.keys(res.split).length)fail++}
fs.writeFileSync(path.join(D,'sandwich_solved.json'),JSON.stringify(solved));fs.writeFileSync(path.join(D,'official_splits.json'),JSON.stringify(outOff));
const cnt={};for(const t in solved)for(const k in solved[t])for(const N in solved[t][k].s)cnt[N]=(cnt[N]||0)+1;
console.log('official',nOff,'solved',nSol,'no-split',fail,JSON.stringify(cnt));
console.log(JSON.stringify(outOff.fire.split[2]),JSON.stringify(outOff.fire.split[4]));

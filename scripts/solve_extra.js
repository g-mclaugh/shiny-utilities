// Extend solved set for Herba pairs without Salty: seeds from simulator recipes + minimization, then random hill-climb.
const fs=require('fs'),path=require('path');const {evalSandwich,FM,CM,TYPES,isLv3}=require('./solve_sandwiches.js');
const D=path.join(__dirname,'..','data');const out=JSON.parse(fs.readFileSync(path.join(D,'sandwich_solved.json')));
const RAW=path.join(D,'raw');const J=f=>JSON.parse(fs.readFileSync(path.join(RAW,f)));
const plain=Object.values(CM).filter(c=>!/herba/i.test(c.name)),fills=Object.values(FM);
const H=['Sweet','Salty','Sour','Bitter','Spicy'],pairs=[];for(let i=0;i<5;i++)for(let j=i;j<5;j++)pairs.push([H[i],H[j]]);
const ev=(F,C,h,T)=>evalSandwich(F.map(f=>({f,pieces:f.pieces})),[...C,CM[h[0]+' Herba Mystica'],CM[h[1]+' Herba Mystica']]);
const score=(r,T)=>['Sparkling','Title','Encounter'].filter(n=>r.effects.some(e=>e.name===n&&e.type===T&&e.level===3)).length;
function minimize(F,C,h,T){let ch=true;while(ch){ch=false;
  for(let i=0;i<F.length&&!ch;i++){const F2=F.filter((_,k)=>k!==i);if(F2.length&&isLv3(ev(F2,C,h,T).effects,T)){F=F2;ch=true}}
  for(let i=0;i<C.length&&!ch;i++){const C2=C.filter((_,k)=>k!==i);if(isLv3(ev(F,C2,h,T).effects,T)){C=C2;ch=true}}}return [F,C]}
// seeds
const seeds={};for(const f of ['sim_auto-gen-level-3.json','sim_enc2.json','sim_misc.json'])for(const x of J(f)){
  const [,fl,cd]=x.recipe.split('_');const F=fl.split(',').filter(Boolean).map(s=>FM[s.slice(0,s.lastIndexOf('-'))]);const C=(cd||'').split(',').filter(Boolean).map(s=>CM[s]);
  if(F.some(q=>!q)||C.some(c=>!c))continue;const hs=C.filter(c=>/Herba/.test(c.name)).map(c=>c.name.split(' ')[0]).sort();if(hs.length!==2)continue;
  const pl=C.filter(c=>!/Herba/.test(c.name));const res=x.result.split('/').map(p=>p.split(','));const T=res[0][1];
  if(!res.every(r=>r[1]===T&&r[2]==='3'))continue;seeds[T.toLowerCase()+'|'+hs.join('+')]=[F,pl]}
let rs=1;const rnd=()=>{rs=(rs*1664525+1013904223)>>>0;return rs/4294967296};const pick=a=>a[Math.floor(rnd()*a.length)];
let found=0,missing=0;
for(const T of TYPES){const t=T.toLowerCase();for(const h of pairs){const key=h.join('+'),k2=[...h].sort().join('+');
  if(out[t][key]||out[t][h[1]+'+'+h[0]])continue;
  let sol=null;const sd=seeds[t+'|'+k2];
  if(sd){const [F,C]=minimize(sd[0],sd[1],h,T);if(isLv3(ev(F,C,h,T).effects,T))sol=[F,C]}
  if(!sol){ // random hill-climb
    const tf=fills.filter(f=>f.types.some(x=>x.type===T&&x.amount>0));
    for(let rst=0;rst<300&&!sol;rst++){let F=[pick(tf),pick(tf)],C=[pick(plain)],s=score(ev(F,C,h,T),T);
      for(let it=0;it<400&&!sol;it++){let F2=F.slice(),C2=C.slice();const m=rnd();
        if(m<.35&&F2.length<6)F2.push(rnd()<.7?pick(tf):pick(fills));else if(m<.55&&F2.length>1)F2.splice(Math.floor(rnd()*F2.length),1);
        else if(m<.8&&C2.length<4)C2.push(pick(plain));else if(m<.9&&C2.length)C2.splice(Math.floor(rnd()*C2.length),1);
        else if(F2.length)F2[Math.floor(rnd()*F2.length)]=pick(fills);
        const r=ev(F2,C2,h,T),s2=score(r,T);if(s2>=s){F=F2;C=C2;s=s2;if(s===3)sol=minimize(F,C,h,T)}}}}
  if(sol){out[t][key]={f:sol[0].map(f=>[f.name,f.pieces]),c:sol[1].map(c=>c.name)};found++}else missing++;}}
fs.writeFileSync(path.join(D,'sandwich_solved.json'),JSON.stringify(out));
console.log('added',found,'missing',missing);
for(const t of Object.keys(out))console.log(t,Object.keys(out[t]).join(' '));

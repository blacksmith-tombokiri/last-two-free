const LTTraining=(()=>{const module={exports:{}};const require=n=>localRequire(n.replace(/\.cjs$/,''));
'use strict';
const R=require('./rules.cjs'), S=require('./strategy.cjs')(R);
const themes=['PROTECT','BALANCE','ADAPT','ROUTE','DIVIDE','RELATION'];
const tiers=['M','H','B'], caps={M:2000,H:3000,B:4000};
const tier=b=>b<=2000?'M':b<=3000?'H':b<=4000?'B':null;
const routes=w=>[null,...[0,1,2,3].filter(x=>x!==w)];
const key=(w,d)=>`${w}/${d===null?'T':d}`;
const min=a=>a.reduce((best,x)=>!best||x.base<best.base?x:best,null);
const reached=(o,t)=>t===1?o.strictTop:o.rank<=t;
const common=s=>s.scores.every(x=>x>=1000)&&new Set(s.scores).size===4&&s.honba<=2&&s.kyotaku<=2&&Math.max(...s.scores)<3*s.origin;
const balanced=v=>v.ratio>=0.5&&v.ratio<=2;
const prefer=(theme,v,rng)=>theme!=='BALANCE'||balanced(v)||rng()<0.25;
function makeRng(seed){let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
function classify(input,seat,{full=false,exhaustive=false}={}){
 const c=S.context(input,seat), r=c.rank, result={};
 if(!common(c.scenario))return result;
 const tables={T:S.baseTable(c.scenario.rule,true).map(x=>x.base),R:S.baseTable(c.scenario.rule,false).map(x=>x.base)};
 const cache=new Map();
 function out(ctx,w,d,b){return S.win(ctx,w,d,b);}
 function least(w,d,pred,max=8000){
  const bs=tables[d===null?'T':'R'].filter(b=>b<=max);const test=b=>{const k=key(w,d)+'/'+b;let o=cache.get(k);if(!o){o=out(c,w,d,b);cache.set(k,o);}return pred(o);};
  // Own-win rank predicates are monotone. Other-win predicates need enumeration.
  if(exhaustive||w!==seat){for(const b of bs)if(test(b))return {winner:w,discarder:d,base:b};return null;}
  if(!test(bs.at(-1)))return null;let lo=0,hi=bs.length-1;while(lo<hi){const mid=(lo+hi)>>1;if(test(bs[mid]))hi=mid;else lo=mid+1;}return {winner:w,discarder:d,base:bs[lo]};
 }
 function store(t,b,details){const g=tier(b);if(g)result[t]={tier:g,base:b,...details};}
 const up={};for(let t=1;t<r;t++)up[t]=routes(seat).map(d=>least(seat,d,o=>reached(o,t))).filter(Boolean);
 const near=r>1?min(up[r-1]):null;
 const other=[0,1,2,3].filter(w=>w!==seat);
 if(r===1||r===2||r===3){const bad=[];for(const w of other.filter(w=>c.ranks[w]>r))for(const d of routes(w)){const x=least(w,d,o=>o.rank>r,4000);if(x)bad.push(x);}const threat=min(bad);
  if(r===1){const safeThreat=min(bad.filter(x=>x.discarder!==seat));if(safeThreat)store('PROTECT',safeThreat.base,{threat:safeThreat,anyThreat:threat,nonDealIn:safeThreat.base<=3000,nonDealInB:true});}
  if((r===2||r===3)&&near&&threat&&Math.min(near.base,threat.base)<=3000){const ratio=near.base/threat.base;if(ratio>=0.25&&ratio<=4)store('BALANCE',Math.max(near.base,threat.base),{up:near,down:threat,ratio});}
 }
 if(r>=3&&near&&near.base<=2000){for(let t=1;t<r-1;t++){const higher=min(up[t]);if(higher&&higher.base<=4000&&higher.base>=1280&&higher.base>=1.5*near.base&&higher.base-near.base>=480&&(higher.base>2000||near.base<=960)){store('ADAPT',higher.base,{target:t,lowerTarget:r-1,lower:near,higher});break;}}}
 if(r>1){for(let t=1;t<r;t++){const low=min(up[t]);if(!low||low.base>4000)continue;const byRoute=routes(seat).map(d=>up[t].find(x=>x.discarder===d)||{winner:seat,discarder:d,base:null});const far=byRoute.filter(x=>(x.base??Infinity)>=1.5*low.base&&(x.base??Infinity)-low.base>=1000);if(!far.length)continue;
  if(low.base===4000&&!(t<r-1&&near&&near.base<=2000))continue;
  store('ROUTE',low.base,{target:t,low,otherRoutes:byRoute});break;}}
 if(r>1&&(c.round===3||c.ownDealer)){
  for(let t=1;t<r;t++){const one=min(up[t]);if(!one||one.base<1280||one.base>4000)continue;
   // Both wins must be substantially cheaper than the best one-shot route.
   const cap=Math.min(2000,Math.floor(one.base/1.5));const witnesses=[];
   for(const d of routes(seat)){
    const b1=tables[d===null?'T':'R'].filter(b=>b<=cap);
    // Search all eligible first-win scores; count distinct route pairs, not scores.
    const perFirst=new Map();
    for(const b of b1.slice().reverse()){
      const o=out(c,seat,d,b);if(o.terminal||reached(o,t))continue;
      const advance=seat===0?0:1;
      const sc=o.scores.slice(advance).concat(o.scores.slice(0,advance));
      const p=(seat-advance+4)%4;
      const n=S.context(c.scenario,p,{wind:o.next.wind,round:o.next.round,honba:o.renchan?c.honba+1:0,kyotaku:0,scores:sc});
      if(n.id!==c.id)throw Error('seat rotation');
      for(const d2 of routes(p)){const id=d2===null?'T':n.ids[d2];if(perFirst.has(id))continue;const bs=tables[d2===null?'T':'R'].filter(b=>b<=cap);const b2=bs.at(-1);if(b2===undefined)continue;const o2=out(n,p,d2,b2);if(reached(o2,t))perFirst.set(id,{first:{winner:seat,discarder:d,base:b},second:{winner:p,discarder:d2,base:b2},secondRound:n.round,secondWind:n.wind,finalRank:o2.rank,terminal:o2.terminal,afterFirst:o.scores,afterSecond:o2.scores});}
      if(perFirst.size===4)break;
    }
    witnesses.push(...perFirst.values());
   }
   if(witnesses.length>=2){store('DIVIDE',one.base,{target:t,one,cap,routePairs:witnesses.length,witnesses:witnesses.slice(0,2),terminalPaths:witnesses.filter(w=>w.terminal).length});break;}
  }
 }
 if(r===2||r===3){const ups=[],downs=[];for(const w of other)for(const d of other.filter(d=>d!==w)){const u=least(w,d,o=>o.rank<r,4000),v=least(w,d,o=>o.rank>r,4000);if(u)ups.push(u);if(v)downs.push(v);}
  const u=min(ups),d=min(downs);if(u&&d&&Math.min(u.base,d.base)<=3000)store('RELATION',Math.max(u.base,d.base),{up:u,down:d});}
 return result;
}
function propose(rng,settings={}){const int=n=>Math.floor(rng()*n),pick=a=>a[int(a.length)];const group=int(3),rule=settings.rule??(group===0?'m-league':'network'),origin=settings.origin??(group===2?30000:25000),round=settings.round??(3+int(2)),honba=pick([0,0,0,0,1,2]),kyotaku=pick([0,0,0,0,1,2]),qijia=int(4),seat=settings.seat??int(4),total=origin*4/100-kyotaku*10;
 // Mixture of gap profiles, independent of the theme. Integer apportionment preserves sum.
 const mode=int(5);const weights=Array.from({length:4},()=>mode===0?0.8+rng()*.4:mode===1?0.35+rng()*1.3:mode===2?-Math.log(Math.max(1e-12,rng())):mode===3?0.1+rng()**2*2:0.1+rng()*2.2);
 const free=total-40, sum=weights.reduce((a,b)=>a+b,0), exact=weights.map(w=>free*w/sum), units=exact.map(x=>10+Math.floor(x));let rem=total-units.reduce((a,b)=>a+b,0);const order=[0,1,2,3].sort((a,b)=>(exact[b]%1)-(exact[a]%1));for(let i=0;i<rem;i++)units[order[i]]++;
 return {scenario:{rule,origin,round,honba,kyotaku,qijia,scores:units.map(x=>x*100),...(settings.network?{network:settings.network}:{})},seat};}
module.exports={classify,propose,makeRng,themes,tiers,caps,common,balanced,prefer};
// Single-case API. A requested tier is never silently changed.
function generate(theme,tier,seed,maxAttempts=10000,settings={}){
 if(!themes.includes(theme)||!tiers.includes(tier)||!Number.isInteger(seed)||seed<0||seed>4294967295||!Number.isInteger(maxAttempts)||maxAttempts<1)throw Error('invalid generation request');
 const rng=makeRng(seed);for(let i=1;i<=maxAttempts;i++){const p=propose(rng,settings);if(!common(p.scenario))continue;const cls=classify(p.scenario,p.seat);if(cls[theme]?.tier===tier&&prefer(theme,cls[theme],rng))return {...p,theme,tier,classification:cls,attempts:i,seed:Math.floor(rng()*4294967296)};}
 throw Error('requested conditions not found within attempt limit');
}
module.exports.generate=generate;

return module.exports;})();

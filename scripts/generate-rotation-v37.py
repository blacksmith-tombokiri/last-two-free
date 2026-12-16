from pathlib import Path
root=Path(__file__).resolve().parents[1]; cpu=root/'src/cpu'
s=(cpu/'rotation-v36-stages.jsfrag').read_text()
def stage(n,nextn):
 return s[s.index(f"'./rotation-v36-stage{n}':"):s.index(f"'./rotation-v36-stage{nextn}':")].replace(f"'./rotation-v36-stage{n}':",f"'./rotation-v37-stage{n}':",1)
def rep(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
a=stage(32,33)
a=rep(a,'function pick(rows,basic,p,sh=0)', '''// Current rank, not the start rank. Keep terminal-champion and rank-up routes distinct.
 function routeGuard(base,r,p){
  const bt=topMetric(base),rt=topMetric(r),floor=p.rank===2?.85:p.urgency>=.65?.70:.80;
  if(bt>.01&&rt+1e-9<bt*floor)return 'top_route_loss';
  if(base.goalCopies>=.5&&r.goalCopies+1e-9<base.goalCopies*.70&&rt<=bt+1e-9)return 'rank_route_loss';
  return null;
 }
 function gainFor(base,r,p,sh){
  if(sh===0&&base.action.replace(/\\*$/,'')===r.action.replace(/\\*$/,'')&&base.action!==r.action){
   const sameRoutes=topMetric(r)+1e-9>=topMetric(base)&&r.goalCopies+1e-9>=base.goalCopies&&r.legalCopies>=base.legalCopies;
   return p.minGain*(sameRoutes&&p.rank===2&&p.urgency>=.65?.55:.80);
  }
  return p.minGain;
 }
 // All effective draw types for each selected outer discard, same denominator.
 // Unknown non-progressing draws contribute zero to this one-draw proxy.
 function summarizeBuild(r,baseUke,branches,currentRank){
  const weight=sum(branches.map(b=>b.n));if(weight!==r.uke||!weight||baseUke<=0)return null;
  const total=k=>sum(branches.map(b=>b.n*(b.best?.[k]??0)));
  return {action:r.p,utility:total('utility')/baseUke,legalCopies:total('legalCopies')/weight,
   goalCopies:total('goalCopies')/baseUke,expectedTopCopies:sum(branches.map(b=>b.n*(b.best?topMetric(b.best):0)))/baseUke,
   bestRank:Math.min(currentRank,...branches.map(b=>b.best?.bestRank??currentRank)),uke:r.uke,sampledWeight:weight,coverage:1,
   commonDenominator:baseUke,conditionalGoalCopies:total('goalCopies')/weight,conditionalUtility:total('utility')/weight};
 }
 function pick(rows,basic,p,sh=0)''')
a=rep(a,'wait_ratio:0,no_gain:0','wait_ratio:0,no_gain:0,top_route_loss:0,rank_route_loss:0')
a=rep(a,'if(r.utility+1e-9<base.utility+p.minGain){','const guard=routeGuard(base,r,p);if(guard){rejections[guard]++;continue;}\n   if(r.utility+1e-9<base.utility+gainFor(base,r,p,sh)){')
start=a.index('   const out=[];for(const r of list)');end=a.index('\n   return out;',start)
a=a[:start]+'''   const out=[];for(const r of list){const branches=[];for(const {tile,n} of r.draws){const b=r.a.clone().zimo(tile),reduced=t=>Math.max(0,count(t)-(t===tile?1:0));let best=null;const discards=this.get_dapai(b).map(p=>({p,a:b.clone().dapai(p)})).filter(x=>M.Util.xiangting(x.a)===0).map(x=>({...x,uke:sum(this.rm2Waits(x.a,reduced).map(w=>w.n))})).sort((a,b)=>b.uke-a.uke||a.p.localeCompare(b.p)).slice(0,3);
     for(const q of discards){const rr=new Set([...river,norm(r.p),norm(q.p)]);for(const reach of [false,...(this.allow_lizhi(b,q.p)?[true]:[])]){const v=this.rm2Coverage(c,q.a,rr,reach,reduced,budget);if(!v)return null;if(!best||v.utility>best.utility+1e-9||(Math.abs(v.utility-best.utility)<=1e-9&&topMetric(v)>topMetric(best)))best=v;}}
     branches.push({tile,n,best});}
    const row=summarizeBuild(r,base.uke,branches,Q.totals(c).rank);if(!row)return null;out.push(row);}
'''+a[end:]
a=rep(a,'return {RotationV32AI,profile,value,pick};','return {RotationV32AI,profile,value,pick,routeGuard,gainFor,summarizeBuild};')
b=stage(33,34)
b=rep(b,'minWait:r===4&&p.urgency>.65?1:2','minWait:r===4&&p.urgency>.65?1:2') # preserve scope
b=rep(b,'function pick(rows,basic,p){','''function classify(base,r){if(base.action.replace(/\\*$/,'')===r.action.replace(/\\*$/,'')&&base.action!==r.action)return 'riichi_switch';return r.risk.cost>base.risk.cost+1e-9||r.risk.max>base.risk.max+1e-9||r.risk.combined>base.risk.combined+1e-9?'attack':'defense';}
 function marginFor(base,r,p){const kind=classify(base,r);if(kind==='riichi_switch')return Math.max(p.margin, r.action.endsWith('*')&&r.coverage.legalCopies<=2&&p.remaining<=20?.10:.06);if(kind==='attack')return p.margin;return Math.max(p.margin,.05);}
 function pick(rows,basic,p){''')
b=rep(b,'wait_floor:0,no_gain:0','wait_floor:0,no_gain:0,wait_loss:0,top_route_loss:0,rank_route_loss:0')
b=rep(b,'if(r.score<base.score+p.margin){','''const kind=classify(base,r),bc=base.coverage;
   if(bc){
    const guard=V32.routeGuard(bc,r.coverage,p);if(guard){rejections[guard]++;continue;}
    if(kind==='defense'&&r.coverage.legalCopies+1e-9<bc.legalCopies*.75){rejections.wait_loss++;continue;}
   }
   if(r.score<base.score+marginFor(base,r,p)){''')
b=rep(b,'attack,pick};','attack,pick,classify,marginFor};')
(cpu/'rotation-v37-stages.jsfrag').write_text('// Generated from frozen v3.6 stages; separate experimental policy.\n'+a+b)

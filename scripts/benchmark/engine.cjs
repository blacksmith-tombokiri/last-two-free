'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const hash=x=>crypto.createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
function load(root=path.resolve(__dirname,'../..')){
 const read=p=>fs.readFileSync(path.join(root,p),'utf8'), manifest=JSON.parse(read('build-manifest.json'));
 const files=manifest.script_parts.filter(p=>p.endsWith('.jsfrag')||p==='src/core/loader.js'||['src/modes/normal.js','src/modes/rotation/constants.js','src/modes/rotation/scenario.js','src/modes/rotation/standings.js'].includes(p));
 const bootstrap=read('src/ui/bootstrap.js').split('\n').filter(s=>/^function (makeSeedRng|seededWall|signature)\(/.test(s)).join('\n');
 const code=bootstrap+'\n'+files.map(read).join('\n');const sandbox={console};vm.createContext(sandbox);vm.runInContext(code+'\nthis.mods={localRequire,vendorRequire,makeSeedRng,LTRotationScenario,LTRotationStandings,LTRotation};',sandbox);
 const {localRequire:L,vendorRequire:V,makeSeedRng:rng,LTRotationScenario:RS,LTRotationStandings:ST,LTRotation:C}=sandbox.mods;
 const M=V('@kobalab/majiang-core'),AI=V('@kobalab/majiang-ai'),R=L('./rules'),E=L('./engine-factory')(M,AI,R),S=L('./strategy')(R),Q=L('./rotation-conditions')(R),P=L('./policy')(E,R,M),RP=L('./rotation-policy')(E,R,M,P);
 const RV=L('./rotation-v2')(E,R,M,P,RP),V31=L('./rotation-v31')(E,R,M,P,RP,RV),V32=L('./rotation-v32')(E,R,M,P,RP,RV,V31),V33=L('./rotation-v33')(E,R,M,P,RP,RV,V31,V32),V34=L('./rotation-v34')(E,R,M,P,RP,RV,V31,V32,V33),V35=L('./rotation-v35')(E,R,M,P,RP,RV,V31,V32,V33,V34);
 const V36=L('./rotation-v36'),models=Object.fromEntries(Object.keys(V36.profiles).map(n=>[n,V36.create(E,R,M,P,RP,RV,n)]));
 const factories={'basic':s=>new E.TestAI(),'condition-v16':s=>new P.ReviewedStrategyAI(s),'rotation-v1':(s,c)=>new RP.RotationAI(s,c),'rotation-v2':(s,c)=>new RV.RotationV2AI(s,c),'rotation-v3.1':(s,c)=>new V31.RotationV31AI(s,c),'rotation-v3.2':(s,c)=>new V32.RotationV32AI(s,c),'rotation-v3.3':(s,c)=>new V33.RotationV33AI(s,c),'rotation-v3.4':(s,c)=>new V34.RotationV34AI(s,c),'rotation-v3.5':(s,c)=>new V35.RotationV35AI(s,c)};
 for(const [name,model] of Object.entries(models))factories['rotation-v3.6-'+name]=(s,c)=>new model.RotationV36AI(s,c);
 for(const k of V36.switches){const model=V36.create(E,R,M,P,RP,RV,'balanced',[k]);factories['rotation-v3.6-balanced-no-'+k]=(s,c)=>new model.RotationV36AI(s,c);}
 const V37=L('./rotation-v37'),hybrid=V37.create(E,R,M,P,RP,RV);factories['rotation-v3.7-hybrid']=(s,c)=>new hybrid.RotationV37AI(s,c);
 return {V37,hybrid,R,E,S,Q,RS,ST,C,rng,factories,RV,V31,V32,V33,V34,V35,V36,models,M,sourceHash:hash(code),version:manifest.source_version};
}
const arr=(n,f)=>Array.from({length:n},(_,i)=>f(i)), sum=a=>a.reduce((x,y)=>x+y,0), ranks=a=>a.map(x=>1+a.filter(y=>y>x).length), incr=(a,k)=>a[k]=(a[k]||0)+1;
const seedFor=(...a)=>parseInt(hash(a).slice(0,8),16);
const ruleSpecs=[{key:'network25',rule:'network',origin:25000},{key:'network30',rule:'network',origin:30000},{key:'mleague',rule:'m-league',origin:25000}];
function start(api,scenario,seat,cum){return api.Q.totals(api.S.context(scenario,seat,{},api.Q.series(cum)));}
function fixedCase(api,format,spec,seat,rank,rep,seed){
 const random=api.rng(seedFor(seed,'scenario',format,spec.key,seat,rank,rep));
 const p=api.RS.generate({format,rule:spec.rule,origin:spec.origin,seat:(seat+1)%4,random});const m=api.RS.match(p,4),s=m.scenario,id=m.engineIdByPlayer.YOU;
 const gap=arr(3,()=>[30,80,150,250,450][Math.floor(random()*5)]);let sorted=[0];for(const g of gap)sorted.push(sorted.at(-1)-g);const shift=Math.floor(-sum(sorted)/4);sorted=sorted.map(x=>x+shift);sorted[0]-=sum(sorted);
 const others=arr(4,i=>i).filter(i=>i!==id);for(let i=others.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[others[i],others[j]]=[others[j],others[i]];}
 const ids=others.slice();ids.splice(rank-1,0,id);const target=arr(4,()=>0);ids.forEach((v,i)=>target[v]=sorted[i]);
 const zero=start(api,s,seat,[0,0,0,0]);const cumulative10=target.map((v,i)=>v-zero.totals10[i]);const current=start(api,s,seat,cumulative10);
 if(current.rank!==rank||sum(cumulative10)!==0||m.humanSeat!==seat)throw Error('case mapping');
 return {id:`fixed-${format}-${spec.key}-s${seat}-r${rank}-n${rep}`,group:'fixed',format,ruleKey:spec.key,seat,startRank:rank,rep,scenario:s,focusId:id,cumulative10,startTotals10:current.totals10,seed:seedFor(seed,'wall',format,spec.key,seat,rank,rep),plan:p,playerByEngineId:m.playerByEngineId};
}
function fixedPlan(api,reps,seed){const cases=[];for(let rep=0;rep<reps;rep++)for(const format of ['STANDARD','LONG'])for(const spec of ruleSpecs)for(let seat=0;seat<4;seat++)for(let rank=1;rank<=4;rank++)cases.push(fixedCase(api,format,spec,seat,rank,rep,seed));return cases;}
function simulate(api,scenario,seed,policies,cum,focusId){
 const reasons={},observations={},overrides={},times=[],winDecisions={accept:0,pass:0},t0=performance.now();let actionDepth=0;
 const match=api.E.simulate(scenario,{wallRandom:api.rng(seed),playerFactory:({id,scenario})=>{const f=api.factories[policies[id]];if(!f)throw Error('unknown policy '+policies[id]);const p=f(scenario,cum);if(id===focusId){
  p.ltObserve=(kind,d)=>{if(!kind.startsWith('strategy_'))return;incr(observations,kind);if(d.reason)incr(reasons,kind+':'+d.reason);if(Object.hasOwn(d,'basic')&&Object.hasOwn(d,'selected')&&d.basic!==d.selected)incr(overrides,kind);if(kind==='strategy_win'&&typeof d.accept==='boolean')winDecisions[d.accept?'accept':'pass']++;};
  for(const key of ['action','declareTenpai']){const fn=p[key];if(typeof fn!=='function')continue;p[key]=function(...a){const outer=actionDepth++===0,phase=key==='action'?Object.keys(a[0])[0]:key,t=performance.now();try{return fn.apply(this,a);}finally{actionDepth--;if(outer)times.push({phase,ms:performance.now()-t});}};}
 }return p;}});
 const p=match.paipu,point10=p.point.map(x=>Math.round(Number(x)*10)),total10=point10.map((x,i)=>x+cum[i]);if(sum(point10)||sum(total10))throw Error('point conservation');
 const stats={hands:0,wins:0,ronWins:0,tsumoWins:0,dealInHands:0,dealInEvents:0,riichiHands:0,callEvents:0,kanEvents:0,drawHands:0};
 for(const hand of p.log){stats.hands++;const q=hand[0].qipai,seat=(focusId-scenario.qijia-q.jushu+8)%4;let dealt=false,riichi=false;for(const ev of hand){const h=ev.hule;if(h){if(h.l===seat){stats.wins++;stats[h.baojia==null?'tsumoWins':'ronWins']++;}if(h.baojia===seat){stats.dealInEvents++;dealt=true;}}if(ev.dapai?.l===seat&&ev.dapai.p.endsWith('*'))riichi=true;if(ev.fulou?.l===seat){stats.callEvents++;if(/^[mpsz]\d{4}/.test(ev.fulou.m))stats.kanEvents++;}if(ev.gang?.l===seat)stats.kanEvents++;if(ev.pingju)stats.drawHands++;}if(dealt)stats.dealInHands++;if(riichi)stats.riichiHands++;}
 const timing=times.filter(t=>['zimo','gangzimo','dapai','fulou','gang','declareTenpai'].includes(t.phase)).map(t=>t.ms);
 return {point10,total10,ranks:ranks(total10),matchRanks:p.rank,finalScores:p.defen,stats,events:match.events,elapsedMs:performance.now()-t0,decisionCallbackMs:timing,observations,reasons,overrides,winDecisions,initialDealHash:hash(p.log[0][0].qipai),recordHash:hash(p),logHash:hash(p.log)};
}
function runCase(api,c,arms,opponent){const current=start(api,c.scenario,c.seat,c.cumulative10);if(current.rank!==c.startRank||JSON.stringify(current.totals10)!==JSON.stringify(c.startTotals10)||api.S.context(c.scenario,c.seat).id!==c.focusId)throw Error('case integrity');const results=[];for(const arm of arms){const policies=arr(4,i=>i===c.focusId?arm:opponent);try{const r=simulate(api,c.scenario,c.seed,policies,c.cumulative10,c.focusId);results.push({arm,ok:true,policies,...r,rank:r.ranks[c.focusId],own10:r.total10[c.focusId],singleChampion:r.ranks.filter(x=>x===1).length===1&&r.ranks[c.focusId]===1});}catch(e){results.push({arm,ok:false,error:String(e.stack||e),diagnostic:e.diagnostic??null});}}const good=results.filter(r=>r.ok);if(good.length===2&&good[0].initialDealHash!==good[1].initialDealHash)throw Error('paired initial deal mismatch');return {caseId:c.id,group:c.group,format:c.format,ruleKey:c.ruleKey,seat:c.seat,startRank:c.startRank,focusId:c.focusId,results};}
function realHistory(api,format,spec,attempt,seed){const random=api.rng(seedFor(seed,'history',format,spec.key,attempt));const p=api.RS.generate({format,rule:spec.rule,origin:spec.origin,seat:'random',random});const cumulative=Object.fromEntries(api.C.players.map(x=>[x,0])),history=[];for(let n=1;n<=3;n++){const m=api.RS.match(p,n),wallSeed=seedFor(seed,'history-wall',format,spec.key,attempt,n);const r=simulate(api,m.scenario,wallSeed,arr(4,()=> 'condition-v16'),[0,0,0,0],m.engineIdByPlayer.YOU);for(const player of api.C.players)cumulative[player]+=r.point10[m.engineIdByPlayer[player]];history.push({match:n,seed:wallSeed,playerByEngineId:m.playerByEngineId,point10:r.point10,logHash:r.logHash});}const m=api.RS.match(p,4),cum=m.playerByEngineId.map(x=>cumulative[x]),seat=m.humanSeat,current=start(api,m.scenario,seat,cum);return {id:`history-${format}-${spec.key}-${attempt}`,group:'history',format,ruleKey:spec.key,seat,startRank:current.rank,scenario:m.scenario,focusId:m.engineIdByPlayer.YOU,cumulative10:cum,startTotals10:current.totals10,seed:seedFor(seed,'history-wall',format,spec.key,attempt,4),plan:p,playerByEngineId:m.playerByEngineId,history};}
module.exports={load,hash,seedFor,fixedPlan,runCase,realHistory,ruleSpecs,ranks,start};

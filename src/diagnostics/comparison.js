const groups=[['network',25000,3],['network',25000,4],['network',30000,3],['network',30000,4],['m-league',25000,3],['m-league',25000,4]];
function benchSpec(i){if(!Number.isInteger(i)||i<0||i>=96)throw Error('id range');const [rule,origin,round]=groups[i%6],rotation=Math.floor(i/6)%4,profile=Math.floor(i/24),base=[[32000,28000,24000,16000],[26500,25500,24500,23500],[48000,31000,16000,5000],[29000,27000,23000,18000]][profile].map(x=>x+origin-25000);return {i,seed:(0x4c540700+i)>>>0,profile,rotation,scenario:{rule,origin,round,scores:base.slice(rotation).concat(base.slice(0,rotation)),qijia:(profile+rotation)%4,honba:profile===3?2:0,kyotaku:profile===3?3:0}};}
function benchRunOne(E,i){const c=benchSpec(i),t=Date.now();try{const s=E.simulate(c.scenario,{wallRandom:makeSeedRng(c.seed)});const a=auditMatch({scenario:s.scenario,paipu:s.paipu});if(a.failed.length)throw Error(a.failed.join('; '));return {...c,status:'pass',audit:a,paipu:s.paipu,ms:Date.now()-t};}catch(e){return {...c,status:'fail',error:e.message,diagnostic:e.diagnostic||null,ms:Date.now()-t};}}

'use strict';
// All metrics count actual accepted actions in paipu, not CPU requests.
function summarizeBench(results){
 const passed=results.filter(r=>r.status==='pass'), byRank={},bySeat={},byRule={},byGroup={},byProfile={};
 const make=()=>({starts:0,top:0,topCredit:0,rankSum:0,improved:0,unchanged:0,worsened:0,pointSum:0,scoreDeltaSum:0,rankCounts:[0,0,0,0],playerHands:0,winHands:0,dealInHands:0,openHands:0,riichiHands:0,winEvents:0,dealInEvents:0,tsumoEvents:0,ronEvents:0,discards:0,chi:0,pon:0,daiminkan:0,ankan:0,kakan:0,riichiDeclarations:0,declaredTenpai:0,exhaustiveDrawHands:0});
 const overall=make(),mat=Array.from({length:4},()=>[0,0,0,0]);const get=(o,k)=>o[k]??=make();let hands=0,auditChecks=0,drawHands=0,abortiveHands=0,westHands=0,westEnds=0;
 for(const r of passed){const p=r.paipu,c=r.scenario,start=c.scores,ids=start.map((_,l)=>(p.qijia+c.round-1+l)%4),rank0=start.map(v=>1+start.filter(x=>x>v).length),topN=p.rank.filter(x=>x===1).length; auditChecks+=r.audit.checks;
  const metrics=ids.map((id,l)=>[overall,get(byRank,rank0[l]),get(bySeat,l),get(byRule,c.rule),get(byGroup,`${c.rule}/${c.origin}/S${c.round}`),get(byProfile,r.profile)]);
  ids.forEach((id,l)=>{const rk=p.rank[id];mat[rank0[l]-1][rk-1]++;for(const b of metrics[l]){b.starts++;b.top+=+(rk===1);b.topCredit+=rk===1?1/topN:0;b.rankSum+=rk;b.improved+=+(rk<rank0[l]);b.unchanged+=+(rk===rank0[l]);b.worsened+=+(rk>rank0[l]);b.pointSum+=Number(p.point[id]);b.scoreDeltaSum+=p.defen[id]-start[l];b.rankCounts[rk-1]++;}});
  for(const h of p.log){hands++;const q=h[0].qipai,hm=[0,1,2,3].map(l=>metrics[ids.indexOf((p.qijia+q.jushu+l)%4)]),flags=Array.from({length:4},()=>({win:false,deal:false,open:false,riichi:false}));if(q.zhuangfeng>=2)westHands++;
   const inc=(l,k)=>{for(const b of hm[l])b[k]++;};for(let l=0;l<4;l++)inc(l,'playerHands');
   for(const e of h.slice(1)){if(e.dapai){const {l,p}=e.dapai;inc(l,'discards');if(p.endsWith('*')){flags[l].riichi=true;inc(l,'riichiDeclarations');}}
    if(e.fulou){const {l,m}=e.fulou,d=m.slice(1).replace(/[^0-9]/g,'').replace(/0/g,'5');flags[l].open=true;inc(l,d.length===4?'daiminkan':new Set(d).size===1?'pon':'chi');}
    if(e.gang){const {l,m}=e.gang;inc(l,/[+=-]/.test(m)?'kakan':'ankan');}
    if(e.hule){const {l,baojia}=e.hule;flags[l].win=true;inc(l,'winEvents');inc(l,baojia==null?'tsumoEvents':'ronEvents');if(baojia!=null){flags[baojia].deal=true;inc(baojia,'dealInEvents');}}
    if(e.pingju){if(e.pingju.name==='荒牌平局'){drawHands++;for(let l=0;l<4;l++){inc(l,'exhaustiveDrawHands');if(e.pingju.shoupai[l])inc(l,'declaredTenpai');}}else if(e.pingju.name!=='流し満貫')abortiveHands++;}
   }
   flags.forEach((f,l)=>{for(const [k,v] of Object.entries(f))if(v)inc(l,{win:'winHands',deal:'dealInHands',open:'openHands',riichi:'riichiHands'}[k]);});
  }if(p.log.at(-1)[0].qipai.zhuangfeng>=2)westEnds++;
 }
 const decorate=b=>({...b,topRate:b.starts?b.top/b.starts:null,topShare:b.starts?b.topCredit/b.starts:null,averageRank:b.starts?b.rankSum/b.starts:null,improvementRate:b.starts?b.improved/b.starts:null,averagePoint:b.starts?b.pointSum/b.starts:null,averageScoreDelta:b.starts?b.scoreDeltaSum/b.starts:null,winRate:b.playerHands?b.winHands/b.playerHands:null,dealInRate:b.playerHands?b.dealInHands/b.playerHands:null,openRate:b.playerHands?b.openHands/b.playerHands:null,riichiRate:b.playerHands?b.riichiHands/b.playerHands:null,declaredTenpaiRate:b.exhaustiveDrawHands?b.declaredTenpai/b.exhaustiveDrawHands:null});
 const map=o=>Object.fromEntries(Object.entries(o).map(([k,b])=>[k,decorate(b)]));return {completed:results.length,passed:passed.length,failed:results.length-passed.length,hands,auditChecks,drawHands,abortiveHands,westHands,westEnds,overall:decorate(overall),byRank:map(byRank),bySeat:map(bySeat),byRule:map(byRule),byGroup:map(byGroup),byProfile:map(byProfile),rankTransition:mat};
}

let benchResults=[],benchActive=false,benchStopFlag=false;
function benchDisplay(){const s=summarizeBench(benchResults);const pct=x=>x==null?'--':(x*100).toFixed(1)+'%';$('benchStatus').textContent=`${s.completed}/96対局（合格 ${s.passed} / 異常 ${s.failed}）・${s.hands}局\n和了率 ${pct(s.overall.winRate)} / 放銃率 ${pct(s.overall.dealInRate)} / 副露率 ${pct(s.overall.openRate)} / リーチ率 ${pct(s.overall.riichiRate)}\n開始順位別トップ率：`+[1,2,3,4].map(r=>`${r}着 ${pct(s.byRank[r]?.topRate)}`).join(' / ');$('benchStart').disabled=benchActive;$('benchStop').disabled=!benchActive;$('benchResume').disabled=benchActive||!benchResults.length||benchResults.length===96;$('benchSave').disabled=!benchResults.length||benchActive;}
async function benchBatch(reset){if(busy||benchActive)return;if(reset)benchResults=[];busy=true;benchActive=true;benchStopFlag=false;benchDisplay();try{await init();const M=vendorRequire('@kobalab/majiang-core'),AI=vendorRequire('@kobalab/majiang-ai'),R=localRequire('./rules'),E=localRequire('./engine-factory')(M,AI,R);for(let i=benchResults.length;i<96&&!benchStopFlag;i++){await new Promise(r=>setTimeout(r,0));if(benchStopFlag)break;benchResults.push(benchRunOne(E,i));benchDisplay();}}catch(e){message('ベンチマーク異常：'+e.message);}finally{busy=false;benchActive=false;benchDisplay();}}
$('benchStart').onclick=()=>{if(!benchResults.length||confirm('現在のベンチマーク結果を置き換えますか？'))benchBatch(true);};$('benchResume').onclick=()=>benchBatch(false);$('benchStop').onclick=()=>{benchStopFlag=true;};$('benchSave').onclick=()=>saveJSON({schema:'lt-baseline-bench-v1',version:'0.04.7',planned:96,mode:'four identical baseline CPU; no scripted human',dependencies:{core:'1.4.1',ai:'1.3.0'},summary:summarizeBench(benchResults),results:benchResults},'LAST-TWO-v0.04.7-benchmark.json');



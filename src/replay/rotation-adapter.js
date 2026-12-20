// Explicit completed-match export; never include other/future wall seeds.
const LTRotationReplay=(()=>{
 const C=LTRotation,T=LTRotationStandings;
 const algorithm='rm-wall-v1',legacyVersion='rotation-v1/condition-v16-p2',v2Version='rotation-v2/condition-v16-p2',v31Version='rotation-v3.1/condition-v16-p2',v32Version='rotation-v3.2/condition-v16-p2',v33Version='rotation-v3.3/condition-v16-p2',v34Version='rotation-v3.4/condition-v16-p2',cpuVersion='rotation-v3.5/condition-v16-p2',v36Version='rotation-v3.6-balanced/condition-v16-p2',v37Version='rotation-v3.7-hybrid/condition-v16-p2';
 function policyForVersion(v){C.assert([legacyVersion,v2Version,v31Version,v32Version,v33Version,v34Version,cpuVersion,v36Version,v37Version].includes(v),'未対応ROTATION MATCH CPU版');return v===v37Version?'rotation-v3.7-hybrid':v===v36Version?'rotation-v3.6-balanced':v===legacyVersion?'rotation-v1':v===v2Version?'rotation-v2':v===v31Version?'rotation-v3.1':v===v32Version?'rotation-v3.2':v===v33Version?'rotation-v3.3':v===v34Version?'rotation-v3.4':'rotation-v3.5';}
 function capture(f,plan,match,prior){return C.freeze(C.copy({version:1,algorithm,cpuVersion:f.cpuPolicy==='rotation-v3.7-hybrid'?v37Version:f.cpuPolicy==='rotation-v3.6-balanced'?v36Version:f.cpuPolicy==='rotation-v3.5'?cpuVersion:f.cpuPolicy==='rotation-v3.4'?v34Version:f.cpuPolicy==='rotation-v3.3'?v33Version:f.cpuPolicy==='rotation-v3.2'?v32Version:f.cpuPolicy==='rotation-v3.1'?v31Version:f.cpuPolicy==='rotation-v2'?v2Version:legacyVersion,plan,matchNo:match.number,mapping:match.playerByEngineId,cumulative10Before:prior,cpuPolicy:f.cpuPolicy,seed:f.seed,initialSignature:f.initialSignature,actions:f.trace,checkpoint:f.state(),logSignature:signature(f.g._paipu.log)}));}
 function validate(meta,record,plan=meta?.plan,matchNo=meta?.matchNo,prior=meta?.cumulative10Before,seed=meta?.seed){const m=LTRotationScenario.match(plan,matchNo,policyForVersion(meta?.cpuVersion));C.assert(meta?.version===1&&meta.algorithm===algorithm&&meta.cpuPolicy===m.cpuPolicy,'未対応ROTATION MATCH再現版');C.assert(C.same(meta.plan,plan)&&meta.matchNo===matchNo&&C.same(meta.mapping,m.playerByEngineId)&&C.same(meta.cumulative10Before,prior)&&meta.seed===seed&&C.seed(seed),'ROTATION MATCH再現文脈不一致');C.assert(C.players.every(p=>Number.isSafeInteger(prior?.[p]))&&C.players.reduce((a,p)=>a+prior[p],0)===0&&(matchNo!==1||C.players.every(p=>prior[p]===0)),'累積ポイント不正');C.assert(Array.isArray(meta.actions)&&meta.actions.length<=50000&&meta.actions.every(a=>Number.isSafeInteger(a?.serial)&&typeof a.phase==='string'&&typeof a.after==='string'&&(a.reply===null||a.reply&&typeof a.reply==='object'&&!Array.isArray(a.reply)))&&typeof meta.initialSignature==='string','操作履歴不正');readPaipu(record);C.assert(record.log.every(h=>h.at(-1).hule||h.at(-1).pingju),'未完了牌譜');T.result(m,record,meta.checkpoint?.final);C.assert(signature(record.log)===meta.logSignature,'牌譜署名不一致');return m;}
 function exportMatch(session,n){const r=session.results[n-1],meta=session.replayAt(n);C.assert(r&&meta,'再現情報なし');return {format:'LAST-TWO-RM-replay',version:1,record:r.record,ltRMReplay:meta,displayName:session.displayName};}
 async function restore(F,data,progress=()=>{}){C.assert(data?.format==='LAST-TWO-RM-replay'&&data.version===1,'ROTATION MATCH再現JSONが必要');const r=data.ltRMReplay,m=validate(r,data.record),f=new F(m.scenario,m.humanSeat,{seed:r.seed,cpuPolicy:r.cpuPolicy,playerNames:m.playerNames,...(m.number===4?{cumulative10:m.playerByEngineId.map(p=>r.cumulative10Before[p])}:{}),thoughtLog:false});C.assert(f.initialSignature===r.initialSignature,'開始署名不一致');for(let i=0;i<r.actions.length;i++){const a=r.actions[i],s=f.state();C.assert(!s.final&&s.serial===a.serial&&s.phase===a.phase,'再現操作状態不一致 '+(i+1));let ix=null;if(a.reply!==null){ix=f.options.findIndex(o=>C.same(o.reply,a.reply));C.assert(ix>=0,'再現選択肢不一致 '+(i+1));}else C.assert(!f.options.length,'再現操作不足');const next=f.advance(s.serial,ix);C.assert(signature(next)===a.after,'再現操作結果不一致 '+(i+1));if(i%32===31){progress(i+1,r.actions.length);await new Promise(resolve=>setTimeout(resolve,0));}}C.assert(f.final&&C.same(f.state(),r.checkpoint)&&signature(f.g._paipu.log)===r.logSignature&&C.same(f.record(),data.record),'再現終局不一致');return f;}
 return Object.freeze({capture,validate,exportMatch,restore,cpuVersion,legacyVersion,v2Version,v31Version,v32Version,v33Version,v34Version,v36Version,v37Version,policyForVersion});
})();

// Portable, completed games only. Never serialize Session or its replay metadata.
const RMPaipu=(()=>{
 const format='LAST-TWO-RM-paipu',C=LTRotation,T=LTRotationStandings,S=LTRotationScenario;
 function build(plan,records,selectedMatch=1){
  C.assert(records.length>=1&&records.length<=4&&Number.isInteger(selectedMatch)&&selectedMatch>=1&&selectedMatch<=records.length,'収録戦数・選択戦が不正です');
  plan=S.validate(plan);
  const matches=records.map((p,i)=>{
   const review=readReview(p),pos=review?.position;
   const record=makeShareRecord(p,pos?{hand:pos.hand,index:pos.index}:null,review?.comment??'');
   C.assert(record.log.every(h=>h.at(-1).hule||h.at(-1).pingju),'未完了の局があります');
   const r=T.result(S.match(plan,i+1),record,{scores:record.defen,rank:record.rank,point:record.point});
   return {matchNo:i+1,record,matchRanksByPlayer:r.matchRanksByPlayer,points10ByPlayer:r.points10ByPlayer};
  });
  matches.forEach((r,i)=>{r.cumulative10ByPlayer=T.summarize(matches.slice(0,i+1)).totals10ByPlayer;});
  return {format,version:1,plan,selectedMatch,matches,standings:T.summarize(matches)};
 }
 function fromSession(session,n=1){
  return build(session.plan,session.results.map(r=>({...r.record,ltRMDisplayName:session.displayName})),n);
 }
 function read(data){
  C.assert(data.format===format&&data.version===1&&Array.isArray(data.matches)&&data.matches.length<=4&&Number.isInteger(data.selectedMatch),'一括牌譜の形式不正');
  const out=build(data.plan,data.matches.map(r=>r.record),data.selectedMatch);
  const sameMap=(a,b)=>C.players.every(p=>a?.[p]===b[p]);
  out.matches.forEach((r,i)=>{
   const input=data.matches[i];
   C.assert(input.matchNo===r.matchNo&&['matchRanksByPlayer','points10ByPlayer','cumulative10ByPlayer'].every(k=>sameMap(input[k],r[k])),'各戦成績の不一致');
  });
  C.assert(sameMap(data.standings?.totals10ByPlayer,out.standings.totals10ByPlayer)&&sameMap(data.standings?.ranksByPlayer,out.standings.ranksByPlayer)&&C.same(data.standings.leaders,out.standings.leaders),'総合成績の不一致');
  return out;
 }
 return Object.freeze({format,fromSession,read});
})();

const LTRotationStandings=(()=>{
 'use strict';
 const C=LTRotation;
 function point10(v){
  C.assert(typeof v==='string'&&/^-?\d+\.\d$/.test(v),'精算ポイント形式不正');
  const neg=v.startsWith('-'),[a,b]=v.replace('-','').split('.');const n=Number(a)*10+Number(b);
  C.assert(Number.isSafeInteger(n),'精算ポイント範囲外');return n===0?0:neg?-n:n;
 }
 function mapVector(values,mapping){C.assert(Array.isArray(values)&&values.length===4,'4人の成績が必要');return C.byPlayer(p=>values[mapping.engineIdByPlayer[p]]);}
 function rankings(totals){C.assert(C.players.every(p=>Number.isSafeInteger(totals[p])),'累積値不正');return C.byPlayer(p=>1+C.players.filter(q=>totals[q]>totals[p]).length);}
 function summarize(results){const totals=C.byPlayer(p=>results.reduce((a,r)=>a+r.points10ByPlayer[p],0));C.assert(C.players.every(p=>Number.isSafeInteger(totals[p]))&&Object.values(totals).reduce((a,b)=>a+b,0)===0,'総合ポイント収支不正');const ranks=rankings(totals);return C.freeze({totals10ByPlayer:totals,ranksByPlayer:ranks,leaders:C.players.filter(p=>ranks[p]===1)});}
 function result(match,record,final){
  const s=match.scenario;C.assert(record&&final&&Array.isArray(record.log)&&record.log.length>0,'終局牌譜が必要');
  C.assert(record.qijia===s.qijia&&C.same(record.player,match.playerNames),'参加者・起家不一致');
  const q=record.log[0]?.[0]?.qipai;C.assert(q&&q.zhuangfeng===1&&q.jushu===s.round-1&&q.changbang===s.honba&&q.lizhibang===s.kyotaku&&C.same(q.defen,s.scores),'開始条件不一致');
  C.assert(C.same(record.defen,final.scores)&&C.same(record.rank,final.rank)&&C.same(record.point,final.point),'終局状態と牌譜の不一致');
  C.assert(record.defen.length===4&&record.defen.every(n=>Number.isSafeInteger(n)&&n%100===0)&&record.defen.reduce((a,b)=>a+b,0)===s.origin*4,'終局点数不正');
  C.assert(record.rank.length===4&&record.rank.every(n=>Number.isInteger(n)&&n>=1&&n<=4),'個別順位不正');
  const pts=record.point.map(point10);C.assert(pts.length===4&&pts.reduce((a,b)=>a+b,0)===0,'精算ポイント収支不正');
  return C.freeze({matchNo:match.number,finalScoresByPlayer:mapVector(record.defen,match),matchRanksByPlayer:mapVector(record.rank,match),points10ByPlayer:mapVector(pts,match),record:C.copy(record)});
 }
 return Object.freeze({point10,mapVector,rankings,summarize,result});
})();

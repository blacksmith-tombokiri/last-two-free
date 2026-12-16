// The adapter is the only commentary code allowed to inspect the already-visible UI state.
const LTRotationCommentaryView=(()=>{
 const C=LTRotation,T=LTRotationStandings;
 function tileCounts(hand){const counts={};for(const p of hand){if(!/^[mps][0-9]$|^z[1-7]$/.test(p))continue;const k=p.replace('0','5');counts[k]=(counts[k]??0)+1;}return counts;}
 function handTiles(text){return (String(text??'').match(/[mpsz][^mpsz,]*/g)??[]).flatMap(x=>(x.slice(1).match(/\d/g)??[]).map(n=>x[0]+n));}
 function doraOf(p){const s=p[0],n=+p[1]||5;return s+(s==='z'?(n<=4?n%4+1:(n-5+1)%3+5):n%9+1);}
 function countDora(hand,indicators){const c=tileCounts(hand);return indicators.reduce((a,p)=>a+(c[doraOf(p)]??0),0);}
 function base(fu,han,rule){return han>=13&&rule!=='m-league'?8000:han>=11?6000:han>=8?4000:han>=6?3000:rule==='m-league'&&fu*2**(han+2)===1920?2000:Math.min(fu*2**(han+2),2000);}
 // Counterfactual only: no actual ura indicators or ura count used to decide eligibility.
 function uraPossible({match,wind,round,scenario,seat,discarder,fu,hanWithoutUra,winningTiles,dora,riichi,players,ownSeat,ownTiles,scores,honba,kyotaku,prior,ordinary=true}){
  if(match!==4||wind!==1||round!==4||!ordinary||!riichi||!fu||!hanWithoutUra||!winningTiles.length)return null;
  const Q=localRequire('./rotation-conditions')(localRequire('./rules')),S=localRequire('./strategy')(localRequire('./rules'));
  const ctx=Q.context(scenario,seat,{wind,round,honba,kyotaku,scores},Q.series(prior));
  if(Q.totals(ctx).rank===1)return null; // already leading: not an upset
  const outcome=h=>Q.outcome(ctx,S.win(ctx,seat,discarder,base(fu,h,scenario.rule)));
  const before=outcome(hanWithoutUra);if(before.terminal&&before.overall.rank===1)return null;
  // Maximum achievable additional han from unknown indicator slots, bounded by public tile counts.
  const known=[...winningTiles,...dora];if(ownSeat!==seat)known.push(...ownTiles);
  for(let l=0;l<4;l++){const p=players[l];known.push(...p.river.filter(t=>!/[+=-]$/.test(t)).map(t=>t.slice(0,2)));if(l!==seat&&l!==ownSeat)known.push(...p.melds.flatMap(handTiles));}
  // The winning discard is already represented in the exposed winning hand.
  if(discarder!==null){const t=players[discarder].river.at(-1)?.slice(0,2);if(t){const i=known.lastIndexOf(t);if(i>=0)known.splice(i,1);}}
  const used=tileCounts(known),winCounts=tileCounts(winningTiles),possible=[];
  for(const suit of 'mpsz')for(let i=1;i<=(suit==='z'?7:9);i++){const p=suit+i;for(let j=0;j<Math.max(0,4-(used[p]??0));j++)possible.push(winCounts[doraOf(p)]??0);}
  possible.sort((a,b)=>b-a);const cap=possible.slice(0,dora.length).reduce((a,b)=>a+b,0);
  // Enumerate achievable han sums rather than assume all values up to the maximum exist.
  let dp=Array.from({length:dora.length+1},()=>new Set());dp[0].add(0);for(const v of possible)for(let k=dora.length;k>0;k--)for(const h of dp[k-1])dp[k].add(h+v);
  for(const h of [...dp[dora.length]].sort((a,b)=>a-b)){if(h<=0||h>cap)continue;const o=outcome(hanWithoutUra+h);if(o.terminal&&o.overall.rank===1)return {possible:true,minHan:h};}return null;
 }
 const historyCache=new WeakMap(),startRankCache=new WeakMap();
 function startRank(match){if(!startRankCache.has(match))startRankCache.set(match,localRequire('./rules').settle(match.scenario,match.playerByEngineId.map(p=>match.scenario.scores[match.startSeatByPlayer[p]]),0).rank[match.engineIdByPlayer.YOU]);return startRankCache.get(match);}
 function history(session){const cached=historyCache.get(session);if(cached?.count===session.completedCount)return cached.value;
  const value=session.results.map((r,i)=>{const m=session.schedule[i],s=m.scenario,R=localRequire('./rules'),start=R.settle(s,m.playerByEngineId.map(p=>s.scores[m.startSeatByPlayer[p]]),0),overall=T.summarize(session.results.slice(0,i+1)),stats=LTRotationStoryMemory.fresh(),prior=T.summarize(session.results.slice(0,i)).totals10ByPlayer;let maxGap10=0,leadChanges=0,lastLeaders=null;
   const observe=(scores,kyotaku)=>{try{const current=T.mapVector(R.settle(s,scores,kyotaku).point.map(T.point10),m),totals=C.byPlayer(p=>prior[p]+current[p]);maxGap10=Math.max(maxGap10,Math.max(...Object.values(totals))-totals.YOU);const leads=C.players.filter(p=>totals[p]===Math.max(...Object.values(totals))).join(',');if(lastLeaders!==null&&leads!==lastLeaders)leadChanges++;lastLeaders=leads;}catch(_){/* optional story statistics */}};
   for(const hand of r.record.log){const q=hand[0].qipai,engine=l=>(r.record.qijia+q.jushu+l)%4,player=l=>m.playerByEngineId[engine(l)],wins=[];const scores=Array(4);q.defen.forEach((v,l)=>scores[engine(l)]=v);let kyotaku=q.lizhibang??0;observe(scores,kyotaku);let pendingRiichi=null;for(const e of hand){if(pendingRiichi!==null&&!e.hule){scores[engine(pendingRiichi)]-=1000;kyotaku++;pendingRiichi=null;observe(scores,kyotaku);}if(e.dapai?.p?.includes('*'))pendingRiichi=e.dapai.l;const w=e.hule,draw=e.pingju;if(w){wins.push({id:player(w.l),discarder:w.baojia==null?null:player(w.baojia),points:w.defen,dealer:w.l===0,yaku:(w.hupai??[]).map(x=>x.name)});pendingRiichi=null;}if(w||draw){(w||draw).fenpei.forEach((v,l)=>scores[engine(l)]+=v);if(w)kyotaku=0;observe(scores,kyotaku);}}LTRotationStoryMemory.settle(stats,wins);}
   return {gap10:Math.max(...Object.values(overall.totals10ByPlayer))-overall.totals10ByPlayer.YOU,rank:overall.ranksByPlayer.YOU,ranksByPlayer:{...overall.ranksByPlayer},totals10ByPlayer:{...overall.totals10ByPlayer},matchRank:r.matchRanksByPlayer.YOU,matchRanksByPlayer:{...r.matchRanksByPlayer},startRank:start.rank[m.engineIdByPlayer.YOU],startRanksByPlayer:C.byPlayer(p=>start.rank[m.engineIdByPlayer[p]]),hits:stats.YOU.hits,stats,maxGap10,leadChanges};});historyCache.set(session,{count:session.completedCount,value});return value;
 }

 function project(s,scenario,match,session,live,projection,previous){
  const id=l=>match.playerByEngineId[s.players[l].id], ownTiles=[...s.hand,...s.players[s.seat].melds.flatMap(handTiles)],dora=[...s.dora];
  const handKey=`${s.wind}/${s.round}/${s.honba}`,newDora=previous&&previous.match===match.number&&previous.handKey===handKey?dora.slice(Math.max(1,previous.doraCount)):[];
  const players=s.players.map((p,l)=>({id:id(l),riichi:!!p.riichi,doubleRiichi:!!p.riichi&&p.river.length===1&&p.river[0].includes('*')&&s.players.every(q=>!q.melds.length),melds:p.melds.slice(),river:p.river.slice()}));let event=null;for(const key of ['gang','fulou'])if(s.last?.[key])event={kind:LTRotationCommentaryEvents.meldKind(s.last[key].m),id:id(s.last[key].l),m:s.last[key].m};
  const f={match:match.number,serial:s.serial,handKey,displayName:session.displayName,wind:s.wind,round:s.round,honba:s.honba,remaining:s.remaining,scores:s.players.map(p=>p.score),players,doraCount:dora.length,ownKanDora:countDora(ownTiles,newDora),event,final:!!s.final,leaders:live?C.players.filter(p=>live.ranks[p]===1):null,terminal:!!projection?.end,bust:scenario.rule==='network'&&!!projection?.end&&projection.scores.some(x=>x<0),ranks:live?{...live.ranks}:null,totals:live?{...live.totals}:null,history:history(session),startRank:startRank(match),win:null,draw:null};
  if(s.phase==='hule'&&s.result?.hule){const w=s.result.hule,y=w.hupai??[],ura=y.find(x=>x.name==='裏ドラ')?.fanshu??0,winningTiles=handTiles(w.shoupai);let drama=null;
   try{const prior=live?.prior;if(prior&&projection?.total===1){const eligible=uraPossible({match:match.number,wind:s.wind,round:s.round,scenario,seat:w.l,discarder:w.baojia,fu:w.fu,hanWithoutUra:y.filter(x=>x.name!=='裏ドラ').reduce((a,x)=>a+(typeof x.fanshu==='number'?x.fanshu:0),0),winningTiles,dora,riichi:s.players[w.l].riichi,players:s.players.map(p=>({river:p.river.slice(),melds:p.melds.slice()})),ownSeat:s.seat,ownTiles,scores:s.players.map(p=>p.score),honba:s.honba,kyotaku:s.kyotaku,prior:match.playerByEngineId.map(p=>prior[p]),ordinary:!w.damanguan&&!y.some(x=>x.baojia)});if(eligible)drama={...eligible,success:ura>0&&!!projection.end&&live.ranks[id(w.l)]===1,shared:f.leaders.length>1};}}catch(_){/* unsupported counterfactual: no special event */}
   const limit=w.damanguan?'役満':({8000:'数え役満',6000:'三倍満',4000:'倍満',3000:'跳満',2000:'満貫'})[base(w.fu??0,w.fanshu??0,scenario.rule)]??'';
   f.win={id:id(w.l),ordinal:projection?.number??w.l,ron:w.baojia!==null,discarder:w.baojia===null?null:id(w.baojia),points:w.defen,yakuman:!!w.damanguan,limit,dealer:w.l===0,yaku:y.map(x=>x.name),dora:y.filter(x=>['ドラ','赤ドラ','裏ドラ'].includes(x.name)).reduce((a,x)=>a+(Number(x.fanshu)||0),0),ura,chiitoi:y.some(x=>x.name==='七対子'),kanDora:countDora(winningTiles,dora.slice(1)),uraReversal:drama};
  }else if(s.phase==='pingju'&&s.result?.pingju){const d=s.result.pingju;const declared=(s.tenpaiDeclarations??[]);f.draw={kind:d.name||'荒牌平局',tenpai:d.name==='荒牌平局'?players.filter((p,l)=>!!d.shoupai?.[l]).map(p=>p.id):[],noten:d.name==='荒牌平局'?players.filter((p,l)=>!d.shoupai?.[l]&&(scenario.rule==='network'||(d.fenpei?.[l]??0)<0||declared.some(x=>x.seat===l&&!x.declared))).map(p=>p.id):[],delta:(d.fenpei??[]).slice(),dealer:players[0].id,continues:!projection?.end,declaredOnly:scenario.rule==='m-league'};}
  return f;
 }
 return Object.freeze({project,history,uraPossible,handTiles,countDora,base});
})();

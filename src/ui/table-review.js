// View-only state, scoped to the completed hand. Never carry disclosure into a live hand.
let tableReviewGame=null,tableReviewHand=-1,revealCpu=false,showDiscardKind=false,tableReviewData=null;
function syncTableReview(){
 const hand=game?.g?._paipu?.log?.length??-1,over=roundIsOver();
 if(!over||game!==tableReviewGame||hand!==tableReviewHand){revealCpu=false;showDiscardKind=false;}
 tableReviewGame=game;tableReviewHand=hand;tableReviewData=over?roundReview():null;
 $('tableReview').hidden=!tableReviewData;
 for(const [id,value] of [['revealCpuToggle',revealCpu],['discardKindToggle',showDiscardKind]]){const b=$(id);b.textContent=value?'ON':'OFF';b.setAttribute('aria-pressed',String(value));}
 $('reviewRiverLegend').hidden=!showDiscardKind||!tableReviewData;
}
$('revealCpuToggle').onclick=()=>{if(viewing){stopReplaySE('replay-reveal');replayReveal=!replayReveal;drawPaipu();return;}if(!busy&&roundIsOver()&&tableReviewData){revealCpu=!revealCpu;render();}};
$('discardKindToggle').onclick=()=>{if(viewing){stopReplaySE('replay-discard-kind');replayDiscards=!replayDiscards;drawPaipu();return;}if(!busy&&roundIsOver()&&tableReviewData){showDiscardKind=!showDiscardKind;render();}};
function reviewFace(p,winning=false){const t=tile(p);t.dataset.face=p;t.classList.add('review-face');if(winning){t.classList.add('winning-tile');t.title=p+'／和了牌';}t.setAttribute('aria-label',t.title);return t;}
function winningHandView(h){const concealed=localRequire('./freeplay').tiles(h);let winning=h._zimo?.length===2?h._zimo:null;const i=concealed.lastIndexOf(winning);if(i>=0)concealed.splice(i,1);else winning=null;return {concealed,winning,melds:[...h._fulou]};}
function appendWinningHand(row,p,own){for(const face of p.concealed)row.append(reviewFace(face));if(p.winning){const t=reviewFace(p.winning,true);t.classList.add(own?'draw':'draw-slot');row.append(t);}return row;}
function revealedCpuHand(p){const row=el('div','cpu-hand revealed');row.setAttribute('aria-label','公開手牌');return appendWinningHand(row,p,false);}
// Display-only river rows. Return a removal callback for the temporary animation tile.
function appendRiverTile(r,t){
 let row=r.lastElementChild;
 if(!row||row.children.length>=6){row=el('div','river-row');r.append(row);}
 let slot=t;
 if(t.classList.contains('reach')){slot=el('span','river-reach-slot');slot.append(t);}
 row.append(slot);
 return ()=>{slot.remove();if(!row.children.length)row.remove();};
}
function drawSeat(target,l){const p=state.players[l],root=$(target),own=l===state.seat,ownHand=own?$('hand'):null;root.replaceChildren();root.classList.toggle('active',state.turn===l&&!state.final);const head=el('div','seathead');head.append(el('span','seatlabel',winds[l]),el('span','score',format(state.final?state.final.scores[p.id]:(projectedSettlement()?.scores[p.id]??p.score))));const name=el('div','seat-name',RMUI.active?rmNameFromEngine(p.name):own&&p.name==='YOU'?'':p.name);name.classList.toggle('name-active',state.turn===l&&!state.final);const rv=tableReviewData?.players[l],d=declarationFor(l,rv);if(d&&!own)name.classList.add("draw-status-name");if(rv&&(rv.win||own||revealCpu||d?.declared)){const status=rv.win?rv.win+'和了':rv.actualTenpai===null?'':rv.actualTenpai?(rv.declared?'聴牌（公開）':'聴牌（伏せ）'):'ノーテン';if(status)name.append(el('span','review-status',status));}if(d&&(!rv||(!own&&!revealCpu&&!d.declared)))name.append(el('span','review-status',d.declared?'聴牌（公開）':'ノーテン宣言'));if(name.textContent)root.append(name);head.classList.toggle('active-score',state.turn===l&&!state.final);if(p.riichi){const stick=el('span','score-riichi','');stick.setAttribute('aria-label','リーチ');stick.title='リーチ';head.append(stick);}$('score-'+target).replaceChildren(head);const rack=el('div','seat-rack');if(!own){const show=!!(rv?.win||revealCpu&&rv||d?.declared),row=show?(rv?revealedCpuHand(rv):publicDeclaredHand(d)):liveCpuHand(p,l);if(rv?.win||d)fallenRow(row,show);rack.append(row);}const r=el('div','river');for(const t of p.river){const v=tableReviewData&&showDiscardKind?riverTile(t):tile(t);appendRiverTile(r,v);}root.append(r);const ms=el('div','melds');appendMelds(ms,rv&&(rv.win||own||revealCpu)?rv.melds:p.melds);if(ownHand)rack.append(ownHand);rack.append(ms);root.append(rack);}
function discardKind(p){return p.includes('_')?'ツモ切り':'手出し';}
function riverTile(p){const t=tile(p),kind=discardKind(p);t.classList.toggle('tsumogiri',kind==='ツモ切り');t.title=p.slice(0,2)+'／'+kind+(p.includes('*')?'／リーチ宣言':'')+(/[+=-]$/.test(p)?'／鳴かれた牌':'');t.setAttribute('aria-label',t.title);return t;}
function roundIsOver(){return !!state&&(!!state.final||['hule','pingju'].includes(state.phase));}
// Access the authoritative game model only after adjudication. No CPU inputs,
// state signatures, or paipu data are changed. Ron is represented by the
// scoring hand from the recorded win (the model's hand lacks the claimed tile).
function roundReview(){
 if(!roundIsOver()||!game)return null;
 const g=game.g,m=g.model,events=g._paipu.log.at(-1),results=events.filter(e=>e.hule||e.pingju),M=vendorRequire('@kobalab/majiang-core'),toTiles=localRequire('./freeplay').tiles;
 if(!results.length)return null;
 const draw=results.find(e=>e.pingju)?.pingju;
 return {results,players:m.player_id.map((id,l)=>{
  const w=results.find(e=>e.hule?.l===l)?.hule;
  const h=w?M.Shoupai.fromString(w.shoupai):m.shoupai[l];
  const {concealed,winning}=w?winningHandView(h):{concealed:toTiles(h),winning:null};
  const actualTenpai=draw?.name==='荒牌平局'?M.Util.xiangting(h)===0&&M.Util.tingpai(h).length>0:null;
  return {l,id,name:m.player[id],concealed,melds:[...h._fulou],winning,win:w?(w.baojia==null?'ツモ':'ロン'):null,actualTenpai,declared:actualTenpai===null?null:!!draw.shoupai[l]};
 })};
}
function projectedSettlement(){
 if(!state||state.final||!['hule','pingju'].includes(state.phase)||!game)return null;
 const g=game.g,m=g.model,r=state.result?.hule||state.result?.pingju;
 if(!r||!Array.isArray(r.fenpei))return null;
 const scores=[...m.defen];m.player_id.forEach((id,l)=>scores[id]+=r.fenpei[l]);
 const more=state.phase==='hule'&&g._hule.length>0;
 const kyotaku=state.phase==='hule'?0:m.lizhibang;
 const end=!more&&localRequire('./rules').shouldEnd(game.s,{zhuangfeng:m.zhuangfeng,jushu:m.jushu,defen:scores,qijia:m.qijia,player_id:[...m.player_id]},g._lianzhuang,g._no_game);
 const results=g._paipu.log.at(-1).filter(e=>e.hule||e.pingju);
 const cumulative=[0,0,0,0];for(const e of results)(e.hule||e.pingju).fenpei.forEach((n,l)=>cumulative[l]+=n);
 return {scores,delta:[...r.fenpei],cumulative,kyotaku,more,end,number:results.length,total:results.length+(state.phase==='hule'?g._hule.length:0),honba:m.changbang,awardedKyotaku:state.phase==='hule'?m.lizhibang:0};
}
function settlementScores(){const p=projectedSettlement();return state.players.map(x=>({...x,score:state.final?state.final.scores[x.id]:p?p.scores[x.id]:x.score}));}
function settlementTable(ids,own,delta,scores,cumulative=null){
 const t=el('table','settlement-table'),head=el('tr');for(const v of cumulative?['席','今回','累計','精算後']:['席','今回の授受','精算後'])head.append(el('th','',v));t.append(head);
 const signed=n=>el('td',n>0?'settlement-plus':n<0?'settlement-minus':'',n===0?'0':(n>0?'+':'')+format(n));
 ids.forEach((id,l)=>{const row=el('tr');if(l===own)row.className='settlement-self';row.append(el('td','',winds[l]+(l===own?'自':'')),signed(delta[l]));if(cumulative)row.append(signed(cumulative[l]));row.append(el('td','',format(scores[id])));t.append(row);});return t;
}
// View-only disclosure, reset for a new settlement.
let priorSettlementView=null;
function drawResult(){
 const root=$('result'),previous=root.querySelector('.settlement-history'),same=priorSettlementView?.game===game&&priorSettlementView?.serial===state.serial,wasOpen=!!(same&&previous?.open);root.replaceChildren();priorSettlementView=null;const review=tableReviewData;root.hidden=!review||!!state.final;if(!review||state.final)return;const projected=projectedSettlement();root.append(el('div','rail-kicker','ROUND RESULT / 局結果'));const prior=[];
 for(const [i,e] of review.results.entries()){const r=e.hule||e.pingju,box=el('div','resultbox');
  if(projected?.total>1){const current=i===projected.number-1;box.classList.add(current?'settlement-current':'settlement-prior');box.append(el('p','settlement-status',`${i+1} / ${projected.total} 件目　${current?'今回の和了':'精算済み'}`));}
  if(e.hule){box.append(el('h3','',`${winds[r.l]} ${rmNameFromEngine(state.players[r.l].name)} ${r.baojia==null?'ツモ':'ロン'}　${format(r.defen)}点`),el('p','',`${r.damanguan?'役満 '+r.damanguan:r.fu+'符 '+r.fanshu+'翻'}`));const yaku=el('div','round-yaku');for(const y of r.hupai||[])yaku.append(el('span','',`${y.name} ${typeof y.fanshu==='number'?y.fanshu+'翻':y.fanshu||''}`));box.append(yaku);if(r.fubaopai?.length){const ura=el('div','tiles','裏ドラ表示牌 ');ura.append(...r.fubaopai.map(x=>tile(x)));box.append(ura);}if(r.scoringTile)box.append(el('p','muted','得点計算上の和了牌：'+r.scoringTile));}
  else {box.append(el('h3','',r.name||'流局'));if(r.name==='荒牌平局')box.append(el('p','','聴牌宣言：'+(r.shoupai?.map((h,i)=>h?winds[i]:'').filter(Boolean).join('・')||'なし')),el('p','muted','ノーテン宣言：'+(r.shoupai?.map((h,i)=>!h?winds[i]:'').filter(Boolean).join('・')||'なし')));}
  if(box.classList.contains('settlement-prior'))prior.push(box);else root.append(box);
 }
 if(projected){
  const multi=projected.total>1;
  root.append(el('div','settlement-title',multi?`点数授受　${projected.number} / ${projected.total} 件目`:'点数授受'),settlementTable(state.players.map(p=>p.id),state.seat,projected.delta,projected.scores,multi?projected.cumulative:null));
  if(prior.length){const history=el('details','settlement-history');history.append(el('summary','',`精算済みの和了結果（${prior.length}件）`),...prior);history.open=wasOpen;root.append(history);priorSettlementView={game,serial:state.serial};if(!same)root.closest('.action-scroll').scrollTop=0;}
  if(multi){root.append(el('p','muted','累計は今回までの和了による授受（リーチ宣言時の支出を除く）。精算後は今回までを反映した持ち点です。'));
   root.append(el('p','muted',`今回の加算：本場 ${format(projected.honba*300)}点 ／ 供託 ${format(projected.awardedKyotaku*1000)}点`));}
  if(projected.more)root.append(el('p','muted',`残り ${projected.total-projected.number} 件の和了があります。`));else if(projected.end&&projected.kyotaku)root.append(el('p','muted','残り供託は終局時に精算します。'));
  const c=state.choices.find(x=>x.kind==='continue');if(c){const b=el('button','primary round-next',projected.more?'次の和了結果へ':projected.end?'終局':'次へ');b.id='roundContinue';b.type='button';b.disabled=busy;b.onclick=()=>step(c.index);$('progressDock').append(b);$('progressDock').hidden=false;}
 }

}
function drawFinal(){if(RMUI.active&&state.final){RMUI.renderResult();return;}const root=$('final');root.hidden=!state.final;root.replaceChildren();if(!state.final)return;root.append(el('div','rail-kicker','FINAL RESULT / 最終結果'),el('h2','',game?.s.miracle?(state.final.scores.every((x,i)=>i===game.id||state.final.scores[game.id]>x)?'MIRACLE SUCCESS！':'CHALLENGE FAILED'):'対局終了'));if(game?.s.miracle)root.append(el('p','muted','31,900点差からの単独首位を目指す1局勝負')); const t=el('table','final-table'),head=el('tr');for(const x of ['順位','名前','持ち点','pt'])head.append(el('th','',x));t.append(head);for(const p of [...state.players].sort((a,b)=>state.final.rank[a.id]-state.final.rank[b.id])){const row=el('tr');for(const x of [state.final.rank[p.id]+'位',p.name,format(state.final.scores[p.id]),state.final.point[p.id]])row.append(el('td','',x));t.append(row);}const me=state.players[state.seat];root.append(el('div','final-own-rank',state.final.rank[me.id]+'位'),t);if(game?.thoughtLog)root.append(el('p','muted',`CPU思考ログ：${game.thoughtLog.length}件（左側の記録・開発用から保存）`));const b=el('button','primary','牌譜JSONを保存');b.onclick=async()=>{try{saveJSON(makeShareRecord(game.record(),null,''),'last-two-paipu.json');}catch(e){message(e.message);}};root.append(b);const replay=el('button','primary','REPLAY／牌譜再生');replay.type='button';replay.onclick=()=>{try{if(!busy&&game?.final)openPaipu(game.record(),true);}catch(e){message(e.message);}};$('progressDock').append(replay);appendMatchActions($('progressDock'));$('progressDock').hidden=false;const share=el('details','final-share');share.append(el('summary','','局面コードを共有'));appendScenarioShare(share);root.append(share);}


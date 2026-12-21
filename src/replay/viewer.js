let viewing=null,replayReturn=false,replayTimer=null,replayPlaying=false,replayHuman=-1,replayReveal=true,replayDiscards=true;
// 0.10.6.3: replay-only audio, independent of animation. Never await audio in the scheduler.
let replaySEEpoch=0;
function stopReplaySE(reason){replaySEEpoch++;LTSE.stopAll(reason);}
function emitReplaySE(kind,owner,h,i,token){
 if(!kind||token!==replaySEEpoch||viewing!==owner||document.hidden||$('replayView').hidden||$('optionsDialog').open||+$('replayHand').value!==h||+$('replayIndex').value!==i)return;
 document.dispatchEvent(new CustomEvent('lt:se',{detail:{context:'replay',kind,phase:'request'}}));
 void LTSE.play(kind,{maxAge:350}).then(result=>document.dispatchEvent(new CustomEvent('lt:se',{detail:{context:'replay',kind,phase:'result',...result}}))).catch(()=>{});
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)replaySEEpoch++;});
window.addEventListener('pagehide',()=>{replaySEEpoch++;});
function stopPaipu(keepTail=false){if(!keepTail)stopReplaySE('replay-stop');LTMotion.cancel('replay-stop');clearTimeout(replayTimer);replayTimer=null;replayPlaying=false;$('replayToggle').textContent='▶ 自動再生';$('replayToggle').setAttribute('aria-pressed','false');}
// One cursor for the currently viewed hand. Backward seeks rebuild from qipai.
// The original paipuFrame remains the independent reference and validation path.
let replayCursor=null;
function cursorPaipuFrame(M,p,h,i){
 const log=p.log[h];if(!log||!Number.isInteger(i)||i<0||i>=log.length)throw Error('牌譜位置不正');
 if(!replayCursor||replayCursor.owner!==p||replayCursor.h!==h||i<replayCursor.i){replayCursor={owner:p,h,i:-1,board:new M.Board({title:p.title,player:p.player,qijia:p.qijia})};}
 const cursor=replayCursor,b=cursor.board;
 try{for(let j=cursor.i+1;j<=i;j++){const e=log[j],k=Object.keys(e)[0];if(k==='gangzimo')b.zimo(e[k]);else b[k](e[k]);}cursor.i=i;}catch(e){replayCursor=null;throw e;}
 // Settlement mutates scalar values and scores; never apply it to the raw cursor.
 const display=Object.assign(Object.create(Object.getPrototypeOf(b)),b,{defen:b.defen.slice()});
 const settled=i===log.length-1&&!!display._fenpei;if(settled)display.last();
 return {board:display,event:log[i],settled};
}
let rmReplayDisplayName=null,rmSeries=null;
function releaseReplay(){
 rmReplayDisplayName=null;rmSeries=null;
 $('rmReplaySeries').hidden=true;$('rmSeriesMatch').replaceChildren();$('sharePaipu').textContent='牌譜を保存';
 viewing=null;replayReturn=false;replayHuman=-1;replayCursor=null;replaySettlementView=null;
 for(const id of ['replayHand','replayOutcome','replayFinal','replayEvent','replayPosition'])$(id).replaceChildren();
}
function replayTileName(p){const t=tile(p);return t.textContent;}
// 0.10.5.7: respect the same concealment policy in the event sidebar as on the table.
function visibleReplayEvent(event,own){
 if(replayReveal)return event;
 if(event.qipai)return {qipai:{...event.qipai,shoupai:event.qipai.shoupai.map((hand,l)=>l===own?hand:'')}};
 for(const k of ['zimo','gangzimo'])if(event[k]&&event[k].l!==own){const {p,...rest}=event[k];return {[k]:rest};}
 return event;
}
function replayEventText(e,counts){const k=Object.keys(e)[0],r=e[k],who=Number.isInteger(r.l)?winds[r.l]+'家':'';switch(k){case 'qipai':return '配牌';case 'zimo':case 'gangzimo':return `${who} ${counts[r.l]+1}巡目 ${k==='gangzimo'?'嶺上ツモ':'ツモ'} ${r.p?replayTileName(r.p):'不明'}`;case 'dapai':return `${who} ${counts[r.l]}巡目 打 ${replayTileName(r.p)}（${discardKind(r.p)}${r.p.includes('*')?'・リーチ':''}）`;case 'fulou':{const d=r.m.replace(/[^0-9]/g,'').replace(/0/g,'5');return who+' '+(d.length===4?'大明槓':new Set(d).size===1?'ポン':'チー');}case 'gang':return who+' '+(/[+=-]/.test(r.m)?'加槓':'暗槓');case 'kaigang':return '槓ドラ表示 '+replayTileName(r.baopai);case 'hule':return `${who} ${r.baojia==null?'ツモ':winds[r.baojia]+'家からロン'} ${format(r.defen)}点`;case 'pingju':return r.name||'流局';default:return k;}}
// Replay paints the very same table DOM; authoritative live state is never reassigned.
function paintReplaySeat(M,p,b,l,own,wins,draw,event,settled){
 const target=['self','right','opposite','left'][(l-own+4)%4],root=$(target),isOwn=l===own,id=b.player_id[l];
 const ownHand=isOwn?$('hand'):null;root.replaceChildren();const active=!settled&&!event.hule&&!event.pingju&&b.lunban===l;root.classList.toggle('active',active);
 const w=wins.find(x=>x.l===l),hand=w?M.Shoupai.fromString(w.shoupai):b.shoupai[l],declared=draw?.name==='荒牌平局'?!!draw.shoupai[l]:null,show=!!w||(declared===null?(isOwn||replayReveal):(declared||replayReveal));
 const head=el('div','seathead');head.append(el('span','seatlabel',winds[l]),el('span','score',format(b.defen[id])));head.classList.toggle('active-score',active);
 if(hand.lizhi){const stick=el('span','score-riichi');stick.setAttribute('aria-label','リーチ');stick.title='リーチ';head.append(stick);}$('score-'+target).replaceChildren(head);
 const name=el('div','seat-name',isOwn&&rmReplayDisplayName?LTRotationCommentary.name('YOU',rmReplayDisplayName):isOwn&&p.player[id]==='YOU'?'':p.player[id]);name.classList.toggle('name-active',active);
 if(w)name.append(el('span','review-status',w.baojia==null?'ツモ和了':'ロン和了'));else if(draw?.name==='荒牌平局'){if(!isOwn)name.classList.add('draw-status-name');const unknown=hand._bingpai._||0;const ten=!unknown&&M.Util.xiangting(hand)===0&&M.Util.tingpai(hand).length>0;name.append(el('span','review-status',declared?'聴牌（公開）':!show||unknown?'ノーテン宣言':ten?'聴牌（伏せ）':'ノーテン'));}if(name.textContent)root.append(name);
 const rack=el('div','seat-rack'),row=isOwn?ownHand:el('div','cpu-hand'+(show?' revealed':''));row.replaceChildren();row.classList.remove('fallen-hand','fallen-open','fallen-closed');row.removeAttribute('aria-label');
 const {concealed:T,winning:extra}=winningHandView(hand),unknown=hand._bingpai._||0;
 const back=()=>{const t=el('span','tile back');t.setAttribute('aria-label','伏せ牌');return t;};
 for(let k=0;k<unknown;k++)row.append(back());if(w){appendWinningHand(row,{concealed:T,winning:extra},isOwn);}else{for(const t of T)row.append(show?reviewFace(t):back());if(extra){const t=show?reviewFace(extra):back();t.classList.add(isOwn?'draw':'draw-slot');row.append(t);}}if(w||declared!==null)fallenRow(row,show);rack.append(row);
 const ms=el('div','melds');appendMelds(ms,hand._fulou);rack.append(ms);
 const river=el('div','river');b.he[l]._pai.forEach((t,j)=>{const e=replayDiscards?riverTile(t):tile(t);if(event.dapai?.l===l&&j===b.he[l]._pai.length-1)e.classList.add('last-action');appendRiverTile(river,e);});root.append(river,rack);
}
 let replaySettlementView=null;
 function drawPaipu(autoAdvance=false){LTMotion.cancel('replay-redraw');const M=vendorRequire('@kobalab/majiang-core'),h=+$('replayHand').value,i=+$('replayIndex').value,p=viewing;if(!p)return;const {board:b,event,settled}=cursorPaipuFrame(M,p,h,i),q=p.log[h][0].qipai,events=p.log[h].slice(0,i+1),wins=events.filter(e=>e.hule).map(e=>e.hule),draw=events.find(e=>e.pingju)?.pingju,counts=[0,0,0,0];for(const e of events)if(e.dapai)counts[e.dapai.l]++;
 if(event.hule&&!settled){b.player_id.forEach((id,l)=>b.defen[id]+=event.hule.fenpei[l]);b.lizhibang=0;}
 const own=replayHuman>=0?b.player_id.indexOf(replayHuman):0;for(let l=0;l<4;l++)paintReplaySeat(M,p,b,l,own,wins,draw,event,settled);
 $('activeMode').textContent='REPLAY / 牌譜再生';$('tableRound').textContent=`${winds[q.zhuangfeng]}${q.jushu+1}局`;$('roundInfo').textContent=`${winds[q.zhuangfeng]}${q.jushu+1}局 ${q.changbang}本場`;$('centerInfo').textContent=`残り ${b.shan.paishu}枚`;$('tableSticks').replaceChildren(el('span','',`本場 ${q.changbang}本`),el('span','',`供託 ${format(b.lizhibang*1000)}点`));$('dora').replaceChildren(...b.shan.baopai.map(x=>tile(x)),...Array.from({length:Math.max(0,5-b.shan.baopai.length)},()=>el('span','dora-empty')));
 const known=replayReturn&&game?.s; $('playerAssist').hidden=!known;$('replayRuleNote').hidden=!!known;
 if(known)LTPlayerAssist.render({seat:own,wind:q.zhuangfeng,round:q.jushu+1,honba:q.changbang,kyotaku:b.lizhibang,phase:event.hule?'hule':event.pingju?'pingju':'replay',players:b.player_id.map(id=>({id,score:b.defen[id]}))},game.s);
 for(const [id,value] of [['revealCpuToggle',replayReveal],['discardKindToggle',replayDiscards]]){const btn=$(id);btn.textContent=value?'ON':'OFF';btn.setAttribute('aria-pressed',String(value));}$('reviewRiverLegend').hidden=!replayDiscards;$('tableReview').hidden=false;
 $('liveActionStrip').hidden=true;$('actions').replaceChildren();layoutLiveActions();$('progressDock').hidden=true;$('progressDock').replaceChildren();for(const id of ['result','final'])$(id).hidden=true;
    const outcome=$('replayOutcome'),oldHistory=outcome.querySelector('.settlement-history'),sameHistory=replaySettlementView?.owner===p&&replaySettlementView?.h===h&&replaySettlementView?.i===i,wasOpen=!!(sameHistory&&oldHistory?.open);outcome.replaceChildren();replaySettlementView=null;
  const allWins=event.hule?p.log[h].filter(e=>e.hule).length:0,prior=[];
  for(const [j,r] of [...wins,...(draw?[draw]:[])].entries()){const box=el('div','resultbox'),isPrior=allWins>1&&j<wins.length-1;
   if(allWins>1){box.classList.add(isPrior?'settlement-prior':'settlement-current');box.append(el('p','settlement-status',`${j+1} / ${allWins} 件目　${isPrior?'精算済み':'今回の和了'}`));}
   box.append(el('h3','',r.name||`${winds[r.l]}家 ${r.baojia==null?'ツモ':'ロン'} ${format(r.defen)}点`));if(r.hupai)box.append(el('p','',r.hupai.map(y=>y.name).join('・')));if(r.fanshu!=null)box.append(el('p','muted',`${r.fu??'―'}符 ${r.fanshu}翻`));if(r.fubaopai?.length){const u=el('div','tiles');u.append(el('span','seatlabel','裏ドラ'),...r.fubaopai.map(t=>tile(t)));box.append(u);}box.append(el('p','',r.fenpei.map((n,l)=>`${winds[l]} ${n>=0?'+':''}${format(n)}`).join('　')));if(isPrior)prior.push(box);else outcome.append(box);}
  if(allWins>1){const cumulative=[0,0,0,0];wins.forEach(w=>w.fenpei.forEach((n,l)=>cumulative[l]+=n));outcome.append(el('div','settlement-title',`点数授受　${wins.length} / ${allWins} 件目`),settlementTable(b.player_id,own,event.hule.fenpei,b.defen,cumulative));
   if(prior.length){const history=el('details','settlement-history');history.append(el('summary','',`精算済みの和了結果（${prior.length}件）`),...prior);history.open=wasOpen;outcome.append(history);replaySettlementView={owner:p,h,i};}
   outcome.append(el('p','muted','今回までの精算を反映。累計は和了による授受のみ。'));}
  if(event.hule&&!sameHistory){const scroll=outcome.closest('.action-scroll');if(scroll)scroll.scrollTop=0;}
const visibleEvent=visibleReplayEvent(event,own);$('replayPosition').textContent=`${winds[q.zhuangfeng]}${q.jushu+1}局 ${q.changbang}本場 ／ ${replayEventText(visibleEvent,counts)} ／ ${i+1} / ${p.log[h].length}${settled?'（局精算後）':event.hule?'（今回の和了精算後）':''}`;$('replayEvent').textContent=JSON.stringify(visibleEvent,null,2);const atEnd=h===p.log.length-1&&i===p.log[h].length-1;const final=$('replayFinal');final.replaceChildren();final.hidden=!(atEnd&&p.defen);if(!final.hidden){final.append(el('div','rail-kicker','FINAL RESULT / 最終結果'));const t=el('table','final-table'),head=el('tr');for(const x of ['順位','名前','持ち点','pt'])head.append(el('th','',x));t.append(head);for(const id of [0,1,2,3].sort((a,b)=>p.rank[a]-p.rank[b])){const row=el('tr');for(const x of [p.rank[id]+'位',id===replayHuman&&rmReplayDisplayName?LTRotationCommentary.name('YOU',rmReplayDisplayName):p.player[id],format(p.defen[id]),p.point[id]])row.append(el('td','',String(x)));t.append(row);}final.append(t,el('p','muted','残供託の精算を含む'));}$('replayPrev').disabled=h===0&&i===0;$('replayNext').disabled=atEnd;$('replayFirst').disabled=i===0;$('replayLast').disabled=i===p.log[h].length-1;if(atEnd)stopPaipu(autoAdvance&&replayPlaying);$('replayToggle').disabled=atEnd;}
// 0.10.5.6: autoplay-only, forward adjacent frames. The record is authoritative;
// animations use visible DOM geometry and public actions, not live state or private faces.
function captureReplayMotion(h,i){
 if(h!==+$('replayHand').value||i!==+$('replayIndex').value+1)return null;
 const e=viewing.log[h][i],kind=Object.keys(e)[0],v=e[kind];
 const motionKind={zimo:'draw',gangzimo:'draw',dapai:'discard',fulou:'call',gang:'kan',hule:'win',pingju:'fall'}[kind];
 if(!motionKind||!LTMotion.duration(motionKind,'replay'))return null;
 const M=vendorRequire('@kobalab/majiang-core'),prior=cursorPaipuFrame(M,viewing,h,i-1).board;
 const own=replayHuman>=0?prior.player_id.indexOf(replayHuman):0;
 const result={kind,own,l:v.l};
 if(kind==='dapai'){
  result.code=v.p;const root=$(liveSeatId(v.l,own));const nodes=[...root.querySelectorAll('.seat-rack .cpu-hand > .tile,.seat-rack .hand > .tile')];
  const draw=nodes.find(t=>t.classList.contains('draw')||t.classList.contains('draw-slot'));
  const source=v.p.includes('_')?(draw||nodes.at(-1)):nodes.find(t=>t!==draw&&t.dataset.face===v.p.slice(0,2))||nodes.find(t=>t!==draw&&t.classList.contains('back'));
  if(source){const r=source.getBoundingClientRect();if(r.width&&r.height&&source.offsetWidth&&source.offsetHeight)result.source={x:r.left+r.width/2,y:r.top+r.height/2,w:source.offsetWidth,h:source.offsetHeight};}
 }else if(kind==='fulou'||kind==='gang'){
  let j=i-1;while(j>0&&viewing.log[h][j].kaigang)j--;
  result.call=callVisual(v,{seat:own,phase:viewing.log[h][j].dapai?'dapai':'other',players:prior.he.map(x=>({river:x._pai}))});
 }else if(kind==='hule')result.outcome={kind:'win',seats:[{l:v.l,label:v.baojia==null?'ツモ':'ロン'}]};
 else if(kind==='pingju')result.outcome={kind:'fall',banner:v.name==='荒牌平局'?'流局':v.name||'流局',seats:v.name==='荒牌平局'?v.shoupai.map((x,l)=>({l,label:x?'聴牌':'ノーテン宣言'})):[]};
 return result;
}
function animateReplayMotion(v){
 const {kind,own,l}=v,context='replay';
 if(v.call)return animateLiveCall(v.call,context,own);
 if(v.outcome)return animateLiveOutcome(v.outcome,context,own);
 const root=$(liveSeatId(l,own));
 if(kind==='zimo'||kind==='gangzimo')return LTMotion.run('draw',()=>{
  const row=root.querySelector('.seat-rack .cpu-hand,.seat-rack .hand');
  const target=row?.querySelector('.draw,.draw-slot')||row?.querySelector('.tile.back:last-child');
  if(!target?.offsetWidth||!target.offsetHeight)return null;
  return {element:target,frames:[{opacity:.5,translate:'0 -3px'},{opacity:1,translate:'0 0'}]};
 },context);
 if(kind==='dapai')return LTMotion.run('discard',defer=>{
  const effects=[],reach=v.code.includes('*'),target=[...root.querySelectorAll('.river .tile')].at(-1),source=v.source;
  if(reach){const badge=motionDeclaration(l,'リーチ',defer,own);if(badge)effects.push({element:badge,frames:[{opacity:.4},{opacity:1}]});const stick=$('score-'+liveSeatId(l,own)).querySelector('.score-riichi');if(stick)effects.push({element:stick,frames:[{opacity:.45,scale:'.86'},{opacity:1,scale:'1'}]});}
  if(target&&source&&target.dataset.art===v.code.slice(0,2)){
   const b=target.getBoundingClientRect(),w=target.offsetWidth,h=target.offsetHeight;
   if(b.width&&b.height&&w&&h){
    const angle=[0,-90,180,90][(l-own+4)%4],endAngle=angle+(reach?90:0),ghost=tile(v.code.slice(0,2));ghost.classList.add('discard-flight');ghost.setAttribute('aria-hidden','true');
    const style=getComputedStyle(target);for(const prop of ['borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','borderRadius','boxShadow'])ghost.style[prop]=style[prop];
    Object.assign(ghost.style,{left:(source.x-w/2)+'px',top:(source.y-h/2)+'px',width:w+'px',height:h+'px'});
    document.body.append(ghost);defer(()=>ghost.remove());target.classList.add('discard-flight-source');defer(()=>target.classList.remove('discard-flight-source'));
    effects.push({element:ghost,frames:[{transform:`translate(0px,0px) rotate(${angle}deg) scale(${source.w/w},${source.h/h})`},{transform:`translate(${b.left+b.width/2-source.x}px,${b.top+b.height/2-source.y}px) rotate(${endAngle}deg) scale(1)`}]});
   }
  }
  if(!effects.length&&target)effects.push({element:target,frames:[{opacity:.5},{opacity:1}]});
  return effects.length?{effects}:null;
 },context);
}
function seekPaipu(h,i,automatic=false){
 if(!viewing||!viewing.log[h]||!Number.isInteger(i)||i<0||i>=viewing.log[h].length)throw Error('牌譜位置不正');
 const owner=viewing,prevH=+$('replayHand').value,prevI=+$('replayIndex').value;
 const autoAdvance=automatic&&replayPlaying&&((h===prevH&&i===prevI+1)||(h===prevH+1&&i===0&&prevI===owner.log[prevH].length-1));
 if(!autoAdvance)stopReplaySE('replay-manual');
 const token=replaySEEpoch,kind=autoAdvance?eventSE(owner.log[h][i]):null;
 let visual=null,motion=null;
 if(autoAdvance)try{visual=captureReplayMotion(h,i);}catch(e){console.warn('牌譜演出の準備を省略',e);}
 $('replayHand').value=String(h);$('replayIndex').max=String(owner.log[h].length-1);$('replayIndex').value=String(i);drawPaipu(autoAdvance);
 if(visual)try{motion=animateReplayMotion(visual);}catch(e){console.warn('牌譜演出を省略',e);LTMotion.cancel('replay-error');}
 const fire=()=>emitReplaySE(kind,owner,h,i,token);
 // Discards sound at landing, other events at frame commit. Cancellation/seek must not emit stale audio.
 if(kind==='discard'||kind==='riichi'){
  if(motion)void Promise.resolve(motion).then(r=>{if(['finished','timeout','no-target','disabled','error'].includes(r?.reason))fire();}).catch(()=>{});else fire();
 }else if(kind)fire();
}
function validateReplayFrames(p){
 const M=vendorRequire('@kobalab/majiang-core');for(let h=0;h<p.log.length;h++){if(!p.log[h].at(-1).hule&&!p.log[h].at(-1).pingju)throw Error('完了した局の牌譜のみ再生できます');paipuFrame(M,p,h,p.log[h].length-1);}
}
function openPaipu(data,fromResult=false,displayName=null){
 const series=data?.format===RMPaipu.format?RMPaipu.read(data):null;
 if(series)for(const m of series.matches)validateReplayFrames(m.record);
 else {readPaipu(data);readReview(data);validateReplayFrames(data);}
 LTRotationBGM.stop();stopLiveSE('replay-enter');stopPaipu();releaseReplay();
 rmSeries=series;
 if(series){
  $('rmReplaySeries').hidden=false;
  for(const m of series.matches){
   const o=el('option','',`第${m.matchNo}戦`);
   o.value=String(m.matchNo);$('rmSeriesMatch').append(o);
  }
  $('sharePaipu').textContent=`牌譜を保存（全${series.matches.length}戦）`;
 }
 showPaipu(series?series.matches[series.selectedMatch-1].record:data,fromResult,displayName);
 if(!analyticsExcludedLaunch&&selectedMenu!=='dev')LTAnalytics.replay();
}
$('rmSeriesMatch').onchange=()=>{
 if(!rmSeries||busy)return;
 const n=Number($('rmSeriesMatch').value),old=rmSeries.selectedMatch;
 try{
  stopPaipu();
  rmSeries.matches[old-1].record=currentPaipu();
  const next=rmSeries.matches[n-1];
  if(!next)throw Error('戦番号不正');
  rmSeries.selectedMatch=n;
  showPaipu(next.record,replayReturn,null);
 }catch(e){rmSeries.selectedMatch=old;$('rmSeriesMatch').value=String(old);$('shareSize').textContent=e.message;}
};
function showPaipu(p,fromResult,displayName){
 const review=readReview(p);
 replayCursor=null;replaySettlementView=null;
 if(rmSeries){
  const n=rmSeries.selectedMatch,r=rmSeries.matches[n-1];
  $('rmSeriesMatch').value=String(n);
  $('rmSeriesScore').textContent=`今戦 ${r.matchRanksByPlayer.YOU}位 ／ ${rmPt(r.points10ByPlayer.YOU)}pt ｜ 累積 ${rmPt(r.cumulative10ByPlayer.YOU)}pt`;
 }
 rmReplayDisplayName=displayName===null&&typeof p.ltRMDisplayName!=='string'?null:LTRotationCommentary.cleanName(displayName??p.ltRMDisplayName);viewing=p;replayReturn=fromResult;replayReveal=$('optReplayReveal').checked;replayDiscards=$('optReplayDiscards').checked;replayHuman=p.player.indexOf('YOU');const sel=$('replayHand');sel.replaceChildren();p.log.forEach((h,i)=>{const q=h[0].qipai,o=el('option','',`${i+1}: ${winds[q.zhuangfeng]}${q.jushu+1}局 ${q.changbang}本場`);o.value=String(i);o.title=o.textContent;o.textContent=`${winds[q.zhuangfeng]}${q.jushu+1}局${q.changbang}本`;sel.append(o);});seekPaipu(review?.position?.hand??0,review?.position?.index??0);$('sharePosition').checked=!!review?.position;$('shareComment').value=review?.comment??'';$('reviewSaveOptions').open=!!(review?.position||review?.comment);$('reviewImported').hidden=!review?.comment;$('reviewImported').textContent=review?.comment?'共有コメント：'+review.comment:'';$('shareSize').textContent='REPLAYから読み込み・共有できます。';clearTimeout(timer);$('setup').hidden=true;$('play').classList.add('replay-mode');$('rmLive').hidden=true;$('rmNavWrap').hidden=true;$('rmCommentary').hidden=true;$('play').hidden=false;$('replayView').hidden=false;$('replayView').closest('.action-scroll').scrollTop=0;$('replayExit').textContent=fromResult?'最終結果に戻る':'メニューへ戻る';message('');
 if(rmSeries){
  $('shareSize').textContent=`終了済みの${rmSeries.matches.length}戦をまとめて保存します。`;
  if(fromResult)$('replayExit').textContent=rmSeries.matches.length===4?'ROTATION MATCH最終結果に戻る':`MATCH ${rmSeries.matches.length} 結果に戻る`;
 }
}
$('paipuInput').onchange=async()=>{if(busy)return;busy=true;try{openPaipu(await inputJSON($('paipuInput')));if(selectedMenu!=='dev')LTAnalytics.share('import');$('replayStatus').textContent='';}catch(e){$('replayStatus').textContent=e.message;stopPaipu();releaseReplay();releaseMatch();$('replayView').hidden=true;$('play').classList.remove('replay-mode');$('play').hidden=true;$('setup').hidden=false;}finally{busy=false;$('paipuInput').value='';}};
function safeSeek(h,i,automatic=false){try{seekPaipu(h,i,automatic);message('');return true;}catch(e){stopPaipu();message('牌譜閲覧エラー：'+e.message);return false;}}
function movePaipu(delta,automatic=false){if(!viewing)return false;let h=+$('replayHand').value,i=+$('replayIndex').value;if(delta>0){if(i<viewing.log[h].length-1)return safeSeek(h,i+1,automatic);if(h<viewing.log.length-1)return safeSeek(h+1,0,automatic);}else{if(i>0)return safeSeek(h,i-1);if(h>0)return safeSeek(h-1,viewing.log[h-1].length-1);}return false;}
function schedulePaipu(){clearTimeout(replayTimer);if(!replayPlaying||!viewing||$('replayView').hidden)return;const h=+$('replayHand').value,i=+$('replayIndex').value,last=i===viewing.log[h].length-1;replayTimer=setTimeout(()=>{if(!replayPlaying||!movePaipu(1,true)){stopPaipu();return;}schedulePaipu();},(last?1500:650)/Number($('replaySpeed').value));}
$('replayToggle').onclick=()=>{if(replayPlaying){stopPaipu();return;}if(!viewing||$('replayNext').disabled)return;LTSE.prepare();replayPlaying=true;$('replayToggle').textContent='Ⅱ 一時停止';$('replayToggle').setAttribute('aria-pressed','true');schedulePaipu();};$('replaySpeed').onchange=()=>{stopReplaySE('replay-speed');LTMotion.cancel('replay-speed');if(replayPlaying)schedulePaipu();};
$('replayHand').onchange=()=>{stopPaipu();safeSeek(+$('replayHand').value,0);};$('replayIndex').oninput=()=>{stopPaipu();safeSeek(+$('replayHand').value,+$('replayIndex').value);};
$('replayPrev').onclick=()=>{stopPaipu();movePaipu(-1);};$('replayNext').onclick=()=>{stopPaipu();movePaipu(1);};$('replayFirst').onclick=()=>{stopPaipu();safeSeek(+$('replayHand').value,0);};$('replayLast').onclick=()=>{stopPaipu();const h=+$('replayHand').value;safeSeek(h,viewing.log[h].length-1);};
$('replayExit').onclick=()=>{stopPaipu();const back=replayReturn&&state?.final;releaseReplay();$('replayView').hidden=true;$('play').classList.remove('replay-mode');$('replayRuleNote').hidden=true;$('playerAssist').hidden=false;if(!back)releaseMatch();$('play').hidden=!back;$('setup').hidden=!!back;message('');if(back)render();};


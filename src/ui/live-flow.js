// 0.10.6.2.1: committed event -> SE. No sound from rendering or motion callbacks.
// One request per actual event. Mapping never uses concealed tile values.
let liveSEEpoch=0;
function stopLiveSE(reason){liveSEEpoch++;LTSE.stopAll(reason);}
function eventSE(e){if(e?.hule)return 'win';if(e?.zimo||e?.gangzimo)return 'draw';if(e?.dapai)return e.dapai.p.includes('*')?'riichi':'discard';if(e?.fulou||e?.gang)return 'call';return null;}
function emitLiveSE(events,token){
 if(token!==liveSEEpoch||document.hidden||viewing||$('play').hidden||$('optionsDialog').open)return;
 let winPlayed=false;for(const e of events){const kind=eventSE(e);if(!kind||(kind==='win'&&winPlayed))continue;if(kind==='win')winPlayed=true;
  // Diagnostic signal contains no tile faces. Audio completion never gates a step.
  document.dispatchEvent(new CustomEvent('lt:se',{detail:{context:'live',kind,phase:'request'}}));
  void LTSE.play(kind,{maxAge:350}).then(result=>document.dispatchEvent(new CustomEvent('lt:se',{detail:{context:'live',kind,phase:'result',...result}}))).catch(()=>{});
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)liveSEEpoch++;});
window.addEventListener('pagehide',()=>{liveSEEpoch++;});
// Retry browser audio unlock on a trusted in-game gesture (not on CPU steps).
for(const type of ['pointerdown','keydown'])document.addEventListener(type,e=>{if(e.isTrusted&&!viewing&&state&&!$('play').hidden&&!$('optionsDialog').open)LTSE.prepare();},{capture:true});
let liveMotionCredit=0,livePostMotionBudget=0,afterMotionStep=null;
function deferMotionAction(action){if(!busy||!LTMotion.active)return false;afterMotionStep=action;LTMotion.cancel('navigation');return true;}
// 0.10.5.2: animate the already-public draw slot, without blocking a decision.
function animateLiveDraw(event){
 if(!state||viewing||state.final||state.turn!==event.l||!['zimo','gangzimo'].includes(state.phase))return;
 const own=event.l===state.seat,root=$(liveSeatId(event.l,state.seat));
 return LTMotion.run('draw',()=>{
  const target=root.querySelector(own?'#hand > .tile.draw':'.cpu-hand > .tile.back.draw-slot');
  if(!target||!target.offsetWidth||!target.offsetHeight)return null;
  // The CPU target is an existing back, never a new face or concealed tile lookup.
  return {element:target,frames:[{opacity:.5,translate:'0 -3px'},{opacity:1,translate:'0 0'}],easing:'ease-out'};
 });
}
async function animateLiveDiscard(event,clicked){
 return LTMotion.run('discard',defer=>{
  const source=liveDiscardSource(event,clicked);if(!source)return null;
  if(event.p.includes('*'))motionDeclaration(event.l,'リーチ',defer);
  const river=$(liveSeatId(event.l,state.seat)).querySelector('.river');if(!river)return null;
  const a=source.getBoundingClientRect(),sw=source.offsetWidth,sh=source.offsetHeight;
  const placeholder=tile(event.p);placeholder.style.visibility='hidden';defer(appendRiverTile(river,placeholder));
  const b=placeholder.getBoundingClientRect(),w=placeholder.offsetWidth,h=placeholder.offsetHeight;
  if(!a.width||!a.height||!b.width||!b.height||!sw||!sh||!w||!h)return null;
  const angle=[0,-90,180,90][(event.l-state.seat+4)%4];
  const endAngle=angle+(event.p.includes('*')?90:0);
  const ax=a.left+a.width/2,ay=a.top+a.height/2,bx=b.left+b.width/2,by=b.top+b.height/2;
  const ghost=tile(event.p.slice(0,2));ghost.classList.add('discard-flight');ghost.setAttribute('aria-hidden','true');
  const style=getComputedStyle(placeholder);
  for(const prop of ['borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','borderRadius','boxShadow'])ghost.style[prop]=style[prop];
  Object.assign(ghost.style,{left:(ax-w/2)+'px',top:(ay-h/2)+'px',width:w+'px',height:h+'px'});
  document.body.append(ghost);defer(()=>ghost.remove());source.classList.add('discard-flight-source');defer(()=>source.classList.remove('discard-flight-source'));
  // Use the unrotated destination box and the exact centers, not rotated AABB sizes.
  return {element:ghost,frames:[{transform:`translate(0px,0px) rotate(${angle}deg) scale(${sw/w},${sh/h})`},{transform:`translate(${bx-ax}px,${by-ay}px) rotate(${endAngle}deg) scale(1)`}],easing:'ease-out'};
 });
}
// 0.10.5.3: all inputs to the visual layer are public events or visible DOM geometry.
function motionDeclaration(l,label,defer,own=state.seat){
 const name=$(liveSeatId(l,own)).querySelector('.seat-name');if(!name)return;
 const badge=el('span','lt-motion-declaration',label);badge.setAttribute('aria-hidden','true');name.append(badge);defer(()=>badge.remove());return badge;
}
function callVisual(event,prior){
 const m=event.m,tokens=m.slice(1).match(/\d[+=-]?/g)||[],called=tokens.find(t=>/[+=-]/.test(t));
 const kind=!called?'ankan':/\d{3}[+=-]\d$/.test(m)?'kakan':tokens.length===4?'daiminkan':new Set(tokens.map(t=>+t[0]||5)).size===1?'pon':'chi';
 const label={chi:'チー',pon:'ポン',daiminkan:'カン',ankan:'カン',kakan:'カン'}[kind];
 let source=null;
 if(['chi','pon','daiminkan'].includes(kind)&&prior.phase==='dapai'){
  const from=(event.l+({'-':3,'=':2,'+':1}[called[1]]) )%4;
  const tileCode=m[0]+called[0];const river=prior.players[from]?.river;
  const last=river?.at(-1);const node=[...$(liveSeatId(from,prior.seat)).querySelectorAll('.river .tile')].at(-1);
  if(last?.slice(0,2)===tileCode&&node?.dataset.art===tileCode){const r=node.getBoundingClientRect();if(r.width&&r.height)source={from,code:tileCode,x:r.left+r.width/2,y:r.top+r.height/2,w:node.offsetWidth,h:node.offsetHeight,angle:[0,-90,180,90][(from-prior.seat+4)%4]+(last.includes('*')?90:0)};}
 }
 return {event,kind,label,source};
}
function animateLiveCall(v,context='live',own=state.seat){
 const {event,kind,label,source}=v;
 return LTMotion.run(['chi','pon'].includes(kind)?'call':'kan',defer=>{
  const root=$(liveSeatId(event.l,own));const meldNode=[...root.querySelectorAll('.melds .meld')].find(x=>x.dataset.meld===event.m);if(!meldNode)return null;
  motionDeclaration(event.l,label,defer,own);
  const target=meldNode.querySelector('.called-slot .tile.called:not(.added-tile)');
  if(source&&target){
   const b=target.getBoundingClientRect(),w=target.offsetWidth,h=target.offsetHeight;
   if(b.width&&b.height&&w&&h){
    const bx=b.left+b.width/2,by=b.top+b.height/2,angle=[0,-90,180,90][(event.l-own+4)%4]-90;
    const ghost=tile(source.code);ghost.classList.add('discard-flight','lt-call-flight');ghost.setAttribute('aria-hidden','true');const css=getComputedStyle(target);
    for(const prop of ['borderTopWidth','borderRightWidth','borderBottomWidth','borderLeftWidth','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','borderRadius','boxShadow'])ghost.style[prop]=css[prop];
    Object.assign(ghost.style,{left:(source.x-w/2)+'px',top:(source.y-h/2)+'px',width:w+'px',height:h+'px'});
    document.body.append(ghost);defer(()=>ghost.remove());target.classList.add('discard-flight-source');defer(()=>target.classList.remove('discard-flight-source'));
    return {element:ghost,frames:[{transform:`translate(0px,0px) rotate(${source.angle}deg) scale(${source.w/w},${source.h/h})`},{transform:`translate(${bx-source.x}px,${by-source.y}px) rotate(${angle}deg) scale(1)`}],easing:'ease-out'};
   }
  }
  // Ankan exposes only the already-rendered public two faces; kakan emphasizes the added tile.
  const focus=kind==='kakan'?meldNode.querySelector('.added-tile')||meldNode:meldNode;
  return {element:focus,frames:[{opacity:.65,filter:'brightness(1.35)'},{opacity:1,filter:'none'}]};
 },context);
}
function animateLiveRiichi(event){
 return LTMotion.run('riichi',defer=>{
  motionDeclaration(event.l,'リーチ',defer);
  const target=$('score-'+liveSeatId(event.l,state.seat)).querySelector('.score-riichi');if(!target)return null;
  return {element:target,frames:[{opacity:.45,scale:'.86'},{opacity:1,scale:'1'}]};
 });
}
// 0.10.5.4: select only newly committed, publicly visible outcomes.
// No scoring hands or concealed tile faces are passed to the motion layer.
function outcomeVisual(prior,next,records){
 const wins=records.filter(e=>e.hule).map(e=>e.hule);
 if(wins.length)return {kind:'win',seats:wins.map(win=>({l:win.l,label:win.baojia==null?'ツモ':'ロン'}))};
 const declared=prior.phase==='tenpai'?(next.tenpaiDeclarations||[]).slice((prior.tenpaiDeclarations||[]).length):[];
 const seats=declared.map(d=>({l:d.seat,label:d.declared?'聴牌':'ノーテン宣言'}));
 const draw=records.find(e=>e.pingju)?.pingju;
 if(draw){
  // M-League uses the actual sequential declarations; other rules expose the result at once.
  if(prior.phase==='tenpai'||seats.length)return {kind:'fall',seats};
  return {kind:'fall',banner:draw.name==='荒牌平局'?'流局':draw.name||'流局',seats:draw.name==='荒牌平局'?(draw.shoupai||[]).map((h,l)=>({l,label:h?'聴牌':'ノーテン宣言'})):[]};
 }
 if(seats.length)return {kind:'fall',seats};
 if(next.phase==='tenpai'&&prior.phase!=='tenpai')return {kind:'fall',banner:'流局',seats:[]};
 return null;
}
function animateLiveOutcome(v,context='live',own=state.seat){
 return LTMotion.run(v.kind,defer=>{
  const effects=[];
  for(const {l,label} of v.seats){
   const badge=motionDeclaration(l,label,defer,own);
   if(badge)effects.push({element:badge,frames:[{opacity:.35},{opacity:1,offset:.25},{opacity:1}]});
   const root=$(liveSeatId(l,own)),row=root.querySelector('.seat-rack .fallen-hand');
   // The final public/hidden DOM is already rendered. Never reveal a concealed face,
   // scale the row, or change the winning tile separation.
   if(row)effects.push({element:row,frames:[{opacity:.48},{opacity:1}],easing:'ease-out'});
  }
  if(v.banner){const center=$('table').querySelector('.center');if(center){const badge=el('div','lt-outcome-banner',v.banner);badge.setAttribute('aria-hidden','true');center.append(badge);defer(()=>badge.remove());effects.push({element:badge,frames:[{opacity:.35},{opacity:1,offset:.25},{opacity:1}]});}}
  return effects.length?{effects}:null;
 },context);
}
async function step(index,clicked){if(busy||viewing||!state||state.final||rmUraActive())return;LTMotion.cancel('next-step');clearTimeout(timer);const gen=generation,owner=game,seToken=liveSEEpoch;busy=true;liveMotionCredit=0;livePostMotionBudget=0;let drawEvent=null,post=null,seEvents=[];try{
 const prior=state,previousLog=game.g._paipu.log.at(-1),previousLength=previousLog?.length||0;
 const next=await api('/api/step',{serial:state.serial,index});const currentLog=game.g._paipu.log.at(-1);
 // A kan-dora record may follow a draw/discard in the same engine step.
 const records=(currentLog||[]).slice(currentLog===previousLog?previousLength:0);
 const events=records.map(e=>localRequire('./freeplay').publicEvent(e)).filter(Boolean);
 const discard=events.find(e=>e.dapai)?.dapai;
 const call=events.find(e=>e.fulou||e.gang);if(call){try{post={kind:'call',value:callVisual(call.fulou||call.gang,prior)};}catch(e){console.warn('副露演出を省略',e);}}
 if(discard){try{const result=await animateLiveDiscard(discard,clicked);liveMotionCredit=result.elapsed;}catch(e){console.warn('打牌演出を省略',e);}if(discard.p.includes('*'))post={kind:'riichi',value:discard};}
 drawEvent=events.find(e=>e.zimo||e.gangzimo);drawEvent=drawEvent?.zimo||drawEvent?.gangzimo||null;
 if(gen!==generation||owner!==game)return;
 const outcome=outcomeVisual(prior,next,records);if(outcome)post={kind:'outcome',value:outcome};
 state=next;if(next.final){LTAnalytics.complete(game,next);if(RMUI.active)LTAnalytics.rotationComplete(RMUI.session);}seEvents=records.map(e=>e.hule?{hule:true}:localRequire('./freeplay').publicEvent(e)).filter(Boolean);riichiMode=false;selectedDiscard=null;message('');
 // No additional wait for human choices, and no full wait added after a riichi discard.
 if(post?.kind==='call'&&!paused&&!afterMotionStep)livePostMotionBudget=LTMotion.duration(['chi','pon'].includes(post.value.kind)?'call':'kan');
 if(post?.kind==='outcome'&&next.phase==='tenpai'&&!paused&&!afterMotionStep)livePostMotionBudget=LTMotion.duration(post.value.kind);
 }catch(e){paused=true;post=null;drawEvent=null;seEvents=[];stopLiveSE('step-error');message(e.message+(e.invalid?'（無効試合・診断ログを保存できます）':''));}finally{busy=false;const action=afterMotionStep;afterMotionStep=null;if(gen===generation){const drama=!action&&owner===game&&seEvents.some(e=>e.hule)&&rmTryUraDrama();if(!drama)render();if(action)action();else if(!drama&&owner===game&&!$('play').hidden&&!$('optionsDialog').open){emitLiveSE(seEvents,seToken);if(post?.kind==='outcome')animateLiveOutcome(post.value);else if(post?.kind==='call')animateLiveCall(post.value);else if(post?.kind==='riichi')animateLiveRiichi(post.value);else if(drawEvent)animateLiveDraw(drawEvent);}}livePostMotionBudget=0;}}

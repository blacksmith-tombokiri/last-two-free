// UI-only controls. All moves use the engine's existing serial and legal option index.
let discardMode='one',autoDiscard=false,selectedDiscard=null,controlGame=null,controlHand=-1,controlSerial=-1;
const optionKeys={discard:'LAST-TWO.discard-mode',speed:'LAST-TWO.cpu-speed',standings:'last-two.player-assist.show-standings',conditions:'last-two.player-assist.show-conditions',reveal:'LAST-TWO.replay-reveal',discards:'LAST-TWO.replay-discards',motion:'LAST-TWO.motion',se:'LAST-TWO.se-enabled',seVolume:'LAST-TWO.se-volume'};
// Keep legacy keys for settings migrated from older builds. Nine UI settings are stored.
const optionStorageFailures=new Set();
const optionValues=new Map();
let optionStorageOK=false,applyingStoredBackup=false;
function probeOptionStorage(){
 try{const key='LAST-TWO.storage-probe',v=String(Date.now());localStorage.setItem(key,v);if(localStorage.getItem(key)!==v)throw Error('storage readback');localStorage.removeItem(key);return true;}catch(_){return false;}
}
function optionStorageStatus(){
 const e=$('optionsSaveStatus');
 const ok=optionStorageOK&&optionStorageFailures.size===0;
 e.textContent=ok?'自動保存：有効（このブラウザ・保存先で読み書き確認済み）。':'自動保存：利用不可または未保存の設定があります。変更は現在のプレイに反映されます。バックアップを作成してください。';
 e.dataset.storage=ok?'ok':'unavailable';
 $('retryOptionsSave').hidden=ok;
}
function readOption(key,valid,fallback){let value=fallback;try{const v=localStorage.getItem(key);if(valid.includes(v))value=v;}catch(_){optionStorageFailures.add(key);}optionValues.set(key,value);return value;}
function writeOption(key,value){optionValues.set(key,value);if(applyingStoredBackup)return;try{localStorage.setItem(key,value);if(localStorage.getItem(key)!==value)throw Error('storage readback');optionStorageFailures.delete(key);}catch(_){optionStorageFailures.add(key);}optionStorageStatus();}
function retryOptionStorage(){optionStorageOK=probeOptionStorage();for(const [key,value] of optionValues)writeOption(key,value);optionStorageStatus();}
optionStorageOK=probeOptionStorage();
const discardModeKey=optionKeys.discard;
discardMode=readOption(discardModeKey,['one','two'],globalThis.matchMedia?.('(pointer:coarse)')?.matches?'two':'one');
function syncDiscardMode(){for(const id of ['discardMode','liveDiscardMode'])$(id).value=discardMode;}
function setDiscardMode(v,redraw=true){discardMode=v==='two'?'two':'one';selectedDiscard=null;syncDiscardMode();writeOption(discardModeKey,discardMode);if(redraw&&state&&!busy&&!viewing&&!$('play').hidden)render();}
syncDiscardMode();for(const id of ['discardMode','liveDiscardMode'])$(id).onchange=()=>setDiscardMode($(id).value);
// Only presentation changes: the original choice buttons, handlers and order are retained.
function layoutLiveActions(){if(window.LT82?.active){window.LT82.paint();return}
 const strip=$('liveActionStrip'),a=$('actions'),hint=$('actionLocationHint');
 const focused=a.contains(document.activeElement)?document.activeElement:null;
 // Measure in the original strip using its original typography, even after resizing.
 hint.hidden=true;
 if(a.parentElement!==strip)strip.insertBefore(a,hint);
 if(strip.hidden||$('play').hidden||viewing||!a.children.length)return;
 const box=a.getBoundingClientRect(),buttons=[...a.querySelectorAll('button')];
 const tiles=[...document.querySelectorAll('#self .seat-rack .tile,#table .river .tile')].map(e=>e.getBoundingClientRect());
 const crosses=(b,t)=>b.left<t.right-.5&&b.right>t.left+.5&&b.top<t.bottom-.5&&b.bottom>t.top+.5;
 const overflow=a.scrollWidth>a.clientWidth+1||buttons.some(e=>{const b=e.getBoundingClientRect();return b.left<box.left-.5||b.right>box.right+.5||tiles.some(t=>crosses(b,t));});
 if(overflow){$('status').closest('.action-card').append(a);hint.hidden=false;}
 if(focused?.isConnected&&!focused.disabled&&document.activeElement!==focused)focused.focus({preventScroll:true});
}
const liveActionResize=new ResizeObserver(()=>layoutLiveActions());
liveActionResize.observe($('table'));
// Embedded font loading can also change the measured button widths.
document.fonts.ready.then(()=>layoutLiveActions());
function syncLiveControls(){
 const hand=game?.g?._paipu?.log?.length??-1;
 if(game!==controlGame||hand!==controlHand||roundIsOver()){autoDiscard=false;selectedDiscard=null;}
 if(state.serial!==controlSerial)selectedDiscard=null;
 controlGame=game;controlHand=hand;controlSerial=state.serial;
 $('liveActionStrip').hidden=roundIsOver();const b=$('autoDiscardToggle');b.textContent='自動ツモ切り '+(autoDiscard?'ON':'OFF');b.setAttribute('aria-pressed',String(autoDiscard));b.disabled=busy||roundIsOver();
}
// Auto discard is a UI convenience, never a reply to a decision prompt.
function autoDiscardChoice(s){
 if(!s||s.final||!['zimo','gangzimo'].includes(s.phase)||s.turn!==s.seat||!s.draw||!s.choices.length)return null;
 // `win` covers tsumo, ron and chankan in the engine adapter. Unknown choices fail closed.
 if(s.choices.some(c=>!['discard','riichi'].includes(c.kind)))return null;
 const candidates=s.choices.filter(c=>c.kind==='discard'&&c.tile===s.draw+'_');
 return candidates.length===1?candidates[0]:null;
}
let liveScheduleEpoch=0;
function scheduleLiveAdvance(s,automatic){
 const epoch=++liveScheduleEpoch,gen=generation,owner=game,serial=s.serial;
 const index=automatic?.index??null;
 const wait=automatic?Math.max(320,+$('liveSpeed').value):Math.max(0,+$('liveSpeed').value-liveMotionCredit,livePostMotionBudget);
 const awaitCall=livePostMotionBudget>0;
 function advanceWhenReady(){
  if(epoch!==liveScheduleEpoch||generation!==gen||game!==owner||!state||state.serial!==serial||busy||paused||viewing||state.final||$('play').hidden||$('optionsDialog').open)return;
  if(awaitCall&&LTMotion.active){timer=setTimeout(advanceWhenReady,16);return;}
  if(index===null){if(state.choices.length===0)step(null);return;}
  if(!autoDiscard||riichiMode||selectedDiscard!==null)return;
  const legal=autoDiscardChoice(state);
  if(legal&&legal.index===index&&legal.tile===automatic.tile)step(index,$('hand').querySelector('.draw'));
 }
 timer=setTimeout(advanceWhenReady,wait);
}
$('autoDiscardToggle').onclick=()=>{if(busy||viewing||!state||roundIsOver())return;autoDiscard=!autoDiscard;selectedDiscard=null;render();};
function clickDiscard(c,e,slot){if(!c||busy||viewing||roundIsOver())return;
 if(!riichiMode&&autoDiscard)autoDiscard=false;
 if(discardMode==='two'&&selectedDiscard!==slot){selectedDiscard=slot;render();return;}
 selectedDiscard=null;step(c.index,e);
}
function liveSeatId(l,own){return ['self','right','opposite','left'][(l-own+4)%4];}
function liveCpuHand(p,l){
 const row=el('div','cpu-hand');row.setAttribute('aria-label',`伏せた手牌 ${p.count}枚`);
 const draw=state.turn===l&&['zimo','gangzimo'].includes(state.phase)&&p.count>0;
 for(let i=0;i<p.count;i++){const t=el('span','tile back');t.setAttribute('aria-hidden','true');if(draw&&i===p.count-1)t.classList.add('draw-slot');row.append(t);}return row;
}
// Pick a visual slot independently of game RNG. Never inspect a CPU's concealed faces.
function liveDiscardSource(event,clicked){
 const root=$(liveSeatId(event.l,state.seat));const own=event.l===state.seat;
 const all=[...root.querySelectorAll(own?'#hand > .tile':'.cpu-hand > .tile')];
 const tsumo=event.p.includes('_'),draw=all.find(t=>t.classList.contains(own?'draw':'draw-slot'));
 if(tsumo)return draw||null;
 const eligible=all.filter(t=>t!==draw&&(!own||t.dataset.face===event.p.slice(0,2)));
 if(own&&eligible.includes(clicked))return clicked;
 if(!eligible.length)return null;
 return eligible[own?0:crypto.getRandomValues(new Uint32Array(1))[0]%eligible.length];
}
// 0.10.5.1: visual-only motion controller. No engine inputs or concealed data in event hooks.

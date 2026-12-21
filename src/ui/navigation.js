// 0.09.6: navigation moves existing controls, not match logic.
const menuDefinitions={rotation:['ROTATION MATCH','4戦総合競技','menuRotation'],free:['FREE PLAY','自由対局','menuGame'],random:['RANDOM MATCH','ランダム対局','menuGame'],training:['STRATEGY TRAINING','戦略トレーニング','menuGame'],share:['SCENARIO SHARE','局面コード','menuShare'],replay:['REPLAY','牌譜再生','menuReplay'],options:['OPTIONS','各種設定','menuOptions'],help:['HOW TO PLAY','遊び方','menuHelp'],dev:['DEVELOPER TOOLS','開発用ツール','menuDeveloper']};
// Public shell keeps DOM references for the shared engine but disables developer input.
if(!$('menuDev')){
 delete menuDefinitions.dev;
 for(const control of $('menuDeveloper').querySelectorAll('input,button,select,textarea')){
  control.disabled=true;
  if(control.type==='checkbox')control.checked=false;
 }
}
let selectedMenu='free';
function selectMenu(key){if(busy||!menuDefinitions[key])return;if(key!=='options')stopSEPreview('menu');const [title,sub,pane]=menuDefinitions[key];selectedMenu=key;for(const n of document.querySelectorAll('#setup [data-menu]'))n.setAttribute('aria-pressed',String(n.dataset.menu===key));for(const p of document.querySelectorAll('#setup .menu-pane'))p.hidden=p.id!==pane;$('menuTitle').textContent=title;$('menuSubtitle').textContent=sub;$('replayStatus').hidden=key!=='replay'&&key!=='dev';if(['free','random','training'].includes(key)&&$('playMode').value!==key){$('playMode').value=key;$('playMode').dispatchEvent(new Event('change'));}message('');if(key==='rotation')rmRefreshPersistence();if(key!=='rotation'&&$('rmPersistence')){$('rmPersistence').replaceChildren();rmStore.expected=undefined;}}
for(const b of document.querySelectorAll('#setup [data-menu]'))b.onclick=e=>{if(busy)return;selectMenu(b.dataset.menu);if(e.isTrusted&&selectedMenu===b.dataset.menu)LTAnalytics.menu(selectedMenu);};
function syncLegacyCpu(){for(const o of $('cpuPolicy').querySelectorAll('[data-legacy]'))o.hidden=!$('legacyCpu').checked&&o.value!==$('cpuPolicy').value;}
$('useDebugMatch').onchange=()=>syncMode();$('legacyCpu').onchange=()=>{if(!$('legacyCpu').checked&&$('cpuPolicy').selectedOptions[0]?.hasAttribute('data-legacy'))$('cpuPolicy').value='condition-v16';syncLegacyCpu();};$('cpuPolicy').addEventListener('change',syncLegacyCpu);
// Keep menu selection consistent when a restored/shared match sets its mode programmatically.
const menuObserver=new MutationObserver(()=>{if(!$('setup').hidden&&['free','random','training'].includes(selectedMenu)&&selectedMenu!==$('playMode').value)selectMenu($('playMode').value);if(!$('setup').hidden)syncLegacyCpu();});menuObserver.observe($('setup'),{attributes:true,attributeFilter:['hidden']});
// Existing speed controls remain synchronized across menu and match.
function refreshOptionsView(){if(viewing)drawPaipu();else if(state&&!busy&&!$('play').hidden)render();}
function setCpuSpeed(v,redraw=true){LTMotion.cancel('speed');const speed=['40','180','450'].includes(v)?v:'180';$('speed').value=speed;$('liveSpeed').value=speed;writeOption(optionKeys.speed,speed);if(redraw)refreshOptionsView();}
const savedSpeed=readOption(optionKeys.speed,['40','180','450'],'180');$('speed').value=savedSpeed;$('liveSpeed').value=savedSpeed;
$('speed').onchange=()=>setCpuSpeed($('speed').value);$('liveSpeed').onchange=()=>setCpuSpeed($('liveSpeed').value);
for(const [id,key] of [['optReplayReveal',optionKeys.reveal],['optReplayDiscards',optionKeys.discards]]){const e=$(id);e.checked=readOption(key,['0','1'],'1')==='1';e.onchange=()=>writeOption(key,e.checked?'1':'0');}
$('optConditions').onchange=()=>LTPlayerAssist.setOptions({conditions:$('optConditions').checked});$('optStandings').onchange=()=>LTPlayerAssist.setOptions({standings:$('optStandings').checked});
function setMotion(v){$('optMotion').checked=v==='1';writeOption(optionKeys.motion,v==='1'?'1':'0');if(v!=='1')LTMotion.cancel('disabled');}
$('optMotion').checked=readOption(optionKeys.motion,['0','1'],'1')==='1';$('optMotion').onchange=()=>setMotion($('optMotion').checked?'1':'0');
const seLevels=Array.from({length:101},(_,i)=>String(i));
let sePreviewEpoch=0;
function stopSEPreview(reason='stop'){const wasPlaying=LTSE.status.active>0||$('seStatus').textContent==='試聴を準備中…';sePreviewEpoch++;LTSE.stopAll(reason);if(wasPlaying||reason==='stop')$('seStatus').textContent='試聴を停止しました。';else $('seStatus').textContent='試聴ボタンで音を確認できます。対局中のツモ・打牌・副露・和了に連動します。牌譜の自動再生でも鳴ります（手動操作は無音）。';}
function setSE(on,level){const v=seLevels.includes(String(level))?String(level):'60';$('optSE').checked=on==='1';$('seVolume').value=v;$('seVolumeValue').value=v+'%';LTSE.configure(on==='1',+v);writeOption(optionKeys.se,on==='1'?'1':'0');writeOption(optionKeys.seVolume,v);if(on!=='1'||v==='0'){sePreviewEpoch++;$('seStatus').textContent='SEは消音中です。';}}
setSE(readOption(optionKeys.se,['0','1'],'1'),readOption(optionKeys.seVolume,seLevels,'60'));
$('optSE').onchange=()=>{setSE($('optSE').checked?'1':'0',$('seVolume').value);if($('optSE').checked)LTSE.prepare();};
$('seVolume').oninput=()=>{setSE($('optSE').checked?'1':'0',$('seVolume').value);if($('optSE').checked&&+$('seVolume').value)LTSE.prepare();};
for(const b of document.querySelectorAll('#seOptions [data-se]'))b.onclick=async()=>{const token=++sePreviewEpoch;$('seStatus').textContent='試聴を準備中…';const r=await LTSE.play(b.dataset.se,{gesture:true,exclusive:true});if(token!==sePreviewEpoch)return;$('seStatus').textContent=r.ok?b.textContent+'：再生しました。':r.reason==='muted'?'SEをONにし、音量を上げてください。':r.reason==='locked'?'音声を開始できませんでした。再度試聴を押してください。':r.reason==='cancelled'?'試聴を停止しました。':'このブラウザでは音源を再生できません。';};
$('seStop').onclick=()=>stopSEPreview();
const optionDefaults=Object.freeze({discard:'one',speed:'180',standings:'1',conditions:'1',reveal:'1',discards:'1',motion:'1',se:'1',seVolume:'60'});
const optionAllowed=Object.freeze({discard:['one','two'],speed:['40','180','450'],standings:['0','1'],conditions:['0','1'],reveal:['0','1'],discards:['0','1'],motion:['0','1'],se:['0','1'],seVolume:seLevels});
function optionSnapshot(){return Object.fromEntries(Object.entries(optionKeys).map(([name,key])=>[name,optionValues.get(key)??optionDefaults[name]]));}
function parseOptionsBackup(raw){
 const d=JSON.parse(raw);if(!d||d.format!=='LAST-TWO-options'||![1,2,3].includes(d.version)||!d.options||typeof d.options!=='object'||Array.isArray(d.options))throw Error('対応する設定ファイルを選択してください。');
 const keys=Object.keys(optionDefaults).filter(k=>d.version===3||(!['se','seVolume'].includes(k)&&(d.version===2||k!=='motion')));if(Object.keys(d.options).length!==keys.length||keys.some(k=>!Object.hasOwn(d.options,k)||!optionAllowed[k].includes(d.options[k])))throw Error('設定項目が不足しているか、設定値が不正です。');
 return {...optionDefaults,...Object.fromEntries(keys.map(k=>[k,d.options[k]]))};
}
function applyOptionsBackup(v){
 setCpuSpeed(v.speed,false);LTPlayerAssist.setOptions({conditions:v.conditions==='1',standings:v.standings==='1'},false);
 for(const [id,name] of [['optReplayReveal','reveal'],['optReplayDiscards','discards']]){$(id).checked=v[name]==='1';writeOption(optionKeys[name],v[name]);}
 stopSEPreview('settings');setSE(v.se,v.seVolume);setMotion(v.motion);setDiscardMode(v.discard,false);refreshOptionsView();
}
function backupStatus(text){$('optionsBackupStatus').textContent=text;}
$('retryOptionsSave').onclick=()=>{retryOptionStorage();backupStatus(optionStorageOK&&!optionStorageFailures.size?'現在の設定を自動保存しました。':'自動保存できません。バックアップを作成してください。');};
const backupLimit=3*1024*1024;
function backupSettings(){
 const {enabled,volume}=rmBgmPrefs,{live,analysis,frequency}=rmCommentaryPrefs;
 return {options:optionSnapshot(),bgm:{enabled,volume},rotation:{nav:rmNavEnabled,live,analysis,frequency}};
}
function exportBackup(status){
 try{
  let career;
  try{career=rmCareerStore.read().data;}
  catch(e){
   if(!confirm('戦績を読み取れません。戦績を含めず設定だけを退避しますか？')){
    status('作成を中止しました。'+e.message);return;
   }
  }
  const data={format:'LAST-TWO-backup',version:1,...backupSettings(),...(career?{career}:{settingsOnly:true})};
  saveJSON(data,career?'LAST-TWO-backup.json':'LAST-TWO-settings-only.json',0);
  status((career?`戦績${career.entries.length}件と設定のバックアップを開始しました。`:'設定だけを退避しました。戦績は含まれません。')+'ダウンロード先を確認してください。');
 }catch(e){status('バックアップを作成できません：'+e.message);}
}
function parseBackup(raw){
 if(new TextEncoder().encode(raw).length>backupLimit)throw Error('容量上限3MiB');
 const d=JSON.parse(raw);
 if(d?.format==='LAST-TWO-options'){
  if(new TextEncoder().encode(raw).length>16384)throw Error('設定ファイルが大きすぎます。');
  return {options:parseOptionsBackup(raw)};
 }
 if(d?.format==='LAST-TWO-RM-career')return {career:LTRotationCareerStore.parse(raw)};
 if(d?.format!=='LAST-TWO-backup'||d.version!==1)throw Error('未対応のバックアップ形式です。');
 const {bgm,rotation:r}=d;
 if(typeof bgm?.enabled!=='boolean'||!Number.isInteger(bgm.volume)||bgm.volume<0||bgm.volume>100||
    !['nav','live','analysis'].every(k=>typeof r?.[k]==='boolean')||!['FULL','STANDARD','SIMPLE'].includes(r.frequency))throw Error('BGM・ROTATION MATCH設定が不正です。');
 const options=parseOptionsBackup(JSON.stringify({format:'LAST-TWO-options',version:3,options:d.options}));
 return {options,bgm:{enabled:bgm.enabled,volume:bgm.volume},rotation:{nav:r.nav,live:r.live,analysis:r.analysis,frequency:r.frequency},
  career:d.settingsOnly===true&&!Object.hasOwn(d,'career')?null:LTRotationCareerStore.parse(JSON.stringify(d.career))};
}
// Prepare the complete merge before confirmation. Only these keys may be restored.
function prepareBackup(d){
 const writes=new Map(),notes=[];
 function stage(key,value,old=localStorage.getItem(key)){writes.set(key,{old,value});}
 let added=0;
 if(d.career){
  const m=rmCareerStore.prepareMerge(d.career);
  added=m.added;stage(LTRotationCareerStore.key,m.text,m.raw);
  notes.push(`累積戦績：新規${added}件を追加（重複は除外、既存の戦績は保持）`);
 }
 if(d.options){
  for(const [name,key] of Object.entries(optionKeys))stage(key,d.options[name]);
  notes.push(d.rotation?'設定：共通9項目・BGM・ROTATION MATCHの表示と実況を上書き':'設定：共通9項目を上書き');
 }
 if(d.rotation){
  const {nav,live,analysis,frequency}=d.rotation;
  stage(rmBgmKey,JSON.stringify(d.bgm));
  stage(RM_NAV_KEY,nav?'1':'0');
  const raw=localStorage.getItem(rmCommentaryKey);
  const name=LTRotationCommentary.cleanName(JSON.parse(raw||'null')?.name??rmCommentaryPrefs.name);
  stage(rmCommentaryKey,JSON.stringify({live,analysis,frequency,name}),raw);
 }
 return {writes,added,prompt:notes.join('\n')+'\nこの内容で復元しますか？'};
}
function syncBackupSettings(d){
 applyingStoredBackup=true;
 try{
  if(d.rotation){
   const {nav,live,analysis,frequency}=d.rotation;
   rmSetBgm(d.bgm.enabled,d.bgm.volume);
   rmSetCommentaryPrefs({live,analysis,frequency});
   rmSetNav(nav);
  }
  applyOptionsBackup(d.options);
 }finally{applyingStoredBackup=false;}
}
function commitBackup(d,writes){
 const previous=d.options?backupSettings():null,changed=[];
 let syncing=false;
 try{
  for(const [key,{old,value}] of writes){
   if(localStorage.getItem(key)!==old)throw Error('別の画面で保存内容が変更されました。再度読み込んでください。');
   if(old===value)continue;
   localStorage.setItem(key,value);changed.push(key);
   if(localStorage.getItem(key)!==value)throw Error('保存結果を確認できません。');
  }
  if(d.options){
   syncing=true;syncBackupSettings(d);
   optionStorageFailures.clear();optionStorageOK=true;optionStorageStatus();
   if(d.rotation){$('rmBgmStatus').textContent='';$('rmCommentaryStatus').textContent='';}
  }
 }catch(e){
  let failed=false;
  for(const key of changed.reverse()){
   const {old,value}=writes.get(key);
   try{
    const current=localStorage.getItem(key);
    if(current===old)continue;
    if(current!==value){failed=true;continue;}
    if(old===null)localStorage.removeItem(key);else localStorage.setItem(key,old);
    if(localStorage.getItem(key)!==old)failed=true;
   }catch(_){failed=true;}
  }
  if(syncing)try{syncBackupSettings(previous);}catch(_){failed=true;}
  if(failed)throw Error('元の状態に戻せない項目があります。戦績と設定を確認してください。');
  throw e;
 }
}
async function importBackup(input,status,refresh){
 const file=input.files?.[0];input.value='';if(!file)return;
 try{
  if(file.size>backupLimit)throw Error('容量上限3MiB');
  const d=parseBackup(await file.text());
  if(!d.career&&!probeOptionStorage()){
   if(!confirm('自動保存できません。今回の起動中だけ設定を適用しますか？')){status('読み込みをキャンセルしました。');return;}
   syncBackupSettings(d);optionStorageOK=false;optionStorageStatus();
   status('今回の起動中だけ設定を読み込みました。');return;
  }
  const plan=prepareBackup(d);
  if(!confirm(plan.prompt)){status('読み込みをキャンセルしました。');return;}
  commitBackup(d,plan.writes);
  status((d.career?`戦績を${plan.added}件追加しました。`:'')+(d.options?'設定を読み込みました。':''));
  if(refresh&&d.career)refresh();
 }catch(e){status('復元できません：'+e.message);}
}
$('exportOptions').onclick=()=>exportBackup(backupStatus);
$('importOptions').onclick=()=>$('optionsFile').click();
$('optionsFile').onchange=()=>importBackup($('optionsFile'),backupStatus);
$('resetOptions').onclick=()=>{if(!confirm('プレイ環境の設定を初期値に戻しますか？'))return;applyOptionsBackup(optionDefaults);backupStatus('9項目を初期設定に戻しました。');};
let optionsWasPaused=false,optionsWasReplayPlaying=false;
$('liveOptions').onclick=()=>{if(busy){deferMotionAction(()=>$('liveOptions').click());return;}if($('play').hidden||$('optionsDialog').open)return;stopLiveSE('options');LTMotion.cancel('options');optionsWasPaused=paused;optionsWasReplayPlaying=replayPlaying;if(viewing)stopPaipu();else{paused=true;clearTimeout(timer);render();}LTPlayerAssist.syncOptions();$('optionsDialogBody').append($('optionsContent'));$('optionsDialog').showModal();};
$('closeOptions').onclick=()=>$('optionsDialog').close();
$('optionsDialog').addEventListener('close',()=>{stopSEPreview('options-close');$('menuOptions').append($('optionsContent'));if(viewing){if(optionsWasReplayPlaying&&!$('replayNext').disabled){replayPlaying=true;$('replayToggle').textContent='Ⅱ 一時停止';$('replayToggle').setAttribute('aria-pressed','true');schedulePaipu();}}else if(state&&!$('play').hidden){paused=optionsWasPaused;render();}});
optionStorageStatus();
selectMenu('free');syncLegacyCpu();


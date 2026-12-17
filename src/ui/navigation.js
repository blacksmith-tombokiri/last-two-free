// 0.09.6: navigation moves existing controls, not match logic.
const menuDefinitions={rotation:['ROTATION MATCH','4戦総合競技','menuRotation'],free:['FREE PLAY','自由対局','menuGame'],random:['RANDOM MATCH','ランダム対局','menuGame'],training:['STRATEGY TRAINING','戦略トレーニング','menuGame'],share:['SCENARIO SHARE','局面コード','menuShare'],replay:['REPLAY','牌譜再生','menuReplay'],options:['OPTIONS','各種設定','menuOptions'],help:['HOW TO PLAY','遊び方','menuHelp'],dev:['DEVELOPER TOOLS','開発用ツール','menuDeveloper']};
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
 const d=JSON.parse(raw);if(!d||d.format!=='LAST-TWO-options'||![1,2,3].includes(d.version)||!d.options||typeof d.options!=='object'||Array.isArray(d.options))throw Error('LAST-TWOの設定JSON（形式1・2・3）を選択してください。');
 const keys=Object.keys(optionDefaults).filter(k=>d.version===3||(!['se','seVolume'].includes(k)&&(d.version===2||k!=='motion')));if(Object.keys(d.options).length!==keys.length||keys.some(k=>!Object.hasOwn(d.options,k)||!optionAllowed[k].includes(d.options[k])))throw Error('設定項目が不足しているか、設定値が不正です。');
 return {...optionDefaults,...Object.fromEntries(keys.map(k=>[k,d.options[k]]))};
}
function applyOptionsBackup(v){
 setCpuSpeed(v.speed,false);LTPlayerAssist.setOptions({conditions:v.conditions==='1',standings:v.standings==='1'},false);
 for(const [id,name] of [['optReplayReveal','reveal'],['optReplayDiscards','discards']]){$(id).checked=v[name]==='1';writeOption(optionKeys[name],v[name]);}
 stopSEPreview('settings');setSE(v.se,v.seVolume);setMotion(v.motion);setDiscardMode(v.discard,false);refreshOptionsView();
}
function backupStatus(text){$('optionsBackupStatus').textContent=text;}
$('retryOptionsSave').onclick=()=>{retryOptionStorage();backupStatus(optionStorageOK&&!optionStorageFailures.size?'現在の設定を自動保存しました。':'自動保存できません。設定JSONを保存してください。');};
$('exportOptions').onclick=()=>{try{saveJSON({format:'LAST-TWO-options',version:3,options:optionSnapshot()},'LAST-TWO-options.json');backupStatus('設定JSONの保存を開始しました。ダウンロード先を確認してください。');}catch(e){backupStatus('保存できません：'+e.message);}};
$('importOptions').onclick=()=>{$('optionsFile').click();};
$('optionsFile').onchange=async()=>{const input=$('optionsFile'),file=input.files?.[0];input.value='';if(!file)return;try{if(file.size>16384)throw Error('設定ファイルが大きすぎます。');const v=parseOptionsBackup(await file.text());if(!confirm('現在の9項目の設定を読み込んだ設定で上書きしますか？')){backupStatus('読み込みをキャンセルしました。');return;}applyOptionsBackup(v);backupStatus('9項目の設定を読み込みました。'+(optionStorageOK&&!optionStorageFailures.size?'自動保存済み。':'この環境では自動保存できません。'));}catch(e){backupStatus('読み込みできません：'+e.message);}};
$('resetOptions').onclick=()=>{if(!confirm('プレイ環境の設定を初期値に戻しますか？'))return;applyOptionsBackup(optionDefaults);backupStatus('9項目を初期設定に戻しました。');};
let optionsWasPaused=false,optionsWasReplayPlaying=false;
$('liveOptions').onclick=()=>{if(busy){deferMotionAction(()=>$('liveOptions').click());return;}if($('play').hidden||$('optionsDialog').open)return;stopLiveSE('options');LTMotion.cancel('options');optionsWasPaused=paused;optionsWasReplayPlaying=replayPlaying;if(viewing)stopPaipu();else{paused=true;clearTimeout(timer);render();}LTPlayerAssist.syncOptions();$('optionsDialogBody').append($('optionsContent'));$('optionsDialog').showModal();};
$('closeOptions').onclick=()=>$('optionsDialog').close();
$('optionsDialog').addEventListener('close',()=>{stopSEPreview('options-close');$('menuOptions').append($('optionsContent'));if(viewing){if(optionsWasReplayPlaying&&!$('replayNext').disabled){replayPlaying=true;$('replayToggle').textContent='Ⅱ 一時停止';$('replayToggle').setAttribute('aria-pressed','true');schedulePaipu();}}else if(state&&!$('play').hidden){paused=optionsWasPaused;render();}});
optionStorageStatus();
selectMenu('free');syncLegacyCpu();


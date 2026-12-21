'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../src',p),'utf8');
const html=read('index.template.html'),rm=read('ui/rotation/persistence.js');
test('development controls opt in, diagnostic download requires an error',()=>{
 const dev=html.slice(html.indexOf('id="menuDeveloper"'),html.indexOf('id="devTools"'));
 for(const id of ['cpuLogEnabled','devExports','rmReplayImport','restoreInput']){
  assert.equal(html.split('id="'+id+'"').length,2);
  assert.doesNotMatch(dev.match(new RegExp('<input[^>]*id="'+id+'"[^>]*>'))[0],/checked/);
 }
 assert.match(html,/id="devRail" hidden/);assert.match(html,/id="saveError" hidden/);
 assert.match(read('core/api.js'),/if\(e.diagnostic\).*saveError.*hidden=false/);
});
test('normal rail hidden until requested, CPU log independent, RM uses results only',()=>{
 const src=read('ui/render.js'),code=src.slice(src.indexOf("$('devRail')"),src.indexOf("$('seedDisplay')"));
 for(const [enabled,log,rmGame,hidden] of [[false,null,false,true],[true,null,false,false],[false,[],false,false],[true,null,true,true]]){
  const nodes={devExports:{checked:enabled},devRail:{},saveCpuLog:{}};
  vm.runInNewContext(code,{$:id=>nodes[id],game:{thoughtLog:log,ltRotation:rmGame}});
  assert.equal(nodes.devRail.hidden,hidden);assert.equal(nodes.saveCpuLog.hidden,!log);
 }
});
test('RM intermediate save and conditional retry, reproduction opt-in exports selected match',()=>{
 const src=rm.slice(rm.indexOf('function rmPersistenceActions'),rm.indexOf('// Setup controls'));
 for(const checked of [false,true])for(const completedCount of [1,2,3,4])for(const rmSaveFailed of [false,true]){
  const buttons=[],saved=[];
  vm.runInNewContext(src+';rmPersistenceActions(root,dock,session)',{root:{append(...items){buttons.push(...items.filter(Boolean))}},rmSaveFailed,dock:{append:(...b)=>buttons.push(...b)},session:{completedCount},rmCodePanel(){},rmSaveStatus:'',el(){},rmButton:(label,click)=>({label,click}),$:id=>id==='devExports'?{checked}:{value:'2'},LTRotationReplay:{exportMatch:(s,n)=>n},saveJSON:n=>saved.push(n)});
  assert.equal(buttons.some(b=>b.label==='セーブデータを保存'),completedCount<4);
  assert.equal(buttons.some(b=>b.label==='自動保存を再試行'),rmSaveFailed);
  const dev=buttons.find(b=>b.label.includes('再現JSON'));assert.equal(!!dev,checked);
  if(dev){dev.click();assert.deepEqual(saved,[2]);}
 }
});
test('RM replay verification reports locally without a share event',async()=>{
 const nodes={rmReplayImport:{files:[{size:2,text:async()=>'{}'}]},rmVerifyStatus:{}};
 const ctx={$:id=>nodes[id],busy:false,LTRotationSave:{max:100},init:async()=>{},LTRotationReplay:{restore:async()=>{throw Error('invalid')}}};
 vm.runInNewContext(rm.split('\n').find(l=>l.startsWith("$('rmReplayImport').onchange")),ctx);
 await nodes.rmReplayImport.onchange();assert.match(nodes.rmVerifyStatus.textContent,/再現拒否/);assert.equal(ctx.busy,false);
});
test('player save labels match HELP and distinguish portable replays from private saves',()=>{
 const help=html.split('id="menuHelp"')[1].split('id="menuDeveloper"')[0];
 for(const label of ['牌譜を保存','セーブデータを保存','バックアップを作成']){
  assert.ok(help.includes('<dt>'+label+'</dt>'));
  assert.ok(html.includes('>'+label+'</button>')||rm.includes("rmButton('"+label+"'"));
 }
 assert.equal(rm.split("rmButton('セーブデータを保存'").length-1,3);
 assert.match(help,/その戦の最初から/);assert.match(help,/共有しない/);
 assert.doesNotMatch(html.split('id="menuDeveloper"')[0],/セーブJSON|設定JSON|牌譜JSON|戦績JSON/);
 assert.doesNotMatch(rm,/セーブJSON|保存済みRM JSON/);
});

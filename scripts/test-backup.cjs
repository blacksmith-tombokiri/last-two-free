'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const careerKey='last-two.rm.career.v1',commentKey='last-two.rm.commentary.v1';
const career=(...entries)=>({format:'LAST-TWO-RM-career',version:1,entries,suppressed:[]});
const entry=id=>({sessionId:id,completedAt:'2026-12-01T00:00:00.000Z',format:'STANDARD',ruleKey:'m-league:25000',source:'new',finalRank:1,total10:100,
 rankAfterEach:[1,1,1,1],total10AfterEach:[25,50,75,100],leaderGapAfterM3_10:0,matches:[1,2,3,4].map(startRank=>({startRank,finishRank:1,point10:25}))});
const settings={discard:'two',speed:'450',standings:'0',conditions:'0',reveal:'0',discards:'0',motion:'0',se:'0',seVolume:'0'};
const backup=()=>({format:'LAST-TWO-backup',version:1,options:settings,bgm:{enabled:false,volume:7},rotation:{nav:false,live:false,analysis:false,frequency:'SIMPLE'},career:career(entry('new'))});
function fixture(){
 const data=new Map([[careerKey,JSON.stringify(career(entry('existing')))],[commentKey,JSON.stringify({name:'端末の名前'})],['analytics','secret'],['rmSave','seed']]);
 const localStorage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};
 const nodes={},$=id=>nodes[id]??={dataset:{},setAttribute(){},addEventListener(){}},saved=[],prompts=[];
 const c=vm.createContext({$,localStorage,TextEncoder,document:{querySelectorAll:()=>[]},confirm:t=>{prompts.push(t);return true},
  saveJSON:(p,name,indent)=>saved.push({p:JSON.parse(JSON.stringify(p)),name,indent}),
  LTSE:{status:{active:0},configure(){},stopAll(){}},LTMotion:{cancel(){}},LTRotationBGM:{configure(){}},
  LTRotationCommentary:{cleanName:x=>x},rmPaintCommentary(){},rmFinalDialog:{open:false},RMUI:{},viewing:null,state:null,busy:false});
 const mode=f=>read('src/modes/rotation/'+f+'.js'),ui=f=>read('src/ui/'+f+'.js');
 const nav=ui('navigation');
 vm.runInContext([mode('constants'),mode('standings'),mode('career'),mode('career-store'),
  ui('live-controls').split('// Only presentation')[0],ui('player-assist'),ui('rotation/career-view').split('\n')[1],
  ui('rotation/bgm').split('const ltNormalTracks')[0],ui('rotation/commentary').split('const rmCommentaryDirector')[0],
  ui('rotation/live').split("$('rmOptNav').checked=rmNavEnabled;$('rmNavToggle').onclick")[0],
  nav.slice(nav.indexOf('function refreshOptionsView'),nav.indexOf("$('resetOptions').onclick"))].join('\n'),c);
 const load=async(obj,size=0)=>{$('optionsFile').files=[{size,text:async()=>JSON.stringify(obj)}];await $('optionsFile').onchange();return $('optionsBackupStatus').textContent};
 return {c,data,localStorage,$,load,saved,prompts,snapshot:()=>JSON.parse(JSON.stringify(c.backupSettings()))};
}
test('original career validation, store and deduplication cases',()=>{
 assert.equal(vm.runInContext('('+read('tests/rotation/career.js')+')()',fixture().c).pass,true);
});
test('restore, merge, export compact backup, exclude identity, consent and active save',async()=>{
 const f=fixture(),d=backup();d.rotation.name='上書き禁止';d.analytics='allow';
 assert.match(await f.load(d),/1件追加/);assert.match(await f.load(d),/0件追加/);
 assert.equal(f.$('speed').value,'450');assert.equal(f.$('rmOptNav').checked,false);assert.equal(f.$('rmBgmVolume').value,'7');
 assert.equal(JSON.parse(f.data.get(commentKey)).name,'端末の名前');assert.equal(f.data.get('analytics'),'secret');assert.equal(f.data.get('rmSave'),'seed');
 f.$('exportOptions').onclick();const out=f.saved[0];assert.equal(out.name,'LAST-TWO-backup.json');assert.equal(out.indent,0);
 assert.deepEqual(out.p,{...backup(),career:career(entry('existing'),entry('new'))});
 const fresh=fixture();assert.match(await fresh.load(out.p),/1件追加/);assert.deepEqual(fresh.snapshot(),f.snapshot());
});
test('legacy options v1–3 keep career and RM preferences; legacy career keeps settings',async()=>{
 for(const version of [1,2,3]){
  const f=fixture(),old=f.data.get(careerKey),before=f.snapshot(),options={...settings};
  if(version<3){delete options.se;delete options.seVolume;}if(version===1)delete options.motion;
  assert.match(await f.load({format:'LAST-TWO-options',version,options}),/読み込みました/);
  assert.equal(f.data.get(careerKey),old);assert.deepEqual(f.snapshot().rotation,before.rotation);assert.deepEqual(f.snapshot().bgm,before.bgm);
  const after=f.snapshot();assert.equal(after.options.speed,'450');assert.match(await f.load(backup().career),/1件追加/);assert.deepEqual(f.snapshot(),after);
 }
});
test('bad files, conflicting IDs, oversize and cancellation never write',async()=>{
 const f=fixture(),before=[...f.data];
 for(const change of [d=>d.version++,d=>d.bgm.volume=101,d=>d.rotation.live=1,d=>d.options={},d=>d.career.entries[0].total10++,d=>d.career.entries=[{...entry('existing'),source:'code'}]]){
  const d=backup();change(d);assert.match(await f.load(d),/復元できません/);
 }
 assert.match(await f.load(backup(),4*1024*1024),/容量上限/);assert.equal(f.prompts.length,0);
 f.c.confirm=()=>false;assert.match(await f.load(backup()),/キャンセル/);assert.deepEqual([...f.data],before);
});
test('late quota error rolls back career and settings including previously absent keys',async()=>{
 const f=fixture(),before=[...f.data],ui=f.snapshot(),write=f.localStorage.setItem;
 f.localStorage.setItem=(k,v)=>{if(k===commentKey)throw Error('quota');write(k,v)};
 assert.match(await f.load(backup()),/quota/);assert.deepEqual([...f.data],before);assert.deepEqual(f.snapshot(),ui);
});
test('concurrent changes are kept and preceding writes are undone',async()=>{
 const f=fixture(),before=f.data.get(careerKey);f.c.confirm=()=>{f.data.set('LAST-TWO.cpu-speed','40');return true};
 assert.match(await f.load(backup()),/別の画面/);assert.equal(f.data.get(careerKey),before);assert.equal(f.data.get('LAST-TWO.cpu-speed'),'40');
});
test('blocked storage: explicit settings-only rescue, no silent empty career replacement',async()=>{
 const f=fixture(),before=[...f.data];
 f.localStorage.getItem=f.localStorage.setItem=()=>{throw Error('blocked')};
 f.c.confirm=()=>false;f.$('exportOptions').onclick();assert.equal(f.saved.length,0);
 f.c.confirm=()=>true;f.$('exportOptions').onclick();const d=f.saved[0].p;
 assert.equal(d.settingsOnly,true);assert.equal(d.career,undefined);
 d.options.speed='40';assert.match(await f.load(d),/今回の起動中/);assert.equal(f.snapshot().options.speed,'40');
 assert.match(await f.load(backup()),/復元できません/);assert.deepEqual([...f.data],before);
});
test('autosave still writes normally after a restore',async()=>{
 const f=fixture();await f.load(backup());f.$('speed').value='40';f.$('speed').onchange();
 f.c.rmSetBgm(true,44);f.c.rmSetNav(true);f.c.rmSetCommentaryPrefs({live:true});
 assert.equal(f.data.get('LAST-TWO.cpu-speed'),'40');assert.equal(f.data.get('LAST-TWO.rm.show-conditions'),'1');
 assert.equal(JSON.parse(f.data.get('last-two.rm.bgm.v1')).volume,44);assert.equal(JSON.parse(f.data.get(commentKey)).live,true);
});
test('all legacy settings combinations and individual option values',()=>{
 const result=vm.runInContext(`(()=>{
  let total=0,values=0;
  for(const version of [1,2,3]){
   const keys=Object.keys(optionDefaults).filter(k=>version===3||(!['se','seVolume'].includes(k)&&(version===2||k!=='motion')));
   function walk(i,o){if(i===keys.length){
    const actual=parseOptionsBackup(JSON.stringify({format:'LAST-TWO-options',version,options:o}));
    if(JSON.stringify(actual)!==JSON.stringify({...optionDefaults,...o}))throw Error('legacy settings mismatch');
    total++;return;
   }for(const v of optionAllowed[keys[i]])walk(i+1,{...o,[keys[i]]:v});}
   walk(0,{});
  }
  for(const [key,options] of Object.entries(optionAllowed))for(const v of options){
   const expected={...optionDefaults,[key]:v};applyOptionsBackup(expected);
   if(JSON.stringify(optionSnapshot())!==JSON.stringify(expected))throw Error('settings value mismatch');
   values++;
  }
  return {total,values};
 })()`,fixture().c);
 assert.equal(result.total,39072);assert.equal(result.values,118);
});

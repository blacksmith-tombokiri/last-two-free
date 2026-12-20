'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
const root=path.resolve(__dirname,'..'), read=p=>fs.readFileSync(path.join(root,p),'utf8');
const b=require('./benchmark/engine.cjs'),a=b.load(root);
const record=a.E.simulate({round:4,scores:[36000,32000,21000,11000],origin:25000,rule:'network',network:{uma:'10-20'}},{wallRandom:a.rng(2217200017),playerFactory:({scenario})=>a.factories['condition-v16'](scenario)}).paipu;
const clone=x=>JSON.parse(JSON.stringify(x));
const line=(p,prefix)=>{const l=read(p).split('\n').find(s=>s.startsWith(prefix));assert.ok(l,prefix);return l;};
function setup(){
 const nodes=new Map(),saved=[],analytics=[],opened=[], errors=[];
 const node=(tag='',label='')=>({tag,textContent:label,value:'',children:[],checked:false,hidden:false,open:false,append(...x){this.children.push(...x)},replaceChildren(...x){this.children=x},setAttribute(){},classList:{add(){}} ,closest(){return {scrollTop:0}}});
 const $=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)};
 const cx=vm.createContext({$,Blob,el:(tag,cls,label)=>node(tag,label),winds:['東','南','西','北'],format:String,
 LTRotationCommentary:{cleanName:x=>x},LTRotationBGM:{stop(){}},vendorRequire:()=>a.M,stopLiveSE(){},stopPaipu(){},releaseReplay(){},clearTimeout(){},timer:null,
 viewing:null,rmReplayDisplayName:null,replayReturn:false,replayReveal:false,replayDiscards:false,replayHuman:-1,
 seekPaipu(h,i){$('replayHand').value=String(h);$('replayIndex').value=String(i);opened.push([h,i])},
 saveJSON:(p,name)=>saved.push({p:clone(p),name}), LTAnalytics:{share:x=>analytics.push(x),replay:()=>analytics.push('replay')},
 analyticsExcludedLaunch:false,selectedMenu:'free',message:x=>errors.push(x),busy:false,RMUI:{active:false},
 game:{id:0,s:{},final:true,record:()=>clone(record)},state:{seat:0,players:[0,1,2,3].map(id=>({id,name:String(id)})),final:{scores:record.defen,rank:record.rank,point:record.point}},appendMatchActions(){},appendScenarioShare(){}});
 const part=(file,start,end)=>{const src=read(file);return src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)))};
 Object.assign(cx,{LTRotation:a.C,LTRotationScenario:a.RS,LTRotationStandings:a.ST,replayCursor:null,replaySettlementView:null});
 vm.runInContext([read('src/replay/codec.js'),read('src/replay/rotation-adapter.js'),
  line('src/ui/rotation/setup.js','function rmPt'),part('src/ui/config-options.js','function readReview','function syncMode'),
  part('src/replay/viewer.js','let rmReplayDisplayName','function replayTileName'),
  part('src/replay/viewer.js','function validateReplayFrames',"$('paipuInput').onchange"),
  line('src/ui/table-review.js','function drawFinal'),read('src/modes/rotation/session.js'),'this.Session=LTRotationSession.Session;this.bundle=RMPaipu;'].join('\n'),cx);
 return {cx,$,saved,analytics,opened,errors,open(p){cx.openPaipu(clone(p));},click(){ $('sharePaipu').onclick(); }};
}
test('legacy ordinary record opens from start and saves one common format without reproduction fields',()=>{
 const s=setup();s.open({...record,ltReplay:{private:'debug'}});assert.deepEqual(s.opened.at(-1),[0,0]);assert.equal(s.$('sharePosition').checked,false);assert.equal(s.$('reviewSaveOptions').open,false);s.click();
 const {p,name}=s.saved[0];assert.equal(name,'LAST-TWO-paipu.json');assert.deepEqual(p.ltReview,{version:1,position:null,comment:''});assert.equal(p.ltReplay,undefined);
 for(const k of ['title','player','qijia','log','defen','rank','point'])assert.deepEqual(p[k],clone(record[k]));
 s.open(p);assert.deepEqual(s.opened.at(-1),[0,0]);assert.equal(s.saved.length,1);
});
test('optional position and comment round trip; legacy shared record imports; RM display name retained',()=>{
 const s=setup();s.open({...record,ltReview:{version:1,position:{hand:0,index:1},comment:'前の検討'},ltRMDisplayName:'YOU2'});
 assert.deepEqual(s.opened.at(-1),[0,1]);assert.equal(s.$('sharePosition').checked,true);assert.equal(s.$('reviewSaveOptions').open,true);assert.equal(s.$('shareComment').value,'前の検討');
 s.$('replayIndex').value='2';s.$('shareComment').value='条件の検討';s.click();const p=s.saved[0].p;
 assert.deepEqual(p.ltReview,{version:1,position:{hand:0,index:2},comment:'条件の検討'});assert.equal(p.ltRMDisplayName,'YOU2');s.open(p);assert.deepEqual(s.opened.at(-1),[0,2]);
 s.$('sharePosition').checked=false;s.click();assert.equal(s.saved[1].p.ltReview.position,null);assert.equal(s.saved[1].p.ltReview.comment,'条件の検討');
});
test('invalid comment and position cannot export; no duplicate analytics or save on failure',()=>{
 const s=setup();s.open(record);s.$('shareComment').value='あ'.repeat(501);s.click();assert.match(s.$('shareSize').textContent,/形式不正/);assert.equal(s.saved.length,0);
 s.$('shareComment').value='';s.$('sharePosition').checked=true;s.$('replayIndex').value='99999';s.click();assert.match(s.$('shareSize').textContent,/位置が不正/);assert.equal(s.saved.length,0);assert.equal(s.analytics.filter(x=>x==='export').length,0);
});
test('ordinary result has one replay/save entry; export only in viewer; no download until save clicked',()=>{
 const s=setup();s.cx.drawFinal();const nodes=s.$('progressDock').children;assert.equal(nodes.length,1);assert.equal(nodes[0].textContent,'REPLAY／牌譜再生・保存');
 assert.equal(s.$('final').children.filter(n=>n.tag==='button').length,0);nodes[0].onclick();assert.equal(s.saved.length,0);assert.deepEqual(s.opened.at(-1),[0,0]);s.click();assert.equal(s.saved.length,1);assert.equal(s.analytics.filter(x=>x==='export').length,1);
});
test('static template uses one visible save control and optional details, no old shared export wording',()=>{
 const t=read('src/index.template.html');assert.equal((t.match(/id="sharePaipu"/g)||[]).length,1);
 assert.match(t,/<details id="reviewSaveOptions">[\s\S]*?<\/details><div class="actions"><button id="sharePaipu" type="button">牌譜を保存<\/button>/);
 assert.doesNotMatch(t,/共有用牌譜JSONを保存/);
});

function rotation(format){
 const s=setup(),plan=a.RS.generate({format,random:a.rng(9876),rule:format==='LONG'?'network':'m-league'});
 const session=new s.cx.Session(plan,{sessionId:'private',seeds:[11,22,33,44],displayName:'テスト'});
 const totals={YOU:0,A:0,B:0,C:0},files=[];
 for(let i=1;i<=4;i++){
  const {match,token,seed}=session.begin();
  const p=a.E.simulate(match.scenario,{wallRandom:a.rng(seed)}).paipu;
  p.player=clone(match.playerNames);
  session.commit(token,p,{scores:p.defen,rank:p.rank,point:p.point});
  const file=clone(s.cx.bundle.fromSession(session));
  assert.equal(file.matches.length,i);
  const r=file.matches[i-1];
  p.player.forEach((name,id)=>{
   const key=name.replace('CPU ','');
   totals[key]+=Math.round(Number(p.point[id])*10);
   assert.equal(r.matchRanksByPlayer[key],p.rank[id]);
  });
  assert.deepEqual(r.cumulative10ByPlayer,totals);
  assert.deepEqual(file.standings.totals10ByPlayer,totals);
  for(const key in totals)assert.equal(file.standings.ranksByPlayer[key],1+Object.values(totals).filter(x=>x>totals[key]).length);
  assert.doesNotMatch(JSON.stringify(file),/"(seeds?|sessionId|actions|checkpoint|ltRMReplay|thoughtLog)":/);
  files.push(file);
 }
 return files;
}
const series=rotation('STANDARD');
for(const format of ['STANDARD','LONG'])test(format+' 1–4 completed games, mapped totals and one download per click',()=>{
 const files=format==='STANDARD'?series:rotation(format);
 for(const file of files){
  const s=setup();s.open(file);s.click();
  assert.deepEqual(s.saved,[{p:file,name:'LAST-TWO-ROTATION-MATCH-'+file.matches.length+'-paipu.json'}]);
  assert.deepEqual(s.analytics,['replay','export']);
  assert.equal(s.$('rmSeriesMatch').children.length,file.matches.length);
 }
});
test('switch games, preserve per-game notes/position and selected game, clear on ordinary replay',()=>{
 const s=setup(),pick=s.$('rmSeriesMatch'),select=n=>{pick.value=String(n);pick.onchange()};
 s.cx.openPaipu(clone(series[3]),true);s.$('shareComment').value='第1戦';s.$('sharePosition').checked=true;s.$('replayIndex').value='2';
 select(4);assert.equal(s.$('shareComment').value,'');assert.equal(s.$('replayExit').textContent,'ROTATION MATCH最終結果に戻る');
 s.$('shareComment').value='第4戦';select(1);assert.equal(s.$('shareComment').value,'第1戦');assert.deepEqual(s.opened.at(-1),[0,2]);
 select(4);s.click();assert.deepEqual(s.analytics,['replay','export']);
 s.open(s.saved[0].p);assert.equal(pick.value,'4');assert.equal(s.$('shareComment').value,'第4戦');
 assert.equal(vm.runInContext('rmReplayDisplayName',s.cx),'テスト');assert.deepEqual(clone(s.cx.viewing.log),series[3].matches[3].record.log);
 s.open(series[0].matches[0].record);assert.equal(s.$('rmReplaySeries').hidden,true);s.click();assert.equal(s.saved[1].name,'LAST-TWO-paipu.json');
});
test('reject malformed bundles before displaying even the first match',()=>{
 for(const change of [x=>x.version++,x=>x.selectedMatch=5,x=>x.matches=[],x=>x.matches.push(x.matches[0]),x=>x.matches.reverse(),x=>x.matches[3].record.log[0].pop(),x=>x.matches[2].cumulative10ByPlayer.YOU++,x=>x.standings.ranksByPlayer.A++,x=>x.plan.scenario.honba++]){
  const s=setup(),data=clone(series[3]);change(data);assert.throws(()=>s.open(data));assert.deepEqual(s.opened,[]);
 }
});
test('results save every completed game regardless of replay selection, without mutating session',()=>{
 for(const file of [series[1],series[3]]){
  const s=setup(),session={displayName:'テスト',plan:file.plan,results:file.matches,standings:file.standings,schedule:a.RS.schedule(file.plan)};
  const before=JSON.stringify(session),stub=()=>{};
  Object.assign(s.cx,{rmDisplayName:x=>x,rmTable:stub,rmTrend:stub,rmFinalSummary:stub,rmScheduleTable:stub,rmPersistenceActions:stub,rmShowFinalWindow:stub,rmCloseFinalWindow:stub,rmCareerStatus:'',rmOpenCareer:stub});
  s.cx.RMUI.session=session;s.$('final').classList.toggle=stub;
  vm.runInContext(line('src/ui/rotation/setup.js','function rmButton')+'\n'+line('src/ui/rotation/results.js','RMUI.renderResult='),s.cx);
  s.cx.RMUI.renderResult();
  const buttons=s.$('progressDock').children;
  s.$('rmReplayMatch').value='2';
  buttons.find(b=>b.textContent.startsWith('牌譜を保存')).onclick();
  assert.deepEqual(s.saved[0].p,file);
  const pick=buttons.find(b=>b.id==='rmReplayMatch');if(pick)pick.value='2';
  buttons.find(b=>b.textContent.startsWith('REPLAY')).onclick();
  assert.equal(s.$('rmSeriesMatch').value,'2');s.click();assert.equal(s.saved[1].p.matches.length,file.matches.length);
  assert.equal(JSON.stringify(session),before);
 }
});

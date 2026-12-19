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
 vm.runInContext(read('src/replay/codec.js')+'\n'+['function readReview','function makeShareRecord',"$('sharePaipu').onclick"].map(p=>line('src/ui/config-options.js',p)).join('\n')+'\n'+line('src/replay/viewer.js','function openPaipu')+'\n'+line('src/ui/table-review.js','function drawFinal'),cx);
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

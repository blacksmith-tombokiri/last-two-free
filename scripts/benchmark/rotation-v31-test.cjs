'use strict';
const B=require('./engine.cjs'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),api=B.load(),{V31,M}=api;
let checks=0;function ok(x,msg){assert.ok(x,msg);checks++;}const close=(a,b)=>ok(Math.abs(a-b)<1e-10,`${a} != ${b}`);
const toy={m1:2,m2:1,m3:1};const contrib=p=>p==='m1'?1:p==='m2'?2:0;
let rows=V31.distribution(p=>toy[p]||0,null,2,contrib);close(rows.reduce((s,x)=>s+x.prob,0),1);assert.deepEqual(JSON.parse(JSON.stringify(rows.map(x=>[x.han,x.prob]))),[[1,2/6],[2,2/6],[3,2/6]]);checks++;
rows=V31.distribution(p=>toy[p]||0,'m1',2,contrib);close(rows.reduce((s,x)=>s+x.prob,0),1);ok(rows.length===3,'conditional winning tile removal');for(const r of rows)close(r.prob,1/3);
for(let slots=0;slots<=5;slots++){const pool={m1:4,m2:3,m3:2,m4:1};const r=V31.distribution(p=>pool[p]||0,'m1',slots,contrib);close(r.reduce((s,x)=>s+x.prob,0),1);for(const x of r){ok(x.indicators.length===slots,'slot count');ok(x.indicators.reduce((s,p)=>s+contrib(p),0)===x.han,'representative');for(const p of Object.keys(pool))ok(x.indicators.filter(y=>y===p).length<=pool[p]-(p==='m1'?1:0),'no replacement');}}
ok(V31.distribution(p=>p==='m1'?1:0,'m1',1,contrib)===null,'insufficient unknown');
const hand=M.Shoupai.fromString('m1122p3344s5566z11');const fn=V31.contribution(hand);ok(fn('m9')===2,'suit wrap');ok(fn('z4')===2,'wind wrap');ok(fn('z7')===0,'dragon wrap');ok(fn('s4')===2,'dora');
const red=M.Shoupai.fromString('m055p123s123z11122');ok(V31.contribution(red)('m4')===3,'red counts as normal');
const r0=M.Util.hule(hand,null,M.Util.hule_param({lizhi:1,menfeng:1,baopai:[]})),r1=M.Util.hule(hand,null,M.Util.hule_param({lizhi:1,menfeng:1,baopai:[],fubaopai:['m9','s4']}));ok(r0?.defen&&r1?.defen>r0.defen,'actual scorer rises');ok(r1.hupai.some(x=>x.name==='裏ドラ'&&x.fanshu===4),'actual scorer four ura');
ok(V31.commitment({rank:2},{rank:3},2,40)>V31.commitment({rank:2},{rank:2},8,40),'dynamic deposit');
console.log('fixed checks',checks);
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'benchmark-output/v2-cumulative500'),plan=JSON.parse(fs.readFileSync(path.join(dir,'used-plan.json')));const saved=c=>JSON.parse(fs.readFileSync(path.join(dir,'pairs',B.hash(c.id).slice(0,24)+'.json'))).data.results;
const wanted=['fixed-STANDARD-network25-s3-r2-n0','fixed-STANDARD-mleague-s1-r3-n0','fixed-LONG-network25-s0-r4-n0','fixed-STANDARD-mleague-s1-r4-n4'];
const chosen=[...wanted.map(id=>plan.cases.find(c=>c.id===id)),...plan.cases.filter(c=>c.startRank===1).slice(0,2),...plan.cases.filter(c=>c.startRank===3&&c.format==='LONG').slice(0,2)];
const out=[];const dest=path.join(root,'tests/results/rotation-v31-fixed-smoke.json');
for(const c of chosen){const results=B.runCase(api,c,['rotation-v2','rotation-v3.1'],'condition-v16').results;for(const r of results)assert.ok(r.ok,r.error);const [a,b]=results,old=saved(c).find(r=>r.arm==='rotation-v2');for(const k of ['recordHash','logHash','rank','own10','reasons','overrides','stats'])assert.deepEqual(a[k],old[k],k);assert.equal(a.initialDealHash,b.initialDealHash);out.push({id:c.id,startRank:c.startRank,results});fs.writeFileSync(dest,JSON.stringify({fixedChecks:checks,completed:out.length,results:out},null,2));console.log(c.id,a.rank,b.rank,a.own10,b.own10,a.logHash===b.logHash,JSON.stringify(b.overrides));}

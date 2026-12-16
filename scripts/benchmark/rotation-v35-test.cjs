'use strict';
const B=require('./engine.cjs'),assert=require('node:assert/strict'),fs=require('fs'),a=B.load(),V=a.V35,M=a.M;
let checks=0;const ok=(x,m)=>{assert.ok(x,m);checks++};
const state={current:{rank:4},now:{terminal:true,overall:{rank:4}},remaining:32,riichi:false,threats:0,dealer:false,topCopies:2,betterCopies:4};
const pass=x=>V.passPolicy({...state,...x})==='pass_terminal_for_top_tsumo';ok(pass({}),'eligible pass');
for(const rank of [1,2,3,4])for(const remaining of [0,23,24,32])for(const riichi of [false,true])for(const threats of [0,1])ok(pass({current:{rank},now:{terminal:true,overall:{rank}},remaining,riichi,threats})===(rank>=3&&remaining>=24&&!riichi&&!threats),'pass scope');
for(const x of [{dealer:true},{now:null},{now:{terminal:false,overall:{rank:4}}},{now:{terminal:true,overall:{rank:3}}},{topCopies:1},{betterCopies:3}])ok(!pass(x),'preserve win');
const b={legalCopies:4,utility:2,expectedTopCopies:0};for(const legalCopies of [1,2,3,4])for(const utility of [2,2.49,2.5,4])for(const expectedTopCopies of [0,.49,.5,1])ok(V.kanPolicy(b,{legalCopies,utility,expectedTopCopies})===(legalCopies>=3&&utility>=2.5&&expectedTopCopies>=.5),'kan guard');
ok(!V.kanPolicy(null,b),'no baseline');ok(!V.supported({damanguan:1,hupai:[{name:'大三元',baojia:'+'}]}),'pao exclusion');ok(!V.supported({damanguan:1,hupai:[{name:'四槓子'}]}),'four kan exclusion');ok(V.supported({damanguan:2,hupai:[{name:'四暗刻単騎'}]}),'double yakuman');
const p=JSON.parse(fs.readFileSync('benchmarks/plans/rm-fixed-v35-smoke.json')),k=p.cases.find(c=>c.startRank===4),c=a.S.context(k.scenario,k.seat,{},a.Q.series(k.cumulative10));
const ai=Object.create(V.RotationV35AI.prototype);Object.defineProperties(ai,{shan:{value:{paishu:36,baopai:['s1']}},_rule:{value:a.E.makeRule(k.scenario)}});
const old=Object.create(a.V34.RotationV34AI.prototype);Object.defineProperties(old,{shan:{value:ai.shan},_rule:{value:ai._rule}});
const cases=[['m111999p111z1112','suuankou'],['m19p19s19z1234567','kokushi'],['m123456p789s23z55','ordinary']];const results=[];
for(const [str,name] of cases){const h=M.Shoupai.fromString(str);const count=t=>t[1]==='0'?0:Math.max(0,4-(h._bingpai[t[0]][+t[1]]||0)-(t==='s1'?1:0));for(const reach of [false,true]){const v=ai.rm2Coverage(c,h,new Set(),reach,count,{n:0,max:320}),u=old.rm2Coverage(c,h,new Set(),reach,count,{n:0,max:320});ok(v&&u,'coverage');if(name==='ordinary')ok(JSON.stringify(v)===JSON.stringify(u),'ordinary identical');else ok(v.legalCopies>u.legalCopies&&v.utility>u.utility,'yakuman restored');results.push({name,reach,old:u,new:v});}}
const hand=M.Shoupai.fromString('m111123p456s789z55');const kan=hand.get_gang_mianzi().find(x=>/^m1111$/.test(x));ok(!!kan,'actual ankan legal');const after=hand.clone().gang(kan);ok(M.Util.xiangting(after)===0,'ankan tenpai');
console.log('fixed checks',checks);fs.mkdirSync('.test-results/cpu',{recursive:true});fs.writeFileSync('.test-results/cpu/rotation-v35-fixed.json',JSON.stringify({checks,ok:true,routes:results},null,2));

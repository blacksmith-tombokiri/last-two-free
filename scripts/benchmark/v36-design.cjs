'use strict';
const fs=require('fs'),assert=require('assert/strict'),B=require('./engine.cjs'),api=B.load();
const read=p=>JSON.parse(fs.readFileSync(p)),write=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n');
const old=read('benchmark-output/v35-pilot/used-plan.json'),cfg=read('benchmark-output/v35-pilot/run.json');assert.equal(B.hash(old),cfg.planHash);assert.equal(old.cases.length,96);
const keys=['network25','network30','mleague'];
const cases=old.cases.filter(c=>c.seat===(c.startRank-1+keys.indexOf(c.ruleKey)+(c.format==='LONG'?1:0))%4);assert.equal(cases.length,24);
const hold=B.fixedPlan(api,1,3620261215).map(c=>({...c,id:'holdout-'+c.id}));assert.equal(hold.length,96);assert.ok(hold.every(c=>!old.cases.some(x=>x.seed===c.seed)));
// Freeze before executing any candidate; holdout is not used to choose parameters.
const plan={schema:'lt-v36-experiment-v1',sourceHash:api.sourceHash,sourceVersion:api.version,opponent:'condition-v16',baseline:'rotation-v3.5',baselinePlanHash:B.hash(old),profiles:api.V36.profiles,switches:api.V36.switches,arms:['conservative','balanced','aggressive'].map(n=>'rotation-v3.6-'+n),cases,holdoutPlanHash:B.hash(hold),selection:'one seat per format/rule/startRank using Latin rotation; fixed before results',holdoutSeed:3620261215};
write('benchmarks/plans/rm-v36-calibration24.json',plan);write('benchmarks/plans/rm-v36-holdout96.json',{schema:'lt-cpu-benchmark-plan-v1',sourceHash:api.sourceHash,sourceVersion:api.version,group:'fixed',seed:3620261215,reps:1,cases:hold});console.log('calibration',cases.length,'holdout',hold.length,B.hash(plan),B.hash(hold));

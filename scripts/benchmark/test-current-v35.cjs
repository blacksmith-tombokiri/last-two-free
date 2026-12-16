"use strict";
const fs=require('node:fs'),assert=require('node:assert/strict'),B=require('./engine.cjs');
const api=B.load(),fixture=JSON.parse(fs.readFileSync('tests/baseline/rotation-v35-release.json','utf8'));
const plain=x=>JSON.parse(JSON.stringify(x));assert.equal(fixture.cases.length,4);
for(const {case:c,expected} of fixture.cases){const r=B.runCase(api,c,['rotation-v3.5'],'condition-v16').results[0];assert.ok(r.ok,r.error);for(const [k,x] of Object.entries(expected))assert.deepEqual(plain(r[k]),x,c.id+' '+k);console.log(c.id,'exact replay/score/strategy baseline PASS');}
console.log('4/4 preserved; engine hash',api.sourceHash,'original',fixture.sourceHash);

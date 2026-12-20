'use strict';
// Run the existing engine compatibility fixtures without a browser or assets.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),{webcrypto}=require('node:crypto');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const manifest=JSON.parse(read('build-manifest.json'));
const files=manifest.script_parts.filter(p=>p.endsWith('.jsfrag')||p.startsWith('src/modes/')||p.startsWith('src/commentary/rotation/')&&!p.endsWith('public-view.js')||['src/core/loader.js','src/core/init.js','src/replay/codec.js','src/replay/rotation-adapter.js'].includes(p));
const bootstrap=read('src/ui/bootstrap.js').split('\n').filter(s=>/^function (makeSeedRng|seededWall|signature)\(/.test(s));
const verification=read('src/diagnostics/verification.js').split('function verificationChoice')[1].split('function verifyAssert')[0];
const context=vm.createContext({crypto:webcrypto,TextEncoder,setTimeout,clearTimeout,console,$:()=>({})});
vm.runInContext([...bootstrap,...files.map(read),'function verificationChoice'+verification].join('\n'),context);
function fixture(name,arg){const fn=vm.runInContext('('+read('tests/rotation/'+name+'.js')+')',context);return fn(arg);}
for(const name of ['unit','conditions','career'])test('existing RM '+name,async()=>{const r=await fixture(name);console.log(name,JSON.stringify(r));assert.equal(r.pass,true);});
for(const [rule,origin,seed] of [['m-league',25000,0x524d4000],['network',30000,0x524d5000]])test('existing RM LONG save/replay verification '+rule,async()=>{
 const r=await fixture('persistence-long',{rule,origin,seed});
 console.log('persistence-long',JSON.stringify(r));assert.equal(r.pass,true);assert.equal(r.matches.length,4);
 assert.equal(r.rejections,8);assert.equal(r.matches[3].policy,'rotation-v3.5');
});

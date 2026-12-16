// PA-08.8: run the actual two audio modules with instrumented Web Audio/media doubles.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const se=fs.readFileSync(path.join(root,'src/effects/sound.js'),'utf8'),bgm=fs.readFileSync(path.join(root,'src/effects/rotation-bgm.js'),'utf8');
function fixture(bound){
 let media,master,refuse=false,physical={bgm:0,se:0},events=0;
 function apply(key,value){physical[key]=value;events++;assert.ok(bound*physical.bgm+physical.se<=10**(-1/20)+1e-10,JSON.stringify(physical));}
 class Audio{constructor(){media=this;this.v=1;this.m=true;this.paused=true;}get volume(){return this.v;}set volume(v){if(!refuse)this.v=v;if(!this.m)apply('bgm',this.v);}get muted(){return this.m;}set muted(v){this.m=v;apply('bgm',v?0:this.v);}pause(){this.paused=true;}play(){this.paused=false;return Promise.resolve();}load(){}removeAttribute(){}}
 class Context{constructor(){this.state='running';this.destination={};}createGain(){const node={connect(){},gain:{value:0}};if(!master){master=node;Object.defineProperty(node.gain,'value',{get(){return physical.se},set(v){apply('se',v)}});}return node;}}
 const stub={addEventListener(){}};const c=vm.createContext({Audio,window:{...stub,AudioContext:Context},document:{...stub,hidden:false},console,Math,performance});
 vm.runInContext(se.replace('const LT_AUDIO_BGM_BOUND=1.40;',`const LT_AUDIO_BGM_BOUND=${bound};`)+bgm+'\nthis.mix=LTAudioMix;this.se=LTSE;this.bgm=LTRotationBGM;',c);
 return {c,physical,media,enableFailure:()=>{refuse=true},disableFailure:()=>{refuse=false},events:()=>events};
}
(async()=>{
 let states=0;
 for(const bound of [.81,.92,1.40]){
  const f=fixture(bound),{mix,se,bgm}=f.c;assert.equal(await se.unlock(),true);
  const target=10**(-1/20);
  for(let b=0;b<=100;b++)for(let s=0;s<=100;s++){
   bgm.configure(true,b);se.configure(true,s);const x=mix.status;
   const scale=Math.min(1,target/(bound*b/100+s/100||1e-30));
   assert.ok(Math.abs(x.bgm-b/100*scale)<1e-12&&Math.abs(x.se-s/100*scale)<1e-12);
   assert.ok(Math.abs(f.physical.bgm-x.bgm)<1e-12&&Math.abs(f.physical.se-x.se)<1e-12);states++;
  }
  bgm.configure(false,100);assert.equal(mix.status.bgm,0);assert.equal(bgm.status.volume,100);assert.ok(Math.abs(mix.status.se-target)<1e-12);
  se.configure(false,100);assert.equal(mix.status.se,0);bgm.configure(true,100);assert.equal(mix.status.se,0);assert.ok(Math.abs(mix.status.bgm-Math.min(1,target/bound))<1e-12);
  bgm.configure(true,40);se.configure(true,60);bgm.select('opening');await Promise.resolve();assert.equal(bgm.status.paused,false);f.enableFailure();bgm.configure(true,100);assert.equal(mix.status.failed,true);assert.equal(f.physical.bgm,0);assert.equal(f.physical.se,0);assert.equal(bgm.status.paused,true);
  f.disableFailure();bgm.configure(true,40);assert.equal(mix.status.failed,false);assert.equal(bgm.status.paused,false);
  console.log('mix bound',bound,'gain writes',f.events());
 }
 console.log('PASS',states,'setting pairs, intermediate gain writes bounded, mute and failure recovery');
})().catch(e=>{console.error(e);process.exitCode=1});

const LTSE=(()=>{
 const data=Object.freeze({"draw":"__LT_ASSET_43__","riichi":"__LT_ASSET_44__","call":"__LT_ASSET_45__","discard":"__LT_ASSET_46__","win":"__LT_ASSET_47__","rmDrumroll":"__LT_ASSET_53__","rmCymbal":"__LT_ASSET_54__"});
 /* 0.10.6.4: playback-only calibration. Original OGG data remain byte-identical. */
 const profiles=Object.freeze({"draw":{"offset":0.02,"end":0.36,"gain":0.5},"discard":{"offset":0.065,"end":0.43,"gain":1.0},"riichi":{"offset":0.025,"end":0.37,"gain":0.89},"call":{"offset":0,"end":1.5,"gain":0.71},"win":{"offset":0,"end":1.2,"gain":0.63},"rmDrumroll":{"offset":0,"end":2.8,"gain":0.7},"rmCymbal":{"offset":0,"end":2.5,"gain":0.7}});
 const peakCache=new WeakMap(),mixCeiling=.94;
 const maxVoices=4;let ctx=null,master=null,enabled=true,volume=60,epoch=0,serial=0,unlocking=null;
 const cache=new Map(),voices=new Set();
 function ensure(){if(ctx&&ctx.state!=='closed')return ctx;
  const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('Web Audio APIに非対応です。');
  ctx=new C();master=ctx.createGain();master.gain.value=enabled?volume/100:0;master.connect(ctx.destination);cache.clear();return ctx;
 }
 function unlock(){try{const c=ensure();if(c.state==='running')return Promise.resolve(true);
  if(!unlocking){let timeout;const pending=Promise.race([Promise.resolve(c.resume()).then(()=>c.state==='running',()=>false),new Promise(resolve=>{timeout=setTimeout(()=>resolve(false),1500);})]);unlocking=pending;pending.finally(()=>{clearTimeout(timeout);if(unlocking===pending)unlocking=null;});}return unlocking;
 }catch(_){return Promise.resolve(false);}}
 function decode(kind){const c=ensure();if(!cache.has(kind)){
  const bytes=Uint8Array.from(atob(data[kind]),ch=>ch.charCodeAt(0));
  const job=c.decodeAudioData(bytes.buffer);cache.set(kind,job);job.catch(()=>{if(cache.get(kind)===job)cache.delete(kind);});
 }return cache.get(kind);}
 // Unlock synchronously from a user gesture; pre-decode without blocking gameplay.
 function prepare(){if(!enabled||!volume||document.hidden)return;try{const ready=unlock();for(const kind of Object.keys(data))decode(kind).catch(()=>{});return ready;}catch(_){return Promise.resolve(false);}}
 function remove(v,stop){if(!voices.delete(v))return;try{if(stop)v.source.stop();}catch(_){}try{v.source.disconnect();v.gainNode.disconnect();}catch(_){}}
 function stopAll(reason='stop'){epoch++;for(const v of [...voices])remove(v,true);return reason;}
 function configure(on,level){enabled=!!on;volume=Math.max(0,Math.min(100,Number(level)||0));if(master)master.gain.value=enabled?volume/100:0;if(!enabled||!volume)stopAll('muted');}
 async function play(kind,{gesture=false,exclusive=false,maxAge=Infinity,loop=false}={}){
  loop=loop===true&&kind==='rmDrumroll';
  if(!Object.hasOwn(data,kind))return {ok:false,reason:'unknown'};
  if(!enabled||!volume||document.hidden)return {ok:false,reason:'muted'};
  if(exclusive)stopAll('preview');const token=epoch,id=++serial,requested=performance.now();
  try{
   // Never initiate resume from a CPU timer. A pending user unlock may finish asynchronously.
   const c=ensure();if(gesture){if(!await unlock())return {ok:false,reason:'locked'};}else if(c.state!=='running'&&(!unlocking||!await unlocking))return {ok:false,reason:'locked'};
   if(token!==epoch)return {ok:false,reason:'cancelled'};
   const buffer=await decode(kind);
   if(token!==epoch||!enabled||!volume||document.hidden||c.state!=='running')return {ok:false,reason:'cancelled'};
   if(performance.now()-requested>maxAge)return {ok:false,reason:'stale'};
   // Limit concurrent samples; repeated sounds replace their own prior voice.
   // A slow decode cannot replace a newer voice of the same kind.
   const same=[...voices].filter(v=>v.kind===kind);if(same.some(v=>v.id>id))return {ok:false,reason:'superseded'};
   for(const v of same)remove(v,true);while(voices.size>=maxVoices)remove(voices.values().next().value,true);
   const profile=profiles[kind],offset=Math.min(profile.offset,buffer.duration),duration=Math.min(profile.end,buffer.duration)-offset;
   if(duration<=0)return {ok:false,reason:'empty-window'};
   // Bound overlap using actual decoded sample peaks, including browser resampling.
   let peak=peakCache.get(buffer);if(peak===undefined){peak=0;for(let ch=0;ch<buffer.numberOfChannels;ch++){const samples=buffer.getChannelData(ch);for(let j=0;j<samples.length;j++)peak=Math.max(peak,Math.abs(samples[j]));}peakCache.set(buffer,peak);}
   const gain=Math.min(profile.gain,mixCeiling/Math.max(peak,1e-9)),newPeak=gain*peak;
   const existingPeak=[...voices].reduce((n,v)=>n+v.peak*v.gain,0);
   const duck=existingPeak?Math.min(1,Math.max(0,mixCeiling-newPeak)/existingPeak):1;
   // Favor newest committed event. Never amplify older sounds again mid-tail.
   if(duck<1)for(const v of voices){v.gain*=duck;v.gainNode.gain.value=v.gain;}
   const source=c.createBufferSource(),gainNode=c.createGain();source.buffer=buffer;gainNode.gain.value=gain;source.connect(gainNode);gainNode.connect(master);
   const v={id,kind,source,gainNode,gain,peak};voices.add(v);source.onended=()=>remove(v,false);
   try{if(loop){source.loop=true;source.loopStart=offset;source.loopEnd=offset+duration;source.start(0,offset);}else source.start(0,offset,duration);}catch(e){remove(v,true);throw e;}
   return {ok:true,kind,duration,offset,gain,loop};
  }catch(_){return {ok:false,reason:'decode-or-playback'};}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAll('hidden');});
 window.addEventListener('pagehide',()=>stopAll('pagehide'));
 return Object.freeze({unlock,prepare,play,stopAll,configure,get status(){return {state:ctx?.state||'uninitialized',enabled,volume,active:voices.size,cached:[...cache.keys()]};}});
})();


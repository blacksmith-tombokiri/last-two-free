const LTMotion=(()=>{
 const base=Object.freeze({draw:70,discard:140,call:180,kan:180,riichi:180,win:250,fall:250,settlement:300});
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let active=null;
 function duration(kind,context='live'){
  if(!Object.hasOwn(base,kind))throw Error('unknown motion kind');
  if(!$('optMotion').checked||document.hidden||reduced.matches||typeof Element.prototype.animate!=='function')return 0;
  const factor=context==='replay'?1/(Number($('replaySpeed').value)||1):+$('liveSpeed').value<=40?.4:+$('liveSpeed').value>=450?1.5:1;
  return Math.max(1,Math.round(base[kind]*factor));
 }
 function signal(kind,phase,context,ms,reason){document.dispatchEvent(new CustomEvent('lt:motion',{detail:Object.freeze({kind,phase,context,duration:ms,reason})}));}
 function cancel(reason='cancel'){if(active)active.finish(reason);}
 function run(kind,prepare,context='live'){
  cancel('superseded');const ms=duration(kind,context);if(!ms)return Promise.resolve({elapsed:0,reason:'disabled'});
  const cleanups=[];let animations=[],watchdog=null,done=false,started=false;const t=performance.now();
  return new Promise(resolve=>{
   const job={finish(reason){if(done)return;done=true;clearTimeout(watchdog);if(active===job)active=null;for(const animation of animations){try{animation.cancel();}catch{}}for(const f of cleanups.reverse()){try{f();}catch(e){console.warn('motion cleanup',e);}}if(started)signal(kind,reason==='finished'?'end':'cancel',context,ms,reason);resolve({elapsed:Math.max(0,performance.now()-t),reason});}};
   active=job;
   try{const spec=prepare(f=>cleanups.push(f));if(!spec){job.finish('no-target');return;}
    for(const effect of spec.effects||[spec])animations.push(effect.element.animate(effect.frames,{duration:ms,easing:effect.easing||'ease-out'}));
    if(!animations.length){job.finish('no-target');return;}
    started=true;watchdog=setTimeout(()=>job.finish('timeout'),ms+120);
    Promise.all(animations.map(a=>a.finished)).then(()=>job.finish('finished'),()=>job.finish('interrupted'));
    signal(kind,'start',context,ms,'start');
   }catch(e){console.warn('motion skipped',e);job.finish('error');}
  });
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel('hidden');});
 reduced.addEventListener?.('change',e=>{if(e.matches)cancel('reduced-motion');});
 window.addEventListener('pagehide',()=>cancel('pagehide'));
 window.addEventListener('resize',()=>cancel('resize'));
 return Object.freeze({duration,run,cancel,get active(){return !!active;}});
})();

// 0.10.6.1: sound-only controller. Original OGG bytes, no network requests.
// Public API: unlock() inside a trusted gesture; play(kind) is non-blocking
// for callers; stopAll() invalidates pending requests as well as active voices.

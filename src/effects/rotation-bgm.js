// Common menu and RM audio. A single media element; no dependency on the game RNG or scoring.
const LTRotationBGM=(()=>{
 const tracks=Object.freeze({opening:'__LT_ASSET_48__',katana:'__LT_ASSET_49__',musmus:'__LT_ASSET_50__',routine:'__LT_ASSET_51__',final:'__LT_ASSET_52__'});
 const names=['katana','musmus','routine','final'];
 // Session ID is independent of wall seeds; restore the same playlist without save migration.
 function order(id){let h=2166136261;for(const c of String(id)){h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;}let n=h%24;const a=names.slice(),out=[];while(a.length>1){const i=n%a.length;n=Math.floor(n/a.length);out.push(a.splice(i,1)[0]);}return [...out,...a];}
 function trackFor(id,n,finished=false){return finished?'opening':n>=1&&n<=4?order(id)[n-1]:null;}
 const media=new Audio();media.loop=true;media.preload='none';let desired=null,loaded=null,enabled=true,volume=40,waiting=false,epoch=0,pending=false,problem='',suspended=false;
 function release(){epoch++;pending=false;waiting=false;media.pause();if(loaded){media.removeAttribute('src');media.load();}loaded=null;}
 function tryPlay(){if(suspended||!desired||!enabled||!volume||!LTAudioMix.status.bgm||document.hidden||pending||(!media.paused&&loaded===desired))return;const token=epoch;pending=true;waiting=false;try{Promise.resolve(media.play()).then(()=>{if(token===epoch){pending=false;problem='';}},e=>{if(token===epoch){pending=false;waiting=e?.name==='NotAllowedError';problem=waiting?'音声開始には画面操作が必要です。':'BGMを再生できません。';}});}catch(_){pending=false;problem='BGMを再生できません。';}}
 function sync(retry=false){if(!enabled||!volume||!desired||!LTAudioMix.status.bgm){release();return;}if(document.hidden||suspended){epoch++;pending=false;media.pause();return;}if(loaded!==desired){release();media.src=tracks[desired];loaded=desired;problem='';tryPlay();}else if(retry)tryPlay();}
 function select(key){if(key!==null&&!Object.hasOwn(tracks,key))throw Error('RM BGM track');if(desired===key)return;desired=key;sync();}
 function configure(on,v){enabled=!!on;volume=Math.max(0,Math.min(100,Number(v)||0));LTAudioMix.configure('bgm',enabled,volume);sync(true);}
 function suspend(v){suspended=!!v;sync(true);}
 function stop(){desired=null;suspended=false;release();problem='';}
 document.addEventListener('visibilitychange',()=>sync(true));window.addEventListener('pagehide',stop);
 document.addEventListener('click',()=>{if(waiting)tryPlay();});document.addEventListener('keydown',()=>{if(waiting)tryPlay();});
 LTAudioMix.register('bgm',value=>{try{if(value===0){media.muted=true;return true;}media.volume=value;if(Math.abs(media.volume-value)>1e-6)throw Error('volume unavailable');media.muted=value===0;return true;}catch(_){media.muted=true;media.pause();problem='BGM音量制御に非対応です。';return false;}});
 return Object.freeze({order,trackFor,select,configure,suspend,stop,get status(){return {effectiveVolume:LTAudioMix.status.bgm*100,desired,loaded,enabled,volume,suspended,paused:media.paused,waiting,problem,loop:media.loop,currentTime:media.currentTime,duration:Number.isFinite(media.duration)?media.duration:null};}});
})();

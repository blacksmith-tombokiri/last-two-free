// PA-09.6.4: optional, versioned, browser-local consent. Independent of game saves and Terms.
const LTAnalyticsConsent=(()=>{
 'use strict';
 const KEY='last-two.analytics.consent.v1', ID='last-two.analytics.distinct.v1';
 const DENIED='v1:off';
 const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
 const official=l=>l?.origin==='https://blacksmith-tombokiri.github.io'&&['/last-two-free/','/last-two-free/index.html'].includes(l.pathname);
 function create({enabled=false,revision='preview-1-1',projectToken='',appVersion='',getStorage=()=>globalThis.localStorage,
  getLocation=()=>globalThis.location,termsAccepted=()=>false,uuid=()=>globalThis.crypto.randomUUID(),width=()=>globalThis.innerWidth,
  createTransport=options=>LTAnalyticsCore.create(options),createEvents=options=>LTAnalyticsEvents.create(options)}={}){
  const PREFIX=revision+':on:';
  const granted=v=>typeof v==='string'&&v.startsWith(PREFIX)&&UUID.test(v.slice(PREFIX.length));
  const canSend=enabled===true&&typeof revision==='string'&&/^[a-z0-9-]+$/.test(revision)&&!revision.startsWith('preview-');
  let active=null, blocked=false, issue='';
  const available=()=>{try{return official(getLocation());}catch(_){return false;}};
  const read=()=>getStorage().getItem(KEY);
  function put(value){const s=getStorage();s.setItem(KEY,value);return s.getItem(KEY)===value;}
  function clearId(){try{const s=getStorage();s.removeItem(ID);return s.getItem(ID)===null;}catch(_){return false;}}
  function stop(){const old=active;active=null;if(old)try{old.transport.revoke({removeIdentity:false});}catch(_){}}
  function termsOK(){try{return termsAccepted()===true;}catch(_){return false;}}
  function matches(epoch){try{return !blocked&&available()&&termsOK()&&read()===epoch;}catch(_){return false;}}
  function sync(){
   if(!available()){stop();return 'unavailable';}
   let raw;try{raw=read();}catch(_){stop();return 'error';}
   if(blocked){stop();return 'error';}
   if(canSend&&!termsOK()){stop();return 'terms';}
   if(active&&active.epoch!==raw)stop();
   if(!granted(raw))return raw===DENIED?'off':'unset';
   if(canSend&&!active){
    try{
     const hasConsent=()=>matches(raw);
     const transport=createTransport({enabled:true,projectToken,appVersion,hasConsent,getStorage,getLocation});
     const events=createEvents({enabled:hasConsent,capture:transport.capture});
     active={epoch:raw,transport,events};
     events.open(width());
    }catch(_){stop();return 'error';}
   }
   return 'on';
  }
  function deny(){
   // Persist denial before revocation. Fallback to removing consent if a write fails.
   let saved=false;
   try{saved=put(DENIED);}catch(_){}
   if(!saved)try{const s=getStorage();s.removeItem(KEY);saved=s.getItem(KEY)===null;}catch(_){}
   blocked=!saved;stop();
   const removed=clearId();
   issue=!saved?'deny-storage':!removed?'identity-storage':'';
   return saved&&removed;
  }
  function choose(on){
   if(!available())return false;
   if(on!==true)return deny();
   if(canSend&&!termsOK())return false;
   if(!blocked&&sync()==='on')return true;
   // Clean up any old ID before a new grant; never revive an old transport.
   stop();blocked=true;issue='';
   if(!clearId()){issue='identity-storage';return false;}
   try{
    const nonce=uuid();
    if(typeof nonce!=='string'||!UUID.test(nonce)||!put(PREFIX+nonce))throw Error('consent storage');
    blocked=false;sync();return true;
   }catch(_){deny();issue='grant-storage';blocked=true;return false;}
  }
  // Every hook re-reads authoritative storage, including while storage events are delayed.
  // Each epoch has a fresh facade. No pre-consent or previous-epoch match is replayed.
  const hooks={};
  for(const name of ['start','complete','abandon','rotation','rotationComplete','open','menu','replay','share','career','setting']){
   hooks[name]=(...args)=>{try{sync();active?.events[name](...args);}catch(_){}};
  }
  function status(){const state=sync();return {state,issue,enabled:canSend};}
  return Object.freeze({choose,status,sync,hooks:Object.freeze(hooks)});
 }
 return Object.freeze({create,key:KEY});
})();
// Transport activation requires subsequent disclosure review and explicit configuration.
const LTConsent=LTAnalyticsConsent.create({termsAccepted:()=>globalThis.localStorage.getItem('last-two.terms.accepted')==='1.1'});
const LTAnalytics=LTConsent.hooks;

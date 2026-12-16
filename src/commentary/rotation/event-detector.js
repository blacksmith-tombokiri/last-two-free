// Public meld notation only. Same representation as table animation; no CPU state.
const LTRotationCommentaryEvents=(()=>{
 function meldKind(m){const a=String(m??'').slice(1).match(/\d[+=-]?/g)||[];if(a.length===4){if(!a.some(t=>/[+=-]/.test(t)))return 'ankan';return /\d{3}[+=-]\d$/.test(m)?'kakan':'daiminkan';}if(a.length===3)return new Set(a.map(t=>+t[0]||5)).size===1?'pon':'chi';return null;}
 function calls(old,f){if(!old)return [];const out=[];for(const p of f.players){const prev=old.players.find(x=>x.id===p.id);if(!prev||!Array.isArray(p.melds)||!Array.isArray(prev.melds))continue;for(let i=0;i<p.melds.length;i++){const m=p.melds[i];if(m===prev.melds[i])continue;const kind=meldKind(m);if(kind)out.push({id:p.id,kind,m,index:i,count:p.melds.filter(x=>meldKind(x)!=='ankan').length,riichi:p.riichi});}}if(!out.length&&f.event&&f.event!==old.event&&(!old.event||JSON.stringify(f.event)!==JSON.stringify(old.event))&&!f.players.some(p=>Array.isArray(p.melds))){out.push({...f.event,kind:meldKind(f.event.m)||f.event.kind,index:f.serial});}return out;}
 function level(w){if(w.yakuman)return '役満';if(w.limit)return w.limit;return '';}
 function roundName(f){return `${['東','南','西','北'][f.wind]??''}${f.round}局`;}
 return Object.freeze({meldKind,calls,level,roundName});
})();

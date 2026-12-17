// PA-09.6.3: explicit UI lifecycle hooks, no game dependencies or raw payloads.
const LTAnalyticsEvents = (() => {
 'use strict';
 function create({enabled=()=>false,capture=()=>false,uuid=()=>globalThis.crypto.randomUUID(),now=()=>Date.now()}={}){
  let games=new WeakMap(), rotations=new WeakMap(), opened=false;
  const active=()=>{try{return enabled()===true;}catch(_){return false;}};
  function safe(fn){try{if(active())fn();}catch(_){}}
  function emit(event,properties={}){
   if(!active())return;
   try{Promise.resolve(capture(event,properties)).catch(()=>{});}catch(_){}
  }
  function activity(){
   const id=uuid();
   if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))throw Error('analytics UUID');
   return {id,started:now(),done:false};
  }
  function rules(s){
   const p={rule_type:s.rule,starting_points:s.origin};
   if(s.rule==='network')p.uma=s.network.uma;
   return p;
  }
  function duration(a){
   const seconds=Math.round((now()-a.started)/5000)*5;
   return Number.isInteger(seconds)&&seconds>=0&&seconds<=86400?{duration_sec:seconds}:{};
  }
  function start(g,eligible=true){
   safe(()=>{if(eligible!==true||games.has(g))return;
    const kind=g.ltRotation?'rotation':g.ltMode?.kind??(g.s.miracle?'miracle':'free');
    const a={...activity(),kind,rule:rules(g.s)};
    if(kind==='training')a.training={training_theme:g.ltMode.theme,training_tier:g.ltMode.tier};
    games.set(g,a);
    emit('game_start',{game_mode:kind,...a.rule,activity_id:a.id});
    if(a.training)emit('training_start',{...a.training,...a.rule,activity_id:a.id});
   });
  }
  function complete(g,s){
   safe(()=>{const a=games.get(g);if(!a||a.done||!s?.final)return;
    a.done=true;
    const rank=s.final.rank[g.id],hands=g.final?.log?.length;
    const p={...duration(a),activity_id:a.id};
    if(Number.isInteger(rank)&&rank>=1&&rank<=4)p.finish_rank=rank;
    if(Number.isInteger(hands)&&hands>=0&&hands<=512)p.hands_played=hands;
    emit('game_complete',{game_mode:a.kind,...a.rule,...p});
    if(a.training)emit('training_complete',{...a.training,...p});
   });
  }
  function abandon(g,s){
   safe(()=>{const a=games.get(g);if(!a||a.done||!s||s.final)return;
    a.done=true;emit('game_abandon',{game_mode:a.kind,...duration(a),activity_id:a.id});
   });
  }
  function rotation(s,resumed=false){
   safe(()=>{if(rotations.has(s)||s.completedCount===4)return;
    const a={...activity(),resumed,format:s.plan.format,rule:rules(s.plan.scenario)};
    rotations.set(s,a);
    emit(resumed?'rotation_resume':'rotation_start',{match_format:a.format,...a.rule,activity_id:a.id,...(resumed?{matches_completed:s.completedCount}:{})});
   });
  }
  function rotationComplete(s){
   safe(()=>{const a=rotations.get(s);if(!a||a.done||s.completedCount!==4)return;
    a.done=true;const rank=s.standings.ranksByPlayer.YOU;
    emit('rotation_complete',{match_format:a.format,...a.rule,matches_completed:4,activity_id:a.id,...(!a.resumed?duration(a):{}),...(Number.isInteger(rank)&&rank>=1&&rank<=4?{finish_rank:rank}:{})});
   });
  }
  function open(width){safe(()=>{if(opened)return;opened=true;
    const p=Number.isFinite(width)?{viewport_category:width<600?'compact':width<1000?'medium':'wide'}:{};
    emit('app_open',p);
   });}
  function menu(key){safe(()=>{if(['free','random','training','rotation','share','replay','options','help'].includes(key)){emit('menu_select',{menu:key});if(key==='help')emit('help_view');}});}
  function replay(){emit('replay_open');}
  function share(action){safe(()=>{if(['copy','import','export'].includes(action))emit('share_use',{share_action:action});});}
  function career(){emit('career_view');}
  function setting(name){safe(()=>{if(['discard','speed','standings','conditions','reveal','discards','motion','se','seVolume','bgm','bgmVolume','commentary'].includes(name))emit('settings_change',{setting:name});});}
  // Consent manager must reset on withdrawal or a new consent epoch.
  function reset(){games=new WeakMap();rotations=new WeakMap();opened=false;}
  return Object.freeze({start,complete,abandon,rotation,rotationComplete,open,menu,replay,share,career,setting,reset});
 }
 return Object.freeze({create});
})();
// Deliberately inert until PA-09.6.4/5/6. No token, no storage or network.
const LTAnalyticsTransport = LTAnalyticsCore.create();
const LTAnalytics = LTAnalyticsEvents.create({enabled:()=>false,capture:LTAnalyticsTransport.capture});

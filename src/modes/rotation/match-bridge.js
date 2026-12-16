// P1 developer-only bridge. No menu registration until the dedicated CPU/UI exist.
const LTRotationBridge=(()=>{
 'use strict';
 const C=LTRotation;
 class MatchBridge{
  #session;#F;#active=null;#allowStub;#closed=false;
  constructor(session,F,{allowDevelopmentFinalStub=false}={}){C.assert(session instanceof LTRotationSession.Session&&typeof F==='function','bridge設定不正');this.#session=session;this.#F=F;this.#allowStub=allowDevelopmentFinalStub===true;}
  get hasActiveMatch(){return this.#active!==null;}
  get liveGame(){return this.#active?.f??null;}
  startNext(){C.assert(!this.#closed&&!this.#active,'対局開始済み/終了済み');const {token,match,seed}=this.#session.begin();try{const stub=match.number===4&&this.#allowStub,rm=match.number===4&&!stub;const totals=this.#session.standings.totals10ByPlayer;const f=new this.#F(match.scenario,match.humanSeat,{seed,cpuPolicy:rm?match.cpuPolicy:'condition-v16',...(rm?{cumulative10:match.playerByEngineId.map(p=>totals[p])}:{}),playerNames:match.playerNames,thoughtLog:false});this.#active={token,f};return {token,state:f.state(),actualCpuPolicy:f.cpuPolicy,developmentFinalStub:stub};}catch(e){this.#session.abort(token);throw e;}}
  advance(token,serial,index){C.assert(this.#active&&C.same(token,this.#active.token),'古い対局操作');const {f}=this.#active;try{const state=f.advance(serial,index);if(!state.final)return {state,committed:false};const result=this.#session.commit(token,f.record(),state.final,LTRotationReplay.capture(f,this.#session.plan,this.#session.schedule[token.matchNo-1],this.#session.standings.totals10ByPlayer));this.#active=null;return {state,committed:true,result};}catch(e){if(f.invalid||f.final){this.#session.abort(token);this.#active=null;}throw e;}}
  abort(token){C.assert(this.#active&&C.same(token,this.#active.token),'古い対局中断');this.#session.abort(token);this.#active=null;}
  close(){if(this.#active)this.abort(this.#active.token);this.#closed=true;}
 }
 return Object.freeze({MatchBridge});
})();

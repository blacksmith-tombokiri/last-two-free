const LTRotationSession=(()=>{
 'use strict';
 const C=LTRotation,S=LTRotationScenario,T=LTRotationStandings;
 function random32(){return crypto.getRandomValues(new Uint32Array(1))[0];}
 function newId(){return Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('');}
 function makeSeeds(random=random32){const out=[];for(let i=0;i<128&&out.length<4;i++){const n=random();C.assert(C.seed(n),'seed不正');if(!out.includes(n))out.push(n);}C.assert(out.length===4,'独立seed生成失敗');return out;}
 class Session{
  #plan;#schedule;#seeds;#id;#results=[];#phase='READY';#token=null;#generation=0;#replays=[];#startedAt;#completedAt=null;#source;#displayName;#cpuVersion;
  constructor(plan,{seeds=makeSeeds(),sessionId=newId(),startedAt=new Date().toISOString(),source="new",displayName="プレイヤー",cpuVersion=LTRotationReplay.cpuVersion}={}){
   this.#plan=S.validate(plan);this.#cpuVersion=cpuVersion;this.#schedule=S.schedule(this.#plan,LTRotationReplay.policyForVersion(cpuVersion));C.assert(Array.isArray(seeds)&&seeds.length===4&&seeds.every(C.seed)&&new Set(seeds).size===4,'seed4個が必要');C.assert(typeof sessionId==='string'&&sessionId.length>0&&sessionId.length<=128,'sessionId不正');this.#seeds=C.freeze([...seeds]);this.#id=sessionId;C.assert(typeof startedAt==='string'&&Number.isFinite(Date.parse(startedAt)),'開始日時不正');this.#startedAt=startedAt;C.assert(["new","rematch","code","unknown"].includes(source),"source不正");this.#source=source;this.#displayName=LTRotationCommentary.cleanName(displayName);
  }
  get displayName(){return this.#displayName;} get source(){return this.#source;} get completedAt(){return this.#completedAt;} get id(){return this.#id;} get plan(){return this.#plan;} get schedule(){return this.#schedule;} get phase(){return this.#phase;} get completedCount(){return this.#results.length;} get nextMatch(){return this.completedCount===4?null:this.completedCount+1;}
  get standings(){return T.summarize(this.#results);} get results(){return Object.freeze([...this.#results]);}
  replayAt(n){return this.#replays[n-1]??null;}
  snapshot(){const body=C.copy({format:'LAST-TWO-RM-save',version:1,cpuVersion:this.#cpuVersion,sessionId:this.id,plan:this.plan,seeds:this.#seeds,startedAt:this.#startedAt,source:this.#source,displayName:this.#displayName,completedAt:this.#completedAt,completedCount:this.completedCount,matches:this.#results.map((r,i)=>({record:r.record,replay:this.#replays[i]}))});return {...body,checksum:signature(body)};}
  static restore(data){const sess=new Session(data.plan,{seeds:data.seeds,sessionId:data.sessionId,startedAt:data.startedAt,source:data.source??"unknown",displayName:data.displayName??"プレイヤー",cpuVersion:data.cpuVersion});C.assert(data.completedCount===data.matches.length&&data.completedCount>=0&&data.completedCount<=4,'完了数不正');for(const item of data.matches){const {token,match,seed}=sess.begin();LTRotationReplay.validate(item.replay,item.record,sess.plan,match.number,sess.standings.totals10ByPlayer,seed);C.assert(item.replay.cpuPolicy===match.cpuPolicy,"セーブCPU版不一致");sess.commit(token,item.record,item.replay.checkpoint.final,item.replay);}C.assert(data.completedCount===4?typeof data.completedAt==='string'&&Number.isFinite(Date.parse(data.completedAt))&&Date.parse(data.completedAt)>=Date.parse(data.startedAt):data.completedAt===null,'完了日時不正');sess.#completedAt=data.completedAt;return sess;}
  begin(){C.assert(['READY','INTERIM'].includes(this.#phase)&&this.nextMatch!==null,'開始できない状態');const n=this.nextMatch;this.#token=C.freeze({sessionId:this.id,matchNo:n,generation:++this.#generation});this.#phase='PLAYING';return C.freeze({token:this.#token,match:this.#schedule[n-1],seed:this.#seeds[n-1]});}
  commit(token,record,final,replay=null){
   C.assert(token?.sessionId===this.id&&Number.isInteger(token.matchNo)&&token.matchNo>=1&&token.matchNo<=4,'別セットまたは戦番号不正');
   const old=this.#results[token.matchNo-1];
   if(old){C.assert(C.same(record,old.record)&&C.same(final,{scores:old.record.defen,rank:old.record.rank,point:old.record.point}),'確定済み成績との不一致');return old;}
   C.assert(this.#phase==='PLAYING'&&C.same(token,this.#token)&&token.matchNo===this.nextMatch,'古い対局または進行状態不正');
   const r=T.result(this.#schedule[token.matchNo-1],record,final);this.#results.push(r);this.#replays.push(replay?C.freeze(C.copy(replay)):null);this.#token=null;this.#phase=this.completedCount===4?'FINAL':'INTERIM';if(this.#phase==='FINAL')this.#completedAt=new Date().toISOString();return r;
  }
  abort(token){C.assert(this.#phase==='PLAYING'&&C.same(token,this.#token),'中断対象不一致');this.#token=null;this.#phase='READY';}
 }
 return Object.freeze({Session,makeSeeds});
})();

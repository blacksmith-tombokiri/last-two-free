const REPLAY_VERSION='0.04.5',REPLAY_ALGORITHM='mulberry32-wall-v1';
function replayMetadata(f){if(f.seed===undefined)throw Error('シード付き対局のみ再現可能です');if(f.invalid)throw Error('無効試合は診断ログを保存してください');return {version:REPLAY_VERSION,algorithm:REPLAY_ALGORITHM,core:'1.4.1',ai:'1.3.0',scenario:f.s,seat:f.startSeat,seed:f.seed,...(f.ltMode?{mode:f.ltMode}:{}),...(f.cpuPolicy!=='basic'?{cpuPolicy:f.cpuPolicy}:{}),initial:f.initialSignature,actions:f.trace.slice(),checkpoint:f.state(),logSignature:signature(f.g._paipu.log)};}
function exportThoughtLog(f){if(!f?.final||!f.thoughtLog)throw Error('思考ログは記録を有効にした完了対局のみ保存できます');return {schema:'lt-thought-v1',version:'0.08.1',cpuPolicy:f.cpuPolicy??'basic',core:'1.4.1',ai:'1.3.0',seed:f.seed??null,scenario:f.s,seat:f.startSeat,final:f.state().final,decisions:f.thoughtLog,paipu:f.record()};}
function exportReplay(f){const meta=replayMetadata(f);return f.final?{...f.record(),ltReplay:meta}:{ltReplay:meta};}
async function restoreReplay(F,data,progress=()=>{},settings={}){
 const r=data?.ltReplay;if(!r||r.version!==REPLAY_VERSION||r.algorithm!==REPLAY_ALGORITHM||r.core!=='1.4.1'||r.ai!=='1.3.0')throw Error('このバージョンの再現用JSONではありません（旧牌譜は閲覧のみ可能）');
 if(!Array.isArray(r.actions)||r.actions.length>50000||!r.checkpoint||typeof r.initial!=='string'||!Number.isInteger(r.seed)||r.seed<0||r.seed>4294967295||!Number.isInteger(r.seat)||r.seat<0||r.seat>3)throw Error('再現データ形式不正');
 const f=new F(r.scenario,r.seat,{seed:r.seed,thoughtLog:!!settings.thoughtLog,cpuPolicy:r.cpuPolicy??'basic'});if(f.initialSignature!==r.initial)throw Error('開始状態不一致');if(r.mode)f.ltMode=validateModeMeta(r.mode,f.s);else if(f.s.miracle)f.ltMode={kind:'miracle'};
 for(let i=0;i<r.actions.length;i++){
  const a=r.actions[i],s=f.state();if(!a||s.final||s.serial!==a.serial||s.phase!==a.phase)throw Error('再現不一致：操作 '+(i+1)+' の状態');
  let ix=null;if(a.reply!==null){ix=f.options.findIndex(o=>JSON.stringify(o.reply)===JSON.stringify(a.reply));if(ix<0)throw Error('再現不一致：操作 '+(i+1)+' の選択肢');}else if(f.options.length)throw Error('再現不一致：操作 '+(i+1)+' の応答不足');
  const next=f.advance(s.serial,ix);if(signature(next)!==a.after)throw Error('再現不一致：操作 '+(i+1)+' の結果');
  if(i%32===31){progress(i+1,r.actions.length);await new Promise(resolve=>setTimeout(resolve,0));}
 }
 if(JSON.stringify(f.state())!==JSON.stringify(r.checkpoint)||signature(f.g._paipu.log)!==r.logSignature)throw Error('再現不一致：最終チェックポイント');
 if(f.final){const {ltReplay,...record}=data;if(JSON.stringify(f.record())!==JSON.stringify(record))throw Error('再現不一致：終局牌譜');}else if(data.log)throw Error('未完了データに終局牌譜が存在');return f;
}
// Shared records are untrusted data. Reject inconsistent shapes/totals before opening the viewer.
// This checks structural integrity, not a cryptographic proof of a real match.
function readPaipu(data){
 const int=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi,arr4=x=>Array.isArray(x)&&x.length===4,
  text=(x,max=200)=>typeof x==='string'&&x.length<=max,points=x=>arr4(x)&&x.every(n=>int(n,-4000000,4000000)),sum=x=>x.reduce((a,b)=>a+b,0),
  face=x=>typeof x==='string'&&/^(?:[mps][0-9]|z[1-7])$/.test(x),hand=x=>typeof x==='string'&&x.length<=120&&/^[mpsz0-9_,+*=\-]*$/.test(x),
  meldCode=x=>typeof x==='string'&&/^[mps][0-9+\-=]{3,8}$|^z[1-7+\-=]{3,8}$/.test(x),
  seat=x=>int(x,0,3),obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 if(!obj(data)||!Array.isArray(data.log)||!data.log.length||data.log.length>1000||!seat(data.qijia)||!arr4(data.player)||!data.player.every(x=>text(x))||!text(data.title,500))throw Error('牌譜形式不正');
 let n=0,total=null;
 for(const h of data.log){
  const q=h?.[0]?.qipai;
  if(!Array.isArray(h)||h.length<2||!obj(q)||!int(q.zhuangfeng,0,3)||!seat(q.jushu)||!int(q.changbang,0,10000)||!int(q.lizhibang,0,10000)||!points(q.defen)||!arr4(q.shoupai)||!q.shoupai.every(x=>hand(x)&&x.length>0)||!face(q.baopai))throw Error('配牌データ不正');
  const t=sum(q.defen)+q.lizhibang*1000;if(![100000,120000].includes(t)||total!==null&&t!==total)throw Error('牌譜の点数総額不正');total=t;
  for(let i=0;i<h.length;i++){const e=h[i];if(++n>100000||!obj(e)||Object.keys(e).length!==1)throw Error('未対応の牌譜イベント');const k=Object.keys(e)[0],v=e[k];if(!obj(v))throw Error('牌譜イベント形式不正');
   if(k==='qipai'){if(i!==0)throw Error('局中の配牌イベント不正');continue;}
   if(k==='zimo'||k==='gangzimo'){if(!seat(v.l)||!face(v.p))throw Error('ツモデータ不正');}
   else if(k==='dapai'){if(!seat(v.l)||typeof v.p!=='string'||! /^(?:[mps][0-9]|z[1-7])_?\*?$/.test(v.p))throw Error('打牌データ不正');}
   else if(k==='fulou'||k==='gang'){if(!seat(v.l)||!meldCode(v.m))throw Error('副露・槓データ不正');}
   else if(k==='kaigang'){if(!face(v.baopai))throw Error('槓ドラデータ不正');}
   else if(k==='hule'){if(!seat(v.l)||v.baojia!=null&&!seat(v.baojia)||!hand(v.shoupai)||!v.shoupai||!int(v.defen,0,4000000)||!points(v.fenpei)||!Array.isArray(v.hupai)||!v.hupai.every(y=>obj(y)&&text(y.name))||v.fubaopai!=null&&(!Array.isArray(v.fubaopai)||!v.fubaopai.every(face)))throw Error('和了データ不正');if(i<h.length-1&&!h[i+1]?.hule)throw Error('和了後のイベント不正');}
   else if(k==='pingju'){if(!text(v.name)||!arr4(v.shoupai)||!v.shoupai.every(hand)||!points(v.fenpei)||sum(v.fenpei)!==0||i!==h.length-1)throw Error('流局データ不正');}
   else throw Error('未対応の牌譜イベント');
  }
 }
 if(!points(data.defen)||sum(data.defen)!==total||!arr4(data.rank)||!data.rank.every(x=>int(x,1,4))||!arr4(data.point)||!data.point.every(x=>(typeof x==='number'||typeof x==='string'&&/^-?\d+(?:\.\d+)?$/.test(x))&&Number.isFinite(Number(x)))||Math.abs(sum(data.point.map(Number)))>1e-6)throw Error('最終成績データ不正');
 return data;
}
function paipuFrame(M,p,h,i){const log=p.log[h];if(!log||!Number.isInteger(i)||i<0||i>=log.length)throw Error('牌譜位置不正');const b=new M.Board({title:p.title,player:p.player,qijia:p.qijia});for(let j=0;j<=i;j++){const e=log[j],k=Object.keys(e)[0];if(k==='gangzimo')b.zimo(e[k]);else b[k](e[k]);}if(i===log.length-1&&b._fenpei)b.last();return {board:b,event:log[i],settled:i===log.length-1&&!!b._fenpei};}

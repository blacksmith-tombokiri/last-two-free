// Stage 4 live verification. This only exercises the real adapter after init();
// no substitute engine or fabricated results are used by the distributed HTML.
function verificationCases(){
 const a=[];
 for(const rule of ['network','m-league'])for(const round of [3,4])for(let i=0;i<2;i++){
  const seat=(round-3)*2+i;
  const scenario=i===0?{rule,round,scores:[32000,28000,24000,16000]}:{rule,round,scores:[26000,25000,24000,24000],kyotaku:1,honba:1,qijia:2};
  a.push({scenario,seat});
 }
 return a;
}
function verificationChoice(choices){
 for(const kind of ['win','continue','tenpai','riichi','discard','pass']){const c=choices.find(x=>x.kind===kind);if(c)return c.index;}
 return choices[0]?.index??null;
}
function verifyAssert(ok,msg){if(!ok)throw Error(msg);}
async function verifyCase(F,c,onProgress=()=>{}){
 const f=new F(c.scenario,c.seat);let s=f.state(),n=0,actions={},seen=new Set();
 const origin=c.scenario.origin??25000;
 while(!s.final){
  if(++n>20000)throw Error('検証用ステップ上限（対局ルールの上限ではありません）');
  verifyAssert(s.players.reduce((sum,p)=>sum+p.score,0)+s.kyotaku*1000===origin*4,'進行中の点数収支不整合');
  seen.add(s.phase);const index=verificationChoice(s.choices);
  const selected=s.choices.find(x=>x.index===index);if(selected)actions[selected.kind]=(actions[selected.kind]||0)+1;
  const prior=s.serial;s=f.advance(s.serial,index);verifyAssert(s.serial>prior,'操作番号が更新されない');
  if(n%32===0){onProgress(n);await new Promise(r=>setTimeout(r,0));}
 }
 const record=f.record(),first=record.log?.[0]?.[0]?.qipai;
 verifyAssert(first?.zhuangfeng===1&&first.jushu===c.scenario.round-1,'開始局が不一致');
 verifyAssert(first.defen?.every((v,i)=>v===c.scenario.scores[i])&&first.defen.length===4,'開始持ち点が不一致');
 verifyAssert(first.changbang===(c.scenario.honba??0)&&first.lizhibang===(c.scenario.kyotaku??0),'開始本場・供託が不一致');
 verifyAssert(s.final.scores.length===4&&s.final.scores.reduce((a,b)=>a+b,0)===origin*4,'終局点数収支不整合');
 verifyAssert(s.final.rank.length===4&&s.final.rank.every(x=>Number.isInteger(x)&&x>=1&&x<=4),'順位形式不正');
 verifyAssert(s.final.point.length===4&&s.final.point.every(x=>Number.isFinite(Number(x)))&&Math.abs(s.final.point.reduce((a,b)=>a+Number(b),0))<1e-7,'終局ポイント収支不整合');
 verifyAssert(record.log.length>0,'牌譜が存在しない');
 return {status:'pass',scenario:c.scenario,seat:c.seat,transitions:n,hands:record.log.length,phases:[...seen],actions,final:s.final,paipu:record};
}
let liveVerification=null;
$('verifyReport').onclick=()=>{if(liveVerification)saveJSON(liveVerification,'LAST-TWO-v0.04.5-live-verification.json');};
$('verifyRun').onclick=async()=>{
 if(busy)return;busy=true;$('verifyRun').disabled=true;$('verifyReport').hidden=true;message('');
 const status=$('verifyStatus'), cases=verificationCases(), results=[];
 liveVerification={version:'0.04.5',startedAt:new Date().toISOString(),dependencies:{core:'1.4.1',ai:'1.3.0'},status:'running',results};
 try{
  status.textContent='内蔵ライブラリ初期化中…';const F=await init();
  for(let i=0;i<cases.length;i++){
   const c=cases[i], label=`${i+1}/${cases.length} ${c.scenario.rule==='network'?'ネット麻雀':'Mリーグ'} 南${c.scenario.round}局／${winds[c.seat]}席`;
   status.textContent=label+' 検証中';await new Promise(r=>setTimeout(r,0));
   try{results.push(await verifyCase(F,c,n=>{status.textContent=label+'：'+n+'ステップ';}));}
   catch(e){results.push({status:'fail',...c,error:String(e.message||e),diagnostic:e.diagnostic||null,stack:e.stack||null});}
  }
  const pass=results.filter(r=>r.status==='pass').length;liveVerification.status=pass===cases.length?'pass':'fail';
  status.textContent=`実AI検証：${pass}/${cases.length} 合格\n`+results.map(r=>`${r.status==='pass'?'合格':'失敗'}　${r.scenario.rule} 南${r.scenario.round}局 ${winds[r.seat]}席　${r.status==='pass'?r.hands+'局／'+r.transitions+'ステップ':r.error}`).join('\n');
 }catch(e){liveVerification.status='blocked';liveVerification.error=String(e.message||e);status.textContent='検証未実施：内蔵ライブラリ初期化失敗\n'+liveVerification.error;}
 finally{liveVerification.finishedAt=new Date().toISOString();$('verifyReport').hidden=false;$('verifyRun').disabled=false;busy=false;}
};


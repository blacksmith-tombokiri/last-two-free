const LTRotationScenario=(()=>{
 'use strict';
 const C=LTRotation;
 function validate(plan){
  C.assert(plan?.version===1&&Object.hasOwn(C.formats,plan.format)&&C.seat(plan.initialSeatOfYou)&&plan.direction==='east-to-south','計画形式不正');
  const s=localRequire('./rules').normalize(plan.scenario);
  C.assert(!s.miracle&&s.round===C.formats[plan.format],'開始局不正');
  return C.freeze({version:1,format:plan.format,scenario:s,initialSeatOfYou:plan.initialSeatOfYou,direction:'east-to-south'});
 }
 function generate({format='STANDARD',rule='m-league',origin=25000,network={},seat='random',qijia='random',random=Math.random}={}){
  C.assert(Object.hasOwn(C.formats,format),'対局形式不正');
  const x=LTRandomMatch.generate({round:C.formats[format],rule,origin,network,seat,qijia,random});
  return validate({version:1,format,scenario:x.scenario,initialSeatOfYou:x.seat,direction:'east-to-south'});
 }
 function match(plan,number,finalPolicy="rotation-v1"){
  C.assert(["rotation-v1","rotation-v2","rotation-v3.1","rotation-v3.2","rotation-v3.3","rotation-v3.4","rotation-v3.5","rotation-v3.6-balanced","rotation-v3.7-hybrid"].includes(finalPolicy),"ROTATION MATCH CPU不正");
  C.assert(Number.isInteger(number)&&number>=1&&number<=4,'戦番号不正');
  const p=validate(plan),s=p.scenario,playerByStartSeat=Array(4),playerByEngineId=Array(4),engineIdByPlayer={},startSeatByPlayer={};
  C.players.forEach((id,i)=>{const l=(p.initialSeatOfYou+i+number-1)%4,e=(s.qijia+s.round-1+l)%4;playerByStartSeat[l]=id;playerByEngineId[e]=id;engineIdByPlayer[id]=e;startSeatByPlayer[id]=l;});
  return C.freeze({number,scenario:s,playerByStartSeat,playerByEngineId,engineIdByPlayer,startSeatByPlayer,humanSeat:startSeatByPlayer.YOU,playerNames:playerByEngineId.map(id=>C.names[id]),cpuPolicy:number===4?finalPolicy:'condition-v16'});
 }
 function schedule(plan,finalPolicy){return C.freeze([1,2,3,4].map(n=>match(plan,n,finalPolicy)));}
 return Object.freeze({validate,generate,match,schedule});
})();

async function api(url,body){try{
 if(url==='/api/start'){const F=await init();game=new F(body.scenario,body.seat,{seed:body.seed,thoughtLog:body.thoughtLog,cpuPolicy:body.cpuPolicy});if(body.mode)game.ltMode=validateModeMeta(body.mode,game.s);diagnostic=null;return game.state();}
 if(!game)throw Error('対局がありません');
 if(url==='/api/step')return RMUI.active?RMUI.advance(body.serial,body.index):game.advance(body.serial,body.index);
 if(url==='/api/record')return game.seed===undefined?game.record():exportReplay(game);
 throw Error('不明な操作');
 }catch(e){if(e.diagnostic){diagnostic=e.diagnostic;e.invalid=true;$('saveError').hidden=false;}throw e;}}
function saveJSON(data,name,indent=2){const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,indent)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
$('saveError').onclick=()=>{if(diagnostic)saveJSON(diagnostic,'last-two-diagnostic.json');};


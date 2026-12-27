
;(()=>{
 const mq=ltCompact91;
 const screen=el('section');screen.id='result84';screen.hidden=true;
 const play=$('play'),rail=play.querySelector('.action-rail'),dock=$('replayDock');
 const button=(label,run,cls='')=>{const b=el('button',cls,label);b.type='button';b.onclick=run;return b};
 const link=(label,id,cls)=>button(label,()=>$(id).click(),cls);
 let transient=false,showBoard=false,serial,owner;
 const resume=button('結果へ',()=>{showBoard=false;update()});resume.id='resume84';rail.prepend(resume);
 const extra=el('div');extra.id='extra84';
 const reveal=link('手牌公開','revealCpuToggle'),kind=link('ツモ切り','discardKindToggle');
 const detail=button('局結果',()=>{stopPaipu();play.classList.toggle('more84');rail.scrollTop=0});
 extra.append(reveal,kind,link('‹ 戻る','replayExit'),detail);
 dock.append(extra);
 const count=el('b');dock.firstElementChild.append(count);
 const note=el('div');note.id='event84';dock.querySelector('.replay-controls').prepend(note);
 const close=button('‹ 再生画面',()=>play.classList.remove('more84'));close.id='close84';rail.prepend(close);
 const exit=$('replayExit').onclick;
 $('replayExit').onclick=()=>{
  play.classList.remove('more84');
  if(!transient)return exit();
  transient=false;stopPaipu();releaseReplay();$('replayView').hidden=true;
  play.classList.remove('replay-mode','partial84');$('replayRuleNote').hidden=true;
  $('playerAssist').hidden=false;render();
 };
 function review(){
  if(busy||viewing||!game)return;
  const p=structuredClone(game.g._paipu);
  const log=p.log.at(-1);
  if(!log?.length)return;
  delete p.defen;delete p.rank;delete p.point;
  stopPaipu();releaseReplay();transient=true;play.classList.add('partial84');
  try{showPaipu(p,true);seekPaipu(p.log.length-1,0);$('replayExit').textContent='局結果に戻る'}
  catch(e){$('replayExit').click();message(e.message)}
 }
 function update(){
  const final=!$('final').hidden,root=final?$('final'):$('result');
  const visible=mq.matches&&!play.hidden&&!viewing&&!root.hidden&&roundIsOver();
  if(owner!==game||serial!==state?.serial){showBoard=false;owner=game;serial=state?.serial}
  resume.hidden=!visible||!showBoard;
  screen.hidden=!visible||showBoard;
  if(!mq.matches||!viewing)play.classList.remove('more84');
  if(viewing){
   count.textContent=(+$('replayIndex').value+1)+' / '+(+$('replayIndex').max+1);
   note.textContent=$('replayPosition').textContent.split('／')[1]?.trim()||'配牌';
   reveal.setAttribute('aria-pressed',String(replayReveal));kind.setAttribute('aria-pressed',String(replayDiscards));
   detail.textContent=$('replayOutcome').textContent?'局結果':'詳細';
  }
  if(screen.hidden)return;
  document.getElementById('back84')?.remove();const modal=rmFinalDialog.open;
  (modal?rmFinalDialog:play).append(screen);
  const header=el('div','head84'),main=el('div','main84'),foot=el('div','foot84');
  const left=el('div','summary84'),right=el('div','scores84');
  main.append(left,right);screen.replaceChildren(header,main,foot);
  const title=root.querySelector('.rail-kicker')?.textContent||'RESULT';
  header.append(el('strong','',title),el('span','',$('tableRound').textContent+'　'+$('tableSticks').firstChild?.textContent));
  if(!modal)header.append(button('卓を見る',()=>{showBoard=true;update()}));
  else header.append(button('詳細',()=>{screen.hidden=true;const back=button('‹ 総合結果',()=>{back.remove();update()});back.id='back84';rmFinalDialog.prepend(back)}));
  const copy=(target,e)=>{if(!e)return;const c=e.cloneNode(true);c.removeAttribute('id');c.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));target.append(c)};
  if(final){
   const rm=RMUI.active;
   copy(left,root.querySelector('h2'));
   copy(left,root.querySelector('.rm-own-rank,.final-own-rank'));
   if(rm){copy(left,root.querySelector('p'));const next=root.querySelector('h3');if(next){copy(left,next);copy(left,next.nextElementSibling)}}
   else {const me=state.players[state.seat].id;left.append(el('strong','',format(state.final.scores[me])+' 点'),el('p','',state.final.point[me]+' pt'))}
   right.append(el('strong','',rm?'総合順位':'最終順位'));copy(right,root.querySelector('table'));
  }else{
   for(const e of root.children)if(!e.matches('.rail-kicker'))copy(e.matches('.resultbox')?left:right,e);
   foot.append(button('▶ REPLAY',review));
  }
  const pick=$('rmReplayMatch');
  if(pick){const sel=pick.cloneNode(true);sel.removeAttribute('id');sel.onchange=()=>pick.value=sel.value;foot.append(sel)}
  for(const b of $('progressDock').querySelectorAll('button')){
   if(b.hidden)continue;
   const label=b.textContent.replace(/^REPLAY.*/,'▶ REPLAY').replace(/^NEXT MATCH.*/,'次戦へ').replace(/^FINAL MATCH.*/,'最終戦へ').replace(/^RETRY.*/,'再挑戦').replace(/^MENU.*/,'メニュー').replace(/^MAIN MENU/,'メニュー').replace(/^REMATCH.*/,'再挑戦').replace(/^NEW MATCH.*/,'新規対局').replace(/^CAREER STATISTICS.*/,'累積戦績');
   const proxy=button(label,()=>b.click(),b.classList.contains('primary')?'primary':'');proxy.disabled=b.disabled;foot.append(proxy)
  }
 }
 const observer=new MutationObserver(update);
 for(const id of ['final','result','progressDock','replayPosition'])observer.observe($(id),{childList:true,attributes:true,attributeFilter:['hidden']});
 observer.observe(play,{attributes:true,attributeFilter:['hidden']});
 mq.addEventListener('change',update);update()
})();

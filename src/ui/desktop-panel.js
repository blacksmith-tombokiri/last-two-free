
;(()=>{
 const play=$('play'), stage=play.querySelector('.match-stage');
 const side=el('aside');side.id='pc86';side.hidden=true;stage.append(side);
 const title=el('div','title86'),mode=el('span'),tools=el('div','tools86'),nav=el('nav'),body=el('div','body86');
 nav.setAttribute('aria-label','対局情報');side.setAttribute('aria-label','情報パネル');
 title.append(el('strong','','LAST-TWO'),mode);side.append(title,tools,nav,body);
 function button(parent,label,run){
  const b=el('button','',label);b.type='button';b.onclick=run;parent.append(b);return b
 }
 button(tools,'設定',()=>$('liveOptions').click());
 const full=button(tools,'全画面',()=>$('ltFull').click());
 button(tools,'モード選択',()=>$('new').click());
 const cards=[$('playerAssist'),$('rmNavWrap'),$('rmLive'),$('rmCommentary')];
 const slots=cards.map(c=>{const a=document.createComment('original rail');c.before(a);return a});
 let tab=0,wasRM=false;
 function select(i){
  tab=i;side.dataset.tab=i;
  [...nav.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  body.scrollTop=0;
 }
 ;['点差','条件','総合','実況'].forEach((label,i)=>button(nav,label,()=>select(i)));
 const mq=ltCompact91;
 function sync(){
  const enabled=!mq.matches&&!play.hidden&&play.classList.contains('lt82play')&&!play.classList.contains('replay-mode')&&$('result').hidden&&$('final').hidden&&$('progressDock').hidden;
  if(enabled!==play.classList.contains('panel86')){
   play.classList.toggle('panel86',enabled);side.hidden=!enabled;
   if(enabled)body.append(...cards);else cards.forEach((c,i)=>slots[i].after(c));
  }
  if(!enabled)return;
  const rm=play.classList.contains('rm-active');
  if(wasRM!==rm||!nav.firstChild.hasAttribute('aria-pressed'))select($('optStandings').checked?0:1);
  wasRM=rm;
  for(const b of [nav.children[2],nav.children[3]])b.hidden=!rm;
  nav.children[1].title=play.classList.contains('rm-final-live')?'総合条件ナビ':'順位上昇条件ナビ';
  mode.textContent=$('activeMode').textContent.replace(' / STANDARD / ','\n').replace(' / EXPERT / ','\n');
  full.hidden=!document.fullscreenEnabled;full.textContent=document.fullscreenElement?'解除':'全画面';
 }
 const obs=new MutationObserver(sync);
 for(const e of [play,$('result'),$('final'),$('progressDock')])obs.observe(e,{attributes:true,attributeFilter:['class','hidden']});
 obs.observe($('activeMode'),{childList:true});
 mq.addEventListener('change',sync);document.addEventListener('fullscreenchange',sync);sync()
})();

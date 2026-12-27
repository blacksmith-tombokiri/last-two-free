
;(()=>{
 const mq=ltCompact91;
 const form=$('form'),cfg=$('rmConfig'),preview=$('rmPreview'),rot=$('menuRotation');
 const panel=(name)=>el('div','pane87 '+name);
 const left=panel('fields87'),right=panel('scores87'),settings=panel('config87'),actions=panel('launch87');
 const saved=[],extras=[];
 function move(e,to){const slot=document.createComment('87');e.before(slot);saved.push([slot,e]);to.append(e)}
 function updatePreview(){
  if(!mq.matches||preview.hidden||!preview.children.length||preview.querySelector('.schedule87'))return;
  const list=panel('schedule87'),buttons=el('div','go87');
  for(const e of [...preview.children])(e.tagName==='BUTTON'?buttons:list).append(e);
  preview.append(list,buttons);window.scrollTo(0,0)
 }
 function reset(){for(const e of [left,right,settings,actions,preview.firstElementChild])if(e)e.scrollTop=0}
 function sync(){
  if(mq.matches){
   for(const e of [...form.children])if(!e.matches('button'))move(e,e.id==='manualScores'?right:left);
   form.prepend(left,right);
   const career=cfg.firstElementChild,code=cfg.lastElementChild;
   move(rot.querySelector(':scope>p'),settings);
   for(const e of [...cfg.children])if(![career,code,$('rmPersistence'),$('rmGenerate')].includes(e))move(e,settings);
   move($('rmGenerate'),actions);move($('rmPersistence'),actions);move(career,actions);move(code,settings);
   move($('rmStatus').nextElementSibling,settings);
   cfg.append(settings,actions);
   // Only the terms-gated build includes the legal dialog.
   const title=$('ltTermsTitle'),close=$('ltTermsClose');
   if(title&&close){
    const head=el('div','legal87');title.before(head);
    move(title,head);move(close,head);extras.push(head);
   }
   updatePreview();reset()
  }else{
   for(const [slot,e] of saved.splice(0))slot.replaceWith(e);
   for(const e of [left,right,settings,actions,...extras.splice(0)])e.remove();
   for(const e of preview.querySelectorAll('.schedule87,.go87'))e.replaceWith(...e.childNodes)
  }
 }
 new MutationObserver(updatePreview).observe(preview,{childList:true,attributes:true,attributeFilter:['hidden']});
 for(const e of [rot,$('menuGame'),cfg,$('manualScores')])new MutationObserver(()=>{if(mq.matches&&!e.hidden)reset()}).observe(e,{attributes:true,attributeFilter:['hidden']});
 $('playMode').addEventListener('change',reset);
 mq.addEventListener('change',sync);sync()
})();

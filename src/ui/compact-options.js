
;(()=>{
 const mq=ltCompact91;
 const root=$('optionsContent'), modal=$('optionsDialog'), menu=$('menuOptions');
 const groups=[['操作・進行',0],['支援・牌譜',2,3],['サウンド',1,4],['実況・解説',5],['保存・復元',7],['計測・情報',6,8]];
 const sections=[...root.querySelectorAll(':scope > .option-section')];
 const nav=el('nav'),panel=el('div');nav.id='nav85';panel.id='panel85';
 nav.setAttribute('aria-label','設定カテゴリ');panel.tabIndex=0;panel.setAttribute('role','region');
 const help=sections[2].querySelector('p'),old=help.textContent;
 const modes=[...$('discardMode').options],labels=modes.map(o=>o.text);
 const terms=el('button','','利用規約・プライバシー・クレジット');
 terms.type='button';terms.onclick=()=>document.querySelector('[data-lt-terms]').click();
 let active=0;
 function choose(index){
  if(active===2&&index!==2)stopSEPreview('category');
  active=index;
  [...nav.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  sections.forEach((s,i)=>s.hidden=!groups[index].includes(i));
  panel.setAttribute('aria-label',groups[index][0]);panel.scrollTop=0
 }
 groups.forEach(([label],i)=>{
  const b=el('button','',label);b.type='button';b.setAttribute('aria-controls',panel.id);
  b.onclick=()=>choose(i);nav.append(b)
 });
 function sync(){
  if(mq.matches){
   root.append(nav,panel);panel.append(...sections);if($('productVersion'))sections[8].append(terms);
   help.textContent='対局中は「条件」からも切り替えられます。';
   modes[0].text='1タップで打牌';modes[1].text='選択して再タップ';
   choose(active)
  }else if(nav.isConnected){
   terms.remove();nav.remove();panel.remove();root.append(...sections);
   sections.forEach(s=>s.hidden=false);help.textContent=old;modes.forEach((o,i)=>o.text=labels[i])
  }
 }
 mq.addEventListener('change',sync);sync();
 new MutationObserver(()=>{if(mq.matches&&modal.open)choose(0)}).observe(modal,{attributes:true,attributeFilter:['open']});
 new MutationObserver(()=>{if(mq.matches&&!menu.hidden&&root.parentNode===menu)choose(0)}).observe(menu,{attributes:true,attributeFilter:['hidden']});
})();

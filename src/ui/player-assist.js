// Ver.0.08.1 player assist. Reads only public scores; never changes game, choices or RNG.
const LTPlayerAssist=(()=>{
 const key='last-two.player-assist.show-conditions', standingsKey='last-two.player-assist.show-standings';let enabled=true,showStandings=true,cache='';
 enabled=readOption(key,['0','1'],'1')==='1';showStandings=readOption(standingsKey,['0','1'],'1')==='1';
 const btn=$('assistToggle'), standingsBtn=$('standingsToggle');
 const rank=(scenario,players)=>{const R=localRequire('./rules'),scores=[0,0,0,0];players.forEach(p=>scores[p.id]=p.score);const ranks=R.settle(scenario,scores,0).rank;return R.rankedIds(scores,scenario.qijia).map(id=>({...players.find(p=>p.id===id),rank:ranks[id]}));};
 function analyze(s,scenario,show=true){
  const players=s.players.map((p,l)=>({id:p.id,l,score:s.final?s.final.scores[p.id]:p.score}));
  const self=players[s.seat],standings=rank(scenario,players),current=standings.find(p=>p.id===self.id).rank;
  const over=!!s.final||['hule','pingju','tenpai','jieju'].includes(s.phase);
  const strict=!!scenario.miracle;
  const strictTop=players.every(p=>p.id===self.id||self.score>p.score);
  const targets=[];if(show&&!over){for(let t=current-1;t>=1;t--)targets.push(t);if(strict&&current===1&&!strictTop)targets.push(1);}
  const rows=[];if(targets.length){
   const S=localRequire('./strategy')(localRequire('./rules'));const c={seat:s.seat,honba:s.honba,kyotaku:s.kyotaku};
   for(const payer of [...standings.filter(p=>p.id!==self.id).map(p=>p.l),null]){
    const bases=S.baseTable(scenario.rule,payer===null);
    const candidates=bases.map(({base})=>{const f=S.payment(c,s.seat,payer,base),after=players.map(p=>({...p,score:p.score+f[p.l]}));const r=rank(scenario,after).find(p=>p.id===self.id).rank,top=after.every(p=>p.id===self.id||after[s.seat].score>p.score);return {base,rank:r,strictTop:top};});
    rows.push({payer,values:targets.map(t=>candidates.find(x=>x.rank<=t&&(!strict||t!==1||x.strictTop))?.base??null)});
   }
  }
  return {standings,current,self,over,strict,targets,rows};
 }
 const ceil100=x=>Math.ceil(x/100)*100;
 function paymentLabel(base,payer,seat){if(base===null)return '役満超';if(payer!==null)return format(ceil100(base*(seat===0?6:4)));return seat===0?format(ceil100(base*2))+'オール':format(ceil100(base))+'/\n'+format(ceil100(base*2));}
 function table(headers,rows,cls){const t=el('table',cls||''),head=el('thead'),h=el('tr');headers.forEach(v=>h.append(el('th','',v)));head.append(h);t.append(head);const body=el('tbody');for(const r of rows){const tr=el('tr',r.cls||'');r.cells.forEach((v,i)=>tr.append(el('td',r.classes?.[i]||'',v)));body.append(tr);}t.append(body);return t;}
 function render(s,scenario){
  const k=JSON.stringify([scenario.rule,scenario.qijia,!!scenario.miracle,s.seat,s.wind,s.round,s.honba,s.kyotaku,s.players.map(p=>[p.id,p.score]),s.final?.scores||null,['hule','pingju','tenpai','jieju'].includes(s.phase),enabled,showStandings]);if(k===cache)return;
  const a=analyze(s,scenario,enabled);cache=k;
  standingsBtn.textContent=showStandings?'ON':'OFF';standingsBtn.setAttribute('aria-pressed',String(showStandings));const standings=$('assistStandings');standings.hidden=!showStandings;standings.replaceChildren();
  if(showStandings)standings.append(table(['順位','席','持ち点','点差'],a.standings.map(p=>{const d=p.score-a.self.score;return {cls:p.id===a.self.id?'lt-self':'',cells:[p.rank+'位',winds[p.l]+(p.id===a.self.id?'自':''),format(p.score),p.id===a.self.id?'―':(d>0?'+':'')+format(d)],classes:['','','',p.id===a.self.id?'':d>0?'lt-positive':d<0?'lt-negative':'']};}))); 
  btn.textContent=enabled?'ON':'OFF';btn.setAttribute('aria-pressed',String(enabled));const nav=$('assistConditions');nav.hidden=!enabled;nav.replaceChildren();if(!enabled)return;
  if(a.over){nav.append(el('p','lt-note','現在局の和了条件の表示を終了しました。'));return;}
  if(!a.targets.length){nav.append(el('p','lt-note','現在1位です。'));return;}
  nav.append(table(['ロン先',...a.targets.map(t=>t===1?(a.strict?'単独1位':'1位'):t+'位以上')],a.rows.map(r=>({cells:[r.payer===null?'ツモ':winds[r.payer],...r.values.map(v=>paymentLabel(v,r.payer,s.seat))]})),'lt-pay-table'));
  nav.append(el('p','lt-note','単独和了の基本点。本場・供託反映。ツモは子／親の支払点。役満超＝単独役満では不足。手牌・役・責任払い等は未考慮。'));
 }
 function syncOptions(){ $('optConditions').checked=enabled;$('optStandings').checked=showStandings; }
 function setOptions(values,redraw=true){if('conditions' in values){enabled=!!values.conditions;writeOption(key,enabled?'1':'0');}if('standings' in values){showStandings=!!values.standings;writeOption(standingsKey,showStandings?'1':'0');}syncOptions();if(redraw){if(viewing)drawPaipu();else if(state&&game&&!busy&&!$('play').hidden)windowRedraw();}}
 function windowRedraw(){refreshOptionsView();}
 btn.addEventListener('click',()=>setOptions({conditions:!enabled}));
 standingsBtn.addEventListener('click',()=>setOptions({standings:!showStandings}));
 syncOptions();
 return {analyze,render,paymentLabel,setOptions,syncOptions};
})();


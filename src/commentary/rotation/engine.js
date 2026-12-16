// Presentation-only director. Receives public facts, never a game or raw state.
const LTRotationCommentary=(()=>{
 const MAX=40,E=LTRotationCommentaryEvents,W=LTRotationCommentaryWords,C=LTRotationCommentaryContext,M=LTRotationStoryMemory,S=LTRotationStoryAnalyzer,D=LTRotationDialogue;
 const cleanName=v=>Array.from((typeof v==='string'?v:'').replace(/[\p{Cc}\p{Cf}]/gu,'').trim()).slice(0,12).join('')||'プレイヤー';
 const ranks=a=>a.map(x=>1+a.filter(y=>y>x).length);
 const name=(p,n)=>p==='YOU'?cleanName(n)+(/^CPU [ABC]$/.test(cleanName(n))?'（自分）':''):'CPU '+p;
 class Director{
  constructor(){this.reset();}
  reset(){this.lines=[];this.last=null;this.seen=new Set();this.stories=new Set();this.used=[];this.stats=M.fresh();this.handWins=[];this.handSettled=false;this.matchKey=null;this.leadChanges=0;this.maxGap10=0;this.parentRuns=0;}
  update(f){
   const old=this.last;if(old&&old.match===f.match&&old.serial===f.serial)return false;
   this.last=f;const fresh=!old||old.match!==f.match,changed=fresh||old.handKey!==f.handKey;
   if(changed){if(!fresh&&!this.handSettled)M.settle(this.stats,this.handWins);this.handWins=[];this.handSettled=false;this.seen.clear();if(fresh){this.stats=M.fresh();this.parentRuns=0;}else if(f.wind===old.wind&&f.round===old.round&&f.honba>old.honba){this.parentRuns++;}else this.parentRuns=0;}
   const n=p=>name(p,f.displayName),say=(role,heat,text,key,category='normal',alternate=null,requires=null)=>{if(this.seen.has(key))return;this.seen.add(key);const t=D.choose(text,this.used);if(!t)return;this.lines.push({role,heat,text:t,match:f.match,serial:f.serial,key,category,alternate,requires});if(this.lines.length>MAX)this.lines.splice(0,this.lines.length-MAX);};
   const live=(h,t,k,c='normal',a=null,r=null)=>say('live',h,t,k,c,a,r),analysis=(h,t,k,c='normal',a=null,r=null)=>say('analysis',h,t,k,c,a,r);
   const story=(h,t,k)=>{if(this.stories.has(k))return;this.stories.add(k);live(h,t,'story-'+k,'story');};
   if(fresh&&!f.final){if(f.match===4){const q=LTRotationFinalStory.opening(f.history,n('YOU'),f.startRank);live(4,q.live,'match','opening');analysis(4,q.analysis,'history','opening');}else{live(2,`第${f.match}戦、スタートです！`,'match','opening');if(f.history.length){const last=f.history.at(-1),first=f.history[0];analysis(2,`${n('YOU')}は前戦終了時に総合${last.rank}位。${first.rank>last.rank?'初戦から順位を上げてきました。':'ここからの展開が重要ですね。'}`,'history');}}}
   if(changed&&!f.final){live(1,W.hand(f),'hand','routine');if(this.parentRuns>=2&&f.players[0])live(3,`親の${n(f.players[0].id)}、これで${this.parentRuns}回連続の連荘です！`,'renchan','special');}
   if(f.round===4&&Math.max(...f.scores)-Math.min(...f.scores)<=8000&&!f.final&&!f.win&&!f.draw){live(4,'全員集合！ トップとラスが8,000点以内の大混戦です！','all','special');analysis(3,'誰から和了するかも重要になる点差ですね。','all-a');}
   if(!changed&&!f.final&&!f.win&&!f.draw){const active=f.players.filter(p=>p.riichi),newRiichi=active.filter(p=>!old.players.find(q=>q.id===p.id)?.riichi);for(const p of newRiichi){const before=active.length>1;live(before?3:2,W.riichi(n(p.id),before,p.doubleRiichi),'riichi-'+p.id,'riichi');}if(newRiichi.length&&active.length>=3)live(active.length===4?5:4,active.length===4?'全員リーチだ！！':'なんと三軒リーチ！ 激しいぶつかり合いです！','riichi-count-'+active.length,'special');else if(newRiichi.length&&active.length===2)analysis(2,'リーチ同士の点数移動に注目したいですね。','chase');
    for(const p of E.calls(old,f)){if(!W.names[p.kind])continue;const k=`call-${p.id}-${p.index}-${p.kind}`;live(p.kind==='pon'||p.kind==='chi'?1:2,W.call(n(p.id),p.kind,p),k,'routine');if(p.count>=2&&['pon','chi','daiminkan'].includes(p.kind))analysis(1,`${n(p.id)}、これで${p.count}つ目の鳴きです。`,k+'-count','detail');}
    if(old.doraCount>0&&f.doraCount>old.doraCount){live(2,'カンドラが公開されました！','dora-'+f.doraCount,'routine');if(f.ownKanDora>0)live(Math.min(5,f.ownKanDora+1),`${n('YOU')}にカンドラが${f.ownKanDora}枚乗った！`,'own-dora-'+f.doraCount,'special');}
    if(f.remaining!==null&&f.remaining<=8&&old.remaining>8)live(2,'残りツモもわずか。決着はつくのか！','late');
   }
   if(f.win){const w=f.win,k='win-'+(w.ordinal??w.id),who=n(w.id);if(!this.seen.has(k)){
    const y=w.yaku??[],sp=y.find(x=>W.special[x]),h=Math.max(C.heat(w),sp?4:0,w.ura>=4?5:w.ura>=3?4:0,f.match===4&&f.terminal&&f.leaders?.includes(w.id)?5:0);const decisive=f.match===4&&f.terminal&&f.leaders?.includes(w.id);const small=decisive&&!w.chiitoi&&w.points<=2000;const words=W.win(w,n);if(small)live(h,words.map(t=>t+' これでいいんですね？'),k,'win',words[0],'analysis');else live(h,words,k,'win');this.handWins.push(w);
    if(w.ura>=3)live(w.ura>=4?5:4,`乗った！ 裏ドラ${w.ura}枚！！`,k+'-ura','special');else if(sp)live(4,sp==='一発'?(w.ron?'出た！ 一発です！':'一発でツモったぁ！！'):`${W.special[sp]}！！`,k+'-special','special');else if((w.dora??0)>=5)live(w.dora>=8?5:4,`ドラ合計${w.dora}枚！ 大きな打点です！`,k+'-dora','special');else if(w.kanDora>0)live(Math.min(5,w.kanDora+1),`${who}、カンドラ${w.kanDora}枚が乗っています！`,k+'-kandora','special');
    if(w.uraReversal?.success)live(5,`裏ドラで逆転！ ${who}、${w.uraReversal.shared?'同点での':''}総合優勝が確定です！！`,k+'-ura-title','special');else if(w.uraReversal?.possible)live(4,'裏ドラによる総合優勝には届きませんでした！',k+'-ura-miss','special');
    if(w.chiitoi){analysis(4,'見事な七対子でしたね。',k+'-chiitoi','chiitoi');if((f.serial+f.match)%5===0)live(2,'七対子には目がないですね！',k+'-banter','detail',null,'analysis');}
    else if(f.match===4&&f.terminal&&f.leaders?.includes(w.id)){analysis(4,small?'いいんです。この和了で総合優勝が決まりますからね。':'この和了で全4戦の決着がつきますね。打点だけではなく、勝負を終わらせる価値もあります。',k+'-a','required',small?'この和了で総合優勝が決まります。':null,small?'live':null);}
    const rival=S.rival(f.history,w,n);const rivalKey=`rival-${w.id}-${w.discarder}`,storyUsed=!!rival&&!this.stories.has(rivalKey);if(storyUsed)story(4,rival,rivalKey);
    if(w.discarder&&old?.leaders?.includes(w.discarder)&&!f.leaders?.includes(w.discarder)&&!f.terminal)analysis(3,'総合首位への直撃。順位争いに大きく響く和了ですね。',k+'-direct');
    const prev=this.stats[w.id]?.winStreak??0;if(!storyUsed&&prev>=1)live(prev>=2?4:3,`${who}、これで${prev+1}局連続の和了です！`,k+'-streak','story');else if(!storyUsed&&w.discarder&&(this.stats[w.discarder]?.lossStreak??0)>=1)analysis(2,`${n(w.discarder)}、連続放銃となりました。`,k+'-loss','story');
   }}
   if(f.draw){live(2,W.draw(f,n),'draw','draw');}if(f.terminal&&f.bust)live(3,'持ち点がマイナスになり、トビ終了です！','bust','special');
   if(!fresh&&(f.win||f.draw||(!changed&&!f.final))){const r=C.change(old,f,n);if(r){if(r.heat===4)this.leadChanges++;live(r.heat,r.text,'rank-'+f.serial,r.essential?'required':'normal');}}
   if(f.totals&&Number.isFinite(f.totals.YOU))this.maxGap10=Math.max(this.maxGap10,Math.max(...Object.values(f.totals))-f.totals.YOU);
   if(f.final){if(!this.handSettled){M.settle(this.stats,this.handWins);this.handSettled=true;}const h=f.history.at(-1),previous=f.history.at(-2);if(f.match===4){const winners=f.leaders.map(n).join('・');live(5,`${winners}、${f.leaders.length>1?'同点':''}総合優勝です！！`,'final','final');if(h&&previous){const q=LTRotationFinalStory.summary(f.history,n,f.leaders,h.rank,h.totals10ByPlayer?.YOU??f.totals?.YOU??0);if(h.rank===1&&previous.rank===4)live(5,`${n('YOU')}、第3戦終了時の総合最下位から大逆転！！`,'story-final','final');else if(h.rank===1&&previous.rank>1)live(5,q.live,'story-final','final');else if(h.rank!==1&&h.rank<f.history[0].rank)live(3,`${n('YOU')}、初戦の総合${f.history[0].rank}位から${h.rank}位まで追い上げました！`,'story-final','final');}}
    else if(h){live(3,`第${f.match}戦終了！ ${n('YOU')}は総合${h.rank}位。`,'finish','final');if(previous&&h.rank<previous.rank)analysis(3,`前戦の総合${previous.rank}位から順位を上げましたね。`,'rise');else if(previous&&h.rank>previous.rank)analysis(2,'次の開始条件を活かしたいところですね。','fall');}
    const q=S.finish(f.history,n);if(q)story(q.heat,q.text,`finish-${f.match}`);
   }
   return true;
  }
  visible({live=true,analysis=true,frequency='STANDARD'}={}){return this.lines.filter(x=>D.visible(x,{live,analysis,frequency})).map(x=>x.requires&&!(x.requires==='live'?live:analysis)?x.alternate?{...x,text:x.alternate}:null:x).filter(Boolean);}
 }
 return Object.freeze({Director,cleanName,name,ranks,MAX});
})();

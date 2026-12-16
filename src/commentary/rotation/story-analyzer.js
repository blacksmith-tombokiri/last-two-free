const LTRotationStoryAnalyzer=(()=>{
 function finish(h,n){const x=h.at(-1),p=h.at(-2);if(!x)return null;const prior=h.slice(0,-1),rank=q=>x.matchRanksByPlayer?.[q]??(q==='YOU'?x.matchRank:null);const start=q=>x.startRanksByPlayer?.[q]??(q==='YOU'?x.startRank:null);const ids=LTRotationStoryMemory.ids;
  for(const q of ids){const streak=prior.slice().reverse().findIndex(a=>(a.matchRanksByPlayer?.[q]??(q==='YOU'?a.matchRank:null))!==1);const k=streak<0?prior.length:streak;if(rank(q)===1&&k>=1)return {heat:k===3?5:3,text:`${n(q)}、${k===3?'全4戦トップ、完全制覇です！':`${k+1}戦連続トップ！`}`};}
  if(h.length===4&&h.every(a=>ids.filter(q=>a.matchRanksByPlayer?.[q]===1).length===1)&&ids.every(q=>h.filter(a=>a.matchRanksByPlayer?.[q]===1).length===1))return {heat:4,text:'四者四勝！ 4人がそれぞれ1戦ずつトップを取りました！'};
  for(const q of ids)if(rank(q)===1&&start(q)===4)return {heat:4,text:`${n(q)}、ラススタートから単戦トップ！ 見事な下剋上です！`};
  for(const q of ids)if(rank(q)!==1&&prior.length>=2&&prior.slice(-2).every(a=>a.matchRanksByPlayer?.[q]===1)){const winner=ids.find(r=>rank(r)===1);if(winner)return {heat:3,text:`${n(winner)}が${n(q)}の連続トップを止めました！`};}
  if(p?.matchRank===4&&x.matchRank===1)return {heat:3,text:`${n('YOU')}、前戦のラスからトップへ立て直しました！`};return null;}
 function rival(history,w,n){if(!w.discarder)return null;const i=history.findIndex(h=>(h.stats?.[w.id]?.hits?.[w.discarder]??(w.id==='YOU'?h.hits?.[w.discarder]:0)??0)>=8000);return i<0?null:`第${i+1}戦で${n(w.discarder)}から大きなロンを受けた${n(w.id)}、ここで同じ相手から和了しました！`;}
 function highlight(h,n){if(h.length!==4)return null;const name=n('YOU'),a=h.map(x=>x.rank),last=h[3],first=h[0];const own=x=>x.stats?.YOU;
  if(h.every(x=>x.matchRank===1))return {live:`${name}、全4戦トップの完全制覇です！`,analysis:null};
  if(h.some(x=>x.startRank===1&&x.matchRank===4)&&h.some(x=>x.startRank===4&&x.matchRank===1))return {live:null,analysis:'トップスタートでラス、ラススタートでトップ。開始条件が結果を決めるわけではありませんでしたね。'};
  if(a[0]===1&&a[3]===1&&a.slice(1,3).some(x=>x>1))return {live:`${name}、一度失った総合首位を取り戻して優勝です！`,analysis:null};
  if(a[0]===1&&a[3]>1&&a.every((r,i)=>i===0||r>=a[i-1]))return {live:null,analysis:'初戦の総合首位から順位を落とす展開でした。'};
  if(a.every((r,i)=>i===0||r<=a[i-1])&&a[3]<a[0])return {live:null,analysis:`初戦の総合${first.rank}位から着実に順位を上げましたね。`};
  if((a[1]-a[0])*(a[2]-a[1])<0&&(a[2]-a[1])*(a[3]-a[2])<0)return {live:null,analysis:'総合順位が何度も入れ替わる、浮き沈みの激しい4戦でしたね。'};
  if((own(last)?.parentWins??0)>=2)return {live:null,analysis:`最終戦の親番で${own(last).parentWins}局和了したのも印象的でしたね。`};
  if(h.reduce((sum,x)=>sum+(x.leadChanges??0),0)>=4)return {live:null,analysis:'総合首位が何度も交代する激しい争いでした。'};
  const gap=Math.max(0,...h.map(x=>x.maxGap10??0));if(last.rank===1&&gap>=300)return {live:null,analysis:`一時は総合首位と${(gap/10).toFixed(1)}ポイント差。それをひっくり返しましたね。`};return null;
 }
 return Object.freeze({finish,rival,highlight});
})();

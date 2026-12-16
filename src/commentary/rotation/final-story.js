// Pure presentation: completed public results, no engine objects or random numbers.
const LTRotationFinalStory=(()=>{
 const pt=n=>(n/10).toFixed(1);
 function opening(h,name,startRank){const last=h.at(-1),first=h[0];if(h.length!==3)return {live:'さあ、いよいよ最終戦！ 総合優勝を懸けた戦いです！',analysis:'最後の一戦、総合成績に注目しましょう。'};
  let live;if(h.every(x=>x.rank===1))live=`ここまで全戦を総合首位で終えた${name}！ 最後も守り切れるか！`;
  else if(last.rank===1&&first.rank>1)live=`初戦は総合${first.rank}位！ ${name}、首位まで追い上げて最終戦です！`;
  else if(h[1].rank===1&&last.rank>1)live=`前戦で首位を明け渡した${name}！ 再び首位に立てるか！`;
  else if(first.rank>last.rank)live=`初戦の総合${first.rank}位から${last.rank}位まで浮上した${name}！ 最後の勝負です！`;
  else if(last.rank===4)live=`${name}は総合最下位。ここからどこまで巻き返せるか！`;
  else live=`総合${last.rank}位で最終戦を迎える${name}！ さあ、決着の一戦です！`;
  const start=Number.isInteger(startRank)?`今戦は持ち点${startRank}位からのスタート。`:'';
  const gap=last.gap10>0?`総合首位との差は${pt(last.gap10)}ポイント。`:last.gap10===0?'現在は総合首位です。':`現在は総合${last.rank}位です。`;
  return {live,analysis:`${gap}${start}${last.rank===1?'首位を守るための点数移動が重要ですね。':'単戦の順位だけでなく、総合成績を意識したいですね。'}`};
 }
 function summary(h,n,leaders,rank,points){const name=n('YOU'),first=h[0],prev=h[2],last=h[3],won=leaders.includes('YOU');let live;
  if(won){if(prev.rank===4)live=`${name}、第3戦終了時の総合最下位から大逆転！ ${leaders.length>1?'同点での':''}総合優勝です！！`;
   else if(prev.rank>1)live=`${name}、第3戦の総合${prev.rank}位から逆転！ ${leaders.length>1?'同点での':''}総合優勝です！`;
   else if(h.every(x=>x.rank===1))live=`${name}、全4戦を総合首位で終えました！ ${leaders.length>1?'同点での':''}総合優勝です！`;
   else live=`${name}、最終戦で首位を守りました！ ${leaders.length>1?'同点での':''}総合優勝です！`;
  }else{live=`${leaders.map(n).join('・')}、${leaders.length>1?'同点での':''}総合優勝！ ${name}は${rank}位。`;if(rank<first.rank)live+=` 初戦の総合${first.rank}位から順位を上げました！`;else if(prev.rank===1)live+=' 最終戦で首位を明け渡す結果となりました。';}
  let analysis=`${name}は最終戦、持ち点${last.startRank}位から単戦${last.matchRank}位。4戦の合計は${points>=0?'+':''}${pt(points)}ポイントでした。${won&&last.startRank===4?' 最下位の持ち点で迎えた最終戦から総合優勝を決めましたね。':rank<prev.rank?' 最終戦で総合順位を上げましたね。':rank===prev.rank?' 最終戦でも総合順位を維持しましたね。':' 最終戦の結果で総合順位が変わりましたね。'}`;
  const extra=LTRotationStoryAnalyzer.highlight(h,n);if(extra?.live)live=extra.live;if(extra?.analysis)analysis+=' '+extra.analysis;return {live,analysis};
 }
 return Object.freeze({opening,summary});
})();

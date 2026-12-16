// Bounded per-match counters; completed-match facts come from public result records.
const LTRotationStoryMemory=(()=>{
 const ids=['YOU','A','B','C'];const fresh=()=>Object.fromEntries(ids.map(p=>[p,{wins:0,losses:0,maxWin:0,maxLoss:0,winStreak:0,lossStreak:0,maxWinStreak:0,maxLossStreak:0,parentWins:0,hits:{},roles:{}}]));
 function settle(stats,wins){const won=new Set(wins.map(w=>w.id)),lost=new Set(wins.map(w=>w.discarder).filter(Boolean));for(const p of ids){const s=stats[p];s.winStreak=won.has(p)?s.winStreak+1:0;s.lossStreak=lost.has(p)?s.lossStreak+1:0;s.maxWinStreak=Math.max(s.maxWinStreak,s.winStreak);s.maxLossStreak=Math.max(s.maxLossStreak,s.lossStreak);}for(const w of wins){const a=stats[w.id];if(!a)continue;a.wins++;a.maxWin=Math.max(a.maxWin,w.points??0);if(w.dealer)a.parentWins++;for(const y of w.yaku??[])a.roles[y]=(a.roles[y]??0)+1;if(w.discarder&&stats[w.discarder]){const b=stats[w.discarder];b.losses++;b.maxLoss=Math.max(b.maxLoss,w.points??0);b.hits[w.id]=Math.max(b.hits[w.id]??0,w.points??0);}}return stats;}
 return Object.freeze({fresh,settle,ids});
})();

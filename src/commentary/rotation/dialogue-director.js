// Category, not heat alone, decides whether a message is eligible in each mode.
const LTRotationDialogue=(()=>{
 function visible(x,p){if(x.role==='live'?!p.live:!p.analysis)return false;if(p.frequency==='FULL')return true;if(p.frequency==='SIMPLE')return ['required','final','opening','riichi','win','draw','special','chiitoi'].includes(x.category)||x.heat>=4;return x.category!=='detail';}
 function choose(a,used){if(!Array.isArray(a))return a;const best=a.find(t=>!used.includes(t))??a.slice().sort((x,y)=>used.lastIndexOf(x)-used.lastIndexOf(y))[0];used.push(best);if(used.length>24)used.shift();return best;}
 return Object.freeze({visible,choose});
})();

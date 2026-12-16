
'use strict';
const $=id=>document.getElementById(id),winds=['東','南','西','北'],nums='〇一二三四五六七八九';let state=null,timer=null,busy=false,paused=false,generation=0,riichiMode=false;
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
const format=n=>Number(n).toLocaleString('ja-JP');
function tile(code,click){let c=code?.slice(0,2)||'??',s=c[0],n=Number(c[1]),e=el(click?'button':'span','tile '+s+(n===0?' red':'')+(code?.match(/[+=-]$/)?' called':'')+(code?.includes('*')?' reach':''));if(click){e.type='button';e.onclick=click;}e.append(el('span','',s==='z'?'東南西北白發中'[n-1]:s==='m'?nums[n||5]:String(n||5)),el('small','',s==='m'?'萬':s==='p'?'筒':s==='s'?'索':''));e.title=c;e.dataset.art=/^[mps][0-9]$|^z[1-7]$/.test(c)?c:'unknown';e.setAttribute('aria-label',c);return e;}
// Render the source direction from the caller's own perspective. Engine order is untouched.
function meld(m){const e=el('span','meld');e.title=m;e.dataset.meld=m;
 const tokens=m.slice(1).match(/\d[+=-]?/g)||[],i=tokens.findIndex(t=>/[+=-]/.test(t)),dir=i<0?'':tokens[i][1],added=/\d{3}[+=-]\d$/.test(m),called=i<0?null:tokens[i],others=tokens.filter((_,j)=>j!==i&&(!added||j!==i+1));
 e.dataset.source=dir;e.dataset.kind=i<0?'ankan':added?'kakan':tokens.length===4?'daiminkan':new Set(tokens.map(t=>+t[0]||5)).size===1?'pon':'chi';
 function back(){const t=el('span','tile back meld-back');t.setAttribute('aria-label','暗槓の伏せ牌');return t;}
 if(i<0){tokens.forEach((t,j)=>e.append(j===0||j===tokens.length-1?back():tile(m[0]+t)));return e;}
 const slot=el('span','called-slot'+(added?' added-kan':''));const c=tile(m[0]+called[0]);c.classList.add('called');slot.append(c);if(added){const a=tile(m[0]+tokens[i+1][0]);a.classList.add('called','added-tile');slot.append(a);}
 const at=dir==='-'?0:dir==='='?1:others.length;others.splice(at,0,null);for(const t of others)e.append(t===null?slot:tile(m[0]+t));return e;
}
function appendMelds(row,ms){for(const m of [...ms].reverse())row.append(meld(m));}
function declarationFor(l,rv){if(state.phase==='tenpai')return state.tenpaiDeclarations?.find(x=>x.seat===l)||null;if(rv?.declared!=null)return {declared:rv.declared};return null;}
function fallenRow(row,faceUp){row.classList.add('fallen-hand',faceUp?'fallen-open':'fallen-closed');row.setAttribute('aria-label',faceUp?'倒した公開手牌':'倒した伏せ手牌');return row;}
function concealRow(row){const n=row.children.length;row.replaceChildren();for(let i=0;i<n;i++){const t=el('span','tile back');t.setAttribute('aria-label','伏せ牌');row.append(t);}return row;}
function publicDeclaredHand(d){const M=vendorRequire('@kobalab/majiang-core'),h=M.Shoupai.fromString(d.hand);return revealedCpuHand({concealed:localRequire('./freeplay').tiles(h)});}

function message(text){$('error').hidden=!text;$('error').textContent=text||'';if(text&&!$('setup').hidden)$('error').scrollIntoView({block:'nearest'});}
function makeSeedRng(seed){if(!Number.isInteger(seed)||seed<0||seed>4294967295)throw Error('シードは0〜4294967295の整数');let a=seed>>>0;return ()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
function seededWall(M,rule,rng){const previous=Math.random;try{Math.random=rng;return new M.Shan(rule);}finally{Math.random=previous;}}
function signature(v){const s=JSON.stringify(v);let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return (h>>>0).toString(16).padStart(8,'0');}

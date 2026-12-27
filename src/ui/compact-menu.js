
;(()=>{
const setup=document.getElementById('setup'),host=document.createElement('div'),bar=document.createElement('div');
host.id='lt83home';bar.id='lt83bar';setup.prepend(host,bar);
const root=host.attachShadow({mode:'open'});
host.style.setProperty('--menu-logo',getComputedStyle(document.querySelector('.lt-brand-mark')).backgroundImage);
root.innerHTML=`<style>
*{box-sizing:border-box}:host{margin:0;color:#f4f8fd;font:14px/1.35 Arial,"Noto Sans JP",sans-serif;background:radial-gradient(ellipse at 30% 0%,#153550,transparent 75%),#06101c}:host:before{content:"";position:fixed;inset:0;background:linear-gradient(#9bd8ff07 1px,transparent 1px),linear-gradient(90deg,#9bd8ff07 1px,transparent 1px);background-size:32px 32px;pointer-events:none}
main{position:relative;max-width:1160px;margin:auto;height:100vh;height:100dvh;max-height:710px;display:grid;grid-template-rows:clamp(46px,16vh,90px) 1fr 44px;gap:clamp(4px,2vh,14px);padding:env(safe-area-inset-top) max(2.8vw,env(safe-area-inset-right)) env(safe-area-inset-bottom) max(2.8vw,env(safe-area-inset-left))}
header,footer,nav,article,button,.row{display:flex;align-items:center;gap:10px}header{border-bottom:1px solid #accde62b}#logo{border-radius:18%;height:80%;aspect-ratio:1;background:var(--menu-logo) center/contain no-repeat}h1{margin:0;font-size:clamp(19px,5.8vh,34px);letter-spacing:.055em;line-height:1.12}small{color:#a0b8cd;font-size:clamp(9px,2.5vh,12px);letter-spacing:.16em}#title{margin-left:auto;letter-spacing:.1em;font-size:clamp(12px,2vw,18px);color:#f1ce86}
button,select,input{color:inherit;border:1px solid #37536b;background:#102438;font:inherit;min-height:44px;border-radius:8px;padding:6px 12px;min-width:0}button{justify-content:center;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}button:active{transform:scale(.985)}button:focus-visible,select:focus,input:focus{outline:2px solid #ffd486;outline-offset:-2px}
svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linejoin:round;stroke-linecap:round;flex:none}#full,#legal{border:none;background:transparent;color:#c1d1e1}#full{width:44px}
#home{display:grid;grid-template-rows:1fr clamp(46px,14vh,74px);gap:clamp(6px,2.6vh,16px);min-height:0}#cards{display:grid;grid-template-columns:repeat(2,1fr);grid-auto-rows:1fr;gap:clamp(6px,2.5vh,16px)}
article{position:relative;isolation:isolate;overflow:hidden;gap:1.8vw;border:1px solid #46617a;border-radius:12px;background:linear-gradient(118deg,#1c3b54,#122b42 56%,#112438);box-shadow:inset 0 1px #ffffff0d,0 5px 12px #0002;padding:0 2vw}
article:before{content:"";position:absolute;left:0;top:24%;bottom:24%;width:3px;background:#ddba73}article:after{content:"";position:absolute;inset:0;background:url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20width%3D%22100%22%20height%3D%22100%22%3E%3Cpattern%20id%3D%22a%22%20width%3D%2240%22%20height%3D%2223.094%22%20patternUnits%3D%22userSpaceOnUse%22%3E%3Cpath%20d%3D%22M0%200H40L0%2023.094H40ZM20%200V23.094M0%200L20%2011.547H0L20%200L40%2011.547H20L40%200M0%2011.547L20%2023.094L40%2011.547%22%20fill%3D%22none%22%20stroke%3D%22%23a1c9e0%22%20stroke-width%3D%22.8%22/%3E%3C/pattern%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22url%28%23a%29%22/%3E%3C/svg%3E") right center/auto 100%;opacity:.10;mask-image:linear-gradient(90deg,transparent 50%,black);z-index:-1}
article button{position:absolute;inset:0;width:100%;height:100%;background:transparent;border:none}article .art{width:clamp(45px,8vw,102px);height:auto;color:#f0ce88;filter:drop-shadow(0 3px 3px #0004)}h2{margin:0;font-size:clamp(14px,2.32vw,29px);letter-spacing:.015em}b{color:#efce8e;font-size:clamp(12px,1.75vw,19px)}p{margin:4px 0 0;color:#b8cedf;font-size:clamp(11px,1.54vw,16px)}article .arrow{margin-left:auto;color:#e8cc95;width:16px}
nav{gap:1vw;height:100%}nav button{flex:1;height:100%;padding:0 4px;gap:1vw;font-size:clamp(11px,1.55vw,17px);font-weight:bold;letter-spacing:.035em;background:#0f2132}nav svg{color:#a3c2d7}
article:has(button:active),article:focus-within,nav button:active,.chosen{background:linear-gradient(120deg,#21587d,#123350);border-color:#77c8fa;box-shadow:inset 0 0 18px #55c2ff28}
@media(hover:hover){article:has(button:hover),nav button:hover,button.soft:hover{background-color:#204568;background-image:linear-gradient(115deg,#255477,#143551);border-color:#7fbfe6}}
footer{justify-content:space-between;color:#90a7bd;font-size:12px}#legal{font-size:12px;padding:0}#panel{min-height:0;overflow:auto;padding:6px 3px;scrollbar-width:thin;scrollbar-color:#52728b transparent}#panel p{margin:6px 0 12px}#panel h2{margin-bottom:8px}.fields,.themes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}label{display:grid;gap:4px;color:#c1d5e6;font-size:13px}select,input{color:white;width:100%;font-size:16px}#actions button{min-width:24%}.primary{background:#efce8e;color:#102032;font-weight:bold}.themes button{display:grid;gap:2px;font-size:13px}.row{flex-wrap:wrap;margin:8px 0}details{margin-top:12px}summary{cursor:pointer;padding:10px 0}dialog{color:#fff;background:#10243a;border:1px solid #496786;border-radius:14px;width:min(92%,510px);max-height:92dvh}dialog::backdrop{background:#030a13cf}dialog button{margin:14px 0 0 auto}dialog p{white-space:pre-line;line-height:1.65}[hidden]{display:none!important}
@media(max-height:345px),(max-width:690px){main{gap:4px}article{gap:1.25vw;padding:0 1.5vw;border-radius:8px}article .arrow{width:12px}article p{margin:1px 0}#cards,#home{gap:6px}nav svg{width:18px}nav button:first-child{font-size:10px;letter-spacing:0;gap:3px}#legal,footer{font-size:11px}#logo{height:86%}}
@media(orientation:portrait),(max-width:540px){main{height:auto;max-height:none;min-height:100dvh;grid-template-rows:62px 1fr auto}#cards{grid-template-columns:1fr;grid-auto-rows:minmax(84px,1fr)}article{padding:10px 16px;gap:16px}article .art{width:54px}#home{grid-template-rows:1fr auto}nav,.fields,.themes{display:grid;grid-template-columns:1fr 1fr}#title{font-size:10px}header{gap:4px}small{letter-spacing:.05em;font-size:8px}footer{flex-wrap:wrap}#actions{position:sticky;bottom:0;background:#081523}}
</style>
<main><header><div id="logo"></div><div><h1>LAST-TWO</h1><small>MAHJONG / ENDGAME TRAINING</small></div><strong id="title">MAIN MENU</strong><button id="full" aria-label="全画面に切り替え"></button></header>
<div id="home"><div id="cards"></div><nav></nav></div><div id="panel" hidden></div>
<footer id="info"><span>LAST-TWO FREE</span><button id="legal">利用規約・プライバシー・クレジット　›</button></footer>
</main>`;
const $=s=>root.querySelector(s),svg=(d,size=24)=>'<svg aria-hidden="true" class="'+(size==72?'art':'')+'" viewBox="0 0 '+size+' '+size+'">'+d+'</svg>',path=d=>'<path d="'+d+'"/>',circle=(x,y,r=2)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>'
const icons=[
'<g transform="rotate(-17 31 54)"><rect x="9" y="14" width="26" height="40" rx="4"/>'+path('M14 20v27')+'</g><g transform="rotate(16 40 54)"><rect x="37" y="14" width="26" height="40" rx="4"/>'+path('M58 22v25')+'</g><rect fill="#17334c" x="21" y="17" width="30" height="44" rx="4"/>'+path('M21 53q0 4 4 4h22q4 0 4-4')+circle(36,37,9)+circle(36,37,6)+circle(36,37,2),
'<g transform="rotate(15 44 25)"><rect x="30" y="9" width="31" height="31" rx="5"/>'+circle(38,17)+circle(53,17)+circle(53,32)+circle(38,32)+'</g><g transform="rotate(-15 26 45)"><rect fill="#183750" x="9" y="27" width="34" height="34" rx="5"/>'+circle(17,35)+circle(35,53)+circle(26,44,3)+'</g>',
[0,90,180,270].map(a=>'<g transform="rotate('+a+' 36 36)">'+path('M58 22Q48 6 29 11l5-7m-5 7 8 4')+'<rect x="30" y="20" width="12" height="5" rx="1"/></g>').join('')+circle(36,36,5),
'<rect x="9" y="10" width="54" height="52" rx="5"/>'+path('M18 21l7 7m0-7-7 7M46 45l7 7m0-7-7 7M21 45q1-9 12-9t14-13m-7 3 8-5 3 8')+circle(21,49,4)+circle(35,36,3),
circle(5,12,3)+circle(18,5,3)+circle(18,19,3)+path('M8 11l7-5M8 13l7 5'),
path('M4 9a9 9 0 1 1 0 7M4 4v5h5M10 8l6 4-6 4z'),
circle(12,12,3)+path('M10 2h4l.6 3 2 .9 2.6-1.5 2.2 3.5-2.2 2.1v4l2.2 2-2.2 3.6-2.6-1.5-2 .9-.6 3h-4l-.6-3-2-.9-2.6 1.5L2.6 16l2.2-2v-4L2.6 8l2.2-3.6 2.6 1.5 2-.9z'),
path('M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14')];
const names=['FREE PLAY','RANDOM MATCH','ROTATION MATCH','STRATEGY TRAINING','SCENARIO SHARE','REPLAY','OPTIONS','HOW TO PLAY'],jp=['自由対局','ランダム対局','4戦総合対決','戦略トレーニング'],desc=['点数・座席・開始局を自由に設定','ランダムな点差から勝利を狙う','同じ条件を一巡し総合点を競う','6つのテーマで終盤の判断を磨く'];
names.forEach((v,i)=>{let btn='<button aria-label="'+v+'" data-i="'+i+'">';if(i<4)$('#cards').innerHTML+='<article>'+svg(icons[i],72)+'<div><h2>'+v+'</h2><b>'+jp[i]+'</b><p>'+desc[i]+'</p></div>'+svg(path('M8 4l8 8-8 8')).replace('class=""','class="arrow"')+btn+'</button></article>';else $('nav').innerHTML+=btn+svg(icons[i])+v+'</button>'});
function fullIcon(){const on=!!document.fullscreenElement;$('#full').innerHTML=svg(path(on?'M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6':'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6'));$('#full').ariaLabel=on?'全画面を解除':'全画面に切り替え'}
fullIcon();document.addEventListener('fullscreenchange',fullIcon);$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{note('全画面表示','このブラウザでは全画面に切り替えられません。横向きのままお試しください。')}}

const keys=['free','random','rotation','training','share','replay','options','help'];
const mq=ltCompact91;
let home=true;
bar.innerHTML='<button>‹ メニュー</button><strong></strong><button>全画面</button>';
function sync(){
 const active=mq.matches&&!setup.hidden;
 document.body.classList.toggle('lt83',active);
 document.body.classList.toggle('home83',active&&home);
 host.hidden=!active||!home;bar.hidden=!active||home;
 bar.lastChild.hidden=$('#full').hidden=!document.fullscreenEnabled;
 bar.lastChild.textContent=document.fullscreenElement?'解除':'全画面';
}
function back(){
 if(busy)return;
 stopSEPreview('menu');home=true;sync();window.scrollTo(0,0)
}
bar.firstChild.onclick=back;
bar.lastChild.onclick=()=>$('#full').click();
if(!document.getElementById('productVersion'))$('#legal').remove();
else $('#legal').onclick=()=>document.querySelector('[data-lt-terms]').click();
root.querySelectorAll('[data-i]').forEach(btn=>btn.onclick=()=>{
 if(busy)return;
 const i=+btn.dataset.i;
 setup.querySelector('[data-menu="'+keys[i]+'"]').click();
 bar.querySelector('strong').textContent=names[i];home=false;sync();window.scrollTo(0,0)
});
new MutationObserver(()=>{home=true;sync();if(!setup.hidden)window.scrollTo(0,0)}).observe(setup,{attributes:true,attributeFilter:['hidden']});
document.addEventListener('fullscreenchange',sync);mq.addEventListener('change',sync);
document.addEventListener('keydown',e=>{if(!bar.hidden&&e.key==='Escape'&&!document.querySelector('dialog[open]'))back()});
sync();
})();

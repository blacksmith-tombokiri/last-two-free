;(()=>{
 const V=LTRotationCommentaryView,R=localRequire('./rules'),Q=localRequire('./rotation-conditions')(R),S=localRequire('./strategy')(R);
 const scenario=R.normalize({round:4,scores:[33000,27000,22000,18000],origin:25000,rule:'network'}),tiles=['m1','m1','m2','m2','p3','p3','p4','p4','s5','s5','s6','s6','z1','z1'];
 const common={match:4,wind:1,round:4,scenario,seat:2,discarder:0,fu:25,hanWithoutUra:3,winningTiles:tiles,riichi:true,players:Array.from({length:4},()=>({river:[],melds:[]})),ownSeat:2,ownTiles:tiles,scores:scenario.scores,honba:0,kyotaku:0};
 const root=document.createElement('section');root.id='uraTest';root.style.cssText='position:fixed;inset:0;z-index:2147483000;background:#101c25;overflow:auto;padding:24px;color:#f5f3e8';
 const body=document.createElement('div');body.style.cssText='max-width:750px;margin:0 auto;display:grid;gap:16px';root.append(body);document.body.append(root);
 const add=(tag,t,parent=body)=>{const e=document.createElement(tag);e.textContent=t;parent.append(e);return e;};
 add('p','LAST-TWO / DEVELOPMENT ONLY').style.color='#dfc17d';add('h1','裏ドラ逆転演出・1牌ずつ公開');add('p','1～5枚の表示牌を選び、左からクリック。最後の牌までドラムロールが続き、1枚ごとにシンバルが鳴ります。実対局・セーブ・戦績・通常設定に影響しません。');
 const options=add('div','');options.style.cssText='display:flex;flex-wrap:wrap;gap:16px;align-items:center';
 const check=(title,checked)=>{const l=add('label',title,options),e=document.createElement('input');e.type='checkbox';e.checked=checked;l.prepend(e);return e;};
 const select=(title,values,initial)=>{const l=add('label',title+' ',options),e=document.createElement('select');for(const [v,t] of values){const o=add('option',t,e);o.value=v;}e.value=initial;l.append(e);return e;};
 const count=select('裏ドラ表示牌',Array.from({length:5},(_,i)=>[String(i+1),`${i+1}枚（カン${i}回）`]),'3');
 const motion=check('モーション',true),se=check('SE',true),bgm=check('BGM',true),live=check('実況',true);
 const volume=select('SE音量',[20,40,60,80,100].map(v=>[String(v),v+'%']),'60');
 const buttons=add('div','');buttons.style.cssText='display:flex;flex-wrap:wrap;gap:8px';
 const yes=add('button','逆転成功をテスト',buttons),no=add('button','逆転失敗をテスト',buttons),random=add('button','結果おまかせ',buttons);
 const status=add('p','準備完了');status.setAttribute('role','status');const result=add('div','');result.style.cssText='border:1px solid #52686b;border-radius:12px;padding:20px;background:#19282d;min-height:150px';
 const enable=v=>{yes.disabled=no.disabled=random.disabled=count.disabled=!v;};
 const fixtures=new Map();
 function fixtureFor(n){if(fixtures.has(n))return fixtures.get(n);let best=null;
  for(let i=-600;i<=600;i+=10){const x={...common,dora:['z5','m8','p8','s8','z3'].slice(0,n),prior:[i,-i,0,0]},eligible=V.uraPossible(x);if(eligible&&eligible.minHan<=2*n&&(!best||eligible.minHan>best.eligible.minHan))best={x,eligible};if(best&&best.eligible.minHan===2*n)break;}
  if(best)fixtures.set(n,best);return best;}
 function prefs(){setMotion(motion.checked?'1':'0');setSE(se.checked?'1':'0',volume.value);rmSetBgm(bgm.checked,40);rmSetCommentaryPrefs({live:live.checked,analysis:true});LTRotationBGM.select('katana');}
 async function run(successWanted){if(rmUraActive())return;enable(false);result.replaceChildren();status.textContent='裏ドラ公開待ち…';
  const n=Number(count.value),f=fixtureFor(n);if(!f){status.textContent='固定局面を作成できませんでした。';enable(true);return;}
  const {x,eligible}=f,ctx=Q.context(scenario,x.seat,{wind:1,round:4,honba:0,kyotaku:0,scores:x.scores},Q.series(x.prior));
  const need=Math.ceil(eligible.minHan/2),blanks=['m3','m4','m5','m6','m7'],hits=['m9','m1','p2','p3','s4'];
  const faces=successWanted?[...blanks.slice(0,n-need),...hits.slice(0,need)]:blanks.slice(0,n);
  const u=V.countDora(tiles,faces),o=Q.outcome(ctx,S.win(ctx,x.seat,x.discarder,V.base(x.fu,x.hanWithoutUra+u,scenario.rule))),success=o.terminal&&o.overall.rank===1;
  if(success!==successWanted){status.textContent='テスト局面の生成結果が一致しません。';enable(true);return;}
  prefs();if(se.checked)try{await LTSE.prepare();}catch(_){}
  const finish=()=>{status.textContent='公開完了';result.replaceChildren();add('h2',success?'逆転総合優勝！':'逆転ならず',result).style.color=success?'#edcb78':'#c5d5dc';add('p',`裏ドラ ${u}翻 ／ 総合${o.overall.rank}位${o.terminal?'（終局）':'（暫定）'}`,result);
   const row=add('div','',result);row.className='tiles';row.append(...faces.map(p=>tile(p)));
   if(live.checked){const d=new LTRotationCommentary.Director(),frame={match:4,serial:1,handKey:'1/4/0',displayName:'プレイヤー',wind:1,round:4,honba:0,remaining:0,scores:x.scores,players:['YOU','A','B','C'].map(id=>({id,riichi:false})),doraCount:n,ownKanDora:0,event:null,final:false,leaders:success?['YOU']:['A'],terminal:o.terminal,history:[],win:{id:'YOU',discarder:'A',ron:true,points:o.payment[x.seat],ura:u,chiitoi:true,kanDora:0,uraReversal:{...eligible,success,shared:success&&!o.overall.strictTop}},draw:null};d.update(frame);for(const line of d.visible({live:true,analysis:true,frequency:'STANDARD'}).filter(x=>x.key.startsWith('win-')))add('p',(line.role==='live'?'実況：':'解説：')+line.text,result);}enable(true);};
  if(!rmUraBegin({name:'プレイヤー',minHan:eligible.minHan,count:n},{revealAt:i=>faces[i],onReveal:finish}))finish();}
 yes.onclick=()=>run(true);no.onclick=()=>run(false);random.onclick=()=>run(Math.random()<.5);
 add('p','※固定局面による演出テストです。モーションOFFまたは演出省略の場合は即時公開されます。').style.color='#a7b7b8';
})()

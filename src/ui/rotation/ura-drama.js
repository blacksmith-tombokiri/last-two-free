// Presentation-only gate. Actual indicators are read one at a time, never used for eligibility.
let rmUraJob=null;
const rmUraReduced=matchMedia('(prefers-reduced-motion: reduce)');
function rmUraActive(){return !!rmUraJob;}
function rmUraSound(kind,options={}){void LTSE.play(kind,{maxAge:300,...options}).catch(()=>{});}
function rmCancelUraDrama(){const j=rmUraJob;if(!j)return;rmUraJob=null;clearTimeout(j.timer);stopLiveSE('ura-cancel');j.dialog.close();j.dialog.remove();LTRotationBGM.suspend(false);}
function rmUraBegin(view,{onReveal=()=>render(),revealAt}={}){
 if(rmUraJob||document.hidden||!$('optMotion').checked||rmUraReduced.matches)return false;
 const count=view.count;if(!Number.isInteger(count)||count<1||count>5||typeof revealAt!=='function')return false;
 const dialog=el('dialog','rm-ura-drama');dialog.setAttribute('aria-label','裏ドラ逆転チャレンジ');
 dialog.append(el('p','rm-ura-kicker','FINAL MATCH / 南4局'),el('h2','','URA DORA CHALLENGE'),el('p','',`${view.name}：裏ドラ ${view.minHan}翻以上で総合優勝の可能性`));
 const row=el('div','rm-ura-tiles'),progress=el('p','rm-ura-progress',`牌をクリックして公開（0 / ${count}）`);progress.setAttribute('aria-live','polite');
 dialog.append(row,progress);
 if(rmCommentaryPrefs.live)dialog.append(el('p','','実況：裏ドラ次第で逆転総合優勝があるぞ！'));
 const skip=el('button','','演出を省略');dialog.append(skip);document.body.append(dialog);
 try{dialog.showModal();}catch(_){dialog.remove();return false;}
 stopLiveSE('ura-start');LTRotationBGM.suspend(true);
 const j={dialog,timer:null,finish:null};rmUraJob=j;let opened=0;
 j.finish=(stop=true)=>{if(rmUraJob!==j)return;clearTimeout(j.timer);rmUraJob=null;if(stop)stopLiveSE('ura-finish');dialog.close();dialog.remove();try{onReveal();}finally{LTRotationBGM.suspend(false);}};
 const buttons=[];
 for(let i=0;i<count;i++){
  const b=el('button','rm-ura-tile','？');b.type='button';b.setAttribute('aria-label',`裏ドラ表示牌 ${i+1} を公開`);b.disabled=i!==0;buttons.push(b);row.append(b);
  b.onclick=()=>{if(rmUraJob!==j||i!==opened)return;let face;try{face=revealAt(i);if(!/^[mps][0-9]$|^z[1-7]$/.test(face))throw Error('invalid indicator');}catch(_){j.finish();return;}
   b.disabled=true;b.classList.add('revealed');b.replaceChildren(tile(face));b.setAttribute('aria-label',`公開済み 裏ドラ表示牌 ${i+1}: ${face}`);opened++;
   if(opened===count)stopLiveSE('ura-last-tile');
   rmUraSound('rmCymbal',{gesture:true});
   progress.textContent=`公開 ${opened} / ${count}`;
   if(opened<count){buttons[opened].disabled=false;buttons[opened].focus();}else{skip.textContent='結果へ';j.timer=setTimeout(()=>j.finish(false),900);}
  };
 }
 skip.onclick=()=>j.finish(opened!==count);dialog.addEventListener('cancel',e=>{e.preventDefault();j.finish(opened!==count);});
 rmUraSound('rmDrumroll',{loop:true});buttons[0].focus();return true;
}
function rmTryUraDrama(){
 if(!RMUI.active||viewing||state?.phase!=='hule'||game.ltRotation.number!==4||state.wind!==1||state.round!==4||!$('optMotion').checked||rmUraReduced.matches||document.hidden)return false;
 try{const m=RMUI.session.schedule[3],p=projectedSettlement(),l=rmPublicCalculation(state,game.s,m,RMUI.session.results,p);const f=LTRotationCommentaryView.project(state,game.s,m,RMUI.session,l,p,rmCommentaryFrame);const d=f.win?.uraReversal;if(!d?.possible)return false;
 // Only the public number of active indicators controls the interface. No face or outcome is put in the DOM before its click.
 const count=state.dora.length,faces=state.result?.hule?.fubaopai;if(!Array.isArray(faces)||faces.length!==count)return false;
 return rmUraBegin({name:rmDisplayName(f.win.id),minHan:d.minHan,count},{revealAt:i=>faces[i]});}catch(e){console.warn('RM ura presentation skipped:',e.message);return false;}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)rmUraJob?.finish();});
rmUraReduced.addEventListener?.('change',e=>{if(e.matches)rmUraJob?.finish();});
window.addEventListener('pagehide',rmCancelUraDrama);

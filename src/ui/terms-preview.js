/* PA-04 candidate UI. The preview builder keeps gameplay script inert until consent. */
(()=>{
'use strict';
const version='PA-08.2-draft-1', key='last-two.terms.accepted', game=document.getElementById('ltGatedGame');
// Set an operator-approved public business email only after receipt testing.
const rightsEmail='';
const d=document.createElement('dialog');d.id='ltTerms';d.setAttribute('aria-labelledby','ltTermsTitle');
d.style.cssText='color:#f5f3e8;background:#19282d;border:1px solid #657a81;border-radius:12px;width:min(720px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;padding:20px';
d.innerHTML=`<h2 id="ltTermsTitle">LAST-TWO / 利用規約・素材クレジット</h2><p>規約版 PA-08.2-draft-1（公開前確認版）</p>
<h3>第1条 利用目的・同意</h3><p>LAST-TWO FREEは麻雀の対局・学習を目的とするゲームです。現金その他の財産を賭ける機能はありません。利用前に本規約を読み、遵守に同意してください。重要な変更がある場合は改めて同意を求めます。</p>
<h3>第2条 素材・権利</h3><p>ゲームと収録素材の権利は各権利者に帰属します。組み込まれた第三者音源の抽出およびゲーム外利用、素材としての再配布・販売、作者の偽称、他の利用者の権利を妨げる著作権管理団体・Content ID等への登録、AI学習用素材としての利用を禁止します。素材が必要な場合は正規配布元から取得し、その規約に従ってください。CC0・OFL・MIT等により別途認められた権利や法令上の権利を制限しません。</p>
<h3>第3条 保存・外部サービス</h3><p>対局データや同意した規約版は原則として端末内に保存されます。ゲームはこれらを運営者へ自動送信しません。ブラウザの設定、データ削除、更新等で保存内容が失われる場合があります。外部リンクを開く場合は各サービスの規約とプライバシーポリシーが適用されます。報告の際に提供された連絡先・内容は、調査、返信、権利保護、必要な対応のために利用し、必要な範囲で権利者等に共有する場合があります。</p>
<h3>第4条 運営・免責</h3><p>運営者は不具合修正、権利保護その他必要な理由により、ゲームや素材の変更・公開停止を行う場合があります。ゲームの正確性、継続提供、すべての環境での動作を保証するものではありません。法令上免責が認められない責任は免除されません。</p>
<h3>第5条 違反対応</h3><p>違反報告を受けた場合は内容を確認・記録し、必要に応じ公開停止、修正、削除要請、権利者への連絡など適切な対応を行います。</p>
<h3>音楽・効果音</h3><p>BGM：<a href="https://musmus.main.jp/" target="_blank" rel="noopener noreferrer">MusMus</a>（watson） / The entrance of Queen of fate・予兆</p><p>OpenTracks（旧DOVA-SYNDROME）：<a href="https://opentracks.com/bgm/detail/11143" target="_blank" rel="noopener noreferrer">KATANA</a>・<a href="https://opentracks.com/bgm/detail/12430" target="_blank" rel="noopener noreferrer">合戦の時</a> / shimtone、<a href="https://opentracks.com/bgm/detail/17689" target="_blank" rel="noopener noreferrer">Routine</a> / gooset</p><p>効果音：<a href="https://soundeffect-lab.info/sound/anime/" target="_blank" rel="noopener noreferrer">効果音ラボ</a>（ティンパニロール・ロールの閉め）。基本効果音5種：<a href="https://tnosite.com/board-game_casino_mahjong_sound-effects-2/" target="_blank" rel="noopener noreferrer">Tスタ</a>（打牌：牌を置く・その４、ツモ：麻雀牌を一つ倒す音、リーチ打牌：点棒を置く・その１、副露：麻雀牌の塊を置く音・その２、和了：麻雀牌を倒す音。個別素材名は利用者申告と公式掲載名で確認、原本照合は未完了）。</p>
<h3>画像・書体・ライブラリ</h3><p>牌画：<a href="https://github.com/FluffyStuff/riichi-mahjong-tiles" target="_blank" rel="noopener noreferrer">FluffyStuff</a>（CC0 1.0、背面色調整）。卓布：<a href="https://ambientcg.com/view?id=Fabric081A" target="_blank" rel="noopener noreferrer">ambientCG Fabric081A</a>（CC0 1.0）。書体：BIZ UDPゴシック（SIL OFL 1.1）。内蔵麻雀ライブラリ：kobalab（MIT）。</p><details><summary>内蔵フォント・ライブラリのライセンス原文</summary><pre id="ltLicenseText" style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px"></pre></details>
<h3>権利侵害・規約違反の報告</h3><p id="ltPrivateReportPending">非公開連絡先と対応体制は公開前に確定します。</p><p id="ltPrivateReportBox" hidden>非公開報告窓口：<a id="ltPrivateReportLink">メールで報告する</a>。対象URL、問題の概要、該当する素材・権利、返信先をお知らせください。音源ファイルや不要な個人情報は送信しないでください。</p><p>一般的な不具合報告：<a id="ltReportLink" href="https://github.com/blacksmith-tombokiri/last-two-free/issues/new?title=Bug%20report" target="_blank" rel="noopener noreferrer">GitHub Issuesを開く</a>。投稿は公開されるため、権利侵害報告、個人情報、音源ファイル、非公開情報は投稿しないでください。</p>
<p id="ltTermsStatus" role="status" aria-live="polite"></p><div id="ltConsent"><label><input id="ltAgreeCheck" type="checkbox"> 利用規約を読み、遵守することに同意します。</label><div class="actions"><button id="ltAgree" type="button" disabled>同意して開始</button><button id="ltDecline" type="button">同意しない</button></div></div><button id="ltTermsClose" type="button" hidden>閉じる</button>`;
document.body.append(d);
const q=id=>document.getElementById(id),status=q('ltTermsStatus'),check=q('ltAgreeCheck'),agree=q('ltAgree');
q('ltLicenseText').textContent=q('ltTermsLicenses').textContent;
if(/^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(rightsEmail)){
 const link=q('ltPrivateReportLink');link.href='mailto:'+rightsEmail+'?subject='+encodeURIComponent('LAST-TWO FREE 権利侵害・規約違反報告');link.textContent=rightsEmail+'（メールで報告）';q('ltPrivateReportBox').hidden=false;q('ltPrivateReportPending').hidden=true;
}
let started=false, accepted=false, previousFocus=null;
try{accepted=localStorage.getItem(key)===version}catch(_){status.textContent='同意を保存できない環境です。毎回同意してください。'}
function addButton(host){if(!host||host.querySelector('[data-lt-terms]'))return;const b=document.createElement('button');b.type='button';b.dataset.ltTerms='1';b.textContent='利用規約・クレジット';b.onclick=open;host.append(b)}
function open(){if(d.open)return;previousFocus=document.activeElement;q('ltConsent').hidden=accepted;q('ltTermsClose').hidden=!accepted;d.showModal();d.scrollTop=0;}
function start(){if(started||!accepted)return;started=true;if(d.open)d.close();const s=document.createElement('script');s.textContent=game.textContent;game.replaceWith(s);addButton(document.querySelector('.header-actions'));addButton(q('optionsDialog'));addButton(q('rmFinalDialog'));const f=document.querySelector('footer');if(f)f.textContent='LAST-TWO / 規約・素材クレジットは画面上部から閲覧できます。公開前確認版。';document.documentElement.dataset.ltTermsStarted='1';}
check.onchange=()=>{agree.disabled=!check.checked};
agree.onclick=()=>{if(!check.checked)return;accepted=true;try{localStorage.setItem(key,version);if(localStorage.getItem(key)!==version)throw Error('storage unavailable');status.textContent='同意をこの端末に保存しました。'}catch(_){status.textContent='同意は今回の起動中のみ有効です。'}start()};
q('ltDecline').onclick=()=>{check.checked=false;agree.disabled=true;status.textContent='同意しない場合はゲームを開始できません。このページを閉じるか、規約を再確認してください。'};
q('ltTermsClose').onclick=()=>{if(accepted)d.close()};
d.addEventListener('cancel',e=>{if(!accepted)e.preventDefault()});
d.addEventListener('close',()=>{if(!accepted){open();return}if(previousFocus?.isConnected)previousFocus.focus()});
if(accepted)start();else open();
})();

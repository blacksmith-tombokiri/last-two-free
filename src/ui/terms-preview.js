/* PA-04 candidate UI. The preview builder keeps gameplay script inert until consent. */
(()=>{
'use strict';
const version='1.1', key='last-two.terms.accepted', game=document.getElementById('ltGatedGame');
// Set an operator-approved public business email only after receipt testing.
const rightsEmail='';
const d=document.createElement('dialog');d.id='ltTerms';d.setAttribute('aria-labelledby','ltTermsTitle');
d.style.cssText='color:#f5f3e8;background:#19282d;border:1px solid #657a81;border-radius:12px;width:min(720px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;padding:20px';
d.innerHTML=`<h2 id="ltTermsTitle">LAST-TWO / 利用規約・プライバシー・素材クレジット</h2><p>規約バージョン：1.1</p>
<h3>第1条　利用目的・同意</h3><p>LAST-TWO FREEは、麻雀の対局および学習を目的とした無料ゲームです。現金その他の財産を賭ける機能はありません。</p><p>利用者は、本規約を読み、その内容を遵守することに同意したうえで利用するものとします。規約に重要な変更がある場合は、改めて同意を求めます。</p>
<h3>第2条　素材・権利</h3><p>本ゲームおよび収録素材に関する権利は、それぞれの権利者に帰属します。</p><p>組み込まれた第三者音源について、以下の行為を禁止します。</p><ul><li>音源ファイルの抽出およびゲーム外での利用</li><li>素材としての再配布・販売</li><li>制作者または権利者の偽称</li><li>他の利用者の権利を妨げる著作権管理団体、Content ID等への登録</li><li>AI学習用素材としての利用</li></ul><p>素材を別途利用する場合は、正規配布元から取得し、その利用規約に従ってください。</p><p>なお、CC0・OFL・MIT等のライセンスにより別途認められている権利および法令上の権利を制限するものではありません。</p>
<h3>第3条　データ保存・外部サービス</h3><p>対局データ、設定情報および規約への同意情報は、原則として利用者の端末内に保存されます。手牌・牌譜・セーブデータ・ユーザーネーム・設定の具体的な値は利用状況の計測として外部送信しません。利用状況の計測を行う場合は、OPTIONSで別途任意の許可を得た範囲で、利用イベントとブラウザを区別するためのランダムなID等を外部分析サービスに送信します。計測への許可は本規約への同意には含まれません。許可しなくてもすべてのゲーム機能を利用でき、いつでも撤回できます。詳細は下記のプライバシー通知およびOPTIONSで確認できます。</p><p>ブラウザの設定、データ削除、ゲームの更新等により、保存内容が失われる場合があります。</p><p>配信に使用するホスティングサービスおよび外部リンク先には、各サービスの利用規約・プライバシーポリシーが適用されます。</p><p>運営者が報告等を通じて取得した情報は、調査、返信、権利保護および必要な対応のために利用します。</p>
<h3>第4条　運営・免責</h3><p>運営者は、不具合修正、権利保護その他必要な理由により、本ゲームの仕様変更、素材の差し替え、公開停止等を行う場合があります。</p><p>本ゲームの正確性、継続的な提供およびすべての利用環境における動作を保証するものではありません。</p><p>法令上免責が認められない責任については、この限りではありません。</p>
<h3>第5条　規約違反への対応</h3><p>運営者は、規約違反または権利侵害を確認した場合、その内容を調査・記録し、必要に応じて修正、公開停止、削除要請、権利者への連絡その他適切な対応を行います。</p>
<h3>プライバシー通知（利用状況の計測）</h3><div id="ltPrivacyNotice"></div><h3>音楽・効果音</h3><p>BGM：<a href="https://musmus.main.jp/" target="_blank" rel="noopener noreferrer">MusMus</a>（watson） / The entrance of Queen of fate・予兆</p><p>OpenTracks（旧DOVA-SYNDROME）：<a href="https://opentracks.com/bgm/detail/11143" target="_blank" rel="noopener noreferrer">KATANA</a>・<a href="https://opentracks.com/bgm/detail/12430" target="_blank" rel="noopener noreferrer">合戦の時</a> / shimtone、<a href="https://opentracks.com/bgm/detail/17689" target="_blank" rel="noopener noreferrer">Routine</a> / gooset</p><p>効果音：<a href="https://soundeffect-lab.info/sound/anime/" target="_blank" rel="noopener noreferrer">効果音ラボ</a>（ティンパニロール・ロールの閉め）。基本効果音5種：<a href="https://tnosite.com/board-game_casino_mahjong_sound-effects-2/" target="_blank" rel="noopener noreferrer">Tスタ</a>（打牌：牌を置く・その４、ツモ：麻雀牌を一つ倒す音、リーチ打牌：点棒を置く・その１、副露：麻雀牌の塊を置く音・その２、和了：麻雀牌を倒す音。個別素材名は利用者申告と公式掲載名で確認、原本照合は未完了）。</p>
<h3>画像・書体・ライブラリ</h3><p>牌画：<a href="https://github.com/FluffyStuff/riichi-mahjong-tiles" target="_blank" rel="noopener noreferrer">FluffyStuff</a>（CC0 1.0、背面色調整）。卓布：<a href="https://ambientcg.com/view?id=Fabric081A" target="_blank" rel="noopener noreferrer">ambientCG Fabric081A</a>（CC0 1.0）。書体：BIZ UDPゴシック（SIL OFL 1.1）。内蔵麻雀ライブラリ：kobalab（MIT）。</p><details><summary>内蔵フォント・ライブラリのライセンス原文</summary><pre id="ltLicenseText" style="white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px"></pre></details>
<h3>権利侵害・規約違反の報告</h3><p id="ltPrivateReportBox" hidden>非公開報告窓口：<a id="ltPrivateReportLink">メールで報告する</a>。対象URL、問題の概要、該当する素材・権利、返信先をお知らせください。音源ファイルや不要な個人情報は送信しないでください。</p><p>一般的な不具合報告：<a id="ltReportLink" href="https://github.com/blacksmith-tombokiri/last-two-free/issues/new?title=Bug%20report" target="_blank" rel="noopener noreferrer">GitHub Issuesを開く</a>。投稿は公開されるため、権利侵害報告、個人情報、音源ファイル、非公開情報は投稿しないでください。</p>
<p id="ltTermsStatus" role="status" aria-live="polite"></p><div id="ltConsent"><label><input id="ltAgreeCheck" type="checkbox"> 利用規約を読み、遵守することに同意します。</label><div class="actions"><button id="ltAgree" type="button" disabled>同意して開始</button><button id="ltDecline" type="button">同意しない</button></div></div><button id="ltTermsClose" type="button" hidden>閉じる</button>`;
document.body.append(d);
const q=id=>document.getElementById(id),status=q('ltTermsStatus'),check=q('ltAgreeCheck'),agree=q('ltAgree');
q('ltLicenseText').textContent=q('ltTermsLicenses').textContent;
// Share the same disclosure as OPTIONS without duplicating element IDs.
const privacy=document.getElementById('analyticsPrivacyNotice');
if(privacy){for(const child of privacy.children)q('ltPrivacyNotice').append(child.cloneNode(true));}
else q('ltPrivacyNotice').textContent='計測に関する通知はOPTIONSでご確認ください。計測への同意は任意です。';
if(/^[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(rightsEmail)){
 const link=q('ltPrivateReportLink');link.href='mailto:'+rightsEmail+'?subject='+encodeURIComponent('LAST-TWO FREE 権利侵害・規約違反報告');link.textContent=rightsEmail+'（メールで報告）';q('ltPrivateReportBox').hidden=false;
}
let started=false, accepted=false, previousFocus=null;
try{accepted=localStorage.getItem(key)===version}catch(_){status.textContent='同意を保存できない環境です。毎回同意してください。'}
function addButton(host){if(!host||host.querySelector('[data-lt-terms]'))return;const b=document.createElement('button');b.type='button';b.dataset.ltTerms='1';b.textContent='利用規約・プライバシー・クレジット';b.onclick=open;host.append(b)}
function open(){if(d.open)return;previousFocus=document.activeElement;q('ltConsent').hidden=accepted;q('ltTermsClose').hidden=!accepted;d.showModal();d.scrollTop=0;}
function start(){if(started||!accepted)return;started=true;if(d.open)d.close();const s=document.createElement('script');s.textContent=game.textContent;game.replaceWith(s);addButton(document.querySelector('.header-actions'));addButton(q('optionsDialog'));addButton(q('rmFinalDialog'));const f=document.querySelector('footer');if(f)f.textContent='LAST-TWO / 規約・プライバシー・素材クレジットは画面上部から閲覧できます。';document.documentElement.dataset.ltTermsStarted='1';}
check.onchange=()=>{agree.disabled=!check.checked};
agree.onclick=()=>{if(!check.checked)return;accepted=true;try{localStorage.setItem(key,version);if(localStorage.getItem(key)!==version)throw Error('storage unavailable');status.textContent='同意をこの端末に保存しました。'}catch(_){status.textContent='同意は今回の起動中のみ有効です。'}start()};
q('ltDecline').onclick=()=>{check.checked=false;agree.disabled=true;status.textContent='同意しない場合はゲームを開始できません。このページを閉じるか、規約を再確認してください。'};
q('ltTermsClose').onclick=()=>{if(accepted)d.close()};
d.addEventListener('cancel',e=>{if(!accepted)e.preventDefault()});
d.addEventListener('close',()=>{if(!accepted){open();return}if(previousFocus?.isConnected)previousFocus.focus()});
if(accepted)start();else open();
})();

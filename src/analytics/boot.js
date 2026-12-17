// Explicit startup after all gameplay UI is initialized (and Terms gate, if built).
// No modal or gameplay gate. Render the independent setting after Terms and game startup.
(()=>{
 const allow=$('analyticsAllow'),deny=$('analyticsDeny'),status=$('analyticsConsentStatus');
 if(!allow||!deny||!status)return;
 function render(){
  const s=LTConsent.status();
  const labels={unset:'OFF（未選択）',off:'OFF（拒否済み）',on:'ON（許可済み）',unavailable:'OFF（本番URL以外）',error:'OFF（保存エラー）',terms:'OFF（現行規約の同意を確認できません）'};
  const warnings={'deny-storage':'拒否の保存に失敗しました。このタブでは停止しました。他のタブを閉じ、サイトデータを削除してください。','identity-storage':'計測IDの削除を確認できません。拒否または許可を再試行してください。','grant-storage':'許可を保存できませんでした。計測は停止しています。'};
  status.textContent=labels[s.state]+(s.enabled?'':' / 計測機能は準備中です。')+(s.issue?' '+warnings[s.issue]:'');
  allow.disabled=s.state==='unavailable'||s.state==='on'||s.state==='terms';
  deny.disabled=s.state==='unavailable'||(s.state==='off'&&!s.issue);
 }
 allow.addEventListener('click',e=>{if(e.isTrusted){LTConsent.choose(true);render();}});
 deny.addEventListener('click',e=>{if(e.isTrusted){LTConsent.choose(false);render();}});
 globalThis.addEventListener('storage',e=>{if(e.key===null||e.key===LTAnalyticsConsent.key||e.key==='last-two.terms.accepted')render();});
 globalThis.addEventListener('pageshow',render);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});
 render();
})();
// Only user-committed changes on named controls, not initialization, backups or synthetic events.
const ltAnalyticsSettings=Object.freeze({discardMode:'discard',liveDiscardMode:'discard',speed:'speed',liveSpeed:'speed',optStandings:'standings',optConditions:'conditions',optReplayReveal:'reveal',optReplayDiscards:'discards',optMotion:'motion',optSE:'se',seVolume:'seVolume',rmOptBgm:'bgm',rmBgmVolume:'bgmVolume',rmOptLive:'commentary',rmOptAnalysis:'commentary',rmOptFrequency:'commentary',rmLiveCommentaryToggle:'commentary',rmAnalysisToggle:'commentary'});
document.addEventListener('change',e=>{if(e.isTrusted&&!analyticsExcludedLaunch&&selectedMenu!=='dev'&&Object.hasOwn(ltAnalyticsSettings,e.target?.id))LTAnalytics.setting(ltAnalyticsSettings[e.target.id]);});

// Explicit startup after all gameplay UI is initialized (and Terms gate, if built).
LTAnalytics.open(globalThis.innerWidth);
// Only user-committed changes on named controls, not initialization, backups or synthetic events.
const ltAnalyticsSettings=Object.freeze({discardMode:'discard',liveDiscardMode:'discard',speed:'speed',liveSpeed:'speed',optStandings:'standings',optConditions:'conditions',optReplayReveal:'reveal',optReplayDiscards:'discards',optMotion:'motion',optSE:'se',seVolume:'seVolume',rmOptBgm:'bgm',rmBgmVolume:'bgmVolume',rmOptLive:'commentary',rmOptAnalysis:'commentary',rmOptFrequency:'commentary',rmLiveCommentaryToggle:'commentary',rmAnalysisToggle:'commentary'});
document.addEventListener('change',e=>{if(e.isTrusted&&!analyticsExcludedLaunch&&selectedMenu!=='dev'&&Object.hasOwn(ltAnalyticsSettings,e.target?.id))LTAnalytics.setting(ltAnalyticsSettings[e.target.id]);});

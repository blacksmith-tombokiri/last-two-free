async function init(){if(Freeplay)return Freeplay;
 const M=vendorRequire('@kobalab/majiang-core'),AI=vendorRequire('@kobalab/majiang-ai');
 if(typeof M.Game!=='function'||typeof M.rule!=='function'||typeof M.Util?.xiangting!=='function'||typeof AI!=='function')throw Error('内蔵ライブラリ形式が一致しません');
 const R=localRequire('./rules'),E=localRequire('./engine-factory')(M,AI,R);
 Freeplay=localRequire('./freeplay').createFreeplay(E,R,M);
 $('libstatus').textContent='内蔵ライブラリ準備完了：majiang-core 1.4.1 / majiang-ai 1.3.0（オフライン）';return Freeplay;
}

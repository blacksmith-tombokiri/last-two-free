// P1: independent namespace, no mutation of the legacy UI/game globals.
const LTRotation = (()=>{
 'use strict';
 const players=Object.freeze(['YOU','A','B','C']);
 const names=Object.freeze({YOU:'YOU',A:'CPU A',B:'CPU B',C:'CPU C'});
 const formats=Object.freeze({STANDARD:4,LONG:3});
 const copy=x=>JSON.parse(JSON.stringify(x));
 const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
 const assert=(ok,msg)=>{if(!ok)throw Error('ROTATION MATCH: '+msg);};
 const seat=x=>Number.isInteger(x)&&x>=0&&x<4;
 const seed=x=>Number.isInteger(x)&&x>=0&&x<=0xffffffff;
 const byPlayer=fn=>Object.fromEntries(players.map(p=>[p,fn(p)]));
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 return Object.freeze({players,names,formats,copy,freeze,assert,seat,seed,byPlayer,same});
})();

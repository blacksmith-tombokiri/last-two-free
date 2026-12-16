const cache=Object.create(null);
function localRequire(name){if(cache[name])return cache[name].exports;if(!Object.hasOwn(factories,name))throw Error('未知のモジュール: '+name);const m={exports:{}};cache[name]=m;factories[name](m,m.exports,localRequire);return m.exports;}
let game=null, Freeplay=null, loading=null, diagnostic=null;

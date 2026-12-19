// Independent, bounded career store. No silent pruning; optimistic conflict checks.
const LTRotationCareerStore=(()=>{
 const C=LTRotation,E=LTRotationCareer,key='last-two.rm.career.v1',max=2*1024*1024,limit=10000;
 function normalize(d){C.assert(d?.format==='LAST-TWO-RM-career'&&d.version===1&&Array.isArray(d.entries)&&d.entries.length<=limit,'戦績形式・件数上限不正');const m=new Map();for(const row of d.entries){const e=E.validate(row),old=m.get(e.sessionId);C.assert(!old||C.same(old,e),'同一セットIDの戦績が不一致');m.set(e.sessionId,e);}const suppressed=d.suppressed??[];C.assert(Array.isArray(suppressed)&&suppressed.length<=limit&&suppressed.every(x=>typeof x==='string'&&x.length>0&&x.length<=128),'リセット情報不正');return {format:'LAST-TWO-RM-career',version:1,entries:[...m.values()],suppressed:[...new Set(suppressed)].filter(x=>!m.has(x))};}
 function parse(raw){C.assert(typeof raw==='string'&&new TextEncoder().encode(raw).length<=max,'戦績容量上限2MiB');return normalize(JSON.parse(raw));}
 function empty(){return normalize({format:'LAST-TWO-RM-career',version:1,entries:[]});}
 class Store{constructor(storage=()=>localStorage){this.storage=storage;}read(){const raw=this.storage().getItem(key);return {raw,data:raw===null?empty():parse(raw)};}
 write(raw,d){const text=JSON.stringify(normalize(d));parse(text);const s=this.storage();C.assert(s.getItem(key)===raw,'戦績保存競合');s.setItem(key,text);C.assert(s.getItem(key)===text,'戦績保存照合失敗');return text;}
 record(entry){const e=E.validate(entry),{raw,data}=this.read(),old=data.entries.find(x=>x.sessionId===e.sessionId);if(old){C.assert(C.same(old,e),'同一セットIDの戦績が不一致');return 'duplicate';}if(data.suppressed.includes(e.sessionId))return 'suppressed';data.entries.push(e);this.write(raw,data);return 'recorded';}
 prepareMerge(incoming,expected){const {raw,data}=this.read();if(expected!==undefined)C.assert(expected===raw,'戦績保存競合');const other=normalize(incoming),m=new Map(data.entries.map(e=>[e.sessionId,e]));let added=0;for(const e of other.entries){const old=m.get(e.sessionId);C.assert(!old||C.same(old,e),'同一セットIDの戦績が不一致');if(!old){m.set(e.sessionId,e);added++;}}data.entries=[...m.values()];data.suppressed=[...new Set([...data.suppressed,...other.suppressed])].filter(x=>!m.has(x));const text=JSON.stringify(normalize(data));parse(text);return {raw,text,added};}
 merge(incoming,expected){const {raw,text,added}=this.prepareMerge(incoming,expected);this.write(raw,JSON.parse(text));return added;}
 reset(ids=[]){const {raw,data}=this.read();data.entries=[];data.suppressed=[...new Set([...data.suppressed,...ids])];this.write(raw,data);}
 }
 return Object.freeze({key,max,limit,parse,Store});
})();

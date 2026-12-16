// Whole-snapshot atomic replacement; optimistic comparison catches stale tabs.
const LTRotationSave=(()=>{
 const C=LTRotation,key='last-two.rm.save.v1',max=8*1024*1024;
 function parse(raw){C.assert(typeof raw==='string'&&new TextEncoder().encode(raw).length<=max,'セーブ容量上限8MiB');const d=JSON.parse(raw);C.assert(d?.format==='LAST-TWO-RM-save'&&d.version===1&&[LTRotationReplay.v37Version,LTRotationReplay.v36Version,LTRotationReplay.cpuVersion,LTRotationReplay.v34Version,LTRotationReplay.v33Version,LTRotationReplay.v32Version,LTRotationReplay.v31Version,LTRotationReplay.v2Version,LTRotationReplay.legacyVersion].includes(d.cpuVersion)&&Array.isArray(d.matches)&&Array.isArray(d.seeds)&&typeof d.sessionId==='string'&&typeof d.startedAt==='string','未対応セーブ形式');const {checksum,...body}=d;C.assert(typeof checksum==='string'&&checksum===signature(body),'セーブ整合性チェック不一致');return LTRotationSession.Session.restore(body);}
 function serialize(session){const raw=JSON.stringify(session.snapshot());parse(raw);return raw;}
 class Store{constructor(storage=()=>localStorage){this.storage=storage;this.expected=undefined;}
  inspect(){const raw=this.storage().getItem(key);return {raw,session:raw===null?null:parse(raw)};}
  adopt(raw){this.expected=raw;}
  write(session){const raw=serialize(session),s=this.storage();C.assert(this.expected!==undefined&&s.getItem(key)===this.expected,'保存競合：別タブ等で更新されました');s.setItem(key,raw);C.assert(s.getItem(key)===raw,'保存内容照合失敗');this.expected=raw;return raw;}
  clear(raw){const s=this.storage();C.assert(s.getItem(key)===raw,'保存競合');s.removeItem(key);C.assert(s.getItem(key)===null,'削除失敗');this.expected=null;}
 }
 return Object.freeze({key,max,parse,serialize,Store});
})();

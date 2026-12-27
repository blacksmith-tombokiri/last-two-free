
const ltCompact91=matchMedia('(max-width:1000px),(max-height:550px)');
window.LT82=(()=>{
const TableParts=(()=>{
// LAST-TWO PA-10.8.1.4. Seat order: self, right, opposite, left.
// Layout is independent of the DOM, game state and animation clock.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const halfPi = Math.PI / 2;
const turns = seat => (4 - seat) % 4;

function discard(seat, i, w, riichiIndex = -1, mobile = false) {
  const row = Math.floor(i / 6), col = i % 6, tilted = i === riichiIndex;
  const offset = Math.floor(riichiIndex / 6) !== row ? 0 :
    tilted ? .18 : i > riichiIndex ? .36 : 0;
  const side = seat % 2 !== 0;
  const pitch = side ? Math.ceil(w * 1.18 * Math.sin(Math.PI / 3)) + 2 : w + 1;
  const gutter = mobile && side ? 2 : 0;
  const along = (col - 2.5) * (pitch+gutter) + w * offset;
  const depth = side ? 104 + w * .68 + row * (w * 1.36 + 2 + gutter) :
    74 + w * .59 + row * (Math.ceil(w * 1.54 * Math.sin(Math.PI / 3)) + 2);
  return [[along,depth,-along,-depth][seat], [depth,-along,-depth,along][seat],
          turns(seat) + Number(tilted)];
}

// Each discard has a key. A claimed tile can keep its slot via hidden:true.
function rivers(rows, w, cy, riichi = []) {
  const list = [], slots = [];
  rows.forEach((row, seat) => {
    slots[seat] = row.map(({key, hidden}, i) => {
      const [x, y, a] = discard(seat, i, w, riichi[seat]);
      if (!hidden) list.push([key, x, y + cy, w, a]);
      return [x, y + cy, a];
    });
  });
  list.sort((a, b) => a[2] - b[2]);
  return {list, slots};
}

// A group has its own keys and called index. The fourth tile of a kakan
// is separate, so an added red five does not replace its called counterpart.
function group(kind, keys, called, extra) {
  const length = kind === 'closed' || kind === 'open' ? 4 : 3;
  if (!['chi','pon','open','closed','add'].includes(kind) || keys.length !== length ||
      (kind !== 'closed' && (!Number.isInteger(called) || called < 0 || called >= length)))
    throw new RangeError('Invalid meld');
  const tiles = keys.slice();
  if (kind === 'closed') {
    tiles[0] = tiles[3] = 'back';
    called = -1;
  }
  return {kind, tiles, called, extra: kind === 'add' ? (extra ?? tiles[called]) : null};
}

function units(g) { return g.tiles.length + (g.called < 0 ? 0 : .36); }
const meldRatio = .87;
function rackSpan(groups, w) {
  return groups.reduce((v, g) => v + units(g)*meldRatio*w + g.tiles.length + .12*w, 0);
}

function ownMelds(groups, start, bottom, w) {
  const parts = [], mw = w * meldRatio;
  let mx = start;
  groups.forEach((g, index) => {
    g.tiles.forEach((key, i) => {
      const a = Number(i === g.called), u = mw * (a ? 1.36 : 1);
      const x = mx + u/2, y = bottom - (a ? mw : mw*1.36)/2;
      if (a && g.extra) parts.push({key:g.extra, x, y:y-mw*1.153, w:mw, a, index, extra:true});
      parts.push({key, x, y, w:mw, a, index, extra:false});
      mx += u + 1;
    });
    mx += w*.12;
  });
  return parts;
}

function opponentMelds(seat, groups, layout, deep = true) {
  if (!groups.length) return [];
  const side = 2 - seat, orientation = turns(seat);
  const rot = -side * Math.atan(.05), angle = orientation*halfPi + rot;
  const ux = Math.cos(angle), uy = Math.sin(angle), many = groups.length > 1;
  const pc=layout.height===990;
  const nominal=28*meldRatio*(side&&pc?1.15:1);
  // Leave room for the standing tiles even in a four-kan layout.
  // Side melds extend downward by .105 of the tile width.
  const spacing = side ? (pc?4.15:3.8) : .9;
  const gap = groups.reduce((v,g) => v + g.tiles.length*spacing, 0) + (groups.length-1)*5;
  const span = groups.reduce((v,g) => v + units(g), 0);
  const budget = (side ? (pc?[0,112,218,300,396]:[0,96,189,252,330]) : [0,110,180,265,345])[groups.length];
  const w = Math.min(nominal, (budget-gap)/span);
  const y0 = side < 0 ? (layout.height===990?492:438) : side > 0 ? (layout.height===990?10:18) : 24;
  const x0 = side ? side * layout.sideX(layout.sideStart+y0) : -206;
  let cur = 0;
  const parts = [];
  for (let index=groups.length-1; index>=0; index--) {
    const g = groups[index];
    for (let i=g.tiles.length-1; i>=0; i--) {
      const across = i === g.called, len = w*(across ? 1.36 : 1);
      // Offset along the local normal to line up the bottom edges.
      const edge = across ? .18*w : 0;
      const x = x0-ux*(cur+len/2)-uy*edge, y = y0-uy*(cur+len/2)+ux*edge;
      const a = orientation + Number(across);
      parts.push({key:g.tiles[i], x, y, w, a, rot, index, extra:false});
      if (across && g.extra) {
        const d = w*(side ? 1.055 : deep ? 1.15 : 1.05);
        parts.push({key:g.extra, x:x+uy*d, y:y-ux*d, w, a, rot, index, extra:true});
      }
      cur += len+spacing;
    }
    cur += 5;
  }
  return parts.sort((a,b) => a.y-b.y);
}

function indicatorCount(count) {
  return clamp(Number.isFinite(count) ? count : 1, 1, 5);
}
function kanOpening(before, ms, animated) {
  const part = animated ? clamp((ms-180)/180,0,1) : Number(ms >= 180);
  return indicatorCount(Math.floor(indicatorCount(before)) + part);
}
function indicators(keys, shown, w) {
  return Array.from({length:5}, (_,i) => ({
    x:(i-2)*(w+2), y:63, w, key:keys[i] ?? 'back',
    progress:keys[i] ? clamp(indicatorCount(shown)-i,0,1) : 0
  }));
}

function drawIndicators(c, renderer, label, keys, shown, w, left, zoom, deposits, honba) {
  const {box,flip} = renderer;
  c.save();
  try {
    c.translate(left+91*zoom,0);
    c.scale(zoom,zoom);
    box(0,51,170,94,9,'#0b2639ed');
    label('供託 '+deposits+'本',-39,21,deposits>9?16:19,'#ffda90');
    label(honba+'本場',43,21,honba>9?16:19,'#ffda90');
    box(4,21,1,17,0,'#72899d');
    for (const p of indicators(keys,shown,w)) flip(p.key,p.x,p.y,p.w,p.progress);
  } finally { c.restore(); }
}

return Object.freeze({discard,rivers,group,rackSpan,ownMelds,opponentMelds,indicatorCount,kanOpening,indicators,drawIndicators});
})();
const TableLayout=(()=>{
 const profiles={
  mobile:{height:670,center:285,zoom:1,hand:602,sideStart:94,sideInset:118},
  pc:{height:990,center:420,zoom:1.23,hand:916,sideStart:175,sideInset:105}
 };
 function create(mode,width,height){
  const p=profiles[mode],scale=Math.min(height/p.height,width/990),x=width/2,y=(height-p.height*scale)/2;
  const fullWidth=width/scale,half=fullWidth/2;
  const sideAxis=p.sideStart+236;
  const sideX=v=>half-p.sideInset+(v-sideAxis)*.05;
  function local(e,cv){
   const r=cv.getBoundingClientRect();
   return [((e.clientX-r.left)*cv.width/r.width-x)/scale,((e.clientY-r.top)*cv.height/r.height-y)/scale];
  }
  function pick(e,cv,hits,stretch){
   const [px,py]=local(e,cv);
   return hits.find(([cx,i,w,cy=p.hand])=>Math.abs(px/stretch-cx)<=w*.5&&Math.abs(py-cy)<=w*.7)?.[1]??-1
  }
  return {...p,scale,x,y,fullWidth,half,sideX,local,pick,
   indicator(e,cv){let [a,b]=local(e,cv),u=(a+half)/p.zoom,v=b/p.zoom;return u>=6&&u<=176&&v>=4&&v<=98}}
 }
 return Object.freeze({create,discard:TableParts.discard})
})();

async function decodeArtwork(sources) {
  const images = Object.create(null);
  await Promise.all(Object.entries(sources).map(async ([key, src]) => {
    const image = new Image();
    image.src = src;
    try {
      await image.decode();
    } catch (cause) {
      throw new Error('画像の読み込みに失敗しました（' + key + '）', {cause});
    }
    images[key] = image;
  }));
  return Object.freeze(images);
}

function createTileRenderer(c, images) {
  const ratio = 1.36;
  let scale = 1, depth = true, reserve = null;
  let sine = Math.sin(Math.PI / 3), cosine = Math.cos(Math.PI / 3);

  // scale includes the device pixel ratio. Shadow lengths use backing pixels.
  function setView(pixelScale, degrees = 60, relief = true, onBounds = null) {
    if (!(Number.isFinite(pixelScale) && pixelScale > 0 &&
          Number.isFinite(degrees) && degrees > 0 && degrees <= 90)) {
      throw new RangeError('Invalid tile projection');
    }
    scale = pixelScale;
    depth = relief;
    reserve = onBounds;
    const radians = degrees * Math.PI / 180;
    sine = Math.sin(radians);
    cosine = Math.cos(radians);
  }

  function box(x, y, w, h, r, fill) {
    c.beginPath();
    c.roundRect(x - w / 2, y - h / 2, w, h, r);
    c.fillStyle = fill;
    c.fill();
  }
  function grad(x, y, u, v, ...colors) {
    const g = c.createLinearGradient(x, y, u, v);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function face(points, fill, edge = '#142b40aa') {
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
    c.strokeStyle = edge;
    c.lineWidth = .9;
    c.lineJoin = 'round';
    c.stroke();
  }

  // turns rotates the artwork in quarter turns. rotation rotates the entire
  // projected body in radians. flat is used for the rack and exposed melds.
  function tile(key, x, y, w, turns = 0, flat = false, rotation = 0) {
    const image = Object.hasOwn(images, key) ? images[key] : images.unknown;
    if (!image) throw new Error('Missing tile: ' + key);
    reserve?.(x, y, w * (rotation ? 1 : .75), w * .91);
    const h = w * ratio, back = key === 'back';
    const d = depth ? w * (flat ? .105 : .18) : 0;
    const u = turns % 2 ? h : w, v = turns % 2 ? w : h, r = w * .085;
    c.save();
    try {
      c.translate(x, y);
      c.rotate(rotation);
      c.scale(1, flat ? 1 : sine);
      if (depth) {
        c.shadowColor = '#03111cd9';
        c.shadowBlur = w * .15 * scale;
        c.shadowOffsetY = w * .09 * scale;
        box(0, d, u, v, r, '#0a2438');
        c.shadowColor = 'transparent';
        box(0, d, u, v, r, grad(-u/2, 0, u/2, 0, '#173d5b','#5897bb','#245574','#12324b'));
        box(0, d * .66, u, v, r, grad(-u/2, 0, u/2, 0, '#918679','#e5dac4','#c5b69a','#8a8174'));
      }
      box(0, 0, u, v, r, back
        ? grad(0, -v/2, 0, v/2, '#689abc','#356387')
        : grad(0, -v/2, 0, v/2, '#fffef6','#f5f2e8','#ede8da'));
      c.strokeStyle = back ? '#254a65' : '#bdb7a8';
      c.lineWidth = .65;
      c.stroke();
      c.clip();
      c.rotate(turns * Math.PI / 2);
      c.drawImage(image, -w * .49, -h * .49, w * .98, h * .98);
    } finally { c.restore(); }
  }

  function handTile(key, x, y, w) {
    c.save();
    try {
      if (depth) box(x, y-w*.67, w, w*.14, w*.055,
        grad(0, y-w*.74, 0, y-w*.60, '#fcf9e9','#b6a98e'));
      tile(key, x, y, w, 0, true);
    } finally { c.restore(); }
  }

  // side: -1 left, 0 opposite, +1 right. Mirror the body, never the artwork.
  function standing(x, y, w, side = 0) {
    if (!depth) return tile('back', x, y + (side ? 0 : 2), w * .87, side ? 1 : 2);
    reserve?.(x, y, w, w * 1.2);
    c.save();
    try {
      c.translate(x, y);
      c.scale(side || 1, 1);
      const h = w * 1.34 * cosine, d = w * .67 * sine, a = w * .49;
      const blue = grad(0,0,0,h,'#6597bf','#336994','#174260');
      const ivory = grad(0,-d,0,0,'#fffef5','#e1d6bb');
      c.shadowColor = '#021321bb';
      c.shadowBlur = 4 * scale;
      c.shadowOffsetY = 3 * scale;
      if (side) {
        const b = w * .52, u = b * .05;
        box(0,h*.6,d+h*.73,w,3,'#122a3b');
        c.shadowColor = 'transparent';
        face([[-u,-b],[u,b],[u-h*.84,b+h],[-u-h*.84,-b+h]],blue);
        face([[u,b],[u+d,b-3],[u+d-h*.84,b+h-3],[u-h*.84,b+h]],grad(0,b,d,b+h,'#a6a18f','#ede5ce'));
        face([[-u,-b],[d-u,-b-3],[d+u,b-3],[u,b]],grad(-u,0,d,0,'#e1d6bd','#fffef4','#f0e8d5'));
        face([[-u,-b],[4-u,-b-.6],[u+4,b-.6],[u,b]],'#5487a9','#37688e');
      } else {
        box(0,h*.5,w,h,2,blue);
        c.shadowColor = 'transparent';
        c.strokeStyle = '#123552';
        c.stroke();
        box(0,-d/2,w,d,2,ivory);
        c.strokeStyle = '#7f806e';
        c.stroke();
        box(0,-1,a*2,3,1,'#6495b6');
      }
    } finally { c.restore(); }
  }

  // Rotate around the long axis, exposing the side at the halfway point.
  function flip(key, x, y, w, progress) {
    const p = Math.min(1, Math.max(0, progress));
    const t = (1 - Math.cos(Math.PI * p)) / 2;
    const cos = Math.cos(Math.PI * t), sin = Math.sin(Math.PI * t);
    c.save();
    try {
      c.translate(x, y - 2 * sin);
      if (sin > .001) {
        const width = w * (Math.abs(cos) + .25 * sin);
        box(0,0,width,ratio*w*sine,2,grad(-width/2,0,width/2,0,'#477598','#ddd1b7','#fff4da','#958972'));
      }
      c.translate(-Math.sign(cos)*w*.12*sin, 0);
      c.scale(Math.max(.001, Math.abs(cos)), 1);
      tile(cos > 0 ? 'back' : key, 0, 0, w);
    } finally { c.restore(); }
  }
  return Object.freeze({setView, tile, handTile, standing, flip, box, grad, face});
}

const Motion=(()=>{
 const lift=70, flight=140, landed=lift+flight, reveal=180;
 const lengths=[landed,reveal,reveal,reveal,reveal,reveal,reveal,landed,landed+reveal,landed,250,landed,landed,landed];
 function duration(mode,flip){return flip&&mode>=3&&mode<=5?2*reveal:lengths[mode]}
 function ease(x){
   if(x<=0||x>=1)return x<=0?0:1;
   let lo=0,hi=1;
   for(let i=0;i<12;i++){
     const q=(lo+hi)/2;
     if(q*q*(1.74-.74*q)<x)lo=q;else hi=q;
   }
   return hi*hi*(3-2*hi);
 }
 function sample(mode,ms){
   return {f:ease(ms/(mode===10?250:reveal)),take:ease(ms/lift),
     move:ease((ms-lift)/flight),land:ms>=landed,lifting:ms<=lift,
     stick:ease((ms-landed)/reveal)};
 }
 function clock(){
   let id=0,epoch=0;
   function stop(){epoch++;cancelAnimationFrame(id);id=0}
   function start(next){
     stop();
     const token=epoch;
     let last=performance.now();
     function tick(now){
       if(token!==epoch)return;
       const elapsed=Math.max(0,now-last);
       last=now;
       if(next(elapsed)&&token===epoch)id=requestAnimationFrame(tick);
     }
     id=requestAnimationFrame(tick);
   }
   return {start,stop};
 }
 function delay(){
   let id=0,epoch=0;
   function cancel(){epoch++;clearTimeout(id);id=0}
   function schedule(allowed,run){
     cancel();
     const token=epoch;
     if(allowed())id=setTimeout(()=>{if(token===epoch&&allowed())run()},750);
   }
   return {cancel,schedule};
 }
 // One pointer sequence produces at most one intent. Ignore synthesized clicks.
 function bind(canvas,target,begin,commit,cancel){
   let active=null;
   function abort(){active=null}
   function reject(){abort();cancel()}
   function moved(e){return Math.hypot(e.clientX-active.x,e.clientY-active.y)>10}
   function down(e){
     if(active||!e.isPrimary){reject();return}
     if(!canvas.contains(e.target)||e.button!==0)return;
     const item=target(e);
     if(item===null)return;
     begin(item);
     active={id:e.pointerId,x:e.clientX,y:e.clientY,item};
     if(canvas.hasPointerCapture && !canvas.hasPointerCapture(e.pointerId))
       try{canvas.setPointerCapture(e.pointerId)}catch{}
   }
   function move(e){if(active?.id===e.pointerId&&moved(e))reject()}
   function up(e){
     if(active?.id!==e.pointerId)return;
     const item=active.item;
     if(moved(e)||target(e)!==item){reject();return}
     abort();commit(item);
   }
   function lost(e){if(active?.id===e.pointerId)reject()}
   const listeners=[[window,'pointerdown',down],[canvas,'pointermove',move],
     [canvas,'pointerup',up],[canvas,'pointercancel',lost],[canvas,'lostpointercapture',lost]];
   for(const [el,name,fn] of listeners)el.addEventListener(name,fn,true);
   return {abort,dispose(){abort();for(const [el,name,fn] of listeners)el.removeEventListener(name,fn,true)}};
 }
 return Object.freeze({duration,sample,clock,delay,bind,reveal});
})();
const board=$('table'),play=$('play'),bg=document.createElement('canvas'),ctx=bg.getContext('2d'),strip=$('liveActionStrip'),info=play.querySelector('.info-rail'),rail=play.querySelector('.action-rail');
const ids=['self','right','opposite','left'],art=e=>e.classList.contains('back')?'back':e.dataset.art||'unknown';
let doraFrame=0,previous=null,flip=0;
let images,active=false,gestures,cache=new Map();
function position(e,x,y,w,h){
 for(const [key,val] of Object.entries({left:x-w/2,top:y-h/2,width:w,height:h}))e.style.setProperty(key,val+'px','important')
}
function paint(){
 if(!active||play.hidden||!board.clientWidth)return;
 const W=board.clientWidth,H=board.clientHeight,mob=W>H*1.12;
 const L=TableLayout.create(mob?'mobile':'pc',W,H),s=L.scale,z=L.zoom,d=Math.min(3,Math.max(1.5,devicePixelRatio));
 const X=x=>L.x+x*s,Y=y=>L.y+y*s;
 if(bg.width!==Math.round(W*d)||bg.height!==Math.round(H*d)){bg.width=Math.round(W*d);bg.height=Math.round(H*d)}
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,bg.width,bg.height);
 ctx.setTransform(s*d,0,0,s*d,L.x*d,L.y*d);
 const r=createTileRenderer(ctx,images);r.setView(s*d);
 function label(str,x,y,size,color='#eef7fa'){
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+size+'px system-ui';ctx.fillStyle=color;ctx.fillText(str,x,y)
 }
 const ds=[...$('dora').querySelectorAll('.tile')].map(art);
 const [honba,deposit]=[...$('tableSticks').children].map(e=>Number(e.textContent.replace(/\D/g,'')));
 const count=ds.length,handNo=game?.g?._paipu?.log?.length;
 const animate=!viewing&&previous?.game===game&&handNo===previous.handNo&&previous.count===count-1&&previous.count>0&&$('optMotion').checked&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
 if(animate)flip=performance.now();
 if(viewing||game!==previous?.game||handNo!==previous?.handNo||count<previous?.count)flip=0;
 previous={game,handNo,count};
 const begin=flip;
 function dora(){
  if(begin!==flip)return;
  const fraction=begin?Math.min(1,(performance.now()-begin)/Motion.reveal):1;
  ctx.save();ctx.translate(-L.half,0);ctx.scale(z,z);ctx.beginPath();ctx.rect(6,4,170,94);ctx.clip();ctx.clearRect(6,4,170,94);ctx.restore();
  TableParts.drawIndicators(ctx,r,label,ds,count-1+fraction,30,-L.half,z,(deposit||0)/1000,honba||0);
  if(fraction<1){cancelAnimationFrame(doraFrame);doraFrame=requestAnimationFrame(dora)}else flip=0;
 }
 dora();
 ctx.save();ctx.translate(0,L.center);ctx.scale(z,z);
 r.box(0,0,196,136,9,'#91b0bf');r.box(0,0,193,133,9,'#10293b');
 label($('tableRound').textContent,0,-10,20,'#ffdb91');label($('centerInfo').textContent.replace('残り ','残'),0,12,15);ctx.restore();
 function sprite(e,x,y,w,a=0,mode='flat',rot=0,side=0){
  const key=art(e),wide=a%2!==0;
  const u=w*(wide?1.36:1),v=w*(wide?1:1.36)*(mode==='river'?.866:1);
  position(e,X(x),Y(y),s*u,s*v);
  const id=[key,a,mode,rot,side].join('/');
  if(e._paint===id&&e.firstElementChild?.tagName==='CANVAS')return;
  let src=cache.get(id);
  if(!src){
   src=document.createElement('canvas');src.width=src.height=216;
   const c=src.getContext('2d'),rr=createTileRenderer(c,images);c.translate(108,108);c.scale(2,2);rr.setView(2);
   if(mode==='standing')rr.standing(0,0,40,side);
   else if(mode==='hand')rr.handTile(key,0,0,40);
   else rr.tile(key,0,0,40,a,mode!=='river',rot);
   cache.set(id,src)
  }
  const cv=src.cloneNode();cv.getContext('2d').drawImage(src,0,0);
  cv.style.cssText='left:50%;top:50%;transform:translate(-50%,-50%);width:'+270*w/u+'%;height:'+270*w/v+'%;max-width:none;max-height:none';
  e.prepend(cv);e._paint=id;
  if(!wide&&mode==='hand')e.style.touchAction='none'
 }
 ids.forEach((id,j)=>{
  const root=$(id),score=$('score-'+id),side=2-j;
  const text=q=>score.querySelector(q)?.textContent||'';
  const color=score.querySelector('.active-score')?'#ffda85':'#fff';
  ctx.save();ctx.translate(0,L.center);ctx.scale(z,z);
  if(j%2){label(text('.seatlabel'),side*65,-12,18,color);label(text('.score'),side*65,12,15,color)}
  else label(text('.seatlabel')+'  '+text('.score'),0,j===0?48:-47,17,color);
  if(score.querySelector('.score-riichi')){ctx.save();ctx.rotate(-j*Math.PI/2);r.box(0,j%2?99:71,60,4,2,'white');r.box(0,j%2?99:71,4,4,2,'#cf3540');ctx.restore()}
  ctx.restore();
  const name=root.querySelector('.seat-name');
  if(name){name.style.setProperty('left',X(j%2?side*(L.half-(mob?60:110)):j===2?(mob?174:0):-L.half+60)+'px','important');name.style.setProperty('top',Y(j%2?(mob?114:120):j===2?(mob?74:20):L.hand-100)+'px','important')}
  const rv=[...root.querySelectorAll('.river .tile')],reach=rv.findIndex(e=>e.classList.contains('reach'));
  rv.forEach((e,i)=>{const [x,y,a]=TableParts.discard(j,i,30,reach,mob);
    // Paint nearer tiles last, even on the right where DOM order goes up.
    if(j%2)e.style.zIndex=String(1+(j===1?5-i%6:i%6));
    sprite(e,x*z,L.center+y*z,30*z,a,'river')});
  const sets=[...root.querySelectorAll('.meld')].map(node=>{
   const tiles=[...node.querySelectorAll('.tile:not(.added-tile)')],extra=node.querySelector('.added-tile');
   const kind=({ankan:'closed',kakan:'add',daiminkan:'open'})[node.dataset.kind]||node.dataset.kind;
   const g=TableParts.group(kind,tiles.map(art),tiles.findIndex(e=>e.classList.contains('called')),extra&&art(extra));
   return {...g,nodes:tiles,extraNode:extra}
  });
  const sideParts=j%2?TableParts.opponentMelds(j,sets,L):null;
  const row=[...root.querySelectorAll(j?'.cpu-hand>.tile':'#hand>.tile')],n=sets.length,N=13-3*n;
  // Reserve the draw slot and the full meld strip, including four-tile sets.
  const fixed=TableParts.rackSpan(sets,0), units=TableParts.rackSpan(sets,1)-fixed;
  const span=(N+.23)*1.025+(n?.8:0)+.5+units;
  const w=Math.min(74,(L.fullWidth-38)/15.2,(L.fullWidth-38-fixed)/span);
  const step=w*1.025,start=-(span*w+fixed)/2+w*.5;
  const pos=i=>start+i*step+(i===N?w*.23:0);
  const top=mob?0:43,mag=mob?1:1.15;
  // Keep a clear strip between the last exposed tile and the standing rack.
  const rackW=(row.length>13?26:n&&row.length>N?(mob?24:26):28)*mag;
  const hasBack=row.some(e=>art(e)==='back');
  const stride=rackW*(hasBack?1.04:1.15);
  const edge=sideParts?.length?Math.max(...sideParts.map(p=>side*p.y+p.w*(p.a%2?.55:.73))):0;
  const lo=side>0&&n?edge+9+rackW*.64:mob?31:18;
  const hi=side<0&&n?-edge-9-rackW*(hasBack?1.20:.68):mob?422:490;
  const stepY=Math.min(stride,(hi-lo)/Math.max(1,row.length-1));
  const firstY=Math.min(hi-stepY*(row.length-1),Math.max(lo,226-(row.length-1)*stepY/2));
  row.forEach((e,i)=>{
   if(!j){sprite(e,pos(i),L.hand-(e.classList.contains('discard-selected')?w*.16:0),w,0,'hand');return}
   const back=art(e)==='back';
   if(j===2){
    const width=row.length>13?26:28;
    const x=n?205-row.length*width/2:0;
    sprite(e,(x+(i-(row.length-1)/2)*width)*mag,top+mag*24,width*mag,2,back?'standing':'flat')
   }else{
    const k=i*(row.length>N?12/13:1);
    const originalMobile=mob&&!n;
    const y=L.sideStart+(originalMobile?54+(back?k*25.2+k*k*.30:k*29):firstY+i*stepY);
    const size=originalMobile?(back?24.4+.58*k:row.length>N?26:28):rackW;
    sprite(e,side*L.sideX(y),y,size,j===1?3:1,back?'standing':'flat',-side*Math.atan(.05),side)
   }
  });
  const parts=j?(sideParts||TableParts.opponentMelds(j,sets,L)):TableParts.ownMelds(sets,pos(N)+w*.8,L.hand+w*.65,w);
  const used=new Set();
  for(const p of parts){
    const g=sets[p.index],e=p.extra?g.extraNode:g.nodes.find((v,i)=>!used.has(v)&&art(v)===p.key&&(i===g.called)===!!((p.a+j)%2));
    if(!e)continue;used.add(e);
    if(j%2)e.style.zIndex=String(1+Math.floor(p.y/40));
    sprite(e,j===2?p.x*mag:p.x,j===2?top+p.y*mag:j?L.sideStart+p.y:p.y,j===2?p.w*mag:p.w,p.a,'flat',p.rot||0)
  }
 });
}
function setup(artwork){
 function cancelPick(){
 if(viewing||!state||play.hidden||busy)return;
 if(autoDiscard){autoDiscard=false;syncLiveControls()}
 if(selectedDiscard!==null){selectedDiscard=null;render()}
}
function pointerTarget(e){if(strip.contains(e.target))return null;
 if(!active||busy||viewing||!state||roundIsOver()||play.hidden)return null;
 const el=document.elementFromPoint(e.clientX,e.clientY);
 if(!board.contains(el))return null;
 const btn=el.closest('#hand button');
 return btn&&!btn.disabled?btn:'clear';
}
gestures=Motion.bind(board,pointerTarget,()=>{
 if(autoDiscard){autoDiscard=false;syncLiveControls()}
},btn=>{
 if(btn==='clear')cancelPick();
 else if(btn.isConnected&&!btn.disabled&&!busy&&!viewing)btn.click()
},cancelPick);
board.addEventListener('click',e=>{
 if(e.detail&&e.target.closest('#hand button')){e.preventDefault();e.stopImmediatePropagation()}
},true);
function interrupt(){gestures.abort();cancelPick()}
for(const evt of ['blur','resize','pagehide'])window.addEventListener(evt,interrupt);
document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))interrupt()});

 images=artwork;bg.id='lt82bg';board.prepend(bg);
 const nav=el('div');nav.id='lt82info';
 for(const [name,fn] of [['条件',()=>info.classList.toggle('expanded')],['設定',()=>$('liveOptions').click()],['戻る',()=>$('new').click()]]){
 const b=el('button','',name);b.onclick=fn;nav.append(b)}
 rail.prepend(nav);
 const compact=ltCompact91;
 const full=el('button','','全画面');full.type='button';full.id='ltFull';
 function dock(){
  info.classList.remove('expanded');
  if(compact.matches){$('status').parentElement.prepend(strip);nav.insertBefore(full,nav.lastChild)}
  else{board.append(strip);$('liveOptions').before(full)}
 }
 dock();compact.addEventListener('change',dock);
 function updateFull(){full.textContent=document.fullscreenElement?'解除':'全画面';full.setAttribute('aria-pressed',String(!!document.fullscreenElement))}
 full.hidden=!document.fullscreenEnabled;
 full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{full.textContent='利用不可';setTimeout(updateFull,1800)}};
 document.addEventListener('fullscreenchange',updateFull);
 play.classList.add('lt82play');board.classList.add('lt82');active=true;
 new ResizeObserver(paint).observe(board);
 const obs=new MutationObserver(paint);
 for(const id of [...ids,'dora','tableSticks'])obs.observe($(id),{childList:true});
 paint()
}

// Reuse the exact images selected by the build (original or optimized).
// Read custom properties once, before swapping the table to canvas.
async function loadTableArtwork(){
 const sources=Object.create(null);
 function url(style,name){
  const value=style.getPropertyValue(name).trim();
  const match=/^url\((['"]?)(data:image\/[^)]+?)\1\)$/.exec(value);
  if(!match)throw new Error('Missing tile image: '+name);
  return match[2];
 }
 const style=getComputedStyle(document.documentElement);
 for(const [key,name] of Object.entries({back:'--lt-back',front:'--lt-front',felt:'--lt-fabric'})){
  sources[key]=url(style,name);
 }
 const probe=document.createElement('span');
 probe.className='tile';
 probe.hidden=true;
 document.body.append(probe);
 try{
  const keys=['unknown'];
  for(const suit of ['m','p','s','z']){
   for(let n=suit==='z'?1:0;n<=(suit==='z'?7:9);n++)keys.push(suit+n);
  }
  for(const key of keys){
   probe.dataset.art=key;
   sources[key]=url(getComputedStyle(probe),'--lt-glyph');
  }
 }finally{probe.remove()}
 return decodeArtwork(sources);
}
loadTableArtwork().then(setup).catch(console.error);
return {get active(){return active},paint}
})();

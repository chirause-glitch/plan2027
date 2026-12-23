/* หน้าแรกแบบเกม: ไม่ต้องกดเล่น ฉากจะเปลี่ยนตามสิ่งที่บันทึกไว้ในแผน
   quest = ผจญภัยเก็บเลเวล  1 รายการวันนี้ = 1 กล่อง ทำเสร็จแล้วตัวละครกระโดดชน ได้ XP (1 นาที = 1 XP)
   boss  = สู้บอสประจำสัปดาห์  พลังบอส = เป้านาทีทั้งสัปดาห์ ทุกนาทีที่ทำลดพลังบอส
   town  = สร้างเมือง  ตึกละกิจกรรม สูงขึ้นตามชั่วโมงสะสมเทียบเป้าทั้งปี
   ทุกอย่างคำนวณจากรายการที่ติ๊กทำแล้ว ไม่มีข้อมูลเกมเก็บแยก app.js ส่งข้อมูลเข้ามาทาง LevelGame.update() */
window.LevelGame = (() => {
'use strict';
const H = 150, GY = 122, TW = 480;            // ความสูงฉาก, ระดับพื้น, ความกว้างของฉากหลังที่ต่อวนได้
const SPR = {w:145, h:240, n:8};               // anim/boy-run.webp: ท่าวิ่ง 8 ภาพเรียงแนวนอน
const FONT = '-apple-system,"Sukhumvit Set","Thonburi","Noto Sans Thai",sans-serif';
const TAU = Math.PI*2;
const clamp = (v,a,b) => Math.max(a,Math.min(b,v)), lerp = (a,b,t) => a+(b-a)*t;
const rnd = i => { const x = Math.sin(i*127.1+311.7)*43758.5453; return x-Math.floor(x); };

/* ---------- กติกา ---------- */
const PER_WORLD = 5;
const need = lv => Math.min(300, 60+30*(lv-1)); // XP ที่ใช้ขึ้นเลเวลถัดไป: 60, 90, 120 … ไม่เกิน 300 (5 ชม.)
function levelOf(xp){ let lv = 1, lo = 0; while(xp >= lo+need(lv)){ lo += need(lv); lv++; } return {lv, lo, hi:lo+need(lv)}; }
const FLOORS = [.005,.02,.05,.1,.2,.4,.7,1];    // ส่วนของเป้าทั้งปีที่ต้องสะสมให้ครบเพื่อได้แต่ละชั้น
function floorOf(min, goalMin){ let f = 0; while(f < FLOORS.length && min >= FLOORS[f]*goalMin-1e-6) f++;
  const a = f ? FLOORS[f-1]*goalMin : 0, b = f < FLOORS.length ? FLOORS[f]*goalMin : a;
  return {f, frac: b > a ? clamp((min-a)/(b-a),0,1) : 0, left: Math.max(0, Math.ceil(b-min))}; }
const BOSSES = ['สไลม์ขี้เกียจ','เห็ดง่วงนอน','ผีผัดวัน','มังกรข้ออ้าง'];
const WORLDS = [
  {n:'ทุ่งหญ้า', sky:['#3f9fe6','#bfe6fb'], far:'#7f9bd0', far2:'#a9bfe6', mid:'#7cc36a', mid2:'#5aa653', tree:['#2f7d46','#4aa35a','#86cf72'], top:'#6cc04a', top2:'#a2e06a', dirt:'#b9764a', dirt2:'#935737', deco:'flower'},
  {n:'ป่าซากุระ', sky:['#6fa8ee','#ffe1ee'], far:'#9a92cf', far2:'#c4bbe8', mid:'#a5cf83', mid2:'#7db36a', tree:['#d9739f','#f59dc0','#ffd0e1'], top:'#8cc95e', top2:'#ffc3d8', dirt:'#a9705c', dirt2:'#835043', deco:'petal'},
  {n:'ชายหาด', sky:['#22a5e8','#c9f3ff'], far:'#2f9fd0', far2:'#7fd6ec', mid:'#f3dfa4', mid2:'#dfc27c', tree:['#1f8a55','#37b06c','#83dc8a'], top:'#f7e2a6', top2:'#fff4cf', dirt:'#e0b36e', dirt2:'#c08f4f', deco:'shell'},
  {n:'ภูเขาหิมะ', sky:['#5c9be0','#e8f4ff'], far:'#8fb0dc', far2:'#ffffff', mid:'#dcebf8', mid2:'#b8d2ea', tree:['#2c6b6a','#4a9088','#f4fbff'], top:'#f4faff', top2:'#ffffff', dirt:'#8fa9c9', dirt2:'#6c86ab', deco:'ice'},
  {n:'ทะเลทราย', sky:['#4fb1e4','#ffe9bf'], far:'#e39a63', far2:'#f4bd84', mid:'#efc27a', mid2:'#d9a156', tree:['#2f7f4f','#47a363','#7fcf80'], top:'#f0c06a', top2:'#ffdf9b', dirt:'#c9793f', dirt2:'#a45a2c', deco:'bone'},
  {n:'เมืองบนฟ้า', sky:['#5a7bea','#ffd9f2'], far:'#c9b8f5', far2:'#efe4ff', mid:'#ffffff', mid2:'#dcdcf8', tree:['#7a63d6','#a48cf0','#d9ccff'], top:'#ffe08a', top2:'#fff3c4', dirt:'#b9a4ea', dirt2:'#8f79cc', deco:'gem'}
];
const worldOf = lv => WORLDS[Math.floor((lv-1)/PER_WORLD) % WORLDS.length];
const TINT = {day:null, eve:['rgba(255,110,60,.24)', ['#5b5fb8','#ff9d76','#ffd9a0']], night:['rgba(16,26,86,.56)', ['#0b1440','#27377f','#5663ad']]};

/* ---------- ตัวช่วยวาด ---------- */
const circ = (c,x,y,r) => { c.beginPath(); c.arc(x,y,r,0,TAU); c.fill(); };
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
function star(c,x,y,r,rot = 0){ c.beginPath(); for(let i=0;i<10;i++){ const a = rot-Math.PI/2+i*Math.PI/5, q = i%2 ? r*.46 : r; c.lineTo(x+Math.cos(a)*q, y+Math.sin(a)*q); } c.closePath(); }
function label(c, s, x, y, size, fill, line = '#3a1d10', lw = size*.28){ c.font = '800 '+size+'px '+FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = lw; c.strokeStyle = line; c.strokeText(s,x,y); c.fillStyle = fill; c.fillText(s,x,y); }
function shade(hex, k){ const n = parseInt(hex.slice(1),16), f = v => Math.round(k < 0 ? v*(1+k) : v+(255-v)*k); return 'rgb('+f(n>>16)+','+f(n>>8&255)+','+f(n&255)+')'; }
function cloud(c,x,y,s,a){ c.save(); c.translate(x,y); c.scale(s,s); c.globalAlpha = a;
  const P = [[-18,0,8],[-9,-6,10],[3,-10,12],[14,-4,9],[22,1,6]];
  c.save(); c.beginPath(); c.rect(-40,-40,80,44); c.clip();
  c.fillStyle = '#cfe0f4'; for(const [px,py,r] of P) circ(c,px,py+1.5,r); c.fillStyle = '#fff'; for(const [px,py,r] of P) circ(c,px-.8,py-1.2,r*.92); c.restore(); c.restore(); }
function tree(c,x,y,s,W,kind){
  const [d,m,l] = W.tree; c.save(); c.translate(x,y); c.scale(s,s);
  if(kind === 'palm'){ c.strokeStyle = '#9a6a3c'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(2,-16,8,-32); c.stroke();
    [[-20,-4],[-15,-14],[0,-17],[16,-12],[19,-1]].forEach(([dx,dy],i) => { c.fillStyle = i%2 ? m : d; c.beginPath(); c.moveTo(8,-32); c.quadraticCurveTo(8+dx*.6,-32+dy-5,8+dx,-32+dy+6); c.quadraticCurveTo(8+dx*.5,-32+dy+2,8,-30); c.fill(); }); c.fillStyle = '#7a4a26'; circ(c,7,-30,2); circ(c,10,-29,2); }
  else if(kind === 'pine'){ c.fillStyle = '#6b4a38'; c.fillRect(-2,-7,4,7); for(let i=0;i<3;i++){ const w = 13-i*3.2, yy = -5-i*9; c.fillStyle = i%2 ? m : d; c.beginPath(); c.moveTo(-w,yy); c.lineTo(0,yy-15); c.lineTo(w,yy); c.fill(); c.fillStyle = l; c.beginPath(); c.moveTo(-w*.45,yy-8); c.lineTo(0,yy-15); c.lineTo(w*.45,yy-8); c.quadraticCurveTo(0,yy-5,-w*.45,yy-8); c.fill(); } }
  else if(kind === 'cactus'){ c.strokeStyle = d; c.lineCap = 'round'; c.lineJoin = 'round'; const p = () => { c.beginPath(); c.moveTo(0,0); c.lineTo(0,-26); c.moveTo(0,-10); c.lineTo(-8,-10); c.lineTo(-8,-18); c.moveTo(0,-14); c.lineTo(8,-14); c.lineTo(8,-22); c.stroke(); }; c.lineWidth = 7; p(); c.strokeStyle = m; c.lineWidth = 4.6; p(); c.fillStyle = '#ff7fa0'; circ(c,0,-30,2.4); }
  else if(kind === 'crystal'){ [[-6,14,-.25],[5,12,.3],[0,22,0]].forEach(([dx,h,r],i) => { c.save(); c.translate(dx,0); c.rotate(r); c.fillStyle = i%2 ? d : m; c.beginPath(); c.moveTo(-4,0); c.lineTo(-4,-h+5); c.lineTo(0,-h); c.lineTo(4,-h+5); c.lineTo(4,0); c.fill(); c.fillStyle = l; c.beginPath(); c.moveTo(-4,0); c.lineTo(-4,-h+5); c.lineTo(0,-h); c.lineTo(-1,0); c.fill(); c.restore(); }); }
  else { c.strokeStyle = '#7d5138'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0,0); c.lineTo(0,-16); c.moveTo(0,-10); c.lineTo(6,-18); c.stroke();
    const B = [[-10,-20,8.5],[10,-20,8.5],[0,-19,9],[-6,-29,9.5],[7,-29,9],[0,-36,7.5]];
    c.fillStyle = d; for(const [px,py,r] of B) circ(c,px,py,r); c.fillStyle = m; for(const [px,py,r] of B) circ(c,px-1,py-2,r*.84); c.fillStyle = l; for(const [px,py,r] of B) circ(c,px-2.4,py-4,r*.42); }
  c.restore(); }
const KIND = {'ชายหาด':'palm','ภูเขาหิมะ':'pine','ทะเลทราย':'cactus','เมืองบนฟ้า':'crystal'};

/* ---------- ฉากหลัง: วาดครั้งเดียวแล้วเลื่อน ---------- */
let bgKey = '', BG = null;
function layer(k, tint, draw){ const cv = document.createElement('canvas'); cv.width = Math.round(TW*k); cv.height = Math.round(H*k); const c = cv.getContext('2d'); c.scale(cv.width/TW, k);
  for(const o of [-TW,0,TW]){ c.save(); c.translate(o,0); draw(c); c.restore(); }
  if(tint){ c.globalCompositeOperation = 'source-atop'; c.fillStyle = tint; c.fillRect(0,0,TW,H); } return cv; }
function buildBG(W, tm, k){
  const key = W.n+tm+k; if(key === bgKey) return; bgKey = key;
  const tint = TINT[tm]?.[0], kind = KIND[W.n], sky = TINT[tm]?.[1] || W.sky;
  const ridge = (c, base, amp, seed, n) => { c.beginPath(); c.moveTo(-2,H); for(let i=0;i<=n;i++){ const x = i/n*TW, y = base-amp*rnd(seed+(i%n)); if(!i) c.lineTo(-2,y); const px = (i-.5)/n*TW, py = base-amp*rnd(seed+(i%n))*.2; if(i) c.quadraticCurveTo(px,py+4,x,y); } c.lineTo(TW+2,H); c.closePath(); };
  const far = layer(k, tint, c => {
    if(W.n === 'ชายหาด'){ const g = c.createLinearGradient(0,78,0,122); g.addColorStop(0,W.far); g.addColorStop(1,W.far2); c.fillStyle = g; c.fillRect(-1,80,TW+2,H); c.fillStyle = '#5fae7c'; [[90,30],[330,46]].forEach(([x,w]) => { c.beginPath(); c.ellipse(x,81,w,13,0,Math.PI,TAU); c.fill(); }); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; for(let i=0;i<26;i++){ const x = rnd(i)*TW, y = 85+rnd(i+40)*24; c.beginPath(); c.moveTo(x,y); c.lineTo(x+8+rnd(i+7)*12,y); c.stroke(); } return; }
    if(W.n === 'เมืองบนฟ้า'){ for(const [x,s] of [[120,1],[350,.75]]){ c.save(); c.translate(x,96); c.scale(s,s); c.fillStyle = W.far; for(const [dx,w,h] of [[-26,12,30],[-10,20,46],[14,14,34]]){ c.fillStyle = W.far2; c.fillRect(dx,-h,w,h); c.fillStyle = W.far; c.fillRect(dx+w*.6,-h,w*.4,h); c.fillStyle = '#8f7be0'; c.beginPath(); c.moveTo(dx-2,-h); c.lineTo(dx+w/2,-h-15); c.lineTo(dx+w+2,-h); c.fill(); c.fillStyle = '#ffe9a8'; c.fillRect(dx+w/2-1.5,-h+9,3,5); } c.restore(); cloud(c,x-14,102,1.5*s,1); cloud(c,x+20,103,1.3*s,1); } return; }
    const M = [[40,58,34],[120,82,54],[205,50,30],[290,88,58],[385,60,40],[450,46,26]];
    for(const [x,w,h] of M){ const top = 104-h; const g = c.createLinearGradient(0,top,0,108); g.addColorStop(0,W.far); g.addColorStop(1,W.far2); c.fillStyle = W.n === 'ภูเขาหิมะ' ? W.far : g; c.beginPath(); c.moveTo(x-w,110); c.quadraticCurveTo(x-w*.35,104-h*.5,x-5,top+1); c.quadraticCurveTo(x,top-2,x+6,top+2); c.quadraticCurveTo(x+w*.4,104-h*.45,x+w,110); c.fill();
      if(W.n === 'ภูเขาหิมะ'){ c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x-w*.22,104-h*.68); c.quadraticCurveTo(x-w*.1,top+4,x-5,top+1); c.quadraticCurveTo(x,top-2,x+6,top+2); c.lineTo(x+w*.24,104-h*.66); c.lineTo(x+w*.12,104-h*.74); c.lineTo(x+w*.03,104-h*.58); c.lineTo(x-w*.08,104-h*.74); c.fill(); } }
  });
  const mid = layer(k, tint, c => {
    if(W.n !== 'ชายหาด' && W.n !== 'เมืองบนฟ้า'){ c.fillStyle = W.mid2; ridge(c,100,16,3,6); c.fill(); c.fillStyle = W.mid; ridge(c,110,14,17,5); c.fill(); }
    if(W.n === 'เมืองบนฟ้า') for(let i=0;i<9;i++) cloud(c,i*TW/9+10,119+rnd(i)*5,1.3+rnd(i+4)*.6,1);
    [[34,.95],[82,.62],[168,1.05],[226,.6],[300,.85],[352,1.1],[430,.7]].forEach(([x,s]) => tree(c,x,GY-1,s,W,kind));
    if(!kind){ c.strokeStyle = '#fff'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0,111); c.lineTo(TW,111); c.moveTo(0,117); c.lineTo(TW,117); c.stroke(); c.lineWidth = 3.4; for(let x=12;x<TW;x+=30){ c.beginPath(); c.moveTo(x,106); c.lineTo(x,121); c.stroke(); } }
  });
  const gnd = layer(k, tint, c => {
    const g = c.createLinearGradient(0,GY,0,H); g.addColorStop(0,W.dirt); g.addColorStop(1,W.dirt2); c.fillStyle = g; c.fillRect(0,GY+3,TW,H);
    for(let i=0;i<34;i++){ c.fillStyle = i%2 ? shade(W.dirt,.18) : W.dirt2; c.beginPath(); c.ellipse(rnd(i+3)*TW,GY+14+rnd(i+60)*13,2+rnd(i)*3,1.2+rnd(i+9)*1.4,0,0,TAU); c.fill(); }
    c.fillStyle = shade(W.top,-.22); c.beginPath(); c.moveTo(0,GY); for(let x=0;x<=TW;x+=12) c.quadraticCurveTo(x-6,GY+15,x,GY+8); c.lineTo(TW,GY); c.fill();
    c.fillStyle = W.top; c.beginPath(); c.moveTo(0,GY-1); c.lineTo(0,GY+6); for(let x=12;x<=TW;x+=12) c.quadraticCurveTo(x-6,GY+12,x,GY+6); c.lineTo(TW,GY-1); c.fill();
    c.fillStyle = W.top2; c.fillRect(0,GY-1.5,TW,2.2);
    for(let i=0;i<16;i++){ const x = (i+.2+rnd(i+20)*.6)*TW/16, y = GY-1;
      if(W.deco === 'flower' || W.deco === 'petal'){ c.strokeStyle = W.tree[0] === '#d9739f' ? '#5c9a48' : W.tree[1]; c.lineWidth = 1.1; for(const d of [-2.5,0,2.5]){ c.beginPath(); c.moveTo(x,y); c.quadraticCurveTo(x+d*.4,y-3,x+d,y-5); c.stroke(); } if(i%2){ c.fillStyle = W.deco === 'petal' ? '#ffb3cf' : ['#fff','#ffd84d','#ff8fb0'][i%3]; for(let q=0;q<5;q++) circ(c,x+Math.cos(q*TAU/5)*1.6,y-6+Math.sin(q*TAU/5)*1.6,1.25); c.fillStyle = '#ffb200'; circ(c,x,y-6,1); } }
      else if(W.deco === 'shell' && i%3 === 0){ c.fillStyle = '#ff9d8a'; star(c,x,y-1,3.2,.3); c.fill(); }
      else if(W.deco === 'ice'){ c.fillStyle = '#fff'; circ(c,x,y+1,3); circ(c,x+4,y+1.4,2.2); }
      else if(W.deco === 'bone' && i%2){ c.fillStyle = W.dirt; c.beginPath(); c.ellipse(x,y,4,2.6,0,Math.PI,TAU); c.fill(); }
      else if(W.deco === 'gem' && i%2){ c.fillStyle = '#ff9fe0'; c.beginPath(); c.moveTo(x-2.4,y-3); c.lineTo(x,y-6.5); c.lineTo(x+2.4,y-3); c.lineTo(x,y); c.fill(); } }
  });
  const clouds = layer(k, tm === 'night' ? 'rgba(40,52,120,.5)' : tint, c => { [[50,44,.7],[150,24,.95],[262,52,.55],[340,30,1.05],[440,18,.6]].forEach(([x,y,s]) => cloud(c,x,y,s,tm === 'night' ? .55 : .95)); });
  BG = {far, mid, gnd, clouds, sky, k};
}
function drawBG(c, w, cam, t, tm){
  const g = c.createLinearGradient(0,0,0,GY); BG.sky.forEach((s,i) => g.addColorStop(i/(BG.sky.length-1),s)); c.fillStyle = g; c.fillRect(0,0,w,H);
  if(tm === 'night'){ c.fillStyle = '#fff6d0'; circ(c,w*.72,26,10); c.fillStyle = BG.sky[0]; c.globalAlpha = .9; circ(c,w*.72+5,23,9); c.globalAlpha = 1; }
  else { const e = tm === 'eve', x = w*.7, y = e ? 74 : 26, rg = c.createRadialGradient(x,y,2,x,y,e ? 60 : 36); rg.addColorStop(0,e ? 'rgba(255,236,170,.95)' : 'rgba(255,250,215,.95)'); rg.addColorStop(.25,e ? 'rgba(255,205,120,.5)' : 'rgba(255,245,190,.45)'); rg.addColorStop(1,'rgba(255,230,160,0)'); c.fillStyle = rg; c.fillRect(0,0,w,H); c.fillStyle = e ? '#fff0b8' : '#fffbe0'; circ(c,x,y,e ? 13 : 9); }
  const tile = (im, off) => { let x = -(((off%TW)+TW)%TW); for(; x < w; x += TW) c.drawImage(im, x, 0, TW+.3, H); };
  tile(BG.clouds, cam*.08+t*1.6); tile(BG.far, cam*.18); tile(BG.mid, cam*.5); tile(BG.gnd, cam);
}

/* ---------- ตัวละคร ---------- */
const boy = new Image(); boy.src = 'anim/boy-run.webp';
let boyTint = {};
function boySheet(tm){ if(tm === 'day' || !boy.naturalWidth) return boy; if(boyTint[tm]) return boyTint[tm];
  const cv = document.createElement('canvas'); cv.width = boy.naturalWidth; cv.height = boy.naturalHeight; const c = cv.getContext('2d'); c.drawImage(boy,0,0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = tm === 'eve' ? 'rgba(255,120,60,.12)' : 'rgba(20,30,90,.3)'; c.fillRect(0,0,cv.width,cv.height); return boyTint[tm] = cv; }
function drawBoy(c, x, y, size, dir, t, tm, air){
  c.fillStyle = 'rgba(20,20,40,.25)'; c.beginPath(); c.ellipse(x,GY+3,size*.26*(air ? .75 : 1),2.4,0,0,TAU); c.fill();
  if(!boy.complete || !boy.naturalWidth) return;
  const f = air ? 1 : Math.floor(t*12)%SPR.n, w = size*SPR.w/SPR.h; c.save(); c.translate(x,y+3); c.scale(dir,1); c.drawImage(boySheet(tm), f*SPR.w,0,SPR.w,SPR.h, -w/2,-size,w,size); c.restore(); }
const icons = {};
function icon(n){ if(!icons[n]){ icons[n] = new Image(); icons[n].src = 'icons/fe/'+n+'.webp'; } return icons[n]; }
function drawIcon(c,n,x,y,s){ const im = icon(n); if(im.complete && im.naturalWidth) c.drawImage(im,x-s/2,y-s/2,s,s); }

/* ---------- สถานะของฉาก ---------- */
let D = null, shown = null, mode = '', ev = [], cur = null, parts = [], floats = [], banner = null, bump = {}, hurt = 0, grow = {}, stale = false;
const B = {x:-20, dir:1, y:0, cam:0};
const clone = o => JSON.parse(JSON.stringify(o));
/* รับข้อมูลล่าสุดจากแอป เทียบกับที่แสดงอยู่ รายการที่เพิ่งติ๊กเสร็จจะเข้าคิวให้ตัวละครไปทำท่า */
function update(d){
  if(!D || mode !== d.mode){ D = d; shown = clone(d); if(mode !== d.mode){ B.x = -20; B.cam = 0; } mode = d.mode; ev = []; cur = null; parts = []; floats = []; banner = null; return; }
  const had = D.done, fresh = Object.keys(d.done).filter(id => !(id in had));
  D = d; ev = ev.filter(e => e.id in d.done);
  if(fresh.length > 4) ev = [];                       // มาจากการซิงค์หรือกู้คืน ไม่ต้องเล่นทีละอัน
  else for(const id of fresh) ev.push({id, a:d.done[id].a, am:d.done[id].am});
  if(!ev.length && !cur) shown = clone(d); else stale = true;
}
const busy = id => ev.some(e => e.id === id) || (cur && !cur.hit && cur.id === id);

function hudInfo(d){
  const n = v => v >= 60 ? (Math.round(v/6)/10).toLocaleString('th-TH')+' ชม.' : Math.max(0,Math.ceil(v))+' นาที';
  if(d.mode === 'boss'){ const hp = Math.max(0,d.boss.max-d.boss.done), nm = BOSSES[d.boss.kind];
    return hp ? {b:'', t:nm, s:'พลังเหลือ '+n(hp), p:hp/d.boss.max, c:'hp'} : {b:'', t:'ชนะ'+nm+'แล้ว!', s:'จันทร์หน้ามาใหม่', p:0, c:'hp'}; }
  if(d.mode === 'town'){ const bs = d.town.map(x => ({...x, ...floorOf(x.min,x.goal)})), tot = bs.reduce((s,x) => s+x.f, 0), nx = bs.filter(x => x.f < FLOORS.length).sort((a,b) => a.left-b.left)[0];
    return {b:tot+' ชั้น', t:nx ? 'อีก '+n(nx.left) : 'สร้างครบทุกตึกแล้ว', i:nx?.icon, s:nx ? 'ตึกนี้สูงขึ้น' : '', p:nx ? nx.frac : 1, c:''}; }
  const L = levelOf(d.xp), left = L.hi-d.xp, nw = L.lv%PER_WORLD === 0;
  return {b:'LV '+L.lv, t:'อีก '+n(left), s:nw ? 'ถึง'+worldOf(L.lv+1).n : 'ถึง LV '+(L.lv+1), p:(d.xp-L.lo)/(L.hi-L.lo), c:''};
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function hudInner(i){ return (i.b ? '<b class="ghb">'+esc(i.b)+'</b>' : '')+(i.i ? '<img src="icons/fe/'+esc(i.i)+'.webp" alt="">' : '')+'<span class="ghm"><span class="ght"><b>'+esc(i.t)+'</b> '+esc(i.s)+'</span><i class="ghp '+i.c+'"><i style="width:'+(clamp(i.p,0,1)*100).toFixed(1)+'%"></i></i></span>'; }
const hud = () => '<div class="ghud" id="ghud" role="status">'+hudInner(hudInfo(shown))+'</div>';
function hudSync(full){ const el = document.getElementById('ghud'); if(!el) return; const i = hudInfo(shown), bar = el.querySelector('.ghp>i');
  if(bar){ bar.style.width = full ? '100%' : (clamp(i.p,0,1)*100).toFixed(1)+'%'; }
  setTimeout(() => { const e2 = document.getElementById('ghud'); if(e2) e2.innerHTML = hudInner(hudInfo(shown)); }, full ? 700 : 500); }

/* ---------- เอฟเฟกต์ ---------- */
function burst(x,y,n,cols,pow = 70){ for(let i=0;i<n;i++){ const a = Math.random()*TAU, v = pow*(.4+Math.random()*.8); parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-pow*.7,g:170,l:0,L:.8+Math.random()*.6,c:cols[i%cols.length],s:1.6+Math.random()*2.2,k:i%3 ? 'dot' : 'star',r:Math.random()*6}); } }
function confetti(w){ for(let i=0;i<46;i++) parts.push({x:B.cam+Math.random()*w,y:-6-Math.random()*40,vx:(Math.random()-.5)*20,vy:35+Math.random()*30,g:6,l:0,L:3.4,c:['#ff5c8a','#ffd23f','#4fc3ff','#5fe3a1','#b58cff'][i%5],s:2+Math.random()*2,k:'rect',r:Math.random()*6}); }
const GOLD = ['#ffd23f','#fff1a8','#ffb020'];

/* จังหวะที่ตัวละครชนเป้า: อัปเดตตัวเลขบนจอพร้อมกัน */
function onHit(w, x, y){
  const was = shown, last = !ev.length; let now = clone(D);
  if(!last){ const wait = new Set(ev.map(e => e.id)); for(const id of wait){ const q = D.done[id]; if(!q) continue; now.xp -= q.am; if(q.wk) now.boss.done -= q.am; const b = now.town.find(z => z.id === q.a); if(b) b.min -= q.am; delete now.done[id]; } }
  shown = now;
  floats.push({x, y:y-4, l:0, L:1.7, s:mode === 'boss' ? '-'+cur.am+' พลัง' : mode === 'town' ? '+'+cur.am+' นาที' : '+'+cur.am+' XP', c:mode === 'boss' ? '#ff6b6b' : '#ffe14d'});
  const a = levelOf(was.xp), b = levelOf(now.xp); let full = false;
  if(mode === 'quest'){ burst(x,y,18,GOLD);
    if(b.lv > a.lv){ full = true; const nw = worldOf(b.lv) !== worldOf(a.lv); banner = {t:'LEVEL UP!', s:nw ? 'เปิดโลกใหม่ '+worldOf(b.lv).n : 'LV '+b.lv, l:-.35, L:2.8}; confetti(w); }
    else if(now.items.length && now.items.every(i => i.st !== 'plan') && !now.items.every(i => i.st === 'skip')){ banner = {t:'ผ่านด่านวันนี้!', s:'', l:-.35, L:2.4}; confetti(w); } }
  if(mode === 'boss'){ hurt = 1; burst(x,y,16,['#fff','#ffd23f','#ff8a5c'],85); if(was.boss.done < was.boss.max && now.boss.done >= now.boss.max){ banner = {t:'ชนะแล้ว!', s:'ปราบ'+BOSSES[now.boss.kind]+'สำเร็จ', l:-.4, L:3}; confetti(w); burst(x+10,y,40,GOLD,120); } }
  if(mode === 'town'){ burst(x,y,14,['#fff','#ffe08a','#d9c7a8'],55); const p = was.town.find(z => z.id === cur.a), q = now.town.find(z => z.id === cur.a);
    if(p && q && floorOf(q.min,q.goal).f > floorOf(p.min,p.goal).f){ grow[q.id] = 1; banner = {t:'ตึกสูงขึ้น!', s:q.name+' '+floorOf(q.min,q.goal).f+' ชั้น', l:-.3, L:2.4}; confetti(w); } }
  hudSync(full);
}

/* ---------- เดินตัวละคร ---------- */
function layout(w){
  if(mode === 'quest'){ const n = shown.items.length, sp = Math.max(48, (w-76)/Math.max(n,1)); return {n, x:i => 26+sp*(i+.5), flag:26+sp*n+12, W:Math.max(w, 26+sp*n+50)}; }
  if(mode === 'town'){ const n = shown.town.length, sp = Math.max(50, w/Math.max(n,1)); return {n, x:i => sp*(i+.5), W:Math.max(w, sp*n), sp}; }
  return {n:0, boss:w-58, W:w}; }
function step(dt, w, visible){
  const L = layout(w), free = mode === 'quest' && !shown.items.length;
  if(!cur && ev.length && visible && !banner){ const e = ev.shift(); cur = {...e, p:'go', q:0, hit:false};
    if(mode === 'quest'){ const i = shown.items.findIndex(z => z.id === e.id), j = i < 0 ? D.items.findIndex(z => z.id === e.id) : i; if(i < 0 && j >= 0) shown.items = clone(D.items); cur.x = j >= 0 ? layout(w).x(j) : null; }
    if(mode === 'town'){ const i = shown.town.findIndex(z => z.id === e.a); cur.x = i >= 0 ? L.x(i) : null; }
    if(mode === 'boss') cur.x = L.boss-30; }
  if(cur){
    if(cur.x === null) cur.x = free ? B.cam+w*.35 : clamp(B.x,30,L.W-30);
    if(cur.p === 'go'){ const dx = cur.x-B.x, s = 190*dt; if(Math.abs(dx) <= s){ B.x = cur.x; cur.p = 'jump'; } else { B.dir = Math.sign(dx); B.x += B.dir*s; } }
    else if(cur.p === 'jump'){ cur.q += dt/.5; if(mode !== 'quest') B.dir = 1; B.y = Math.sin(Math.min(1,cur.q)*Math.PI)*(mode === 'quest' ? 11 : 22); if(mode === 'boss') B.x = cur.x+Math.sin(Math.min(1,cur.q)*Math.PI)*16;
      if(!cur.hit && cur.q >= .5){ cur.hit = true; bump[cur.id] = 1; const y = mode === 'quest' ? 54 : mode === 'boss' ? 82 : 84; onHit(w, mode === 'boss' ? L.boss-8 : cur.x, y); }
      if(cur.q >= 1){ B.y = 0; cur.p = 'rest'; cur.q = 0; } }
    else { cur.q += dt; if(cur.q > .25){ cur = null; if(!ev.length && stale){ stale = false; shown = clone(D); hudSync(); } } }
  } else if(free){ B.dir = 1; B.cam += 46*dt; B.x = lerp(B.x, B.cam+w*.35, Math.min(1,dt*3)); const g = B.x/110, k = g-Math.floor(g); B.y = k > .62 && k < .98 ? Math.sin((k-.62)/.36*Math.PI)*26 : 0; }
  else { // วิ่งไปมาในช่วงที่ผ่านมาแล้ว ถึงกล่องถัดไปก็หันกลับ
    B.y = 0; let a = 24, b = L.W-24;
    if(mode === 'quest'){ const i = shown.items.findIndex(z => z.st === 'plan'); if(i >= 0){ b = L.x(i); a = Math.max(24, b-190); } else b = L.flag-10; }
    if(mode === 'boss') b = shown.boss.done >= shown.boss.max ? w-30 : L.boss-62;
    B.x += B.dir*44*dt; if(B.x >= b){ B.x = Math.min(B.x,b+4); B.dir = -1; } if(B.x <= a) B.dir = 1; }
  if(!free){ const tgt = clamp(B.x-w*.5, 0, Math.max(0,L.W-w)); B.cam += (tgt-B.cam)*Math.min(1,dt*4); }
  return {L, free};
}

/* ---------- วาดแต่ละแบบ ---------- */
function drawQuest(c, w, t, dt, L, free){
  if(free){ const s0 = Math.floor((B.cam-20)/110); for(let s = s0; s < s0+Math.ceil(w/110)+2; s++) for(let i=0;i<3;i++){ const x = (s+.72+i*.08)*110, y = i === 1 ? 50 : 56; if(x < B.x-2) continue; c.save(); c.translate(x,y); c.scale(Math.cos(t*3+i*.4),1); c.fillStyle = '#d98a00'; circ(c,0,0,4.8); c.fillStyle = '#ffd23f'; circ(c,0,0,3.9); c.fillStyle = '#fff1a8'; circ(c,-1,-1.2,1.3); c.restore(); } return; }
  const nxt = shown.items.findIndex(z => z.st === 'plan' || busy(z.id)), over = nxt < 0;
  shown.items.forEach((z,i) => { const x = L.x(i), dn = z.st === 'done' && !busy(z.id), sk = z.st === 'skip', s = 25;
    if(bump[z.id]){ bump[z.id] = Math.max(0,bump[z.id]-dt*2.6); }
    const y = 55-(i === nxt ? Math.abs(Math.sin(t*2.6))*3 : 0)-Math.sin((bump[z.id]||0)*Math.PI)*8;
    c.save(); c.globalAlpha = sk ? .4 : 1; c.translate(x,y);
    c.fillStyle = 'rgba(0,0,0,.18)'; rr(c,-s/2,-s/2+2.5,s,s,6); c.fill();
    const col = dn ? '#ffc52e' : sk ? '#9aa5b5' : z.color; c.fillStyle = shade2(col,-.3); rr(c,-s/2,-s/2,s,s,6); c.fill(); c.fillStyle = col; rr(c,-s/2+1.4,-s/2+1.2,s-2.8,s-4,5); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; rr(c,-s/2+3,-s/2+2.6,s-6,3.4,1.7); c.fill(); c.globalAlpha = sk ? .4 : 1;
    if(dn){ c.fillStyle = '#fff'; star(c,0,.4,8.6); c.fill(); c.strokeStyle = '#e79a00'; c.lineWidth = 1.2; c.stroke(); } else drawIcon(c,z.icon,0,.3,17);
    c.restore();
    if(dn) { c.save(); drawIcon(c,z.icon,x+10,y+10,11); c.restore(); }
    if(i === nxt && !cur){ c.fillStyle = '#fff'; c.strokeStyle = '#d93a6a'; c.lineWidth = 1.4; c.beginPath(); const ay = y+19+Math.sin(t*5)*1.2; c.moveTo(x-4.5,ay+4); c.lineTo(x,ay-1); c.lineTo(x+4.5,ay+4); c.closePath(); c.fill(); c.stroke(); } });
  // ธงเส้นชัย
  const fx = L.flag, up = over && shown.items.some(z => z.st === 'done'); c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(fx,GY); c.lineTo(fx,54); c.stroke(); c.fillStyle = '#ffc52e'; circ(c,fx,52,3.4);
  flagY += ((up ? 58 : 94)-flagY)*Math.min(1,dt*2.5); c.fillStyle = up ? '#ff4f7d' : '#aab6c8'; c.beginPath(); c.moveTo(fx+1.5,flagY); for(let i=0;i<=6;i++) c.lineTo(fx+1.5+i*4, flagY+(up ? Math.sin(t*5-i*.7)*1.5 : i*.6)); for(let i=6;i>=0;i--) c.lineTo(fx+1.5+i*4, flagY+16+(up ? Math.sin(t*5-i*.7)*1.5 : i*.4)); c.fill(); if(up){ c.fillStyle = '#fff'; star(c,fx+13,flagY+8,5); c.fill(); }
}
let flagY = 92;
const shade2 = (h,k) => /^#[0-9a-f]{6}$/i.test(h) ? shade(h,k) : h;

function drawBoss(c, w, t, dt, L){
  const b = shown.boss, hp = clamp(1-b.done/b.max,0,1), x = L.boss;
  hurt = Math.max(0,hurt-dt*1.8);
  if(!hp){ // ชนะ: หีบสมบัติ
    c.fillStyle = 'rgba(20,20,40,.22)'; c.beginPath(); c.ellipse(x,GY+3,30,3.4,0,0,TAU); c.fill(); const rg = c.createRadialGradient(x,GY-28,2,x,GY-28,44); rg.addColorStop(0,'rgba(255,236,140,.85)'); rg.addColorStop(1,'rgba(255,236,140,0)'); c.fillStyle = rg; c.fillRect(x-50,GY-80,100,84);
    c.fillStyle = '#7a4420'; rr(c,x-24,GY-22,48,24,4); c.fill(); c.fillStyle = '#a9622e'; rr(c,x-22,GY-20,44,18,3); c.fill(); c.fillStyle = '#7a4420'; rr(c,x-25,GY-44,50,13,6); c.fill(); c.fillStyle = '#ffd23f'; for(let i=0;i<9;i++) circ(c,x-18+i*4.5,GY-23-(i%3)*2.4,4); c.fillStyle = '#ffc52e'; c.fillRect(x-4,GY-22,8,10); drawIcon(c,'trophy',x,GY-58+Math.sin(t*2)*2,34); return; }
  const br = Math.sin(t*2.4)*.03, sq = Math.sin(hurt*Math.PI)*.22, S = .82+.18*hp, k = b.kind;
  c.fillStyle = 'rgba(20,20,40,.25)'; c.beginPath(); c.ellipse(x,GY+3,34*S,3.6,0,0,TAU); c.fill();
  c.save(); c.translate(x+(hurt > .5 ? Math.sin(t*70)*2 : 0)+hurt*6, GY+3+(k === 2 ? -6+Math.sin(t*2)*3 : 0)); c.scale(S*(1-br+sq), S*(1+br-sq)); c.lineJoin = 'round'; c.lineWidth = 2; 
  const C = [['#8ee06b','#3f9f4a','#1f5a2c'],['#ffe3c2','#f0b98a','#6e3a26'],['#d9d2ff','#8f83e0','#3a3080'],['#ff9a6b','#d9483f','#6d1a22']][k], ink = C[2];
  const body = () => { const g = c.createLinearGradient(0,-60,0,0); g.addColorStop(0,C[0]); g.addColorStop(1,C[1]); c.fillStyle = g; c.strokeStyle = ink; };
  if(k === 3){ body(); for(const s of [-1,1]){ c.fillStyle = '#b8323a'; c.beginPath(); c.moveTo(s*24,-34); c.quadraticCurveTo(s*48,-62,s*50,-30); c.quadraticCurveTo(s*42,-34,s*40,-24); c.quadraticCurveTo(s*34,-28,s*26,-18); c.closePath(); c.fill(); c.stroke(); } }
  body(); c.beginPath();
  if(k === 0){ c.moveTo(-34,0); c.bezierCurveTo(-42,-26,-26,-50,-8,-54); c.quadraticCurveTo(-3,-56,1,-65); c.quadraticCurveTo(5,-56,10,-53); c.bezierCurveTo(27,-48,42,-26,34,0); c.quadraticCurveTo(0,5,-34,0); }
  else if(k === 1){ c.moveTo(-20,0); c.quadraticCurveTo(-25,-18,-20,-34); c.lineTo(20,-34); c.quadraticCurveTo(25,-18,20,0); c.quadraticCurveTo(0,4,-20,0); }
  else if(k === 2){ c.moveTo(-28,-2); c.quadraticCurveTo(-34,-58,0,-60); c.quadraticCurveTo(34,-58,28,-2); for(let i=0;i<4;i++) c.quadraticCurveTo(28-i*14-3.5,-13,28-(i+1)*14, i === 3 ? -2 : -3); }
  else { c.moveTo(-28,0); c.quadraticCurveTo(-36,-30,-22,-48); c.quadraticCurveTo(0,-62,22,-48); c.quadraticCurveTo(36,-30,28,0); c.quadraticCurveTo(0,4,-28,0); }
  c.closePath(); c.fill(); c.stroke();
  if(k === 1){ const g = c.createLinearGradient(0,-66,0,-30); g.addColorStop(0,'#ff6a6a'); g.addColorStop(1,'#cf3446'); c.fillStyle = g; c.beginPath(); c.moveTo(-38,-32); c.quadraticCurveTo(-36,-66,0,-68); c.quadraticCurveTo(36,-66,38,-32); c.quadraticCurveTo(0,-24,-38,-32); c.fill(); c.stroke(); c.fillStyle = '#fff'; circ(c,-18,-47,5.5); circ(c,4,-57,5); circ(c,22,-44,4.5); }
  if(k === 3){ c.fillStyle = '#ffe2a8'; for(const s of [-1,1]){ c.beginPath(); c.moveTo(s*10,-53); c.lineTo(s*17,-67); c.lineTo(s*20,-49); c.closePath(); c.fill(); c.stroke(); } c.fillStyle = '#ffd9a8'; c.beginPath(); c.ellipse(0,-11,16,11,0,0,TAU); c.fill(); }
  if(k !== 1){ c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-14,-41,5,8,.6,0,TAU); c.fill(); }
  const ey = k === 1 ? -20 : -30, ex = k === 1 ? 8 : 11, weak = hp < .35, o = hurt > .3;
  c.strokeStyle = ink; c.lineCap = 'round';
  for(const s of [-1,1]){ if(o){ c.lineWidth = 2.6; c.beginPath(); c.moveTo(s*ex+s*3.5,ey-3.5); c.lineTo(s*ex-s*2.5,ey); c.lineTo(s*ex+s*3.5,ey+3.5); c.stroke(); }
    else { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(s*ex,ey,5.6,6.4,0,0,TAU); c.fill(); c.lineWidth = 1.4; c.stroke(); c.fillStyle = ink; circ(c,s*ex-1.8,ey+.8,2.9); c.fillStyle = '#fff'; circ(c,s*ex-2.6,ey-.4,1); c.lineWidth = 2.6; c.beginPath(); c.moveTo(s*(ex+6),ey-(weak ? 6 : 10)); c.lineTo(s*(ex-5),ey-(weak ? 10 : 6)); c.stroke(); } }
  c.fillStyle = ink; c.beginPath(); if(weak || o) c.ellipse(-1,ey+13,4.5,3.4,0,0,TAU); else { c.moveTo(-9,ey+10); c.quadraticCurveTo(-1,ey+14,8,ey+10); c.quadraticCurveTo(0,ey+22,-9,ey+10); } c.fill();
  if(!weak && !o){ c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-5,ey+11.4); c.lineTo(-3,ey+15); c.lineTo(-1,ey+12.2); c.fill(); }
  if(weak){ c.fillStyle = '#8fdcff'; const d = (t*.8)%1; c.globalAlpha = 1-d; c.beginPath(); c.ellipse(ex+13,ey-6+d*12,2,3.2,0,0,TAU); c.fill(); }
  c.restore();
}

function drawTown(c, w, t, dt, L, tm){
  const FH = 9, bw = Math.min(40, L.sp-10);
  shown.town.forEach((z,i) => { const x = L.x(i), F = floorOf(z.min,z.goal), gp = grow[z.id] = Math.max(0,(grow[z.id]||0)-dt*1.1), col = z.color;
    c.fillStyle = 'rgba(20,20,40,.2)'; c.beginPath(); c.ellipse(x,GY+2,bw*.62,3,0,0,TAU); c.fill();
    let top = GY;
    for(let f=0; f<F.f; f++){ const last = f === F.f-1, h = FH*(last && gp ? clamp(1-gp+Math.sin(gp*9)*.18,0,1.2) : 1); c.fillStyle = shade2(col,f%2 ? .12 : 0); c.fillRect(x-bw/2,top-h,bw,h+.4); c.fillStyle = shade2(col,-.28); c.fillRect(x+bw*.28,top-h,bw*.22,h+.4); c.fillRect(x-bw/2,top-.8,bw,.8);
      const n = 3; for(let q=0;q<n;q++){ if(f === 0 && q === 1) continue; c.fillStyle = tm === 'night' ? (rnd(i*31+f*7+q) > .3 ? '#ffe48a' : '#43508c') : '#eaf8ff'; c.fillRect(x-bw*.4+q*bw*.23,top-h*.8,bw*.14,h*.52); }
      if(f === 0){ c.fillStyle = '#6b4028'; c.fillRect(x-bw*.17,top-7.4,bw*.15,7.4); } top -= h; }
    if(F.f < FLOORS.length){ const h = FH*F.frac; // ชั้นที่กำลังสร้าง เห็นเพิ่มขึ้นทุกครั้งที่บันทึก
      c.fillStyle = '#c9b08a'; c.fillRect(x-bw/2+1,top-h,bw-2,h); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.1; c.setLineDash([3,2]); c.strokeRect(x-bw/2+.6,top-FH,bw-1.2,FH-.4); c.setLineDash([]); top -= FH; }
    else { c.fillStyle = shade2(col,-.35); c.beginPath(); c.moveTo(x-bw/2-3,top); c.lineTo(x,top-13); c.lineTo(x+bw/2+3,top); c.fill(); top -= 11; }
    const y = top-11+Math.sin(t*2+i)*1; c.fillStyle = '#fff'; circ(c,x,y,9); c.strokeStyle = shade2(col,0); c.lineWidth = 1.8; c.beginPath(); c.arc(x,y,9,0,TAU); c.stroke(); drawIcon(c,z.icon,x,y,12.5); });
}

/* ---------- เฟรม ---------- */
let lastT = 0;
function frame(now, cv, tm){
  if(!shown || !cv.clientHeight) return;
  const cw = cv.clientWidth, ch = cv.clientHeight, w = H*cw/ch, k = Math.min(4, ch*(window.devicePixelRatio||1)/H);
  if(cv.width !== Math.round(w*k) || cv.height !== Math.round(H*k)){ cv.width = Math.round(w*k); cv.height = Math.round(H*k); }
  const t = now/1000, dt = clamp(t-lastT,0,.05), r = cv.getBoundingClientRect(); lastT = t;
  const c = cv.getContext('2d'); c.setTransform(k,0,0,k,0,0); c.globalAlpha = 1;
  buildBG(mode === 'boss' ? WORLDS[shown.boss.world % WORLDS.length] : mode === 'town' ? WORLDS[0] : worldOf(levelOf(shown.xp).lv), tm, Math.round(k*100)/100);
  const {L, free} = step(dt, w, r.bottom > 60 && r.top < innerHeight-60);
  drawBG(c, w, B.cam, t, tm);
  c.save(); c.translate(-B.cam,0);
  if(mode === 'quest') drawQuest(c,w,t,dt,L,free); else if(mode === 'boss') drawBoss(c,w,t,dt,L); else drawTown(c,w,t,dt,L,tm);
  drawBoy(c, B.x, GY-B.y, mode === 'town' ? 40 : mode === 'boss' ? 58 : 52, B.dir, t, tm, B.y > 1);
  for(const p of parts){ p.l += dt; p.vy += p.g*dt; p.x += p.vx*dt; p.y += p.vy*dt; const a = clamp((p.L-p.l)/.4,0,1); if(!a) continue; c.globalAlpha = a; c.fillStyle = p.c; if(p.k === 'dot') circ(c,p.x,p.y,p.s*.7); else if(p.k === 'star'){ star(c,p.x,p.y,p.s*1.5,p.r+t*3); c.fill(); } else { c.save(); c.translate(p.x,p.y); c.rotate(p.r+t*4); c.fillRect(-p.s/2,-p.s*.35,p.s,p.s*.7); c.restore(); } }
  c.globalAlpha = 1; parts = parts.filter(p => p.l < p.L && p.y < H+10);
  for(const f of floats){ f.l += dt; c.globalAlpha = clamp((f.L-f.l)/.4,0,1); label(c,f.s,clamp(f.x,B.cam+26,B.cam+w-26),f.y+14-Math.min(1,f.l*2)*12,13,f.c); } c.globalAlpha = 1; floats = floats.filter(f => f.l < f.L);
  c.restore();
  if(banner){ banner.l += dt; const q = banner.l; if(q > 0){ const s = q < .25 ? lerp(.3,1.12,q/.25) : q < .4 ? lerp(1.12,1,(q-.25)/.15) : 1, a = clamp((banner.L-q)/.35,0,1); c.save(); c.globalAlpha = a*.35; c.fillStyle = '#0a1840'; c.fillRect(0,0,w,H); c.globalAlpha = a; c.translate(w/2,72); c.save(); c.rotate(t*.4); c.fillStyle = 'rgba(255,225,110,.28)'; for(let i=0;i<12;i++){ c.beginPath(); c.moveTo(0,0); c.arc(0,0,130,i*TAU/12,i*TAU/12+.24); c.fill(); } c.restore(); c.scale(s,s); label(c,banner.t,0,banner.s ? -7 : 0,28,'#ffe14d','#b3261e',7); if(banner.s) label(c,banner.s,0,18,14,'#fff','#3a1d50',4); c.restore(); } if(q >= banner.L) banner = null; }
}
const MODES = ['quest','boss','town'];
return {update, hud, frame, MODES, _dbg:() => ({mode, ev, cur, shown, B, banner})};
})();

/* Level Up: วางตารางรายสัปดาห์ บันทึกสิ่งที่ทำ ดูความคืบหน้า
   ข้อมูลอยู่ในเครื่อง และซิงค์เป็นไฟล์ JSON ใน Google Drive ของผู้ใช้เมื่อล็อกอิน
   หน้าเว็บนี้ไม่มีแผนของใคร มีแค่ตัวอย่าง แผนจริงมาจาก Drive หรือไฟล์ที่นำเข้า */
(() => {
'use strict';
const CFG = window.APP_CONFIG || {};
const KEY = 'plan-data-v2', PKEY = 'plan-prefs-v1';
const SCOPE = 'https://www.googleapis.com/auth/drive.file openid email';
const DRIVE = 'https://www.googleapis.com/drive/v3/files', UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const APPKEY = 'plan2027';
const DAYS = ['จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์','อาทิตย์'];
const DS = ['จ.','อ.','พ.','พฤ.','ศ.','ส.','อา.'];
const MON = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const SLOTS = ['วันทำงาน 1','วันทำงาน 2','วันทำงาน 3','วันทำงาน 4','วันทำงาน 5','วันหยุด 1','วันหยุด 2'];
const PETS = ['cat-face','dog-face','rabbit-face','bear','panda','fox','tiger-face','koala','hamster','pig-face','mouse-face','monkey-face','frog','penguin','hatching-chick','owl','lion','unicorn','cow-face','turtle','dolphin'];
const ICONS = ['person-lifting-weights','flexed-biceps','person-running','running-shoe','person-swimming','person-in-lotus-position','books','open-book','memo','pencil','graduation-cap','dumpling','red-envelope','laptop','desktop-computer','robot','chart-increasing','bar-chart','money-bag','coin','light-bulb','brain','artist-palette','guitar','musical-note','camera','seedling','potted-plant','rocket','trophy','hundred-points','glowing-star','fire','alarm-clock','spiral-calendar','check-mark-button','puzzle-piece','video-game','bed','hot-beverage','red-apple','broccoli','house','toolbox','briefcase'];
const MOODS = ['star-struck','partying-face','hugging-face','sparkles','party-popper','sleeping-face','smiling-face-with-sunglasses'];
const FE = new Set([...PETS, ...ICONS, ...MOODS]);
/* หมวดของไอคอน ใช้ตอนเลือกไอคอนกิจกรรม (ใช้ครบทุกไอคอนที่มี) */
const ICON_CATS = [
  ['ออกกำลังกาย', ['person-lifting-weights','flexed-biceps','person-running','running-shoe','person-swimming','person-in-lotus-position','fire']],
  ['เรียนรู้และอ่านหนังสือ', ['books','open-book','memo','pencil','graduation-cap','brain','light-bulb','puzzle-piece']],
  ['งานและการเงิน', ['briefcase','laptop','desktop-computer','robot','chart-increasing','bar-chart','money-bag','coin','red-envelope','toolbox']],
  ['งานอดิเรกและความบันเทิง', ['artist-palette','guitar','musical-note','camera','video-game']],
  ['สุขภาพ อาหาร และการพักผ่อน', ['red-apple','broccoli','dumpling','hot-beverage','bed','sleeping-face','house']],
  ['อารมณ์และความรู้สึก', ['star-struck','partying-face','hugging-face','smiling-face-with-sunglasses','sparkles','party-popper']],
  ['เป้าหมายและความสำเร็จ', ['rocket','trophy','hundred-points','glowing-star','check-mark-button','alarm-clock','spiral-calendar']],
  ['ธรรมชาติและสัตว์', ['seedling','potted-plant', ...PETS]]
];
/* เวอร์ชันของแอป: แก้ทุกครั้งที่ปล่อยของใหม่ (คู่กับ CACHE ใน sw.js) */
const VERSION = '0.6.4', VER_TAG = 'เวอร์ชันทดสอบ (Beta)', VER_DATE = '2027-01-01';
const CHANGES = [
  ['0.6.4','เด็กผู้ชายวิ่งหน้าแรกเปลี่ยนจากวิดีโอเป็น CSS Animation ใช้ได้แม้ไม่มีเน็ต · แต่ละช่วงเวลาไม่เหมือนกัน เช้ามีคนวิ่งผ่าน เย็นมีหมาวิ่งตาม กลางคืนมีหมากับแมว · ฉากกลางคืนมีพระจันทร์และแสงไฟในหมู่บ้าน'],
  ['0.6.3','ผู้ช่วย AI ตอบเร็วขึ้น: ใช้รุ่น Gemini Flash-Lite แบบเดียวกับเว็บรายรับรายจ่าย และคำตอบขึ้นทีละส่วนโดยไม่ต้องรอจนครบ'],
  ['0.6.2', 'ตั้งค่า > กิจกรรมและเป้าหมาย: เป้าต่อสัปดาห์เปลี่ยนจากนาทีเป็นชั่วโมง เหมือนเป้าทั้งปี ใส่ทศนิยมได้ เช่น 5.5 = 5 ชั่วโมง 30 นาที (ค่าเดิมแปลงให้เอง)'],
  ['0.6.1', 'ไตรมาส: กรอกเป้าหมายชั่วโมงเองได้ (ไม่กรอกใช้เป้าทั้งปี ÷ 4) แสดง % = ชั่วโมงจริง ÷ เป้า และสีแนะนำ 80% ขึ้นไป เขียว · 50–79% เหลือง · ต่ำกว่า 50% แดง กดเลือกสถานะเองทับได้ · ทั้งปี: แก้เป้าชั่วโมงทั้งปีได้ในตาราง เห็น % ของแต่ละกิจกรรมและรวม ช่องไตรมาสบอกทั้งชั่วโมงและ %'],
  ['0.6.0', 'สรุปผลมีแบบ ไตรมาส: ตั้งเป้าหมายหลัก 1 ประโยคต่อกิจกรรม เห็นชั่วโมงที่ทำจริงอัตโนมัติ ประเมินสถานะตอนสิ้นไตรมาส เขียว ผ่าน / เหลือง ประคอง / แดง ปรับโครง พร้อมหมายเหตุ · ทั้งปี มีตารางภาพรวม 4 ไตรมาส (ชั่วโมงในช่อง สีตามสถานะ) และช่องเขียนบทสรุปปีกับทิศทางปีถัดไป · เป้ารายไตรมาสแบบเดิมย้ายมาเป็นเป้าหมายหลักของไตรมาสนั้นให้เอง'],
  ['0.5.2', 'เอาคำอธิบายเอฟเฟกต์ในปุ่มเฟืองออก · ไอคอนกิจกรรมแสดงสีที่เลือกเต็มสีทุกหน้า'],
  ['0.5.1', 'แอนิเมชันหน้าแรกเล่นทันทีที่เปิดแอป ไม่ต้องสลับหน้าก่อน · เอฟเฟกต์แบบ ตามอากาศจริง (ค่าเริ่มต้น) ฝนตกขึ้นฝน ฝนฟ้าคะนองมีฟ้าแลบ หิมะตกขึ้นหิมะ ลมแรงขึ้นใบไม้ปลิว ช่วงซากุระบานในที่ที่อยู่ขึ้นซากุระ ยังเลือกเอฟเฟกต์เองได้ที่ปุ่มเฟือง'],
  ['0.5.0', 'หน้าแรกมีแอนิเมชันเด็กผู้ชายวิ่ง ปุ่มเฟืองเลือกเอฟเฟกต์ (หิมะ ใบไม้ ฝน ซากุระ) และแสงตามเวลาจริง กลางวัน เย็น กลางคืน · ถาม AI สำเร็จแล้วช่องพิมพ์จะว่าง · เอา AI ออกจากหน้าสรุปผล'],
  ['0.4.0', 'หน้าแรกมีสภาพอากาศข้างคำว่า วันนี้ และผู้ช่วย AI อยู่ส่วนที่ 2 · ไอคอนกิจกรรมครบทุกแบบ แยกหมวด · เปิด/ปิดสำรองอัตโนมัติได้ · ย้ายวิธีใช้งานไปไว้ในตั้งค่า · ปุ่มส่งเข้าปฏิทินอยู่หน้าสัปดาห์'],
  ['0.3.0', 'กดเพิ่มเข้าปฏิทิน iPhone ได้ในครั้งเดียว'],
  ['0.2.0', 'ปรับหน้าตาให้ใช้ง่ายขึ้น ปุ่ม ✓ วงกลม แถบวันในสัปดาห์ หน้าสรุปผล สัปดาห์/เดือน/ทั้งปี'],
  ['0.1.0', 'เริ่มต้น: วางแผนรายสัปดาห์ บันทึก ดูผลทั้งปี ซิงค์ Google Drive']
];

/* ---------- ตัวช่วย ---------- */
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2,'0');
const ymd = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse = s => { const [y,m,d] = String(s).split('-').map(Number); return new Date(y,(m||1)-1,d||1); };
const addDays = (d,n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x; };
const monday = d => { const x = new Date(d.getFullYear(),d.getMonth(),d.getDate()); return addDays(x, -((x.getDay()+6)%7)); };
const wd = s => (parse(s).getDay()+6)%7;
const thDate = s => { const d = parse(s); return d.getDate()+' '+MON[d.getMonth()]; };
const todayS = () => ymd(new Date());
const nowHM = () => { const d = new Date(); return pad(d.getHours())+':'+pad(d.getMinutes()); };
const stamp = () => { const d = new Date(); return ymd(d)+' '+pad(d.getHours())+':'+pad(d.getMinutes()); };
const hrs = m => { const h = m/60; return (h >= 10 ? Math.round(h) : Math.round(h*10)/10).toLocaleString('th-TH'); };
const mins = m => m >= 60 ? (Math.floor(m/60)+' ชม.'+(m%60 ? ' '+(m%60)+' นาที' : '')) : m+' นาที';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const sleep = ms => new Promise(ok => setTimeout(ok, ms));
const colorOk = c => /^#[0-9a-f]{6}$/i.test(c||'') ? c : '#7c8ca3';
const feImg = (n, attr = '') => FE.has(n) ? '<img src="icons/fe/'+n+'.webp" alt=""'+attr+'>' : '';
const inFrame = (() => { try { return window.top !== window.self; } catch(e){ return true; } })();
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/* ---------- ค่าตัวอย่าง (ไม่มีแผนของใคร) ---------- */
const R = (s,t,m,a,n='') => ({s,t,m,a,n});
const DEF_ACTS = [
  {id:'a1', name:'อ่านหนังสือ', icon:'books', color:'#3a8ee6', week:120, goalH:100, goalN:0, min:10},
  {id:'a2', name:'ฝึกทักษะใหม่', icon:'light-bulb', color:'#f0a030', week:90, goalH:78, goalN:0, min:0},
  {id:'a3', name:'งานอดิเรก', icon:'artist-palette', color:'#9b6be0', week:60, goalH:52, goalN:0, min:0}
];
const DEF_TPL = {
  a:{name:'แม่แบบ A (ตัวอย่าง)', rows:[R(0,'19:00',30,'a1'),R(1,'19:00',45,'a2'),R(2,'19:00',30,'a1'),R(3,'19:00',45,'a2'),R(4,'19:00',30,'a1'),R(5,'10:00',60,'a3'),R(6,'10:00',30,'a1')]},
  b:{name:'แม่แบบ B (ตัวอย่าง)', rows:[R(0,'14:00',30,'a1'),R(1,'14:00',45,'a2'),R(2,'14:00',30,'a1'),R(3,'14:00',45,'a2'),R(4,'14:00',30,'a1'),R(5,'16:00',60,'a3'),R(6,'15:00',30,'a1')]}
};

/* ---------- สถานะ ---------- */
let S, P, storeOK = true, dirty = false;
const fresh = () => ({v:2, acts:structuredClone(DEF_ACTS), tpl:structuredClone(DEF_TPL), items:[], ms:[], qr:[], yr:[], alarm:10, off:[5,6], pet:'cat-face', autoBk:true, del:{}, cfgAt:0});
function fix(o){
  const d = fresh();
  if(!o || typeof o !== 'object') return d;
  for(const k of Object.keys(d)) if(o[k] === undefined || o[k] === null) o[k] = d[k];
  if(!Array.isArray(o.items)) o.items = [];
  if(!Array.isArray(o.ms)) o.ms = [];
  if(!Array.isArray(o.qr)) o.qr = [];
  if(!Array.isArray(o.yr)) o.yr = [];
  // เป้ารายไตรมาสแบบเดิม (หลายข้อ ติ๊กได้) ย้ายมาเป็นเป้าหมายหลักของไตรมาสนั้น ครั้งเดียว
  if(o.ms.length){ const have = new Set(o.qr.map(x => x.id)), g = {};
    for(const m of o.ms){ const q = +m.q, y = +m.y || 2027; if(!m.t || !m.a || !(q >= 1 && q <= 4)) continue; const id = qid(y, q, m.a); if(have.has(id)) continue; (g[id] ||= {id, y, q, a:m.a, ms:[], st:'', n:'', u:0}).ms.push(String(m.t)); }
    for(const x of Object.values(g)){ x.ms = x.ms.join(' · '); o.qr.push(x); } }
  if(!Array.isArray(o.acts) || !o.acts.length) o.acts = d.acts;
  if(!o.tpl || typeof o.tpl !== 'object' || !Object.keys(o.tpl).length) o.tpl = d.tpl;
  for(const a of o.acts){ a.color = colorOk(a.color); if(!FE.has(a.icon)) a.icon = 'glowing-star'; for(const k of ['week','goalH','goalN','min']) a[k] = +a[k] || 0; }
  if(!FE.has(o.pet)) o.pet = 'cat-face';
  return o;
}
function load(){
  try { const raw = localStorage.getItem(KEY); S = fix(raw ? JSON.parse(raw) : null); } catch(e){ storeOK = false; S = fresh(); }
  try { P = JSON.parse(localStorage.getItem(PKEY) || 'null') || {}; } catch(e){ P = {}; }
}
function saveLocal(){ try { localStorage.setItem(KEY, JSON.stringify(S)); storeOK = true; } catch(e){ storeOK = false; } }
function savePrefs(){ try { localStorage.setItem(PKEY, JSON.stringify(P)); } catch(e){} }
function save(){ saveLocal(); dirty = true; scheduleSync(1500); }
const touch = o => { o.u = Date.now(); return o; };
const cfgTouch = () => { S.cfgAt = Date.now(); };
function dropWhere(pred){ const now = Date.now(); S.items = S.items.filter(i => { if(pred(i)){ S.del[i.id] = now; return false; } return true; }); }

const act = id => S.acts.find(a => a.id === id) || {id, name:'(ลบแล้ว)', icon:'glowing-star', color:'#7c8ca3', week:0, goalH:0, goalN:0, min:0};
const sortIt = (a,b) => (a.date+a.t).localeCompare(b.date+b.t);
const inRange = (a,b) => S.items.filter(i => i.date >= a && i.date <= b).sort(sortIt);
const inWeek = mon => inRange(ymd(mon), ymd(addDays(mon,6)));

/* ---------- UI state ---------- */
let tab = 'today', wk = monday(new Date()), statYear = new Date().getFullYear(), chartAct = 'all', setTpl = null, undoBuf = null;
let needLogin = false, syncing = false, syncErr = '', syncTimer = null;
if(new Date() < new Date(2027,0,1)) statYear = 2027;
let statQ = new Date() < new Date(2027,0,1) ? 1 : Math.floor(new Date().getMonth()/3)+1;
const app = $('app');

/* ---------- toast ---------- */
let toastTimer;
function toast(msg, undo){
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role','status');
  el.innerHTML = '<span>'+esc(msg)+'</span>'+(undo ? '<button class="sm" data-a="undo">เลิกทำ</button>' : '');
  document.body.appendChild(el);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.remove(), undo ? 6000 : 3000);
}
function keepUndo(){ undoBuf = JSON.stringify(S.items); }
function doUndo(){
  if(!undoBuf) return;
  const old = JSON.parse(undoBuf), now = Date.now(), keep = new Set(old.map(i => i.id));
  for(const i of S.items) if(!keep.has(i.id)) S.del[i.id] = now;
  for(const i of old){ i.u = now; delete S.del[i.id]; }
  S.items = old; undoBuf = null; save(); render(); document.querySelector('.toast')?.remove();
}


/* ---------- แอนิเมชันหน้าแรก ----------
   ฉากแยกเป็นชั้น ๆ แล้วขยับด้วย CSS ล้วน (ดู .run ใน app.css) มี 3 ช่วงเวลา day|eve|night ใน anim/
   <id>-<เวลา>-bg = ท้องฟ้ากับภูเขา (อยู่นิ่ง), -tree = ต้นซากุระ, -road = รั้วกับเส้นลู่, -grass = หญ้าหน้าสุด, -run = ท่าวิ่ง 8 ท่าเรียงแนวนอน
   เพิ่มตัวใหม่: ใส่ไฟล์ครบชุดตามชื่อนี้ แล้วเพิ่มแถวใน ANIMS */
const ANIMS = [{id:'boy', name:'เด็กผู้ชายวิ่ง'}];
const ANIM_FX = [['auto','ตามอากาศจริง'],['none','ปกติ'],['snow','หิมะตก'],['leaf','ใบไม้ปลิว'],['rain','ฝนตก'],['petal','ซากุระร่วง']];
const ANIM_TM = [['auto','ตามเวลาจริง'],['day','กลางวัน'],['eve','เย็น'],['night','กลางคืน']];
function animP(){ if(!P.anim || typeof P.anim !== 'object') P.anim = {}; const A = P.anim;
  if(typeof A.on !== 'boolean') A.on = true; if(!ANIMS.some(x => x.id === A.id)) A.id = ANIMS[0].id;
  if(!A.wx1){ if(!A.fx || A.fx === 'none') A.fx = 'auto'; A.wx1 = 1; }
  if(!ANIM_FX.some(x => x[0] === A.fx)) A.fx = 'auto'; if(!ANIM_TM.some(x => x[0] === A.tm)) A.tm = 'auto'; return A; }
/* เอฟเฟกต์ตามอากาศจริง: ใช้ข้อมูล Open-Meteo ที่โหลดไว้ (ไม่เกิน 3 ชม.) เรียงตามความสำคัญ
   1) ฝนปรอย/ฝน/ฝนฟ้าคะนอง = ฝน  2) หิมะ = หิมะ  3) ลมแรง (เฉลี่ย 25 กม./ชม.ขึ้นไป หรือกระโชก 40 ขึ้นไป) = ใบไม้ปลิว
   4) ฤดูซากุระบาน ณ ที่ที่อยู่ = ซากุระ  5) อื่น ๆ = ปกติ */
function sakuraSeason(lat, lon, t){
  const d = new Date(), md = (d.getMonth()+1)*100 + d.getDate();
  if(lat >= 30 && lat <= 46) return md >= 320 && md <= 425;                        // ญี่ปุ่น เกาหลี จีน ยุโรป อเมริกา: ปลายมี.ค.-ปลายเม.ย.
  if(lat <= -30 && lat >= -46) return md >= 910 && md <= 1015;                      // ออสเตรเลีย นิวซีแลนด์: ก.ย.-ต.ค.
  if(lat >= 16 && lat <= 21 && lon >= 97 && lon <= 106) return (md >= 1220 || md <= 215) && t <= 18; // นางพญาเสือโคร่ง ดอยภาคเหนือ ช่วงหนาวจัด
  return false; }
function animFx(){ const A = animP(); if(A.fx !== 'auto') return [A.fx, 1];
  const w = P.wx; if(P.wxOff || !w || Date.now() - w.at > 3*36e5) return ['none', 1]; const c = w.c;
  if(c >= 51 && c <= 57) return ['rain', .45];
  if((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return ['rain', c === 61 || c === 80 ? .7 : 1];
  if(c >= 95) return ['rain', 1.3];
  if((c >= 71 && c <= 77) || c === 85 || c === 86) return ['snow', 1];
  if((w.w || 0) >= 25 || (w.g || 0) >= 40) return ['leaf', 1];
  if(P.geo && sakuraSeason(P.geo[0], P.geo[1], w.t)) return ['petal', 1];
  return ['none', 1]; }
function animTime(){ const A = animP(); if(A.tm !== 'auto') return A.tm; const h = new Date().getHours(); return h >= 6 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'eve' : 'night'; }
/* ของข้างทาง (anim/park-<เวลา>-<ชื่อ>.webp) ใช้ร่วมกันทุกตัวละคร หน่วยเป็น px ของภาพต้นฉบับ 1344x560
   [ชื่อ, ตำแหน่งซ้ายบนแถบยาว PARK_W, ขอบล่าง]  PARK_W = 3 เท่าของแถบรั้ว จะได้เลื่อนด้วยความเร็วเดียวกันพอดี */
const PARK_W = 3717, PARK_SIZE = {cat:[48,72,4], lamp:[61,300,1], bench:[158,97,1], flowers:[92,63,1], vend:[131,180,1]};
/* แต่ละช่วงเวลามีของไม่เหมือนกัน: เช้ามีผู้หญิงวิ่งผ่าน เย็นมีหมา กลางคืนมีหมากับแมว (หมาและคนวิ่งผ่านอยู่ใน CAST) */
const PARK = {
  day:[['flowers',160,438],['bench',620,438],['lamp',1120,434],['flowers',1560,438],['flowers',1680,438],['vend',2130,438],['bench',2330,438],['lamp',2760,434],['flowers',3260,438]],
  eve:[['lamp',160,434],['bench',300,438],['flowers',900,438],['lamp',1400,434],['flowers',1950,438],['lamp',2640,434],['bench',2780,438],['flowers',3300,438]],
  night:[['lamp',120,434],['cat',560,398],['lamp',1050,434],['bench',1180,438],['lamp',1980,434],['vend',2090,438],['flowers',2290,438],['cat',2620,398],['lamp',2910,434],['bench',3040,438]]
};
const CAST = {day:['pal'], eve:['dog'], night:['dog']};
function runScene(){
  const tm = animTime(), f = k => 'anim/'+animP().id+'-'+tm+'-'+k+'.webp', pk = k => '<img src="anim/park-'+tm+'-'+k+'.webp" alt="" draggable="false">';
  const im = k => '<img src="'+f(k)+'" alt="" draggable="false">', bg = k => ' style="background-image:url('+f(k)+')"', pc = (v, m) => (v/m*100).toFixed(3)+'%';
  const item = (k, x, b) => { const [w,h,n] = PARK_SIZE[k]; return '<div class="r-it '+k+'" style="left:'+pc(x,PARK_W)+';top:'+pc(b-h,560)+';width:'+pc(w,PARK_W)+';height:'+pc(h,560)+(n > 1 ? ';--n:'+n : '')+'">'+pk(k)+'</div>'; };
  const cast = CAST[tm], park = PARK[tm].map(([k,x,b]) => item(k,x,b)+(x < 1344 ? item(k,x+PARK_W,b) : '')).join('');       // ช่วงต้นแถบวางซ้ำท้ายแถบ ให้วนต่อกันสนิท
  const boy = '<div class="r-boy">'+im('run')+'</div>', dog = cast.includes('dog') ? '<div class="r-dog">'+pk('dog')+'</div>' : '';
  return '<div class="run t-'+tm+'" id="hrun" data-k="'+f('')+'" aria-hidden="true">'+im('bg')+
    '<div class="r-tree">'+im('tree')+'</div><div class="r-road"'+bg('road')+'></div><div class="r-park">'+park+'</div>'+
    (cast.includes('pal') ? '<div class="r-pal"><i class="r-ps"></i><div>'+pk('pal')+'</div></div>' : '')+
    '<i class="r-sh"></i>'+(dog ? '<i class="r-sh dg"></i>' : '')+(tm === 'eve' ? '<div class="r-long">'+dog+boy+'</div>' : '')+
    dog+boy+'<b class="r-sw"></b><b class="r-sw"></b><b class="r-sw"></b><div class="r-grass"'+bg('grass')+'></div></div>';
}
const GEAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
function animScene(){
  const A = animP(), gear = '<button class="gear" data-a="animset" aria-label="ตั้งค่าแอนิเมชัน">'+GEAR+'</button>';
  if(!A.on) return '<div class="scene off"><span class="sub">แอนิเมชันปิดอยู่ กดเฟืองเพื่อเปิด</span>'+gear+'</div>';
  return '<div class="scene">'+runScene()+'<canvas id="hfx" aria-hidden="true"></canvas>'+gear+'</div>';
}
function animSheet(){
  const A = animP(), row = (k, list) => '<div class="row" style="flex-wrap:wrap;gap:6px">'+list.map(([v,l]) => '<button class="chip'+(A[k] === v ? ' on' : '')+'" data-a="animpick" data-k="'+k+'" data-v="'+v+'" aria-pressed="'+(A[k] === v)+'">'+esc(l)+'</button>').join('')+'</div>';
  const html = '<h2>แอนิเมชันหน้าแรก</h2><p class="sub">ตั้งค่าเฉพาะเครื่องนี้</p>'+
    '<h3>แบบ</h3>'+row('id', ANIMS.map(x => [x.id, x.name]))+
    '<h3>เอฟเฟกต์</h3>'+row('fx', ANIM_FX)+
    '<h3>แสง</h3>'+row('tm', ANIM_TM)+
    '<div class="srow" style="margin-top:14px"><span class="grow">แสดงแอนิเมชัน</span><button class="chip'+(A.on ? ' on' : '')+'" data-a="animpick" data-k="on" aria-pressed="'+A.on+'">'+(A.on ? 'เปิดอยู่' : 'ปิดอยู่')+'</button></div>'+
    '<button class="pri" style="width:100%;margin-top:16px" data-a="close">เสร็จ</button>';
  const cur = document.querySelector('.sheet-bg .sheet');
  if(cur && cur.querySelector('[data-a="animpick"]')) cur.innerHTML = html; else sheet(html);
}
/* หน้าถูกวาดใหม่บ่อย: ใช้ฉากเดิมต่อถ้าเป็นช่วงเวลาเดียวกัน (รูปไม่กะพริบ) และตั้ง --t ตามนาฬิกา ให้วิ่งต่อจากจุดเดิมไม่กระตุกกลับไปเริ่มใหม่ */
function animMount(keep){
  let r = $('hrun'); if(!r) return;
  if(keep && keep !== r && keep.dataset.k === r.dataset.k){ r.replaceWith(keep); r = keep; }
  r.style.setProperty('--t', (-performance.now()/1000).toFixed(3)+'s');
  if(!animRAF) animRAF = requestAnimationFrame(animFrame);
}
let animRAF = 0, wxTry = -1e9;
const arnd = i => { const x = Math.sin(i*127.1+311.7)*43758.5453; return x - Math.floor(x); };
function animFrame(now){
  animRAF = 0;
  const cv = $('hfx'); if(!cv || document.hidden) return;
  if(animP().fx === 'auto' && P.geo && !P.wxOff && now - wxTry > 6e4 && (!P.wx || Date.now() - P.wx.at > 30*6e4)){ wxTry = now; wxLoad(); }
  const [fx, fxN] = animFx(), tm = animTime(), t = now/1000, H = 48, W = Math.round(H*cv.clientWidth/Math.max(1,cv.clientHeight));
  const k = Math.min(4, Math.max(1, Math.round(cv.clientHeight*devicePixelRatio/H)));
  if(cv.width !== W*k || cv.height !== H*k){ cv.width = W*k; cv.height = H*k; }
  const c = cv.getContext('2d'); c.setTransform(k,0,0,k,0,0); c.clearRect(0,0,W,H);
  const dot = (x,y,r) => { c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill(); };
  if(tm === 'night'){ c.fillStyle = '#fff'; for(let i=0;i<26;i++){ c.globalAlpha = .3+.7*Math.abs(Math.sin(t*1.3+i*2.1)); c.fillRect(arnd(i)*W, arnd(i+9)*H*.3, .6, .6); } c.globalAlpha = 1; }
  const wrap = (v,m) => ((v % m) + m) % m;
  if(fx === 'snow'){ c.fillStyle = '#fff'; c.globalAlpha = .8; for(let i=0;i<Math.round(W*.45*fxN);i++) dot(wrap(arnd(i)*W*1.3 - t*(5+arnd(i+1)*6) + Math.sin(t+i)*3, W+10)-5, wrap(arnd(i+2)*H + t*(7+arnd(i+3)*6), H), .35+arnd(i+4)*.6); c.globalAlpha = 1; }
  if(fx === 'rain' && fxN > 1){ const f = t % 9; if(f < .12 || (f > .25 && f < .32)){ c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0,0,W,H); } }
  if(fx === 'rain'){ c.strokeStyle = '#dbe9ff'; c.lineWidth = .3; c.globalAlpha = .6; c.beginPath(); for(let i=0;i<Math.round(W*.5*fxN);i++){ const x = wrap(arnd(i)*W*1.2 - t*30, W+20)-10, y = wrap(arnd(i+1)*H + t*(70+arnd(i+2)*30), H+6)-6; c.moveTo(x,y); c.lineTo(x-1.2,y+4); } c.stroke(); c.globalAlpha = 1; }
  if(fx === 'leaf' || fx === 'petal'){ const leaf = fx === 'leaf', cols = leaf ? ['#f29b38','#e8c23a','#d65f3a','#8ccf5a'] : ['#ffb7cf','#ff9fc0','#ffd3e2'];
    for(let i=0;i<Math.round((leaf ? 20 : 30)*fxN);i++){ const x = wrap(arnd(i)*W*1.4 - t*(22+arnd(i+1)*14), W+20)-10, y = wrap(arnd(i+2)*H + t*(5+arnd(i+3)*5) + Math.sin(t*2+i)*3, H);
      c.save(); c.translate(x,y); c.rotate(t*(2+arnd(i)*2)+i); c.scale(1, Math.abs(Math.sin(t*3+i))+.2); c.fillStyle = cols[i % cols.length]; c.beginPath(); c.ellipse(0,0,leaf?1.5:1.1,leaf?.8:.65,0,0,Math.PI*2); c.fill(); c.restore(); } }
  animRAF = requestAnimationFrame(animFrame);
}

/* ---------- sheet (dialog) ---------- */
function sheet(html, onReady){
  closeSheet();
  const bg = document.createElement('div'); bg.className = 'sheet-bg';
  bg.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">'+html+'</div>';
  bg.addEventListener('click', e => { if(e.target === bg) closeSheet(); });
  document.body.appendChild(bg);
  onReady?.(bg.firstChild);
}
function closeSheet(){ document.querySelector('.sheet-bg')?.remove(); }

/* ---------- ล็อกอิน Google (OAuth redirect เหมือนเว็บรายรับรายจ่าย) ---------- */
const auth = {
  get(){ try { return JSON.parse(localStorage.getItem('plan-auth')||'null'); } catch(e){ return null; } },
  token(){ const a = this.get(); return a && a.exp > Date.now() + 60000 ? a.token : null; },
  clear(){ try { localStorage.removeItem('plan-auth'); } catch(e){} },
  redirectUri(){ return location.origin + location.pathname; },
  login(silent, opt = {}){
    const st = uid(); sessionStorage.setItem('oauthState', st);
    const p = new URLSearchParams({client_id:CFG.GOOGLE_CLIENT_ID, redirect_uri:this.redirectUri(), response_type:'token', scope:SCOPE, include_granted_scopes:'true', state:st});
    const hint = opt.choose ? '' : (opt.hint || P.email); if(hint) p.set('login_hint', hint);
    if(opt.choose) p.set('prompt','select_account');
    if(silent) p.set('prompt','none');
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + p);
  },
  consumeRedirect(){
    if(!location.hash.includes('access_token') && !location.hash.includes('error=')) return null;
    const p = new URLSearchParams(location.hash.slice(1));
    history.replaceState(null, '', location.pathname + location.search);
    const expect = sessionStorage.getItem('oauthState'); sessionStorage.removeItem('oauthState');
    if(p.get('error')) return {error:p.get('error')};
    if(!expect || p.get('state') !== expect) return {error:'state'};
    if(!String(p.get('scope')||'').includes('drive.file')) return {error:'scope'};
    localStorage.setItem('plan-auth', JSON.stringify({token:p.get('access_token'), exp:Date.now() + (+p.get('expires_in')||3600)*1000}));
    return {ok:true};
  }
};
class AuthError extends Error {}
async function api(url, opt = {}){
  const tok = auth.token(); if(!tok) throw new AuthError('no token');
  const r = await fetch(url, {...opt, headers:{'Authorization':'Bearer '+tok, 'Content-Type':'application/json', ...(opt.headers||{})}});
  if(r.status === 401){ auth.clear(); throw new AuthError('expired'); }
  if(!r.ok){ const t = await r.text(); throw new Error('HTTP '+r.status+': '+t.slice(0,200)); }
  if(opt.raw) return r;
  return r.status === 204 ? null : r.json();
}
function startGoogle(){
  if(!CFG.GOOGLE_CLIENT_ID){ toast('ยังไม่ได้ใส่ Google Client ID ใน config.js'); return; }
  if(inFrame){ toast('หน้าทดลองนี้ล็อกอินไม่ได้ เปิดจากลิงก์ของคุณเอง'); return; }
  if(standalone() && !P.email && !sessionStorage.getItem('loginNoted')){
    sheet('<h2>เข้าสู่ระบบด้วย Google</h2><p>แอปที่เพิ่มไว้หน้าโฮมแยกการล็อกอินจาก Safari ครั้งแรกต้องพิมพ์อีเมลและรหัสผ่าน Google เอง (iPhone เติมรหัสที่บันทึกไว้ให้ได้) หลังจากนั้นแอปจะจำไว้</p><div class="row" style="margin-top:12px"><button class="pri grow" data-a="gogoogle">ไปต่อ</button><button class="ghost" data-a="close">ยกเลิก</button></div>');
    return;
  }
  if(P.mode !== 'google'){ P.carry = true; }
  P.mode = 'google'; savePrefs(); auth.login(false);
}
async function ensureEmail(){
  if(P.email) return;
  const u = await api('https://openidconnect.googleapis.com/v1/userinfo');
  P.email = u.email || ''; savePrefs();
}
function signOut(){
  const tok = auth.token();
  if(tok) fetch('https://oauth2.googleapis.com/revoke?token='+encodeURIComponent(tok), {method:'POST'}).catch(() => {});
  auth.clear(); P = {mode:null}; savePrefs(); needLogin = false; render(); toast('ออกจากระบบแล้ว ข้อมูลในเครื่องยังอยู่');
}

/* ---------- Google Drive: ไฟล์ข้อมูล + สำรอง ---------- */
const q = s => encodeURIComponent(s);
async function folderId(){
  if(P.folderId) return P.folderId;
  const f = await api(DRIVE+'?q='+q("appProperties has { key='"+APPKEY+"' and value='folder' } and trashed=false")+'&fields=files(id)&spaces=drive');
  let id = f.files?.[0]?.id;
  if(!id) id = (await api(DRIVE+'?fields=id', {method:'POST', body:JSON.stringify({name:CFG.FOLDER_NAME||'Level Up', mimeType:'application/vnd.google-apps.folder', appProperties:{[APPKEY]:'folder'}})})).id;
  P.folderId = id; savePrefs(); return id;
}
async function findDataFile(){
  if(P.fileId){
    try { const m = await api(DRIVE+'/'+P.fileId+'?fields=id,trashed'); if(m && !m.trashed) return m.id; }
    catch(e){ if(e instanceof AuthError) throw e; }
  }
  const f = await api(DRIVE+'?q='+q("appProperties has { key='"+APPKEY+"' and value='data' } and trashed=false")+'&orderBy=modifiedTime desc&fields=files(id)&spaces=drive');
  P.fileId = f.files?.[0]?.id || null; savePrefs(); return P.fileId;
}
async function readJson(id){ const r = await api(DRIVE+'/'+id+'?alt=media', {raw:true}); return r.json(); }
async function createJson(name, data, props){
  const b = 'plan'+uid(), meta = {name, mimeType:'application/json', parents:[await folderId()], appProperties:props};
  const body = '--'+b+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n--'+b+'\r\nContent-Type: application/json\r\n\r\n'+JSON.stringify(data)+'\r\n--'+b+'--';
  return (await api(UPLOAD+'?uploadType=multipart&fields=id', {method:'POST', body, headers:{'Content-Type':'multipart/related; boundary='+b}})).id;
}
async function writeData(id, data){
  const wrap = {app:APPKEY, v:2, at:new Date().toISOString(), data};
  if(id){ await api(UPLOAD+'/'+id+'?uploadType=media', {method:'PATCH', body:JSON.stringify(wrap)}); return id; }
  const nid = await createJson('ข้อมูลแผน.json', wrap, {[APPKEY]:'data'}); P.fileId = nid; savePrefs(); return nid;
}

/* รวมข้อมูลสองฝั่ง: รายการไหนแก้ทีหลังชนะ รายการที่ลบแล้วไม่กลับมา ตั้งค่าใช้ฝั่งที่แก้ล่าสุด */
function merge(L, Rm){
  const del = {...(Rm.del||{})};
  for(const [k,v] of Object.entries(L.del||{})) if(!(del[k] >= v)) del[k] = v;
  const pick = (a, b) => { const m = new Map(); for(const x of [...(a||[]), ...(b||[])]){ const o = m.get(x.id); if(!o || (x.u||0) > (o.u||0)) m.set(x.id, x); } return [...m.values()].filter(x => !(del[x.id] >= (x.u||0))); };
  const cfg = (L.cfgAt||0) >= (Rm.cfgAt||0) ? L : Rm;
  const old = Date.now() - 180*864e5; for(const k of Object.keys(del)) if(del[k] < old) delete del[k];
  return fix({v:2, acts:cfg.acts, tpl:cfg.tpl, alarm:cfg.alarm, off:cfg.off, pet:cfg.pet, autoBk:cfg.autoBk, cfgAt:cfg.cfgAt||0, items:pick(L.items, Rm.items), ms:pick(L.ms, Rm.ms), qr:pick(L.qr, Rm.qr), yr:pick(L.yr, Rm.yr), del});
}
function scheduleSync(ms){ clearTimeout(syncTimer); if(P.mode === 'google') syncTimer = setTimeout(sync, ms); }
async function sync(){
  if(P.mode !== 'google' || inFrame) return;
  if(syncing){ scheduleSync(2000); return; }
  if(!navigator.onLine){ syncErr = 'ออฟไลน์ จะซิงค์เมื่อมีเน็ต'; renderSyncLine(); return; }
  if(!auth.token()){ needLogin = true; render(); return; }
  syncing = true; dirty = false; syncErr = ''; renderSyncLine();
  try {
    await ensureEmail();
    const id = await findDataFile();
    const remote = id ? await readJson(id).catch(() => null) : null;
    const before = JSON.stringify(S);
    let merged;
    if(remote?.data && !S.replace) merged = merge(S, fix(remote.data));
    else {
      merged = fix(JSON.parse(before)); delete merged.replace;
      if(remote?.data){ const now = Date.now(), have = new Set([...merged.items, ...merged.ms, ...merged.qr, ...merged.yr].map(x => x.id)); for(const x of [...(remote.data.items||[]), ...(remote.data.ms||[]), ...(remote.data.qr||[]), ...(remote.data.yr||[])]) if(!have.has(x.id)) merged.del[x.id] = now; }
    }
    if(P.carry){ delete P.carry; savePrefs(); }
    const changed = JSON.stringify(merged) !== before;
    S = merged; saveLocal();
    if(!remote?.data || JSON.stringify(merged) !== JSON.stringify(fix(remote.data))) await writeData(id, merged);
    P.lastSync = Date.now(); savePrefs(); needLogin = false;
    if(changed) render(); else renderSyncLine();
    autoBackup();
  } catch(e){
    if(e instanceof AuthError){ needLogin = true; render(); }
    else { syncErr = 'ซิงค์ไม่สำเร็จ จะลองใหม่ภายหลัง'; console.error(e); }
  } finally {
    syncing = false; renderSyncLine();
    if(dirty) scheduleSync(1500);
  }
}
const BK_LABEL = {auto:'อัตโนมัติ', manual:'กดสำรองเอง', pre:'ก่อนกู้คืน'};
async function makeBackup(kind){
  const data = JSON.parse(JSON.stringify(S));
  await createJson('สำรอง '+stamp().replace(':','-')+' ('+BK_LABEL[kind]+').json', {app:APPKEY, v:2, at:new Date().toISOString(), data}, {[APPKEY]:'backup', kind, n:String(data.items.length)});
  P.lastBackup = Date.now(); savePrefs();
  if(kind === 'auto'){ try { const old = (await listBackups()).filter(f => f.appProperties?.kind === 'auto').slice(30); for(const f of old) await api(DRIVE+'/'+f.id, {method:'DELETE'}); } catch(e){ console.error(e); } }
}
async function listBackups(){
  const f = await api(DRIVE+'?q='+q("'"+await folderId()+"' in parents and appProperties has { key='"+APPKEY+"' and value='backup' } and trashed=false")+'&orderBy=createdTime desc&pageSize=100&fields=files(id,name,createdTime,appProperties)&spaces=drive');
  return f.files || [];
}
async function autoBackup(){
  if(S.autoBk === false || P.lastAutoBackup === todayS() || !S.items.length) return;
  try { await makeBackup('auto'); P.lastAutoBackup = todayS(); savePrefs(); } catch(e){ console.error('backup', e); }
}
async function backupNow(){
  if(P.mode !== 'google'){ toast('ล็อกอิน Google ก่อน หรือใช้ ส่งออกไฟล์สำรอง'); return; }
  toast('กำลังสำรอง…');
  try { await sync(); await makeBackup('manual'); toast('สำรองลง Google Drive แล้ว'); render(); } catch(e){ toast(e instanceof AuthError ? 'ต้องล็อกอินใหม่ก่อน' : 'สำรองไม่สำเร็จ'); }
}
async function restoreSheet(){
  if(P.mode !== 'google'){ toast('ล็อกอิน Google ก่อน'); return; }
  let list;
  try { list = await listBackups(); } catch(e){ toast(e instanceof AuthError ? 'ต้องล็อกอินใหม่ก่อน' : 'โหลดรายการสำรองไม่ได้'); return; }
  sheet('<h2>กู้คืนจากข้อมูลสำรอง</h2><p class="sub">ข้อมูลตอนนี้จะถูกแทนที่ แอปจะสำรองสถานะปัจจุบันไว้ก่อนทุกครั้ง จึงย้อนกลับได้</p>'+
    (list.length ? list.map(f => { const d = new Date(f.createdTime); return '<div class="srow"><span class="grow">'+esc(ymd(d).split('-').reverse().join('/')+' '+pad(d.getHours())+':'+pad(d.getMinutes()))+'<br><span class="sub">'+esc(BK_LABEL[f.appProperties?.kind]||'')+' · '+esc(f.appProperties?.n||'?')+' รายการ</span></span><button class="sm" data-a="restore" data-id="'+esc(f.id)+'">กู้คืน</button></div>'; }).join('') : '<p class="empty">ยังไม่มีข้อมูลสำรอง</p>')+
    '<button class="ghost wide" data-a="close" style="margin-top:12px">ปิด</button>');
}
async function doRestore(id, btn){
  if(btn.dataset.sure !== '1'){ btn.dataset.sure = '1'; btn.textContent = 'ยืนยัน'; btn.classList.add('pri'); return; }
  try {
    btn.disabled = true; await makeBackup('pre');
    const w = await readJson(id); if(!w?.data) throw new Error('bad');
    replaceAll(w.data); closeSheet(); toast('กู้คืนแล้ว');
  } catch(e){ toast('กู้คืนไม่สำเร็จ'); btn.disabled = false; }
}
function replaceAll(data){
  const now = Date.now(), old = new Set([...S.items, ...S.ms, ...S.qr, ...S.yr].map(x => x.id));
  const n = fix(JSON.parse(JSON.stringify(data)));
  n.del = {}; for(const id of old) n.del[id] = now;
  for(const x of [...n.items, ...n.ms, ...n.qr, ...n.yr]){ x.u = now; delete n.del[x.id]; }
  n.cfgAt = now; n.replace = true; S = n; save(); render();
}

/* ---------- สถิติ ---------- */
function doneMin(aid, from, to){ let s = 0; for(const i of S.items) if(i.st === 'done' && (!aid || i.a === aid) && i.date >= from && i.date <= to) s += (+i.am || 0); return s; }
function doneN(aid, from, to){ let s = 0; for(const i of S.items) if(i.st === 'done' && i.a === aid && i.date >= from && i.date <= to) s++; return s; }
function adherence(aid, from, to){
  let p = 0, d = 0; const t = todayS();
  for(const i of S.items) if(!i.ex && (!aid || i.a === aid) && i.date >= from && i.date <= to){ if(i.st === 'done'){ p++; d++; } else if(i.st === 'skip' || i.date < t) p++; }
  return {p, d, pct: p ? Math.round(d/p*100) : null};
}
function yearFrac(y){ const t = new Date(), a = new Date(y,0,1), b = new Date(y+1,0,1); return clamp((t-a)/(b-a), 0, 1); }
function streak(){
  const days = new Set(S.items.filter(i => i.st === 'done').map(i => i.date));
  let d = new Date(), n = 0; if(!days.has(ymd(d))) d = addDays(d,-1);
  while(days.has(ymd(d))){ n++; d = addDays(d,-1); }
  return n;
}

/* ---------- แถวรายการ ---------- */
function itemRow(i, mode){
  const a = act(i.a), cls = i.st === 'done' ? 'done' : i.st === 'skip' ? 'skip' : '';
  let right;
  if(i.st === 'plan') right = '<button class="link" data-a="skip" data-id="'+esc(i.id)+'">ข้าม</button><button class="chk" data-a="done" data-id="'+esc(i.id)+'" aria-label="ทำแล้ว">'+CHECK+'</button>';
  else if(i.st === 'done') right = '<span class="badge ok">'+esc(mins(+i.am||0))+'</span><span class="chk on" aria-hidden="true">'+CHECK+'</span>';
  else right = '<button class="link" data-a="replan" data-id="'+esc(i.id)+'">ยกเลิกข้าม</button>';
  const when = (mode === 'withdate' ? DS[wd(i.date)]+' '+thDate(i.date)+' · ' : '') + esc(i.t||'');
  return '<div class="it '+cls+'"><span class="ic" style="background:'+colorOk(a.color)+'">'+feImg(a.icon)+'</span>'+
    '<div data-a="edit" data-id="'+esc(i.id)+'" style="cursor:pointer"><div class="n">'+esc(a.name)+'</div><div class="t">'+when+' · '+(+i.m||0)+' นาที'+(i.ex?' · นอกแผน':'')+(i.st === 'skip' ? ' · ข้ามไป' : '')+'</div>'+(i.n?'<div class="note">'+esc(i.n)+'</div>':'')+'</div>'+
    '<div class="acts">'+right+'</div></div>';
}
const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const aname = a => '<span class="aname">'+feImg(a.icon)+esc(a.name)+'</span>';

/* ---------- หน้าต่าง ๆ ---------- */
function banners(){
  let h = '';
  if(inFrame) h += '<p class="warn">นี่คือหน้าทดลองใช้ ล็อกอิน ส่งไฟล์ และการเก็บข้อมูลใช้ไม่ได้ที่นี่ ใช้จริงให้เปิดจากลิงก์ GitHub Pages ของคุณเองแล้วเพิ่มลงหน้าจอโฮม</p>';
  else if(!storeOK) h += '<p class="warn">เบราว์เซอร์นี้ไม่ยอมให้เก็บข้อมูลในเครื่อง สิ่งที่บันทึกจะหายเมื่อปิดหน้า</p>';
  if(P.mode === 'google' && needLogin) h += '<div class="warn">การล็อกอิน Google หมดอายุ ข้อมูลยังบันทึกในเครื่องได้ และจะซิงค์เมื่อเข้าสู่ระบบอีกครั้ง<br><button class="pri sm" data-a="relogin">เข้าสู่ระบบอีกครั้ง</button></div>';
  return h;
}
function weekBars(mon){
  const a = ymd(mon), b = ymd(addDays(mon,6));
  return S.acts.filter(x => x.week > 0).map(x => {
    const m = doneMin(x.id, a, b), p = clamp(m/x.week*100, 0, 100);
    return '<div><div class="row" style="justify-content:space-between;font-size:14px">'+aname(x)+'<span class="sub">'+hrs(m)+' / '+hrs(x.week)+' ชม.</span></div><div class="prog"><i style="width:'+p+'%;background:'+colorOk(x.color)+'"></i></div></div>';
  }).join('');
}
function vWelcome(){
  return '<div class="welcome">'+feImg('person-running')+'<h1 style="margin-top:10px">Level Up</h1><p class="sub">แอปช่วยทำสิ่งที่อยากทำให้สม่ำเสมอ</p></div>'+banners()+
    '<div class="card"><ol class="steps3"><li><b>วางแผน</b><span>ลงตารางทั้งสัปดาห์จากแม่แบบในครั้งเดียว</span></li><li><b>ติ๊กว่าทำแล้ว</b><span>ทุกวันกด ✓ เมื่อทำเสร็จ</span></li><li><b>ดูผล</b><span>เทียบเป้ารายสัปดาห์ รายเดือน และทั้งปี</span></li></ol></div>'+
    '<div class="card"><button class="pri wide" data-a="google">เข้าสู่ระบบด้วย Google</button><p class="sub" style="margin-top:8px">ข้อมูลเก็บเป็นไฟล์ใน Google Drive ของคุณเอง แอปเห็นเฉพาะไฟล์ที่แอปสร้าง ใช้ได้ทั้งมือถือและคอม และสำรองให้ทุกวัน</p></div>'+
    '<div class="card"><button class="ghost wide" data-a="local">ลองใช้โดยไม่ล็อกอิน</button><p class="sub" style="margin-top:8px">ข้อมูลอยู่ในเครื่องนี้เท่านั้น ล็อกอินทีหลังได้ ข้อมูลจะย้ายขึ้น Drive ให้</p></div>';
}
function guideCard(){
  return '<div class="card guide"><h3 style="margin-top:0">เริ่มใช้ใน 3 ขั้น</h3><ol class="steps3">'+
    '<li><b>วางแผน</b><span>ไปที่แท็บ สัปดาห์ แล้วกด ลงตารางจากแม่แบบ แอปจะลงตารางทั้งสัปดาห์ให้</span></li>'+
    '<li><b>ติ๊กว่าทำแล้ว</b><span>ทุกวันเปิดหน้านี้ กดปุ่มวงกลม ✓ เมื่อทำเสร็จ หรือ ข้าม ถ้าไม่ได้ทำ</span></li>'+
    '<li><b>ดูผล</b><span>แท็บ สรุปผล บอกว่าทำได้กี่ชั่วโมง เทียบเป้ารายสัปดาห์ รายเดือน ไตรมาส และทั้งปี</span></li></ol>'+
    '<button class="pri wide" data-a="tplsheet">วางแผนสัปดาห์นี้เลย</button></div>';
}
function helpBody(){
  return guideCard().replace('<button class="pri wide" data-a="tplsheet">วางแผนสัปดาห์นี้เลย</button>','')+
    '<h3>คำที่ใช้ในแอป</h3><dl class="gloss">'+
    '<dt>กิจกรรม</dt><dd>สิ่งที่อยากทำให้สม่ำเสมอ เช่น อ่านหนังสือ ออกกำลังกาย ตั้งเป้าชั่วโมงต่อสัปดาห์และชั่วโมงทั้งปีได้ในหน้า ตั้งค่า (ใส่ทศนิยมได้ เช่น 5.5 = 5 ชั่วโมง 30 นาที)</dd>'+
    '<dt>แม่แบบ</dt><dd>ตารางสัปดาห์สำเร็จรูป ใช้ลงแผนทั้งสัปดาห์ได้ในครั้งเดียว มีได้หลายแบบ เช่น สัปดาห์เข้ากะเช้า กะบ่าย</dd>'+
    '<dt>วันหนัก</dt><dd>วันที่งานยุ่ง กดแล้วแผนวันนั้นจะเหลือแค่ขั้นต่ำของแต่ละกิจกรรม</dd>'+
    '<dt>ทำตามแผน %</dt><dd>จากรายการที่ถึงเวลาแล้ว ทำจริงกี่เปอร์เซ็นต์</dd>'+
    '<dt>สถานะไตรมาส</dt><dd>แอปแนะนำสีจาก % ชั่วโมงเทียบเป้า (80% ขึ้นไป เขียว 50–79% เหลือง ต่ำกว่า 50% แดง) และกดเลือกเองทับได้ตอนสิ้นไตรมาส ที่ สรุปผล > ไตรมาส: เขียว ผ่าน ทำได้ตามเป้า · เหลือง ประคอง มีความคืบหน้าแต่ยังไม่ครบ · แดง ปรับโครง แทบไม่คืบ ต้องทบทวนหรือพักกิจกรรมนี้</dd></dl>';
}
function vToday(){
  const t = todayS(), mon = monday(new Date());
  const items = S.items.filter(i => i.date === t).sort(sortIt);
  const back = ymd(addDays(new Date(), -7));
  const late = S.items.filter(i => i.st === 'plan' && i.date < t && i.date >= back).sort(sortIt);
  const left = items.filter(i => i.st === 'plan'), doneT = items.filter(i => i.st === 'done');
  const next = left.find(i => i.t >= nowHM()) || left[0];
  const wkItems = inWeek(mon), st = streak(), d = new Date();
  let say, mood = '';
  if(!items.length) say = wkItems.length ? 'วันนี้ไม่มีแผน พักให้เต็มที่' : 'มาวางแผนสัปดาห์นี้กัน';
  else if(!left.length && doneT.length){ say = 'ครบทุกอย่างแล้ววันนี้ เก่งมาก'; mood = 'trophy'; }
  else if(!left.length) say = 'วันนี้ผ่านไปแล้ว พรุ่งนี้เริ่มใหม่';
  else say = 'เหลืออีก '+left.length+' อย่าง สู้ ๆ นะ';
  const tot = items.filter(i => i.st !== 'skip').length, pct = tot ? Math.round(doneT.length/tot*100) : 0;
  let h = '<div class="top"><div><p class="sub">วัน'+DAYS[(d.getDay()+6)%7]+'ที่ '+d.getDate()+' '+MON[d.getMonth()]+' '+(d.getFullYear()+543)+'</p><div class="tline"><h1>วันนี้</h1>'+wxChip()+'</div></div>'+
    '<button class="pri" data-a="new" data-date="'+t+'">+ บันทึก</button></div>'+banners();
  h += '<div class="hero anim">'+animScene()+'<div class="hrow"><div class="grow"><div class="say">'+esc(say)+'</div>'+
    (tot ? '<div class="prog lg" style="margin-top:8px"><i style="width:'+pct+'%;background:var(--ok)"></i></div><div class="sub">ทำแล้ว '+doneT.length+' จาก '+tot+' อย่าง</div>' : '')+
    (st > 1 ? '<div class="row sub" style="gap:4px;margin-top:2px">'+feImg('fire',' style="width:18px;height:18px"')+'ทำต่อเนื่อง '+st+' วัน</div>' : '')+'</div>'+(mood ? feImg(mood,' style="width:48px;height:48px"') : '')+'</div></div>';
  h += aiCard();
  if(!wkItems.length) h += guideCard();
  if(items.length){
    h += '<div class="sec"><h2>รายการวันนี้</h2>'+(next ? '<span class="sub">ถัดไป '+esc(next.t)+' '+esc(act(next.a).name)+'</span>' : '')+'</div>';
    h += '<div class="card">'+items.map(i => itemRow(i)).join('')+'</div>';
    if(left.length) h += '<p class="hint">กดวงกลม ✓ เมื่อทำเสร็จ · แตะชื่อรายการเพื่อแก้เวลา นาที หรือโน้ต</p>';
  } else if(wkItems.length) h += '<div class="card"><p class="empty">วันนี้ไม่มีรายการในแผน ถ้าทำอะไรไปแล้ว กด + บันทึก ได้เลย</p></div>';
  if(late.length) h += '<div class="sec"><h2>ค้างบันทึก</h2><span class="sub">ช่วง 7 วันที่ผ่านมา</span></div><div class="card">'+late.map(i => itemRow(i,'withdate')).join('')+'</div>';
  h += '<div class="sec"><h2>เป้าสัปดาห์นี้</h2><button class="link" data-a="gostats">ดูสรุปผล ›</button></div><div class="card">'+(weekBars(mon) || '<p class="empty">ยังไม่ได้ตั้งเป้านาทีต่อสัปดาห์ ตั้งได้ในหน้า ตั้งค่า</p>')+'</div>';
  if(P.mode !== 'google' && S.items.length > 10){
    const lb = P.lastExport ? Math.floor((Date.now()-P.lastExport)/864e5) : null;
    if(lb === null || lb > 14) h += '<p class="warn">ข้อมูลอยู่ในเครื่องนี้เท่านั้น และยังไม่ได้สำรองมา'+(lb === null ? 'เลย' : ' '+lb+' วัน')+' ล็อกอิน Google ในหน้า ตั้งค่า เพื่อให้สำรองอัตโนมัติ</p>';
  }
  return h;
}
function vWeek(){
  const items = inWeek(wk), t = todayS();
  const lbl = thDate(ymd(wk))+' – '+thDate(ymd(addDays(wk,6)))+' '+(addDays(wk,6).getFullYear()+543);
  const isNow = ymd(wk) === ymd(monday(new Date()));
  let h = '<div class="top"><div><p class="sub">'+lbl+'</p><h1>สัปดาห์'+(isNow ? 'นี้' : '')+'</h1></div><div class="row seg"><button class="sm" data-a="wprev" aria-label="สัปดาห์ก่อน">‹</button>'+(isNow ? '' : '<button class="sm" data-a="wnow">กลับมาสัปดาห์นี้</button>')+'<button class="sm" data-a="wnext" aria-label="สัปดาห์ถัดไป">›</button></div></div>'+banners();
  const plannedMin = items.filter(i => i.st !== 'skip').reduce((s,i) => s + (+i.m||0), 0), dm = doneMin('', ymd(wk), ymd(addDays(wk,6)));
  const pc = plannedMin ? clamp(Math.round(dm/plannedMin*100),0,100) : 0;
  h += '<div class="card"><div class="row" style="justify-content:space-between"><span><b class="big">'+hrs(dm)+'</b> <span class="sub">จาก '+hrs(plannedMin)+' ชม. ที่วางแผน</span></span><b>'+pc+'%</b></div><div class="prog lg"><i style="width:'+pc+'%;background:var(--ok)"></i></div>';
  h += '<div class="strip">'+[0,1,2,3,4,5,6].map(k => {
    const ds = ymd(addDays(wk,k)), di = items.filter(i => i.date === ds), dn = di.filter(i => i.st === 'done').length;
    return '<a href="#d'+ds+'" class="sd'+(ds === t ? ' now' : '')+'"><span>'+DS[k]+'</span><b>'+parse(ds).getDate()+'</b><i>'+(di.length ? dn+'/'+di.length : '–')+'</i></a>';
  }).join('')+'</div></div>';
  h += '<div class="row" style="margin:12px 0"><button class="pri grow" data-a="tplsheet">'+(items.length ? 'ลงตารางใหม่จากแม่แบบ' : 'ลงตารางจากแม่แบบ')+'</button><button data-a="weektools">เครื่องมืออื่น</button></div>'+
    '<button class="wide calbtn" data-a="icssheet">'+feImg('spiral-calendar')+'ส่งเข้าปฏิทินมือถือ<small>ให้ปฏิทินเตือนก่อนถึงเวลา</small></button>';
  if(!items.length) h += '<p class="hint">สัปดาห์นี้ยังว่าง กด ลงตารางจากแม่แบบ เพื่อใส่แผนทั้งสัปดาห์ในครั้งเดียว หรือกด + ที่วันไหนก็ได้เพื่อเพิ่มทีละรายการ</p>';
  for(let k = 0; k < 7; k++){
    const ds = ymd(addDays(wk,k)), di = items.filter(i => i.date === ds);
    h += '<div class="day" id="d'+ds+'"><h3><span>'+DAYS[k]+' '+thDate(ds)+(ds === t ? '<span class="today-tag">วันนี้</span>' : '')+'</span><button class="ghost sm" data-a="new" data-date="'+ds+'" aria-label="เพิ่มรายการวัน'+DAYS[k]+'">+ เพิ่ม</button></h3>'+
      (di.length ? '<div class="card" style="margin:4px 0">'+di.map(i => itemRow(i)).join('')+'</div>' : '<div class="emptyday">ว่าง</div>')+'</div>';
  }
  return h;
}
function weekTools(){
  const opts = [0,1,2,3,4,5,6].map(k => { const ds = ymd(addDays(wk,k)); return '<option value="'+ds+'">'+DAYS[k]+' '+thDate(ds)+'</option>'; }).join('');
  const mins0 = S.acts.filter(a => a.min > 0).map(a => a.name+' '+a.min+' นาที').join(', ');
  sheet('<h2>เครื่องมือของสัปดาห์</h2>'+
    '<div class="tool"><div><b>คัดลอกสัปดาห์ก่อน</b><p class="sub">ใช้แผนเดิมของสัปดาห์ที่แล้ว (แทนรายการที่ยังไม่ได้ทำ)</p></div><button data-a="copyprev">คัดลอก</button></div>'+
    '<div class="tool col"><div><b>วันหนัก</b><p class="sub">วันที่งานยุ่ง แผนวันนั้นจะเหลือแค่ขั้นต่ำ'+(mins0 ? ' ('+esc(mins0)+')' : ' (ตั้งขั้นต่ำของแต่ละกิจกรรมได้ในหน้า ตั้งค่า)')+'</p></div><div class="row"><select id="mdsel" class="grow" style="width:auto">'+opts+'</select><button data-a="minday">ใช้</button></div></div>'+
    '<button class="ghost wide" data-a="close" style="margin-top:12px">ปิด</button>', el => { const s0 = el.querySelector('#mdsel'); const tt = todayS(); if([...s0.options].some(o => o.value === tt)) s0.value = tt; });
}
let statPer = null, statOff = 0;
function statHead(lbl, prev, next){
  return '<div class="top"><div><p class="sub">ทำได้ตามเป้าแค่ไหน</p><h1>สรุปผล</h1></div><button class="sm" data-a="export">Excel / PDF</button></div>'+banners()+
    '<div class="segc" role="tablist">'+[['week','สัปดาห์'],['month','เดือน'],['quarter','ไตรมาส'],['year','ทั้งปี']].map(([k,n]) => '<button role="tab" aria-selected="'+(statPer === k)+'" class="'+(statPer === k ? 'on' : '')+'" data-a="period" data-k="'+k+'">'+n+'</button>').join('')+'</div>'+
    '<div class="row pnav"><button class="sm" data-a="'+prev+'" aria-label="ก่อนหน้า">‹</button><b class="grow" style="text-align:center">'+lbl+'</b><button class="sm" data-a="'+next+'" aria-label="ถัดไป">›</button></div>';
}
function vStats(){
  if(!statPer) statPer = ['week','month','quarter','year'].includes(P.statPer) ? P.statPer : 'week';
  if(statPer === 'year') return vYear();
  if(statPer === 'quarter') return vQuarter();
  const now = new Date();
  let from, to, lbl, scale;
  if(statPer === 'week'){
    const m = addDays(monday(now), 7*statOff); from = ymd(m); to = ymd(addDays(m,6));
    lbl = (statOff === 0 ? 'สัปดาห์นี้ · ' : statOff === -1 ? 'สัปดาห์ที่แล้ว · ' : '')+thDate(from)+' – '+thDate(to);
    scale = 1;
  } else {
    const f = new Date(now.getFullYear(), now.getMonth()+statOff, 1), l = new Date(f.getFullYear(), f.getMonth()+1, 0);
    from = ymd(f); to = ymd(l); lbl = 'เดือน'+['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'][f.getMonth()]+' '+(f.getFullYear()+543);
    scale = l.getDate()/7;
  }
  const tot = doneMin('', from, to), adh = adherence('', from, to);
  const tgtTot = S.acts.reduce((s,x) => s + (+x.week||0)*scale, 0);
  let h = statHead(lbl, 'pprev', 'pnext');
  h += '<div class="kpis" style="margin:12px 0"><div class="kpi card"><b>'+hrs(tot)+'</b><span>ชั่วโมงที่ทำได้</span></div><div class="kpi card"><b>'+(tgtTot ? Math.round(tot/tgtTot*100) : 0)+'%</b><span>ของเป้า '+hrs(tgtTot)+' ชม.</span></div><div class="kpi card"><b>'+(adh.pct === null ? '–' : adh.pct+'%')+'</b><span>ทำตามแผน ('+adh.d+'/'+adh.p+')</span></div></div>';
  h += '<h2>แต่ละกิจกรรม</h2><div class="card">';
  h += S.acts.map(x => {
    const m = doneMin(x.id, from, to), g = (+x.week||0)*scale, p = g ? Math.round(m/g*100) : 0, n = doneN(x.id, from, to), ad = adherence(x.id, from, to);
    return '<div class="arow"><div class="row" style="justify-content:space-between">'+aname(x)+'<b>'+(g ? p+'%' : '')+'</b></div>'+
      '<div class="prog lg"><i style="width:'+clamp(p,0,100)+'%;background:'+colorOk(x.color)+'"></i></div>'+
      '<p class="sub">'+hrs(m)+(g ? ' จาก '+hrs(g) : '')+' ชม. · '+n+' ครั้ง · ทำตามแผน '+(ad.pct === null ? '–' : ad.pct+'%')+'</p></div>';
  }).join('');
  h += '</div>';
  if(statPer === 'week'){
    const mx = Math.max(1, ...[0,1,2,3,4,5,6].map(k => doneMin('', ymd(addDays(parse(from),k)), ymd(addDays(parse(from),k)))));
    h += '<h2>รายวัน</h2><div class="card"><div class="dbars">'+[0,1,2,3,4,5,6].map(k => { const ds = ymd(addDays(parse(from),k)), v = doneMin('', ds, ds);
      return '<div><span class="v">'+(v ? hrs(v) : '')+'</span><i style="height:'+Math.round(v/mx*100)+'%"></i><span>'+DS[k]+'</span></div>'; }).join('')+'</div><p class="sub" style="text-align:center">ชั่วโมงที่ทำในแต่ละวัน</p></div>';
  } else {
    const wks = []; let m = monday(parse(from)); while(ymd(m) <= to){ wks.push(m); m = addDays(m,7); }
    const vals = wks.map(w => doneMin('', ymd(w) < from ? from : ymd(w), ymd(addDays(w,6)) > to ? to : ymd(addDays(w,6))));
    const wt = S.acts.reduce((s,x) => s + (+x.week||0), 0);
    h += '<h2>รายสัปดาห์</h2><div class="card">'+wks.map((w,k) => { const v = vals[k], p = wt ? clamp(v/wt*100,0,100) : 0;
      return '<div class="row" style="justify-content:space-between;font-size:14px"><span>'+thDate(ymd(w))+'</span><span class="sub">'+hrs(v)+(wt ? ' / '+hrs(wt) : '')+' ชม.</span></div><div class="prog"><i style="width:'+p+'%;background:var(--sky)"></i></div>'; }).join('')+'</div>';
  }
  h += '<p class="hint">เป้ามาจาก เป้าต่อสัปดาห์ (ชม.) ของแต่ละกิจกรรม'+(statPer === 'month' ? ' คูณจำนวนสัปดาห์ในเดือน' : '')+' แก้ได้ในหน้า ตั้งค่า</p>';
  return h;
}
/* ---------- ไตรมาสและภาพรวมปี ---------- */
const QST = {g:['ผ่าน','On Track'], y:['ประคอง','Partial'], r:['ปรับโครง','ต้องทบทวน']};
function qid(y, q, a){ return 'q'+y+'-'+q+'-'+a; }
const qRange = (y, q) => [y+'-'+pad(q*3-2)+'-01', y+'-'+pad(q*3)+'-'+pad(daysIn(y, q*3-1))];
const qLabel = (y, q) => 'Q'+q+' · '+MON[q*3-3]+' – '+MON[q*3-1]+' '+(y+543);
const qrOf = (y, q, a) => S.qr.find(x => x.id === qid(y, q, a));
function qrGet(y, q, a){ let o = qrOf(y, q, a); if(!o){ o = {id:qid(y, q, a), y, q, a, ms:'', st:'', n:'', u:0}; S.qr.push(o); } return o; }
function yrGet(y){ let o = S.yr.find(x => x.id === 'y'+y); if(!o){ o = {id:'y'+y, y, sum:'', next:'', u:0}; S.yr.push(o); } return o; }
const autoSt = p => p === null ? '' : p >= 80 ? 'g' : p >= 50 ? 'y' : 'r';
/* ชั่วโมงจริง เป้า % สีแนะนำ และสถานะที่ใช้ (เลือกเองชนะสีแนะนำ) ของกิจกรรม x ในไตรมาส q */
function qInfo(y, q, x){
  const o = qrOf(y, q, x.id) || {}, [a, b] = qRange(y, q), m = doneMin(x.id, a, b);
  const def = (+x.goalH||0) ? (+x.goalH)*60/4 : (+x.week||0)*(Math.round((parse(b) - parse(a))/864e5) + 1)/7;
  const tg = +o.tg > 0 ? +o.tg*60 : def, p = tg ? Math.round(m/tg*100) : null;
  const sug = a <= todayS() ? autoSt(p) : '';
  return {o, m, tg, def, p, sug, st:o.st || sug, manual:!!o.st};
}
const pctTxt = p => p === null ? '–' : p+'%';
function vQuarter(){
  const y = statYear, q = statQ, inf = S.acts.map(x => [x, qInfo(y, q, x)]);
  const tot = inf.reduce((s,[,i]) => s + i.m, 0), tgt = inf.reduce((s,[,i]) => s + i.tg, 0), rated = inf.filter(([,i]) => i.manual).length;
  let h = statHead(qLabel(y, q), 'qprev', 'qnext');
  h += '<div class="kpis" style="margin:12px 0"><div class="kpi card"><b>'+hrs(tot)+'</b><span>ชั่วโมงจริง</span></div><div class="kpi card"><b>'+(tgt ? Math.round(tot/tgt*100) : 0)+'%</b><span>ของเป้า '+hrs(tgt)+' ชม.</span></div><div class="kpi card"><b>'+rated+'/'+S.acts.length+'</b><span>ประเมินเองแล้ว</span></div></div>';
  for(const [x, i] of inf){
    const o = i.o, k = esc(x.id);
    h += '<div class="card qcard'+(i.st ? ' st-'+i.st : '')+'"><div class="row" style="justify-content:space-between;flex-wrap:nowrap">'+aname(x)+(i.st ? '<span class="qpill st-'+i.st+(i.manual ? '' : ' auto')+'">'+(i.manual ? '' : 'แนะนำ: ')+QST[i.st][0]+'</span>' : '')+'</div>'+
      '<div class="qio"><span class="qin"><span class="sub">ชั่วโมงจริง / เป้า</span><span><b>'+hrs(i.m)+'</b> / <input id="qt-'+k+'" class="tgin" type="number" inputmode="decimal" min="0" step="any" data-qr="'+k+'" data-k="tg" value="'+(+o.tg > 0 ? +o.tg : '')+'" placeholder="'+hrs(i.def)+'" aria-label="เป้าหมายชั่วโมง '+esc(x.name)+'"> ชม.</span></span><b class="qpct">'+pctTxt(i.p)+'</b></div>'+
      '<div class="prog"><i class="'+(i.sug ? 'st-'+i.sug : '')+'" style="width:'+clamp(i.p||0,0,100)+'%;background:'+(i.sug ? 'var(--st)' : colorOk(x.color))+'"></i></div>'+
      '<label for="qm-'+k+'" style="margin-top:8px">เป้าหมายชิ้นงาน (Milestone)</label><input id="qm-'+k+'" data-qr="'+k+'" data-k="ms" maxlength="140" value="'+esc(o.ms||'')+'" placeholder="1 ประโยค เช่น ส่งงานชิ้นแรกให้เสร็จ">'+
      '<label style="margin-top:10px">สถานะตอนสิ้นไตรมาส'+(i.sug ? ' <span class="sugtxt">สีแนะนำจาก % คือ '+QST[i.sug][0]+'</span>' : '')+'</label><div class="qst" role="group" aria-label="สถานะ">'+['g','y','r'].map(v => '<button class="st-'+v+(o.st === v ? ' on' : '')+(!o.st && i.sug === v ? ' sug' : '')+'" aria-pressed="'+(o.st === v)+'" data-a="qst" data-id="'+k+'" data-v="'+v+'"><b>'+QST[v][0]+'</b><small>'+QST[v][1]+'</small></button>').join('')+'</div>'+
      '<label for="qn-'+k+'" style="margin-top:10px">หมายเหตุ/บริบท</label><input id="qn-'+k+'" data-qr="'+k+'" data-k="n" maxlength="200" value="'+esc(o.n||'')+'" placeholder="เช่น ไตรมาสนี้ทำโอทีเยอะ เลยได้ชั่วโมงน้อย"></div>';
  }
  h += '<p class="hint">ชั่วโมงจริงดึงจากบันทึกที่ติ๊กว่าทำแล้ว เป้าที่ไม่ได้กรอกใช้ เป้าทั้งปี ÷ 4 สีแนะนำ: 80% ขึ้นไป ผ่าน · 50–79% ประคอง · ต่ำกว่า 50% ปรับโครง ตอนสิ้นไตรมาสกดเลือกสถานะเองทับได้ กดซ้ำเพื่อกลับไปใช้สีแนะนำ ไม่ต้องประเมินรายสัปดาห์หรือรายเดือน</p>';
  return h;
}
function yearGrid(y){
  const Q = [1,2,3,4], a = y+'-01-01', b = y+'-12-31', cnt = {g:0, y:0, r:0}, colT = [0,0,0,0];
  const rows = S.acts.map((x, ix) => {
    const cells = Q.map((q,k) => { const i = qInfo(y, q, x); colT[k] += i.m; if(cnt[i.st] !== undefined) cnt[i.st]++;
      return '<button class="qc'+(i.st ? ' st-'+i.st+(i.manual ? '' : ' auto') : '')+'" data-a="goq" data-q="'+q+'" aria-label="'+esc(x.name)+' Q'+q+' '+hrs(i.m)+' ชั่วโมง '+pctTxt(i.p)+' '+(i.st ? (i.manual ? '' : 'แนะนำ ')+QST[i.st][0] : 'ยังไม่มีสถานะ')+'"><b>'+(i.m ? hrs(i.m) : '–')+'</b><small>'+pctTxt(i.p)+'</small></button>'; }).join('');
    const m = doneMin(x.id, a, b), g = (+x.goalH||0)*60;
    return '<div class="yg"><span class="yn"><span class="nm">'+feImg(x.icon)+'<span>'+esc(x.name)+'</span></span><span class="yt"><b>'+hrs(m)+'</b> / <input class="tgin" type="number" inputmode="decimal" min="0" step="any" id="yg-'+ix+'" data-ai="'+ix+'" data-k="goalH" value="'+(+x.goalH||'')+'" placeholder="0" aria-label="เป้าหมายชั่วโมงทั้งปี '+esc(x.name)+'"> ชม. <b class="ypct">'+(g ? Math.round(m/g*100)+'%' : '–')+'</b></span></span>'+cells+'</div>'; }).join('');
  const all = doneMin('', a, b), gAll = S.acts.reduce((s,x) => s + (+x.goalH||0)*60, 0);
  return '<h2>ภาพรวม 4 ไตรมาส</h2><div class="card"><div class="yg yh">'+Q.map(q => '<span>Q'+q+'</span>').join('')+'</div>'+rows+
    '<div class="yg yf"><span class="yn"><span class="nm">รวมทุกกิจกรรม</span><span class="yt"><b>'+hrs(all)+'</b> / '+hrs(gAll)+' ชม. <b class="ypct">'+(gAll ? Math.round(all/gAll*100)+'%' : '–')+'</b></span></span>'+colT.map(v => '<span>'+hrs(v)+'</span>').join('')+'</div>'+
    '<div class="legend" style="margin-top:10px">'+['g','y','r'].map(k => '<span><span class="dot st-'+k+'"></span> '+QST[k][0]+' '+cnt[k]+'</span>').join('')+'</div>'+
    '<p class="sub" style="margin:6px 0 0;font-size:13px">แต่ละช่อง = ชั่วโมงจริง และ % เทียบเป้าไตรมาส · สีเข้ม = สถานะที่เลือกเอง · สีจางมีขอบ = สีแนะนำจาก % · แตะช่องเพื่อเปิดไตรมาสนั้น · แก้เป้าชั่วโมงทั้งปีได้ในช่องตัวเลข</p></div>';
}
function yearNotes(y){
  const o = S.yr.find(x => x.id === 'y'+y) || {};
  return '<h2>บทสรุปปี '+(y+543)+'</h2><div class="card"><label for="yrsum">บทสรุปภาพรวมรายปี</label><textarea id="yrsum" rows="4" data-yr="sum" placeholder="ปีนี้เป็นอย่างไร อะไรได้ผล อะไรไม่ได้ผล">'+esc(o.sum||'')+'</textarea>'+
    '<label for="yrnext" style="margin-top:10px">ทิศทางปีถัดไป</label><textarea id="yrnext" rows="3" data-yr="next" placeholder="ปีหน้าจะเน้น เพิ่ม หรือพักอะไร">'+esc(o.next||'')+'</textarea></div>';
}
function vYear(){
  const y = statYear, a = y+'-01-01', b = y+'-12-31', frac = yearFrac(y);
  const totMin = doneMin('', a, b), adh = adherence('', a, b);
  const goalTot = S.acts.reduce((s,x) => s + (+x.goalH||0), 0);
  let h = statHead('ปี พ.ศ. '+(y+543), 'yprev', 'ynext');
  h += '<div class="kpis" style="margin:14px 0"><div class="kpi card"><b>'+hrs(totMin)+'</b><span>ชั่วโมงที่ทำได้</span></div><div class="kpi card"><b>'+(goalTot ? Math.round(totMin/60/goalTot*100) : 0)+'%</b><span>ของเป้าทั้งปี</span></div><div class="kpi card"><b>'+(adh.pct === null ? '–' : adh.pct+'%')+'</b><span>ทำตามแผน ('+adh.d+'/'+adh.p+')</span></div></div>';
  h += yearGrid(y) + yearNotes(y);
  h += '<h2>ชั่วโมงต่อสัปดาห์</h2><div class="card"><div class="row" style="margin-bottom:8px">'+
    ['all',...S.acts.map(x => x.id)].map(id => '<button class="chip'+(chartAct === id ? ' on' : '')+'" data-a="chart" data-id="'+esc(id)+'">'+(id === 'all' ? 'ทุกกิจกรรม' : feImg(act(id).icon)+esc(act(id).name))+'</button>').join('')+
    '</div><svg class="chart" id="cw" height="180" role="img" aria-label="กราฟชั่วโมงต่อสัปดาห์"></svg></div>';
  h += '<h2>สะสมเทียบเส้นเป้า</h2><div class="card"><svg class="chart" id="cc" height="200" role="img" aria-label="กราฟชั่วโมงสะสมเทียบเป้า"></svg><div class="legend"><span><span class="dot" style="background:var(--sky)"></span> ทำได้จริง</span><span>- - - ควรได้ตามเป้า</span></div></div>';
  h += '<h2>แต่ละกิจกรรม</h2>';
  for(const x of S.acts){
    const m = doneMin(x.id, a, b), g = (+x.goalH||0)*60, p = g ? Math.round(m/g*100) : 0, ad = adherence(x.id, a, b);
    const n = doneN(x.id, a, b), qs = [1,2,3,4].map(q => qrOf(y, q, x.id)).filter(o => o && (o.ms || o.st || o.n));
    const pace = g ? m - g*frac : 0;
    h += '<div class="card"><div class="row" style="justify-content:space-between"><b style="font-size:18px">'+aname(x)+'</b><b style="font-size:22px">'+p+'%</b></div>'+
      '<div class="prog"><i style="width:'+clamp(p,0,100)+'%;background:'+colorOk(x.color)+'"></i></div>'+
      '<p class="sub">'+hrs(m)+' จาก '+hrs(g)+' ชม. · '+n+' ครั้ง'+(x.goalN ? ' จาก '+x.goalN+' ครั้ง ('+Math.round(n/x.goalN*100)+'%)' : '')+' · ทำตามแผน '+(ad.pct === null ? '–' : ad.pct+'%')+'</p>'+
      (g && frac > 0 && frac < 1 ? '<p class="sub">'+(pace >= 0 ? 'นำหน้าเป้า '+hrs(pace)+' ชม.' : 'ตามหลังเป้า '+hrs(-pace)+' ชม.')+'</p>' : '')+
      '<h3>เป้าหมายรายไตรมาส</h3>'+
      (qs.length ? qs.map(o => '<button class="qline" data-a="goq" data-q="'+o.q+'"><span class="dot st-'+(o.st||'none')+'"></span><span><b>Q'+o.q+'</b> '+esc(o.ms || '–')+(o.n ? '<small>'+esc(o.n)+'</small>' : '')+'</span></button>').join('') : '<p class="empty">ยังไม่มี ตั้งได้ที่ สรุปผล > ไตรมาส</p>')+'</div>';
  }
  return h;
}
const openSec = new Set(['acts']);
const sec = (k, t, d) => '<details class="set" data-sec="'+k+'"'+(openSec.has(k) ? ' open' : '')+'><summary><span><b>'+t+'</b><small>'+d+'</small></span></summary>';
function vSet(){
  const keys = Object.keys(S.tpl); if(!keys.includes(setTpl)) setTpl = keys[0];
  const tp = S.tpl[setTpl], th = (() => { try { return localStorage.getItem('theme') || ''; } catch(e){ return ''; } })();
  const g = gemCfg();
  let h = '<div class="top"><div><p class="sub">แตะหัวข้อเพื่อเปิด</p><h1>ตั้งค่า</h1></div></div>'+banners();
  h += sec('help','วิธีใช้งาน','เริ่มใช้ใน 3 ขั้น และคำที่ใช้ในแอป')+'<div class="card">'+helpBody()+'</div></details>';
  h += sec('acts','กิจกรรมและเป้าหมาย','สิ่งที่อยากทำ เป้าต่อสัปดาห์และทั้งปี')+'<div class="card"><p class="sub">แตะรูปเพื่อเลือกไอคอน (แยกเป็นหมวด เลื่อนดูได้) แตะสีเพื่อเปลี่ยนสี เป้าใส่เป็นชั่วโมง ใส่ทศนิยมได้ เช่น 5.5 = 5 ชั่วโมง 30 นาที เป้าต่อสัปดาห์ใช้คิดเป้ารายสัปดาห์และรายเดือน</p>'+S.acts.map((x,i) =>
    '<div class="fgrid" style="padding:10px 0;border-top:'+(i?'1px solid var(--line)':'0')+'"><div class="full row"><button class="ghost" data-a="iconpick" data-i="'+i+'" aria-label="เลือกไอคอน" style="padding:4px 8px">'+feImg(x.icon,' style="width:30px;height:30px"')+'</button><input type="color" value="'+colorOk(x.color)+'" data-ai="'+i+'" data-k="color" aria-label="สี"><input class="grow" style="width:auto" value="'+esc(x.name)+'" data-ai="'+i+'" data-k="name" aria-label="ชื่อกิจกรรม"><button class="ghost sm" data-a="delact" data-i="'+i+'">ลบ</button></div>'+
    '<div><label>เป้าต่อสัปดาห์ (ชม.)</label><input type="number" inputmode="decimal" min="0" step="any" value="'+(Math.round((+x.week||0)/60*100)/100)+'" data-ai="'+i+'" data-k="week" placeholder="เช่น 5.5"></div>'+
    '<div><label>เป้าทั้งปี (ชม.)</label><input type="number" inputmode="decimal" min="0" step="any" value="'+x.goalH+'" data-ai="'+i+'" data-k="goalH"></div>'+
    '<div><label>เป้าจำนวนครั้ง (0 = ไม่ใช้)</label><input type="number" inputmode="numeric" min="0" value="'+x.goalN+'" data-ai="'+i+'" data-k="goalN"></div>'+
    '<div><label>ขั้นต่ำวันหนัก (นาที, 0 = ข้าม)</label><input type="number" inputmode="numeric" min="0" value="'+x.min+'" data-ai="'+i+'" data-k="min"></div></div>').join('')+
    '<button data-a="addact">+ เพิ่มกิจกรรม</button></div></details>';
  h += sec('tpl','แม่แบบตาราง','ตารางสัปดาห์สำเร็จรูป ใช้ลงแผนทีเดียวทั้งสัปดาห์')+'<div class="card"><p class="sub" style="margin-bottom:10px">แต่ละแถวคือ วัน · กิจกรรม · เวลาเริ่ม · กี่นาที ใช้ที่แท็บ สัปดาห์ ปุ่ม ลงตารางจากแม่แบบ</p><div class="row" style="margin-bottom:8px">'+keys.map(k => '<button class="chip'+(k === setTpl ? ' on' : '')+'" data-a="settpl" data-k="'+esc(k)+'">'+esc(S.tpl[k].name)+'</button>').join('')+'<button class="chip" data-a="addtpl">+ แม่แบบ</button></div>'+
    '<label for="tplname">ชื่อแม่แบบ</label><div class="row"><input id="tplname" class="grow" style="width:auto" value="'+esc(tp.name)+'" data-tk="name">'+(keys.length > 1 ? '<button class="ghost sm" data-a="deltpl">ลบแม่แบบ</button>' : '')+'</div>'+
    '<div class="trow thead"><span class="ts">วัน</span><span class="ta">กิจกรรม</span><span class="tt">เวลา</span><span>นาที</span><span></span></div>'+
    tp.rows.map((r,i) => '<div class="trow"><select class="ts" data-ri="'+i+'" data-k="s" aria-label="วัน">'+SLOTS.map((s,j) => '<option value="'+j+'"'+(j === r.s ? ' selected' : '')+'>'+s+'</option>').join('')+'</select>'+
      '<select class="ta" data-ri="'+i+'" data-k="a" aria-label="กิจกรรม">'+S.acts.map(x => '<option value="'+esc(x.id)+'"'+(x.id === r.a ? ' selected' : '')+'>'+esc(x.name)+'</option>').join('')+'</select>'+
      '<input class="tt" type="time" value="'+esc(r.t)+'" data-ri="'+i+'" data-k="t" aria-label="เวลา"><input class="tm" type="number" inputmode="numeric" value="'+(+r.m||0)+'" data-ri="'+i+'" data-k="m" aria-label="นาที">'+
      '<button class="ghost" data-a="delrow" data-i="'+i+'" aria-label="ลบแถว">✕</button></div>').join('')+
    '<div class="row"><button data-a="addrow">+ เพิ่มแถว</button><button class="ghost" data-a="sorttpl">เรียงตามวันและเวลา</button></div>'+
    '<p class="sub">"วันทำงาน 1–5" กับ "วันหยุด 1–2" จะจับคู่กับวันจริงตอนกด ลงตารางจากแม่แบบ ซึ่งเลือกวันหยุดของสัปดาห์นั้นได้</p></div></details>';
  h += sec('acct','บัญชีและการซิงค์','เก็บข้อมูลใน Google Drive ใช้ได้หลายเครื่อง')+'<div class="card">'+(P.mode === 'google'
    ? '<div class="srow"><span class="grow">Google: '+esc(P.email || 'กำลังเชื่อมต่อ')+'<br><span class="sync" id="syncline"></span></span></div><div class="row"><button data-a="syncnow">ซิงค์ตอนนี้</button><button class="ghost" data-a="signout">ออกจากระบบ</button></div>'
    : '<p class="sub">ตอนนี้ข้อมูลอยู่ในเครื่องนี้เท่านั้น ล็อกอินเพื่อเก็บใน Google Drive ของคุณ ใช้ได้หลายเครื่อง และสำรองให้ทุกวัน</p><button class="pri" data-a="google">เข้าสู่ระบบด้วย Google</button>')+'</div></details>';
  h += sec('look','หน้าตา','ธีมสว่าง/มืด และสภาพอากาศหน้าแรก')+'<div class="card"><div class="srow"><span class="grow">ธีม</span><select id="themeSel">'+[['','ตามเครื่อง'],['light','สว่าง'],['dark','มืด']].map(([v,n]) => '<option value="'+v+'"'+(v === th ? ' selected' : '')+'>'+n+'</option>').join('')+'</select></div>'+
    '<label class="srow"><span class="grow">แสดงสภาพอากาศหน้าแรก<br><span class="sub">ใช้ตำแหน่งคร่าว ๆ ของเครื่อง ข้อมูลน้อยมาก (Open-Meteo)</span></span><input type="checkbox" class="sw" data-f="wx"'+(P.wxOff ? '' : ' checked')+'></label></div></details>';
  h += sec('file','สำรองข้อมูลและไฟล์','สำรอง กู้คืน ส่งออก Excel / PDF')+'<div class="card">'+
    '<label class="srow"><span class="grow">สำรองอัตโนมัติทุก 1 วัน<br><span class="sub">'+(P.mode === 'google' ? 'ลง Google Drive วันละครั้ง เก็บไว้ 30 ชุดล่าสุด'+(P.lastBackup ? ' (ล่าสุด '+thDate(ymd(new Date(P.lastBackup)))+')' : '') : 'ต้องเข้าสู่ระบบ Google ก่อน (หัวข้อ บัญชีและการซิงค์)')+'</span></span><input type="checkbox" class="sw" data-f="autobk"'+(P.mode === 'google' ? (S.autoBk !== false ? ' checked' : '') : ' disabled')+'></label>'+
    (P.mode === 'google' ? '<div class="row" style="margin-top:6px"><button class="pri" data-a="backupnow">สำรองตอนนี้</button><button data-a="restoresheet">กู้คืนจากข้อมูลสำรอง</button></div><hr style="border:0;border-top:1px solid var(--line);margin:12px 0">' : '')+
    '<div class="row"><button data-a="export">ส่งออก Excel / PDF</button><button data-a="bshare">ส่งออกไฟล์สำรอง</button><button data-a="bimport">นำเข้าไฟล์</button></div><p class="sub" style="margin-top:6px">นำเข้าไฟล์ ใช้ใส่แผนของคุณเองครั้งแรก หรือย้ายข้อมูลจากไฟล์สำรอง</p></div></details>';
  h += sec('alarm','การแจ้งเตือน','เตือนก่อนเริ่มกี่นาที')+'<div class="card"><label for="alarm">เตือนก่อนเริ่มกี่นาที (ใช้กับไฟล์ปฏิทิน)</label><input id="alarm" type="number" min="0" max="240" inputmode="numeric" value="'+(+S.alarm||0)+'" data-f="alarm"></div></details>';
  h += sec('ai','ผู้ช่วย AI (Gemini)','ไม่บังคับ ช่วยสรุปและแนะนำแผน')+'<div class="card"><p class="sub">ไม่บังคับ ใช้ API key ฟรีของคุณเอง key เก็บในเครื่องนี้เท่านั้น ตอนถาม แอปจะส่งตัวเลขสรุป (ชื่อด้าน ชั่วโมง เปอร์เซ็นต์ เป้ารายไตรมาส) ไปให้ Google Gemini</p>'+
    '<p><a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">สร้าง API key ที่ Google AI Studio</a></p>'+
    '<label for="gkey">API key</label><input id="gkey" type="password" autocomplete="off" value="'+esc(g?.key||'')+'">'+
    '<label for="gmodel" style="margin-top:8px">รุ่นโมเดล (ไม่ต้องแก้ก็ได้)</label><input id="gmodel" autocomplete="off" value="'+esc(g?.model||GEM_FAST)+'">'+
    '<div class="row" style="margin-top:10px"><button class="pri" data-a="gsave">บันทึก</button><button data-a="gtest">ทดสอบ</button>'+(g?.key ? '<button class="ghost" data-a="gclear">เลิกใช้</button>' : '')+'</div><p class="sub" id="gmsg"></p></div></details>';
  h += sec('reset','ล้างข้อมูล','ลบทุกอย่างแล้วเริ่มใหม่')+'<div class="card"><p class="sub">ลบทุกอย่างแล้วกลับไปเป็นค่าตัวอย่าง'+(P.mode === 'google' ? ' ใน Google Drive ด้วย (ไฟล์สำรองยังอยู่)' : '')+'</p><button class="ghost" data-a="reset">ล้างทั้งหมด</button></div></details>';
  h += sec('about','เกี่ยวกับแอป','Level Up เวอร์ชัน '+VERSION+' · '+VER_TAG)+'<div class="card">'+
    '<div class="srow"><span class="grow">เวอร์ชัน</span><b>'+VERSION+'</b></div>'+
    '<div class="srow"><span class="grow">สถานะ</span><span class="vtag">'+VER_TAG+'</span></div>'+
    '<div class="srow"><span class="grow">อัปเดตล่าสุด</span><span>'+thDate(VER_DATE)+' '+(+VER_DATE.slice(0,4)+543)+'</span></div>'+
    '<p class="sub" style="margin-top:8px">เวอร์ชันทดสอบ: ยังปรับปรุงอยู่ อาจมีจุดที่เปลี่ยนหรือยังไม่สมบูรณ์ ข้อมูลของคุณไม่หายเมื่ออัปเดต</p>'+
    '<h3>มีอะไรใหม่</h3><dl class="gloss">'+CHANGES.map(([v,t]) => '<dt>'+v+'</dt><dd>'+esc(t)+'</dd>').join('')+'</dl>'+
    '<p class="sub" style="margin-top:12px">ไอคอนจาก Microsoft Fluent Emoji (MIT) · สภาพอากาศจาก Open-Meteo</p></div></details>';
  return h;
}
function renderSyncLine(){
  const el = $('syncline'); if(!el) return;
  el.textContent = syncing ? 'กำลังซิงค์…' : syncErr ? syncErr : P.lastSync ? 'ซิงค์ล่าสุด '+pad(new Date(P.lastSync).getHours())+':'+pad(new Date(P.lastSync).getMinutes()) : 'ยังไม่ได้ซิงค์';
}

/* ---------- กราฟ ---------- */
function weeksOfYear(y){ const out = []; let m = monday(new Date(y,0,1)); if(m.getFullYear() < y) m = addDays(m,7); while(m.getFullYear() === y){ out.push(m); m = addDays(m,7); } return out; }
function drawCharts(){
  const cw = $('cw'), cc = $('cc'); if(!cw || !cc) return;
  const y = statYear, weeks = weeksOfYear(y), first = ymd(new Date(y,0,1));
  const ids = chartAct === 'all' ? S.acts.map(x => x.id) : [chartAct];
  const data = weeks.map((m,k) => { const a = k === 0 ? first : ymd(m), b = k === weeks.length-1 ? y+'-12-31' : ymd(addDays(m,6)); return ids.map(id => doneMin(id, a, b)/60); });
  const tgt = ids.reduce((s,id) => s + (+act(id).week||0), 0)/60, curMon = ymd(monday(new Date()));
  { const W = cw.clientWidth || 320, H = 180, L = 28, B = 22, T = 8;
    const mx = Math.max(tgt*1.2, ...data.map(r => r.reduce((s,v) => s+v, 0)), 1);
    const bw = (W-L-4)/weeks.length, ys = v => H-B-(v/mx)*(H-B-T);
    let s = '';
    for(const v of [0, mx/2, mx]) s += '<line class="grid" x1="'+L+'" x2="'+W+'" y1="'+ys(v)+'" y2="'+ys(v)+'"/><text x="'+(L-4)+'" y="'+(ys(v)+4)+'" text-anchor="end">'+(Math.round(v*10)/10)+'</text>';
    data.forEach((r,k) => { let acc = 0; r.forEach((v,j) => { if(v <= 0) return; const y0 = ys(acc), y1 = ys(acc+v); s += '<rect x="'+(L+k*bw+bw*.12)+'" y="'+y1+'" width="'+Math.max(bw*.76,1)+'" height="'+Math.max(y0-y1,.5)+'" fill="'+colorOk(act(ids[j]).color)+'"/>'; acc += v; }); });
    if(tgt > 0) s += '<line class="tgt" x1="'+L+'" x2="'+W+'" y1="'+ys(tgt)+'" y2="'+ys(tgt)+'" stroke-dasharray="4 4"/><text x="'+(W-2)+'" y="'+(ys(tgt)-4)+'" text-anchor="end">เป้า '+(Math.round(tgt*10)/10)+' ชม.</text>';
    const cur = weeks.findIndex(m => ymd(m) === curMon);
    if(cur >= 0) s += '<rect class="cur" x="'+(L+cur*bw)+'" y="'+T+'" width="'+bw+'" height="'+(H-B-T)+'"/>';
    for(let mo = 0; mo < 12; mo += (W < 420 ? 3 : 1)){ const k = weeks.findIndex(m => m.getMonth() === mo); if(k >= 0) s += '<text x="'+(L+k*bw)+'" y="'+(H-6)+'">'+MON[mo]+'</text>'; }
    cw.setAttribute('viewBox','0 0 '+W+' '+H); cw.innerHTML = s; }
  { const W = cc.clientWidth || 320, H = 200, L = 34, B = 22, T = 10;
    const goal = ids.reduce((s,id) => s + (+act(id).goalH||0), 0), nowY = new Date().getFullYear();
    const lastK = y === nowY ? weeks.findIndex(m => ymd(m) === curMon) : (y < nowY ? weeks.length-1 : -1);
    const cum = []; let acc = 0; data.forEach(r => { acc += r.reduce((s,v) => s+v, 0); cum.push(acc); });
    const mx = Math.max(goal, acc, 1), xs = k => L+(k+1)/weeks.length*(W-L-6), ys = v => H-B-(v/mx)*(H-B-T);
    let s = '';
    for(const v of [0, mx/2, mx]) s += '<line class="grid" x1="'+L+'" x2="'+W+'" y1="'+ys(v)+'" y2="'+ys(v)+'"/><text x="'+(L-4)+'" y="'+(ys(v)+4)+'" text-anchor="end">'+Math.round(v)+'</text>';
    if(goal) s += '<line class="tgt" x1="'+L+'" y1="'+ys(0)+'" x2="'+xs(weeks.length-1)+'" y2="'+ys(goal)+'" stroke-dasharray="5 5"/>';
    if(lastK >= 0){ let p = 'M'+L+' '+ys(0); for(let k = 0; k <= lastK; k++) p += ' L'+xs(k).toFixed(1)+' '+ys(cum[k]).toFixed(1);
      s += '<path d="'+p+'" fill="none" stroke="var(--sky)" stroke-width="3" stroke-linejoin="round"/><circle cx="'+xs(lastK)+'" cy="'+ys(cum[lastK])+'" r="4" fill="var(--sky)"/><text class="lbl" x="'+Math.min(xs(lastK)+6, W-44)+'" y="'+(ys(cum[lastK])-8)+'">'+(Math.round(cum[lastK]*10)/10)+' ชม.</text>'; }
    for(let mo = 0; mo < 12; mo += (W < 420 ? 3 : 1)){ const k = weeks.findIndex(m => m.getMonth() === mo); if(k >= 0) s += '<text x="'+xs(k-1)+'" y="'+(H-6)+'">'+MON[mo]+'</text>'; }
    cc.setAttribute('viewBox','0 0 '+W+' '+H); cc.innerHTML = s; }
}
if(window.ResizeObserver){ const ro = new ResizeObserver(() => { if(tab === 'stats' && statPer === 'year') drawCharts(); }); ro.observe(app); }

/* ---------- render ---------- */
function render(){
  const tabs = $('tabs');
  if(!P.mode){ app.innerHTML = vWelcome(); tabs.classList.add('hidden'); return; }
  tabs.classList.remove('hidden');
  const keepRun = $('hrun');
  app.innerHTML = tab === 'today' ? vToday() : tab === 'week' ? vWeek() : tab === 'stats' ? vStats() : vSet();
  tabs.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  if(tab === 'stats' && statPer === 'year') drawCharts();
  animMount(keepRun);
  renderSyncLine();
}

/* ---------- แก้รายการ ---------- */
function editItem(it){
  const isNew = !it.id;
  sheet('<h2>'+(isNew ? 'เพิ่มรายการ' : 'แก้รายการ')+'</h2><form id="f" class="fgrid">'+
    '<div class="full"><label for="fa">กิจกรรม</label><select id="fa">'+S.acts.map(x => '<option value="'+esc(x.id)+'"'+(x.id === it.a ? ' selected' : '')+'>'+esc(x.name)+'</option>').join('')+'</select></div>'+
    '<div><label for="fd">วันที่</label><input id="fd" type="date" value="'+esc(it.date)+'" required></div>'+
    '<div><label for="ft">เวลา</label><input id="ft" type="time" value="'+esc(it.t||'')+'"></div>'+
    '<div><label for="fm">นาทีที่วางแผน</label><input id="fm" type="number" inputmode="numeric" min="0" value="'+(+it.m||0)+'"></div>'+
    '<div><label for="fs">สถานะ</label><select id="fs"><option value="plan"'+(it.st==='plan'?' selected':'')+'>วางแผนไว้</option><option value="done"'+(it.st==='done'?' selected':'')+'>ทำแล้ว</option><option value="skip"'+(it.st==='skip'?' selected':'')+'>ไม่ได้ทำ</option></select></div>'+
    '<div class="full" id="amw"><label for="fam">นาทีที่ทำจริง</label><input id="fam" type="number" inputmode="numeric" min="0" value="'+(it.st==='done' ? (+it.am||0) : (+it.m||0))+'"></div>'+
    '<div class="full"><label for="fn">โน้ต</label><input id="fn" value="'+esc(it.n||'')+'" placeholder="เช่น ทำบทที่ 3"></div>'+
    '<div class="full row"><button class="pri grow" type="submit">บันทึก</button>'+(isNew ? '' : '<button type="button" class="ghost" data-a="delitem" data-id="'+esc(it.id)+'">ลบ</button>')+'<button type="button" class="ghost" data-a="close">ปิด</button></div></form>', el => {
      const fs = el.querySelector('#fs'), amw = el.querySelector('#amw');
      const syncV = () => amw.classList.toggle('hidden', fs.value !== 'done'); syncV(); fs.onchange = syncV;
      el.querySelector('#f').addEventListener('submit', e => {
        e.preventDefault();
        const v = s => el.querySelector(s).value;
        if(!v('#fd')) return;
        const o = isNew ? {id:uid(), ex:!!it.ex} : S.items.find(x => x.id === it.id);
        if(!o) return closeSheet();
        Object.assign(o, {a:v('#fa'), date:v('#fd'), t:v('#ft'), m:Math.max(0,+v('#fm')||0), st:v('#fs'), n:v('#fn').trim()});
        o.am = o.st === 'done' ? Math.max(0,+v('#fam')||0) : 0;
        touch(o); if(isNew) S.items.push(o);
        save(); closeSheet(); render(); toast('บันทึกแล้ว');
      });
    });
}
function markDone(it){
  it.st = 'done'; it.am = +it.m || 0; touch(it); save(); render();
  const left = S.items.filter(i => i.date === it.date && i.st === 'plan').length;
  toast(it.date === todayS() && !left ? 'ครบทุกอย่างวันนี้แล้ว เก่งมาก' : 'บันทึก '+act(it.a).name+' '+it.am+' นาที');
}

/* ---------- ใส่ตามแม่แบบ ---------- */
function tplSheet(){
  const keys = Object.keys(S.tpl);
  sheet('<h2>ลงตารางจากแม่แบบ</h2><p class="sub">สัปดาห์ '+thDate(ymd(wk))+' – '+thDate(ymd(addDays(wk,6)))+'</p><form id="f">'+
    '<label>แม่แบบ</label><div class="row" style="margin:6px 0 12px">'+keys.map((k,i) => '<label class="chip"><input type="radio" name="tp" value="'+esc(k)+'"'+(i?'':' checked')+'> '+esc(S.tpl[k].name)+'</label>').join('')+'</div>'+
    '<label>วันหยุดของสัปดาห์นี้</label><div class="row" style="margin:6px 0 12px">'+DAYS.map((d,i) => '<label class="chip"><input type="checkbox" name="off" value="'+i+'"'+(S.off.includes(i)?' checked':'')+'> '+DS[i]+'</label>').join('')+'</div>'+
    '<label class="row" style="color:var(--ink)"><input type="checkbox" id="clr" checked> ลบรายการที่ยังไม่ได้ทำในสัปดาห์นี้ก่อน</label>'+
    '<div class="row" style="margin-top:14px"><button class="pri grow" type="submit">ใส่ตาราง</button><button type="button" class="ghost" data-a="close">ปิด</button></div></form>', el => {
      el.querySelector('#f').addEventListener('submit', e => {
        e.preventDefault();
        const k = el.querySelector('input[name=tp]:checked')?.value; if(!S.tpl[k]) return;
        const off = [...el.querySelectorAll('input[name=off]:checked')].map(x => +x.value);
        const work = [0,1,2,3,4,5,6].filter(i => !off.includes(i));
        keepUndo(); S.off = off;
        const a = ymd(wk), b = ymd(addDays(wk,6));
        if(el.querySelector('#clr').checked) dropWhere(i => i.date >= a && i.date <= b && i.st === 'plan');
        let n = 0;
        for(const r of S.tpl[k].rows){
          const day = r.s < 5 ? work[r.s] : off[r.s-5];
          if(day === undefined) continue;
          S.items.push(touch({id:uid(), a:r.a, date:ymd(addDays(wk,day)), t:r.t, m:+r.m||0, n:r.n||'', st:'plan', am:0})); n++;
        }
        save(); closeSheet(); tab = 'week'; render(); toast('ใส่ '+n+' รายการแล้ว', true);
      });
    });
}

/* ---------- ปฏิทิน (.ics) ---------- */
function icsText(items){
  const z = d => d.getUTCFullYear()+pad(d.getUTCMonth()+1)+pad(d.getUTCDate())+'T'+pad(d.getUTCHours())+pad(d.getUTCMinutes())+'00Z';
  const tx = s => String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n');
  const L = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//plan//TH','CALSCALE:GREGORIAN','METHOD:PUBLISH'];
  const now = z(new Date());
  for(const i of items){
    const [h,mi] = (i.t || '09:00').split(':').map(Number), d0 = parse(i.date); d0.setHours(h||0, mi||0, 0, 0);
    const d1 = new Date(d0.getTime() + Math.max(5, +i.m||0)*60000), a = act(i.a);
    L.push('BEGIN:VEVENT','UID:'+i.id+'@plan','DTSTAMP:'+now,'DTSTART:'+z(d0),'DTEND:'+z(d1),'SUMMARY:'+tx(a.name+' '+i.m+' นาที'));
    if(i.n) L.push('DESCRIPTION:'+tx(i.n));
    L.push('BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+tx(a.name),'TRIGGER:-PT'+(+S.alarm||0)+'M','END:VALARM','END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n')+'\r\n';
}
function fold(line){
  const enc = new TextEncoder(); if(enc.encode(line).length <= 74) return line;
  const out = []; let cur = '', n = 0;
  for(const ch of line){ const b = enc.encode(ch).length; if(n + b > 73){ out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; }
  out.push(cur); return out.join('\r\n');
}
function download(blob, name){
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function deliver(blob, name, preferShare){
  try {
    const file = new File([blob], name, {type:blob.type});
    if(navigator.canShare?.({files:[file]}) && (preferShare || /iPhone|iPad|Android/i.test(navigator.userAgent))){ await navigator.share({files:[file], title:name}); return 'shared'; }
  } catch(e){ if(e?.name === 'AbortError') return 'cancel'; }
  try { download(blob, name); return 'download'; } catch(e){ return 'fail'; }
}
function icsItems(){ const t = todayS(); return inWeek(wk).filter(i => i.st === 'plan' && i.date >= t); }
// เปิดไฟล์ .ics เป็นหน้าเว็บจริงผ่าน service worker (sw.js) Safari บน iPhone จึงเปิดหน้าเพิ่มเข้าปฏิทินให้เลย ไม่ต้องส่งเมล
function calReady(){
  const sw = navigator.serviceWorker?.controller;
  if(!sw || !window.caches || !window.MessageChannel) return Promise.resolve(false);
  return new Promise(res => {
    const ch = new MessageChannel(), t = setTimeout(() => res(false), 1500);
    ch.port1.onmessage = e => { clearTimeout(t); res(e.data === 'cal'); };
    sw.postMessage('cal?', [ch.port2]);
  });
}
async function openIcs(text, name){
  if(!await calReady()) return false;
  const url = new URL('cal/'+name, location.href).href, c = await caches.open('levelup-cal');
  for(const k of await c.keys()) await c.delete(k);
  await c.put(url, new Response(text, {headers:{'Content-Type':'text/calendar; charset=utf-8', 'Content-Disposition':'inline; filename="'+name+'"', 'Cache-Control':'no-store'}}));
  location.href = url+'?t='+Date.now();
  return true;
}
function icsSheet(){
  const n = icsItems().length, dis = n ? '' : ' disabled';
  sheet('<h2>ส่งเข้าปฏิทิน iPhone</h2><p>สัปดาห์ '+thDate(ymd(wk))+' – '+thDate(ymd(addDays(wk,6)))+' มี <b>'+n+'</b> รายการที่ยังไม่ถึงเวลา จะเตือนก่อน '+(+S.alarm||0)+' นาที</p>'+
    '<div class="row" style="margin:12px 0"><button class="pri grow" data-a="icsopen"'+dis+'>เพิ่มเข้าปฏิทิน</button><button class="ghost" data-a="close">ปิด</button></div>'+
    '<p class="sub" id="icsmsg"></p>'+
    '<h3>ทำสัปดาห์ละครั้ง</h3><ol class="steps"><li>กด เพิ่มเข้าปฏิทิน</li><li>iPhone จะแสดงรายการทั้งหมด กด เพิ่มทั้งหมด (Add All)</li></ol>'+
    '<p class="sub">หลังจากนั้นปฏิทินจะเตือนเองแม้ไม่ได้เปิดแอป ถ้าเปลี่ยนเวลาแล้วส่งซ้ำ ให้ลบนัดเก่าในปฏิทินก่อนเพื่อไม่ให้ซ้ำ</p>'+
    '<details style="margin-top:10px"><summary class="sub">กดแล้วไม่มีอะไรขึ้น? ใช้วิธีสำรอง</summary>'+
    '<div class="row" style="margin:10px 0"><button data-a="icsshare"'+dis+'>แชร์ไฟล์ปฏิทิน</button><button data-a="icsdl"'+dis+'>ดาวน์โหลดไฟล์</button></div>'+
    '<p class="sub">แชร์ไฟล์แล้วเลือก Mail ส่งถึงตัวเอง เปิดอีเมลแล้วแตะไฟล์แนบ กด เพิ่มทั้งหมด</p></details>');
}
async function doIcs(how){
  const items = icsItems(), msg = $('icsmsg'), name = 'plan-'+ymd(wk)+'.ics', text = icsText(items);
  if(how === 'open'){
    try { if(await openIcs(text, name)){ if(msg) msg.textContent = 'กด เพิ่มทั้งหมด (Add All) ในหน้าที่ขึ้นมา'; return; } } catch(e){}
    how = 'share';
  }
  const blob = new Blob([text], {type:'text/calendar'});
  let r; if(how === 'share') r = await deliver(blob, name, true); else { try { download(blob, name); r = 'download'; } catch(e){ r = 'fail'; } }
  if(msg) msg.textContent = r === 'shared' ? 'ส่งไฟล์แล้ว เปิดไฟล์แล้วกด เพิ่มทั้งหมด' : r === 'download' ? 'ถ้าไม่มีอะไรเกิดขึ้น ให้ใช้ แชร์ไฟล์ปฏิทิน แทน' : r === 'cancel' ? 'ยกเลิกแล้ว' : 'หน้านี้ส่งไฟล์ไม่ได้';
}

/* ---------- ไฟล์สำรอง / นำเข้า ---------- */
const backupText = () => JSON.stringify({app:APPKEY, v:2, at:new Date().toISOString(), data:S});
function importSheet(){
  sheet('<h2>นำเข้าไฟล์</h2><p class="sub">ใช้กับไฟล์แผนของคุณ หรือไฟล์สำรองจากแอปนี้ ข้อมูลตอนนี้จะถูกแทนที่'+(P.mode === 'google' ? ' (แอปจะสำรองลง Drive ไว้ก่อน)' : '')+'</p>'+
    '<label for="ifile">เลือกไฟล์ (.json)</label><input id="ifile" type="file" accept=".json,application/json,text/plain">'+
    '<label for="itext" style="margin-top:12px">หรือวางข้อความ</label><textarea id="itext"></textarea>'+
    '<p class="sub" id="imsg"></p><div class="row" style="margin-top:10px"><button class="pri grow" data-a="doimport">นำเข้า</button><button class="ghost" data-a="close">ปิด</button></div>');
}
async function doImport(){
  const f = $('ifile').files[0], msg = $('imsg');
  let txt = $('itext').value.trim();
  if(f) txt = await f.text();
  let d;
  try { const o = JSON.parse(txt); d = o.data || o; if(!d || !Array.isArray(d.acts)) throw 0; }
  catch(e){ msg.textContent = 'อ่านไฟล์ไม่ได้ ตรวจว่าเป็นไฟล์จากแอปนี้'; return; }
  if(P.mode === 'google' && auth.token()){ try { await makeBackup('pre'); } catch(e){} }
  replaceAll(d); closeSheet(); toast('นำเข้าแล้ว: '+S.acts.length+' กิจกรรม '+S.items.length+' รายการ');
}

/* ---------- ส่งออก Excel / PDF (ตัวเขียน xlsx จากเว็บรายรับรายจ่าย) ---------- */
const CRC_T = (() => { const t = new Uint32Array(256); for(let n = 0; n < 256; n++){ let c = n; for(let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b){ let c = 0xFFFFFFFF; for(let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zip(files){
  const enc = new TextEncoder(), parts = [], cd = []; let off = 0;
  const u16 = v => [v & 255, (v >>> 8) & 255], u32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  for(const [name, text] of files){
    const nb = enc.encode(name), data = enc.encode(text), crc = crc32(data);
    const head = [...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nb.length), ...u16(0)];
    parts.push(new Uint8Array(head), nb, data);
    cd.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nb.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nb);
    off += head.length + nb.length + data.length;
  }
  const cdLen = cd.reduce((a, x) => a + x.length, 0);
  return new Blob([...parts, ...cd, new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cdLen), ...u32(off), ...u16(0)])], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const xe = v => String(v ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const colName = i => { let n = ''; i++; while(i){ const m = (i - 1) % 26; n = String.fromCharCode(65 + m) + n; i = Math.floor((i - 1) / 26); } return n; };
function xlsx(sheets){
  const sheetXml = sh => {
    const rows = sh.rows.map((row, ri) => '<row r="'+(ri + 1)+'">'+row.map((c, ci) => {
      if(c == null || c === '') return '';
      const o = typeof c === 'object' ? c : {v:c}, ref = colName(ci) + (ri + 1);
      if(typeof o.v === 'number') return '<c r="'+ref+'" s="'+(o.b ? 3 : 2)+'"><v>'+o.v+'</v></c>';
      return '<c r="'+ref+'" t="inlineStr" s="'+(o.b ? 1 : 0)+'"><is><t xml:space="preserve">'+xe(o.v)+'</t></is></c>';
    }).join('')+'</row>').join('');
    const cols = sh.cols ? '<cols>'+sh.cols.map((w, i) => '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('')+'</cols>' : '';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+cols+'<sheetData>'+rows+'</sheetData></worksheet>';
  };
  const NS = 'http://schemas.openxmlformats.org/', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const files = [
    ['[Content_Types].xml', X+'<Types xmlns="'+NS+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((_, i) => '<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>'],
    ['_rels/.rels', X+'<Relationships xmlns="'+NS+'package/2006/relationships"><Relationship Id="rId1" Type="'+NS+'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', X+'<workbook xmlns="'+NS+'spreadsheetml/2006/main" xmlns:r="'+NS+'officeDocument/2006/relationships"><sheets>'+sheets.map((sh, i) => '<sheet name="'+xe(sh.name.slice(0, 31))+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', X+'<Relationships xmlns="'+NS+'package/2006/relationships">'+sheets.map((_, i) => '<Relationship Id="rId'+(i+1)+'" Type="'+NS+'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(sheets.length+1)+'" Type="'+NS+'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', X+'<styleSheet xmlns="'+NS+'spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Tahoma"/></font><font><b/><sz val="11"/><name val="Tahoma"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
    ...sheets.map((sh, i) => ['xl/worksheets/sheet'+(i+1)+'.xml', sheetXml(sh)])
  ];
  return zip(files);
}
const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();
function periodOf(kind, form){
  const f = form.elements, y = +f.year.value;
  if(kind === 'week'){ const m = monday(parse(f.day.value || todayS())); return {from:ymd(m), to:ymd(addDays(m,6)), label:'สัปดาห์ '+thDate(ymd(m))+' – '+thDate(ymd(addDays(m,6)))+' '+(addDays(m,6).getFullYear()+543), key:'week-'+ymd(m)}; }
  if(kind === 'month'){ const [yy, mm] = (f.month.value || todayS().slice(0,7)).split('-').map(Number); return {from:yy+'-'+pad(mm)+'-01', to:yy+'-'+pad(mm)+'-'+pad(daysIn(yy, mm-1)), label:MON[mm-1]+' '+(yy+543), key:yy+'-'+pad(mm)}; }
  if(kind === 'quarter'){ const qq = +f.quarter.value, m1 = (qq-1)*3+1; return {from:y+'-'+pad(m1)+'-01', to:y+'-'+pad(m1+2)+'-'+pad(daysIn(y, m1+1)), label:'ไตรมาส '+qq+'/'+(y+543), key:y+'-Q'+qq, q:qq, y}; }
  if(kind === 'year') return {from:y+'-01-01', to:y+'-12-31', label:'ปี '+(y+543), key:String(y), y};
  const a = f.from.value || todayS(), b = f.to.value || todayS(); const [from, to] = a <= b ? [a, b] : [b, a];
  return {from, to, label:thDate(from)+' – '+thDate(to), key:from+'_'+to};
}
function buildReport(pr){
  const days = Math.round((parse(pr.to) - parse(pr.from))/864e5) + 1;
  const rows = S.acts.map(x => {
    const its = S.items.filter(i => i.a === x.id && i.date >= pr.from && i.date <= pr.to);
    const done = its.filter(i => i.st === 'done'), m = done.reduce((s,i) => s + (+i.am||0), 0);
    const ad = adherence(x.id, pr.from, pr.to), goal = (+x.goalH||0) * days / 365;
    return {x, planned:its.filter(i => !i.ex).length, done:done.length, skip:its.filter(i => i.st === 'skip').length, hours:Math.round(m/6)/10, goal:Math.round(goal*10)/10, pct:goal ? Math.round(m/60/goal*100) : 0, adh:ad.pct};
  });
  const log = inRange(pr.from, pr.to);
  const qs = S.qr.filter(o => (o.ms || o.st || o.n) && act(o.a) && (([a, b]) => a <= pr.to && b >= pr.from)(qRange(o.y, o.q))).sort((p,q) => p.y-q.y || p.q-q.q || S.acts.indexOf(act(p.a)) - S.acts.indexOf(act(q.a)))
    .map(o => { const i = qInfo(o.y, o.q, act(o.a)); return {o, label:'Q'+o.q+'/'+(o.y+543), name:act(o.a).name, hours:Math.round(i.m/6)/10, tg:Math.round(i.tg/6)/10, pct:i.p ?? '', st:i.st ? QST[i.st][0]+(i.manual ? '' : ' (แนะนำ)') : ''}; });
  const yr = pr.y && !pr.q ? S.yr.find(x => x.id === 'y'+pr.y) : null;
  return {pr, rows, log, qs, yr, tot:rows.reduce((s,r) => s + r.hours, 0)};
}
const ST_TH = {plan:'วางแผนไว้', done:'ทำแล้ว', skip:'ไม่ได้ทำ'};
function excelFor(R){
  const B = v => ({v, b:true});
  const sum = [[B('สรุปความคืบหน้า')], [R.pr.label], ['ส่งออกเมื่อ '+stamp()], [], [B('ชั่วโมงรวม'), R.tot], [],
    ['กิจกรรม','ชั่วโมงที่ทำ','เป้าช่วงนี้ (ชม.)','% ของเป้า','ครั้งที่ทำ','ครั้งที่วางแผน','ไม่ได้ทำ','% ทำตามแผน'].map(B),
    ...R.rows.map(r => [r.x.name, r.hours, r.goal, r.pct, r.done, r.planned, r.skip, r.adh ?? ''])];
  const sheets = [{name:'สรุป', cols:[24,14,16,12,12,14,10,14], rows:sum},
    {name:'บันทึก', cols:[12,8,18,14,14,12,30], rows:[['วันที่','เวลา','กิจกรรม','นาทีที่วางแผน','นาทีที่ทำจริง','สถานะ','โน้ต'].map(B), ...R.log.map(i => [i.date, i.t||'', act(i.a).name, +i.m||0, i.st === 'done' ? +i.am||0 : 0, ST_TH[i.st]||'', i.n||''])]}];
  if(R.qs.length) sheets.push({name:'รายไตรมาส', cols:[10,18,44,12,12,8,16,40], rows:[['ไตรมาส','กิจกรรม','เป้าหมายชิ้นงาน','ชั่วโมงจริง','เป้าชั่วโมง','%','สถานะ','หมายเหตุ'].map(B), ...R.qs.map(r => [r.label, r.name, r.o.ms||'', r.hours, r.tg, r.pct, r.st, r.o.n||''])]});
  if(R.yr && (R.yr.sum || R.yr.next)) sheets.push({name:'บทสรุปปี', cols:[24,80], rows:[[B('บทสรุปภาพรวมรายปี'), R.yr.sum||''], [B('ทิศทางปีถัดไป'), R.yr.next||'']]});
  return xlsx(sheets);
}
function printReport(R){
  const tb = (head, rows, nc) => '<table><thead><tr>'+head.map(x => '<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r => '<tr>'+r.map((c,i) => '<td'+(nc.includes(i) ? ' class="n"' : '')+'>'+esc(c)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  let h = '<h1>สรุปความคืบหน้า</h1><p>'+esc(R.pr.label)+' · ส่งออกเมื่อ '+esc(stamp())+' · ชั่วโมงรวม '+esc(Math.round(R.tot*10)/10)+'</p><h2>แต่ละด้าน</h2>'+
    R.rows.map(r => '<div class="rb"><span>'+esc(r.x.name)+'</span><span class="rt"><span style="width:'+clamp(r.pct,0,100)+'%;background:'+colorOk(r.x.color)+'"></span></span><b>'+esc(r.pct)+'%</b></div>').join('')+
    tb(['กิจกรรม','ชั่วโมง','เป้า (ชม.)','ครั้งที่ทำ','วางแผน','% ทำตามแผน'], R.rows.map(r => [r.x.name, r.hours, r.goal, r.done, r.planned, r.adh === null ? '–' : r.adh+'%']), [1,2,3,4,5]);
  if(R.qs.length) h += '<h2>รายไตรมาส</h2>'+tb(['ไตรมาส','กิจกรรม','เป้าหมายชิ้นงาน','ชั่วโมงจริง','เป้า','%','สถานะ','หมายเหตุ'], R.qs.map(r => [r.label, r.name, r.o.ms||'', r.hours, r.tg, r.pct === '' ? '–' : r.pct+'%', r.st, r.o.n||'']), [3,4,5]);
  if(R.yr && (R.yr.sum || R.yr.next)) h += '<h2>บทสรุปปี</h2>'+(R.yr.sum ? '<p><b>บทสรุปภาพรวมรายปี:</b> '+esc(R.yr.sum)+'</p>' : '')+(R.yr.next ? '<p><b>ทิศทางปีถัดไป:</b> '+esc(R.yr.next)+'</p>' : '');
  h += '<h2>บันทึก ('+R.log.length+')</h2>'+tb(['วันที่','เวลา','กิจกรรม','วางแผน','ทำจริง','สถานะ','โน้ต'], R.log.map(i => [i.date, i.t||'', act(i.a).name, (+i.m||0)+' นาที', i.st === 'done' ? (+i.am||0)+' นาที' : '', ST_TH[i.st]||'', i.n||'']), []);
  $('report').innerHTML = h;
  const old = document.title; document.title = 'plan-'+R.pr.key;
  document.body.classList.add('printing');
  const done = () => { document.body.classList.remove('printing'); document.title = old; window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  setTimeout(() => { try { window.print(); } catch(e){ toast('เครื่องนี้สั่งพิมพ์ไม่ได้'); done(); } }, 60);
}
function exportSheet(){
  const y = new Date() < new Date(2027,0,1) ? 2027 : new Date().getFullYear(), qq = Math.floor(new Date().getMonth()/3)+1;
  sheet('<h2>ส่งออก Excel / PDF</h2><form id="f" class="fgrid">'+
    '<div class="full"><label for="xk">ช่วงเวลา</label><select id="xk" name="kind"><option value="week">รายสัปดาห์</option><option value="month">รายเดือน</option><option value="quarter">รายไตรมาส</option><option value="year" selected>รายปี</option><option value="custom">เลือกช่วงเอง</option></select></div>'+
    '<div class="full" data-k="week"><label>วันใดก็ได้ในสัปดาห์</label><input type="date" name="day" value="'+todayS()+'"></div>'+
    '<div class="full" data-k="month"><label>เดือน</label><input type="month" name="month" value="'+todayS().slice(0,7)+'"></div>'+
    '<div data-k="yq"><label>ปี</label><select name="year">'+[y-1,y,y+1].map(v => '<option value="'+v+'"'+(v === y ? ' selected' : '')+'>'+(v+543)+'</option>').join('')+'</select></div>'+
    '<div data-k="q"><label>ไตรมาส</label><select name="quarter">'+[1,2,3,4].map(v => '<option value="'+v+'"'+(v === qq ? ' selected' : '')+'>Q'+v+'</option>').join('')+'</select></div>'+
    '<div data-k="custom"><label>ตั้งแต่</label><input type="date" name="from" value="'+y+'-01-01"></div><div data-k="custom"><label>ถึง</label><input type="date" name="to" value="'+todayS()+'"></div>'+
    '<p class="full sub">Excel ได้ไฟล์ .xlsx (บนมือถือจะขึ้นเมนูแชร์ให้บันทึก) ส่วน PDF จะเปิดหน้าพิมพ์ ให้เลือกบันทึกเป็น PDF บน iPhone กดแชร์ในหน้าพิมพ์แล้วบันทึกลงไฟล์</p>'+
    '<div class="full row"><button type="button" class="pri grow" data-a="xxlsx">Excel</button><button type="button" class="grow" data-a="xpdf">PDF</button><button type="button" class="ghost" data-a="close">ปิด</button></div></form>', el => {
      const f = el.querySelector('#f'), kind = f.elements.kind, sync = () => { const k = kind.value;
        f.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('hidden', !(x.dataset.k === k || (x.dataset.k === 'yq' && (k === 'quarter' || k === 'year')) || (x.dataset.k === 'q' && k === 'quarter')))); };
      kind.onchange = sync; sync();
    });
}
async function doExport(kind){
  const f = $('f'); if(!f) return;
  const R = buildReport(periodOf(f.elements.kind.value, f));
  if(kind === 'xlsx'){ const r = await deliver(excelFor(R), 'plan-'+R.pr.key+'.xlsx'); if(r === 'fail') toast('ส่งไฟล์ไม่ได้ในหน้านี้'); }
  else { closeSheet(); printReport(R); }
}

function iconSheet(i){
  const cur = S.acts[i]?.icon;
  sheet('<h2>เลือกไอคอน</h2><p class="sub">เลื่อนลงเพื่อดูหมวดอื่น</p>'+ICON_CATS.map(([t, list]) => '<section><h3 class="icat">'+esc(t)+'</h3><div class="pets">'+list.map(n => '<label><input type="radio" name="ic" value="'+n+'"'+(cur === n ? ' checked' : '')+' data-a="iconset" data-i="'+i+'">'+feImg(n)+'</label>').join('')+'</div></section>').join('')+
    '<button class="ghost wide" data-a="close" style="margin-top:12px">ปิด</button>', el => el.querySelector('input:checked')?.closest('label')?.scrollIntoView({block:'center'}));
}

/* ---------- ผู้ช่วย AI (Gemini, ใช้ key ของผู้ใช้) ---------- */
// รุ่น lite ตอบเร็วกว่ามาก (รุ่นเดียวกับช่องถามตอบในเว็บรายรับรายจ่าย)
const GEM_FAST = 'gemini-flash-lite-latest', GEM_FULL = 'gemini-flash-latest', GEM_WAIT = 15000;
// ค่าที่บันทึกก่อน v0.6.3 (ไม่มี v) เป็นรุ่นเริ่มต้นเดิม ให้ย้ายมารุ่นเร็ว ถ้าเลือกรุ่นเองหลังจากนั้นจะใช้ตามที่เลือก
const gemCfg = () => { try { const c = JSON.parse(localStorage.getItem('plan-gemini') || 'null'); return c && !c.v && c.model === GEM_FULL ? {...c, model:GEM_FAST} : c; } catch(e){ return null; } };
const GEM_BUSY = st => [429,500,503,504].includes(st);
const gemClean = t => t.replace(/\*\*|^#+\s*/gm, '').trim();
// รับคำตอบแบบสตรีม: onText ได้ข้อความสะสมทุกครั้งที่มีเพิ่ม ถ้าเงียบเกิน GEM_WAIT ถือว่ารุ่นนั้นไม่ว่าง (504)
async function geminiOnce(cfg, model, text, onText, signal){
  const ac = new AbortController(), stop = () => ac.abort();
  let timer, late = false, full = '', buf = '';
  const arm = () => { clearTimeout(timer); timer = setTimeout(() => { late = true; ac.abort(); }, GEM_WAIT); };
  const line = l => {
    if(!l.startsWith('data:')) return;
    const j = JSON.parse(l.slice(5));
    if(j.error){ const e = new Error(j.error.message || ''); e.status = j.error.code; throw e; }
    const add = (j.candidates?.[0]?.content?.parts || []).map(p => p.thought ? '' : p.text || '').join('');
    if(add){ full += add; onText?.(gemClean(full)); }
  };
  if(signal?.aborted) stop(); else signal?.addEventListener('abort', stop);
  arm();
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':streamGenerateContent?alt=sse', {method:'POST', signal:ac.signal,
      headers:{'Content-Type':'application/json', 'x-goog-api-key':cfg.key},
      body:JSON.stringify({systemInstruction:{parts:[{text:'คุณเป็นโค้ชส่วนตัวที่เป็นมิตร ตอบเป็นภาษาไทยสั้น ๆ ไม่เกิน 8 บรรทัด ใช้ข้อความธรรมดา ไม่ใช้ markdown อ้างตัวเลขจากข้อมูลที่ให้เท่านั้น แนะนำสิ่งที่ทำได้จริงในสัปดาห์หน้า และให้กำลังใจโดยไม่ตำหนิ'}]},
        contents:[{role:'user', parts:[{text}]}], generationConfig:{temperature:0.6}})});
    if(!r.ok){ const j = await r.json().catch(() => ({})), e = new Error('HTTP '+r.status+' '+(j.error?.message||'')); e.status = r.status; throw e; }
    const rd = r.body.getReader(), dec = new TextDecoder();
    for(;;){
      const {done, value} = await rd.read();
      arm();
      buf += done ? dec.decode() : dec.decode(value, {stream:true});
      const ls = buf.split(/\r?\n/); buf = done ? '' : ls.pop();
      ls.forEach(line);
      if(done) return gemClean(full);
    }
  }
  catch(e){ if(late){ const t = new Error('timeout'); t.status = 504; throw t; } throw e; }
  finally { clearTimeout(timer); signal?.removeEventListener('abort', stop); }
}
async function geminiCall(cfg, text, {onWait, onText, signal} = {}){
  const first = cfg.model || GEM_FAST, models = [...new Set([first, GEM_FAST, GEM_FULL])];
  let last;
  const attempt = async m => {
    try { return {text:await geminiOnce(cfg, m, text, onText, signal)}; }
    catch(e){ last = e; if(signal?.aborted || (!GEM_BUSY(e.status) && e.status !== 404)) throw e; return null; }
  };
  // รุ่นอื่นลองต่อได้ทันที ไม่ต้องหน่วงเวลา หน่วงเฉพาะตอนกลับมาลองรุ่นแรกซ้ำ
  let firstBusy = false;
  for(const [k, m] of models.entries()){
    if(k) onWait?.('Gemini คนใช้เยอะ กำลังลองรุ่นอื่น…');
    const ok = await attempt(m); if(ok) return ok.text;
    if(!k) firstBusy = GEM_BUSY(last.status) && last.message !== 'timeout';
  }
  if(firstBusy){ onWait?.('Gemini คนใช้เยอะ กำลังลองใหม่…'); await sleep(1200); const ok = await attempt(first); if(ok) return ok.text; }
  throw last;
}
function aiSummary(){
  const t = todayS(), y = +t.slice(0,4), mon = monday(new Date()), a = y+'-01-01', b = y+'-12-31';
  const weeks = [0,1,2,3].map(k => addDays(mon, -7*k));
  return {วันนี้:t, ด้าน:S.acts.map(x => ({ชื่อ:x.name, เป้าชั่วโมงต่อสัปดาห์:Math.round((+x.week||0)/6)/10, เป้าชั่วโมงทั้งปี:x.goalH, ชั่วโมงทั้งปีที่ทำแล้ว:Math.round(doneMin(x.id,a,b)/6)/10,
    นาทีที่ทำ_4สัปดาห์ล่าสุด:weeks.map(m => doneMin(x.id, ymd(m), ymd(addDays(m,6)))), เปอร์เซ็นต์ทำตามแผนทั้งปี:adherence(x.id,a,b).pct,
    รายไตรมาส:[1,2,3,4].map(q => { const i = qInfo(y, q, x); return {ไตรมาส:'Q'+q, เป้าหมายชิ้นงาน:i.o.ms||'', ชั่วโมงที่ทำ:Math.round(i.m/6)/10, เป้าชั่วโมง:Math.round(i.tg/6)/10, เปอร์เซ็นต์:i.p, สถานะ:i.st ? QST[i.st][0]+(i.manual ? '' : ' (แนะนำจาก %)') : '', หมายเหตุ:i.o.n||''}; })})),
    ทำต่อเนื่องกี่วัน:streak(), เหลือที่วางแผนไว้สัปดาห์นี้:inWeek(mon).filter(i => i.st === 'plan').length};
}
function aiCard(){
  if(!gemCfg()?.key) return '<div class="ai row">'+feImg('robot',' style="width:40px;height:40px"')+'<span class="grow sub">ผู้ช่วย AI ช่วยสรุปสัปดาห์และแนะนำการปรับแผนได้ (ฟรี ใช้ key Gemini ของคุณเอง)</span><button class="sm" data-a="goai">ตั้งค่า</button></div>';
  return '<div class="ai"><div class="row">'+feImg('robot',' style="width:40px;height:40px"')+'<b class="grow">ผู้ช่วย AI</b></div><div class="row" style="margin-top:8px">'+
    [['สรุปสัปดาห์นี้ให้หน่อย','สรุปสัปดาห์นี้'],['ควรปรับแผนสัปดาห์หน้ายังไง','ควรปรับแผนยังไง'],['ให้กำลังใจหน่อย','ให้กำลังใจ']].map(([q,l]) => '<button class="chip" data-a="ask" data-q="'+esc(q)+'">'+esc(l)+'</button>').join('')+
    '</div><div class="row" style="margin-top:8px"><input id="askin" class="grow" style="width:auto" placeholder="ถามอะไรก็ได้เกี่ยวกับแผน"><button data-a="ask">ถาม</button></div><div class="ans" id="askout"></div></div>';
}
let askAc = null; // ถามใหม่ = ยกเลิกคำถามเดิม
async function ask(qText){
  const cfg = gemCfg(), out = $('askout'); if(!cfg?.key || !out) return;
  const qq = (qText || $('askin')?.value || '').trim(); if(!qq) return;
  askAc?.abort(); const ac = askAc = new AbortController();
  out.textContent = 'กำลังคิด…';
  try {
    const show = w => { if(!ac.signal.aborted) out.textContent = w; };
    const ans = await geminiCall(cfg, 'ข้อมูลแผนของฉัน (JSON):\n'+JSON.stringify(aiSummary())+'\n\nคำถาม: '+qq, {onWait:show, onText:show, signal:ac.signal});
    if(ac.signal.aborted) return;
    out.textContent = ans || 'ไม่มีคำตอบ';
    // ถามสำเร็จ: ล้างช่องพิมพ์ (ถ้าไม่สำเร็จ ข้อความยังอยู่ให้กดถามใหม่ได้)
    const inp = $('askin'); if(inp && !qText && inp.value.trim() === qq) inp.value = '';
  }
  catch(e){ if(ac.signal.aborted) return; out.textContent = GEM_BUSY(e.status) ? 'ตอนนี้ Gemini มีคนใช้เยอะ ลองใหม่อีกสักครู่' : e.status === 400 || e.status === 403 ? 'API key ใช้ไม่ได้ ตรวจในหน้า ตั้งค่า' : 'ถามไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่'; }
}

/* ---------- สภาพอากาศ (Open-Meteo ฟรี ไม่ต้องใช้ key ข้อมูลไม่กี่ร้อยไบต์ เก็บไว้ 30 นาที) ---------- */
const WX = [[0,'☀️','แจ่มใส'],[2,'🌤️','มีเมฆบางส่วน'],[3,'☁️','เมฆมาก'],[48,'🌫️','หมอก'],[57,'🌦️','ฝนปรอย'],[67,'🌧️','ฝนตก'],[77,'🌨️','หิมะ'],[82,'🌧️','ฝนตก'],[86,'🌨️','หิมะ'],[99,'⛈️','ฝนฟ้าคะนอง']];
const wxOf = c => WX.find(([k]) => c <= k) || WX[WX.length-1];
let wxBusy = false;
function wxChip(){
  if(P.wxOff) return '';
  const w = P.wx;
  if(!P.geo) return '<button class="wx" data-a="wxgeo">🌤️ ดูอากาศ</button>';
  if(!w || Date.now() - w.at > 30*6e4) setTimeout(wxLoad, 0);
  if(!w) return '<span class="wx" id="wx">…</span>';
  const [, ic, txt] = wxOf(w.c);
  return '<button class="wx" id="wx" data-a="wxgeo" aria-label="สภาพอากาศ '+txt+' '+w.t+' องศา แตะเพื่ออัปเดต">'+(w.c <= 2 && !w.d ? '🌙' : ic)+' '+Math.round(w.t)+'° <small>'+txt+'</small></button>';
}
async function wxLoad(){
  if(wxBusy || !P.geo || !navigator.onLine) return; wxBusy = true;
  try {
    const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude='+P.geo[0]+'&longitude='+P.geo[1]+'&current=temperature_2m,weather_code,is_day,wind_speed_10m,wind_gusts_10m&timezone=auto');
    const j = await r.json(), c = j.current; if(!c) throw new Error('no data');
    P.wx = {t:c.temperature_2m, c:c.weather_code, d:c.is_day, w:c.wind_speed_10m, g:c.wind_gusts_10m, at:Date.now()}; savePrefs();
    if(tab === 'today' && !document.querySelector('.sheet-bg')){ const el = document.querySelector('.tline .wx'); if(el) el.outerHTML = wxChip(); }
  } catch(e){ console.error('weather', e); } finally { wxBusy = false; }
}
function wxGeo(){
  if(!navigator.geolocation){ toast('เครื่องนี้หาตำแหน่งไม่ได้'); return; }
  toast('กำลังหาตำแหน่ง…');
  navigator.geolocation.getCurrentPosition(p => {
    P.geo = [Math.round(p.coords.latitude*100)/100, Math.round(p.coords.longitude*100)/100]; P.wx = null; savePrefs(); document.querySelector('.toast')?.remove(); wxLoad();
  }, () => toast('ไม่ได้รับอนุญาตให้ใช้ตำแหน่ง ปิดการแสดงอากาศได้ในตั้งค่า > หน้าตา'), {enableHighAccuracy:false, timeout:15000, maximumAge:3*36e5});
}

/* วาดใหม่หลังแก้ตัวเลข โดยไม่ทิ้งช่องที่กำลังพิมพ์อยู่ */
function softRender(){ setTimeout(() => { const ae = document.activeElement, id = ae && app.contains(ae) && ae.id; render(); const n = id && $(id); if(n){ try { n.focus({preventScroll:true}); } catch(x){} } }, 0); }
/* ---------- เหตุการณ์ ---------- */
$('tabs').addEventListener('click', e => { const b = e.target.closest('button[data-tab]'); if(!b) return; tab = b.dataset.tab; render(); try { scrollTo(0,0); } catch(x){} });
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if(!b) return;
  const a = b.dataset.a, id = b.dataset.id, it = id ? S.items.find(x => x.id === id) : null;
  switch(a){
    case 'google': startGoogle(); break;
    case 'gogoogle': sessionStorage.setItem('loginNoted','1'); closeSheet(); startGoogle(); break;
    case 'relogin': P.mode = 'google'; savePrefs(); auth.login(false); break;
    case 'local': P.mode = 'local'; savePrefs(); render(); break;
    case 'signout': if(b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'กดอีกครั้งเพื่อออก'; break; } signOut(); break;
    case 'syncnow': sync(); break;
    case 'done': if(it) markDone(it); break;
    case 'skip': if(it){ it.st = 'skip'; it.am = 0; touch(it); save(); render(); } break;
    case 'replan': if(it){ it.st = 'plan'; it.am = 0; touch(it); save(); render(); } break;
    case 'edit': if(it) editItem(it); break;
    case 'new': editItem({a:S.acts[0]?.id, date:b.dataset.date || todayS(), t:nowHM(), m:30, st:tab === 'today' ? 'done' : 'plan', ex:tab === 'today'}); break;
    case 'delitem': keepUndo(); dropWhere(x => x.id === id); save(); closeSheet(); render(); toast('ลบแล้ว', true); break;
    case 'close': closeSheet(); break;
    case 'undo': doUndo(); break;
    case 'wprev': wk = addDays(wk,-7); render(); break;
    case 'wnext': wk = addDays(wk,7); render(); break;
    case 'wnow': wk = monday(new Date()); render(); break;
    case 'tplsheet': if(tab === 'today') wk = monday(new Date()); tplSheet(); break;
    case 'copyprev': {
      const prev = inWeek(addDays(wk,-7)).filter(i => !i.ex);
      if(!prev.length){ closeSheet(); toast('สัปดาห์ก่อนไม่มีรายการ'); break; }
      keepUndo(); const a0 = ymd(wk), b0 = ymd(addDays(wk,6));
      dropWhere(i => i.date >= a0 && i.date <= b0 && i.st === 'plan');
      for(const p of prev) S.items.push(touch({id:uid(), a:p.a, date:ymd(addDays(parse(p.date),7)), t:p.t, m:p.m, n:p.n, st:'plan', am:0}));
      closeSheet(); save(); render(); toast('คัดลอก '+prev.length+' รายการแล้ว', true); break; }
    case 'minday': {
      const ds = b.dataset.date || $('mdsel')?.value; if(!ds) break; closeSheet(); keepUndo(); const seen = new Set();
      for(const i of S.items) if(i.date === ds && i.st === 'plan' && act(i.a).min > 0 && !seen.has(i.a)){ seen.add(i.a); i.m = act(i.a).min; i.n = 'ขั้นต่ำวันหนัก'; i.keep = 1; touch(i); }
      dropWhere(i => i.date === ds && i.st === 'plan' && !i.keep);
      S.items.forEach(i => delete i.keep);
      for(const x of S.acts) if(x.min > 0 && !seen.has(x.id)) S.items.push(touch({id:uid(), a:x.id, date:ds, t:'12:00', m:x.min, n:'ขั้นต่ำวันหนัก', st:'plan', am:0}));
      save(); render(); toast('เหลือแค่ขั้นต่ำแล้ว', true); break; }
    case 'icssheet': icsSheet(); break;
    case 'weektools': weekTools(); break;
    case 'wxgeo': wxGeo(); break;
    case 'animset': animSheet(); break;
    case 'animpick': { const A = animP(); if(b.dataset.k === 'on') A.on = !A.on; else A[b.dataset.k] = b.dataset.v; savePrefs(); animSheet(); render(); break; }
    case 'goai': tab = 'set'; openSec.add('ai'); render(); setTimeout(() => document.querySelector('[data-sec="ai"]')?.scrollIntoView({block:'start'}), 0); break;
    case 'gostats': tab = 'stats'; render(); try { scrollTo(0,0); } catch(x){} break;
    case 'period': statPer = b.dataset.k; P.statPer = statPer; savePrefs(); render(); break;
    case 'pprev': statOff--; render(); break;
    case 'pnext': statOff++; render(); break;
    case 'icsopen': doIcs('open'); break;
    case 'icsshare': doIcs('share'); break;
    case 'icsdl': doIcs('dl'); break;
    case 'yprev': statYear--; render(); break;
    case 'ynext': statYear++; render(); break;
    case 'chart': chartAct = id; render(); break;
    case 'qprev': if(--statQ < 1){ statQ = 4; statYear--; } render(); break;
    case 'qnext': if(++statQ > 4){ statQ = 1; statYear++; } render(); break;
    case 'qst': { const o = qrGet(statYear, statQ, id); o.st = o.st === b.dataset.v ? '' : b.dataset.v; touch(o); save(); render(); break; }
    case 'goq': statQ = +b.dataset.q; statPer = 'quarter'; P.statPer = statPer; savePrefs(); render(); try { scrollTo(0,0); } catch(x){} break;
    case 'export': exportSheet(); break;
    case 'xxlsx': doExport('xlsx'); break;
    case 'xpdf': doExport('pdf'); break;
    case 'backupnow': backupNow(); break;
    case 'restoresheet': restoreSheet(); break;
    case 'restore': doRestore(id, b); break;
    case 'bshare': { const r = await deliver(new Blob([backupText()], {type:'application/json'}), 'plan-backup-'+todayS()+'.json'); if(r === 'shared' || r === 'download'){ P.lastExport = Date.now(); savePrefs(); toast('ส่งออกไฟล์สำรองแล้ว'); } else if(r === 'fail') toast('ส่งไฟล์ไม่ได้ในหน้านี้'); break; }
    case 'bimport': importSheet(); break;
    case 'doimport': doImport(); break;
    case 'settpl': setTpl = b.dataset.k; render(); break;
    case 'addtpl': { const k = 't'+uid(); S.tpl[k] = {name:'แม่แบบใหม่', rows:[]}; setTpl = k; cfgTouch(); save(); render(); break; }
    case 'deltpl': if(b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'ยืนยันลบ'; break; } delete S.tpl[setTpl]; setTpl = null; cfgTouch(); save(); render(); break;
    case 'addrow': S.tpl[setTpl].rows.push(R(0,'19:00',30,S.acts[0]?.id||'')); cfgTouch(); save(); render(); break;
    case 'delrow': S.tpl[setTpl].rows.splice(+b.dataset.i,1); cfgTouch(); save(); render(); break;
    case 'sorttpl': S.tpl[setTpl].rows.sort((p,q2) => p.s-q2.s || String(p.t).localeCompare(q2.t)); cfgTouch(); save(); render(); break;
    case 'addact': S.acts.push({id:'a'+uid(), name:'กิจกรรมใหม่', icon:'glowing-star', color:'#3a8ee6', week:60, goalH:50, goalN:0, min:0}); cfgTouch(); save(); render(); break;
    case 'delact': { const x = S.acts[+b.dataset.i]; if(!x) break; if(b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'ยืนยันลบ'; break; } S.acts.splice(+b.dataset.i,1); cfgTouch(); save(); render(); break; }
    case 'iconpick': iconSheet(+b.dataset.i); break;
    case 'iconset': { const x = S.acts[+b.dataset.i]; if(x && FE.has(b.value)){ x.icon = b.value; cfgTouch(); save(); closeSheet(); render(); } break; }
    case 'reset': if(b.dataset.sure !== '1'){ b.dataset.sure = '1'; b.textContent = 'กดอีกครั้งเพื่อยืนยัน'; b.classList.add('pri'); break; } replaceAll(fresh()); toast('ล้างข้อมูลแล้ว'); break;
    case 'gsave': { const key = $('gkey').value.trim(); if(key) localStorage.setItem('plan-gemini', JSON.stringify({key, model:$('gmodel').value.trim() || GEM_FAST, v:2})); else localStorage.removeItem('plan-gemini'); toast('บันทึกแล้ว'); render(); break; }
    case 'gclear': localStorage.removeItem('plan-gemini'); toast('เลิกใช้ Gemini แล้ว'); render(); break;
    case 'gtest': { const m = $('gmsg'); m.textContent = 'กำลังทดสอบ…'; try { await geminiCall({key:$('gkey').value.trim(), model:$('gmodel').value.trim()}, 'ตอบคำว่า พร้อม คำเดียว'); m.textContent = '✓ ใช้ได้'; } catch(x){ m.textContent = 'ใช้ไม่ได้: '+(x.status || 'เชื่อมต่อไม่ได้'); } break; }
    case 'ask': ask(b.dataset.q); break;
  }
});
document.addEventListener('keydown', e => { if(e.key === 'Enter' && e.target.id === 'askin'){ e.preventDefault(); ask(); } if(e.key === 'Escape') closeSheet(); });
document.addEventListener('change', e => {
  const el = e.target;
  if(el.id === 'themeSel'){ const v = el.value; try { v ? localStorage.setItem('theme', v) : localStorage.removeItem('theme'); } catch(x){} if(v) document.documentElement.dataset.theme = v; else delete document.documentElement.dataset.theme; return; }
  if(el.name === 'pet' && FE.has(el.value)){ S.pet = el.value; cfgTouch(); save(); return; }
  if(el.dataset.f === 'autobk'){ S.autoBk = el.checked; cfgTouch(); save(); toast(el.checked ? 'เปิดสำรองอัตโนมัติแล้ว' : 'ปิดสำรองอัตโนมัติแล้ว'); return; }
  if(el.dataset.f === 'wx'){ P.wxOff = !el.checked; savePrefs(); return; }
  if(el.dataset.f === 'alarm'){ S.alarm = clamp(+el.value||0, 0, 240); cfgTouch(); save(); return; }
  if(el.dataset.ai !== undefined){ const x = S.acts[+el.dataset.ai], k = el.dataset.k; if(!x) return; x[k] = k === 'week' ? Math.max(0, Math.round((+el.value||0)*60)) : k === 'goalH' ? Math.max(0, Math.round((+el.value||0)*10)/10) : ['goalN','min'].includes(k) ? Math.max(0,+el.value||0) : k === 'color' ? colorOk(el.value) : el.value; cfgTouch(); save(); if(tab === 'stats') softRender(); return; }
  if(el.dataset.ri !== undefined){ const r = S.tpl[setTpl]?.rows[+el.dataset.ri], k = el.dataset.k; if(!r) return; r[k] = (k === 's' || k === 'm') ? +el.value||0 : el.value; cfgTouch(); save(); return; }
  if(el.dataset.qr !== undefined){ const o = qrGet(statYear, statQ, el.dataset.qr), k = el.dataset.k; if(k === 'tg'){ o.tg = Math.max(0, Math.round((+el.value||0)*10)/10); touch(o); save(); softRender(); return; } if(k !== 'ms' && k !== 'n') return; o[k] = el.value.trim(); touch(o); save(); return; }
  if(el.dataset.yr !== undefined){ const o = yrGet(statYear), k = el.dataset.yr; if(k !== 'sum' && k !== 'next') return; o[k] = el.value.trim(); touch(o); save(); return; }
  if(el.dataset.tk === 'name' && S.tpl[setTpl]){ S.tpl[setTpl].name = el.value; cfgTouch(); save(); }
});
document.addEventListener('toggle', e => { const d = e.target; if(d.dataset?.sec){ d.open ? openSec.add(d.dataset.sec) : openSec.delete(d.dataset.sec); } }, true);
addEventListener('online', () => scheduleSync(500));
document.addEventListener('visibilitychange', () => { if(!document.hidden){ if(!document.querySelector('.sheet-bg') && !document.activeElement?.matches?.('input,textarea,select')) render(); scheduleSync(300); } });

/* ---------- เริ่ม ---------- */
function start(){
  load();
  const r = auth.consumeRedirect();
  if(r?.ok){ P.mode = 'google'; savePrefs(); needLogin = false; }
  else if(r?.error){
    if(/interaction_required|login_required|consent_required|account_selection_required/.test(r.error)) needLogin = true;
    else setTimeout(() => toast(r.error === 'access_denied' ? 'ยกเลิกการเข้าสู่ระบบ' : r.error === 'scope' ? 'ต้องอนุญาตสิทธิ์ไฟล์ของแอปใน Google Drive' : 'เข้าสู่ระบบไม่สำเร็จ'), 300);
  }
  // token อยู่ได้ราว 1 ชม. ตอนเปิดแอปลองต่ออายุแบบไม่ต้องกด ครั้งเดียวต่อการเปิด
  if(!r && P.mode === 'google' && !auth.token() && navigator.onLine && CFG.GOOGLE_CLIENT_ID && !inFrame && !sessionStorage.getItem('silentTried')){
    sessionStorage.setItem('silentTried','1'); auth.login(true); return;
  }
  render();
  try { navigator.storage?.persist?.(); } catch(e){}
  if(P.mode === 'google') scheduleSync(200);
  if('serviceWorker' in navigator && location.protocol === 'https:' && !inFrame){
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).then(reg => { document.addEventListener('visibilitychange', () => { if(!document.hidden) reg.update().catch(() => {}); }); }).catch(() => {});
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if(had && !reloading && !document.querySelector('.sheet-bg')){ reloading = true; location.reload(); } });
  }
}
window.__plan = {get S(){ return S; }, get P(){ return P; }, merge, sync, icsText, buildReport, excelFor, periodOf};
start();
})();

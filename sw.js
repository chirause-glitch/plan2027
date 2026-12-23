// เก็บไฟล์ของแอปไว้ในเครื่อง เพื่อให้เปิดได้แม้ไม่มีอินเทอร์เน็ต
// เมื่อแก้ไฟล์ของแอป ให้เปลี่ยนเลขเวอร์ชันตรงนี้ แอปจะโหลดของใหม่เอง
const CACHE = 'levelup-v13';
const CAL = 'levelup-cal'; // ไฟล์ปฏิทินที่แอปเพิ่งสร้าง (ดู openIcs ใน app.js)
const FILES = [
  "./",
  "./index.html",
  "./app.js",
  "./game.js",
  "./app.css",
  "./config.js",
  "./manifest.webmanifest",
  "./anim/boy-day.jpg",
  "./anim/boy-eve.jpg",
  "./anim/boy-night.jpg",
  "./anim/boy-run.webp",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png",
  "./icons/fe/alarm-clock.webp",
  "./icons/fe/artist-palette.webp",
  "./icons/fe/bar-chart.webp",
  "./icons/fe/bear.webp",
  "./icons/fe/bed.webp",
  "./icons/fe/books.webp",
  "./icons/fe/brain.webp",
  "./icons/fe/briefcase.webp",
  "./icons/fe/broccoli.webp",
  "./icons/fe/camera.webp",
  "./icons/fe/cat-face.webp",
  "./icons/fe/chart-increasing.webp",
  "./icons/fe/check-mark-button.webp",
  "./icons/fe/coin.webp",
  "./icons/fe/cow-face.webp",
  "./icons/fe/desktop-computer.webp",
  "./icons/fe/dog-face.webp",
  "./icons/fe/dolphin.webp",
  "./icons/fe/dumpling.webp",
  "./icons/fe/fire.webp",
  "./icons/fe/flexed-biceps.webp",
  "./icons/fe/fox.webp",
  "./icons/fe/frog.webp",
  "./icons/fe/glowing-star.webp",
  "./icons/fe/graduation-cap.webp",
  "./icons/fe/guitar.webp",
  "./icons/fe/hamster.webp",
  "./icons/fe/hatching-chick.webp",
  "./icons/fe/hot-beverage.webp",
  "./icons/fe/house.webp",
  "./icons/fe/hugging-face.webp",
  "./icons/fe/hundred-points.webp",
  "./icons/fe/koala.webp",
  "./icons/fe/laptop.webp",
  "./icons/fe/light-bulb.webp",
  "./icons/fe/lion.webp",
  "./icons/fe/memo.webp",
  "./icons/fe/money-bag.webp",
  "./icons/fe/monkey-face.webp",
  "./icons/fe/mouse-face.webp",
  "./icons/fe/musical-note.webp",
  "./icons/fe/open-book.webp",
  "./icons/fe/owl.webp",
  "./icons/fe/panda.webp",
  "./icons/fe/party-popper.webp",
  "./icons/fe/partying-face.webp",
  "./icons/fe/pencil.webp",
  "./icons/fe/penguin.webp",
  "./icons/fe/person-in-lotus-position.webp",
  "./icons/fe/person-lifting-weights.webp",
  "./icons/fe/person-running.webp",
  "./icons/fe/person-swimming.webp",
  "./icons/fe/pig-face.webp",
  "./icons/fe/potted-plant.webp",
  "./icons/fe/puzzle-piece.webp",
  "./icons/fe/rabbit-face.webp",
  "./icons/fe/red-apple.webp",
  "./icons/fe/red-envelope.webp",
  "./icons/fe/robot.webp",
  "./icons/fe/rocket.webp",
  "./icons/fe/running-shoe.webp",
  "./icons/fe/seedling.webp",
  "./icons/fe/sleeping-face.webp",
  "./icons/fe/smiling-face-with-sunglasses.webp",
  "./icons/fe/sparkles.webp",
  "./icons/fe/spiral-calendar.webp",
  "./icons/fe/star-struck.webp",
  "./icons/fe/tiger-face.webp",
  "./icons/fe/toolbox.webp",
  "./icons/fe/trophy.webp",
  "./icons/fe/turtle.webp",
  "./icons/fe/unicorn.webp",
  "./icons/fe/video-game.webp"
];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== CAL).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// ไฟล์ของแอป: ลองเน็ตก่อน ไม่มีเน็ตค่อยใช้ของที่เก็บไว้  ส่วน Google ไม่แตะ
self.addEventListener('message', e => { if (e.data === 'cal?' && e.ports[0]) e.ports[0].postMessage('cal'); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // ไฟล์ .ics ที่แอปเพิ่งสร้าง: ส่งให้ Safari เหมือนไฟล์จากเว็บจริง iPhone จึงเปิดหน้า "เพิ่มทั้งหมด" ของปฏิทินให้ทันที
  // วิดีโอแอนิเมชัน: ให้เบราว์เซอร์โหลดเอง (iPhone ขอวิดีโอเป็นช่วงๆ ซึ่งของที่เก็บไว้ในนี้ตอบให้ไม่ได้)
  if (/\.mp4$/.test(u.pathname)) return;
  if (/\/cal\/[^/]+\.ics$/.test(u.pathname)) {
    e.respondWith(caches.open(CAL).then(c => c.match(e.request, {ignoreSearch: true})).then(r => r ||
      new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><p style="font:18px sans-serif;padding:24px">ไฟล์ปฏิทินนี้หมดอายุแล้ว กลับไปที่แอปแล้วกด เพิ่มเข้าปฏิทิน อีกครั้ง</p><p style="padding:0 24px"><a href="../">กลับไปที่แอป</a></p>',
        {status: 404, headers: {'Content-Type': 'text/html; charset=utf-8'}})));
    return;
  }
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('./index.html'))));
});

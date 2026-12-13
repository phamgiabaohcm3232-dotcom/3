/* VÔ HẠN VỖ TAY - game.js (FIX: FPS, cắt rung, thể lực, cutscene Cô Hà, la bàn) */
'use strict';
const CHARACTERS = {
  lvl:  { name: 'Thầy Hiệu Trưởng LVL', img: 'lvl.png.jpg', fb: ['lvl.jpg', 'lvl.png'] },
  ddq:  { name: 'Thầy Phó Hiệu Trưởng ĐĐQ', img: 'quang.png', fb: ['quang.png.jpg', 'quang.jpg', 'ddq.png'] },
  VoThiThuHa: { name: 'Cô Võ Thị Thu Hà', img: '', fb: [] },
  quy:   { name: 'Quý',   img: 'quy.png.png',   fb: ['quy.png', 'quy.jpg'] },
  tinh:  { name: 'Tình',  img: 'tinh.png.png',  fb: ['tinh.png', 'tinh.jpg'] },
  nhien: { name: 'Nhiên', img: 'nhien.png.png', fb: ['nhien.png', 'nhien.jpg'] },
  thach: { name: 'Thạch', img: 'thach.png.png', fb: ['thach.png', 'thach.jpg'] },
  huan:  { name: 'Huấn',  img: 'huan.png.png',  fb: ['huan.png', 'huan.jpg'] },
  vu:    { name: 'Vũ',    img: 'vu.png.png',    fb: ['vu.png', 'vu.jpg'] }
};
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);

const SFB = { playTrap: ['playGunshot', 'playPickup'], playAlarm: ['playHakiBurst', 'playClap'], playBaton: ['playClap', 'playPickup'],
  playBlackout: ['playDomainExpansion', 'playHakiBurst'], playCaught: ['playMemeLaugh', 'playGunshot'], playWin: ['playTankRoar', 'playPickup'],
  playGhost: ['playDomainExpansion', 'playHakiBurst'], playDoor: ['playPickup'], playBoom: ['playDomainExpansion', 'playHakiBurst', 'playTankRoar'] };
function snd(n, ...a) {
  const e = typeof soundEngine !== 'undefined' ? soundEngine : null; if (!e) return;
  for (const k of [n, ...(SFB[n] || [])]) if (typeof e[k] === 'function') { try { e[k](...a); } catch (x) {} return; }
}

let renderer, scene, camera, flash, ambient, clk, started = false, over = false, win = false, T = 0;
let difficulty = 1, solids = [], interacts = [], bosses = [], ghosts = [], bots = [], traps = [], hides = [], lamps = [];
const keys = {};
const P = { pos: new THREE.Vector3(0, 1.7, 105), yaw: 0, pitch: 0, crouch: false, hidden: null, noise: 0, bob: 0, shake: 0,
  baton: 0, buff: 0, frozen: 0, exposed: 0, st: 100, tired: false };
const S = { code: false, breakers: [], lab: false, key: false, power: false, hold: 0, gateOpen: false, blackout: 0, clapT: 28, blackT: 75 };
const inv = { acid: false, key: false, fuse: false, med: false };
const notes = [];
const ORDER = [0, 2, 3, 1], BRN = ['Đỏ', 'Lam', 'Vàng', 'Lục'], BRC = [0xff2222, 0x2266ff, 0xffd22a, 0x22cc55];
let dlgQ = [], dlgDone = null, modalOpen = false, compDoor = null, msgT = 0;
let CAUGHT_CUT = null, END = null;

const MT = {};
function cv(f) { const c = document.createElement('canvas'); c.width = c.height = 128; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function spk(g, n, a, col) { for (let i = 0; i < n; i++) { g.fillStyle = col || ('rgba(0,0,0,' + Math.random() * a + ')'); g.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 1 + Math.random() * 3); } }
function stain(g, a) { for (let i = 0; i < 6; i++) { const x = Math.random() * 128, gr = g.createLinearGradient(x, 0, x, 128); gr.addColorStop(0, 'rgba(20,25,10,' + a + ')'); gr.addColorStop(1, 'rgba(20,25,10,0)'); g.fillStyle = gr; g.fillRect(x, 0, 4 + Math.random() * 8, 128); } }
const GEN = {
  brick: g => { g.fillStyle = '#3b2a26'; g.fillRect(0, 0, 128, 128); for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { g.fillStyle = 'hsl(' + (8 + Math.random() * 6) + ',' + (30 + Math.random() * 15) + '%,' + (24 + Math.random() * 10) + '%)'; g.fillRect(c * 32 + (r % 2 ? 16 : 0) + 1, r * 16 + 1, 30, 14); } spk(g, 250, .45); stain(g, .35); },
  wall: g => { g.fillStyle = '#8a8672'; g.fillRect(0, 0, 128, 128); spk(g, 300, .25); stain(g, .4); g.strokeStyle = 'rgba(30,30,20,.5)'; g.beginPath(); g.moveTo(90, 0); g.lineTo(80, 40); g.lineTo(95, 70); g.lineTo(85, 128); g.stroke(); g.fillStyle = '#4a5a3a'; g.fillRect(0, 100, 128, 28); },
  wood: g => { g.fillStyle = '#4a2f1b'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(' + (20 + Math.random() * 30) + ',10,0,.5)'; g.beginPath(); const x = Math.random() * 128; g.moveTo(x, 0); g.lineTo(x + rnd(-3, 3), 128); g.stroke(); } spk(g, 80, .4); },
  concrete: g => { g.fillStyle = '#5c5e5c'; g.fillRect(0, 0, 128, 128); spk(g, 500, .35); spk(g, 120, 0, 'rgba(255,255,255,.07)'); stain(g, .3); },
  metal: g => { g.fillStyle = '#3d444b'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 20; i++) { g.strokeStyle = 'rgba(200,210,220,.12)'; g.beginPath(); g.moveTo(0, Math.random() * 128); g.lineTo(128, Math.random() * 128); g.stroke(); } for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = '#222'; g.fillRect(i * 32 + 4, j * 32 + 4, 3, 3); } g.fillStyle = 'rgba(120,50,20,.35)'; g.fillRect(0, 110, 128, 18); },
  tile: g => { g.fillStyle = '#6e746c'; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#7d847a' : '#5d645c'; g.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } spk(g, 200, .3); },
  grass: g => { g.fillStyle = '#1f2f1a'; g.fillRect(0, 0, 128, 128); spk(g, 600, 0, 'rgba(60,90,40,.5)'); spk(g, 300, .5); },
  glass: g => { g.fillStyle = '#10161f'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(120,150,190,.25)'; g.fillRect(0, 0, 128, 40); g.fillStyle = '#222'; g.fillRect(62, 0, 4, 128); g.fillRect(0, 62, 128, 4); },
  dark: g => { g.fillStyle = '#16181a'; g.fillRect(0, 0, 128, 128); spk(g, 300, .5); },
  bark: g => { g.fillStyle = '#2b2018'; g.fillRect(0, 0, 128, 128); spk(g, 300, .6); },
  leaf: g => { g.fillStyle = '#17301a'; g.fillRect(0, 0, 128, 128); spk(g, 400, 0, 'rgba(40,90,40,.5)'); spk(g, 200, .5); }
};
function mat(k) {
  if (MT[k]) return MT[k];
  let m;
  if (k === 'glassLit') { m = new THREE.MeshLambertMaterial({ map: mat('glass').map, emissive: 0x4a3a14 }); }
  else if (k === 'lamp' || k === 'lampF') m = new THREE.MeshBasicMaterial({ color: 0xfff0b0 });
  else if (k === 'spike') m = new THREE.MeshLambertMaterial({ color: 0x9aa0a8, emissive: 0x330808 });
  else m = new THREE.MeshLambertMaterial({ map: cv(GEN[k]) });
  return MT[k] = m;
}
function box(x, y, z, w, h, d, m, o) {
  o = o || {}; const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, s = Math.max(w, d) / 5, t = Math.max(h, .6) / 5;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * s, uv.getY(i) * t);
  const me = new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m); me.position.set(x, y + h / 2, z); me.matrixAutoUpdate = false; me.updateMatrix(); scene.add(me);
  const a = { minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, minY: y, maxY: y + h, mesh: me };
  if (!o.ns) solids.push(a); return a;
}
function kill(s) { s.dead = true; s.mesh.visible = false; }
function wall(ax, f, a, b, gaps, m, h) {
  m = m || 'wall'; h = h || 4; const T2 = .4; gaps = (gaps || []).slice().sort((p, q) => p.c - q.c); let cur = a;
  const put = (s, e, y, hh) => { if (e - s < .05 || hh <= 0) return; const c = (s + e) / 2, l = e - s; ax === 'x' ? box(c, y, f, l, hh, T2, m) : box(f, y, c, T2, hh, l, m); };
  gaps.forEach(g => { put(cur, g.c - g.w / 2, 0, h); put(g.c - g.w / 2, g.c + g.w / 2, g.t, h - g.t); cur = g.c + g.w / 2; }); put(cur, b, 0, h);
}
const D = c => ({ c, w: 2.4, t: 2.6 }), V = c => ({ c, w: 1.4, t: 1.3 });

function wing(cx, cz, len, extN, extV) {
  const n = len / 10, x0 = cx - len / 2, x1 = cx + len / 2, zN = cz - 9, zS = cz + 9, R = [], dC = [], dS = [];
  for (let k = 0; k < n; k++) { dC.push(D(x0 + 10 * k + 5)); if (k % 3 === 1) dS.push(D(x0 + 10 * k + 5)); }
  wall('x', zN, x0, x1, (extN != null ? [D(extN)] : []).concat(extV != null ? [V(extV)] : []), 'brick'); wall('x', zS, x0, x1, dS, 'brick');
  wall('x', cz - 3, x0, x1, dC); wall('x', cz + 3, x0, x1, dC);
  wall('z', x0, zN, zS, [D(cz)], 'brick'); wall('z', x1, zN, zS, [D(cz)], 'brick');
  for (let k = 1; k < n; k++) { const x = x0 + 10 * k; wall('z', x, zN, cz - 3, k % 2 ? [V((zN + cz - 3) / 2)] : []); wall('z', x, cz + 3, zS, k % 2 ? [] : [V((cz + 3 + zS) / 2)]); }
  box(cx, -.1, cz, len, .1, 18, 'tile', { ns: 1 }); box(cx, 4, cz, len + 1, .4, 19, 'concrete', { ns: 1 });
  for (let k = 0; k < n; k++) {
    const rx = x0 + 10 * k + 5;
    [-1, 1].forEach(s => {
      const rz = cz + s * 6, back = cz + s * 9 - s * .5; R.push({ x: rx, z: rz, s, dz: cz + s * 3 });
      box(rx - 3.2, 0, rz + s * 1.6, 1.8, .9, .8, 'wood'); box(rx + 3.2, 0, rz + s * 1.6, 1.8, .9, .8, 'wood'); box(rx - 1, 0, rz + s * .2, 1.2, .8, .6, 'wood');
      box(rx, 1.2, back, 4, 1.2, .1, 'dark', { ns: 1 });
      if (R.length % 2) hides.push({ pos: new THREE.Vector3(rx + 3.2, .9, rz + s * 1.6) });
      box(rx, 1.6, cz + s * 9 + s * .25, 2, 1.2, .1, Math.random() < .3 ? 'glassLit' : 'glass', { ns: 1 });
    });
    box(rx, 3.6, cz, .9, .1, .4, k % 2 ? 'lampF' : 'lamp', { ns: 1 });
  }
  return { R, cz };
}
function lockDoor(room) { return box(room.x, 0, room.dz, 2.4, 2.6, .3, 'wood'); }
function hut(x, z, w, d, h) { const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
  wall('x', z0, x0, x1, [], 'brick', h); wall('z', x0, z0, z1, [], 'brick', h); wall('z', x1, z0, z1, [], 'brick', h); wall('x', z1, x0, x1, [D(x)], 'brick', h);
  box(x, -.1, z, w, .1, d, 'concrete', { ns: 1 }); box(x, h, z, w + 1, .5, d + 1, 'concrete', { ns: 1 }); }
function tunnel(ax, f, a, b) {
  const c = (a + b) / 2, l = Math.abs(b - a);
  if (ax === 'x') { box(c, 0, f - .9, l, 1.3, .2, 'concrete'); box(c, 0, f + .9, l, 1.3, .2, 'concrete'); box(c, 1.3, f, l, .3, 2, 'concrete'); }
  else { box(f - .9, 0, c, .2, 1.3, l, 'concrete'); box(f + .9, 0, c, .2, 1.3, l, 'concrete'); box(f, 1.3, c, 2, .3, l, 'concrete'); }
}
function item(x, z, label, act, y) { const it = { pos: new THREE.Vector3(x, y || 1.5, z), label, act }; interacts.push(it); return it; }
function say(t, s) { $('message').textContent = t; $('message').classList.add('show'); msgT = s || 4; }
function note(t) { if (notes.includes(t)) return; notes.push(t); const d = document.createElement('div'); d.textContent = '• ' + t; $('notesList').appendChild(d); say('Đã ghi vào sổ tay.'); snd('playPickup'); }

let WA, WB, WC, lockLab, lockElec, lockWare, gate;
function buildWorld() {
  const gm = mat('grass'); gm.map.repeat.set(50, 50);
  const gnd = new THREE.Mesh(new THREE.PlaneGeometry(270, 270).rotateX(-Math.PI / 2), gm); gnd.matrixAutoUpdate = false; scene.add(gnd);
  box(0, 0, 100, 4, .05, 40, 'concrete', { ns: 1 }); box(0, 0, 45, 4, .05, 40, 'concrete', { ns: 1 });
  WA = wing(-55, 70, 50, -55, -65); WB = wing(55, 70, 50, 55); WC = wing(0, 20, 80, null);
  [[-55, 61, -55, 29], [55, 61, 55, 29]].forEach(w => { box((w[0] + w[2]) / 2, 3.2, (w[1] + w[3]) / 2, 3, .25, Math.abs(w[1] - w[3]), 'metal', { ns: 1 }); for (let z = 30; z < 61; z += 6) { box(w[0] - 1.4, 0, z, .3, 3.2, .3, 'metal'); box(w[0] + 1.4, 0, z, .3, 3.2, .3, 'metal'); } });
  hut(95, -20, 10, 10, 22); box(95, 16, -14.7, 5, 5, .3, 'glassLit', { ns: 1 });
  wall('x', -87, -13, 13, [{ c: 0, w: 6, t: 4.5 }], 'concrete', 7); wall('x', -103, -13, 13, [], 'concrete', 7); wall('z', -13, -103, -87, [], 'concrete', 7); wall('z', 13, -103, -87, [], 'concrete', 7); box(0, 7, -95, 27, .5, 17, 'metal', { ns: 1 });
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; box(90 + Math.cos(a) * 16, 0, -90 + Math.sin(a) * 12, 4, 2 + (i % 3), 3, 'concrete'); }
  gate = box(0, 0, -128, 12, 5, .6, 'metal'); wall('x', -128, -130, -6, [], 'metal', 3); wall('x', -128, 6, 130, [], 'metal', 3);
  wall('x', 128, -130, 130, [], 'metal', 3); wall('z', -128, -130, 130, [], 'metal', 3); wall('z', 128, -130, 130, [], 'metal', 3);
  const trunk = new THREE.CylinderGeometry(.25, .35, 3, 6), cone = new THREE.ConeGeometry(1.8, 4.5, 6);
  for (let i = 0; i < 44; i++) { const e = i % 2, p = rnd(-122, 122), x = e ? (i % 4 < 2 ? -124 : 124) : p, z = e ? p : (i % 4 ? 124 : -120); if (Math.abs(x) < 10 && z < -100) continue;
    [[trunk, 'bark', 1.5], [cone, 'leaf', 5]].forEach(a => { const m = new THREE.Mesh(a[0], mat(a[1])); m.position.set(x, a[2], z); m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); }); solids.push({ minX: x - .4, maxX: x + .4, minZ: z - .4, maxZ: z + .4, minY: 0, maxY: 3, mesh: scene.children[scene.children.length - 1] }); }
  [[-60, 92], [-30, 92], [30, 92], [60, 92], [-45, 48], [45, 48], [0, 48], [0, -60]].forEach((p, i) => { box(p[0], 0, p[1], .2, 4.5, .2, 'metal'); const l = box(p[0], 4.5, p[1], .6, .3, .6, i % 3 === 0 ? 'lampF' : 'lamp', { ns: 1 }); lamps.push(l); });
  const lib = WC.R[0], elec = WC.R[13], lab = WA.R[6], med = WB.R[0], cls = WA.R[0], tea = WC.R[2], fuseR = WB.R[7];
  lockElec = lockDoor(elec); lockLab = lockDoor(lab); lockWare = box(0, 0, -87, 6, 4.5, .4, 'metal');
  item(lib.x, lib.z + lib.s * 2.6, 'Dùng máy tính thư viện', () => { if (S.code) say('Phòng cầu dao đã mở.'); else openComputer(); });
  item(lib.x + 3, lib.z + lib.s * 2.6, 'Tra sổ mượn sách', () => note('Sổ mượn sách: cầu chì dự phòng cất trong HẦM TRÚ ẨN giữa sân phía Tây. Lối vào là chuồng chó thấp — giữ C để bò vào.'));
  item(med.x + 3, med.z + med.s * 2.6, 'Lấy hộp sơ cứu', () => { if (inv.med) return; inv.med = true; note('[Hộp sơ cứu] Nhấn Q khi bị gai kẹt chân để thoát ngay, hoặc hồi đầy thể lực.'); });
  item(cls.x, cls.z + cls.s * 2.6, 'Đọc sổ trực ban', () => note('Sổ trực ban: cầu dao bật theo thứ tự ĐỎ → VÀNG → LỤC → LAM.'));
  item(med.x, med.z + med.s * 2.6, 'Đọc bảng tin phòng y tế', () => note('Bảng tin: khóa kho xe tăng là THÉP, chỉ axit phòng thí nghiệm ăn mòn được (ồn lắm!).'));
  item(tea.x, tea.z + tea.s * 2.6, 'Đọc ghi chú giám thị', () => note('Giám thị: hành lang có BẪY GAI, nhìn xuống sàn. Chui ngách thấp (C) để cắt đuôi hai thầy.'));
  item(95, -23, 'Đọc tờ lịch tháp đồng hồ', () => note('Chuông reo lúc 7h40 → mật mã máy tính: 3740.'), 1.2);
  item(lab.x, lab.z + lab.s * 2.4, 'Lấy lọ axit', () => { if (inv.acid || S.key) return; inv.acid = true; note('[Đã lấy lọ axit]'); noise(new THREE.Vector3(lab.x, 0, lab.z), 12); });
  item(0, -85, 'Rót axit vào khóa thép', () => { if (!inv.acid) return say('Bạn chưa có hóa chất phù hợp.'); inv.acid = false; kill(lockWare); snd('playBlackout'); alarm(new THREE.Vector3(0, 0, -85), 70, 'Khóa tan chảy, tiếng xèo xèo kéo hai thầy tới!'); });
  item(0, -99, 'Lấy chìa cổng', () => { if (!S.keyAvail || inv.key) return; inv.key = true; S.key = true; note('[Đã lấy chìa cổng]'); }, 1);
  S.keyAvail = true;
  for (let i = 0; i < 4; i++) { const bx = elec.x - 3 + i * 2; const m = new THREE.MeshLambertMaterial({ color: BRC[i], emissive: BRC[i] & 0x222222 }); box(bx, 1, elec.z + elec.s * 2.7, 1.2, 1.4, .3, m, { ns: 1 });
    item(bx, elec.z + elec.s * 2.2, 'Gạt cầu dao ' + BRN[i], () => pull(i, elec), 1.5); }
  item(95, -22, 'Giữ E: khởi động máy phát tháp', null, 1.3).hold = true;
  wall('x', 36, -69, -61, [], 'concrete', 2.2); wall('x', 44, -69, -61, [V(-65)], 'concrete', 2.2); wall('z', -61, 36, 44, [], 'concrete', 2.2); wall('z', -69, 36, 44, [V(40)], 'concrete', 2.2);
  box(-65, -.1, 40, 8, .1, 8, 'concrete', { ns: 1 }); box(-65, 2.2, 40, 9, .4, 9, 'concrete', { ns: 1 }); box(-65, 2, 40, 1, .1, .5, 'lampF', { ns: 1 });
  box(-69.3, 1.5, 40, .1, .5, 1.4, 'glassLit', { ns: 1 }); box(-65, 0, 37.2, 3, 1.1, .6, 'metal'); box(-67.5, 0, 42.5, 1.6, .9, 1, 'wood');
  tunnel('z', -65, 44.2, 60.8);
  item(-65, 38.4, 'Lấy cầu chì trên giá hầm', () => { if (inv.fuse) return; inv.fuse = true; note('[Đã lấy cầu chì] Hầm này Boss không chui vào được — nhưng bóng ma thì có.'); }, 1.2);
  [[-25, 20], [18, 20], [-55, 71], [62, 69], [-10, 45], [25, 60], [70, 100], [-70, 98], [95, 5], [0, -60]].forEach(p => {
    const g = new THREE.Group(); for (let i = 0; i < 7; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(.07, .5, 5), mat('spike')); c.position.set(rnd(-.5, .5), .25, rnd(-.5, .5)); g.add(c); }
    g.position.set(p[0], 0, p[1]); scene.add(g); traps.push({ x: p[0], z: p[1], g, on: true }); });
}
function pull(i, room) {
  S.breakers.push(i); snd('playPickup'); noise(new THREE.Vector3(room.x, 0, room.z), 14); const n = S.breakers.length - 1;
  if (S.breakers[n] !== ORDER[n]) { S.breakers = []; alarm(P.pos.clone(), 80, 'SAI THỨ TỰ! Còi báo động vang lên!'); }
  else if (S.breakers.length === 4) { S.lab = true; kill(lockLab); say('Điện chạy! Cửa phòng thí nghiệm đã mở.'); } else say('Đúng... ' + S.breakers.length + '/4');
}
function openComputer() { modalOpen = true; $('computerModal').classList.remove('hidden'); $('computerHint').textContent = 'Nhập mật mã 4 số (xem sổ tay).'; $('computerInput').value = ''; $('computerError').textContent = ''; document.exitPointerLock && document.exitPointerLock(); setTimeout(() => $('computerInput').focus(), 50); }
function submitComputerPassword() {
  if ($('computerInput').value.trim() === '3740') { S.code = true; kill(lockElec); say('Phòng cầu dao đã mở khóa.'); closeComputerModal(); }
  else { $('computerError').textContent = 'SAI MẬT MÃ!'; alarm(P.pos.clone(), 40, 'Máy tính rít lên cảnh báo!'); }
}
function closeComputerModal() { modalOpen = false; $('computerModal').classList.add('hidden'); $('computerInput').blur(); renderer && renderer.domElement.requestPointerLock && renderer.domElement.requestPointerLock(); }

function noise(pos, r) { bosses.forEach(b => { if (b.stun > 0 || b.state === 'chase') return; if (b.g.position.distanceTo(pos) < r * b.cfg.hear) { b.state = 'investigate'; b.target.set(pos.x, 0, pos.z); b.wait = 4; b.tout = 9; } }); }
function alarm(pos, r, msg) { P.exposed = 6; snd('playAlarm'); noise(pos, r); if (msg) say(msg); }
function human(col, skin, tie) {
  const g = new THREE.Group(), M = c => new THREE.MeshLambertMaterial({ color: c }), add = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, M(c)); m.position.set(x, y, z); g.add(m); return m; };
  add(new THREE.BoxGeometry(.6, .8, .32), col, 0, 1.3, 0); add(new THREE.BoxGeometry(.62, .1, .34), 0x111111, 0, 1.0, 0); add(new THREE.CylinderGeometry(.08, .09, .12, 6), skin, 0, 1.75, 0);
  g.head = add(new THREE.SphereGeometry(.22, 10, 8), skin, 0, 1.92, 0); add(new THREE.SphereGeometry(.235, 10, 6, 0, 6.3, 0, 1.5), 0x151515, 0, 1.96, -.02);
  if (tie) add(new THREE.BoxGeometry(.1, .5, .02), tie, 0, 1.38, .17);
  g.armL = add(new THREE.BoxGeometry(.16, .75, .16), col, -.4, 1.3, 0); g.armR = add(new THREE.BoxGeometry(.16, .75, .16), col, .4, 1.3, 0);
  add(new THREE.SphereGeometry(.09, 6, 5), skin, -.4, .88, 0); add(new THREE.SphereGeometry(.09, 6, 5), skin, .4, .88, 0);
  g.legL = add(new THREE.BoxGeometry(.22, .9, .22), 0x1a1a24, -.16, .45, 0); g.legR = add(new THREE.BoxGeometry(.22, .9, .22), 0x1a1a24, .16, .45, 0);
  add(new THREE.BoxGeometry(.24, .1, .34), 0x050505, -.16, .05, .05); add(new THREE.BoxGeometry(.24, .1, .34), 0x050505, .16, .05, .05); return g;
}
function loadFace(key, cb) { const c = CHARACTERS[key]; const list = [c.img].concat(c.fb).filter(Boolean); (function go(i) { if (i >= list.length) return; new THREE.TextureLoader().load(list[i], cb, undefined, () => go(i + 1)); })(0); }

function makeStudent(key, x, z, ry) {
  const g = human(0xdedede, 0xe0c090, key === 'nhien' ? 0x2288ff : 0x3366cc);
  g.scale.setScalar(0.95); g.position.set(x, 0, z); g.rotation.y = ry || 0;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), new THREE.MeshBasicMaterial({ color: 0x999999 }));
  face.position.set(0, 1.92, 0.23); g.add(face);
  loadFace(key, t => { face.material.map = t; face.material.color.set(0xffffff); face.material.needsUpdate = true; });
  scene.add(g);
  return { key, g, home: new THREE.Vector3(x, 0, z) };
}

function makeBoss(key, col, tie, x, z, cfg, route) {
  const g = human(col, 0xd8a888, tie); g.scale.setScalar(1.12); g.position.set(x, 0, z);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ color: 0x999999 })); face.position.set(0, 1.92, .23); g.add(face);
  loadFace(key, t => { face.material.map = t; face.material.color.set(0xffffff); face.material.needsUpdate = true; });
  const eye = new THREE.Mesh(new THREE.SphereGeometry(.05), new THREE.MeshBasicMaterial({ color: 0xff0000 })); eye.position.set(0, 2.25, .2); g.add(eye); scene.add(g);
  bosses.push({ key, g, cfg, route, ri: 0, state: 'patrol', target: new THREE.Vector3(x, 0, z), wait: 0, stun: 0, lose: 0, tout: 0, stuck: 0, seen: false, losT: 0 });
}
const V3 = (x, z) => new THREE.Vector3(x, 0, z);
function los(a, b) {
  const d = a.distanceTo(b), n = Math.ceil(d / 1.5);
  for (let i = 1; i < n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n;
    for (const s of solids) if (!s.dead && x > s.minX && x < s.maxX && z > s.minZ && z < s.maxZ && s.minY < 1.5 && s.maxY > 1.5) return false; }
  return true;
}
function collide(p, r, top) {
  for (const s of solids) {
    if (s.dead || s.minY >= top || s.maxY <= .2) continue;
    if (p.x > s.minX - r && p.x < s.maxX + r && p.z > s.minZ - r && p.z < s.maxZ + r) {
      const l = p.x - (s.minX - r), rr = s.maxX + r - p.x, t = p.z - (s.minZ - r), b = s.maxZ + r - p.z, m = Math.min(l, rr, t, b);
      if (m === l) p.x = s.minX - r; else if (m === rr) p.x = s.maxX + r; else if (m === t) p.z = s.minZ - r; else p.z = s.maxZ + r;
    }
  }
}
function moveTo(o, tg, sp, dt, r, top) {
  const dx = tg.x - o.position.x, dz = tg.z - o.position.z, d = Math.hypot(dx, dz); if (d < .4) { o.moved = 1; return true; }
  const ox = o.position.x, oz = o.position.z; o.position.x += dx / d * sp * dt; collide(o.position, r, top); o.position.z += dz / d * sp * dt; collide(o.position, r, top);
  o.moved = Math.hypot(o.position.x - ox, o.position.z - oz) / (sp * dt + 1e-6); o.rotation.y = Math.atan2(dx, dz); return false;
}
function updBoss(b, dt) {
  const g = b.g, c = b.cfg, gp = g.position, pp = V3(P.pos.x, P.pos.z);
  if (b.stun > 0) { b.stun -= dt; g.rotation.z = Math.sin(T * 40) * .12; return; } g.rotation.z = 0;
  b.losT -= dt; const dist = gp.distanceTo(pp);
  if (b.losT <= 0) { b.losT = .15; const fwd = V3(Math.sin(g.rotation.y), Math.cos(g.rotation.y)); b.seen = !P.hidden && dist < c.sight * (P.crouch ? .6 : 1) * (S.blackout > 0 ? 1.25 : 1) && fwd.dot(pp.clone().sub(gp).normalize()) > c.fov && los(new THREE.Vector3(gp.x, 1.5, gp.z), P.pos); }
  if (b.seen) { b.state = 'chase'; b.lose = c.memory; }
  else if (b.state === 'chase') { b.lose -= dt; b.target.copy(pp); if (b.lose <= 0) { b.state = 'investigate'; b.wait = 3; b.tout = 8; } }
  if (b.state !== 'chase' && !P.hidden && dist < P.noise * c.hear) { b.state = 'investigate'; b.target.copy(pp); b.wait = 3; b.tout = 9; }
  if (b.state !== 'chase' && P.exposed > 0 && (b.exT = (b.exT || 0) - dt) <= 0) { b.exT = 1.2; b.state = 'investigate'; b.target.copy(pp); b.wait = 3; b.tout = 9; }
  const sp = (P.buff > 0 ? 1.4 : 1) * (S.blackout > 0 ? 1.2 : 1) * difficulty;
  if (b.state === 'chase') {
    moveTo(g, pp, c.run * sp, dt, .6, 2.3); if (g.moved < .3) b.stuck += dt; else b.stuck = 0;
    if (b.stuck > 1.6) { b.state = 'investigate'; b.target.copy(pp); b.wait = 3; b.tout = 6; b.stuck = 0; b.seen = false; say('Bạn đã cắt đuôi được ' + CHARACTERS[b.key].name + '!', 3); }
    if (dist < 1.6 && !P.hidden) caught(b); else if (dist < 2.2 && P.hidden) { P.hidden = null; caught(b); }
  } else if (b.state === 'investigate') {
    b.tout -= dt; const arr = moveTo(g, b.target, c.walk * 1.4 * sp, dt, .6, 2.3);
    if (arr) { b.wait -= dt; g.rotation.y += dt * 1.5; } if (b.wait <= 0 || b.tout <= 0) { b.state = 'patrol'; }
  } else {
    if (b.wait > 0) { b.wait -= dt; g.rotation.y += dt * .8; }
    else { const arr = moveTo(g, b.route[b.ri], c.walk * sp, dt, .6, 2.3); if (g.moved < .3) b.stuck += dt; else b.stuck = 0;
      if (arr || b.stuck > 1.2) { b.ri = (b.ri + 1) % b.route.length; b.wait = arr ? c.pause : 0; b.stuck = 0; } }
  }
  const sw = Math.sin(T * (b.state === 'chase' ? 11 : 6)) * .6; g.legL.rotation.x = sw; g.legR.rotation.x = -sw; g.armL.rotation.x = -sw * .8; g.armR.rotation.x = sw * .8;
}
function caught(b) { if (over) return; startCaughtCutscene(b); }
function endScreen(ok, t, s) { win = ok; $('endTitle').textContent = t; $('endText').textContent = s; $('endScreen').classList.remove('hidden'); $('hud').classList.add('hidden'); }

function makeBot(type, route) {
  const g = human(0x3a4048, 0x999999, 0xff3030); g.scale.setScalar(.95); const lamp = new THREE.Mesh(new THREE.SphereGeometry(.1), new THREE.MeshBasicMaterial({ color: 0xff3030 })); lamp.position.set(0, 2.3, 0); g.add(lamp);
  if (type === 'sensor') { g.scale.setScalar(.01); const s = new THREE.Mesh(new THREE.OctahedronGeometry(.3), new THREE.MeshBasicMaterial({ color: 0x40ffd0 })); s.position.set(route[0].x, 2.6, route[0].z); scene.add(s); bots.push({ type, g: s, pos: route[0], cd: 0 }); return; }
  g.position.set(route[0].x, 0, route[0].z); scene.add(g); bots.push({ type, g, route, ri: 0, cd: 0, pause: 0, losT: 0 });
}
function updBot(b, dt) {
  b.cd -= dt; const gp = b.g.position;
  if (b.type === 'sensor') { b.g.rotation.y += dt * 2; if (b.cd <= 0 && !P.hidden && P.noise > 8 && Math.hypot(gp.x - P.pos.x, gp.z - P.pos.z) < 12) { b.cd = 9; alarm(P.pos.clone(), 70, 'Cảm biến tiếng động phát hiện bạn!'); } return; }
  if (b.pause > 0) { b.pause -= dt; return; }
  const arr = moveTo(b.g, b.route[b.ri], 2.2, dt, .4, 2); if (arr) b.ri = (b.ri + 1) % b.route.length;
  const sw = Math.sin(T * 7) * .5; b.g.legL.rotation.x = sw; b.g.legR.rotation.x = -sw;
  const d = Math.hypot(gp.x - P.pos.x, gp.z - P.pos.z);
  if (b.cd <= 0 && !P.hidden && d < 11) {
    const fwd = V3(Math.sin(b.g.rotation.y), Math.cos(b.g.rotation.y));
    const dx = P.pos.x - gp.x, dz = P.pos.z - gp.z;
    if (fwd.dot(V3(dx, dz).normalize()) > .5) {
      b.losT -= dt;
      if (b.losT <= 0) {
        b.losT = 0.25; // Throttle raycast
        if (los(new THREE.Vector3(gp.x, 1.5, gp.z), P.pos)) { b.cd = 10; b.pause = 3; alarm(P.pos.clone(), 75, 'Bot bảo vệ hú còi — bạn bị lộ vị trí!'); }
      }
    }
  }
}

function makeGhost() { const m = new THREE.Mesh(new THREE.SphereGeometry(.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0x99ffee, transparent: true, opacity: .4 })); m.position.set(rnd(-115, 115), 2.5, rnd(-115, 115)); scene.add(m); ghosts.push({ m, t: m.position.clone(), att: 0, off: 0 }); }
function updGhost(gh, dt) {
  const m = gh.m; if (gh.off > 0) { gh.off -= dt; m.material.opacity = .08; return; } m.material.opacity = .4;
  if (gh.att > 0) { gh.att -= dt; m.position.set(P.pos.x, P.pos.y + .2, P.pos.z - .6); P.buff = 8; P.exposed = Math.max(P.exposed, 2);
    ambient.intensity = .1 + Math.random() * .6; if (gh.att <= 0) { gh.off = 8; m.position.y = 2.5; } return; }
  const dx = P.pos.x - m.position.x, dy = P.pos.y - m.position.y, dz = P.pos.z - m.position.z;
  const d = Math.hypot(dx, dy, dz);
  if (d < 14 && !P.hidden) { 
    const sp = 3 * dt * difficulty;
    m.position.x += dx / d * sp;
    m.position.y += dy / d * sp;
    m.position.z += dz / d * sp;
    if (d < 1.6) { gh.att = 2; snd('playGhost'); say('Bóng ma bám lên người! Hai thầy sắp tới!', 3); } 
  }
  else { 
    if (m.position.distanceTo(gh.t) < 1) gh.t.set(rnd(-115, 115), 2.5 + Math.sin(T) * .3, rnd(-115, 115)); 
    const tdx = gh.t.x - m.position.x, tdy = gh.t.y - m.position.y, tdz = gh.t.z - m.position.z;
    const td = Math.hypot(tdx, tdy, tdz);
    if (td > 0) {
      const sp = 2 * dt;
      m.position.x += tdx / td * sp;
      m.position.y += tdy / td * sp;
      m.position.z += tdz / td * sp;
    }
  }
}

function nearest() { let best = null, bd = 2.8; for (const i of interacts) { if (i.dead) continue; const d = i.pos.distanceTo(P.pos); if (d < bd) { bd = d; best = i; } } return best; }
function nearHide() { return hides.find(h => h.pos.distanceTo(P.pos) < 2.4); }
function interact() {
  if (dlgQ.length || P.frozen > 0 || modalOpen) return;
  if (P.hidden) { P.pos.copy(P.hidden.out); P.hidden = null; return; }
  const it = nearest(); if (it) { if (!it.hold) it.act(); return; }
  const h = nearHide(); if (h) { h.out = P.pos.clone(); P.hidden = h; P.pos.set(h.pos.x, .9, h.pos.z); say('Đang ẩn nấp. Nhấn E để ra.', 3); }
}
function useBaton() {
  if (P.baton > 0 || P.frozen > 0 || dlgQ.length) return; let hit = false; const dir = V3(-Math.sin(P.yaw), -Math.cos(P.yaw));
  bosses.forEach(b => { const d = V3(b.g.position.x - P.pos.x, b.g.position.z - P.pos.z); if (d.length() < 4 && d.normalize().dot(dir) > .5) { b.stun = 10; b.state = 'patrol'; hit = true; } });
  snd('playBaton'); noise(P.pos, 22); $('flashOverlay').classList.add('on'); setTimeout(() => $('flashOverlay').classList.remove('on'), 120);
  if (hit) { P.baton = 30; say('Boss bị choáng 10 giây!'); } else { P.baton = 3; say('Trượt! Tia điện đã lộ vị trí.'); }
}
function useMed() {
  if (!inv.med || dlgQ.length || over) return; inv.med = false;
  if (P.frozen > 0) { P.frozen = .5; say('Băng bó xong — thoát bẫy gai!'); } else { P.st = 100; P.tired = false; say('Đã hồi đầy thể lực.'); }
}
function updPlayer(dt) {
  if (P.hidden) { P.noise = 0; return; }
  const frozen = P.frozen > 0; if (frozen) P.frozen -= dt;
  const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), moving = !frozen && (f || s);
  if (P.st < 5) P.tired = true; if (P.st > 30) P.tired = false;
  const run = keys.ShiftLeft && !P.crouch && !P.tired && moving, sp = P.crouch ? 2 : run ? 7.5 : 4, top = P.crouch ? 1.15 : 1.85;
  if (moving) { const mx = -Math.sin(P.yaw) * f + Math.cos(P.yaw) * s, mz = -Math.cos(P.yaw) * f - Math.sin(P.yaw) * s, l = Math.hypot(mx, mz);
    P.pos.x += mx / l * sp * dt; collide(P.pos, .35, top); P.pos.z += mz / l * sp * dt; collide(P.pos, .35, top); P.bob += dt * sp * 1.6; }
  
  // FIX: Giảm tiêu hao thể lực
  P.st = Math.max(0, Math.min(100, P.st + (run ? -8 : 20) * dt)); 
  P.noise = !moving ? 0 : P.crouch ? 4 : run ? 32 : 14; if (P.exposed > 0) P.noise = Math.max(P.noise, 30);
  P.pos.y += ((P.crouch ? 1 : 1.7) - P.pos.y) * .2;
  if (!frozen) for (const t of traps) if (t.on && Math.hypot(t.x - P.pos.x, t.z - P.pos.z) < .8) { t.on = false; t.g.children.forEach(c => c.material = new THREE.MeshLambertMaterial({ color: 0x551111 })); P.frozen = 5; snd('playTrap'); alarm(P.pos.clone(), 90, 'DẪM PHẢI BẪY GAI! Đứng khựng 5 giây và bị lộ vị trí!'); }
  const it = nearest();
  if (it && it.hold && keys.KeyE && !frozen) {
    if (!inv.fuse) { say('Máy phát thiếu CẦU CHÌ.', 2); }
    else if (!S.power) { S.hold += dt; P.noise = 45; if (Math.floor(S.hold * 2) !== Math.floor((S.hold - dt) * 2)) { snd('playBaton'); noise(it.pos, 60); P.exposed = 2; } if (S.hold >= 8) { S.power = true; it.dead = true; say('Máy phát chạy! Cổng sắp mở — hãy cầm chìa chạy ra cổng!'); } }
  } else if (!keys.KeyE) S.hold = Math.max(0, S.hold - dt);
  if (S.power && S.key && !S.gateOpen) { S.gateOpen = true; kill(gate); say('CỔNG ĐÃ MỞ! CHẠY!', 5); }
  if (P.pos.z < -124 && S.gateOpen && !over) { over = true; document.exitPointerLock && document.exitPointerLock(); startEnding(); }
}
function objective() {
  return !S.code ? 'Tìm mật mã ở tháp đồng hồ → dùng máy tính thư viện' : !S.lab ? 'Bật cầu dao đúng thứ tự (đọc sổ trực ban)' : !inv.acid && !S.key ? 'Lấy axit trong phòng thí nghiệm' :
    !S.key ? 'Phá khóa thép nhà kho bằng axit, lấy chìa' : !inv.fuse ? 'Tìm cầu chì (tra sổ ở thư viện → hầm trú ẩn, bò chuồng chó bằng C)' : !S.power ? 'Giữ E ở máy phát trong tháp đồng hồ' : 'Chạy ra cổng phía Bắc!';
}

function events(dt) {
  S.clapT -= dt; S.blackT -= dt; if (S.blackout > 0) S.blackout -= dt;
  if (S.clapT <= 0) { S.clapT = rnd(75, 110); const r = [...WA.R, ...WB.R, ...WC.R][Math.floor(Math.random() * 40)]; snd('playClap'); say('👏 TIẾNG VỖ TAY vang lên đâu đó trong trường…', 4); bosses.forEach(b => { if (b.state !== 'chase') { b.state = 'investigate'; b.target.set(r.x, 0, r.z); b.wait = 5; b.tout = 14; } }); }
  if (S.blackT <= 0) { S.blackT = rnd(110, 150); S.blackout = 8; snd('playBlackout'); say('MẤT ĐIỆN! Hai thầy nhìn rõ hơn trong bóng tối.', 4); }
}

function dialog(lines, done) { dlgQ = lines.slice(); dlgDone = done; $('cutscene').classList.remove('hidden'); nextLine(); }
function nextLine() {
  if (!dlgQ.length) { $('cutscene').classList.add('hidden'); const d = dlgDone; dlgDone = null; d && d(); return; }
  const l = dlgQ.shift(); $('dialogName').textContent = l[0]; $('dialogText').textContent = l[1];
  if (typeof l[2] === 'function') { try { l[2](); } catch (e) { console.warn('cutscene action', e); } }
}

function hud(dt) {
  if (msgT > 0 && (msgT -= dt) <= 0) $('message').classList.remove('show');
  $('staminaBar').style.width = P.st + '%'; $('noiseBar').style.width = Math.min(100, P.noise * 2.2) + '%';
  const sw = (id, on) => $(id).classList.toggle('off', !on); sw('stHidden', !!P.hidden); sw('stTrap', P.frozen > 0); sw('stExposed', P.exposed > 0); sw('stCrouch', P.crouch && !P.hidden); $('trapTimer').textContent = Math.ceil(P.frozen);
  $('objective').textContent = objective();
  const it = nearest(), h = nearHide(); $('prompt').textContent = P.hidden ? '' : it ? '[E] ' + it.label : h ? '[E] Ẩn nấp' : '';
  $('batonBar').style.width = (100 - P.baton / 30 * 100) + '%'; $('batonText').textContent = P.baton > 0 ? 'HỒI CHIÊU ' + Math.ceil(P.baton) + 's' : 'SẴN SÀNG'; $('batonText').classList.toggle('cd', P.baton > 0);
  [['acid', '🧪'], ['key', '🗝️'], ['fuse', '🔌'], ['med', '🩹']].forEach((a, i) => { $('slot' + i).textContent = inv[a[0]] ? a[1] : ''; $('slot' + i).classList.toggle('filled', inv[a[0]]); });
  
  // FIX: Chỉ hiện viền đỏ khi bị bẫy hoặc bị lộ, KHÔNG hiện khi bot lại gần
  $('vignette').classList.toggle('danger', P.frozen > 0 || P.exposed > 0);

  // FIX: Compass
  let targetPos = null;
  if (!S.code) targetPos = new THREE.Vector3(0, 0, 20); // Thư viện
  else if (!S.lab) targetPos = new THREE.Vector3(0, 0, 20); // Cầu dao
  else if (!inv.acid) targetPos = new THREE.Vector3(-55, 0, 70); // PTN
  else if (!S.key) targetPos = new THREE.Vector3(0, 0, -90); // Kho
  else if (!inv.fuse) targetPos = new THREE.Vector3(-65, 0, 40); // Hầm
  else if (!S.power) targetPos = new THREE.Vector3(95, 0, -20); // Tháp
  else targetPos = new THREE.Vector3(0, 0, -128); // Cổng

  if (targetPos && $('compassArrow')) {
    const dx = targetPos.x - P.pos.x, dz = targetPos.z - P.pos.z;
    const angle = Math.atan2(dx, dz);
    const arrowAngle = angle - P.yaw - Math.PI;
    $('compassArrow').style.transform = `rotate(${arrowAngle}rad)`;
  }
}

function init() {
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' }); 
  // FIX: Hạ pixel ratio để tăng FPS
  renderer.setPixelRatio(1); 
  renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = false; document.body.appendChild(renderer.domElement);
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x05070b); scene.fog = new THREE.FogExp2(0x05070b, .026);
  camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, .1, 170); camera.rotation.order = 'YXZ'; scene.add(camera);
  ambient = new THREE.HemisphereLight(0x7080b0, 0x151008, .75); scene.add(ambient); const moon = new THREE.DirectionalLight(0x8090ff, .35); moon.position.set(40, 100, 30); scene.add(moon);
  flash = new THREE.SpotLight(0xfff0c8, 1.3, 40, .5, .55); flash.position.set(.2, -.1, 0); flash.target.position.set(0, 0, -5); camera.add(flash, flash.target);
  const bt = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, .5), new THREE.MeshBasicMaterial({ color: 0x44aaff })); bt.position.set(.3, -.25, -.6); camera.add(bt);
  buildWorld();
  makeBoss('lvl', 0x20233a, 0xaa1111, -45, 20, { sight: 28, fov: .75, hear: 1.7, walk: 3, run: 6.3, pause: 1.5, memory: 5 },
    [V3(-45, 20), V3(0, 20), V3(45, 20), V3(45, 45), V3(25, 45), V3(25, 70), V3(55, 70), V3(85, 70), V3(85, 100), V3(0, 105), V3(-85, 100), V3(-85, 70), V3(-55, 70), V3(-25, 70), V3(-25, 45), V3(-45, 45)]);
  makeBoss('ddq', 0x3a1f1f, 0x222222, 60, 100, { sight: 52, fov: .35, hear: .6, walk: 3.6, run: 5.6, pause: .4, memory: 8 },
    [V3(60, 100), V3(115, 100), V3(115, -50), V3(60, -55), V3(0, -60), V3(-60, -55), V3(-115, -50), V3(-115, 100), V3(-60, 100)]);
  makeBot('guard', [V3(-35, 20), V3(35, 20), V3(35, 5), V3(-35, 5)]);
  makeBot('guard', [V3(-77, 70), V3(-33, 70), V3(-33, 80), V3(-77, 80)]);
  makeBot('guard', [V3(33, 70), V3(77, 70), V3(77, 60), V3(33, 60)]);
  makeBot('guard', [V3(-20, 100), V3(20, 100), V3(20, 60), V3(-20, 60)]);
  makeBot('guard', [V3(95, 5), V3(95, -30), V3(75, -30), V3(75, 5)]);
  [[-75, 14], [0, 26], [55, 64], [-55, 76], [95, -17]].forEach(p => makeBot('sensor', [V3(p[0], p[1])]));
  for (let i = 0; i < 7; i++) makeGhost();
  window.STUDENTS = {};
  ['quy','tinh','nhien','thach','huan','vu'].forEach((k, i) => {
    window.STUDENTS[k] = makeStudent(k, -15 + i * 6, 108, Math.PI);
    window.STUDENTS[k].g.visible = false;
  });
  addEventListener('keydown', e => {
    if (document.activeElement && document.activeElement.tagName === 'INPUT') { if (e.code === 'Enter') submitComputerPassword(); return; }
    keys[e.code] = true;
    if (e.code === 'KeyC' && !e.repeat) P.crouch = !P.crouch;
    if (e.code === 'Space' && dlgQ.length !== undefined && !$('cutscene').classList.contains('hidden')) nextLine();
    if (e.code === 'KeyE') interact();
    if (e.code === 'KeyQ') useMed();
    if (e.code === 'Tab') { e.preventDefault(); $('notebook').classList.toggle('collapsed'); }
  });
  addEventListener('keyup', e => keys[e.code] = false);
  addEventListener('mousemove', e => { if (document.pointerLockElement) { P.yaw -= e.movementX * .0022; P.pitch = Math.max(-1.4, Math.min(1.4, P.pitch - e.movementY * .0022)); } });
  renderer.domElement.addEventListener('click', () => { if (!over && !modalOpen) renderer.domElement.requestPointerLock(); });
  renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
  renderer.domElement.addEventListener('mousedown', e => {
    if (e.button === 2 && !over && !modalOpen && !dlgQ.length) { e.preventDefault(); useBaton(); }
  });
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  clk = new THREE.Clock(); loop();
}
function loop() {
  requestAnimationFrame(loop); const dt = Math.min(clk.getDelta(), .05); T += dt;
  const paused = over || modalOpen || !$('cutscene').classList.contains('hidden');
  if (!paused) {
    updPlayer(dt); bosses.forEach(b => updBoss(b, dt)); bots.forEach(b => updBot(b, dt)); ghosts.forEach(g => updGhost(g, dt)); events(dt);
    P.baton = Math.max(0, P.baton - dt); P.buff = Math.max(0, P.buff - dt); P.exposed = Math.max(0, P.exposed - dt); P.shake = Math.max(0, P.shake - dt * 1.5);
    const near = Math.min(...bosses.map(b => b.g.position.distanceTo(P.pos))), tgt = S.blackout > 0 ? .08 : near < 18 ? .25 + Math.random() * .5 : .75;
    ambient.intensity += (tgt - ambient.intensity) * .2; hud(dt);
    const fl = Math.random() < .08 || S.blackout > 0 && Math.random() < .3; MT.lampF.color.set(fl ? 0x332a10 : 0xfff0b0); MT.lamp.color.set(S.blackout > 0 ? 0x221a08 : 0xfff0b0);
  }
  if (END) updEnding(dt);
  else if (CAUGHT_CUT) updCaughtCutscene(dt);
  else { 
    // FIX: Bỏ hoàn toàn camera shake khi bot gần
    const bob = Math.sin(P.bob) * .04;
    camera.position.set(P.pos.x, P.pos.y + bob, P.pos.z); 
    camera.rotation.set(P.pitch, P.yaw, 0); 
  }
  renderer.render(scene, camera);
}

function label(txt) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#ff5a3a'; g.font = 'bold 32px sans-serif'; g.textAlign = 'center'; g.fillText(txt, 128, 43);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), fog: false })); s.scale.set(18, 4.5, 1); return s;
}

function startEnding() {
  $('hud').classList.add('hidden'); $('cutscene').classList.remove('hidden'); const hint = document.querySelector('.dialog-hint'); if (hint) hint.style.display = 'none';
  camera.children.forEach(c => { c.visible = false; }); camera.far = 4000; camera.updateProjectionMatrix(); scene.fog.density = .0012; scene.background.set(0x141a2a);
  bosses.forEach(b => { b.g.visible = false; }); ghosts.forEach(g => { g.m.visible = false; }); bots.forEach(b => { b.g.visible = false; });
  if (window.STUDENTS) Object.values(window.STUDENTS).forEach(st => { if (st) st.g.visible = false; });
  const far = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x1a2616 })); far.position.y = -.2; scene.add(far);
  box(0, -.02, -200, 20, .1, 160, 'concrete', { ns: 1 });
  const tank = new THREE.Group(), tm = new THREE.MeshLambertMaterial({ color: 0x3f4d2e }), dk = new THREE.MeshLambertMaterial({ color: 0x1c1f1a });
  const part = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); tank.add(o); return o; };
  part(new THREE.BoxGeometry(3.4, 1.1, 6), tm, 0, 1.1, 0); part(new THREE.BoxGeometry(1, 1.1, 6.6), dk, -2, .7, 0); part(new THREE.BoxGeometry(1, 1.1, 6.6), dk, 2, .7, 0); part(new THREE.BoxGeometry(2.4, .9, 2.8), tm, 0, 2.1, .3);
  part(new THREE.CylinderGeometry(.18, .18, 4.5, 8), dk, 0, 2.2, -3).rotation.x = Math.PI / 2; tank.position.set(0, 0, -100); scene.add(tank);
  const names = ['USA', 'TRIỀU TIÊN', 'NGA', 'USA'], tg = [[-35, -20], [30, 10], [0, 40], [-5, -50]], ms = [];
  names.forEach((n, i) => {
    const g = new THREE.Group(), B = c => new THREE.MeshBasicMaterial({ color: c, fog: false });
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 7, 8), B(0xdddddd)));
    const nose = new THREE.Mesh(new THREE.ConeGeometry(.6, 2, 8), B(0xcc2222)); nose.position.y = -4.5; nose.rotation.x = Math.PI; g.add(nose);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(.8, 5, 8), B(0xffaa22)); fl.position.y = 6; g.add(fl); const lb = label(n); lb.position.y = 12; g.add(lb);
    g.position.set(tg[i][0], 340, tg[i][1]); g.visible = false; scene.add(g); ms.push({ g, st: 6.5 + i * .7, hit: false, tx: tg[i][0], tz: tg[i][1] });
  });
  const wd = document.createElement('div'); wd.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;z-index:130;pointer-events:none'; document.body.appendChild(wd);
  END = { t: 0, tank, ms, bursts: [], hits: 0, tb: -1, mush: null, wd, cap: '', done: false, col: new THREE.Color(), col2: new THREE.Color(0x5a4034) };
  snd('playTankRoar');
}
function updEnding(dt) {
  const E = END; E.t += dt; const t = E.t, tz = -100 - 12 * Math.min(t, 5.5);
  const cap = (n, s) => { if (E.cap !== s) { E.cap = s; $('dialogName').textContent = n; $('dialogText').textContent = s; } };
  if (E.tb < 0) P.shake = Math.max(0, P.shake - dt * 2); E.tank.position.z = tz; E.tank.rotation.z = Math.sin(t * 9) * .01;
  if (t < 5.5) cap(CHARACTERS.VoThiThuHa.name, 'Cổng mở rồi! Lên xe tăng… đi thôi!');
  else if (t < 7) cap('Tình (tiếng vọng lại)', 'Cô ơi, nhìn trên trời kìa!');
  else if (E.tb < 0) cap('Đài phát thanh', 'Cảnh báo! Bốn tên lửa từ Mỹ, Triều Tiên và Nga đang lao xuống khu vực trường học!');
  else cap(CHARACTERS.VoThiThuHa.name, '…Ngôi trường "Vô Hạn Vỗ Tay" đã biến mất mãi mãi.');
  let lx = 0, ly = 1.5, lz = tz;
  if (t < 5.5) camera.position.set(14, 4, tz - 14);
  else { camera.position.set(14, 4, -180); const k = Math.min((t - 5.5) / 1.5, 1); lx = 0; ly = 1.5 + k * 118; lz = tz + (-20 - tz) * k; if (E.tb >= 0) ly = 118 - Math.min((t - E.tb) / 4, 1) * 28; }
  E.ms.forEach(m => {
    if (t < m.st || m.hit) return; m.g.visible = true; m.g.position.y = 340 - (t - m.st) * 105;
    if (m.g.position.y <= 0) { m.hit = true; m.g.visible = false; E.hits++; P.shake = 1; snd('playBoom');
      const f = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, fog: false })); f.position.set(m.tx, 0, m.tz); scene.add(f); E.bursts.push({ f, t0: t });
      E.wd.style.transition = 'none'; E.wd.style.opacity = .7; setTimeout(() => { E.wd.style.transition = 'opacity .4s'; E.wd.style.opacity = 0; }, 60);
      if (E.hits === 4) { E.tb = t + .3; } }
  });
  E.bursts.forEach(b => { const u = t - b.t0; b.f.scale.setScalar(2 + Math.min(u, 3) * 14); b.f.material.opacity = Math.max(0, 1 - u / 4); });
  if (E.tb >= 0 && t >= E.tb) {
    const u = t - E.tb, g = 1 - Math.pow(1 - Math.min(u / 10, 1), 2.2);
    if (!E.mush) {
      const B = c => new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: true });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.8, 1, 16), B(0xff9a30)), capM = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), B(0xff8a28)), skirt = new THREE.Mesh(new THREE.TorusGeometry(1, .3, 8, 28), B(0xe07020)),
        fire = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), B(0xffd070)), shock = new THREE.Mesh(new THREE.RingGeometry(.96, 1, 56), B(0xffe8c0));
      skirt.rotation.x = Math.PI / 2; shock.rotation.x = -Math.PI / 2; shock.position.y = 1; [stem, capM, skirt, fire, shock].forEach(o => { o.position.x = 0; o.position.z = 0; scene.add(o); }); E.mush = { stem, capM, skirt, fire, shock };
      E.wd.style.transition = 'none'; E.wd.style.opacity = 1; setTimeout(() => { E.wd.style.transition = 'opacity 2.5s'; E.wd.style.opacity = 0; }, 80);
    }
    const M = E.mush, h = 190 * g, c0 = Math.min(u / 9, 1);
    M.stem.scale.set(18 * g + 1, h + .1, 18 * g + 1); M.stem.position.y = h / 2; M.capM.scale.set(95 * g + 1, 45 * g + 1, 95 * g + 1); M.capM.position.y = h + 22 * g;
    M.skirt.scale.setScalar(60 * g + 1); M.skirt.position.y = h - 4 * g; M.fire.scale.setScalar(70 * Math.min(u / 3, 1) + 1); M.fire.material.opacity = Math.max(0, 1 - (u - 2.5) / 3);
    M.shock.scale.setScalar(5 + 560 * Math.min(u / 7, 1)); M.shock.material.opacity = Math.max(0, .7 * (1 - u / 7));
    [M.stem, M.capM, M.skirt].forEach(o => o.material.color.setHex(0xff9a30).lerp(E.col2, c0));
    scene.background.setHex(0xffe0a0).lerp(E.col.setHex(0x2a1612), Math.min(u / 3, 1)); P.shake = Math.max(0, 1.4 - u * .15);
    if (u > 12 && !E.done) { E.done = true; $('cutscene').classList.add('hidden'); E.wd.remove(); snd('playWin'); endScreen(true, 'THOÁT THÀNH CÔNG… NHƯNG', 'Cô Hà đã thoát bằng xe tăng. Ngôi trường biến mất trong cây nấm khổng lồ.'); }
  }
  const sh = P.shake * .5; camera.position.x += (Math.random() - .5) * sh; camera.position.y += (Math.random() - .5) * sh; camera.lookAt(lx + (Math.random() - .5) * sh, ly, lz);
}

function startCaughtCutscene(boss) {
  over = true;
  snd('playCaught');
  if (document.exitPointerLock) document.exitPointerLock();
  $('hud').classList.add('hidden'); $('cutscene').classList.remove('hidden');
  const hint = document.querySelector('.dialog-hint'); if (hint) hint.style.display = 'none';

  camera.children.forEach(c => { c.visible = false; });
  camera.far = 4000; camera.updateProjectionMatrix();
  scene.fog.density = 0.001; scene.background.set(0x1a1a2a);
  bosses.forEach(b => b.g.visible = false);
  ghosts.forEach(g => g.m.visible = false);
  bots.forEach(b => b.g.visible = false);
  if (window.STUDENTS) Object.values(window.STUDENTS).forEach(st => { if (st) st.g.visible = false; });

  const far = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x2a1616 }));
  far.position.y = -0.2; scene.add(far);

  const px = P.pos.x, pz = P.pos.z;
  camera.position.set(px + 6, 3.5, pz + 6);
  camera.lookAt(px, 1.5, pz);

  const victim = human(0x6666cc, 0xd8a888, 0x3366cc);
  victim.position.set(px, 0, pz);
  victim.rotation.y = Math.atan2(camera.position.x - px, camera.position.z - pz);
  scene.add(victim);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.44), new THREE.MeshBasicMaterial({ color: 0x999999 }));
  face.position.set(0, 1.92, 0.23); victim.add(face);
  loadFace('VoThiThuHa', t => { face.material.map = t; face.material.color.set(0xffffff); face.material.needsUpdate = true; });

  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 12), new THREE.MeshBasicMaterial({ color: 0xff0000 }));
  btn.position.set(0.4, 1.0, 0.2); btn.rotation.z = Math.PI / 2; victim.add(btn);

  const nuke = new THREE.Group();
  nuke.add(new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 8, 12), new THREE.MeshBasicMaterial({ color: 0x888888 })));
  const nose = new THREE.Mesh(new THREE.ConeGeometry(2, 3, 12), new THREE.MeshBasicMaterial({ color: 0xdd3333 }));
  nose.position.y = -5.5; nose.rotation.x = Math.PI; nuke.add(nose);
  for (let i = 0; i < 4; i++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3, 3), new THREE.MeshBasicMaterial({ color: 0x333333 })); const a = i / 4 * Math.PI * 2; fin.position.set(Math.cos(a) * 2.5, 3, Math.sin(a) * 2.5); fin.rotation.y = -a; nuke.add(fin); }
  nuke.position.set(px, 120, pz); nuke.rotation.x = Math.PI; scene.add(nuke);

  const wd = document.createElement('div');
  wd.style.cssText = 'position:fixed;inset:0;background:#fff;opacity:0;z-index:130;pointer-events:none';
  document.body.appendChild(wd);

  CAUGHT_CUT = { t: 0, victim, btn, nuke, wd, pressed: false, cap: '', done: false, endShown: false, mush: null, px, pz };
  snd('playTankRoar');
}

function updCaughtCutscene(dt) {
  const E = CAUGHT_CUT; E.t += dt; const t = E.t;
  const cap = (n, s) => { if (E.cap !== s) { E.cap = s; $('dialogName').textContent = n; $('dialogText').textContent = s; } };
  if (t < 2) { cap('Thầy Hiệu Trưởng', '"Đã tới giờ hiến tế!"'); }
  else if (t < 3.5) { cap('Cô Võ Thị Thu Hà', '"Ta còn một thứ trong túi... NÚT ĐỎ!"'); if (E.btn) E.btn.position.z = 0.4; }
  else if (t < 4.2) {
    cap('Cô Võ Thị Thu Hà', '"BẤM!!!"');
    if (!E.pressed) {
      E.pressed = true; snd('playPickup');
      E.btn.material.color.set(0xffaa00);
      E.wd.style.transition = 'none'; E.wd.style.background = '#ff2200'; E.wd.style.opacity = 0.5;
      setTimeout(() => { E.wd.style.transition = 'opacity .3s'; E.wd.style.opacity = 0; }, 100);
    }
  }
  else if (t < 8) {
    cap('Còi báo động', '"CẢNH BÁO: VŨ KHÍ HẠT NHÂN ĐANG RƠI XUỐNG!"');
    const fallT = (t - 4.2) / 3.8;
    E.nuke.position.y = 120 - fallT * 118;
    E.nuke.rotation.z += dt * 2;
    camera.position.set(E.px + 12, Math.min(E.nuke.position.y * 0.7, 60), E.pz + 12);
    camera.lookAt(E.px, Math.min(E.nuke.position.y * 0.9, 100), E.pz);
  }
  else if (t < 12) {
    if (!E.done) {
      E.done = true; snd('playBoom');
      E.wd.style.transition = 'none'; E.wd.style.background = '#fff'; E.wd.style.opacity = 1;
      setTimeout(() => { E.wd.style.transition = 'opacity 3s'; E.wd.style.opacity = 0; }, 100);
      const B = c => new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: true });
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(2, 4, 1, 16), B(0xff9a30));
      const capM = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), B(0xff8a28));
      const shock = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 56), B(0xffe8c0));
      shock.rotation.x = -Math.PI / 2;
      stem.position.set(E.px, 0, E.pz); capM.position.set(E.px, 0, E.pz); shock.position.set(E.px, 1, E.pz);
      scene.add(stem, capM, shock);
      E.mush = { stem, capM, shock, t0: t };
      E.victim.visible = false; E.nuke.visible = false;
      scene.background.set(0xffddaa);
    }
    if (E.mush) {
      const u = t - E.mush.t0;
      const g = 1 - Math.pow(1 - Math.min(u / 4, 1), 2.2);
      const h = 150 * g;
      E.mush.stem.scale.set(15 * g + 1, h + 0.1, 15 * g + 1); E.mush.stem.position.y = h / 2;
      E.mush.capM.scale.set(80 * g + 1, 40 * g + 1, 80 * g + 1); E.mush.capM.position.y = h + 20 * g;
      E.mush.shock.scale.setScalar(5 + 400 * Math.min(u / 4, 1)); E.mush.shock.material.opacity = Math.max(0, 0.7 * (1 - u / 4));
      camera.position.set(E.px + 80, 50, E.pz + 80); camera.lookAt(E.px, 40, E.pz);
      scene.background.lerp(new THREE.Color(0x1a0a08), Math.min(u / 4, 1));
    }
  }
  else if (!E.endShown) {
    E.endShown = true;
    cap('— HẾT —', 'Ngôi trường "Vô Hạn Vỗ Tay" đã bị xóa sổ hoàn toàn.');
    setTimeout(() => { $('cutscene').classList.add('hidden'); if (E.wd) E.wd.remove(); snd('playMemeLaugh'); endScreen(false, 'BỊ BẮT!', 'Bạn đã kích hoạt nút đỏ — quả bom nguyên tử đã chôn vùi ngôi trường...'); }, 2500);
  }
}

function selectDifficulty(d) { difficulty = d === 'hard' ? 1.25 : d === 'easy' ? .85 : 1; document.querySelectorAll('.diff-btn').forEach(b => b.classList.toggle('active', b.dataset.d === d)); }

function runFullCutscene() {
  const b1 = bosses[0], b2 = bosses[1], STU = window.STUDENTS || {};
  const lvlHome = b1.g.position.clone(), ddqHome = b2.g.position.clone();

  // FIX: Đặt Cô Hà ở trên Lầu 3 (Phòng Tin Học - toạ độ x:0, z:26)
  P.pos.set(0, 1.7, 26);
  P.yaw = Math.PI; // Nhìn ra sân
  camera.position.set(0, 1.7, 26);

  dialog([
    ['🎬 CẢNH 1 — 11:00 ĐÊM', 'Cô Võ Thị Thu Hà lên Lầu 3 dọn phòng Tin học. Bất chợt nhìn ra cửa sổ, cô thấy 6 học sinh lẻn vào cổng trường...', () => {
      // Camera nhìn từ cửa sổ xuống sân
      camera.position.set(0, 5, 30);
      camera.lookAt(0, 1.5, 108);
      Object.keys(STU).forEach((k, i) => { const st = STU[k]; st.g.visible = true; st.g.position.set(-15 + i * 6, 0, 108); st.g.rotation.y = Math.PI; });
    }],
    ['👁️ Căn nhà đối diện cổng', 'Thầy Hiệu Trưởng LVL và Phó Hiệu Trưởng ĐĐQ nhếch mép nhìn theo 6 đứa học trò...', () => {
      b1.g.position.set(-20, 0, 130); b1.g.rotation.y = Math.PI;
      b2.g.position.set(20, 0, 130); b2.g.rotation.y = Math.PI;
      camera.position.set(0, 3, 140); camera.lookAt(0, 1.5, 125);
      snd('playClap', 0.3);
    }],
    ['Thầy LVL', '"Lũ chuột nhắt đã tự chui vào hang..."', () => snd('playClap', 0.5)],
    ['Thầy ĐĐQ', '"Đêm nay, tiếng vỗ tay sẽ không dứt... Hê hê hê."', () => snd('playClap', 0.7)],
    ['🎬 CẢNH 2 — SÂN TRƯỜNG', 'Nhiên đi trước, Vũ bám theo sau, cả nhóm hướng về Phòng Hội Đồng phía Tây...', () => {
      camera.position.set(0, 3, 60); camera.lookAt(-30, 1.5, 40);
      const nhien = STU.nhien, vu = STU.vu;
      if (nhien && vu) { let tt = 0; const a = setInterval(() => { tt += .06; nhien.g.position.z -= .35; vu.g.position.z -= .35; nhien.g.position.x -= .12; vu.g.position.x -= .12; if (tt > 4) clearInterval(a); }, 50); }
    }],
    ['Nhiên', '"Đi theo tui! Phòng Hội Đồng kia rồi!"', () => snd('playPickup')],
    ['Vũ', '"Từ từ đã! Trường gì mà rộng dữ vậy..."'],
    ['🎬 CẢNH 3 — BIẾN CỐ', 'Bỗng... *TÁCH!* — LVL và ĐĐQ xuất hiện ngay giữa sân trường!', () => {
      b1.g.position.set(-8, 0, 20); b1.g.rotation.y = Math.PI;
      b2.g.position.set(8, 0, 20); b2.g.rotation.y = Math.PI;
      camera.position.set(0, 5, 50); camera.lookAt(0, 2, 20);
      snd('playHakiBurst');
    }],
    ['Thầy LVL & ĐĐQ', '"*BÚNG TAY*"', () => {
      snd('playClap', 1);
      ghosts.forEach(gh => { if (gh.m) { gh.m.visible = true; gh.m.material.color.setHex(0x111111); } });
    }],
    ['Cổng sắt', 'Cánh cổng sắt tự động sập khóa! Haki Bá Vương hắc ám cuộn trào khắp sân trường!', () => snd('playDomainExpansion')],
    ['👻 Hồn Ma Đen', 'Ba hồn ma không mặt, mắt trắng sáng rực, lao vút về phía 6 học sinh!', () => {
      ghosts.forEach((gh, i) => { if (!gh.m) return; const ks = Object.keys(STU); const tg = STU[ks[i % ks.length]]; if (tg) gh.m.position.set(tg.g.position.x + rnd(-4, 4), 2.5, tg.g.position.z + rnd(-4, 4)); });
    }],
    ['6 Học sinh', '"Á Á Á — MA KÌA!!! Chạy mau!!!"'],
    ['🎬 CẢNH 4 — BÀNH TRƯỚNG LÃNH ĐỊA', 'Thầy LVL và ĐĐQ chắp tay kết ấn chuẩn tư thế Sukuna!', () => { camera.position.set(0, 4, 35); camera.lookAt(0, 2, 20); snd('playDomainExpansion'); }],
    ['Thầy LVL & ĐĐQ', '"BÀNH TRƯỚNG LÃNH ĐỊA KÉP: VÔ HẠN VỖ TAY!!!"', () => {
      snd('playHakiBurst');
      Object.values(STU).forEach(st => { if (st && st.g.armL) { st.g.armL.rotation.x = -2.5; st.g.armR.rotation.x = -2.5; } });
      window._clapAnim = setInterval(() => { Object.values(STU).forEach(st => { if (st && st.g.armL) { const s = Math.sin(T * 15) * .4; st.g.armL.rotation.x = -2.5 + s; st.g.armR.rotation.x = -2.5 - s; } }); }, 30);
    }],
    ['Người dẫn chuyện', 'Chân 6 học sinh đóng băng. Hai tay tự động vỗ liên hồi không thể kiểm soát...', () => snd('playClap', 1)],
    ['🎬 QUAY LẠI PHÒNG TIN HỌC', 'Cô Hà sững sờ chứng kiến từ cửa sổ. Cô quyết định phải tìm cách thoát khỏi đây...', () => {
      b1.g.position.copy(lvlHome); b2.g.position.copy(ddqHome);
      b1.g.rotation.set(0, 0, 0); b2.g.rotation.set(0, 0, 0);
      if (window._clapAnim) { clearInterval(window._clapAnim); window._clapAnim = null; }
      Object.values(STU).forEach(st => { if (st && st.g.armL) { st.g.armL.rotation.x = -2.5; st.g.armR.rotation.x = -2.5; } });
      
      // Đặt lại camera ở phòng Tin Học
      P.pos.set(0, 1.7, 26);
      P.yaw = 0; // Nhìn vào trong
      camera.position.set(0, 1.7, 26);
      camera.lookAt(0, 1.7, 20);
    }],
    ['Cô Võ Thị Thu Hà', 'Mình phải tìm cách thoát khỏi đây... và giải cứu 6 đứa nhỏ.', () => {
      say('🎮 WASD di chuyển · Shift chạy · C bấm 1 lần để cúi/bò · E tương tác · Q sơ cứu · Chuột PHẢI phóng dùi cui · Tab sổ tay', 8);
    }]
  ]);
}

function startGame(skip) {
  if (started) return; started = true; $('mainMenu').classList.add('hidden'); $('hud').classList.remove('hidden');
  init(); try { soundEngine.init(); } catch (e) {} renderer.domElement.requestPointerLock && renderer.domElement.requestPointerLock();
  if (skip !== true) runFullCutscene();
}
function startDirectlyAtScene5() { startGame(true); }
function retryGame() { location.reload(); }
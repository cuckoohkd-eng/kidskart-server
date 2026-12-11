'use strict';
// ===== 꼬마 시티 탐험 (마법 스케치북): 손가락으로 그린 그림이 진짜로 튀어나와요 =====
// 🐾 낙서 친구(졸졸 따라와요) · ☁️ 타고 날기 · 🌟 마을에 세우기
const SK = { open: false, color: '#2d3436', size: 10, ctx: null, cv: null, drawing: false, last: null, friends: [], stands: [], ride: null, saveT: 0 };
const SK_COLORS = ['#2d3436', '#e8384f', '#ff8a3d', '#ffd23f', '#34c759', '#3d9bff', '#a66bff', '#ff8fc8', '#8a5a33', '#ffffff'];
// ---------- 그리기 화면 ----------
(() => {
  const box = document.createElement('div'); box.id = 'sketch';
  box.style.cssText = 'position:fixed;inset:0;z-index:60;display:none;align-items:center;justify-content:center;gap:2vw;background:rgba(40,20,80,.72);backdrop-filter:blur(4px)';
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
  cv.style.cssText = 'height:min(86vh,86vw);aspect-ratio:1;background:#fffdf6;border-radius:24px;border:5px solid #fff;touch-action:none;box-shadow:0 8px 30px rgba(0,0,0,.35)';
  const side = document.createElement('div'); side.style.cssText = 'display:flex;flex-direction:column;gap:1.2vh;align-items:center;max-height:92vh';
  const title = document.createElement('div'); title.textContent = '✏️ 마법 스케치북'; title.style.cssText = 'color:#fff;font-weight:900;font-size:min(5vh,22px)';
  const pal = document.createElement('div'); pal.style.cssText = 'display:grid;grid-template-columns:repeat(5,auto);gap:6px';
  SK_COLORS.forEach(c => { const b = document.createElement('button'); b.style.cssText = `width:min(8vh,34px);height:min(8vh,34px);border-radius:50%;background:${c};border:3px solid ${c === SK.color ? '#fff' : 'rgba(255,255,255,.3)'}`; b.className = 'skc'; b.addEventListener('click', () => { SK.color = c; [...pal.children].forEach(q => { q.style.borderColor = q === b ? '#fff' : 'rgba(255,255,255,.3)'; }); }); pal.appendChild(b); });
  const mk = (t, fn, bg) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = `white-space:nowrap;padding:1.2vh 18px;border-radius:999px;border:2px solid #fff;background:${bg};color:#fff;font-weight:900;font-size:min(4.4vh,19px)`; b.addEventListener('click', fn); return b; };
  const sizes = document.createElement('div'); sizes.style.cssText = 'display:flex;gap:8px';
  for (const [s, lb] of [[6, '가늘게'], [12, '보통'], [24, '굵게']]) sizes.appendChild(mk(lb, () => { SK.size = s; Snd.click(); }, 'rgba(255,255,255,.2)'));
  side.append(title, pal, sizes, mk('🧽 다 지우기', () => { sketchClear(); Snd.click(); }, 'rgba(255,255,255,.2)'), mk('✅ 완성!', sketchDone, 'linear-gradient(145deg,#34c759,#2ea84d)'), mk('✖ 그만', sketchClose, 'rgba(255,80,100,.7)'));
  box.append(cv, side); document.body.appendChild(box);
  SK.cv = cv; SK.ctx = cv.getContext('2d');
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 512, (e.clientY - r.top) / r.height * 512]; };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); SK.drawing = true; SK.last = pt(e); try { cv.setPointerCapture(e.pointerId); } catch (_) {} dot(SK.last); });
  cv.addEventListener('pointermove', e => { if (!SK.drawing) return; const p = pt(e); const g = SK.ctx; g.strokeStyle = SK.color; g.lineWidth = SK.size; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(...SK.last); g.lineTo(...p); g.stroke(); SK.last = p; });
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { SK.drawing = false; }));
  const dot = p => { const g = SK.ctx; g.fillStyle = SK.color; g.beginPath(); g.arc(p[0], p[1], SK.size / 2, 0, 7); g.fill(); };
})();
function sketchClear() { SK.ctx.clearRect(0, 0, 512, 512); }
function sketchOpen() {
  if (!playing || SK.open) return;
  SK.open = true; sketchClear(); $('sketch').style.display = 'flex'; Snd.click();
}
function sketchClose() { SK.open = false; $('sketch').style.display = 'none'; }
// 그린 부분만 잘라서 작은 그림으로 (친구에게 보내기 좋게 작게)
function sketchCrop() {
  const d = SK.ctx.getImageData(0, 0, 512, 512).data;
  let x0 = 512, y0 = 512, x1 = -1, y1 = -1;
  for (let y = 0; y < 512; y += 2) for (let x = 0; x < 512; x += 2) if (d[(y * 512 + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - 8); y0 = Math.max(0, y0 - 8); x1 = Math.min(511, x1 + 8); y1 = Math.min(511, y1 + 8);
  const w = x1 - x0, h = y1 - y0, s = 128 / Math.max(w, h);
  const c = document.createElement('canvas'); c.width = Math.max(8, Math.round(w * s)); c.height = Math.max(8, Math.round(h * s));
  c.getContext('2d').drawImage(SK.cv, x0, y0, w, h, 0, 0, c.width, c.height);
  return c.toDataURL('image/png');
}
function sketchDone() {
  const url = sketchCrop();
  if (!url) { toast('✏️ 먼저 그림을 그려 봐요!'); return; }
  sketchClose();
  sheet('✨ 그림이 무엇이 될까요?', [
    { icon: '🐾', label: '낙서 친구', sub: '살아나서 졸졸 따라와요', fn: () => doodleMake(url, 'friend', true) },
    { icon: '☁️', label: '타고 날기', sub: '그림 위에 올라타서 하늘을 날아요', fn: () => doodleMake(url, 'ride', true) },
    { icon: '🌟', label: '마을에 세우기', sub: '커다랗게 세워 둬요', fn: () => doodleMake(url, 'stand', true) },
  ]);
}
// 종이 오리기처럼 두께가 있는 그림 (그림을 몇 장 겹쳐요)
function doodleMesh(url, h) {
  const g = new THREE.Group(), img = new Image();
  const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace;
  img.onload = () => {
    tex.needsUpdate = true;
    const a = img.width / img.height, w = h * a;
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide, color: i === 0 || i === 5 ? '#ffffff' : '#c8c8c8', roughness: 0.8 }));
      m.position.set(0, h / 2, (i - 2.5) * 0.03); m.castShadow = i === 0; g.add(m);
    }
    g.userData.w = w;
  };
  img.src = url;
  g.userData.url = url;
  return g;
}
function doodleMake(url, kind, mine, owner) {
  if (kind === 'friend') {
    const g = doodleMesh(url, 1.3);
    const body = new THREE.Group(); body.add(g);
    const root = new THREE.Group(); root.add(body); scene.add(root);
    const hitBall = new THREE.Mesh(G.ball, new THREE.MeshBasicMaterial({ visible: false })); hitBall.scale.setScalar(1.4); hitBall.position.y = 0.65; root.add(hitBall);
    const pet = { kind: 'doodle', name: '낙서 친구', g: root, body, tail: null, helm: new THREE.Object3D(), pos: root.position, heading: 0, t: Math.random() * 5, act: 'happy', actT: 1.2, place: '', moving: 0, fetch: null, url, owner: owner || null };
    root.position.copy(owner ? owner.pos : P.pos);
    if (owner) { owner.doodles = owner.doodles || []; owner.doodles.push(pet); if (owner.doodles.length > 3) { const o = owner.doodles.shift(); scene.remove(o.g); } }
    else { SK.friends.push(pet); if (SK.friends.length > 3) { const o = SK.friends.shift(); scene.remove(o.g); } }
    if (mine) { PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 40, ['#ffd23f', '#ff8fc8', '#7fe8ff', '#ffffff'], 4); Snd.fanfare(); say(pet, '안녕! 나는 네가 그린 친구야! ✨', 2.6); toast('🐾 그림이 살아났어요! 졸졸 따라와요'); save.doodles = SK.friends.map(p => p.url); store(); }
  } else if (kind === 'stand') {
    const g = doodleMesh(url, 3.2);
    const pos = owner && owner.at ? new THREE.Vector3(...owner.at) : new THREE.Vector3(P.pos.x + Math.sin(P.heading) * 2.5, 0, P.pos.z + Math.cos(P.heading) * 2.5);
    if (!owner) pos.y = groundAt(pos.x, pos.z, P.pos.y + 1);
    g.position.copy(pos); g.rotation.y = owner && owner.ry !== undefined ? owner.ry : P.heading + Math.PI; scene.add(g);
    SK.stands.push({ g, place: owner && owner.place ? owner.place : myPlace() });
    if (SK.stands.length > 12) { const o = SK.stands.shift(); scene.remove(o.g); }
    if (mine) { Snd.pop(); PS.burst(pos.x, pos.y + 2, pos.z, 40, ['#ffd23f', '#ff8fc8', '#ffffff'], 4); toast('🌟 내 그림이 마을에 세워졌어요!'); if (typeof netSend === 'function') netSend({ t: 'dd', id: NET.myId, kind, img: url, at: [pos.x, pos.y, pos.z], ry: g.rotation.y, place: myPlace() }); }
    return;
  } else if (kind === 'ride') {
    if (!mine) { owner.rideUrl = url; return; }
    if (P.mode !== 'walk') { toast('땅에서 탈 수 있어요'); return; }
    if (SK.ride) scene.remove(SK.ride.g);
    const g = doodleMesh(url, 2.2); g.rotation.x = -Math.PI / 2;
    const holder = new THREE.Group(); holder.add(g); scene.add(holder);
    SK.ride = { g: holder, url };
    if (P.hero) { setSuit(false); heroReset(); }
    P.mode = 'cloud'; P.vel.set(0, 3, 0);
    Snd.boing(); toast('☁️ 내 그림을 타고 날아요! ⬆️⬇️로 오르내리고, 내리기를 누르면 내려요'); uiKey = '';
  }
  if (mine && typeof netSend === 'function' && kind !== 'stand') netSend({ t: 'dd', id: NET.myId, kind, img: url });
}
function cloudLand() {
  if (P.mode !== 'cloud') return;
  P.mode = 'fall'; P.vel.set(0, -2, 0);
  if (SK.ride) { scene.remove(SK.ride.g); SK.ride = null; }
  toast('사뿐히 내려요~ 🪂'); uiKey = '';
}
const _skf = new THREE.Vector3();
function sketchTick(dt) {
  const chip = $('sketchChip'); if (chip) chip.classList.toggle('hidden', !playing || P.mode === 'coaster' || P.mode === 'rocket');
  // 낙서 친구들
  SK.friends.forEach((p, i) => {
    if (!playing) { p.g.visible = false; return; }
    const off = (i + 1) * 0.9;
    _skf.set(P.pos.x - Math.cos(P.heading) * off, P.pos.y, P.pos.z + Math.sin(P.heading) * off);
    petFollow(p, _skf, P.heading, P.mode === 'cloud' ? 'fly' : P.mode, myPlace(), P.scale, dt);
    p.g.rotation.y = cam.yaw; p.body.rotation.z = Math.sin(time * 6 + i) * 0.08;
  });
  // 그림 타고 날기
  if (P.mode === 'cloud') {
    const inp = moveInput(), p = P.person;
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    const mx = fx * -inp.y + rx * inp.x, mz = fz * -inp.y + rz * inp.x, ml = Math.hypot(mx, mz) || 1;
    const vdir = (held.up || keys.Space ? 1 : 0) - (held.down || keys.KeyC ? 1 : 0);
    P.vel.x = damp(P.vel.x, mx / ml * 11 * inp.m, 2.5, dt); P.vel.z = damp(P.vel.z, mz / ml * 11 * inp.m, 2.5, dt); P.vel.y = damp(P.vel.y, vdir * 6, 3, dt);
    P.pos.addScaledVector(P.vel, dt);
    const gy = groundAt(P.pos.x, P.pos.z, P.pos.y);
    if (P.pos.y < gy + 0.4) { P.pos.y = gy + 0.4; P.vel.y = Math.max(0, P.vel.y); }
    if (!SPACE.mode) P.pos.y = Math.min(P.pos.y, 120);
    pushOutBuildings(P.pos, 0.5, P.pos.y);
    if (inp.m > 0.05) P.heading = angDamp(P.heading, Math.atan2(mx, mz), 5, dt);
    pose(p, 'sit', 1, time); p.armL.rotation.z = 2.2; p.armR.rotation.z = -2.2;
    p.g.position.set(P.pos.x, P.pos.y + 0.15, P.pos.z); p.g.rotation.y = P.heading;
    if (SK.ride) { SK.ride.g.position.set(P.pos.x, P.pos.y + 0.05, P.pos.z); SK.ride.g.rotation.set(Math.sin(time * 2) * 0.05, P.heading, Math.sin(time * 1.6) * 0.05); }
    if (Math.random() < dt * 8) PS.emit(P.pos.x + rand(-1, 1), P.pos.y, P.pos.z + rand(-1, 1), 0, -0.5, 0, 0.8, pick(['#ffffff', '#ffd23f', '#ff8fc8']));
  } else if (SK.ride) { scene.remove(SK.ride.g); SK.ride = null; }
  // 세워 둔 그림은 같은 곳에서만 보여요
  const pl = myPlace();
  for (const s of SK.stands) s.g.visible = s.place === pl;
  // 처음 시작할 때 저장해 둔 낙서 친구를 다시 불러요
  if (playing && !SK.loaded) { SK.loaded = true; for (const u of (save.doodles || []).slice(-3)) doodleMake(u, 'friend', false); }
}
// 친구가 보낸 그림
function sketchNet(d, pr) {
  if (typeof d.img !== 'string' || !d.img.startsWith('data:image/png') || d.img.length > 60000 || !pr) return;
  if (d.kind === 'del') { if (pr.doodles) { const i = pr.doodles.findIndex(p => p.url === d.img); if (i >= 0) { scene.remove(pr.doodles[i].g); pr.doodles.splice(i, 1); } } return; }
  if (d.kind === 'delstand') { const i = SK.stands.findIndex(s => s.g.userData.url === d.img); if (i >= 0) { scene.remove(SK.stands[i].g); SK.stands.splice(i, 1); } return; }
  if (d.kind === 'friend') doodleMake(d.img, 'friend', false, pr);
  else if (d.kind === 'stand' && Array.isArray(d.at)) doodleMake(d.img, 'stand', false, { at: d.at, ry: +d.ry || 0, place: String(d.place || '') });
  else if (d.kind === 'ride') pr.rideUrl = d.img;
}
function sketchPeerTick(pr, dt, show) {
  if (pr.doodles) pr.doodles.forEach((p, i) => { if (!show) { p.g.visible = false; return; } _skf.set(pr.pos.x - Math.cos(pr.heading) * (i + 1) * 0.9, pr.pos.y, pr.pos.z + Math.sin(pr.heading) * (i + 1) * 0.9); petFollow(p, _skf, pr.heading, pr.mode === 'cloud' ? 'fly' : pr.mode, pr.place, pr.sc, dt); p.g.rotation.y = cam.yaw; });
  if (pr.mode === 'cloud' && show && pr.rideUrl) {
    if (!pr.rideMesh || pr.rideMesh.userData.url !== pr.rideUrl) { if (pr.rideMesh) scene.remove(pr.rideMesh); const g = doodleMesh(pr.rideUrl, 2.2); g.rotation.x = -Math.PI / 2; const h = new THREE.Group(); h.add(g); h.userData.url = pr.rideUrl; scene.add(h); pr.rideMesh = h; }
    pr.rideMesh.visible = true; pr.rideMesh.position.set(pr.pos.x, pr.pos.y + 0.05, pr.pos.z); pr.rideMesh.rotation.y = pr.heading;
  } else if (pr.rideMesh) pr.rideMesh.visible = false;
}

// ---------- 낙서 친구·세운 그림을 손가락으로 톡 누르면 ----------
const _skRay = new THREE.Raycaster(), _skNdc = new THREE.Vector2();
function sketchTap(cx, cy) {
  if (!playing || blocked()) return false;
  _skNdc.set(cx / window.innerWidth * 2 - 1, -(cy / window.innerHeight) * 2 + 1);
  _skRay.setFromCamera(_skNdc, camera);
  const pet = typeof PET !== 'undefined' && PET.me && PET.me.g.visible ? PET.me : null;
  const objs = SK.friends.filter(f => f.g.visible).map(f => f.g).concat(SK.stands.filter(s => s.g.visible).map(s => s.g));
  if (pet) objs.push(pet.g);
  const hit = _skRay.intersectObjects(objs, true)[0];
  if (!hit) return false;
  let o = hit.object; while (o.parent && !objs.includes(o)) o = o.parent;
  if (pet && o === pet.g) { petMenu(); return true; }
  const f = SK.friends.find(q => q.g === o);
  if (f) { doodleMenu(f); return true; }
  const st = SK.stands.find(q => q.g === o);
  if (st) { standMenu(st); return true; }
  return false;
}
function doodleMenu(f) {
  f.act = 'happy'; f.actT = 1; Snd.pop();
  sheet('🐾 내가 그린 낙서 친구', [
    { icon: '🎵', label: '재주 부리기', sub: '빙글빙글 폴짝!', fn: () => { f.act = 'spin'; f.actT = 1.5; Snd.boing(); say(f, '짜잔~! ✨', 1.4); } },
    { icon: '💬', label: '인사하기', sub: '', fn: () => { f.act = 'happy'; f.actT = 1.2; say(f, pick(['안녕! 나는 네가 그린 친구야! 😊', '같이 놀자! 🎈', '그려 줘서 고마워! 💕']), 2); } },
    { icon: '🗑️', label: '지우기', sub: '이 낙서 친구를 없애요', fn: () => doodleDelete(f) },
  ]);
}
function doodleDelete(f) {
  const i = SK.friends.indexOf(f); if (i < 0) return;
  PS.burst(f.pos.x, f.pos.y + 0.8, f.pos.z, 30, ['#ffffff', '#ffd23f', '#ff8fc8'], 3);
  scene.remove(f.g); SK.friends.splice(i, 1);
  save.doodles = SK.friends.map(p => p.url); store();
  Snd.tone(700, 0.2, 'triangle', 0.08, 200); toast('🧽 낙서 친구를 지웠어요. 안녕~ 👋');
  if (typeof netSend === 'function') netSend({ t: 'dd', id: NET.myId, kind: 'del', img: f.url });
}
function standMenu(st) {
  Snd.pop();
  sheet('🌟 내가 세운 그림', [{ icon: '🗑️', label: '치우기', sub: '이 그림을 없애요', fn: () => {
    const i = SK.stands.indexOf(st); if (i < 0) return;
    scene.remove(st.g); SK.stands.splice(i, 1); Snd.tone(700, 0.2, 'triangle', 0.08, 200); toast('🧽 그림을 치웠어요');
    if (typeof netSend === 'function' && st.g.userData.url) netSend({ t: 'dd', id: NET.myId, kind: 'delstand', img: st.g.userData.url });
  } }]);
}
// 화면을 톡 누른 것만 골라요 (끌어서 카메라 돌린 건 빼고)
(() => {
  const taps = new Map(), el = $('touch');
  el.addEventListener('pointerdown', e => taps.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), moved: false }));
  el.addEventListener('pointermove', e => { const t = taps.get(e.pointerId); if (t && Math.hypot(e.clientX - t.x, e.clientY - t.y) > 12) t.moved = true; });
  el.addEventListener('pointerup', e => { const t = taps.get(e.pointerId); taps.delete(e.pointerId); if (t && !t.moved && performance.now() - t.t < 450) sketchTap(e.clientX, e.clientY); });
  el.addEventListener('pointercancel', e => taps.delete(e.pointerId));
})();

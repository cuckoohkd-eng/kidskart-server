'use strict';
// ===== 꼬마 시티 탐험 (반려동물): 나만의 동물 친구가 어디든 졸졸 따라와요 =====
const PET_TYPES = {
  dog: { icon: '🐶', name: '강아지', sound: [700, 520] },
  cat: { icon: '🐱', name: '고양이', sound: [900, 1200] },
  dino: { icon: '🦖', name: '아기 공룡', sound: [260, 180] },
  chick: { icon: '🐧', name: '아기 펭귄', sound: [1100, 1300] },
  bunny: { icon: '🐰', name: '토끼', sound: [1300, 1500] },
};
const PET_NAMES = ['뭉치', '초코', '콩이', '별이', '구름이', '보리', '나비', '하늘이', '쿠키', '공룡이', '솜사탕'];
const PETG = {};
function petGeo(kind) {
  if (PETG[kind]) return PETG[kind];
  const b = new Batch(), t = new Batch();
  const eyes = (y, z, sp, s = 1) => { for (const x of [-sp, sp]) { b.add(G.ball, M(x, y, z, 0.1 * s, 0.12 * s, 0.05), C('#1b1f2a')); b.add(G.ball, M(x + 0.015, y + 0.025, z + 0.025, 0.035, 0.035, 0.02), C('#ffffff')); } };
  const legs = (col, y = 0.12, w = 0.2, l = 0.25) => { for (const [x, z] of [[w, l], [-w, l], [w, -l], [-w, -l]]) b.add(G.cyl, M(x, y, z, 0.12, y * 2, 0.12), C(col)); };
  if (kind === 'dog') {
    const Br = C('#c8945a'), Lt = C('#f2dcc0');
    b.add(G.ball, M(0, 0.36, 0, 0.5, 0.42, 0.78), Br); legs('#c8945a');
    b.add(G.ball, M(0, 0.66, 0.36, 0.46, 0.42, 0.42), Br);
    b.add(G.ball, M(0, 0.58, 0.56, 0.24, 0.18, 0.2), Lt); b.add(G.ball, M(0, 0.63, 0.66, 0.08, 0.06, 0.05), C('#1b1f2a'));
    eyes(0.72, 0.55, 0.1);
    for (const s of [-1, 1]) b.add(G.ball, M(s * 0.22, 0.6, 0.3, 0.1, 0.3, 0.16, 0, 0, s * 0.2), C('#8a5a33'));
    b.add(G.cyl, M(0, 0.5, 0.25, 0.4, 0.06, 0.36), C('#e8384f')); b.add(G.ball, M(0, 0.46, 0.43, 0.07, 0.07, 0.04), C('#ffd23f'));
    t.add(G.cyl, M(0, 0.12, 0, 0.07, 0.3, 0.07, 0, -0.5), Br);
  } else if (kind === 'cat') {
    const Or = C('#ffa64d'), Dk = C('#e07b1f');
    b.add(G.ball, M(0, 0.32, 0, 0.42, 0.38, 0.7), Or); legs('#ffa64d', 0.11, 0.16, 0.22);
    for (let k = 0; k < 3; k++) b.add(G.box, M(0, 0.48, -0.15 + k * 0.15, 0.3, 0.04, 0.05), Dk);
    b.add(G.ball, M(0, 0.62, 0.32, 0.46, 0.4, 0.4), Or);
    for (const s of [-1, 1]) { b.add(G.cone, M(s * 0.14, 0.86, 0.3, 0.14, 0.18, 0.1, 0, 0, s * -0.2), Or); b.add(G.cone, M(s * 0.14, 0.85, 0.32, 0.07, 0.11, 0.05, 0, 0, s * -0.2), C('#ffb3c7')); }
    b.add(G.ball, M(0, 0.58, 0.52, 0.05, 0.04, 0.03), C('#ff8fa3'));
    for (const s of [-1, 1]) for (const dy of [-0.02, 0.02]) b.add(G.box, M(s * 0.2, 0.57 + dy, 0.48, 0.2, 0.01, 0.01), C('#ffffff'));
    eyes(0.66, 0.5, 0.1);
    t.add(G.cyl, M(0, 0.25, 0, 0.06, 0.55, 0.06, 0, -0.3), Or);
  } else if (kind === 'dino') {
    const Gr = C('#6cc644'), Lt = C('#d9f7c0');
    b.add(G.ball, M(0, 0.4, 0, 0.55, 0.55, 0.7), Gr); b.add(G.ball, M(0, 0.36, 0.12, 0.4, 0.42, 0.5), Lt);
    for (const s of [-1, 1]) { b.add(G.cyl, M(s * 0.17, 0.14, 0, 0.16, 0.28, 0.18), Gr); b.add(G.ball, M(s * 0.26, 0.45, 0.28, 0.08, 0.16, 0.08, 0, 0.6), Gr); }
    b.add(G.ball, M(0, 0.82, 0.22, 0.48, 0.42, 0.5), Gr); b.add(G.ball, M(0, 0.74, 0.44, 0.34, 0.24, 0.26), Gr);
    eyes(0.92, 0.42, 0.11);
    for (let k = 0; k < 4; k++) b.add(G.cone, M(0, 1.02 - k * 0.14, 0.1 - k * 0.2, 0.12, 0.16, 0.12), C('#ffd23f'));
    t.add(G.cone, M(0, 0.05, -0.2, 0.3, 0.6, 0.3, 0, -Math.PI / 2 - 0.3), Gr);
  } else if (kind === 'chick') {
    const Gy = C('#9aa7b8'), Wt = C('#ffffff');
    b.add(G.ball, M(0, 0.42, 0, 0.62, 0.72, 0.58), Gy); b.add(G.ball, M(0, 0.4, 0.1, 0.46, 0.5, 0.42), Wt);
    b.add(G.ball, M(0, 0.86, 0, 0.5, 0.46, 0.46), Gy); b.add(G.ball, M(0, 0.84, 0.08, 0.4, 0.34, 0.36), Wt);
    eyes(0.9, 0.26, 0.09); b.add(G.cone, M(0, 0.82, 0.3, 0.08, 0.12, 0.06, 0, Math.PI / 2), C('#ff9f1c'));
    for (const s of [-1, 1]) { b.add(G.ball, M(s * 0.32, 0.48, 0, 0.08, 0.32, 0.16, 0, 0, s * 0.3), Gy); b.add(G.ball, M(s * 0.1, 0.04, 0.12, 0.14, 0.05, 0.2), C('#ff9f1c')); }
  } else {
    const Wt = C('#fffaf5'), Pk = C('#ffb3c7');
    b.add(G.ball, M(0, 0.32, 0, 0.5, 0.48, 0.6), Wt); legs('#fffaf5', 0.09, 0.14, 0.18);
    b.add(G.ball, M(0, 0.66, 0.24, 0.44, 0.42, 0.4), Wt);
    for (const s of [-1, 1]) { b.add(G.ball, M(s * 0.1, 1.0, 0.18, 0.12, 0.42, 0.08, 0, 0, s * -0.15), Wt); b.add(G.ball, M(s * 0.1, 1.0, 0.22, 0.06, 0.32, 0.04, 0, 0, s * -0.15), Pk); }
    b.add(G.ball, M(0, 0.62, 0.44, 0.06, 0.05, 0.04), Pk); eyes(0.7, 0.41, 0.1);
    t.add(G.ball, M(0, 0, 0, 0.2, 0.2, 0.2), Wt);
  }
  return PETG[kind] = { body: b.build(), tail: t.empty ? null : t.build(), tailAt: { dog: [0, 0.48, -0.36], cat: [0, 0.4, -0.34], dino: [0, 0.38, -0.3], bunny: [0, 0.34, -0.32] }[kind] };
}
function makePet(kind, name) {
  if (!PET_TYPES[kind]) return null;
  const geo = petGeo(kind), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const m = new THREE.Mesh(geo.body, solidMat); m.castShadow = true; body.add(m);
  let tail = null;
  if (geo.tail) { tail = new THREE.Group(); tail.position.set(...geo.tailAt); tail.add(new THREE.Mesh(geo.tail, solidMat)); body.add(tail); }
  // 우주와 바닷속에서 쓰는 동그란 헬멧
  const helm = new THREE.Mesh(G.ball, new THREE.MeshStandardMaterial({ color: '#d6f0ff', transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false }));
  helm.scale.setScalar(0.85); helm.position.set(0, 0.72, 0.3); helm.visible = false; body.add(helm);
  const hitBall = new THREE.Mesh(G.ball, new THREE.MeshBasicMaterial({ visible: false })); hitBall.scale.setScalar(1.5); hitBall.position.y = 0.55; g.add(hitBall);
  scene.add(g); g.visible = false;
  return { kind, name, g, body, tail, helm, pos: g.position, heading: 0, t: Math.random() * 5, act: 'idle', actT: 0, place: '', moving: 0, fetch: null };
}
// 따라다니기 (내 반려동물도, 친구의 반려동물도 같은 방법으로)
const _pt = new THREE.Vector3();
function petFollow(pet, ownerPos, ownerHeading, ownerMode, place, sc, dt) {
  const hide = ownerMode === 'rocket' || ownerMode === 'drive' || ownerMode === 'elev' || ownerMode === 'sled' || ownerMode === 'coaster' || ownerMode === 'dinoride' || ownerMode === 'ride';
  pet.g.visible = !hide;
  if (hide) { pet.place = ''; return; }
  pet.t += dt;
  const air = ownerMode === 'cloud' || ownerMode === 'fly' || ownerMode === 'fall' || ownerMode === 'transform' || ownerMode === 'zip' || ownerMode === 'dive';
  const ox = -0.9 * sc, oz = -1.3 * sc, c = Math.cos(ownerHeading), s = Math.sin(ownerHeading);
  _pt.set(ownerPos.x + ox * c + oz * s, ownerPos.y, ownerPos.z - ox * s + oz * c);
  if (pet.fetch && pet.fetch.phase !== 'done') _pt.copy(pet.fetch.phase === 'go' ? pet.fetch.ball.position : ownerPos);
  const d = Math.hypot(_pt.x - pet.pos.x, _pt.z - pet.pos.z);
  if (pet.place !== place || d > 25 * Math.max(1, sc) || Math.abs(ownerPos.y - pet.pos.y) > 30) { pet.pos.copy(_pt); pet.place = place; }
  const sp = Math.min(d * 3, (air ? 30 : 9) * Math.max(0.4, sc));
  if (d > 0.5 * sc || pet.fetch) {
    const dx = (_pt.x - pet.pos.x) / (d || 1), dz = (_pt.z - pet.pos.z) / (d || 1);
    pet.pos.x += dx * sp * dt; pet.pos.z += dz * sp * dt;
    pet.heading = angDamp(pet.heading, Math.atan2(dx, dz), 8, dt);
    pet.moving = damp(pet.moving, 1, 8, dt);
  } else { pet.moving = damp(pet.moving, 0, 6, dt); pet.heading = angDamp(pet.heading, ownerHeading, 3, dt); }
  if (air) pet.pos.y = damp(pet.pos.y, ownerPos.y + 0.6 * sc, 5, dt);
  else {
    const gy = groundAt(pet.pos.x, pet.pos.z, pet.pos.y + 0.5);
    pet.pos.y = gy;
    pushOutBuildings(pet.pos, 0.3 * sc, pet.pos.y);
  }
  pet.g.rotation.y = pet.heading; pet.g.scale.setScalar(sc);
  // 움직임
  const B = pet.body;
  B.position.y = 0; B.rotation.set(0, 0, 0);
  if (pet.actT > 0) { pet.actT -= dt; if (pet.actT <= 0) pet.act = 'idle'; }
  if (pet.act === 'happy') { B.position.y = Math.abs(Math.sin(pet.t * 10)) * 0.3; }
  else if (pet.act === 'spin') { B.rotation.y = pet.t * 12; B.position.y = Math.abs(Math.sin(pet.t * 6)) * 0.5; }
  else if (pet.act === 'eat') { B.rotation.x = 0.35 + Math.sin(pet.t * 14) * 0.08; }
  else if (air) { B.rotation.x = -0.3; B.position.y = Math.sin(pet.t * 3) * 0.1; }
  else if (pet.moving > 0.2) B.position.y = Math.abs(Math.sin(pet.t * 11)) * 0.12 * pet.moving;
  else B.position.y = Math.abs(Math.sin(pet.t * 2)) * 0.02;
  if (pet.tail) pet.tail.rotation.y = Math.sin(pet.t * (pet.act === 'happy' ? 22 : 8)) * 0.6;
  pet.helm.visible = SPACE.mode === 'space' || SPACE.mode === 'moon' || SPACE.mode === 'mars' || SPACE.mode === 'sea';
}
// ---------- 내 반려동물 ----------
const PET = { me: null, key: '', ball: null, dismissed: false };
function petSync() {
  const a = curAvatar(), key = (a.pet || 'none') + '|' + (a.petName || '');
  if (key === PET.key) return;
  PET.key = key;
  if (PET.me) { scene.remove(PET.me.g); PET.me = null; }
  if (PET_TYPES[a.pet]) PET.me = makePet(a.pet, a.petName || PET_TYPES[a.pet].name);
  if (PET.me && playing) { PET.me.pos.copy(P.pos); }
}
function petTick(dt) {
  if (!playing) { if (PET.me) PET.me.g.visible = false; return; }
  petSync();
  const pet = PET.me; if (!pet) return;
  if (PET.dismissed) { pet.g.visible = false; return; }
  petFollow(pet, P.pos, P.heading, P.mode, typeof myPlace === 'function' ? myPlace() : '', P.scale, dt);
  // 공 가지고 오기
  const f = pet.fetch;
  if (f) {
    f.t += dt;
    if (f.phase === 'fly') {
      const k = Math.min(1, f.t / 0.9);
      f.ball.position.lerpVectors(f.from, f.to, k); f.ball.position.y += Math.sin(k * Math.PI) * 3;
      if (k >= 1) { f.phase = 'go'; f.t = 0; }
    }
    if (f.phase === 'go' && Math.hypot(pet.pos.x - f.ball.position.x, pet.pos.z - f.ball.position.z) < 0.7) { f.phase = 'back'; Snd.tone(PET_TYPES[pet.kind].sound[0], 0.15, 'triangle', 0.1); }
    if (f.phase === 'back') { f.ball.position.set(pet.pos.x + Math.sin(pet.heading) * 0.5, pet.pos.y + 0.55, pet.pos.z + Math.cos(pet.heading) * 0.5); if (Math.hypot(pet.pos.x - P.pos.x, pet.pos.z - P.pos.z) < 1.4) { f.phase = 'done'; scene.remove(f.ball); petLove(1, '공을 물어 왔어요! 🎾'); pet.act = 'happy'; pet.actT = 1.5; pet.fetch = null; } }
    if (f.t > 12) { scene.remove(f.ball); pet.fetch = null; }
  }
  // 가끔 혼자 소리 내요
  if (Math.random() < dt * 0.04 && pet.g.visible) say(pet, pick(['🐾', '💗', '♪', '😊']), 1.2);
}
function petNear() { const p = PET.me; return p && p.g.visible && !p.fetch && p.pos.distanceTo(P.pos) < 2.4 * Math.max(1, P.scale) ? p : null; }
function petLove(n, msg) {
  const p = PET.me; if (!p) return;
  save.petLove = save.petLove || {};
  const k = p.kind + ':' + p.name;
  save.petLove[k] = (save.petLove[k] || 0) + n; store();
  for (let i = 0; i < 10; i++) PS.emit(p.pos.x + rand(-0.3, 0.3), p.pos.y + 1, p.pos.z + rand(-0.3, 0.3), rand(-0.5, 0.5), rand(1, 2), rand(-0.5, 0.5), 1, pick(['#ff6fae', '#ff4f6d']));
  toast(`${PET_TYPES[p.kind].icon} ${p.name} ${msg} 💗 사랑 ${save.petLove[k]}`);
}
function petMenu() {
  const p = PET.me; if (!p) return;
  const T = PET_TYPES[p.kind];
  sheet(`${T.icon} ${p.name}랑 무엇을 할까요?`, [
    { icon: '🍖', label: '밥 주기', sub: '냠냠 맛있게', fn: () => { p.act = 'eat'; p.actT = 1.6; Snd.tone(T.sound[0], 0.12, 'triangle', 0.1); Snd.tone(T.sound[1], 0.12, 'triangle', 0.1, 0, 0.15); say(p, '냠냠~ 😋', 1.6); setTimeout(() => petLove(1, '배불러요!'), 1200); } },
    { icon: '🤚', label: '쓰다듬기', sub: '살살 쓰담쓰담', fn: () => { p.act = 'happy'; p.actT = 1.4; P.cheerT = 1; say(p, pick(['헤헤 좋아! 💗', '♪~', '더 해 줘! 😊']), 1.6); Snd.tone(T.sound[1], 0.2, 'sine', 0.1); petLove(1, '기분 최고!'); } },
    { icon: '🎾', label: '공 던지기', sub: '멀리 던지면 물어 와요', fn: petThrow },
    { icon: '🎵', label: '재주 부리기', sub: '빙글빙글 점프!', fn: () => { p.act = 'spin'; p.actT = 1.6; Snd.boing(); say(p, '짜잔~! ✨', 1.5); setTimeout(() => petLove(1, '재주를 부렸어요!'), 1500); } },
    { icon: '👋', label: '펫 내보내기', sub: '집으로 쉬러 보내요', fn: () => { PET.dismissed = true; p.g.visible = false; Snd.click(); toast(`👋 ${p.name}(을)를 집으로 보냈어요!`); } },
  ]);
}
function petThrow() {
  const p = PET.me; if (!p || p.fetch) return;
  const ball = new THREE.Mesh(G.ball, mat('#d7f542')); ball.scale.setScalar(0.28); scene.add(ball);
  const from = P.pos.clone().add(new THREE.Vector3(0, 1.4 * P.scale, 0));
  let to = P.pos.clone().add(new THREE.Vector3(Math.sin(P.heading) * 9, 0, Math.cos(P.heading) * 9));
  to.y = groundAt(to.x, to.z, P.pos.y + 1) + 0.15;
  ball.position.copy(from);
  p.fetch = { ball, from, to, t: 0, phase: 'fly' };
  P.cheerT = 0.6; Snd.tone(600, 0.15, 'triangle', 0.1, 900); say(P, `${p.name}, 가져와! 🎾`, 1.4);
}

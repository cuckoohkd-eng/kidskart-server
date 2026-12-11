'use strict';
// ===== 꼬마 시티 탐험 (놀이터와 낚시): 마을 북쪽 🛝 놀이터 (그네·시소·미끄럼틀·정글짐·모래놀이) + 🎣 낚시터와 물고기 도감 =====
SW.fish = SW.fish && typeof SW.fish === 'object' ? SW.fish : {};
const PK = { world: null, g: null, o: null, swing: null, seesaw: null, slidePath: null, slideFoot: null, sand: null, gym: null, pond: null, spots: [], friend: null, told: false, fish: null, aquarium: null };
Object.assign(ITEMS, { catch: { icon: '🐟', name: '잡은 물고기' }, grill: { icon: '🍱', name: '생선구이 도시락' } });
{
  const _mim = makeItemMesh;
  makeItemMesh = function (kind) {
    if (kind === 'catch') return _mim('fish');
    if (kind === 'grill') { const b = new Batch(); b.add(G.box, M(0, -0.02, 0.12, 0.42, 0.08, 0.3), C('#ffffff')); b.add(G.ball, M(-0.06, 0.04, 0.12, 0.24, 0.08, 0.12), C('#d9973c')); b.add(G.ball, M(0.12, 0.04, 0.12, 0.12, 0.08, 0.12), C('#ffffff')); b.add(G.ball, M(0.12, 0.06, 0.08, 0.06, 0.06, 0.06), C('#e8384f')); const m = new THREE.Mesh(b.build(), solidMat); m.castShadow = true; return m; }
    return _mim(kind);
  };
}
const pkNear = (x, z, r) => Math.hypot(P.pos.x - x, P.pos.z - z) < r;
const pkStar = (n, msg) => { save.stars = (save.stars | 0) + n; store(); if (typeof renderMission === 'function') renderMission(); if (msg) toast(msg); };
const pkDay = () => Math.floor(Date.now() / 86400000);

// ---------- 🐟 물고기 (30종) ----------
// [키, 아이콘, 이름, 사는 곳(sea/pond/all), 드물기 1~4]
const FISH = [
  ['mackerel', '🐟', '고등어', 'sea', 1], ['squid', '🦑', '오징어', 'sea', 2], ['octopus', '🐙', '문어', 'sea', 2], ['puffer', '🐡', '복어', 'sea', 2], ['crab', '🦀', '꽃게', 'sea', 1],
  ['shrimp', '🦐', '새우', 'sea', 1], ['tropical', '🐠', '열대어', 'sea', 2], ['shark', '🦈', '아기 상어', 'sea', 3], ['whale', '🐋', '아기 고래', 'sea', 4], ['turtle', '🐢', '바다거북', 'sea', 3],
  ['lobster', '🦞', '바닷가재', 'sea', 3], ['starfish', '⭐', '불가사리', 'sea', 1], ['shell', '🐚', '소라', 'sea', 1], ['dolphin', '🐬', '아기 돌고래', 'sea', 4], ['seal', '🦭', '아기 물개', 'sea', 4],
  ['goldfish', '🐠', '금붕어', 'pond', 1], ['carp', '🐟', '잉어', 'pond', 1], ['catfish', '🐟', '메기', 'pond', 2], ['frog', '🐸', '개구리', 'pond', 1], ['tadpole', '🫧', '올챙이', 'pond', 1],
  ['crayfish', '🦞', '가재', 'pond', 2], ['snail', '🐌', '우렁이', 'pond', 2], ['duck', '🦆', '아기 오리 (놓아줘요!)', 'pond', 3], ['eel', '🐍', '뱀장어', 'pond', 3], ['koi', '🎏', '비단잉어', 'pond', 3],
  ['boot', '👢', '장화 (꽝!)', 'all', 1], ['can', '🥫', '깡통 (꽝!)', 'all', 1], ['weed', '🌿', '물풀 (꽝!)', 'all', 1], ['gold', '🌟', '황금 물고기', 'all', 4], ['chest', '📦', '보물 상자', 'all', 4],
];
const fishOf = k => FISH.find(f => f[0] === k);
const fishCaught = () => FISH.filter(f => SW.fish[f[0]]).length;
function fishPick(hab) {
  const pool = FISH.filter(f => f[3] === hab || f[3] === 'all'), w = pool.map(f => [0, 10, 5, 2, 0.6][f[4]]);
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
  return pool[0];
}
function fishAlbum() {
  const n = fishCaught();
  sheet(`🐟 물고기 도감 (${n} / ${FISH.length})`, FISH.map(([k, ic, name, hab]) => {
    const c = SW.fish[k] | 0;
    return { icon: c ? ic : '❓', label: c ? name : '???', sub: c ? `${c}마리 · ${hab === 'sea' ? '바다' : hab === 'pond' ? '연못' : '어디서나'}` : hab === 'sea' ? '바다에서 낚아요' : hab === 'pond' ? '연못에서 낚아요' : '어디서나', done: !c };
  }));
}

// ---------- 놀이터 짓기 ----------
function parkBuild() {
  PK.world = world;
  const g = PK.g = new THREE.Group(); world.group.add(g);
  const snowy = world.T.top === 'snow', px = Math.round(world.size * 0.22), pz = -world.RW / 2 - 13;
  PK.o = { x: px, z: pz };
  const b = new Batch(), gl = new Batch();
  // 바닥 (말랑 고무 바닥) + 울타리
  b.add(G.box, M(px, 0.03, pz, 26, 0.06, 14), C(snowy ? '#e6f0ff' : '#7fd06a'));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) b.add(G.box, M(px - 10 + i * 4, 0.065, pz - 4 + j * 4, 3.8, 0.02, 3.8), C(['#ff8fc8', '#7fd4ff', '#ffe066', '#9be88a'][(i + j) % 4]));
  fence(b, px - 13, pz - 7, px + 13, pz + 7, 0, '#ffffff');
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.54), signMat('🛝 꼬마 놀이터', '#ff6fae', '#ffffff')); sg.position.set(px, 2.4, pz - 7.0); g.add(sg);
  for (const s of [-2.2, 2.2]) b.add(G.box, M(px + s, 1.1, pz - 7.1, 0.18, 2.2, 0.18), C('#ffffff'));
  // 그네 (두 개)
  const sx = px - 8, sz = pz - 1;
  for (const e of [-2.6, 2.6]) for (const t of [-1, 1]) b.add(G.box, M(sx + e, 1.75, sz + t * 0.9, 0.16, 3.6, 0.16, 0, t * 0.25), C('#e8384f'));
  b.add(G.cyl, M(sx, 3.45, sz, 0.18, 5.4, 0.18, 0, 0, Math.PI / 2), C('#3d9bff'));
  PK.swing = { x: sx, z: sz, pivot: 3.4, len: 2.5, seats: [-1.2, 1.2].map(off => {
    const grp = new THREE.Group(); grp.position.set(sx + off, 3.4, sz); g.add(grp);
    for (const cx of [-0.32, 0.32]) { const ch = new THREE.Mesh(G.cyl, mat('#9aa0ad')); ch.scale.set(0.04, 2.5, 0.04); ch.position.set(cx, -1.25, 0); grp.add(ch); }
    const seat = new THREE.Mesh(G.box, mat('#ffd23f')); seat.scale.set(0.8, 0.1, 0.42); seat.position.y = -2.5; grp.add(seat);
    return { off, grp, th: 0, A: 0.15, ph: Math.random() * 6 };
  }), me: null, best: 0 };
  // 시소
  const ex = px - 1, ez = pz + 3.5;
  b.add(G.cone, M(ex, 0.35, ez, 0.8, 0.7, 0.8), C('#9aa0ad'));
  const plank = new THREE.Group(); plank.position.set(ex, 0.72, ez); g.add(plank);
  const pb = new Batch(); pb.add(G.box, M(0, 0, 0, 5.6, 0.14, 0.5), C('#ff9f43')); for (const s of [-2.3, 2.3]) { pb.add(G.box, M(s, 0.05, 0, 0.6, 0.12, 0.6), C('#3d9bff')); pb.add(G.cyl, M(s + (s < 0 ? 0.35 : -0.35), 0.4, 0, 0.06, 0.6, 0.06), C('#e8384f')); pb.add(G.cyl, M(s + (s < 0 ? 0.35 : -0.35), 0.7, 0, 0.06, 0.6, 0.06, 0, 0, Math.PI / 2), C('#e8384f')); }
  plank.add(new THREE.Mesh(ownGeo(pb.build()), solidMat));
  PK.seesaw = { x: ex, z: ez, plank, ang: 0, tgt: 0.28, me: false, bounces: 0 };
  // 미끄럼틀
  const lx = px + 5, lz = pz - 3;
  for (const t of [-0.6, 0.6]) for (const u of [-0.6, 0.6]) b.add(G.box, M(lx + t, 1.3, lz + u, 0.15, 2.6, 0.15), C('#3d9bff'));
  b.add(G.box, M(lx, 2.6, lz, 1.5, 0.15, 1.5), C('#ffd23f'));
  b.add(G.pyr, M(lx, 3.6, lz, 1.9, 1.0, 1.9), C('#e8384f'));
  for (let k = 0; k < 7; k++) b.add(G.box, M(lx, 0.3 + k * 0.36, lz - 0.85 - k * 0.05, 1.1, 0.06, 0.12), C('#ffffff'));
  for (const t of [-0.6, 0.6]) b.add(G.box, M(lx + t, 1.3, lz - 1.0, 0.08, 2.6, 0.08, 0, -0.08), C('#ffffff'));
  const path = [];
  for (let i = 0; i <= 30; i++) { const t = i / 30, a = t * Math.PI * 0.9; path.push(new THREE.Vector3(lx + Math.sin(a) * 2.2 * t + t * 0.5, 2.75 * (1 - t) * (1 - t * 0.2) + 0.25, lz + 0.8 + t * 4.2)); }
  for (let i = 0; i < 30; i++) { const a = path[i], q = path[i + 1], len = a.distanceTo(q), h = Math.atan2(q.x - a.x, q.z - a.z), pt = Math.asin(clamp((a.y - q.y) / len, -1, 1)); b.add(G.box, M((a.x + q.x) / 2, (a.y + q.y) / 2 - 0.12, (a.z + q.z) / 2, 1.1, 0.12, len + 0.05, h, pt), C('#ffd23f')); for (const s of [-0.55, 0.55]) b.add(G.box, M((a.x + q.x) / 2 + Math.cos(h) * s, (a.y + q.y) / 2, (a.z + q.z) / 2 - Math.sin(h) * s, 0.08, 0.25, len + 0.05, h, pt), C('#ff9f43')); }
  PK.slidePath = path; PK.slideFoot = { x: lx, z: lz - 1.6 };
  // 정글짐 (점프로 한 층씩 올라가요)
  const jx = px + 9.5, jz = pz + 2.5;
  for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) b.add(G.cyl, M(jx - 1.6 + i * 1.6, 1.5, jz - 1.6 + j * 1.6, 0.12, 3, 0.12), C(['#e8384f', '#3d9bff', '#34c759'][(i + j) % 3]));
  for (const [lvl, top] of [[1, 1.0], [2, 2.0], [3, 3.0]]) {
    const w = 3.2 - (lvl - 1) * 0.8;
    b.add(G.box, M(jx, top - 0.05, jz, w, 0.1, w), C(lvl === 3 ? '#ffd23f' : '#ffffff'));
    world.roofs.push({ x0: jx - w / 2, x1: jx + w / 2, z0: jz - w / 2, z1: jz + w / 2, roofY: top, park: true });
  }
  b.add(G.cyl, M(jx, 3.6, jz, 0.05, 1.2, 0.05), C('#ffffff')); gl.add(G.box, M(jx + 0.3, 4.0, jz, 0.6, 0.35, 0.03), C('#ff4f6d'));
  PK.gym = { x: jx, z: jz, top: 3.0, done: false };
  // 모래놀이터
  const ax = px + 1, az = pz - 3.5;
  b.add(G.box, M(ax, 0.12, az, 5, 0.24, 4), C('#c9b08a')); b.add(G.box, M(ax, 0.2, az, 4.4, 0.06, 3.4), C(snowy ? '#f7faff' : '#f2d39b'));
  b.add(G.cyl, M(ax + 1.6, 0.4, az + 1.1, 0.5, 0.35, 0.5), C('#e8384f')); b.add(G.box, M(ax - 1.5, 0.3, az - 1.0, 0.7, 0.12, 0.25, 0.6), C('#3d9bff'));
  PK.sand = { x: ax, z: az, stage: 0, grp: null, digT: 0 };
  // 🎣 연못 (눈 마을은 얼음 연못)
  const cx = px + 22, cz = pz;
  b.add(G.cyl, M(cx, 0.05, cz, 14, 0.1, 14), C('#9aa0ad'));
  for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; b.add(G.sph, M(cx + Math.cos(a) * 6.8, 0.25, cz + Math.sin(a) * 6.8, 1.1, 0.6, 1.1), C(k % 2 ? '#8a8f9c' : '#a4a9b5')); }
  const water = new THREE.Mesh(ownGeo(new THREE.CircleGeometry(6.3, 40).rotateX(-Math.PI / 2)), new THREE.MeshStandardMaterial({ color: snowy ? '#cfe8ff' : '#3fa9e6', roughness: 0.15, transparent: true, opacity: 0.92 })); water.position.set(cx, 0.12, cz); g.add(water);
  if (snowy) b.add(G.cyl, M(cx, 0.13, cz - 3.5, 1.4, 0.02, 1.4), C('#1f5f9a'));
  for (let k = 0; k < 5; k++) { const a = k * 1.3; b.add(G.cyl, M(cx + Math.cos(a) * 3.5, 0.13, cz + Math.sin(a) * 3.5 - 1, 1.2, 0.02, 1.2), C(snowy ? '#e6f3ff' : '#5cbf4a')); }
  b.add(G.box, M(cx, 0.3, cz + 5.0, 1.6, 0.12, 3.4), C('#a8794a'));
  for (const s of [-0.75, 0.75]) b.add(G.cyl, M(cx + s, 0.2, cz + 3.4, 0.14, 0.6, 0.14), C('#8a5a3c'));
  const fs = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.26), signMat(snowy ? '🎣 얼음 낚시터' : '🎣 연못 낚시터', '#3d9bff', '#ffffff')); fs.position.set(cx, 1.9, cz - 7.3); g.add(fs);
  for (const s of [-1.6, 1.6]) b.add(G.box, M(cx + s, 0.95, cz - 7.35, 0.12, 1.9, 0.12), C('#8a5a3c'));
  world.piers.push({ x0: cx - 0.8, x1: cx + 0.8, z0: cz + 3.3, z1: cz + 6.7, y: 0.36 });
  PK.pond = { x: cx, z: cz, r: 6.3, water, snowy };
  // 낚시 자리: 연못 + 바다 선착장 끝
  PK.spots = [{ x: cx, z: cz + 3.6, y: 0.36, hx: 0, hz: -1, hab: 'pond' }];
  for (const p of world.piers) if (!PK.spots.some(s => Math.hypot(s.x - (p.x0 + p.x1) / 2, s.z - p.z1) < 4) && world.seaZ !== undefined && p.z1 > world.seaZ - 10) PK.spots.push({ x: (p.x0 + p.x1) / 2, z: p.z1 - 0.8, y: p.y, hx: 0, hz: 1, hab: 'sea' });
  g.add(new THREE.Mesh(ownGeo(b.build()), solidMat)).castShadow = true;
  if (!gl.empty) g.add(new THREE.Mesh(ownGeo(gl.build()), glowMat));
  // 놀이터 친구 지아
  const fr = makePerson(Object.assign(randomPersonOpts(), { name: '지아', hair: 'pigtail', hairColor: '#3b2a20', shirt: '#ffd23f', pants: '#ff8fc8', bottom: 'skirt' }));
  fr.g.position.set(ex + 3.2, 0, ez + 1.2); g.add(fr.g);
  PK.friend = { p: fr, pos: fr.g.position, said: 0, home: new THREE.Vector3(ex + 3.2, 0, ez + 1.2) };
}

// ---------- 놀이 ----------
function swingStart() {
  const S = PK.swing, seat = S.seats[0];
  P.mode = 'swing'; P.vel.set(0, 0, 0); S.me = seat; seat.A = Math.max(seat.A, 0.12); uiKey = '';
  Snd.boing(); toast('🙌 그네! "더 높이" 버튼을 눌러요 · 조이스틱을 움직이면 내려요');
}
function swingPump() {
  const S = PK.swing, s = S.me; if (!s) return;
  const good = Math.abs(Math.sin(s.ph)) > 0.6;
  s.A = Math.min(1.15, s.A + (good ? 0.14 : 0.06));
  Snd.tone(good ? 700 : 500, 0.15, 'sine', 0.08, good ? 1000 : 600);
  if (good) say(P, pick(['영차! ⬆️', '슝~!', '더 높이~!']), 0.9);
  if (s.A > 1.0 && !S.best) { S.best = 1; Snd.fanfare(); pkStar(2, '🌈 하늘까지 닿겠어요! 그네 대장 ⭐ +2'); }
}
function seesawStart() {
  const E = PK.seesaw; E.me = true; P.mode = 'seesaw'; P.vel.set(0, 0, 0); uiKey = '';
  const pet = typeof PET !== 'undefined' && PET.me;
  Snd.boing(); toast(pet ? `🐾 ${pet.name}랑 시소! "쿵!" 버튼을 눌러요` : '👧 지아랑 시소! "쿵!" 버튼을 눌러요');
  say(PK.friend, pet ? `${pet.name}이도 같이 타네! 😆` : '같이 타자! 시소 시소~ 🎵', 2);
}
function seesawBump() {
  const E = PK.seesaw;
  if (E.ang > 0.12) { E.tgt = -0.3; E.bounces++; Snd.tone(220, 0.15, 'sine', 0.2, 120); P.cheerT = 0.6; say(P, pick(['쿵! 😆', '올라간다~ ⬆️', '꺄르르~']), 0.9); PS.burst(P.pos.x, 0.3, P.pos.z, 8, ['#e8dcc6', '#ffffff'], 2); if (E.bounces === 10) pkStar(1, '⚖️ 시소 10번! 사이좋게 놀았어요 ⭐ +1'); }
  else say(P, '지금은 위에 있어요! 기다려~', 0.9);
}
function sandCastle() {
  const A = PK.sand; A.stage = (A.stage + 1) % 5;
  if (A.grp) { PK.g.remove(A.grp); A.grp = null; }
  Snd.tone(300 + A.stage * 80, 0.2, 'triangle', 0.1); P.cheerT = 0.8;
  PS.burst(A.x, 0.5, A.z, 20, ['#f2d39b', '#e2b97a'], 2.5);
  if (A.stage === 0) { say(P, '파도가 와서 무너졌다~ 다시 쌓자! 🌊', 1.8); return; }
  const b = new Batch(), sc = '#e9c486', y = 0.23;
  b.add(G.cyl, M(A.x, y + 0.2, A.z, 2.2, 0.4, 1.8), C(sc));
  if (A.stage >= 2) b.add(G.box, M(A.x, y + 0.65, A.z, 1.2, 0.5, 1.0), C(sc));
  if (A.stage >= 3) for (const [dx, dz] of [[-0.8, -0.6], [0.8, -0.6], [-0.8, 0.6], [0.8, 0.6]]) { b.add(G.cyl, M(A.x + dx, y + 0.75, A.z + dz, 0.4, 0.7, 0.4), C(sc)); b.add(G.cone, M(A.x + dx, y + 1.25, A.z + dz, 0.45, 0.3, 0.45), C('#d9b071')); }
  if (A.stage >= 4) { b.add(G.cyl, M(A.x, y + 1.6, A.z, 0.03, 1.2, 0.03), C('#ffffff')); b.add(G.box, M(A.x + 0.2, y + 2.0, A.z, 0.4, 0.25, 0.02), C('#ff4f6d')); }
  A.grp = new THREE.Mesh(ownGeo(b.build()), solidMat); PK.g.add(A.grp);
  say(P, ['', '모래를 꾹꾹~ 🏖️', '성벽을 쌓아요! 🧱', '탑이 네 개! 🏰', '짜잔! 모래성 완성! 🚩'][A.stage], 1.6);
  if (A.stage === 4) { Snd.fanfare(); if (SW.castleDay !== pkDay()) { SW.castleDay = pkDay(); pkStar(2, '🏰 멋진 모래성 완성! ⭐ +2'); } }
}
function sandDig() {
  const A = PK.sand; if (A.digT > 0) return;
  A.digT = 1.4; Snd.tone(180, 0.15, 'triangle', 0.15, 90); P.cheerT = 0.4;
  for (let i = 0; i < 18; i++) PS.emit(P.pos.x, 0.3, P.pos.z, rand(-2, 2), rand(1.5, 3.5), rand(-2, 2), 0.8, pick(['#f2d39b', '#e2b97a']));
  setTimeout(() => {
    const t = pick([['🐚', '예쁜 조개껍데기'], ['🪙', '반짝 동전'], ['🦖', '공룡 장난감'], ['💍', '보석 반지'], ['🐞', '무당벌레 (안녕~ 놓아줘요)'], ['🪨', '동글동글 돌멩이']]);
    Snd.pop(); say(P, `${t[0]} ${t[1]}을(를) 찾았다!`, 2);
    if (SW.sandDay !== pkDay()) { SW.sandDay = pkDay(); SW.sandN = 0; }
    if ((SW.sandN | 0) < 5) { SW.sandN = (SW.sandN | 0) + 1; pkStar(1, `${t[0]} 모래 속 보물! ⭐ +1`); } else toast(`${t[0]} ${t[1]}`);
  }, 900);
}

// ---------- 🎣 낚시 ----------
function fishStart(spot) {
  P.mode = 'fish'; P.vel.set(0, 0, 0); P.pos.set(spot.x, spot.y, spot.z); P.heading = Math.atan2(spot.hx, spot.hz); uiKey = '';
  cam.yaw = P.heading + Math.PI; cam.pitch = 0.42; cam.tDist = 7;
  if (!PK.rod) {
    const rod = new THREE.Group(), m = new THREE.Mesh(G.cyl, mat('#8a5a3c')); m.scale.set(0.05, 2.2, 0.05); m.position.y = 1.1; rod.add(m);
    const tip = new THREE.Object3D(); tip.position.y = 2.2; rod.add(tip); rod.userData.tip = tip;
    const bob = new THREE.Group(); const b1 = new THREE.Mesh(G.ball, mat('#e8384f')); b1.scale.setScalar(0.22); bob.add(b1); const b2 = new THREE.Mesh(G.ball, mat('#ffffff')); b2.scale.setScalar(0.18); b2.position.y = 0.1; bob.add(b2); scene.add(bob);
    const lg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: '#ffffff' })); line.frustumCulled = false; scene.add(line);
    PK.rod = { rod, bob, line };
  }
  P.person.handR.add(PK.rod.rod); PK.rod.rod.rotation.set(-1.0, 0, 0); PK.rod.rod.visible = true;
  PK.fish = { spot, st: 'cast', t: 0, wait: 0, from: new THREE.Vector3(), to: new THREE.Vector3(spot.x + spot.hx * 4.5, spot.y > 0.5 ? 0 : 0.14, spot.z + spot.hz * 4.5) };
  if (spot.hab === 'pond') PK.fish.to.set(spot.x + spot.hx * 3.6, 0.14, spot.z + spot.hz * 3.6);
  Snd.tone(900, 0.25, 'sine', 0.08, 300);
  toast('🎣 찌가 쏙 들어가면 "당겨!" 버튼! · 조이스틱을 움직이면 그만해요');
}
function fishEnd() {
  PK.fish = null; if (PK.rod) { PK.rod.rod.visible = false; PK.rod.bob.visible = false; PK.rod.line.visible = false; }
  if (P.mode === 'fish') { P.mode = 'walk'; uiKey = ''; }
}
function fishPull() {
  const F = PK.fish; if (!F) return;
  if (F.st === 'wait') { F.st = 'cast'; F.t = 0; Snd.bump(); say(P, '앗, 너무 빨랐어요! 다시~ 🎣', 1.4); return; }
  if (F.st !== 'bite') return;
  F.st = 'reel'; F.t = 0;
  const f = fishPick(F.spot.hab), first = !SW.fish[f[0]];
  SW.fish[f[0]] = (SW.fish[f[0]] | 0) + 1; store();
  const junk = f[2].includes('꽝'), n = fishCaught();
  PS.burst(F.to.x, 0.4, F.to.z, 40, ['#ffffff', '#bfe8ff'], 4); Snd.water();
  setTimeout(() => {
    if (junk) { Snd.bump(); say(P, `${f[1]} ${f[2]} 😅`, 2); toast(first ? `${f[1]} ${f[2]} 도감에 올렸어요 (${n}/${FISH.length})` : `${f[1]} 앗, ${f[2]}`); }
    else {
      Snd.fanfare(); P.cheerT = 1.8; say(P, `${f[1]} ${f[2]} 잡았다!`, 2.2);
      if (!f[2].includes('놓아줘요') && f[0] !== 'chest') takeItem('catch');
      const star = first ? (f[4] >= 4 ? 3 : 1) : 0;
      if (f[0] === 'chest') pkStar(3, '📦 물속 보물 상자! 반짝반짝 ⭐ +3');
      else if (star) pkStar(star, `${f[1]} ${f[2]} 처음 잡았어요! 도감 ${n}/${FISH.length} ⭐ +${star}`);
      else toast(`${f[1]} ${f[2]} 또 잡았어요! (${SW.fish[f[0]]}마리)`);
      if (n === FISH.length) setTimeout(() => { Snd.fanfare(); pkStar(20, '🏆 물고기 도감 완성! 낚시 왕 ⭐ +20'); }, 1500);
    }
    PK.fishShow = { e: f[1], t: 1.6 };
  }, 350);
}
function fishTick(dt) {
  const F = PK.fish, R = PK.rod; if (!F || !R) return;
  if (P.mode !== 'fish') { fishEnd(); return; }
  const inp = moveInput(); if (inp.m > 0.6) { fishEnd(); toast('🎣 낚시 끝!'); return; }
  const p = P.person; pose(p, 'idle', 1, time); p.armR.rotation.x = -1.2 + (F.st === 'reel' ? Math.sin(F.t * 20) * 0.3 : 0); p.armL.rotation.x = -0.9;
  p.g.position.copy(P.pos); p.g.rotation.y = P.heading;
  R.rod.updateMatrixWorld(true); const tip = R.rod.userData.tip.getWorldPosition(new THREE.Vector3());
  F.t += dt;
  if (F.st === 'cast') {
    const k = Math.min(1, F.t / 0.7); R.bob.visible = true;
    R.bob.position.lerpVectors(tip, F.to, k); R.bob.position.y += Math.sin(k * Math.PI) * 2;
    if (k >= 1) { F.st = 'wait'; F.t = 0; F.wait = rand(2.2, 5.5); Snd.tone(500, 0.12, 'sine', 0.06, 300); PS.burst(F.to.x, F.to.y, F.to.z, 10, ['#ffffff', '#bfe8ff'], 1.5); uiKey = ''; }
  } else if (F.st === 'wait') {
    R.bob.position.set(F.to.x, F.to.y + Math.sin(time * 3) * 0.04, F.to.z);
    if (F.t > F.wait) { F.st = 'bite'; F.t = 0; uiKey = ''; Snd.tone(1200, 0.08, 'square', 0.08); Snd.tone(1200, 0.08, 'square', 0.08, 0, 0.15); say(P, '❗ 왔다! 당겨!', 1.3); }
  } else if (F.st === 'bite') {
    R.bob.position.set(F.to.x, F.to.y - 0.15 - Math.abs(Math.sin(F.t * 18)) * 0.2, F.to.z);
    if (Math.random() < 0.5) PS.emit(F.to.x, F.to.y + 0.1, F.to.z, rand(-1, 1), rand(0.5, 1.5), rand(-1, 1), 0.4, '#ffffff');
    if (F.t > 1.6) { F.st = 'cast'; F.t = 0; Snd.bump(); say(P, '앗, 도망갔다~ 다시 던져요! 🎣', 1.5); uiKey = ''; }
  } else if (F.st === 'reel') {
    const k = Math.min(1, F.t / 0.6); R.bob.position.lerpVectors(F.to, tip, k); R.bob.position.y += Math.sin(k * Math.PI) * 1.2;
    if (F.t > 1.8) { F.st = 'cast'; F.t = 0; uiKey = ''; }
  }
  const pos = R.line.geometry.attributes.position; pos.setXYZ(0, tip.x, tip.y, tip.z); pos.setXYZ(1, R.bob.position.x, R.bob.position.y + 0.1, R.bob.position.z); pos.needsUpdate = true; R.line.visible = true;
}
// 잡은 물고기를 머리 위에 짜잔!
function fishShowTick(dt) {
  const s = PK.fishShow; if (!s) { if (PK.fishSpr) PK.fishSpr.visible = false; return; }
  if (!PK.fishSpr) { PK.fishSpr = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); scene.add(PK.fishSpr); }
  if (PK.fishSpr.userData.e !== s.e) { PK.fishSpr.userData.e = s.e; PK.fishSpr.material.map = canvasTex(128, 128, g => { g.font = '100px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s.e, 64, 70); }); PK.fishSpr.material.needsUpdate = true; }
  s.t -= dt; const k = 1 - Math.max(0, s.t) / 1.6;
  PK.fishSpr.visible = s.t > 0; PK.fishSpr.position.set(P.pos.x, P.pos.y + 2.6 + Math.sin(k * Math.PI) * 0.6, P.pos.z); PK.fishSpr.scale.setScalar(0.4 + Math.min(1, k * 3) * 1.1);
  if (s.t <= 0) PK.fishShow = null;
}

// ---------- 매 프레임 ----------
function parkTick(dt) {
  if (!world) return;
  if (PK.world !== world) { PK.fish = null; parkBuild(); }
  const S = PK.swing;
  for (const s of S.seats) {
    if (s !== S.me) s.A = Math.max(0.04, s.A * (1 - 0.3 * dt));
    else s.A *= (1 - 0.05 * dt);
    s.ph += dt * 2.0; s.th = s.A * Math.sin(s.ph); s.grp.rotation.x = s.th;
  }
  if (P.mode === 'swing' && S.me) {
    const s = S.me, L = 2.5;
    P.pos.set(S.x + s.off, S.pivot - Math.cos(s.th) * L, S.z - Math.sin(s.th) * L); P.heading = Math.PI;
    const p = P.person; p.g.position.copy(P.pos); p.g.position.y -= 0.45; p.g.rotation.set(-s.th, Math.PI, 0); pose(p, 'sit', 1, time); p.armL.rotation.z = 2.6; p.armR.rotation.z = -2.6;
    if (Math.abs(s.th) > 0.85 && Math.random() < dt * 4) PS.emit(P.pos.x, P.pos.y, P.pos.z, rand(-0.5, 0.5), rand(0, 1), rand(-0.5, 0.5), 0.6, pick(['#ffd23f', '#ffffff']));
    if (moveInput().m > 0.6 && Math.abs(s.th) < 0.5) { S.me = null; P.mode = 'walk'; P.pos.set(S.x + s.off, 0, S.z + 1.6); P.vel.set(0, 4, 2); P.onGround = false; p.g.rotation.set(0, 0, 0); uiKey = ''; say(P, '폴짝! 착지 성공 🙌', 1.2); }
  } else if (S.me && P.mode !== 'swing') S.me = null;
  // 시소
  const E = PK.seesaw;
  if (E.me && P.mode === 'seesaw') {
    if (E.tgt < 0 && E.ang < -0.25) E.tgt = 0.3;
    E.ang = damp(E.ang, E.tgt, 3.2, dt); E.plank.rotation.z = E.ang;
    const end = new THREE.Vector3(-2.3, 0.15, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), E.ang).add(E.plank.position);
    P.pos.copy(end); P.heading = Math.PI / 2;
    const p = P.person; p.g.position.copy(P.pos); p.g.position.y -= 0.35; p.g.rotation.set(0, Math.PI / 2, 0); pose(p, 'sit', 1, time); p.armL.rotation.x = p.armR.rotation.x = -1.2;
    const other = new THREE.Vector3(2.3, 0.15, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), E.ang).add(E.plank.position);
    const pet = typeof PET !== 'undefined' && PET.me;
    if (pet && pet.g.visible) { pet.pos.copy(other); pet.heading = -Math.PI / 2; pet.g.position.copy(other); pet.g.rotation.y = -Math.PI / 2; PK.friend.pos.lerp(PK.friend.home, 0.1); pose(PK.friend.p, 'cheer', 1, time); }
    else { PK.friend.pos.copy(other).setY(other.y - 0.35); PK.friend.p.g.rotation.y = -Math.PI / 2; pose(PK.friend.p, 'sit', 1, time); PK.friend.p.armL.rotation.x = PK.friend.p.armR.rotation.x = -1.2; }
    if (moveInput().m > 0.6) { E.me = false; P.mode = 'walk'; P.pos.set(E.x - 2.3, 0, E.z + 1.4); P.onGround = true; uiKey = ''; PK.friend.pos.copy(PK.friend.home); }
  } else {
    if (E.me && P.mode !== 'seesaw') E.me = false;
    E.ang = damp(E.ang, 0.28, 2, dt); E.plank.rotation.z = E.ang;
    const F = PK.friend; F.pos.copy(F.home); F.p.g.rotation.y = Math.atan2(P.pos.x - F.pos.x, P.pos.z - F.pos.z);
    F.p.phase += dt * 3; pose(F.p, 'idle', 1, time);
    if (playing && !SPACE.mode && !INT.active && F.pos.distanceTo(P.pos) < 4 && time - F.said > 12) { F.said = time; say(F, pick(['안녕! 나는 지아야 👋 같이 시소 타자!', '그네 높이높이 타 봤어? 🙌', '정글짐 꼭대기 깃발 잡아 봐! 🚩']), 2.6); }
  }
  // 정글짐 꼭대기
  const J = PK.gym;
  if (!J.done && P.mode === 'walk' && Math.abs(P.pos.y - J.top) < 0.15 && pkNear(J.x, J.z, 0.9)) { J.done = true; Snd.fanfare(); P.cheerT = 2; PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 50, ['#ff4f6d', '#ffd23f', '#ffffff'], 5); if (SW.gymDay !== pkDay()) { SW.gymDay = pkDay(); pkStar(2, '🚩 정글짐 꼭대기 정복! ⭐ +2'); } else toast('🚩 정글짐 꼭대기 정복!'); }
  if (J.done && P.pos.y < 0.5 && !pkNear(J.x, J.z, 3)) J.done = false;
  if (PK.sand.digT > 0) PK.sand.digT -= dt;
  // 연못 반짝
  if (Math.random() < dt * 2 && pkNear(PK.pond.x, PK.pond.z, 40)) PS.emit(PK.pond.x + rand(-5, 5), 0.2, PK.pond.z + rand(-5, 5), 0, 0.5, 0, 0.8, PK.pond.snowy ? '#ffffff' : '#bfe8ff');
  fishTick(dt); fishShowTick(dt);
  if (playing && !PK.told && !SPACE.mode && !INT.active) { PK.told = true; setTimeout(() => { if (playing) toast('🛝 마을 북쪽에 놀이터와 🎣 낚시터가 생겼어요! 🎒 메뉴 → 🧭 찾아가기'); }, 16000); }
}
function parkUrgent() {
  if (P.mode === 'swing') return { type: 'xw', icon: '⬆️', label: '더 높이!', fn: swingPump };
  if (P.mode === 'seesaw') return { type: 'xw', icon: '💥', label: '쿵!', fn: seesawBump };
  if (P.mode === 'fish' && PK.fish) return PK.fish.st === 'bite' ? { type: 'xw', icon: '❗', label: '당겨!', fn: fishPull } : { type: 'xw', icon: '🎣', label: PK.fish.st === 'wait' ? '기다려요…' : '던지는 중', fn: fishPull };
  return null;
}
function parkInteract() {
  if (!world || SPACE.mode || INT.active || P.mode !== 'walk' || P.pos.y > 0.8) return null;
  if (!PK.o) return null;
  for (const s of PK.spots) if (pkNear(s.x, s.z, 2.2) && Math.abs(P.pos.y - s.y) < 1.2) return { type: 'xw', icon: '🎣', label: '낚시하기', fn: () => fishStart(s) };
  const S = PK.swing; if (pkNear(S.x + S.seats[0].off, S.z, 2.4)) return { type: 'xw', icon: '🙌', label: '그네 타기', fn: swingStart };
  const E = PK.seesaw; if (pkNear(E.x - 2.3, E.z, 2.2)) return { type: 'xw', icon: '⚖️', label: '시소 타기', fn: seesawStart };
  if (pkNear(PK.slideFoot.x, PK.slideFoot.z, 1.8)) return { type: 'xw', icon: '🛝', label: '미끄럼틀 타기', fn: () => { P.pos.copy(PK.slidePath[0]); slideStart(PK.slidePath, '미끄럼틀 슝~! 🛝'); } };
  const A = PK.sand; if (pkNear(A.x, A.z, 1.6)) return { type: 'xw', icon: '🏰', label: '모래성 쌓기', fn: sandCastle };
  if (Math.abs(P.pos.x - A.x) < 2.8 && Math.abs(P.pos.z - A.z) < 2.4) return { type: 'xw', icon: '⛏️', label: '모래 파기', fn: sandDig };
  return null;
}
function parkReset() {
  if (PK.fish) fishEnd();
  if (P.mode === 'swing' || P.mode === 'seesaw') { P.mode = 'walk'; P.person.g.rotation.set(0, 0, 0); }
  if (PK.swing) PK.swing.me = null; if (PK.seesaw) PK.seesaw.me = false;
}

// ---------- 집: 엄마랑 생선 요리 + 어항 ----------
{
  const _mm = momMenu;
  momMenu = function () {
    if (!holding('catch')) return _mm();
    const m = HOME2.mom;
    sheet('👩 잡은 물고기를 가져왔구나!', [
      { icon: '🍱', label: '생선구이 해 주세요', sub: '엄마랑 같이 요리해요', fn: () => {
        giveItem(P.person, null); say(m, '우와 우리 낚시꾼! 맛있게 구워 줄게 🐟', 2.4); Snd.tone(200, 1.2, 'sawtooth', 0.04, 120);
        for (let k = 0; k < 40; k++) PS.emit(IO.x - 2.6 + rand(-0.6, 0.6), 1.2, IO.z - 3.4 + rand(-0.3, 0.3), 0, rand(0.5, 2), 0, 1, pick(['#ffd23f', '#ff8a3d', '#ffffff']));
        setTimeout(() => { takeItem('grill'); Snd.fanfare(); P.cheerT = 2; if (SW.grillDay !== pkDay()) { SW.grillDay = pkDay(); pkStar(2, '🍱 엄마랑 생선구이 도시락 완성! ⭐ +2'); } }, 2000);
      } },
      { icon: '🐠', label: '어항에 넣어 줄래요', sub: '거실 어항에서 헤엄쳐요', fn: () => { giveItem(P.person, null); Snd.water(); say(m, '어항에서 행복하게 살 거야 💗', 2.2); toast('🐠 거실 어항에 물고기가 늘었어요!'); SW.tank = Math.min(10, (SW.tank | 0) + 1); store(); if (INT.kind === 'home') homeRebuild(); } },
      { icon: '👩', label: '다른 놀이 할래요', sub: '엄마랑 놀기', fn: () => setTimeout(_mm, 60) },
    ]);
  };
  const _hp = buildMyHome;
  buildMyHome = function (R, door, deco, owner, mine) {
    const sp = _hp(R, door, deco, owner, mine);
    if (!mine) return sp;
    // 🐠 거실 어항
    const ax = -3.4, az = 6.75, y = 0;
    F(R, ax, y, az, 1.8, 0.7, 0.7, '#8a5a3b', true);
    R.glass.add(G.box, M(IO.x + ax, y + 1.15, IO.z + az, 1.7, 0.9, 0.6), C('#bfe8ff'));
    FG(R, ax, y + 0.72, az, 1.6, 0.05, 0.5, '#f2d39b');
    const n = Math.max(2, Math.min(10, (SW.tank | 0) + Math.min(4, fishCaught())));
    const fishes = [];
    for (let k = 0; k < n; k++) { const m = new THREE.Mesh(G.ball, mat(pick(['#ff8a3d', '#ffd23f', '#ff4f6d', '#7fd4ff', '#b98cff']))); m.scale.set(0.16, 0.1, 0.06); INT.group.add(m); fishes.push({ m, a: k * 1.7, sp: rand(0.6, 1.2), yy: rand(0.9, 1.4) }); }
    addItem(ax, az - 1.1, y, '🐠', '어항 구경하기', () => { say(P, `물고기 ${n}마리가 헤엄쳐요! 🐠 (도감 ${fishCaught()}/${FISH.length})`, 2.2); Snd.water(); }, 1.0);
    INT.anims.push(dt => { for (const f of fishes) { f.a += dt * f.sp; f.m.position.set(IO.x + ax + Math.sin(f.a) * 0.7, y + f.yy + Math.sin(f.a * 2) * 0.08, IO.z + az + Math.cos(f.a * 1.3) * 0.18); f.m.rotation.y = Math.cos(f.a) > 0 ? 0 : Math.PI; } });
    return sp;
  };
}
// ---------- 원래 기능에 이어 붙이기 ----------
{
  const _wu = wonUrgent, _wi = wonInteract, _wr = wonReset, _wm = wonMenu, _fm = findMenu;
  wonUrgent = function () { return parkUrgent() || _wu(); };
  wonInteract = function () { return parkInteract() || _wi(); };
  wonReset = function () { parkReset(); _wr(); };
  wonMenu = function () {
    const o = _wm(); if (!o.length) return o;
    o.splice(4, 0, { icon: '🐟', label: '물고기 도감', sub: `${fishCaught()} / ${FISH.length}종`, fn: fishAlbum });
    return o;
  };
  findMenu = function () {
    const _sheet = sheet;
    sheet = (t, opts) => {
      sheet = _sheet;
      const go = (x, y, z, msg) => () => { WON.guide = { x, y, z }; WON.guideT = 90; toast(msg); };
      const extra = PK.o ? [{ icon: '🛝', label: '놀이터', sub: '그네·시소·미끄럼틀·정글짐', fn: go(PK.o.x, 4, PK.o.z, '🛝 화살표를 따라 놀이터로 가요!') }] : [];
      const sp = PK.spots.slice().sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z))[0];
      if (sp) extra.push({ icon: '🎣', label: '낚시터', sub: sp.hab === 'sea' ? '가까운 바다 선착장' : '연못 낚시터', fn: go(sp.x, sp.y + 3, sp.z, '🎣 화살표를 따라 낚시터로 가요!') });
      _sheet(t, extra.concat(opts));
    };
    try { _fm(); } finally { sheet = _sheet; }
  };
}

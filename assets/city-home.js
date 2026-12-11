'use strict';
// ===== 꼬마 시티 탐험 (우리 집): 마을에 내 집이 있어요. 마음대로 꾸미고 친구를 초대해요 =====
const HOME_OPTS = [
  ['wall', '🎨 벽지', [['#fff1e0', '🍑 살구'], ['#e3f2ff', '💧 하늘'], ['#ffe6ef', '🌸 분홍'], ['#e9ffe6', '🌿 연두'], ['#fff8c4', '🌼 노랑'], ['#efe3ff', '💜 보라'], ['#2e3266', '🌌 밤하늘']]],
  ['floor', '🟫 바닥', [['wood', '🪵 나무'], ['marble', '⬜ 대리석'], ['pink', '🩷 분홍 타일'], ['play', '🧩 놀이 매트'], ['dark', '🌙 별밤 타일']]],
  ['bed', '🛏️ 침대', [['basic', '🛏️ 보통 침대'], ['princess', '👑 공주 침대'], ['car', '🏎️ 자동차 침대'], ['rocket', '🚀 로켓 침대']]],
  ['sofa', '🛋️ 소파', [['#3d9bff', '💙 파랑'], ['#ff8fc8', '🩷 분홍'], ['#ffd23f', '💛 노랑'], ['#34c759', '💚 초록'], ['none', '없음']]],
  ['toy', '🧸 장난감', [['teddy', '🧸 큰 곰인형'], ['slide', '🛝 미끄럼틀'], ['train', '🚂 기차'], ['blocks', '🧱 블록 성'], ['tent', '⛺ 인디언 텐트']]],
  ['pic', '🖼️ 액자', [['🏠👨‍👩‍👧', '👨‍👩‍👧 가족'], ['🚀🌙🪐', '🚀 우주'], ['🐠🐉🫧', '🐉 바다'], ['🐧❄️⛄', '⛄ 눈꽃별'], ['🌈☀️🌷', '🌈 무지개']]],
  ['light', '💡 조명', [['basic', '💡 보통'], ['star', '⭐ 별빛'], ['rainbow', '🌈 무지개빛']]],
  ['rug', '🟣 카펫', [['#ffd1e8', '🩷'], ['#d6ecff', '🩵'], ['#fff3c4', '💛'], ['#d9f7d6', '💚'], ['#e8d6ff', '💜']]],
];
const HOME_DEFAULT = { wall: '#fff1e0', floor: 'wood', bed: 'basic', sofa: '#3d9bff', toy: 'teddy', pic: '🏠👨‍👩‍👧', light: 'basic', rug: '#ffd1e8' };
const HOME = { key: '', door: null, sign: null };
const myHome = () => Object.assign({}, HOME_DEFAULT, save.home || {});
// 친구들과 같이 놀 때 집이 겹치지 않게: 먼저 들어온 친구(번호가 작은 친구)가 고른 집은 피해서 골라요
function homeClaims() {
  const out = new Map();
  if (typeof NET === 'undefined' || !NET.role || !world) return out;
  const me = NET.myId === null ? 1e9 : NET.myId;
  for (const pr of NET.peers.values()) if (pr.home && pr.home.key === world.key && pr.id < me) out.set(pr.home.door, pr.id);
  return out;
}
function myHomeDoor() {
  if (!world) return null;
  const claims = homeClaims();
  const key = world.key + '|' + myName() + '|' + [...claims.keys()].sort().join(',');
  if (HOME.key === key) return HOME.door;
  HOME.key = key;
  const [sx, , sz] = spawnPoint();
  let pool = world.doors.filter(d => d.kind === 'house' && !d.shop && !d.place);
  if (!pool.length) pool = world.doors.filter(d => d.kind === 'building' && d.title && !d.shop && !d.place);
  const houses = pool.sort((a, b) => Math.hypot(a.x - sx, a.z - sz) - Math.hypot(b.x - sx, b.z - sz));
  const start = [...myName()].reduce((a, c) => a * 31 + c.charCodeAt(0), 3) % Math.max(1, Math.min(6, houses.length));
  const old = HOME.door;
  HOME.door = null;
  for (let k = 0; k < houses.length; k++) { const d = houses[(start + k) % houses.length]; if (!claims.has(world.doors.indexOf(d))) { HOME.door = d; break; } }
  if (!HOME.door) HOME.door = world.doors.find(d => !d.shop && !d.place && d.kind !== 'roof' && !claims.has(world.doors.indexOf(d))) || null;
  // 지붕 위에 떠 있는 내 집 표시
  if (HOME.sign) { HOME.sign.parent && HOME.sign.parent.remove(HOME.sign); HOME.sign = null; }
  if (HOME.door) HOME.sign = homeSign(HOME.door, `⭐ ${myName()}네 집`, '#ff6fae');
  if (typeof netApplyHomes === 'function') netApplyHomes();
  if (old && HOME.door !== old && typeof netHome === 'function') { setTimeout(netHome, 50); toast(`🏡 우리 집이 친구네 집과 겹쳐서 옆집으로 이사했어요!`); }
  return HOME.door;
}
function homeSign(d, text, bg) {
  const g = new THREE.Group();
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.26), signMat(text, bg, '#ffffff'));
  pl.material = pl.material.clone(); pl.material.side = THREE.DoubleSide; g.add(pl);
  g.position.set(d.x, d.y + 5.2, d.z); g.rotation.y = d.ry; g.userData.y0 = d.y + 5.2;
  world.group.add(g);
  return g;
}
function homeTick(dt) {
  if (!world || !playing) return;
  myHomeDoor();
  if (HOME.sign) HOME.sign.position.y = HOME.sign.userData.y0 + Math.sin(time * 2) * 0.15;
}
function miniExtras(ctx) {
  ctx.font = '20px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (HOME.door) { const [x, y] = miniXY(HOME.door.x, HOME.door.z); ctx.fillText('🏡', x, y); }
  if (world) for (const d of world.doors) if (d.homeOf) { const [x, y] = miniXY(d.x, d.z); ctx.fillText('🏠', x, y); }
  if (SKY.gift && !SKY.gift.open) { const [x, y] = miniXY(SKY.gift.x, SKY.gift.z); ctx.fillText('🎁', x, y); }
  if (typeof NET !== 'undefined') for (const pr of NET.peers.values()) if (pr.has && pr.place === myPlace()) { const [x, y] = miniXY(pr.pos.x, pr.pos.z); ctx.fillStyle = '#3d9bff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.stroke(); }
  if (typeof GAME !== 'undefined' && GAME.on && GAME.stars) for (const s of GAME.stars) if (!s.got) { const [x, y] = miniXY(s.x, s.z); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 2.5, y - 2.5, 5, 5); }
}
// ---------- 집 안 ----------
function buildMyHome(R, door, deco, owner, mine) {
  const y = 0, W = 14, D = 11, H = 3.6, h = Object.assign({}, HOME_DEFAULT, deco || {});
  const x0 = IO.x - W / 2, x1 = IO.x + W / 2, z0 = IO.z - D / 2, z1 = IO.z + D / 2;
  room(R, x0, x1, z0, z1, y, H, h.wall, h.floor, { front: { c: IO.x, w: 1.6 } });
  INT.rooms = [{ x0, x1, z0, z1, y, h: H }];
  F(R, 0, y, D / 2, 1.5, 2.55, 0.14, '#ff6fae', true);
  // 이름표
  const ns = iMesh(new THREE.PlaneGeometry(3, 1.05), signMat(`⭐ ${owner}네 집`, '#ff6fae', '#ffffff'));
  ns.position.set(IO.x + 3.5, y + 2.7, z0 + 0.17);
  // 카펫
  R.solid.add(G.cyl, M(IO.x, y + 0.01, IO.z + 0.8, 5, 0.02, 3.6), C(h.rug));
  // 침대
  const bx = -4.6, bz = -3.6;
  if (h.bed === 'car') {
    F(R, bx, y, bz, 2.0, 0.6, 2.8, '#e8384f', true); F(R, bx, y + 0.6, bz, 1.7, 0.2, 2.4, '#ffffff'); F(R, bx, y + 0.6, bz - 1.3, 2.0, 0.5, 0.25, '#e8384f');
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) R.solid.add(G.cyl, M(IO.x + bx + sx * 1.0, y + 0.3, IO.z + bz + sz * 0.9, 0.6, 0.25, 0.6, 0, 0, Math.PI / 2), C('#2d3436'));
    FG(R, bx - 0.6, y + 0.45, bz + 1.41, 0.3, 0.15, 0.02, '#fff3b0'); FG(R, bx + 0.6, y + 0.45, bz + 1.41, 0.3, 0.15, 0.02, '#fff3b0');
  } else if (h.bed === 'rocket') {
    F(R, bx, y, bz, 1.9, 0.5, 2.6, '#d9dde6', true); F(R, bx, y + 0.5, bz, 1.7, 0.2, 2.4, '#3d9bff');
    R.solid.add(G.cone, M(IO.x + bx, y + 0.5, IO.z + bz + 1.6, 1.8, 1.0, 1.0, 0, Math.PI / 2), C('#e8384f'));
    FG(R, bx, y + 0.3, bz - 1.4, 1.2, 0.3, 0.1, '#ff8a2e');
  } else {
    F(R, bx, y, bz, 1.8, 0.4, 2.4, h.bed === 'princess' ? '#ffffff' : '#c0834a', true);
    F(R, bx, y + 0.4, bz, 1.7, 0.22, 2.3, '#ffffff'); F(R, bx, y + 0.62, bz + 0.3, 1.72, 0.1, 1.5, h.bed === 'princess' ? '#ff9ad5' : '#5bc0eb');
    F(R, bx, y + 0.62, bz - 0.75, 1.0, 0.16, 0.5, '#ffffff');
    if (h.bed === 'princess') {
      for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) FC(R, bx + sx * 0.85, y, bz + sz * 1.15, 0.05, 2.6, '#ffd23f');
      F(R, bx, y + 2.6, bz, 1.9, 0.12, 2.5, '#ff9ad5');
      R.glass.add(G.box, M(IO.x + bx, y + 1.8, IO.z + bz, 1.9, 1.6, 2.5), C('#ffd6ec'));
      R.solid.add(G.cone, M(IO.x + bx, y + 2.9, IO.z + bz, 0.5, 0.5, 0.5), C('#ffd23f'));
    }
  }
  addItem(bx + 1.4, bz + 0.4, y, '😴', '내 침대에서 자기', () => restAt('sleep', IO.x + bx, y + (h.bed === 'car' ? 0.2 : -0.02), IO.z + bz, 0));
  // 소파
  if (h.sofa !== 'none') {
    F(R, 4.4, y, 3.6, 2.6, 0.45, 0.9, h.sofa, true); F(R, 4.4, y + 0.45, 4.0, 2.6, 0.55, 0.22, h.sofa);
    F(R, 3.15, y + 0.45, 3.6, 0.2, 0.25, 0.9, h.sofa); F(R, 5.65, y + 0.45, 3.6, 0.2, 0.25, 0.9, h.sofa);
    addItem(4.4, 2.8, y, '🛋️', '소파에 앉기', () => restAt('sit', IO.x + 4.4, y - 0.12, IO.z + 3.55, Math.PI));
  }
  // 장난감
  const tx = 3.8, tz = -2.6;
  if (h.toy === 'teddy') { FB(R, tx, y + 0.6, tz, 1.2, '#b07a4a'); FB(R, tx, y + 1.45, tz, 0.85, '#b07a4a'); FB(R, tx - 0.32, y + 1.85, tz, 0.3, '#b07a4a'); FB(R, tx + 0.32, y + 1.85, tz, 0.3, '#b07a4a'); FB(R, tx, y + 1.38, tz + 0.38, 0.3, '#f2d29b'); iCol(IO.x + tx - 0.6, IO.x + tx + 0.6, IO.z + tz - 0.6, IO.z + tz + 0.6, y, y + 2); addItem(tx, tz + 1.3, y, '🧸', '큰 곰인형 안기', () => { P.cheerT = 1.4; say(P, '폭신폭신~ 🧸💕', 1.8); Snd.pop(); }); }
  else if (h.toy === 'slide') {
    F(R, tx + 0.8, y, tz - 0.8, 0.9, 1.6, 0.9, '#3d9bff', true);
    R.solid.add(G.box, M(IO.x + tx + 0.8, y + 0.85, IO.z + tz + 0.9, 0.8, 0.1, 3.0, 0, 0.5), C('#ffd23f'));
    addItem(tx - 0.6, tz - 0.8, y, '🛝', '미끄럼틀 타기', () => scriptMove([IO.x + tx + 0.8, y + 1.65, IO.z + tz - 0.6], [IO.x + tx + 0.8, y, IO.z + tz + 2.4], 0.9, 'sit', 0));
  } else if (h.toy === 'train') {
    for (let k = 0; k < 4; k++) { F(R, tx + k * 0.75 - 1.2, y, tz, 0.65, 0.5, 0.5, ['#e8384f', '#3d9bff', '#ffd23f', '#34c759'][k], true); FC(R, tx + k * 0.75 - 1.2, y + 0.5, tz, 0.12, k === 0 ? 0.4 : 0.1, '#2d3436'); }
    addItem(tx, tz + 1.1, y, '🚂', '기차 놀이', () => { Snd.tone(660, 0.3, 'square', 0.08); Snd.tone(520, 0.4, 'square', 0.08, 0, 0.3); say(P, '칙칙폭폭~ 🚂', 1.8); });
  } else if (h.toy === 'blocks') {
    for (let k = 0; k < 14; k++) F(R, tx - 0.8 + (k % 4) * 0.42, y + Math.floor(k / 4) * 0.4, tz, 0.4, 0.38, 0.4, pick(['#e8384f', '#3d9bff', '#ffd23f', '#34c759', '#a66bff']), k < 4);
    addItem(tx, tz + 1.1, y, '🧱', '블록 쌓기', () => { Snd.pop(); say(P, '높이높이 성을 쌓아요! 🏰', 1.8); });
  } else {
    R.solid.add(G.cone, M(IO.x + tx, y + 1.0, IO.z + tz, 2.2, 2.0, 2.2, 0.4), C('#fff1d6'));
    R.solid.add(G.cone, M(IO.x + tx, y + 2.1, IO.z + tz, 0.5, 0.5, 0.5), C('#e8384f'));
    iCol(IO.x + tx - 0.8, IO.x + tx + 0.8, IO.z + tz - 0.8, IO.z + tz + 0.8, y, y + 2);
    addItem(tx, tz + 1.4, y, '⛺', '텐트 놀이', () => { P.cheerT = 1.2; say(P, '비밀 기지다! ⛺', 1.8); Snd.pop(); });
  }
  // 액자
  F(R, -1.2, y + 1.9, -D / 2 + 0.12, 2.3, 1.0, 0.04, '#c0834a');
  const pic = iMesh(new THREE.PlaneGeometry(2.1, 0.74), signMat(h.pic, '#ffffff', '#000000'));
  pic.position.set(IO.x - 1.2, y + 2.4, z0 + 0.17);
  // 보물 장식장: 지금까지 받은 선물이 진열돼요
  F(R, -6.65, y, 1.6, 0.5, 2.2, 3.2, '#a86a3a', true);
  for (let sh = 0; sh < 3; sh++) F(R, -6.45, y + 0.5 + sh * 0.65, 1.6, 0.4, 0.04, 3.0, '#d9a066');
  const got = Object.keys(mine ? (save.got || {}) : (deco && deco.got) || {}).filter(k => ITEMS[k]);
  got.forEach((k, i) => {
    const m = makeItemMesh(k); m.position.set(IO.x - 6.45, y + 0.72 + Math.floor(i / 5) * 0.65, IO.z + 0.5 + (i % 5) * 0.55); m.rotation.y = Math.PI / 2; m.scale.setScalar(1.3); INT.group.add(m); INT.geos.push(m.geometry);
  });
  addItem(-5.4, 1.6, y, '🏆', '보물 장식장 보기', () => { say(P, got.length ? `보물이 ${got.length}개나 있어요! ✨` : '아직 비어 있어요. 선물을 받아 와요! 🎁', 2.2); Snd.bell(); });
  // 조명
  FG(R, 0, y + H - 0.06, 0, 0.9, 0.08, 0.9, '#fff6d6');
  if (h.light === 'star') for (let i = 0; i < 30; i++) FG(R, rand(-6.5, 6.5), y + H - 0.03, rand(-5, 5), 0.08, 0.03, 0.08, '#fff6c4');
  else if (h.light === 'rainbow') ['#ff4f4f', '#ff9f43', '#ffe066', '#5fd36b', '#4fa8ff', '#a66bff'].forEach((c, i) => FG(R, 0, y + H - 0.04, -4.5 + i * 1.8, 13, 0.03, 0.25, c));
  windowGlow(R, 6.84, y + 1.8, -1.0, 1.4, 1.0, false); windowGlow(R, -6.84, y + 1.8, -2.4, 1.4, 1.0, false);
  plantPot(R, 6.2, y, 4.6, 0.8);
  if (mine) addItem(0, 1.6, y, '🛠️', '우리 집 꾸미기', homeMenu, 1.4);
  addItem(0, D / 2 - 0.9, y, '🚪', '나가기', () => exitInterior(false));
  return { x: IO.x, y, z: IO.z + D / 2 - 2.6, h: Math.PI, f: 0 };
}
function homeMenu() {
  sheet('🛠️ 무엇을 바꿀까요?', HOME_OPTS.map(([k, label, opts]) => ({ icon: label.split(' ')[0], label: label.split(' ').slice(1).join(' '), sub: (opts.find(o => o[0] === myHome()[k]) || opts[0])[1], fn: () => setTimeout(() => homePick(k), 60) })));
}
function homePick(k) {
  const [, label, opts] = HOME_OPTS.find(o => o[0] === k), cur = myHome()[k];
  sheet(label, opts.map(([v, lb]) => ({ icon: lb.split(' ')[0], label: lb.split(' ').slice(1).join(' ') || lb, on: v === cur, fn: () => {
    save.home = Object.assign(myHome(), { [k]: v }); store();
    homeRebuild(); Snd.pop(); PS.burst(P.pos.x, P.pos.y + 1.5, P.pos.z, 20, ['#ffd23f', '#ff8fc8', '#ffffff'], 2.5);
    toast('✨ 우리 집이 바뀌었어요!'); if (typeof netHome === 'function') netHome();
    setTimeout(homeMenu, 300);
  } })));
}
function homeRebuild() {
  const door = INT.door, saved = INT.saved, sm = INT.spaceMode, pos = P.pos.clone(), h = P.heading, yaw = cam.yaw, pitch = cam.pitch;
  buildInterior(door, 0, false);
  INT.saved = saved; INT.spaceMode = sm;
  P.pos.copy(pos); P.heading = h; cam.yaw = yaw; cam.pitch = pitch; cam.target.set(pos.x, pos.y + 1.4, pos.z);
}

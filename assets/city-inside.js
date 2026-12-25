'use strict';
// ===== 꼬마 시티 탐험 (3/4): 집 안, 빌딩(로비·엘리베이터), 가게, 텃밭 =====
// 건물 안은 마을에서 멀리 떨어진 곳(IO)에 따로 지어요. 들어갈 때 만들고 나올 때 치워요.
const IO = { x: -4000, z: -4000 };
const FH = 6;
const INT = { active: false, door: null, group: null, geos: [], cols: [], items: [], npcs: [], anims: [], rooms: [], floorY: 0, floor: 0, elev: null, kind: '', tv: null, saved: null };
const FLOOR_NAMES = ['1층 로비', '2층 카페', '3층 놀이방', '옥상'];
const FLOOR_ICONS = ['🏢', '☕', '🧸', '🌤️'];

function iMesh(geo, material) {
  INT.geos.push(geo);
  const m = new THREE.Mesh(geo, material); m.receiveShadow = true;
  INT.group.add(m);
  return m;
}
const iCol = (x0, x1, z0, z1, y0, h) => { const c = { x0, x1, z0, z1, y0, h }; INT.cols.push(c); return c; };
const newRoomBatches = () => ({ floors: {}, wall: new Batch(), solid: new Batch(), glow: new Batch(), glass: new Batch() });
const floorBatch = (R, kind) => R.floors[kind] || (R.floors[kind] = new Batch());
function finishRoom(R) {
  for (const k in R.floors) iMesh(R.floors[k].build(), new THREE.MeshStandardMaterial({ map: TEX[k], vertexColors: true, roughness: 0.55 }));
  iMesh(R.wall.build(), new THREE.MeshStandardMaterial({ map: TEX.wall, vertexColors: true, roughness: 0.9 }));
  iMesh(R.solid.build(), solidMat);
  if (!R.glow.empty) iMesh(R.glow.build(), glowMat);
  if (!R.glass.empty) iMesh(R.glass.build(), glassMat);
}
const wallUV = (sx, h, sz) => (u, v, i) => { const f = (i / 6) | 0; return f < 2 ? [u * sz / 1.5, v * h / 1.5] : f < 4 ? [0.1, 0.1] : [u * sx / 1.5, v * h / 1.5]; };
// 벽: 문이나 엘리베이터 자리는 비워 두고 위쪽만 막아요
function wall(R, a0, a1, fixed, axis, y, h, col, gap) {
  const T = 0.3;
  const put = (s0, s1, y0, hh) => {
    const len = s1 - s0, mid = (s0 + s1) / 2;
    if (len <= 0.01 || hh <= 0.01) return;
    if (axis === 'x') { R.wall.add(G.box, M(mid, y0 + hh / 2, fixed, len, hh, T), col, wallUV(len, hh, T)); iCol(s0, s1, fixed - T / 2, fixed + T / 2, y0, y0 + hh); }
    else { R.wall.add(G.box, M(fixed, y0 + hh / 2, mid, T, hh, len), col, wallUV(T, hh, len)); iCol(fixed - T / 2, fixed + T / 2, s0, s1, y0, y0 + hh); }
  };
  if (!gap) { put(a0, a1, y, h); return; }
  const gh = gap.h || 2.6;
  put(a0, gap.c - gap.w / 2, y, h); put(gap.c + gap.w / 2, a1, y, h);
  put(gap.c - gap.w / 2, gap.c + gap.w / 2, y + gh, h - gh);
}
function room(R, x0, x1, z0, z1, y, h, wallCol, floorKind, gaps = {}) {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (floorKind === 'play') {
    const cols = ['#ffd1e8', '#d6ecff', '#fff3c4', '#d9f7d6'];
    for (let i = 0; i < Math.ceil(w / 2); i++) for (let j = 0; j < Math.ceil(d / 2); j++)
      R.solid.add(G.box, M(x0 + i * 2 + 1, y - 0.1, z0 + j * 2 + 1, 2, 0.2, 2), C(cols[(i + j * 3) % 4]));
  } else if (floorKind === 'dark') {
    for (let i = 0; i < Math.ceil(w / 2); i++) for (let j = 0; j < Math.ceil(d / 2); j++)
      R.solid.add(G.box, M(x0 + i * 2 + 1, y - 0.1, z0 + j * 2 + 1, 2, 0.2, 2), C((i + j) % 2 ? '#2b1d55' : '#1a1238'));
  } else if (floorKind === 'pink') {
    for (let i = 0; i < Math.ceil(w); i++) for (let j = 0; j < Math.ceil(d); j++)
      R.solid.add(G.box, M(x0 + i + 0.5, y - 0.1, z0 + j + 0.5, 1, 0.2, 1), C((i + j) % 2 ? '#ffb3d1' : '#ffffff'));
  } else floorBatch(R, floorKind).add(G.box, M(cx, y - 0.1, cz, w, 0.2, d), C('#ffffff'), topUV(w, d, 2.5));
  R.solid.add(G.box, M(cx, y + h + 0.1, cz, w + 0.6, 0.2, d + 0.6), C('#fbfbfb'));
  const col = C(wallCol);
  wall(R, x0, x1, z1, 'x', y, h, col, gaps.front);
  wall(R, x0, x1, z0, 'x', y, h, col, gaps.back);
  wall(R, z0, z1, x0, 'z', y, h, col, null);
  wall(R, z0, z1, x1, 'z', y, h, col, null);
  for (const [ax, az, len, ry] of [[cx, z0 + 0.17, w, 0], [cx, z1 - 0.17, w, 0], [x0 + 0.17, cz, d, Math.PI / 2], [x1 - 0.17, cz, d, Math.PI / 2]])
    R.solid.add(G.box, M(ax, y + 0.06, az, len, 0.12, 0.05, ry), shade(wallCol, 0.8));
}
// 가구 도우미 (방 가운데 기준 좌표)
const F = (R, lx, y, lz, w, h, d, col, solid = false) => {
  R.solid.add(G.box, M(IO.x + lx, y + h / 2, IO.z + lz, w, h, d), C(col));
  if (solid) iCol(IO.x + lx - w / 2, IO.x + lx + w / 2, IO.z + lz - d / 2, IO.z + lz + d / 2, y, y + h);
};
const FG = (R, lx, y, lz, w, h, d, col) => R.glow.add(G.box, M(IO.x + lx, y, IO.z + lz, w, h, d), C(col));
const FC = (R, lx, y, lz, r, h, col, solid = false) => {
  R.solid.add(G.cyl, M(IO.x + lx, y + h / 2, IO.z + lz, r * 2, h, r * 2), C(col));
  if (solid) iCol(IO.x + lx - r, IO.x + lx + r, IO.z + lz - r, IO.z + lz + r, y, y + h);
};
const FB = (R, lx, y, lz, s, col) => R.solid.add(G.ball, M(IO.x + lx, y, IO.z + lz, s, s, s), C(col));
function plantPot(R, lx, y, lz, s = 1) {
  FC(R, lx, y, lz, 0.28 * s, 0.5 * s, '#c0834a', true);
  R.solid.add(G.sph, M(IO.x + lx, y + 0.9 * s, IO.z + lz, 0.9 * s, 0.9 * s, 0.9 * s), C('#4cae3f'));
  R.solid.add(G.sph, M(IO.x + lx + 0.15, y + 1.25 * s, IO.z + lz, 0.6 * s, 0.6 * s, 0.6 * s), C('#6cc644'));
}
function windowGlow(R, lx, y, lz, w, h, alongX) {
  if (alongX) { FG(R, lx, y, lz, w, h, 0.05, '#d6f2ff'); F(R, lx, y - h / 2 - 0.08, lz, w + 0.2, 0.08, 0.14, '#ffffff'); }
  else { FG(R, lx, y, lz, 0.05, h, w, '#d6f2ff'); F(R, lx, y - h / 2 - 0.08, lz, 0.14, 0.08, w + 0.2, '#ffffff'); }
}
function addItem(lx, lz, y, icon, label, fn, r = 1.5) {
  const it = { x: IO.x + lx, z: IO.z + lz, y, icon, label, fn, r };
  INT.items.push(it);
  return it;
}
function addNpc(lx, lz, y, heading, look, line, act = 'idle') {
  const p = makePerson(look);
  p.g.position.set(IO.x + lx, y, IO.z + lz); p.g.rotation.y = heading;
  INT.group.add(p.g);
  const n = { person: p, pos: p.g.position, heading, line, said: false, act };
  INT.npcs.push(n);
  return n;
}
function chair(R, lx, y, lz, col) { F(R, lx, y, lz, 0.5, 0.45, 0.5, col); F(R, lx, y + 0.45, lz - 0.22, 0.5, 0.5, 0.06, col); }
function roundTable(R, lx, y, lz, col = '#ffffff') {
  FC(R, lx, y, lz, 0.08, 0.72, '#8a92a3', true);
  R.solid.add(G.cyl, M(IO.x + lx, y + 0.74, IO.z + lz, 1.2, 0.06, 1.2), C(col));
  chair(R, lx, y, lz + 0.85, '#ff8fc8'); chair(R, lx + 0.85, y, lz, '#9be7ad');
}

// ----- 집 안 -----
function buildHouseInt(R, door) {
  const rnd = srand(door.id * 7919 + 13), y = 0, W = 12, D = 10, H = 3.4;
  const x0 = IO.x - W / 2, x1 = IO.x + W / 2, z0 = IO.z - D / 2, z1 = IO.z + D / 2;
  room(R, x0, x1, z0, z1, y, H, spick(rnd, ['#fff1e0', '#e8f4ff', '#fde8f0', '#eef8e8', '#fff8d6']), 'wood', { front: { c: IO.x, w: 1.6 } });
  INT.rooms = [{ x0, x1, z0, z1, y, h: H }];
  F(R, 0, y, D / 2, 1.5, 2.55, 0.14, door.doorColor || '#7a4a2a', true);
  FB(R, 0.5, y + 1.25, D / 2 - 0.1, 0.1, '#ffd23f');
  // 침실
  const blanket = spick(rnd, ['#ff8fc8', '#5bc0eb', '#9bc53d', '#ffd23f', '#a66bff']);
  F(R, -4.1, y, -3.75, 1.8, 0.4, 2.3, '#c0834a', true);
  F(R, -4.1, y + 0.4, -3.75, 1.7, 0.22, 2.2, '#ffffff');
  F(R, -4.1, y + 0.62, -3.3, 1.72, 0.1, 1.4, blanket);
  F(R, -4.1, y + 0.62, -4.45, 1.0, 0.16, 0.5, '#ffffff');
  F(R, -4.1, y, -4.95, 1.8, 1.2, 0.12, '#a86a3a');
  FB(R, -3.6, y + 0.85, -4.3, 0.3, '#b07a4a'); FB(R, -3.6, y + 1.08, -4.3, 0.22, '#b07a4a');
  F(R, -2.6, y, -4.55, 0.6, 0.6, 0.5, '#d9a066', true);
  FC(R, -2.6, y + 0.6, -4.55, 0.06, 0.35, '#8a92a3'); FG(R, -2.6, y + 1.05, -4.55, 0.35, 0.25, 0.35, '#fff3b0');
  F(R, -5.55, y, -0.7, 0.7, 2.2, 1.8, '#d9a066', true);
  F(R, -5.18, y + 1.1, -0.85, 0.05, 0.3, 0.06, '#5b3a29'); F(R, -5.18, y + 1.1, -0.55, 0.05, 0.3, 0.06, '#5b3a29');
  F(R, -1.6, y, -4.5, 1.0, 0.55, 0.6, '#ff6fae', true);
  // 거실
  const sofa = spick(rnd, ['#3d5a80', '#e07a4f', '#2ec4b6', '#a66bff']);
  R.solid.add(G.cyl, M(IO.x - 3.6, y + 0.01, IO.z + 2.0, 3.8, 0.02, 2.8), C(spick(rnd, ['#ffd1e8', '#d6ecff', '#fff3c4'])));
  F(R, -3.6, y, 3.75, 2.6, 0.45, 0.9, sofa, true);
  F(R, -3.6, y + 0.45, 4.15, 2.6, 0.55, 0.22, sofa);
  F(R, -4.85, y + 0.45, 3.75, 0.2, 0.25, 0.9, sofa); F(R, -2.35, y + 0.45, 3.75, 0.2, 0.25, 0.9, sofa);
  F(R, -4.1, y + 0.45, 3.65, 0.5, 0.12, 0.5, '#ffffff'); F(R, -3.1, y + 0.45, 3.65, 0.5, 0.12, 0.5, '#ffd23f');
  F(R, -3.6, y, 2.1, 1.2, 0.4, 0.7, '#ffffff', true);
  F(R, -3.6, y, -0.3, 1.8, 0.5, 0.45, '#5b3a29', true);
  F(R, -3.6, y + 0.5, -0.35, 1.5, 0.9, 0.08, '#222631');
  const tv = iMesh(new THREE.PlaneGeometry(1.36, 0.76), new THREE.MeshBasicMaterial({ color: '#1b1f2a', fog: false }));
  tv.position.set(IO.x - 3.6, y + 0.95, IO.z - 0.3);
  INT.tv = { mesh: tv, on: false };
  F(R, 0.6, y, -4.75, 1.8, 2.0, 0.4, '#d9a066', true);
  for (let row = 0; row < 3; row++) for (let k = 0; k < 7; k++) F(R, -0.1 + k * 0.22, y + 0.25 + row * 0.62, -4.7, 0.16, 0.42, 0.28, spick(rnd, ['#e8384f', '#3d9bff', '#ffd23f', '#34c759', '#a66bff']));
  // 부엌
  F(R, 4.2, y, -4.6, 3.4, 0.9, 0.7, '#ffffff', true); F(R, 4.2, y + 0.9, -4.6, 3.5, 0.06, 0.75, '#8a92a3');
  F(R, 5.6, y, -2.6, 0.7, 0.9, 3.0, '#ffffff', true); F(R, 5.6, y + 0.9, -2.6, 0.75, 0.06, 3.1, '#8a92a3');
  F(R, 3.4, y + 0.93, -4.6, 0.8, 0.02, 0.5, '#2d3436'); F(R, 5.0, y + 0.92, -4.6, 0.7, 0.04, 0.45, '#c9cfda');
  F(R, 4.2, y + 1.8, -4.82, 3.4, 0.7, 0.35, '#f0e6d8');
  F(R, 5.55, y, 0.4, 0.8, 1.9, 0.8, '#e8eef6', true); F(R, 5.13, y + 1.1, 0.2, 0.04, 0.5, 0.06, '#8a92a3');
  F(R, 2.6, y, 2.4, 1.4, 0.75, 1.0, '#c0834a', true);
  chair(R, 2.6, y, 1.55, '#e07a4f'); chair(R, 2.6, y, 3.3, '#e07a4f');
  FB(R, 2.4, y + 0.85, 2.4, 0.22, '#e8384f'); FB(R, 2.75, y + 0.83, 2.3, 0.18, '#ffd23f');
  plantPot(R, 1.6, y, 4.4); plantPot(R, -5.4, y, 4.4, 0.8);
  windowGlow(R, -5.84, y + 1.7, 2.4, 1.4, 1.0, false); windowGlow(R, 5.84, y + 1.7, 3.0, 1.4, 1.0, false); windowGlow(R, -1.4, y + 1.7, -4.84, 1.2, 1.0, true);
  FG(R, 0, y + H - 0.06, 0, 0.9, 0.08, 0.9, '#fff6d6');
  FG(R, -5.83, y + 1.9, -3.2, 0.04, 0.6, 0.8, '#ff9ad5');
  addItem(-2.85, -3.1, y, '😴', '침대에서 자기', () => restAt('sleep', IO.x - 4.1, y - 0.02, IO.z - 3.75, 0));
  addItem(-3.6, 2.95, y, '🛋️', '소파에 앉기', () => restAt('sit', IO.x - 3.6, y - 0.12, IO.z + 3.7, Math.PI));
  addItem(-3.6, 0.65, y, '📺', () => INT.tv.on ? 'TV 끄기' : 'TV 켜기', toggleTV);
  addItem(4.6, 0.4, y, '🧃', '주스 꺼내기', () => takeItem('juice'));
  addItem(-1.6, -3.6, y, '🧸', '곰인형 안기', () => takeItem('teddy'));
  addItem(0, D / 2 - 0.9, y, '🚪', '나가기', () => exitInterior(false));
  const fam = addNpc(2.2, -1.4, y, Math.PI * 0.85, randomPersonOpts(), pick(['어서 와! 우리 집이야 🏠', '냉장고에 주스 있어! 🧃', '편하게 놀다 가~ 😊']));
  fam.person.g.scale.setScalar(1);
  return { x: IO.x, y, z: IO.z + D / 2 - 2.6, h: Math.PI, f: 0 };
}
function toggleTV() {
  const tv = INT.tv; tv.on = !tv.on; Snd.click();
  if (!tv.on) tv.mesh.material.color.set('#1b1f2a');
  else { Snd.tone(784, 0.15, 'square', 0.06); toast('📺 만화가 나와요!'); }
}

// ----- 빌딩: 1층 로비, 2층 카페, 3층 놀이방 + 엘리베이터 -----
function buildTowerInt(R, door, startFloor, fromRoof) {
  const W = 18, D = 14, H = 4.4;
  const x0 = IO.x - W / 2, x1 = IO.x + W / 2, z0 = IO.z - D / 2, z1 = IO.z + D / 2;
  INT.elev = { floor: startFloor, busy: false, phase: null, t: 0, target: 0, doors: [] };
  const doorMat = mat('#c9cfda', { metalness: 0.6, roughness: 0.3 });
  for (let f = 0; f < 3; f++) {
    const y = f * FH;
    room(R, x0, x1, z0, z1, y, H, ['#eef2f8', '#f3e6d8', '#fff4d6'][f], ['marble', 'wood', 'play'][f],
      { front: f === 0 ? { c: IO.x, w: 2.6, h: 2.8 } : null, back: { c: IO.x, w: 2.2, h: 2.6 } });
    INT.rooms.push({ x0, x1, z0, z1, y, h: H, cab: true });
    // 엘리베이터 칸
    floorBatch(R, 'marble').add(G.box, M(IO.x, y - 0.1, z0 - 1.35, 3.0, 0.2, 2.7), C('#d8dde6'), topUV(3, 2.7, 2.5));
    R.solid.add(G.box, M(IO.x, y + H + 0.1, z0 - 1.35, 3.6, 0.2, 3.0), C('#fbfbfb'));
    const cabC = C('#c9cfda');
    wall(R, z0 - 2.7, z0, IO.x - 1.5, 'z', y, H, cabC, null); wall(R, z0 - 2.7, z0, IO.x + 1.5, 'z', y, H, cabC, null);
    wall(R, IO.x - 1.5, IO.x + 1.5, z0 - 2.7, 'x', y, H, cabC, null);
    FG(R, 0, y + 3.05, -D / 2 + 0.17, 1.2, 0.34, 0.04, '#ffcf33');
    FG(R, 1.5, y + 1.3, -D / 2 + 0.17, 0.3, 0.5, 0.04, '#9be7ff');
    FG(R, 0, y + H - 0.06, -D / 2 - 1.35, 1.2, 0.06, 1.2, '#fff6d6');
    const fsign = iMesh(new THREE.PlaneGeometry(1.6, 0.56), signMat(`${FLOOR_ICONS[f]} ${f + 1}층`, '#3d5a80', '#ffffff'));
    fsign.position.set(IO.x - 2.6, y + 2.9, z0 + 0.17);
    const l = new THREE.Mesh(G.box, doorMat), r = new THREE.Mesh(G.box, doorMat);
    for (const m of [l, r]) { m.scale.set(1.1, 2.6, 0.1); m.position.set(IO.x, y + 1.3, z0); INT.group.add(m); }
    const dcol = iCol(IO.x - 1.1, IO.x + 1.1, z0 - 0.1, z0 + 0.1, y, y + 2.6);
    INT.elev.doors.push({ l, r, open: 0, want: 0, col: dcol, y });
    addItem(0, -D / 2 + 1.2, y, '🛗', '엘리베이터 타기', openElevator, 1.7);
    if (f === 0) {
      FG(R, 0, y + 1.4, D / 2, 2.6, 2.8, 0.05, '#d6f0ff');
      iCol(IO.x - 1.3, IO.x + 1.3, z1 - 0.1, z1 + 0.1, y, y + 2.8);
      F(R, 0, y, D / 2 - 1.2, 2.2, 0.02, 1.2, '#e8384f');
      F(R, -5.5, y, -2.5, 3.6, 1.1, 1.0, '#ffffff', true); F(R, -5.5, y + 1.1, -2.5, 3.8, 0.08, 1.1, '#8a92a3');
      FG(R, -8.84, y + 2.3, -2.5, 0.05, 1.0, 3.0, door.color || '#7fa6dc');
      addNpc(-5.5, -3.45, y, 0, { shirt: '#3d5a80', pants: '#2d3436', outfit: 'suit', hair: 'bun', hairColor: '#2b1d14', eyes: 'happy' }, '어서 오세요! 엘리베이터는 뒤쪽이에요 🛗');
      for (const z of [0.6, 3.2]) { F(R, 6, y, z, 2.6, 0.45, 0.9, '#3d5a80', true); F(R, 6, y + 0.45, z + 0.4, 2.6, 0.5, 0.2, '#3d5a80'); }
      F(R, 6, y, 1.9, 1.2, 0.4, 0.6, '#ffffff', true);
      for (const [px, pz] of [[-3.5, 1.5], [3.5, 1.5], [-3.5, -4.5], [3.5, -4.5]]) FC(R, px, y, pz, 0.35, H, '#e9e4da', true);
      plantPot(R, -8.2, y, 6.2); plantPot(R, 8.2, y, 6.2); plantPot(R, 8.2, y, -6.2);
      addItem(0, D / 2 - 0.9, y, '🚪', '나가기', () => exitInterior(false));
    } else if (f === 1) {
      F(R, -4.5, y, -4.6, 5, 1.05, 0.9, '#c0834a', true); F(R, -4.5, y + 1.05, -4.6, 5.1, 0.06, 1.0, '#f5f5f5');
      F(R, -6.2, y + 1.08, -4.75, 0.6, 0.55, 0.45, '#8a92a3');
      R.glass.add(G.box, M(IO.x - 3.2, y + 1.36, IO.z - 4.6, 1.3, 0.5, 0.7), C('#ffffff'));
      for (let k = 0; k < 4; k++) FB(R, -3.65 + k * 0.3, y + 1.22, -4.6, 0.24, pick(['#ff9ad5', '#ffd23f', '#a0522d', '#ffffff']));
      FG(R, -4.5, y + 2.7, -6.84, 3, 1.0, 0.04, '#3a2a1f');
      addNpc(-4.5, -5.6, y, 0, { shirt: '#ffffff', pants: '#5b3a29', hair: 'cap', hairColor: '#5b3a29', acc: 'none' }, '따뜻한 코코아 어때요? ☕');
      for (const [tx, tz] of [[2.6, -2], [6, -2], [2.6, 2.6], [6, 2.6]]) roundTable(R, tx, y, tz);
      plantPot(R, -8.2, y, 6.2); plantPot(R, 8.2, y, 6.2);
      windowGlow(R, -8.84, y + 1.9, 2, 3, 1.4, false); windowGlow(R, 8.84, y + 1.9, 0, 4, 1.4, false);
      addItem(-4.5, -3.4, y, '☕', '코코아 받기', () => takeItem('cocoa', 'cafe'));
    } else {
      F(R, 5, y, -5.2, 1.0, 1.8, 1.0, '#3d9bff', true);
      for (let k = 0; k < 5; k++) F(R, 5.55, y + 0.3 + k * 0.32, -5.2, 0.08, 0.06, 0.8, '#ffd23f');
      R.solid.add(G.box, M(IO.x + 5, y + 0.95, IO.z - 3.25, 0.9, 0.1, 3.5, 0, 0.5), C('#ff6fae'));
      F(R, 4.55, y + 0.95, -3.25, 0.06, 0.3, 3.3, '#ff6fae'); F(R, 5.45, y + 0.95, -3.25, 0.06, 0.3, 3.3, '#ff6fae');
      addItem(6.3, -5.0, y, '🛝', '미끄럼틀 타기', () => scriptMove([IO.x + 5, y + 1.85, IO.z - 4.8], [IO.x + 5, y, IO.z - 1.2], 1.0, 'sit', 0));
      for (const [ox, oz, w, d] of [[0, -1.5, 4, 0.2], [0, 1.5, 4, 0.2], [-2, 0, 0.2, 3], [2, 0, 0.2, 3]]) F(R, -5 + ox, y, 2.5 + oz, w, 0.6, d, '#ff8fc8', true);
      for (let k = 0; k < 150; k++) FB(R, -5 + rand(-1.8, 1.8), y + rand(0.12, 0.5), 2.5 + rand(-1.3, 1.3), 0.24, pick(['#e8384f', '#3d9bff', '#ffd23f', '#34c759', '#ffffff']));
      FC(R, -5, y, -3.5, 1.25, 0.3, '#3d9bff'); FC(R, -5, y + 0.02, -3.5, 1.05, 0.3, '#2d3436');
      addItem(-5, -3.5, y, '🤸', '방방 뛰기', () => { if (P.onGround) { P.vel.y = 9.5; P.onGround = false; Snd.boing(); } }, 1.4);
      for (let k = 0; k < 6; k++) F(R, 6.5 + (k % 3) * 0.55, y + Math.floor(k / 3) * 0.5, 3.5, 0.5, 0.5, 0.5, pick(['#e8384f', '#3d9bff', '#ffd23f', '#34c759']));
      FG(R, 8.84, y + 2, -1, 0.04, 1.4, 3, '#ffffff');
      addNpc(1.5, 2.5, y, 2.5, Object.assign(randomPersonOpts(), { scale: 0.74 }), '같이 놀자! 🧸', 'cheer');
      addNpc(-2.5, -1.5, y, 0.6, Object.assign(randomPersonOpts(), { scale: 0.72 }), '미끄럼틀 재밌어! 🛝', 'cheer');
    }
  }
  const e = INT.elev, sy = startFloor * FH;
  if (fromRoof) { e.doors[startFloor].open = 1; return { x: IO.x, y: sy, z: z0 - 1.3, h: 0, f: startFloor }; }
  return { x: IO.x, y: sy, z: z1 - 3.2, h: Math.PI, f: startFloor };
}
function openElevator() {
  const e = INT.elev;
  if (!e || e.busy) return;
  sheet('🛗 몇 층으로 갈까요?', FLOOR_NAMES.map((n, i) => ({ icon: FLOOR_ICONS[i], label: n, on: i === e.floor, fn: () => rideElevator(i) })));
}
function placeInCab(y) {
  P.pos.set(IO.x, y, IO.z - 7 - 1.3); P.heading = 0; P.vel.set(0, 0, 0);
  P.comps.forEach((c, i) => c.pos.set(IO.x + (i % 2 ? -0.8 : 0.8), y, IO.z - 7 - 1.9 + Math.floor(i / 2) * 0.6));
}
function rideElevator(target) {
  const e = INT.elev;
  if (target === e.floor) { toast(`여기가 바로 ${FLOOR_NAMES[target]}이에요!`); return; }
  e.busy = true; e.target = target; e.phase = 'in'; e.t = 0;
  P.mode = 'elev';
  placeInCab(e.floor * FH);
  e.doors[e.floor].want = 1;
}
function updateElevator(dt) {
  const e = INT.elev;
  if (!e) return;
  e.doors.forEach((d, f) => {
    if (!e.busy) d.want = (f === INT.floor && Math.abs(P.pos.y - d.y) < 1.2 && Math.hypot(P.pos.x - IO.x, P.pos.z - (IO.z - 7)) < 3.4) ? 1 : 0;
    d.open = d.open < d.want ? Math.min(d.want, d.open + dt * 2.2) : Math.max(d.want, d.open - dt * 2.2);
    d.l.position.x = IO.x - 0.55 - d.open * 1.0; d.r.position.x = IO.x + 0.55 + d.open * 1.0;
    d.col.off = d.open > 0.8;
  });
  if (!e.busy) return;
  e.t += dt;
  const fd = e.doors[e.floor];
  if (e.phase === 'in' && e.t > 0.25) { fd.want = 0; e.phase = 'close'; e.t = 0; }
  else if (e.phase === 'close' && fd.open <= 0.01) {
    e.phase = 'move'; e.t = 0;
    fade(true, `🛗 ${FLOOR_NAMES[e.target]}${e.target > e.floor ? '으로 올라가요 ⬆️' : '로 내려가요 ⬇️'}`);
    Snd.tone(220, 1.1, 'sine', 0.08, 330);
  } else if (e.phase === 'move' && e.t > 1.3) {
    if (e.target === 3) { e.busy = false; e.phase = null; missionEvent('elevator', 3); exitInterior(true, true); return; }
    e.floor = INT.floor = e.target; INT.floorY = e.target * FH;
    placeInCab(INT.floorY);
    Snd.ding(); fade(false);
    e.phase = 'open'; e.t = 0; e.doors[e.floor].want = 1;
    missionEvent('elevator', e.target);
  } else if (e.phase === 'open' && e.doors[e.floor].open > 0.95) {
    e.busy = false; e.phase = null; P.mode = 'walk';
    toast(`${FLOOR_ICONS[e.floor]} ${FLOOR_NAMES[e.floor]} 도착! 🔔`);
  }
}

// ----- 가게 -----
function buildShopInt(R, door) {
  const y = 0, W = 14, D = 11, H = 4, kind = door.shop;
  const x0 = IO.x - W / 2, x1 = IO.x + W / 2, z0 = IO.z - D / 2, z1 = IO.z + D / 2;
  const look = { arcade: ['#2b1d55', 'dark'], icecream: ['#ffe0ef', 'pink'], toy: ['#dfeaff', 'wood'], bakery: ['#fff1d6', 'wood'] }[kind];
  room(R, x0, x1, z0, z1, y, H, look[0], look[1], { front: { c: IO.x, w: 2.2, h: 2.7 } });
  INT.rooms = [{ x0, x1, z0, z1, y, h: H }];
  FG(R, 0, y + 1.35, D / 2, 2.2, 2.7, 0.05, '#d6f0ff');
  iCol(IO.x - 1.1, IO.x + 1.1, z1 - 0.1, z1 + 0.1, y, y + 2.7);
  addItem(0, D / 2 - 0.9, y, '🚪', '나가기', () => exitInterior(false));
  const sign = iMesh(new THREE.PlaneGeometry(4, 1.4), signMat(`${SHOPS[kind].icon} ${SHOPS[kind].name}`, SHOPS[kind].bg, SHOPS[kind].fg));
  sign.position.set(IO.x, y + 3.1, z0 + 0.17);
  if (kind === 'arcade') {
    const ids = Object.keys(Arcade.GAMES);
    ids.forEach((gid, k) => {
      const gm = Arcade.GAMES[gid], x = -4.5 + k * 3;
      F(R, x, y, -4.65, 1.3, 2.15, 0.9, gm.color, true);
      F(R, x - 0.6, y, -4.65, 0.1, 2.25, 1.0, '#1a1238'); F(R, x + 0.6, y, -4.65, 0.1, 2.25, 1.0, '#1a1238');
      FG(R, x, y + 1.5, -4.19, 0.9, 0.68, 0.04, pick(['#9be7ff', '#b8ffb0', '#ffd1f0']));
      F(R, x, y + 1.0, -4.0, 1.3, 0.12, 0.5, '#2d3436');
      FB(R, x - 0.3, y + 1.15, -3.95, 0.1, '#e8384f'); FB(R, x + 0.15, y + 1.1, -3.92, 0.08, '#ffd23f'); FB(R, x + 0.35, y + 1.1, -3.92, 0.08, '#3d9bff');
      const mq = iMesh(new THREE.PlaneGeometry(1.24, 0.4), signMat(`${gm.icon} ${gm.name}`, '#120c2c', '#ffe66d'));
      mq.position.set(IO.x + x, y + 2.0, IO.z - 4.18);
      addItem(x, -3.3, y, gm.icon, gm.name, () => openArcade(gid), 1.25);
    });
    for (const [lz, c] of [[-5.33, '#ff4fd8'], [5.33, '#3dd6ff']]) FG(R, 0, y + 3.6, lz, 13.4, 0.08, 0.06, c);
    FG(R, -6.83, y + 3.6, 0, 0.06, 0.08, 10.4, '#3dd6ff'); FG(R, 6.83, y + 3.6, 0, 0.06, 0.08, 10.4, '#ff4fd8');
    F(R, 5.6, y, 1.6, 1.3, 1.0, 1.3, '#ff6fae', true);
    R.glass.add(G.box, M(IO.x + 5.6, y + 1.55, IO.z + 1.6, 1.25, 1.1, 1.25), C('#ffffff'));
    for (let k = 0; k < 10; k++) FB(R, 5.6 + rand(-0.45, 0.45), y + 1.12 + rand(0, 0.2), 1.6 + rand(-0.45, 0.45), 0.24, pick(['#ffd23f', '#ff8fc8', '#9be7ad', '#9fcbff']));
    F(R, -5.7, y, 1.5, 1.0, 1.0, 3, '#ffd23f', true);
    addNpc(-6.4, 1.5, y, Math.PI / 2, { shirt: '#a66bff', pants: '#2d3436', hair: 'spiky', hairColor: '#ff6fae', deco: 'glasses' }, '오락실에 온 걸 환영해! 마음껏 놀아요 🎮');
  } else if (kind === 'icecream') {
    F(R, 0, y, -3.6, 6, 1.0, 0.9, '#ffffff', true);
    R.glass.add(G.box, M(IO.x, y + 1.3, IO.z - 3.6, 5.8, 0.6, 0.85), C('#ffffff'));
    for (let k = 0; k < 8; k++) FB(R, -2.45 + k * 0.7, y + 1.12, -3.6, 0.42, ['#ff9ad5', '#fff3c4', '#a0522d', '#9be7ad', '#ffd23f', '#9fcbff', '#ff6f8f', '#ffffff'][k]);
    FG(R, 0, y + 2.6, -5.33, 4, 1.1, 0.04, '#ffd1e8');
    addNpc(0, -4.6, y, 0, { shirt: '#ff6fae', pants: '#ffffff', hair: 'pigtail', hairColor: '#5b3a29', acc: 'bow', eyes: 'big' }, '어떤 맛 줄까요? 🍦');
    roundTable(R, -4, y, 1.8, '#ffd1e8'); roundTable(R, 4, y, 1.8, '#ffd1e8');
    addItem(0, -2.5, y, '🍦', '아이스크림 받기', () => takeItem('cone', 'icecream'));
  } else if (kind === 'toy') {
    for (const lx of [-6.4, 6.4]) {
      F(R, lx, y, 0, 0.6, 2.4, 7, '#c0834a', true);
      for (let sh = 0; sh < 3; sh++) for (let k = 0; k < 6; k++) {
        const z = -2.8 + k * 1.1, yy = y + 0.6 + sh * 0.75;
        if ((k + sh) % 3 === 0) { FB(R, lx * 0.95, yy, z, 0.34, '#b07a4a'); FB(R, lx * 0.95, yy + 0.25, z, 0.24, '#b07a4a'); }
        else if ((k + sh) % 3 === 1) FB(R, lx * 0.95, yy + 0.05, z, 0.4, pick(['#e8384f', '#3d9bff', '#ffd23f']));
        else F(R, lx * 0.95, yy - 0.15, z, 0.4, 0.3, 0.6, pick(['#34c759', '#ff8a3d', '#a66bff']));
      }
    }
    F(R, 0, y, -3.6, 4, 1.0, 0.9, '#ffd23f', true);
    addNpc(0, -4.6, y, 0, { shirt: '#3d9bff', pants: '#ffd23f', hair: 'curly', hairColor: '#c58c4e', acc: 'headphones' }, '풍선 하나 줄까요? 🎈');
    F(R, 2.5, y, 2.5, 1.6, 0.12, 0.4, '#c0834a'); F(R, 2.5, y + 0.12, 2.5, 1.2, 0.7, 0.5, '#ffffff'); FB(R, 3.2, y + 1.0, 2.5, 0.5, '#ffffff');
    addItem(0, -2.5, y, '🎈', '풍선 받기', () => takeItem('balloon', 'toy'));
    addItem(-5.2, 0, y, '🧸', '곰인형 안기', () => takeItem('teddy', 'toy'));
    toyDiorama(R, door);
  } else {
    F(R, 0, y, -3.6, 6, 1.0, 0.9, '#c0834a', true); F(R, 0, y + 1.0, -3.6, 6.1, 0.06, 1.0, '#fff6e6');
    for (let k = 0; k < 9; k++) R.solid.add(G.ball, M(IO.x - 2.6 + k * 0.65, y + 1.15, IO.z - 3.6, 0.5, 0.24, 0.3, k * 0.3), C(pick(['#d9973c', '#c07a2a', '#e8b36a'])));
    for (const lx of [-6.4, 6.4]) { F(R, lx, y, 0, 0.6, 2.0, 6, '#d9a066', true); for (let k = 0; k < 10; k++) FB(R, lx * 0.95, y + 0.7 + (k % 2) * 0.7, -2.4 + (k >> 1) * 1.2, 0.4, '#d9973c'); }
    FC(R, 3.5, y, 2, 0.5, 0.9, '#ffffff', true); FC(R, 3.5, y + 0.9, 2, 0.42, 0.35, '#ff9ad5'); FB(R, 3.5, y + 1.35, 2, 0.16, '#e8384f');
    addNpc(0, -4.6, y, 0, { shirt: '#ffffff', pants: '#8d6e63', hair: 'cap', hairColor: '#ffffff', mouth: 'grin' }, '갓 구운 빵이에요! 🥐');
    addItem(0, -2.5, y, '🥐', '빵 받기', () => takeItem('bread', 'bakery'));
  }
  return { x: IO.x, y, z: IO.z + D / 2 - 2.6, h: Math.PI, f: 0 };
}

// ----- 들어가기 / 나오기 -----
function enterDoor(door) {
  if (P.mode !== 'walk') return;
  if (P.scale > 1.5) { toast('🗿 거인은 너무 커서 문으로 못 들어가요! 변신을 풀어요'); return; }
  const target = door.kind === 'roof' ? door.bld : door;
  P.mode = 'elev';
  Snd.door();
  fade(true, '');
  setTimeout(() => {
    buildInterior(target, door.kind === 'roof' ? 2 : 0, door.kind === 'roof');
    P.mode = 'walk';
    fade(false);
    const where = target === myHomeDoor() ? `⭐ ${myName()}네 집 (우리 집)` : target.homeOf ? `⭐ ${target.homeOf.name}네 집` : target.palace ? '🐉 용궁' : target.friend ? `${FRIENDS[target.friend].icon} ${FRIENDS[target.friend].name}네 집` : target.shop ? `${SHOPS[target.shop].icon} ${SHOPS[target.shop].name}` : target.place ? `${target.place.icon} ${target.place.name}` : target.title ? `🏢 ${target.title}` : target.owner ? `🏠 ${target.owner}네 집` : target.kind === 'building' ? '🏢 빌딩' : '🏠 집';
    toast(`${where} 안으로 들어왔어요!`);
    if (target.shop) Snd.bell();
    missionEvent('enter', target);
  }, 380);
}
function buildInterior(door, startFloor, fromRoof, shared) {
  clearInterior(); INT.king = null; INT.sharedHome = !!shared;
  // 우주의 별(눈꽃별)에서 들어오면, 나올 때 다시 그 별로 돌아가요
  INT.spaceMode = SPACE.mode || null;
  if (SPACE.mode) { hideAllSpace(); SPACE.mode = null; }
  INT.active = true; INT.door = door; INT.pal = null; INT.rest = null; INT.night = false; INT.group = new THREE.Group(); scene.add(INT.group);
  INT.cols = []; INT.items = []; INT.npcs = []; INT.anims = []; INT.rooms = []; INT.tv = null; INT.elev = null;
  const R = newRoomBatches();
  let sp;
  if (door.shop) { INT.kind = 'shop'; sp = buildShopInt(R, door); }
  else if (door.place && FUN_BUILD[door.place.id]) { INT.kind = door.place.id; sp = FUN_BUILD[door.place.id](R, door); }
  else if (door === myHomeDoor() || shared) { INT.kind = 'home'; sp = buildMyHome(R, door, myHome(), myName(), true); }
  else if (door.homeOf) { INT.kind = 'home'; sp = buildMyHome(R, door, door.homeOf.deco, door.homeOf.name, false); }
  else if (door.palace) { INT.kind = 'palace'; sp = buildPalaceInt(R, door); }
  else if (door.friend) { INT.kind = 'friend'; sp = buildFriendInt(R, door); }
  else if (door.kind === 'building') { INT.kind = 'tower'; sp = buildTowerInt(R, door, startFloor, fromRoof); }
  else { INT.kind = 'house'; sp = buildHouseInt(R, door); }
  finishRoom(R);
  if (world) world.group.visible = false;
  sky.visible = false;
  INT.saved = { near: scene.fog.near, far: scene.fog.far, bg: scene.background };
  scene.fog.near = 300; scene.fog.far = 600; scene.background = new THREE.Color('#141a2e');
  applyQuality();
  INT.floor = sp.f; INT.floorY = sp.y;
  P.pos.set(sp.x, sp.y, sp.z); P.vel.set(0, 0, 0); P.heading = sp.h; P.onGround = true;
  P.comps.forEach((c, i) => {
    INT.group.add(c.person.g);
    c.pos.set(sp.x + (i % 2 ? -0.9 : 0.9) * (1 + (i >> 1)), sp.y, sp.z + 0.6);
  });
  cam.yaw = sp.h + Math.PI; cam.pitch = 0.5; cam.tDist = cam.dist = 5;
  cam.target.set(sp.x, sp.y + 1.4, sp.z);
}
function clearInterior() {
  if (!INT.group) return;
  scene.remove(INT.group);
  INT.geos.forEach(g => g.dispose());
  INT.geos = []; INT.group = null; INT.rest = null; INT.active = false; INT.sharedHome = false; INT.elev = null; INT.tv = null;
}
function exitInterior(toRoof, alreadyFaded) {
  if (!INT.active) return;
  const door = INT.door, sm = INT.spaceMode;
  P.mode = 'elev';
  if (!alreadyFaded) { Snd.door(); fade(true, ''); }
  setTimeout(() => {
    clearInterior(); INT.pal = null;
    if (sm) { INT.spaceMode = null; setSpaceEnv(sm); }
    else {
      if (world) world.group.visible = true;
      sky.visible = true;
      if (INT.saved) { scene.fog.near = INT.saved.near; scene.fog.far = INT.saved.far; scene.background = INT.saved.bg; }
      applyQuality();
    }
    const spot = toRoof ? world.doors.find(d => d.kind === 'roof' && d.bld === door) || door : door;
    const y = toRoof ? spot.y : sm ? groundAt(spot.x, spot.z) : baseGround(spot.x, spot.z);
    P.pos.set(spot.x, y, spot.z); P.vel.set(0, 0, 0); P.heading = spot.ry; P.onGround = true;
    const rx = -Math.cos(spot.ry), rz = Math.sin(spot.ry);
    P.comps.forEach((c, i) => { (sm ? scene : world.group).add(c.person.g); c.pos.set(spot.x + rx * 0.8 * (i + 1), y, spot.z + rz * 0.8 * (i + 1)); });
    cam.yaw = spot.ry + (toRoof ? 0.9 : Math.PI); cam.tDist = cam.dist = toRoof ? 10 : 8; cam.pitch = toRoof ? 0.6 : 0.42;
    cam.target.set(P.pos.x, P.pos.y + 1.4, P.pos.z);
    P.mode = sm === 'sea' ? 'dive' : 'walk';
    if (sm === 'sea') { P.pos.y += 0.5; P.vel.set(0, 0, 0); }
    fade(false);
    if (toRoof) toast('🌤️ 옥상에 올라왔어요! 경치가 멋져요!');
  }, alreadyFaded ? 50 : 380);
}
function updateInterior(dt) {
  if (!INT.active) return;
  updateElevator(dt);
  if (INT.kind === 'friend') friendIntTick(dt);
  if (INT.kind === 'palace') palaceIntTick(dt);
  if (INT.tv && INT.tv.on) INT.tv.mesh.material.color.setHSL((time * 0.4) % 1, 0.7, 0.55 + Math.sin(time * 9) * 0.08);
  for (const n of INT.npcs) {
    const p = n.person;
    p.phase += dt * 3;
    const near = Math.abs(P.pos.y - n.pos.y) < 1.5 && Math.hypot(P.pos.x - n.pos.x, P.pos.z - n.pos.z) < 3.2;
    if (near && !n.said) { n.said = true; n.waveT = 1.6; say(n, n.line, 2.8); }
    if (n.waveT > 0) { n.waveT -= dt; pose(p, 'wave', 1, time); }
    else pose(p, n.act, 1, time);
  }
}

// ---------- 텃밭 ----------
const CROPS = {
  carrot:     { icon: '🥕', name: '당근', time: 22 },
  tomato:     { icon: '🍅', name: '토마토', time: 28 },
  sunflower:  { icon: '🌻', name: '해바라기', time: 26 },
  strawberry: { icon: '🍓', name: '딸기', time: 24 },
  watermelon: { icon: '🍉', name: '수박', time: 34 },
};
const CG = {};
function cropGeo(crop, st) {
  const k = crop + st;
  if (CG[k]) return CG[k];
  const b = new Batch(), leaf = C('#3fae49'), leaf2 = C('#6cc644');
  b.add(G.ball, M(0, 0, 0, 1.0, 0.22, 1.0), C('#5a3c22'));
  if (st === 0) {
    b.add(G.box, M(0, 0.15, 0, 0.05, 0.22, 0.05), leaf);
    b.add(G.box, M(0.07, 0.25, 0, 0.16, 0.03, 0.08, 0, 0, 0.4), leaf2); b.add(G.box, M(-0.07, 0.25, 0, 0.16, 0.03, 0.08, 0, 0, -0.4), leaf2);
  } else if (st === 1) {
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.add(G.box, M(Math.sin(a) * 0.12, 0.25, Math.cos(a) * 0.12, 0.1, 0.38, 0.22, a, 0.35), leaf); }
  } else {
    const big = st === 3;
    switch (crop) {
      case 'carrot':
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.add(G.box, M(Math.sin(a) * 0.08, 0.38, Math.cos(a) * 0.08, 0.06, 0.6, 0.14, a, 0.25), leaf); }
        if (big) b.add(G.cone, M(0, 0.12, 0, 0.36, 0.42, 0.36, 0, Math.PI), C('#ff8a3d'));
        break;
      case 'tomato':
        b.add(G.cyl, M(0, 0.6, -0.15, 0.05, 1.2, 0.05), C('#c0834a'));
        for (let i = 0; i < 4; i++) b.add(G.sph, M(rand(-0.2, 0.2), 0.35 + i * 0.22, rand(-0.15, 0.1), 0.42, 0.32, 0.42), i % 2 ? leaf : leaf2);
        if (big) for (let i = 0; i < 5; i++) b.add(G.ball, M(rand(-0.25, 0.25), rand(0.35, 1.0), rand(0.05, 0.2), 0.2, 0.2, 0.2), C('#e8384f'));
        break;
      case 'sunflower': {
        const hgt = big ? 1.7 : 0.9;
        b.add(G.cyl, M(0, hgt / 2, 0, 0.07, hgt, 0.07), leaf);
        b.add(G.box, M(0.18, hgt * 0.45, 0, 0.32, 0.03, 0.18, 0, 0, 0.3), leaf2); b.add(G.box, M(-0.18, hgt * 0.6, 0, 0.32, 0.03, 0.18, 0, 0, -0.3), leaf2);
        if (big) {
          b.add(G.cyl, M(0, hgt, 0.08, 0.36, 0.08, 0.36, 0, Math.PI / 2), C('#6b4a2a'));
          for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; b.add(G.box, M(Math.cos(a) * 0.26, hgt + Math.sin(a) * 0.26, 0.06, 0.18, 0.18, 0.03, 0, 0, a), C('#ffd23f')); }
        }
        break;
      }
      case 'strawberry':
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.add(G.box, M(Math.sin(a) * 0.2, 0.18, Math.cos(a) * 0.2, 0.22, 0.04, 0.3, a, -0.2), leaf); }
        if (big) for (let i = 0; i < 5; i++) { const a = i * 1.25; b.add(G.cone, M(Math.sin(a) * 0.28, 0.16, Math.cos(a) * 0.28, 0.14, 0.18, 0.14, 0, Math.PI), C('#ff3b5c')); }
        break;
      case 'watermelon':
        for (let i = 0; i < 5; i++) { const a = i * 1.3; b.add(G.box, M(Math.sin(a) * 0.35, 0.14, Math.cos(a) * 0.35, 0.3, 0.04, 0.3, a), leaf2); }
        if (big) {
          b.add(G.ball, M(0.1, 0.3, 0.1, 0.75, 0.6, 0.6), C('#2f8a3a'));
          for (const a of [-0.4, 0, 0.4]) b.add(G.box, M(0.1, 0.3, 0.1, 0.05, 0.62, 0.62, 0, a), C('#1f6a2a'));
        }
        break;
    }
  }
  return CG[k] = b.build();
}
function plantSeed(pl, crop) {
  pl.state = 'grow'; pl.crop = crop; pl.t = 0; pl.stage = 0; pl.water = 0;
  if (!pl.mesh) { pl.mesh = new THREE.Mesh(cropGeo(crop, 0), solidMat); pl.mesh.castShadow = true; pl.mesh.position.set(pl.x, pl.y, pl.z); world.group.add(pl.mesh); }
  else { pl.mesh.geometry = cropGeo(crop, 0); pl.mesh.visible = true; }
  Snd.plant();
  PS.burst(pl.x, pl.y + 0.4, pl.z, 14, ['#9be7ad', '#ffffff'], 2);
  toast(`${CROPS[crop].icon} ${CROPS[crop].name} 씨앗을 심었어요! 💧 물을 주면 빨리 자라요`);
  missionEvent('plant', crop);
}
function waterPlot(pl) {
  if (pl.water > 0) { toast('🌿 쑥쑥 자라는 중이에요!'); return; }
  pl.water = 12; Snd.water();
  for (let i = 0; i < 20; i++) PS.emit(pl.x + rand(-0.6, 0.6), pl.y + 1.4, pl.z + rand(-0.6, 0.6), 0, -3, 0, 0.5, '#7fd4ff');
  toast('💧 물을 줬어요! 두 배로 빨리 자라요');
}
function harvestPlot(pl) {
  const c = CROPS[pl.crop];
  save.harvest[pl.crop] = (save.harvest[pl.crop] || 0) + 1; store();
  pl.state = 'empty'; pl.mesh.visible = false; pl.stage = -1;
  Snd.harvest();
  PS.burst(pl.x, pl.y + 0.6, pl.z, 30, ['#ffd23f', '#ff8a3d', '#ffffff', '#9be7ad'], 4);
  toast(`${c.icon} ${c.name} 수확! (모은 채소 ${harvestTotal()}개)`);
  missionEvent('harvest', pl.crop);
}
function plotAction(pl) {
  if (pl.state === 'empty') sheet('🌱 무엇을 심을까요?', Object.entries(CROPS).map(([k, c]) => ({ icon: c.icon, label: c.name, sub: `${c.time}초면 쑥쑥`, fn: () => plantSeed(pl, k) })));
  else if (pl.state === 'grow') waterPlot(pl);
  else harvestPlot(pl);
}
function plotLabel(pl) {
  if (pl.state === 'empty') return ['🌱', '씨앗 심기'];
  if (pl.state === 'ready') return ['🧺', '수확하기'];
  return pl.water > 0 ? ['🌿', '자라는 중'] : ['💧', '물주기'];
}
function updatePlots(dt) {
  if (!world) return;
  for (const pl of world.plots) {
    if (pl.state === 'ready') { if (Math.random() < dt * 3) PS.emit(pl.x + rand(-0.4, 0.4), pl.y + 0.8, pl.z + rand(-0.4, 0.4), 0, 1, 0, 0.8, '#ffd23f'); continue; }
    if (pl.state !== 'grow') continue;
    pl.t += dt * (pl.water > 0 ? 2 : 1); pl.water = Math.max(0, pl.water - dt);
    const T = CROPS[pl.crop].time, st = pl.t >= T ? 3 : pl.t >= T * 0.5 ? 2 : pl.t >= T * 0.18 ? 1 : 0;
    if (st !== pl.stage) {
      pl.stage = st; pl.mesh.geometry = cropGeo(pl.crop, st);
      if (st === 3) { pl.state = 'ready'; PS.burst(pl.x, pl.y + 0.8, pl.z, 16, ['#ffd23f', '#ffffff'], 2); }
    }
  }
}

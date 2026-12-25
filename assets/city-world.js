'use strict';
// ===== 꼬마 시티 탐험 (2/4): 지도, 마을 만들기, 사람들, 차들 =====
const MAPS = {
  city:    { name: '반짝 도시', icon: '🏙️', desc: '빌딩 엘리베이터, 소방차, 오락실!', grad: 'linear-gradient(145deg,#3d9bff,#6c5ce7)',
             N: 5, BS: 40, RW: 14, road: 'asphalt', top: 'tile', sky: ['#4fa8ff', '#e4f5ff'], fog: [0xd8eeff, 90, 330], ground: '#7cc95a', hemi: [0xffffff, 0x8aa070],
             traffic: 22, peds: 36, shops: ['arcade', 'icecream', 'toy', 'bakery'], lights: true, sea: 'harbor', extraPark: 12,
             park: ['bus', 'motorbike', 'bicycle', 'taxi', 'sedan', 'scooter', 'sports', 'truck', 'suv', 'pickup', 'minicar', 'van'],
             cars: ['sedan', 'taxi', 'bus', 'van', 'police', 'truck', 'sedan', 'suv', 'minicar', 'pickup', 'taxi', 'ambulance'] },
  country: { name: '초록 시골', icon: '🌾', desc: '트랙터 타고 농장, 텃밭 가꾸기!', grad: 'linear-gradient(145deg,#56c26a,#f7c548)',
             N: 3, BS: 62, RW: 10, road: 'dirt', top: 'grass', sky: ['#5fbcff', '#fff4d6'], fog: [0xf2f3e0, 100, 380], ground: '#86cf5c', hemi: [0xfff8e8, 0x86a058],
             traffic: 6, peds: 16, shops: ['arcade', 'bakery'], extraPark: 6,
             park: ['tractor', 'bicycle', 'truck', 'motorbike', 'scooter', 'tractor', 'sedan', 'pickup', 'suv'], cars: ['truck', 'tractor', 'sedan', 'pickup', 'suv'] },
  beach:   { name: '햇살 바닷가', icon: '🏖️', desc: '등대, 아이스크림 가게와 차!', grad: 'linear-gradient(145deg,#2ec4ff,#ffb86b)',
             N: 4, BS: 36, RW: 12, road: 'asphalt', top: 'tile', sky: ['#36b0ff', '#fff0d6'], fog: [0xffeedd, 100, 360], ground: '#f2dc9b', hemi: [0xffffff, 0xc8b080],
             traffic: 12, peds: 28, shops: ['arcade', 'icecream'], sea: 'beach', lights: true, extraPark: 8,
             park: ['icecream', 'motorbike', 'sports', 'bicycle', 'scooter', 'sedan', 'van', 'suv', 'minicar'], cars: ['sedan', 'icecream', 'sports', 'van', 'bus', 'suv', 'minicar'] },
  snow:    { name: '눈꽃 마을', icon: '⛄', desc: '눈이 펑펑! 크리스마스 마을', grad: 'linear-gradient(145deg,#8fb6ff,#c7a6ff)',
             N: 4, BS: 38, RW: 12, road: 'snowroad', top: 'snow', sky: ['#7fa9ff', '#eef4ff'], fog: [0xe8eeff, 70, 300], ground: '#f4f8ff', hemi: [0xf4f8ff, 0xb8c4dc],
             traffic: 11, peds: 24, shops: ['arcade', 'toy', 'bakery'], snow: true, lights: true, extraPark: 8,
             park: ['firetruck', 'bicycle', 'sedan', 'van', 'truck', 'scooter', 'bus', 'suv', 'pickup'], cars: ['sedan', 'van', 'bus', 'police', 'suv', 'pickup'] },
  skycity: { name: '하늘 도시', icon: '☁️', desc: '구름 위 도시! 끝에서 떨어지면 반짝 도시로!', grad: 'linear-gradient(145deg,#48c6ef,#6f86d6)',
             N: 4, BS: 38, RW: 12, road: 'tile', top: 'tile', sky: ['#2e9fff', '#eef9ff'], fog: [0xdff4ff, 95, 360], ground: '#eaf6ff', hemi: [0xffffff, 0xbcdfff],
             traffic: 10, peds: 22, shops: ['arcade', 'icecream', 'toy'], lights: true, extraPark: 8, skyCity: true,
             park: ['sports', 'scooter', 'bicycle', 'sedan', 'minicar', 'van', 'suv'], cars: ['sedan', 'taxi', 'sports', 'van', 'minicar', 'bus'] },
  under:   { name: '지하 도시', icon: '💎', desc: '빛나는 수정 동굴! 밖으로 올라가면 반짝 도시로!', grad: 'linear-gradient(145deg,#432371,#9b5de5)',
             N: 4, BS: 38, RW: 12, road: 'asphalt', top: 'tile', sky: ['#140e2a', '#35225e'], fog: [0x231746, 65, 260], ground: '#4a3d6b', hemi: [0xc8b6ff, 0x3b2c5e],
             traffic: 10, peds: 22, shops: ['arcade', 'toy', 'bakery'], lights: true, extraPark: 8, underCity: true,
             park: ['suv', 'truck', 'motorbike', 'sedan', 'pickup', 'van', 'minicar'], cars: ['sedan', 'van', 'truck', 'police', 'suv', 'ambulance'] },
};
const MAP_KEYS = Object.keys(MAPS);
if (!MAPS[save.map]) save.map = 'city';
const SHOPS = {
  arcade:   { name: '오락실', icon: '🎮', bg: '#2b1d55', fg: '#ffe66d' },
  icecream: { name: '아이스크림', icon: '🍦', bg: '#ff6fae', fg: '#ffffff' },
  toy:      { name: '장난감 가게', icon: '🧸', bg: '#3d9bff', fg: '#ffffff' },
  bakery:   { name: '빵집', icon: '🍞', bg: '#c0834a', fg: '#fff6e6' },
};
const COLOR_NAMES = { '#e8384f': '빨간', '#7a2a20': '빨간', '#c0392b': '빨간', '#3d9bff': '파란', '#2ec4b6': '초록', '#e07a4f': '주황', '#ffffff': '하얀', '#5b3a29': '갈색', '#2d3436': '까만' };

let world = null;
const ownGeo = (g) => { world.geos.push(g); return g; };
function addMesh(geo, material, shadow = true) {
  const m = new THREE.Mesh(ownGeo(geo), material);
  m.castShadow = shadow; m.receiveShadow = true;
  world.group.add(m);
  return m;
}
function disposeWorld() {
  if (!world) return;
  for (const g of world.geos) g.dispose();
  scene.remove(world.group);
  world = null;
}

// 땅 높이: 블록 위 인도는 조금 높고, 빌딩 옥상에도 올라설 수 있어요
function blockAt(x, z) {
  if (!world) return null;
  const { RW, cell, N } = world;
  const lx = x - RW / 2, lz = z - RW / 2;
  const bi = Math.floor(lx / cell), bj = Math.floor(lz / cell);
  if (bi < 0 || bj < 0 || bi >= N || bj >= N) return null;
  if (lx - bi * cell > world.BS || lz - bj * cell > world.BS) return null;
  return world.blocks[bi * N + bj];
}
const baseGround = (x, z) => { const b = blockAt(x, z); return b ? b.top : 0; };
function groundAt(x, z, y = -1e9) {
  if (INT.active) return INT.floorY;
  if (onSurf()) return surfGround(x, z, y);
  if (SPACE.mode === 'space') return -1e9;
  let g = baseGround(x, z);
  if (world && world.seaZ !== undefined) {
    if (z > world.seaZ) g = waterGround(x, z);
    for (const p of world.piers) if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && y >= p.y - 0.9) g = Math.max(g, p.y);
  }
  if (y > 1 && world) for (const c of world.roofs) {
    if (x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && y >= c.roofY - 0.7 && c.roofY > g) g = c.roofY;
  }
  return g;
}

// 바다: 모래사장 가까이는 얕고, 더 가면 헤엄쳐요. 보물섬은 땅이에요
const SWIM_Y = -0.35;
function waterGround(x, z) {
  const is = world.island;
  if (is) { const d = Math.hypot(x - is.x, z - is.z); if (d < is.r) return d < is.r - 3 ? 0.35 : Math.max(SWIM_Y, 0.35 - (d - is.r + 3) * 0.25); }
  return z < world.seaZ + 3 ? -0.1 * (z - world.seaZ) : SWIM_Y;
}
const isSwimGround = gy => gy <= SWIM_Y + 0.01;

// ----- 꾸미기 도우미 (모두 하나로 합쳐져요) -----
function treeRound(b, x, y, z, s = 1, col = '#5cbf4a') {
  b.add(G.cyl, M(x, y + 0.9 * s, z, 0.32 * s, 1.8 * s, 0.32 * s), C('#8a5a3c'));
  b.add(G.sph, M(x, y + 2.5 * s, z, 2.4 * s, 2.1 * s, 2.4 * s), C(col));
  b.add(G.sph, M(x + 0.5 * s, y + 3.05 * s, z - 0.3 * s, 1.5 * s, 1.3 * s, 1.5 * s), shade(col, 1.15));
}
function treePine(b, x, y, z, s = 1, snowy = false) {
  b.add(G.cyl, M(x, y + 0.6 * s, z, 0.3 * s, 1.2 * s, 0.3 * s), C('#7a4b2a'));
  [[1.7, 2.8, 2.2], [2.9, 2.1, 1.9], [3.9, 1.4, 1.6]].forEach(([cy, r, h]) => {
    b.add(G.cone, M(x, y + cy * s, z, r * s, h * s, r * s), C('#2f8a4a'));
    if (snowy) b.add(G.cone, M(x, y + (cy + h * 0.28) * s, z, r * 0.62 * s, h * 0.45 * s, r * 0.62 * s), C('#ffffff'));
  });
}
function palm(b, x, y, z, s = 1) {
  let px = x, pz = z, py = y;
  const lean = rand(0, Math.PI * 2);
  for (let i = 0; i < 6; i++) {
    b.add(G.cyl, M(px, py + 0.5 * s, pz, (0.36 - i * 0.03) * s, 1.0 * s, (0.36 - i * 0.03) * s), C(i % 2 ? '#a07040' : '#8a5e34'));
    py += 0.95 * s; px += Math.sin(lean) * 0.12 * s * i * 0.4; pz += Math.cos(lean) * 0.12 * s * i * 0.4;
  }
  for (let k = 0; k < 7; k++) {
    const ry = k / 7 * Math.PI * 2, rx = 0.45, L = 1.4 * s;
    b.add(G.box, M(px + Math.sin(ry) * Math.cos(rx) * L, py - Math.sin(rx) * L + 0.2, pz + Math.cos(ry) * Math.cos(rx) * L, 0.55 * s, 0.08, 2.8 * s, ry, rx), C(k % 2 ? '#3fae49' : '#56c25a'));
  }
  for (let k = 0; k < 3; k++) b.add(G.ball, M(px + Math.sin(k * 2.1) * 0.25, py - 0.1, pz + Math.cos(k * 2.1) * 0.25, 0.3 * s, 0.3 * s, 0.3 * s), C('#6b4a2a'));
}
function streetLight(b, x, y, z) {
  b.add(G.cyl, M(x, y + 2.4, z, 0.14, 4.8, 0.14), C('#4a5060'));
  b.add(G.box, M(x, y + 4.85, z, 0.7, 0.18, 0.4), C('#4a5060'));
  b.add(G.box, M(x, y + 4.74, z, 0.5, 0.06, 0.3), C('#fff3b0'));
  if (typeof LAMP_PTS !== 'undefined') LAMP_PTS.push(x, y + 4.6, z);
}
function bench(b, x, y, z, ry) {
  b.add(G.box, M(x, y + 0.45, z, 1.6, 0.08, 0.5, ry), C('#c0834a'));
  b.add(G.box, M(x + Math.sin(ry) * -0.22, y + 0.75, z + Math.cos(ry) * -0.22, 1.6, 0.4, 0.06, ry), C('#c0834a'));
  b.add(G.box, M(x, y + 0.22, z, 1.4, 0.44, 0.08, ry), C('#4a5060'));
}
function fence(b, x0, z0, x1, z1, y, col = '#ffffff') {
  const seg = (ax, az, bx2, bz) => {
    const L = Math.hypot(bx2 - ax, bz - az), ry = Math.atan2(bx2 - ax, bz - az);
    const n = Math.max(1, Math.round(L / 2.5));
    for (let i = 0; i <= n; i++) b.add(G.box, M(lerp(ax, bx2, i / n), y + 0.55, lerp(az, bz, i / n), 0.14, 1.1, 0.14), C(col));
    for (const hy of [0.45, 0.85]) b.add(G.box, M((ax + bx2) / 2, y + hy, (az + bz) / 2, 0.08, 0.1, L, ry), C(col));
  };
  seg(x0, z0, x1, z0); seg(x1, z0, x1, z1); seg(x1, z1, x0, z1); seg(x0, z1, x0, z0);
}
function snowman(b, x, y, z) {
  b.add(G.ball, M(x, y + 0.6, z, 1.3, 1.2, 1.3), C('#ffffff'));
  b.add(G.ball, M(x, y + 1.5, z, 0.9, 0.85, 0.9), C('#ffffff'));
  b.add(G.ball, M(x, y + 2.15, z, 0.6, 0.6, 0.6), C('#ffffff'));
  b.add(G.cone, M(x, y + 2.15, z + 0.38, 0.12, 0.4, 0.12, 0, Math.PI / 2), C('#ff8a3d'));
  b.add(G.cyl, M(x, y + 2.5, z, 0.62, 0.08, 0.62), C('#2d3436'));
  b.add(G.cyl, M(x, y + 2.75, z, 0.4, 0.5, 0.4), C('#2d3436'));
  b.add(G.box, M(x, y + 1.85, z, 0.95, 0.14, 0.95), C('#e8384f'));
}
// 집: 앞문이 길 쪽을 보도록 돌려서 지어요. 들어갈 수 있는 문을 돌려줘요
function house(W, b, x, z, y, w, d, h, wall, roof, ry, opts = {}) {
  const c = Math.cos(ry), s = Math.sin(ry);
  const L = (lx, ly, lz, sx, sy, sz) => M(x + lx * c + lz * s, y + ly, z - lx * s + lz * c, sx, sy, sz, ry);
  b.add(G.box, L(0, h / 2, 0, w, h, d), C(wall));
  const rh = Math.min(w, d) * (opts.flat ? 0.08 : 0.5);
  if (opts.flat) b.add(G.box, L(0, h + 0.2, 0, w + 0.3, 0.4, d + 0.3), C(roof));
  else {
    b.add(G.pyr, L(0, h + rh / 2, 0, w + 0.9, rh, d + 0.9), C(roof));
    if (opts.snowy) b.add(G.pyr, L(0, h + rh / 2 + 0.18, 0, w + 0.45, rh * 0.96, d + 0.45), C('#ffffff'));
    if (opts.chimney) b.add(G.box, L(w * 0.25, h + rh * 0.6, -d * 0.15, 0.6, rh * 0.9, 0.6), C('#b5654a'));
  }
  const doorCol = opts.door || '#7a4a2a';
  b.add(G.box, L(0, 1.0, d / 2 + 0.04, 1.1, 2.0, 0.1), C(doorCol));
  b.add(G.ball, L(0.35, 1.0, d / 2 + 0.1, 0.1, 0.1, 0.1), C('#ffd23f'));
  b.add(G.box, L(0, 2.08, d / 2 + 0.25, 1.6, 0.1, 0.6), C(roof));
  b.add(G.box, L(0, 0.05, d / 2 + 0.7, 1.6, 0.1, 1.0), C('#cfc8bb'));
  for (const sx of [-1, 1]) {
    b.add(G.box, L(sx * w * 0.3, h * 0.55, d / 2 + 0.04, 1.0, 0.9, 0.08), C('#bfe6ff'));
    b.add(G.box, L(sx * w * 0.3, h * 0.55 - 0.5, d / 2 + 0.1, 1.2, 0.12, 0.2), C('#ffffff'));
    b.add(G.box, L(sx * (w / 2 + 0.04), h * 0.55, 0, 0.08, 0.9, 1.0), C('#bfe6ff'));
  }
  const rw = Math.abs(s) > 0.5 ? d : w, rd = Math.abs(s) > 0.5 ? w : d;
  W.cols.push({ x0: x - rw / 2, x1: x + rw / 2, z0: z - rd / 2, z1: z + rd / 2, h: y + h + rh });
  if (opts.noDoor) return null;
  const door = { id: W.doors.length, kind: 'house', x: x + s * (d / 2 + 1.3), z: z + c * (d / 2 + 1.3), y, ry,
    dx: x + s * (d / 2), dz: z + c * (d / 2), wall, roof, doorColor: doorCol, bl: opts.bl, hgt: h };
  W.doors.push(door);
  return door;
}
const faceRoad = (bl, x, z) => {
  const ds = [[bl.z1 - z, 0], [z - bl.z0, Math.PI], [bl.x1 - x, Math.PI / 2], [x - bl.x0, -Math.PI / 2]];
  ds.sort((a, b) => a[0] - b[0]);
  return ds[0][1];
};

// ----- 블록 채우기 -----
const PALETTE = ['#f6e7d8', '#dfe8f5', '#f5d0c5', '#cfe8e0', '#e9dcf5', '#fff1c9', '#d4e4ff', '#ffd9e6', '#e0f0d0', '#cdd6e6'];
function cityBuilding(W, solid, bld, x0, x1, z0, z1, y, h, color, bl) {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, roofY = y + h + 0.65;
  bld.add(G.box, M(cx, y + h / 2, cz, w, h, d), C(color), facadeUV(w, h, d));
  solid.add(G.box, M(cx, y + h + 0.3, cz, w + 0.4, 0.6, d + 0.4), shade(color, 0.72));
  solid.add(G.box, M(cx, y + h + 0.62, cz, w - 0.8, 0.05, d - 0.8), C('#b7bcc6'));
  for (let i = 0; i < 3; i++) {
    let ox = rand(-w / 3, w / 3), oz = rand(-d / 3, d / 3);
    if (Math.abs(ox) < 2.4 && Math.abs(oz) < 2.4) ox += ox < 0 ? -2.4 : 2.4;
    if (Math.random() < 0.6) solid.add(G.box, M(cx + ox, y + h + 1.1, cz + oz, rand(1.2, 2.2), rand(0.8, 1.4), rand(1.2, 2.2)), C(pick(['#d8dde6', '#c4cad6', '#ffffff'])));
  }
  // 길 쪽 1층: 문과 차양
  const ry = faceRoad(bl, cx, cz), s = Math.sin(ry), c = Math.cos(ry);
  const half = Math.abs(s) > 0.5 ? w / 2 : d / 2, span = Math.abs(s) > 0.5 ? d : w;
  const awn = pick(['#e8384f', '#3d9bff', '#34c759', '#ff8a3d', '#a66bff', '#ffd23f']);
  solid.add(G.box, M(cx + s * (half + 0.7), y + 3.3, cz + c * (half + 0.7), span * 0.7, 0.14, 1.5, ry), C(awn));
  solid.add(G.box, M(cx + s * (half + 0.05), y + 1.25, cz + c * (half + 0.05), 2.2, 2.5, 0.12, ry), C('#3a4152'));
  solid.add(G.box, M(cx + s * (half + 0.09), y + 1.25, cz + c * (half + 0.09), 0.06, 2.5, 0.14, ry), C('#c9cfda'));
  const col = { x0, x1, z0, z1, h: roofY, roof: true, roofY };
  W.cols.push(col); W.roofs.push(col);
  const door = { id: W.doors.length, kind: 'building', x: cx + s * (half + 1.3), z: cz + c * (half + 1.3), y, ry,
    dx: cx + s * half, dz: cz + c * half, col, color, bl, hgt: h };
  W.doors.push(door);
  // 옥상 계단실 (엘리베이터로 이어져요)
  solid.add(G.box, M(cx, roofY + 1.3, cz, 2.8, 2.6, 2.8), shade(color, 0.9));
  solid.add(G.box, M(cx, roofY + 2.66, cz, 3.2, 0.12, 3.2), C('#9aa3b5'));
  solid.add(G.box, M(cx + s * 1.42, roofY + 1.05, cz + c * 1.42, 1.1, 2.1, 0.1, ry), C('#3a4152'));
  W.cols.push({ x0: cx - 1.4, x1: cx + 1.4, z0: cz - 1.4, z1: cz + 1.4, y0: roofY, h: roofY + 2.6 });
  W.doors.push({ id: W.doors.length, kind: 'roof', x: cx + s * 2.6, z: cz + c * 2.6, y: roofY, ry, bld: door });
  return door;
}
function fillCity(W, bl, solid, bld) {
  const y = bl.top, m = 3.4;
  const center = (W.N - 1) / 2, dist = Math.hypot(bl.bi - center, bl.bj - center) / (center * 1.42 + 0.01);
  if (bl.kind === 'park') {
    solid.add(G.box, M(bl.cx, y + 0.06, bl.cz, W.BS - 5, 0.12, W.BS - 5), C('#7fd16a'));
    solid.add(G.box, M(bl.cx, y + 0.08, bl.cz, 3, 0.12, W.BS - 5), C('#e9dcc6'));
    solid.add(G.box, M(bl.cx, y + 0.08, bl.cz, W.BS - 5, 0.12, 3), C('#e9dcc6'));
    solid.add(G.cyl, M(bl.cx, y + 0.35, bl.cz, 9, 0.7, 9), C('#d9d4ca'));
    solid.add(G.cyl, M(bl.cx, y + 0.42, bl.cz, 7.8, 0.7, 7.8), C('#5ec8f2'));
    solid.add(G.cyl, M(bl.cx, y + 1.3, bl.cz, 0.8, 2.2, 0.8), C('#d9d4ca'));
    solid.add(G.cyl, M(bl.cx, y + 2.4, bl.cz, 3, 0.3, 3), C('#d9d4ca'));
    solid.add(G.ball, M(bl.cx, y + 2.9, bl.cz, 1.6, 1.0, 1.6), C('#8fdcff'));
    W.cols.push({ x0: bl.cx - 4.5, x1: bl.cx + 4.5, z0: bl.cz - 4.5, z1: bl.cz + 4.5, h: y + 3 });
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * Math.PI * 2, r = W.BS * 0.34;
      if (Math.abs(Math.sin(a * 2)) < 0.25) continue;
      treeRound(solid, bl.cx + Math.cos(a) * r, y, bl.cz + Math.sin(a) * r, rand(0.9, 1.2), pick(['#5cbf4a', '#4cae3f', '#7fd16a']));
    }
    for (const [dx, dz, ry] of [[7, 0, Math.PI / 2], [-7, 0, -Math.PI / 2], [0, 7, 0], [0, -7, Math.PI]]) bench(solid, bl.cx + dx, y, bl.cz + dz, ry);
    W.landmark = { x: bl.cx, z: bl.cz, name: '분수 공원' };
    return;
  }
  const lx0 = bl.x0 + m, lx1 = bl.x1 - m, lz0 = bl.z0 + m, lz1 = bl.z1 - m;
  const mx = (lx0 + lx1) / 2 + rand(-3, 3), mz = (lz0 + lz1) / 2 + rand(-3, 3), gap = 0.8;
  const r = Math.random();
  let lots;
  if (r < 0.18) lots = [[lx0, lx1, lz0, lz1]];
  else if (r < 0.42) lots = Math.random() < 0.5 ? [[lx0, mx - gap, lz0, lz1], [mx + gap, lx1, lz0, lz1]] : [[lx0, lx1, lz0, mz - gap], [lx0, lx1, mz + gap, lz1]];
  else lots = [[lx0, mx - gap, lz0, mz - gap], [mx + gap, lx1, lz0, mz - gap], [lx0, mx - gap, mz + gap, lz1], [mx + gap, lx1, mz + gap, lz1]];
  const hMax = 12 + 40 * clamp(1 - dist, 0, 1);
  for (const [a, b2, c, d] of lots) {
    let h = Math.max(6.8, Math.round(rand(8, hMax) / 3.4) * 3.4);
    if (bl.landmark) h = 74.8;
    const door = cityBuilding(W, solid, bld, a, b2, c, d, y, h, pick(PALETTE), bl);
    if (bl.landmark) {
      solid.add(G.cyl, M((a + b2) / 2 + 3, door.col.roofY + 5, (c + d) / 2 + 3, 0.5, 10, 0.5), C('#e8384f'));
      solid.add(G.ball, M((a + b2) / 2 + 3, door.col.roofY + 10.2, (c + d) / 2 + 3, 1, 1, 1), C('#ffd23f'));
      bl.landmark = false;
    }
  }
  const inset = 1.2;
  for (const side of [0, 1, 2, 3]) {
    const along = W.BS - 8;
    for (let t = 4; t <= along + 4; t += 9) {
      const [x, z] = side === 0 ? [bl.x0 + t, bl.z0 + inset] : side === 1 ? [bl.x1 - inset, bl.z0 + t] : side === 2 ? [bl.x1 - t, bl.z1 - inset] : [bl.x0 + inset, bl.z1 - t];
      treeRound(solid, x, y, z, rand(0.55, 0.7), pick(['#5cbf4a', '#4cae3f']));
    }
  }
  for (const [x, z] of [[bl.x0 + 0.9, bl.z0 + 0.9], [bl.x1 - 0.9, bl.z0 + 0.9], [bl.x1 - 0.9, bl.z1 - 0.9], [bl.x0 + 0.9, bl.z1 - 0.9]]) streetLight(solid, x, y, z);
}
function fillFarm(W, bl, solid) {
  const y = bl.top, { cx, cz } = bl, S = W.BS;
  switch (bl.kind) {
    case 'field': {
      const crop = pick([['#5fbf3f', '#4aa832'], ['#f2c84b', '#e3b53a'], ['#7ed957', '#e8384f']]);
      for (let z = bl.z0 + 6, k = 0; z < bl.z1 - 6; z += 2.4, k++) solid.add(G.box, M(cx, y + 0.3, z, S - 12, 0.5, 1.3), C(crop[k % 2]));
      solid.add(G.cyl, M(cx + 6, y + 1.3, cz, 0.12, 2.6, 0.12), C('#8a5a3c'));
      solid.add(G.box, M(cx + 6, y + 2.0, cz, 1.8, 0.12, 0.12), C('#8a5a3c'));
      solid.add(G.box, M(cx + 6, y + 1.9, cz, 0.7, 0.9, 0.4), C('#3d9bff'));
      solid.add(G.ball, M(cx + 6, y + 2.65, cz, 0.6, 0.6, 0.6), C('#f2d29b'));
      solid.add(G.cone, M(cx + 6, y + 3.05, cz, 1.0, 0.4, 1.0), C('#e3b53a'));
      break;
    }
    case 'farmhouse': {
      house(W, solid, cx - 10, cz + 6, y, 9, 8, 4.5, '#fff6e6', '#e8384f', faceRoad(bl, cx - 10, cz + 6), { chimney: true, bl });
      house(W, solid, cx + 10, cz - 6, y, 11, 14, 6, '#c0392b', '#7a2a20', 0, { noDoor: true });
      solid.add(G.box, M(cx + 10, y + 2.2, cz + 1.05, 3.4, 4.4, 0.1), C('#ffffff'));
      solid.add(G.cyl, M(cx + 18.5, y + 5, cz - 10, 4, 10, 4), C('#d9dde6'));
      solid.add(G.ball, M(cx + 18.5, y + 10, cz - 10, 4, 3, 4), C('#9aa3b5'));
      W.cols.push({ x0: cx + 16.5, x1: cx + 20.5, z0: cz - 12, z1: cz - 8, h: y + 11 });
      for (let i = 0; i < 5; i++) solid.add(G.cyl, M(cx - 14 + i * 2.6, y + 0.7, cz - 14, 1.6, 1.4, 1.6, 0, 0, Math.PI / 2), C('#f2c84b'));
      break;
    }
    case 'village':
      for (const [dx, dz] of [[-14, -12], [14, -12], [-14, 12], [14, 12]]) {
        const x = cx + dx, z = cz + dz;
        house(W, solid, x, z, y, rand(8, 10), rand(8, 9), rand(4, 5), pick(['#fff6e6', '#ffe3c4', '#e8f5e0', '#ffe0e6']), pick(['#e8384f', '#3d9bff', '#5b3a29', '#2ec4b6']), faceRoad(bl, x, z), { chimney: true, bl });
      }
      for (let i = 0; i < 6; i++) treeRound(solid, cx + rand(-6, 6), y, cz + rand(-6, 6), rand(0.8, 1.1));
      break;
    case 'pasture':
      fence(solid, bl.x0 + 5, bl.z0 + 5, bl.x1 - 5, bl.z1 - 5, y, '#c0834a');
      solid.add(G.box, M(cx, y + 0.4, cz - 8, 4, 0.8, 1.2), C('#8a5a3c'));
      solid.add(G.box, M(cx, y + 0.75, cz - 8, 3.6, 0.1, 0.9), C('#5ec8f2'));
      for (let i = 0; i < 4; i++) treeRound(solid, bl.x0 + 8 + i * 15, y, bl.z1 - 9, rand(0.9, 1.2));
      W.pastures.push({ x0: bl.x0 + 7, x1: bl.x1 - 7, z0: bl.z0 + 7, z1: bl.z1 - 12, y });
      break;
    case 'orchard':
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        const x = bl.x0 + 10 + i * (S - 20) / 3, z = bl.z0 + 10 + j * (S - 20) / 3;
        treeRound(solid, x, y, z, 1.0, '#4cae3f');
        for (let k = 0; k < 6; k++) solid.add(G.ball, M(x + rand(-1, 1), y + rand(2, 3.2), z + rand(-1, 1), 0.32, 0.32, 0.32), C(pick(['#e8384f', '#ff8a3d', '#ffd23f'])));
      }
      break;
    case 'windmill': {
      solid.add(G.cyl, M(cx, y + 0.05, cz, 30, 0.1, 30), C('#9ad86d'));
      solid.add(new THREE.CylinderGeometry(1.8, 3.2, 14, 8), M(cx, y + 7, cz), C('#fff6e6'));
      solid.add(G.cone, M(cx, y + 15.2, cz, 4.6, 3, 4.6), C('#c0392b'));
      solid.add(G.box, M(cx, y + 1.4, cz + 2.9, 1.4, 2.6, 0.2), C('#7a4a2a'));
      W.cols.push({ x0: cx - 3, x1: cx + 3, z0: cz - 3, z1: cz + 3, h: y + 17 });
      const bb = new Batch();
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2;
        bb.add(G.box, M(Math.sin(a) * 4.2, Math.cos(a) * 4.2, 0, 0.3, 8, 0.15, 0, 0, -a), C('#8a5a3c'));
        bb.add(G.box, M(Math.sin(a) * 4.6 + Math.cos(a) * 0.8, Math.cos(a) * 4.6 - Math.sin(a) * 0.8, 0.05, 1.6, 6.5, 0.06, 0, 0, -a), C('#ffffff'));
      }
      bb.add(G.cyl, M(0, 0, 0, 1, 0.6, 1, 0, Math.PI / 2), C('#5b3a29'));
      const blades = addMesh(bb.build(), solidMat);
      blades.position.set(cx, y + 13, cz + 3.4);
      W.anim.push(dt => { blades.rotation.z += dt * 0.9; });
      for (let i = 0; i < 8; i++) treeRound(solid, cx + Math.cos(i) * 22, y, cz + Math.sin(i) * 22, rand(0.9, 1.3));
      W.high = { x: cx, z: cz, y: y + 17, name: '풍차' };
      break;
    }
    case 'pond':
      solid.add(G.cyl, M(cx, y + 0.05, cz, 30, 0.12, 22), C('#5ec8f2'));
      solid.add(G.cyl, M(cx, y + 0.04, cz, 33, 0.1, 25), C('#d9c79b'));
      for (let i = 0; i < 9; i++) treeRound(solid, cx + Math.cos(i * 0.7) * 21, y, cz + Math.sin(i * 0.7) * 17, rand(0.8, 1.2));
      for (let i = 0; i < 4; i++) {
        const x = cx + rand(-8, 8), z = cz + rand(-5, 5);
        solid.add(G.ball, M(x, y + 0.35, z, 0.7, 0.5, 0.9), C('#ffffff'));
        solid.add(G.ball, M(x, y + 0.75, z + 0.35, 0.36, 0.36, 0.36), C('#ffffff'));
        solid.add(G.cone, M(x, y + 0.72, z + 0.62, 0.14, 0.25, 0.14, 0, Math.PI / 2), C('#ff8a3d'));
      }
      W.landmark = { x: cx, z: cz, name: '연못' };
      break;
  }
}
function fillBeach(W, bl, solid) {
  const y = bl.top, { cx, cz } = bl;
  if (bl.kind === 'plaza') {
    solid.add(G.box, M(cx, y + 0.05, cz, W.BS - 6, 0.1, W.BS - 6), C('#f7e7c4'));
    solid.add(G.cyl, M(cx, y + 0.35, cz, 7, 0.7, 7), C('#ffffff'));
    solid.add(G.cyl, M(cx, y + 0.42, cz, 6, 0.7, 6), C('#3fd0ff'));
    W.cols.push({ x0: cx - 3.5, x1: cx + 3.5, z0: cz - 3.5, z1: cz + 3.5, h: y + 1 });
    for (let i = 0; i < 8; i++) palm(solid, cx + Math.cos(i * 0.8) * 11, y, cz + Math.sin(i * 0.8) * 11, rand(0.9, 1.15));
    W.landmark = { x: cx, z: cz, name: '분수 광장' };
    return;
  }
  for (const [dx, dz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) {
    if (Math.random() < 0.15) { palm(solid, cx + dx, y, cz + dz, rand(1, 1.2)); continue; }
    const x = cx + dx, z = cz + dz;
    house(W, solid, x, z, y, rand(7, 9), rand(7, 9), rand(4, 7), pick(['#ffffff', '#fff1c9', '#cfe8ff', '#ffd9e6', '#d4f5e9']),
      pick(['#e07a4f', '#3d9bff', '#2ec4b6', '#ffffff']), faceRoad(bl, x, z), { flat: Math.random() < 0.5, door: pick(['#3d9bff', '#e07a4f', '#2ec4b6']), bl });
  }
  for (const [x, z] of [[bl.x0 + 1.5, bl.z0 + 1.5], [bl.x1 - 1.5, bl.z1 - 1.5], [bl.x1 - 1.5, bl.z0 + 1.5], [bl.x0 + 1.5, bl.z1 - 1.5]]) palm(solid, x, y, z, 0.8);
}
function fillSnow(W, bl, solid) {
  const y = bl.top, { cx, cz } = bl;
  if (bl.kind === 'xmas') {
    treePine(solid, cx, y, cz, 4.2, true);
    for (let i = 0; i < 40; i++) {
      const a = rand(0, Math.PI * 2), hh = rand(3, 15), r = (1 - hh / 18) * 9 + 0.6;
      solid.add(G.ball, M(cx + Math.cos(a) * r, y + hh, cz + Math.sin(a) * r, 0.7, 0.7, 0.7), C(pick(['#e8384f', '#ffd23f', '#3d9bff', '#ff6fae'])));
    }
    solid.add(G.sph, M(cx, y + 18.2, cz, 2, 2, 2), C('#ffd23f'));
    W.cols.push({ x0: cx - 6, x1: cx + 6, z0: cz - 6, z1: cz + 6, h: y + 19 });
    for (const [dx, dz] of [[-12, -12], [12, 12], [12, -12], [-12, 12]]) snowman(solid, cx + dx, y, cz + dz);
    W.landmark = { x: cx, z: cz, name: '크리스마스 트리' };
    W.high = { x: cx, z: cz, y: y + 17, name: '트리 꼭대기 별' };
    return;
  }
  if (bl.kind === 'rink') {
    solid.add(G.box, M(cx, y + 0.06, cz, W.BS - 12, 0.1, W.BS - 14), C('#bfe8ff'));
    fence(solid, cx - (W.BS - 12) / 2, cz - (W.BS - 14) / 2, cx + (W.BS - 12) / 2, cz + (W.BS - 14) / 2, y, '#e8384f');
    for (let i = 0; i < 6; i++) treePine(solid, bl.x0 + 3 + i * (W.BS - 6) / 5, y, bl.z1 - 2.5, 0.7, true);
    return;
  }
  for (const [dx, dz] of [[-8.5, -8.5], [8.5, -8.5], [-8.5, 8.5], [8.5, 8.5]]) {
    const x = cx + dx, z = cz + dz;
    if (Math.random() < 0.2) { treePine(solid, x, y, z, rand(1, 1.4), true); snowman(solid, x + 3, y, z + 2); continue; }
    house(W, solid, x, z, y, rand(7, 9), rand(7, 9), rand(4, 5.5), pick(['#c0392b', '#8d6e63', '#3d5a80', '#2f8a4a', '#fff6e6']),
      pick(['#5b3a29', '#2d3436', '#7a2a20']), faceRoad(bl, x, z), { snowy: true, chimney: true, door: '#ffd23f', bl });
  }
  for (const [x, z] of [[bl.x0 + 1.4, bl.z0 + 1.4], [bl.x1 - 1.4, bl.z1 - 1.4]]) treePine(solid, x, y, z, 0.7, true);
}
// 텃밭: 씨앗을 심을 수 있는 빈 땅
function fillGarden(W, bl, solid) {
  const y = bl.top, { cx, cz } = bl, snowy = W.T.top === 'snow';
  solid.add(G.box, M(cx, y + 0.05, cz, W.BS - 5, 0.1, W.BS - 5), C(snowy ? '#eef4ff' : '#8fd66a'));
  const cols = 4, rows = 3, sp = 3.4;
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = cx + (i - (cols - 1) / 2) * sp, z = cz + (j - (rows - 1) / 2) * sp - 2;
    solid.add(G.box, M(x, y + 0.2, z, 2.3, 0.22, 2.3), C('#6b4a2a'));
    for (const [ox, oz, w, d] of [[0, 1.2, 2.6, 0.18], [0, -1.2, 2.6, 0.18], [1.2, 0, 0.18, 2.6], [-1.2, 0, 0.18, 2.6]]) solid.add(G.box, M(x + ox, y + 0.25, z + oz, w, 0.32, d), C('#b07a4a'));
    W.plots.push({ x, z, y: y + 0.31, state: 'empty', crop: null, t: 0, stage: -1, water: 0, mesh: null });
  }
  fence(solid, bl.x0 + 2.5, bl.z0 + 2.5, bl.x1 - 2.5, bl.z1 - 2.5, y, snowy ? '#e8384f' : '#c0834a');
  house(W, solid, cx + W.BS * 0.28, cz + W.BS * 0.3 - 2, y, 4.5, 3.5, 3, '#c0834a', '#5b3a29', 0, { noDoor: true, snowy });
  for (const [dx, dz] of [[-W.BS * 0.32, W.BS * 0.32], [-W.BS * 0.32, -W.BS * 0.32], [W.BS * 0.32, -W.BS * 0.32]])
    snowy ? treePine(solid, cx + dx, y, cz + dz, 0.8, true) : treeRound(solid, cx + dx, y, cz + dz, 0.8, '#5cbf4a');
  solid.add(G.cyl, M(cx - 2, y + 0.35, cz + 6.2, 0.5, 0.5, 0.5), C('#3d9bff'));
  solid.add(G.cyl, M(cx - 1.6, y + 0.55, cz + 6.2, 0.08, 0.5, 0.08, 0, 0, -0.8), C('#3d9bff'));
  const post = (dx) => solid.add(G.box, M(cx + dx, y + 0.9, cz + W.BS / 2 - 3.2, 0.14, 1.8, 0.14), C('#8a5a3c'));
  post(-1.2); post(1.2);
  const sign = addMesh(new THREE.PlaneGeometry(2.8, 0.98), signMat('🌱 텃밭', '#4a9e3a', '#ffffff'), false);
  sign.position.set(cx, y + 1.7, cz + W.BS / 2 - 3.12);
  W.garden = { x: cx, z: cz };
}
const signGeo = new THREE.PlaneGeometry(2.8, 0.98);
function assignShops(W, list) {
  const kind = W.key === 'city' ? 'building' : 'house', c = W.size / 2;
  const cands = W.doors.filter(d => d.kind === kind).sort((a, b) => Math.hypot(a.x - c, a.z - c) - Math.hypot(b.x - c, b.z - c));
  const used = new Set();
  for (const shop of list) {
    const d = cands.find(q => !q.shop && !used.has(q.bl));
    if (!d) break;
    d.shop = shop; used.add(d.bl);
    const sh = SHOPS[shop];
    const m = new THREE.Mesh(signGeo, signMat(`${sh.icon} ${sh.name}`, sh.bg, sh.fg));
    m.position.set(d.dx + Math.sin(d.ry) * 0.14, d.y + (kind === 'building' ? 4.3 : 2.75), d.dz + Math.cos(d.ry) * 0.14);
    m.rotation.y = d.ry;
    W.group.add(m);
  }
}

// ----- 신호등: 빨강 → 초록 → 노랑, 가로길과 세로길이 번갈아 가요 -----
const SIG_T = 17;
function sigState(par, axis) {
  const t = ((time + par * 8.5) % SIG_T + SIG_T) % SIG_T;
  if (axis === 0) return t < 7 ? 'g' : t < 8.5 ? 'y' : 'r';
  return t < 8.5 ? 'r' : t < 15.5 ? 'g' : 'y';
}
function buildLights(W, solid) {
  const N = W.N, H = W.RW / 2 + 0.9, groups = {};
  const LC = { r: '#ff2a2a', y: '#ffc21a', g: '#2bff6a' }, LY = { r: 0.3, y: 0, g: -0.3 };
  W.lights = new Map();
  const pole = C('#3a3f4c'), box2 = C('#22252c'), off = C('#3c3f47');
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    if ((i > 0) + (i < N) + (j > 0) + (j < N) < 3) continue;
    const par = (i + j) % 2, cx = i * W.cell, cz = j * W.cell;
    W.lights.set(i * 100 + j, par);
    for (const [sx, sz] of [[1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const x = cx + sx * H, z = cz + sz * H, top = 4.4;
      solid.add(G.cyl, M(x, top / 2, z, 0.16, top, 0.16), pole);
      solid.add(G.cyl, M(x, 0.1, z, 0.4, 0.2, 0.4), pole);
      // 가로길(x)용, 세로길(z)용 신호등 머리
      for (const ax of [0, 1]) {
        const hx = ax === 0 ? x : x - sx * 0.42, hz = ax === 0 ? z - sz * 0.42 : z, hy = top - 0.35;
        solid.add(G.box, M(hx, hy, hz, ax === 0 ? 0.26 : 0.34, 1.0, ax === 0 ? 0.34 : 0.26), box2);
        solid.add(G.box, M(hx, hy + 0.53, hz, ax === 0 ? 0.34 : 0.42, 0.06, ax === 0 ? 0.42 : 0.34), box2);
        for (const c of ['r', 'y', 'g']) for (const f of [1, -1]) {
          const lx = ax === 0 ? hx + f * 0.14 : hx, lz = ax === 0 ? hz : hz + f * 0.14, rot = ax === 0 ? [0, 0, Math.PI / 2] : [0, Math.PI / 2, 0];
          solid.add(G.cyl, M(lx, hy + LY[c], lz, 0.22, 0.03, 0.22, rot[0], rot[1], rot[2]), off);
          const gb = groups[par + '' + ax + c] || (groups[par + '' + ax + c] = new Batch());
          const ox = ax === 0 ? f * 0.025 : 0, oz = ax === 0 ? 0 : f * 0.025;
          gb.add(G.cyl, M(lx + ox, hy + LY[c], lz + oz, 0.22, 0.03, 0.22, rot[0], rot[1], rot[2]), C(LC[c]));
        }
      }
    }
  }
  W.lightMeshes = {};
  for (const k in groups) { const m = addMesh(groups[k].build(), glowMat, false); W.lightMeshes[k] = m; }
  W.anim.push(() => {
    for (const par of [0, 1]) for (const ax of [0, 1]) {
      const st = sigState(par, ax);
      for (const c of ['r', 'y', 'g']) { const m = W.lightMeshes[par + '' + ax + c]; if (m) m.visible = st === c; }
    }
  });
}

// ----- 건물 이름표 (병원, 경찰서, 소방서, 유치원…) -----
const PLACES = [
  { id: 'hospital', name: '병원', icon: '🏥', bg: '#ffffff', fg: '#e8384f', car: 'ambulance' },
  { id: 'police', name: '경찰서', icon: '🚓', bg: '#2f5bea', fg: '#ffffff', car: 'police' },
  { id: 'fire', name: '소방서', icon: '🚒', bg: '#e8384f', fg: '#ffffff', car: 'firetruck' },
  { id: 'pizza', name: '꼬마 식당', icon: '🍕', bg: '#e07a4f', fg: '#ffffff' },
  { id: 'lab', name: '마법 과학실', icon: '🧪', bg: '#6b4bc8', fg: '#fff3b0' },
  { id: 'water', name: '워터파크', icon: '🌊', bg: '#3d9bff', fg: '#ffffff' },
  { id: 'museum', name: '박물관', icon: '🏛️', bg: '#c9b18a', fg: '#3b2a20' },
  { id: 'school', name: '유치원', icon: '🏫', bg: '#ffd23f', fg: '#5b3a29', car: 'bus' },
  { id: 'library', name: '도서관', icon: '📚', bg: '#8d6e63', fg: '#ffffff' },
  { id: 'post', name: '우체국', icon: '📮', bg: '#ff6b35', fg: '#ffffff', car: 'truck' },
  { id: 'mart', name: '마트', icon: '🛒', bg: '#34c759', fg: '#ffffff' },
  { id: 'bank', name: '은행', icon: '🏦', bg: '#1e88e5', fg: '#ffffff' },
  { id: 'cafe', name: '카페', icon: '☕', bg: '#6b3e1f', fg: '#ffffff' },
  { id: 'hotel', name: '호텔', icon: '🏨', bg: '#6c5ce7', fg: '#ffffff', car: 'taxi' },
  { id: 'pharmacy', name: '약국', icon: '💊', bg: '#2ec4b6', fg: '#ffffff' },
  { id: 'cinema', name: '영화관', icon: '🎬', bg: '#2d3436', fg: '#ffd23f' },
  { id: 'flower', name: '꽃집', icon: '💐', bg: '#ff8fc8', fg: '#ffffff' },
  { id: 'hair', name: '미용실', icon: '💇', bg: '#a66bff', fg: '#ffffff' },
  { id: 'gym', name: '태권도장', icon: '🥋', bg: '#3d5a80', fg: '#ffffff' },
];
const BLD_NAMES = ['햇살 아파트', '무지개 빌딩', '구름 타워', '별빛 아파트', '꿈나무 빌딩', '해님 오피스', '달님 아파트', '새싹 빌딩', '바람 타워', '하늘 아파트', '사랑 빌딩', '푸른 타워'];
const KID_NAMES = ['민준', '서연', '하준', '지우', '도윤', '하은', '시우', '수아', '주원', '지아', '예준', '윤서', '건우', '채원', '우진', '지호', '소율', '은우', '다은', '현우', '나은', '이안'];
const bigSignGeo = new THREE.PlaneGeometry(6, 2.1), plateGeo = new THREE.PlaneGeometry(1.9, 0.66);
function signOn(W, d, geo, m, y, out = 0.14) {
  const s = new THREE.Mesh(geo, m);
  s.position.set(d.dx + Math.sin(d.ry) * out, y, d.dz + Math.cos(d.ry) * out);
  s.rotation.y = d.ry;
  W.group.add(s);
  return s;
}
function assignPlaces(W) {
  W.placeCars = [];
  if (W.key === 'city') {
    const c = W.size / 2;
    const cands = W.doors.filter(d => d.kind === 'building' && !d.shop).sort((a, b) => Math.hypot(a.x - c, a.z - c) - Math.hypot(b.x - c, b.z - c));
    const used = new Set();
    let pi = 0;
    for (const d of cands) if (pi < PLACES.length && !used.has(d.bl)) { d.place = PLACES[pi++]; used.add(d.bl); }
    let gi = 0;
    for (const d of cands) {
      const pl = d.place;
      if (pl) {
        signOn(W, d, signGeo, signMat(`${pl.icon} ${pl.name}`, pl.bg, pl.fg), d.y + 4.3);
        // 멀리서도 보이는 옥상 큰 간판
        signOn(W, d, bigSignGeo, signMat(`${pl.icon} ${pl.name}`, pl.bg, pl.fg), d.col.roofY + 1.35, 0.3);
        if (pl.car) {
          const s = Math.sin(d.ry), co = Math.cos(d.ry), k = 3.4 + 1.4;
          W.placeCars.push({ type: pl.car, x: d.dx + s * k, z: d.dz + co * k, heading: d.ry + Math.PI / 2 });
        }
      } else {
        d.title = BLD_NAMES[gi++ % BLD_NAMES.length];
        signOn(W, d, signGeo, signMat(`🏢 ${d.title}`, '#ffffff', '#3d4a66'), d.y + 4.3);
      }
    }
  } else {
    funAssign(W);
    let k = 0;
    for (const d of W.doors) {
      if (d.kind !== 'house' || d.shop || d.place) continue;
      d.owner = KID_NAMES[k++ % KID_NAMES.length];
      signOn(W, d, plateGeo, signMat(`🏠 ${d.owner}네 집`, '#fff6e6', '#6b3e1f'), d.y + 2.72, 0.13);
    }
  }
}

// ----- 바다: 모래사장(또는 항구), 선착장, 배, 보물섬 -----
function buildSea(W, solid) {
  const T = W.T, N = W.N, shore = N * W.cell + W.RW / 2, seaZ = shore + 44, harbor = T.sea === 'harbor';
  W.seaZ = seaZ;
  solid.add(G.box, M(W.size / 2, 0.03, shore + 22, 3000, 0.06, 44), C(harbor ? '#d3d7de' : '#f7e3ae'));
  if (harbor) {
    for (let x = -60; x < W.size + 60; x += 2.5) solid.add(G.box, M(x, 0.07, shore + 12, 1.2, 0.02, 24), C('#c4c9d2'));
    solid.add(G.box, M(W.size / 2, -0.6, seaZ - 0.3, 3000, 1.4, 0.6), C('#8f98a8'));
    for (let x = -40; x < W.size + 40; x += 20) streetLight(solid, x, 0, seaZ - 3);
    for (let x = -30; x < W.size + 30; x += 30) bench(solid, x + 10, 0, seaZ - 5, Math.PI);
    for (let x = -50; x < W.size + 50; x += 7) { solid.add(G.cyl, M(x, 0.35, seaZ - 0.9, 0.36, 0.7, 0.36), C('#2d3436')); solid.add(G.ball, M(x, 0.72, seaZ - 0.9, 0.42, 0.25, 0.42), C('#2d3436')); }
    for (let i = 0; i < 6; i++) treeRound(solid, W.size * (0.1 + i * 0.17), 0, shore + 30, 0.8);
    // 멀리 떠 있는 큰 화물선 (구경만)
    const sx = W.size * 0.15, sz = seaZ + 230;
    solid.add(G.box, M(sx, 1.5, sz, 70, 6, 13), C('#2f5bea')); solid.add(G.box, M(sx, -0.8, sz, 70.2, 1.6, 13.2), C('#e8384f'));
    for (let k = 0; k < 7; k++) for (let h = 0; h < 2; h++) solid.add(G.box, M(sx - 26 + k * 7, 5.7 + h * 2.4, sz, 6.4, 2.3, 11), C(pick(['#e8384f', '#ffd23f', '#34c759', '#ff8a3d', '#3d9bff', '#ffffff'])));
    solid.add(G.box, M(sx + 30, 8, sz, 8, 10, 11), C('#ffffff')); solid.add(G.cyl, M(sx + 30, 15, sz, 2.4, 4, 2.4), C('#2d3436'));
  } else {
    for (let i = 0; i < 9; i++) {
      const x = rand(10, W.size - 10), z = shore + rand(8, 30);
      solid.add(G.cyl, M(x, 1.4, z, 0.1, 2.8, 0.1), C('#ffffff'));
      solid.add(G.cone, M(x, 2.9, z, 3.2, 0.9, 3.2), C(pick(['#e8384f', '#3d9bff', '#ffd23f', '#ff6fae'])));
      solid.add(G.box, M(x + 1.2, 0.08, z + 0.6, 1.0, 0.04, 2.0), C(pick(['#ff8a3d', '#a66bff', '#2ec4b6'])));
    }
    const lx = W.size - 6, lz = shore + 30;
    for (let i = 0; i < 6; i++) solid.add(G.cyl, M(lx, 1.5 + i * 3, lz, 4.2 - i * 0.3, 3, 4.2 - i * 0.3), C(i % 2 ? '#ffffff' : '#e8384f'));
    solid.add(G.cyl, M(lx, 19.5, lz, 2.6, 2.2, 2.6), C('#fff3b0'));
    solid.add(G.cone, M(lx, 21.6, lz, 3.6, 2, 3.6), C('#e8384f'));
    W.cols.push({ x0: lx - 2.2, x1: lx + 2.2, z0: lz - 2.2, z1: lz + 2.2, h: 23 });
    W.high = { x: lx, z: lz, y: 21, name: '등대' };
  }
  // 선착장 (나무 다리)
  const px = W.size * (harbor ? 0.36 : 0.3), pz0 = seaZ - 6, pz1 = seaZ + 34, py = 0.5;
  W.piers.push({ x0: px - 2, x1: px + 2, z0: pz0, z1: pz1, y: py });
  for (let z = pz0; z < pz1; z += 0.9) solid.add(G.box, M(px, py - 0.08, z + 0.45, 4, 0.16, 0.8), C(((z - pz0) / 0.9 | 0) % 2 ? '#c8a070' : '#bb915f'));
  for (let z = pz0 + 6; z <= pz1; z += 4) for (const s of [1, -1]) {
    solid.add(G.cyl, M(px + s * 1.95, -0.4, z, 0.32, 2.2, 0.32), C('#7a5230'));
    solid.add(G.cyl, M(px + s * 1.95, py + 0.5, z, 0.12, 1.0, 0.12), C('#7a5230'));
  }
  for (const s of [1, -1]) solid.add(G.box, M(px + s * 1.95, py + 0.95, (pz0 + pz1) / 2 + 3, 0.1, 0.1, pz1 - pz0 - 6), C('#8a5e34'));
  const post = (dx) => solid.add(G.box, M(px + dx, 1.1, pz0 - 0.6, 0.14, 2.2, 0.14), C('#7a5230'));
  post(-1.3); post(1.3);
  const sgn = addMesh(new THREE.PlaneGeometry(2.8, 0.98), signMat('⚓ 선착장', '#1e5aa8', '#ffffff'), false);
  sgn.position.set(px, 2.0, pz0 - 0.52); sgn.rotation.y = Math.PI;
  const sgn2 = addMesh(new THREE.PlaneGeometry(2.8, 0.98), signMat('⚓ 선착장', '#1e5aa8', '#ffffff'), false);
  sgn2.position.set(px, 2.0, pz0 - 0.68);
  W.dock = { x: px, z: seaZ + 4, name: '선착장' };
  // 배는 선착장 옆에 가로로 매어 둬요 (뱃머리가 바다 쪽이라 바로 출발할 수 있어요)
  W.boatSpots = [['motorboat', 1, 8], ['yacht', 1, 17], ['jetski', 1, 27], ['sailboat', -1, 9], ['motorboat', -1, 18], ['jetski', -1, 27]]
    .map(([t, s, dz]) => ({ type: t, x: px + s * (2 + VT[t].len / 2 + 0.6), z: seaZ + dz, heading: s * Math.PI / 2 }));
  // 보물섬
  const ix = W.size * 0.66, iz = seaZ + 92, ir = 16;
  solid.add(G.cyl, M(ix, -0.2, iz, ir * 2, 1.1, ir * 2), C('#f2dc9b'));
  solid.add(G.cyl, M(ix, 0.3, iz, (ir - 4) * 2, 0.12, (ir - 4) * 2), C('#7cc95a'));
  for (let i = 0; i < 6; i++) palm(solid, ix + Math.cos(i * 1.05) * 8.5, 0.35, iz + Math.sin(i * 1.05) * 8.5, rand(0.9, 1.2));
  for (let i = 0; i < 5; i++) solid.add(G.sph, M(ix + rand(-12, 12), 0.3, iz + rand(-12, 12), rand(0.8, 1.6), rand(0.5, 1), rand(0.8, 1.6)), C('#9a9aa6'));
  solid.add(G.cyl, M(ix - 4, 2.1, iz - 3, 0.08, 3.6, 0.08), C('#5b3a29'));
  solid.add(G.box, M(ix - 3.3, 3.5, iz - 3, 1.3, 0.8, 0.04), C('#2d3436'));
  // 보물상자 (뚜껑이 열려요)
  const cb = new Batch();
  cb.add(G.box, M(0, 0.35, 0, 1.3, 0.7, 0.85), C('#8a5a2c'));
  for (const x of [-0.45, 0.45]) cb.add(G.box, M(x, 0.36, 0, 0.12, 0.72, 0.88), C('#ffd23f'));
  cb.add(G.box, M(0, 0.45, 0.43, 0.2, 0.22, 0.04), C('#ffd23f'));
  const chest = new THREE.Group(); chest.position.set(ix, 0.35, iz + 1);
  const cbase = new THREE.Mesh(ownGeo(cb.build()), solidMat); cbase.castShadow = true; chest.add(cbase);
  const lb = new Batch();
  lb.add(G.box, M(0, 0.12, 0.42, 1.32, 0.25, 0.87), C('#9a6634'));
  for (const x of [-0.45, 0.45]) lb.add(G.box, M(x, 0.12, 0.42, 0.12, 0.3, 0.88), C('#ffd23f'));
  const lid = new THREE.Mesh(ownGeo(lb.build()), solidMat); lid.position.set(0, 0.7, -0.42); chest.add(lid);
  const gold = new THREE.Mesh(G.ball, new THREE.MeshStandardMaterial({ color: '#ffd23f', emissive: '#c08a00', emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.3 }));
  gold.scale.set(1.1, 0.35, 0.7); gold.position.y = 0.72; gold.visible = false; chest.add(gold);
  W.group.add(chest);
  W.cols.push({ x0: ix - 0.7, x1: ix + 0.7, z0: iz + 0.55, z1: iz + 1.45, h: 1.0 });
  W.island = { x: ix, z: iz, r: ir, chest: { x: ix, z: iz + 1, lid, gold, open: false, t: 0 } };
  W.anim.push(dt => { const c = W.island.chest; if (c.open && c.t < 1) { c.t = Math.min(1, c.t + dt * 2.5); c.lid.rotation.x = -1.9 * c.t; } });
  // 멀리서 다니는 배들 (구경용)
  W.aiBoats = [];
  for (let k = 0; k < 4; k++) {
    const v = makeVehicle(pick(['sailboat', 'sailboat', 'motorboat', 'yacht']), pick(CAR_COLORS));
    const o = { v, cx: W.size * rand(0.3, 0.7), cz: seaZ + rand(190, 230), rx: rand(110, 170), rz: rand(35, 55), a: rand(0, 6), sp: rand(5, 9) * (Math.random() < 0.5 ? 1 : -1) };
    W.group.add(v.g); W.aiBoats.push(o);
  }
  W.anim.push(dt => {
    for (const o of W.aiBoats) {
      o.a += dt * o.sp / Math.max(o.rx, o.rz);
      const x = o.cx + Math.cos(o.a) * o.rx, z = o.cz + Math.sin(o.a) * o.rz;
      const tx = -Math.sin(o.a) * o.rx * Math.sign(o.sp), tz = Math.cos(o.a) * o.rz * Math.sign(o.sp);
      o.v.g.position.set(x, Math.sin(time * 1.4 + o.v.bob) * 0.08, z);
      o.v.g.rotation.y = Math.atan2(tx, tz);
      o.v.tilt.rotation.z = Math.sin(time * 1.1 + o.v.bob) * 0.04;
    }
  });
  const wt = TEX.water.clone(); wt.needsUpdate = true; wt.repeat.set(60, 20);
  const sea = addMesh(new THREE.PlaneGeometry(3000, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: harbor ? '#1f8fd6' : '#29a8f0', map: wt, roughness: 0.15, metalness: 0.1 }), false);
  sea.position.set(W.size / 2, 0.06, seaZ + 450);
  W.anim.push(dt => { wt.offset.x += dt * 0.012; wt.offset.y += dt * 0.006; sea.position.y = 0.06 + Math.sin(time * 0.8) * 0.05; });
  W.zmax = seaZ + 300;
  W.max = Math.max(W.max, seaZ + 125);
}

// ----- 마을 만들기 -----
function blockKinds(key, N) {
  if (key === 'skycity') key = 'city';
  const kinds = new Array(N * N).fill('town');
  const c = Math.floor((N - 1) / 2), at = (i, j, k) => { kinds[i * N + j] = k; };
  if (key === 'city' || key === 'under') { at(c, c, 'park'); at(0, N - 1, 'garden'); }
  else if (key === 'beach') { at(c, c, 'plaza'); at(0, 0, 'garden'); }
  else if (key === 'snow') { at(c, c, 'xmas'); at(N - 1, 0, 'rink'); at(0, N - 1, 'garden'); }
  else if (key === 'country') {
    const g = [['farmhouse', 'garden', 'orchard'], ['field', 'windmill', 'field'], ['pasture', 'village', 'pond']];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) at(i, j, g[i][j]);
  }
  return kinds;
}
function buildWorld(key) {
  disposeWorld();
  const baseKey = key === 'skycity' ? 'city' : key;
  const T = MAPS[baseKey], { N, BS, RW } = T, cell = BS + RW;
  const W = world = { key, T, N, BS, RW, cell, size: N * cell, group: new THREE.Group(), geos: [], cols: [], blocks: [], anim: [],
    pastures: [], peds: [], cars: [], vehicles: [], cows: [], doors: [], plots: [], roofs: [], lane: RW * 0.17, park: RW / 2 - 1.4,
    landmark: null, high: null, garden: null, piers: [], seaZ: undefined, island: null, lights: null, placeCars: [], boatSpots: [], dock: null };
  W.min = -RW / 2 - 26; W.max = N * cell + RW / 2 + 26; W.zmax = W.max;
  scene.add(W.group);
  setSky(T.sky[0], T.sky[1]);
  scene.fog.color.set(T.fog[0]); scene.fog.near = T.fog[1]; scene.fog.far = T.fog[2];
  hemi.color.set(T.hemi[0]); hemi.groundColor.set(T.hemi[1]);

  const gtex = TEX.ground.clone(); gtex.needsUpdate = true;
  gtex.repeat.set(220, 220);
  const ground = addMesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: T.ground, map: gtex, roughness: 1 }), false);
  ground.position.set(W.size / 2, -0.02, W.size / 2);

  const roads = new Batch(), walks = new Batch(), solid = new Batch(), bld = new Batch(), clouds = new Batch();
  const white = C('#ffffff');
  for (let j = 0; j <= N; j++) for (let i = 0; i < N; i++)
    roads.add(G.plane, M((i + 0.5) * cell, 0.02, j * cell, BS, 1, RW), white, (u, v) => [u * BS / 6, v]);
  for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++)
    roads.add(G.plane, M(i * cell, 0.02, (j + 0.5) * cell, RW, 1, BS), white, (u, v) => [v * BS / 6, u]);
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++)
    roads.add(G.plane, M(i * cell, 0.021, j * cell, RW, 1, RW), white, () => [0.75, 0.25]);
  if (T.road !== 'dirt') {
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      const x = i * cell, z = j * cell;
      for (let s = -RW / 2 + 1; s <= RW / 2 - 1; s += 1.2) {
        if (i < N) solid.add(G.box, M(x + RW / 2 + 1.4, 0.03, z + s, 2.2, 0.02, 0.6), white);
        if (i > 0) solid.add(G.box, M(x - RW / 2 - 1.4, 0.03, z + s, 2.2, 0.02, 0.6), white);
        if (j < N) solid.add(G.box, M(x + s, 0.03, z + RW / 2 + 1.4, 0.6, 0.02, 2.2), white);
        if (j > 0) solid.add(G.box, M(x + s, 0.03, z - RW / 2 - 1.4, 0.6, 0.02, 2.2), white);
      }
    }
  }
  addMesh(roads.build(), new THREE.MeshStandardMaterial({ map: TEX[T.road], roughness: 0.95 }), false);
  if (T.lights) buildLights(W, solid);

  const kinds = blockKinds(key, N), cIdx = Math.floor((N - 1) / 2);
  const topY = T.top === 'tile' ? 0.18 : 0.12;
  for (let bi = 0; bi < N; bi++) for (let bj = 0; bj < N; bj++) {
    const x0 = bi * cell + RW / 2, z0 = bj * cell + RW / 2;
    const bl = { bi, bj, x0, x1: x0 + BS, z0, z1: z0 + BS, cx: x0 + BS / 2, cz: z0 + BS / 2, top: topY, kind: kinds[bi * N + bj] };
    if (key === 'city' && bi === cIdx + 1 && bj === cIdx) bl.landmark = true;
    W.blocks.push(bl);
    if (T.top === 'tile') walks.add(G.box, M(bl.cx, topY / 2, bl.cz, BS, topY, BS), white, topUV(BS, BS, 2));
    else solid.add(G.box, M(bl.cx, topY / 2, bl.cz, BS, topY, BS), C(T.top === 'snow' ? '#f7faff' : '#8fd66a'));
    if (bl.kind === 'garden') fillGarden(W, bl, solid);
    else if (baseKey === 'city' || baseKey === 'under') fillCity(W, bl, solid, bld);
    else if (baseKey === 'country') fillFarm(W, bl, solid);
    else if (baseKey === 'beach') fillBeach(W, bl, solid);
    else fillSnow(W, bl, solid);
  }
  if (baseKey !== 'under') for (let i = 0; i < 70; i++) {
    const a = rand(0, Math.PI * 2), r = W.size * 0.72 + rand(20, 120);
    const x = W.size / 2 + Math.cos(a) * r, z = W.size / 2 + Math.sin(a) * r;
    if (T.sea && z > W.size + RW / 2 + 10) continue;
    if (baseKey === 'snow') treePine(solid, x, 0, z, rand(1.2, 2), true);
    else if (baseKey === 'beach') palm(solid, x, 0, z, rand(1, 1.5));
    else if (Math.random() < 0.5) treePine(solid, x, 0, z, rand(1.2, 2)); else treeRound(solid, x, 0, z, rand(1.2, 2));
  }
  if (T.sea) buildSea(W, solid);
  buildEarthPad(W, solid);
  for (let i = 0; i < 12; i++) {
    const x = rand(-80, W.size + 80), z = rand(-80, W.size + 80), y = rand(75, 115), s = rand(5, 9);
    for (let k = 0; k < 5; k++) clouds.add(G.sph, M(x + (k - 2) * s * 0.8, y + Math.sin(k) * s * 0.3, z + rand(-1, 1) * s * 0.4, s * rand(1.2, 1.8), s * rand(0.8, 1.1), s * rand(1, 1.4)), white);
  }
  if (!walks.empty) addMesh(walks.build(), new THREE.MeshStandardMaterial({ map: TEX.tile, roughness: 0.9 }), false);
  if (!bld.empty) addMesh(bld.build(), new THREE.MeshStandardMaterial({ map: TEX.facade, vertexColors: true, roughness: 0.6 }));
  addMesh(solid.build(), solidMat);
  addMesh(clouds.build(), cloudMat, false);
  assignShops(W, T.shops);
  assignPlaces(W);
  if (key === 'city') {
    let top = null;
    for (const c of W.roofs) if (!top || c.roofY > top.roofY) top = c;
    W.high = { x: (top.x0 + top.x1) / 2, z: (top.z0 + top.z1) / 2, y: top.roofY, col: top, name: '제일 높은 빌딩 옥상' };
  }
  if (T.snow) {
    const n = 1400, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = rand(-50, 50); pos[i * 3 + 1] = rand(0, 40); pos[i * 3 + 2] = rand(-50, 50); }
    const sg = ownGeo(new THREE.BufferGeometry()); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const snow = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, map: TEX.spark, transparent: true, depthWrite: false }));
    snow.frustumCulled = false;
    W.group.add(snow);
    W.anim.push(dt => {
      snow.position.set(camera.position.x, 0, camera.position.z);
      for (let i = 0; i < n; i++) {
        let y = pos[i * 3 + 1] - dt * 2.2;
        if (y < 0) y += 40;
        pos[i * 3 + 1] = y; pos[i * 3] += Math.sin(time + i) * dt * 0.3;
      }
      sg.attributes.position.needsUpdate = true;
    });
  }
  spawnPeople(W);
  spawnVehicles(W);
  if (key === 'country') spawnCows(W);
  drawMiniBase(W);
  return W;
}

// ---------- 사람들 (인도를 따라 걸어요) ----------
const PATH_IN = 1.9;
function perimeterAt(bl, s) {
  const x0 = bl.x0 + PATH_IN, x1 = bl.x1 - PATH_IN, z0 = bl.z0 + PATH_IN, z1 = bl.z1 - PATH_IN;
  const w = x1 - x0, h = z1 - z0, L = 2 * (w + h);
  s = ((s % L) + L) % L;
  if (s < w) return [x0 + s, z0];
  if (s < w + h) return [x1, z0 + s - w];
  if (s < 2 * w + h) return [x1 - (s - w - h), z1];
  return [x0, z1 - (s - 2 * w - h)];
}
function closestS(bl, x, z) {
  const x0 = bl.x0 + PATH_IN, x1 = bl.x1 - PATH_IN, z0 = bl.z0 + PATH_IN, z1 = bl.z1 - PATH_IN, w = x1 - x0, h = z1 - z0;
  const cands = [[Math.abs(z - z0), clamp(x, x0, x1) - x0], [Math.abs(x - x1), w + clamp(z, z0, z1) - z0], [Math.abs(z - z1), w + h + (x1 - clamp(x, x0, x1))], [Math.abs(x - x0), 2 * w + h + (z1 - clamp(z, z0, z1))]];
  cands.sort((a, b) => a[0] - b[0]);
  return cands[0][1];
}
function nearestBlock(x, z) {
  let best = null, bd = 1e9;
  for (const bl of world.blocks) { const d = Math.hypot(bl.cx - x, bl.cz - z); if (d < bd) { bd = d; best = bl; } }
  return best;
}
const NPC_NAMES = ['서희', '선호', '광득', '유진', '민준', '서연', '하준', '지우', '도윤', '수빈', '예준', '하은', '시우', '지아', '주원', '다은', '은우', '소율', '건우', '채원', '우진', '지민', '연우', '아린'];
function addPed(W, look, bl, s, name) {
  const p = makePerson(look);
  W.group.add(p.g);
  const ped = { person: p, bl, s, dir: Math.random() < 0.5 ? 1 : -1, speed: rand(1.1, 1.6), mode: 'path', t: 0,
    pos: new THREE.Vector3(), heading: 0, vy: 0, greetCD: rand(3, 10), target: null, dodgeV: null, name: name || NPC_NAMES[W.peds.length % NPC_NAMES.length] };
  const [x, z] = perimeterAt(bl, s);
  ped.pos.set(x, bl.top, z);
  W.peds.push(ped);
  return ped;
}
function spawnPeople(W) {
  const mult = (typeof IS_IOS !== 'undefined' && IS_IOS) ? 1 : 2;
  const n = Math.round(W.T.peds * mult * ((QUALITY_CFG[save.quality] || QUALITY_CFG.normal).ped));
  for (let i = 0; i < n; i++) addPed(W, randomPersonOpts(), pick(W.blocks), rand(0, 400));
}
function spawnCows(W) {
  const cb = new Batch();
  cb.add(G.box, M(0, 1.0, 0, 0.9, 0.8, 1.6), C('#ffffff'));
  cb.add(G.box, M(0.46, 1.05, 0.2, 0.05, 0.4, 0.5), C('#2d3436'));
  cb.add(G.box, M(-0.46, 1.1, -0.3, 0.05, 0.35, 0.6), C('#2d3436'));
  cb.add(G.box, M(0, 1.35, 0.95, 0.6, 0.55, 0.6), C('#ffffff'));
  cb.add(G.box, M(0, 1.2, 1.28, 0.5, 0.28, 0.12), C('#ffb3c6'));
  for (const sx of [0.34, -0.34]) { cb.add(G.box, M(sx, 1.68, 0.95, 0.1, 0.2, 0.1), C('#e8e0c8')); for (const sz of [0.55, -0.55]) cb.add(G.box, M(sx, 0.35, sz, 0.2, 0.7, 0.2), C('#ffffff')); }
  const geo = ownGeo(cb.build());
  for (const pa of W.pastures) for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(geo, solidMat); m.castShadow = true; W.group.add(m);
    W.cows.push({ m, pa, x: rand(pa.x0, pa.x1), z: rand(pa.z0, pa.z1), h: rand(0, 6), tx: 0, tz: 0, t: 0, moo: rand(4, 12) });
  }
}

// ---------- 차들 ----------
function nodePos(i, j) { return [i * world.cell, j * world.cell]; }
function startEdge(car) {
  const tr = car.tr, W = world;
  const [ax, az] = nodePos(...tr.a), [bx2, bz] = nodePos(...tr.b);
  const dx = Math.sign(bx2 - ax), dz = Math.sign(bz - az), rx = -dz, rz = dx, L = W.lane;
  tr.phase = 'edge';
  tr.p0 = [ax + dx * W.RW / 2 + rx * L, az + dz * W.RW / 2 + rz * L];
  tr.p1 = [bx2 - dx * W.RW / 2 + rx * L, bz - dz * W.RW / 2 + rz * L];
  tr.len = W.BS; tr.d = [dx, dz];
}
function startTurn(car) {
  const tr = car.tr, W = world, N = W.N;
  const [bi, bj] = tr.b, [ai, aj] = tr.a;
  const opts = [[bi + 1, bj], [bi - 1, bj], [bi, bj + 1], [bi, bj - 1]].filter(([i, j]) => i >= 0 && j >= 0 && i <= N && j <= N && !(i === ai && j === aj));
  const c = opts.length ? pick(opts) : [ai, aj];
  const [bx2, bz] = nodePos(bi, bj);
  const d1 = tr.d, d2 = [Math.sign(c[0] - bi), Math.sign(c[1] - bj)];
  const r1 = [-d1[1], d1[0]], r2 = [-d2[1], d2[0]], L = W.lane, H = W.RW / 2;
  const q0 = tr.p1, q2 = [bx2 + d2[0] * H + r2[0] * L, bz + d2[1] * H + r2[1] * L];
  let q1;
  if (d1[0] === d2[0] && d1[1] === d2[1]) q1 = [(q0[0] + q2[0]) / 2, (q0[1] + q2[1]) / 2];
  else if (d1[0] === -d2[0] && d1[1] === -d2[1]) q1 = [bx2 + d1[0] * H, bz + d1[1] * H];
  else q1 = [bx2 + (r1[0] + r2[0]) * L, bz + (r1[1] + r2[1]) * L];
  tr.phase = 'turn'; tr.q = [q0, q1, q2];
  tr.len = Math.max(2, (Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) + Math.hypot(q2[0] - q1[0], q2[1] - q1[1])) * 0.9);
  tr.a = tr.b; tr.b = c;
}
function placeOnPath(car) {
  const tr = car.tr, t = clamp(tr.s / tr.len, 0, 1);
  if (tr.phase === 'edge') {
    car.pos.x = lerp(tr.p0[0], tr.p1[0], t); car.pos.z = lerp(tr.p0[1], tr.p1[1], t);
    car.targetH = Math.atan2(tr.d[0], tr.d[1]);
  } else {
    const [a, b, c] = tr.q, u = 1 - t;
    car.pos.x = u * u * a[0] + 2 * u * t * b[0] + t * t * c[0];
    car.pos.z = u * u * a[1] + 2 * u * t * b[1] + t * t * c[1];
    const tx = 2 * u * (b[0] - a[0]) + 2 * t * (c[0] - b[0]), tz = 2 * u * (b[1] - a[1]) + 2 * t * (c[1] - b[1]);
    if (Math.abs(tx) + Math.abs(tz) > 1e-4) car.targetH = Math.atan2(tx, tz);
  }
}
function spawnVehicles(W) {
  const N = W.N;
  for (let k = 0; k < W.T.traffic; k++) {
    const type = pick(W.T.cars), v = makeVehicle(type, type === 'bus' ? pick(['#34c759', '#3d9bff', '#e8384f']) : type === 'tractor' ? '#34c759' : pick(CAR_COLORS));
    const a = [rand(0, N + 1) | 0, rand(0, N + 1) | 0];
    const nb = [[a[0] + 1, a[1]], [a[0] - 1, a[1]], [a[0], a[1] + 1], [a[0], a[1] - 1]].filter(([i, j]) => i >= 0 && j >= 0 && i <= N && j <= N);
    v.tr = { a, b: pick(nb), s: 0 };
    startEdge(v); v.tr.s = rand(0, W.BS * 0.8);
    v.cruise = type === 'bus' ? 6.5 : type === 'tractor' ? 5 : rand(7, 10);
    placeOnPath(v); v.heading = v.targetH;
    // 운전자 추가
    if (v.vt && v.vt.seats && v.vt.seats[0]) {
      const drv = makePerson(randomPersonOpts());
      v.tilt.add(drv.g);
      drv.g.position.set(...v.vt.seats[0]);
      drv.g.rotation.set(0, 0, 0);
      drv.g.scale.setScalar(0.72);
      pose(drv, v.vt.bike ? 'ride' : 'sit');
      if (!v.vt.bike) drv.armL.rotation.x = drv.armR.rotation.x = -1.1;
      v.driver = drv;
    }
    W.group.add(v.g); W.cars.push(v); W.vehicles.push(v);
  }
  // 세워진 탈것 (타기 가능): 지도마다 꼭 있어야 하는 것부터
  const parkAt = (type, x, z, h) => {
    const v = makeVehicle(type, type === 'bus' ? '#ffd23f' : type === 'tractor' ? pick(['#34c759', '#e8384f']) : pick(CAR_COLORS));
    v.pos.set(x, 0, z); v.heading = h; v.parked = true;
    if (v.vt.boat) v.y = 0;
    W.group.add(v.g); W.vehicles.push(v);
    return v;
  };
  for (const c of W.placeCars) parkAt(c.type, c.x, c.z, c.heading);
  for (const b of W.boatSpots) parkAt(b.type, b.x, b.z, b.heading);
  const used = new Set(), want = W.T.park.slice();
  for (let k = 0; k < (W.T.extraPark || 3); k++) want.push(pick(W.T.park));
  let tries = 0;
  while (want.length && tries++ < 400) {
    const horiz = Math.random() < 0.5, i = rand(0, horiz ? N : N + 1) | 0, j = rand(0, horiz ? N + 1 : N) | 0, side = Math.random() < 0.5 ? 1 : -1;
    const key = `${horiz}${i},${j},${side}`;
    if (used.has(key)) continue;
    used.add(key);
    const t = rand(0.3, 0.7) * W.BS + W.RW / 2;
    const x = horiz ? i * W.cell + t : i * W.cell + side * W.park, z = horiz ? j * W.cell + side * W.park : j * W.cell + t;
    if (W.vehicles.some(o => o.parked && Math.hypot(o.pos.x - x, o.pos.z - z) < 7.5)) continue;
    const type = want.shift();
    parkAt(type, x, z, horiz ? (side > 0 ? Math.PI / 2 : -Math.PI / 2) : (side > 0 ? Math.PI : 0));
  }
}

// ---------- 미니맵 바탕 ----------
let miniBase = null;
const miniXY = (x, z) => [(x - world.min) / (world.max - world.min) * 300, (z - world.min) / (world.max - world.min) * 300];
function drawMiniBase(W) {
  const c = document.createElement('canvas'); c.width = c.height = 300;
  const g = c.getContext('2d'), sc = 300 / (W.max - W.min);
  g.fillStyle = W.T.ground; g.fillRect(0, 0, 300, 300);
  if (W.T.sea) {
    const [, sy] = miniXY(0, W.seaZ);
    g.fillStyle = W.T.sea === 'harbor' ? '#d3d7de' : '#f7e3ae'; g.fillRect(0, sy - 44 * sc, 300, 44 * sc); g.fillStyle = '#29a8f0'; g.fillRect(0, sy, 300, 300);
    g.fillStyle = '#c8a070'; for (const p of W.piers) { const [x0, y0] = miniXY(p.x0, p.z0), [x1, y1] = miniXY(p.x1, p.z1); g.fillRect(x0, y0, Math.max(3, x1 - x0), y1 - y0); }
    if (W.island) { const [x, y] = miniXY(W.island.x, W.island.z); g.fillStyle = '#f2dc9b'; g.beginPath(); g.arc(x, y, W.island.r * sc, 0, 7); g.fill(); g.fillStyle = '#7cc95a'; g.beginPath(); g.arc(x, y, (W.island.r - 4) * sc, 0, 7); g.fill(); }
  }
  g.fillStyle = W.T.road === 'dirt' ? '#c29a63' : '#5a606c';
  for (let i = 0; i <= W.N; i++) {
    const [x] = miniXY(i * W.cell, 0), [, y] = miniXY(0, i * W.cell), [a] = miniXY(-W.RW / 2, 0), [b] = miniXY(W.size + W.RW / 2, 0);
    g.fillRect(x - W.RW / 2 * sc, a, W.RW * sc, b - a); g.fillRect(a, y - W.RW / 2 * sc, b - a, W.RW * sc);
  }
  for (const bl of W.blocks) { const [x, y] = miniXY(bl.x0, bl.z0); g.fillStyle = W.T.top === 'tile' ? '#e4e0d6' : W.T.top === 'snow' ? '#ffffff' : '#9ddc78'; g.fillRect(x, y, W.BS * sc, W.BS * sc); }
  g.fillStyle = 'rgba(80,90,130,0.55)';
  for (const col of W.cols) { if (col.y0) continue; const [x, y] = miniXY(col.x0, col.z0); g.fillRect(x, y, (col.x1 - col.x0) * sc, (col.z1 - col.z0) * sc); }
  g.font = '22px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const d of W.doors) if (d.shop) { const [x, y] = miniXY(d.x, d.z); g.fillText(SHOPS[d.shop].icon, x, y); }
  if (W.garden) { const [x, y] = miniXY(W.garden.x, W.garden.z); g.fillText('🌱', x, y); }
  for (const d of W.doors) if (d.place && ['hospital', 'police', 'fire', 'school'].includes(d.place.id)) { const [x, y] = miniXY(d.x, d.z); g.fillText(d.place.icon, x, y); }
  if (W.dock) { const [x, y] = miniXY(W.dock.x, W.dock.z); g.fillText('⚓', x, y); }
  if (W.pad) { const [x, y] = miniXY(W.pad.x, W.pad.z); g.fillText('🚀', x, y); }
  if (W.island) { const [x, y] = miniXY(W.island.x, W.island.z); g.fillText('💎', x, y); }
  miniBase = c;
}

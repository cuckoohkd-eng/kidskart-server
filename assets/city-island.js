'use strict';
// ===== 꼬마 시티 탐험 (🏝️ 나만의 도시): 빈 섬에 카드를 톡! 놓아 도시를 지어요 =====
// 🧩 카드로 건물 짓기 · 🛣️ 손가락으로 길 그리기 → 자동차가 다녀요 · 🧳 주민이 이사 와요
// 🌦️ 낮·밤·계절이 바뀌어요 · 👫 친구랑 같이 지어요 (같이 접속하면 방장의 섬에서 함께 지어요)
XW.island = { name: '나만의 도시', icon: '🏝️', O: new THREE.Vector3(0, 130000, 0), built: false, group: null };
const IS = 6, IR = 62, IHALF = 11;          // 한 칸 크기, 지을 수 있는 반지름, 칸 범위(-11~11)
XH.island = (x, z) => { const d = Math.hypot(x, z); return d < 72 ? 0 : d < 86 ? -(d - 72) / 14 * 1.4 : -1.4 - Math.min(3, (d - 86) * 0.2); };

// ---------- 카드 ----------
// [종류, 그림, 이름, {home: 사는 사람 수, door: 들어가기, road: 길 위에만}]
const ICARDS = [
  ['house', '🏠', '집', { home: 2, door: 'house' }], ['apt', '🏢', '아파트', { home: 5, door: 'house' }],
  ['bakery', '🍞', '빵집', { door: 'shop' }], ['icecream', '🍦', '아이스크림', { door: 'shop' }], ['toy', '🧸', '장난감 가게', { door: 'shop' }], ['pizza', '🍕', '식당', { door: 'place' }],
  ['school', '🏫', '학교', {}], ['fire', '🚒', '소방서', {}], ['hospital', '🏥', '병원', {}], ['police', '🚓', '경찰서', {}],
  ['wheel', '🎡', '관람차', {}], ['play', '🛝', '놀이터', {}], ['fountain', '⛲', '분수', {}],
  ['tree', '🌳', '나무', {}], ['flower', '🌸', '꽃밭', {}], ['lamp', '💡', '가로등', {}],
  ['light', '🚦', '신호등', { road: true }], ['cross', '🦓', '횡단보도', { road: true }],
];
const ICARD = Object.fromEntries(ICARDS.map(c => [c[0], { k: c[0], icon: c[1], name: c[2], ...c[3] }]));
const ITOOLS = [['road', '🛣️', '길 그리기'], ['erase', '🧹', '지우기']];
const ISL_LV = [[0, '🌱', '새싹 섬'], [5, '🌷', '꽃 마을'], [12, '⛲', '분수 마을'], [22, '✨', '반짝 도시'], [35, '🎉', '축제 도시'], [50, '🏰', '꿈의 도시']];
const ISL_NAMES = ['해님 마을', '무지개 도시', '별빛 섬', '꿈나무 마을', '방울방울 도시', '사탕 마을', '구름빵 도시', '반짝반짝 섬', '토끼 마을', '바다 별 도시'];
const SEASONS = [['spring', '🌸', '봄'], ['summer', '☀️', '여름'], ['autumn', '🍂', '가을'], ['winter', '⛄', '겨울']];

// ---------- 저장 ----------
function islFresh() { return { b: [], r: [], name: '', t: 0.15, day: 0, party: 0, lv: 0 }; }
save.isl = save.isl && typeof save.isl === 'object' && Array.isArray(save.isl.b) ? save.isl : islFresh();
if (!Array.isArray(save.isl.r)) save.isl.r = [];
const ISL = {
  shared: false, host: null,           // 친구(방장) 섬을 같이 짓는 중이면 shared = true, host = 방장 섬
  build: false, tool: null, bm: new Map(), roads: null, roadSet: new Set(), occ: new Map(),
  cars: [], res: [], anims: [], fountains: [], lights: [], phase: 0, phaseT: 0,
  envT: 0, night: null, season: -1, reqT: 25, req: null, told: {}, drawing: null, ghost: null, dirty: false,
};
const islState = () => ISL.shared && ISL.host ? ISL.host : save.isl;
const ckey = (i, j) => i + ',' + j;
const cpos = (i, j) => [i * IS, j * IS];
const inIsland = () => SPACE.mode === 'island' && !INT.active;
function islSave() { if (!ISL.shared) store(); }
const islId = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);

// ---------- 재질 ----------
const IMAT = {
  win: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, emissive: '#ffcf5a', emissiveIntensity: 0 }),
  leaf: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, color: '#5ccf4a' }),
  red: new THREE.MeshBasicMaterial({ color: '#ff3b3b' }), green: new THREE.MeshBasicMaterial({ color: '#2a5a2a' }),
  road: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
};
const SEASON_LEAF = ['#ffb3d9', '#4fbf4a', '#ff9a3d', '#eef6ff'];
const SEASON_GRASS = ['#ffffff', '#f2fff0', '#ffe2b0', '#ffffff'];

// ---------- 섬 만들기 ----------
function buildIsland() {
  const W = XW.island, O = W.O, g = W.group = new THREE.Group(); g.position.copy(O); g.visible = false; scene.add(g);
  W.plats = [];
  W.ground = makeTerrain(g, 300, 120, XH.island, (c, x, z, h) => {
    const d = Math.hypot(x, z);
    if (d < 70) c.set((Math.floor(x / IS + 0.5) + Math.floor(z / IS + 0.5)) % 2 ? '#8fdc6a' : '#86d462');
    else if (d < 80) c.set('#ffe7a8'); else c.set('#e8d29a');
  });
  W.ground.material = W.ground.material.clone(); W.ground.material.color.set('#ffffff');
  // 바다
  const sea = new THREE.Mesh(new THREE.CircleGeometry(900, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3cb6ff', roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.88 }));
  sea.position.y = -0.55; g.add(sea); W.sea = sea;
  // 겨울 눈 덮개
  const snow = new THREE.Mesh(new THREE.CircleGeometry(78, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 0.8, depthWrite: false }));
  snow.position.y = 0.02; snow.visible = false; g.add(snow); W.snow = snow;
  // 선착장과 배 (마을로 돌아가요)
  const b = new Batch();
  b.add(G.box, M(0, 0.25, 84, 4, 0.3, 14), C('#b98a5c'));
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.add(G.cyl, M(s * 1.8, -0.4, 78 + k * 4, 0.35, 1.6, 0.35), C('#7a5232'));
  b.add(G.box, M(3.6, 0.3, 90, 2.6, 0.9, 5.4), C('#ffffff')); b.add(G.box, M(3.6, 0.85, 89.4, 1.6, 0.8, 2), C('#3d9bff'));
  b.add(G.cone, M(3.6, 0.3, 93.2, 2.6, 1.6, 0.9, 0, Math.PI / 2), C('#ffffff'));
  // 환영 간판 기둥
  b.add(G.cyl, M(-2.6, 1.4, 74, 0.25, 2.8, 0.25), C('#7a5232')); b.add(G.cyl, M(2.6, 1.4, 74, 0.25, 2.8, 0.25), C('#7a5232'));
  const m = new THREE.Mesh(b.build(), solidMat); m.receiveShadow = true; g.add(m);
  W.sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), signMat('🏝️ 나만의 도시', '#ff6fae', '#ffffff')); W.sign.position.set(0, 3.2, 74.05); g.add(W.sign);
  W.dock = new THREE.Vector3(O.x, O.y + 0.4, O.z + 86);
  // 섬 가장자리 야자수
  const pb = new Batch(), pl = new Batch();
  for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2 + 0.1, x = Math.cos(a) * 76, z = Math.sin(a) * 76; if (z > 66 && Math.abs(x) < 12) continue; pb.add(G.cyl, M(x, 2.2, z, 0.35, 4.4, 0.35, 0, Math.sin(a) * 0.15), C('#a87a4a')); for (let f = 0; f < 5; f++) pl.add(G.ball, M(x + Math.cos(f * 1.26) * 1.1, 4.5, z + Math.sin(f * 1.26) * 1.1, 2.4, 0.4, 1, f * 1.26), C('#ffffff')); }
  g.add(new THREE.Mesh(pb.build(), solidMat)); W.palms = new THREE.Mesh(pl.build(), IMAT.leaf); g.add(W.palms);
}

// ---------- 건물 모양 (앞쪽이 +z) ----------
const IPAST = ['#ffd6e0', '#d6ecff', '#fff3c4', '#dff7d6', '#ead6ff', '#ffe0c4'];
function islShape(k, rnd) {
  const b = new Batch(), w = new Batch(), lf = new Batch(), out = { b, w, lf, h: 3, col: 2.2, sign: null, extra: [] };
  const win = (x, y, z, sx = 0.8, sy = 0.8) => w.add(G.box, M(x, y, z, sx, sy, 0.08), C('#bfe6ff'));
  const doorAt = (z, col = '#8a5a3c') => b.add(G.box, M(0, 0.85, z, 1, 1.7, 0.12), C(col));
  const leafBall = (x, y, z, s) => lf.add(G.ball, M(x, y, z, s, s * 0.9, s), C(pick(['#ffffff', '#f2f2f2', '#e6e6e6'])));
  switch (k) {
    case 'house': {
      const wall = pick(IPAST), roof = pick(['#e8384f', '#3d9bff', '#ff8a3d', '#8f6bff', '#34c759']);
      b.add(G.box, M(0, 1.5, 0, 4.2, 3, 4), C(wall)); b.add(G.pyr, M(0, 3.9, 0, 4.9, 1.8, 4.6), C(roof));
      b.add(G.box, M(1.2, 4.2, -0.6, 0.5, 1.2, 0.5), C('#b5651d'));
      doorAt(2.03); win(-1.25, 1.8, 2.03); win(1.25, 1.8, 2.03); win(-2.13, 1.8, 0, 0.08); out.h = 4.8; out.col = 2.1; break;
    }
    case 'apt': {
      const wall = pick(['#ffe0c4', '#d6ecff', '#f2e6ff', '#e6f7e6']);
      b.add(G.box, M(0, 4.5, 0, 4.6, 9, 4.6), C(wall)); b.add(G.box, M(0, 9.15, 0, 4.9, 0.3, 4.9), C('#8592a6'));
      for (let f = 0; f < 3; f++) for (const x of [-1.4, 0, 1.4]) { if (f === 0 && x === 0) continue; win(x, 1.8 + f * 2.7, 2.33, 0.9, 1); win(x, 1.8 + f * 2.7, -2.33, 0.9, 1); }
      for (let f = 1; f < 3; f++) b.add(G.box, M(0, 1 + f * 2.7, 2.6, 4, 0.12, 0.6), C('#ffffff'));
      doorAt(2.33, '#3d5a80'); out.h = 9.3; out.col = 2.3; break;
    }
    case 'bakery': case 'icecream': case 'toy': case 'pizza': {
      const L = { bakery: ['#fff1d6', '#c0834a', '#fff6e6', '🍞 빵집'], icecream: ['#ffe0ef', '#ff6fae', '#ffffff', '🍦 아이스크림'], toy: ['#dfeaff', '#3d9bff', '#ffffff', '🧸 장난감'], pizza: ['#ffe6d6', '#e07a4f', '#ffffff', '🍕 식당'] }[k];
      b.add(G.box, M(0, 1.8, 0, 4.6, 3.6, 4), C(L[0])); b.add(G.box, M(0, 3.75, 0, 4.9, 0.3, 4.3), C(L[1]));
      for (let s = 0; s < 6; s++) b.add(G.box, M(-1.9 + s * 0.76, 2.75, 2.35, 0.76, 0.18, 0.9, 0, 0.35), C(s % 2 ? '#ffffff' : L[1]));
      win(-1.35, 1.45, 2.03, 1.3, 1.3); win(1.35, 1.45, 2.03, 1.3, 1.3); doorAt(2.03, L[1]);
      out.sign = [L[3], L[1], L[2], 3.4, 0.85, 3.25, 2.05]; out.h = 4; out.col = 2.3; break;
    }
    case 'school': {
      b.add(G.box, M(0, 2.2, 0, 5.2, 4.4, 4.4), C('#ffd23f')); b.add(G.pyr, M(0, 5.1, 0, 5.8, 1.4, 5), C('#e8384f'));
      b.add(G.cyl, M(0, 5.2, 2.2, 1.1, 0.12, 1.1, 0, Math.PI / 2), C('#ffffff')); b.add(G.box, M(0, 5.35, 2.3, 0.08, 0.5, 0.05), C('#2d3436')); b.add(G.box, M(0.15, 5.2, 2.3, 0.35, 0.08, 0.05), C('#2d3436'));
      for (const x of [-1.8, 1.8]) for (const y of [1.4, 3.2]) win(x, y, 2.23, 1, 0.9);
      doorAt(2.23, '#3d9bff'); b.add(G.cyl, M(2.9, 3, 2.4, 0.1, 6, 0.1), C('#c9d3df')); b.add(G.box, M(3.4, 5.6, 2.4, 1, 0.65, 0.05), C('#3d9bff'));
      out.sign = ['🏫 학교', '#ffffff', '#e8384f', 2.6, 0.7, 4.3, 2.25]; out.h = 5.8; out.col = 2.6; break;
    }
    case 'fire': case 'police': case 'hospital': {
      const L = { fire: ['#e8384f', '#ffffff', '🚒 소방서'], police: ['#2f5bea', '#ffffff', '🚓 경찰서'], hospital: ['#ffffff', '#e8384f', '🏥 병원'] }[k];
      b.add(G.box, M(0, 2.2, 0, 5, 4.4, 4.4), C(L[0])); b.add(G.box, M(0, 4.55, 0, 5.3, 0.3, 4.7), C('#5b6474'));
      if (k === 'fire') { b.add(G.box, M(-0.9, 1.3, 2.23, 2.6, 2.6, 0.1), C('#c9d3df')); for (let s = 0; s < 5; s++) b.add(G.box, M(-0.9, 0.3 + s * 0.5, 2.29, 2.5, 0.05, 0.04), C('#8592a6')); b.add(G.box, M(1.6, 0.85, 2.23, 0.9, 1.7, 0.12), C('#ffffff')); }
      else { doorAt(2.23, k === 'police' ? '#ffffff' : '#3d9bff'); win(-1.6, 1.6, 2.23); win(1.6, 1.6, 2.23); }
      win(-1.6, 3.4, 2.23); win(1.6, 3.4, 2.23);
      if (k === 'hospital') { b.add(G.box, M(0, 5.1, 0, 1.6, 0.5, 0.5), C('#e8384f')); b.add(G.box, M(0, 5.1, 0, 0.5, 1.6, 0.5), C('#e8384f')); }
      if (k === 'police') { b.add(G.box, M(0, 4.85, 0, 0.6, 0.3, 0.4), C('#e8384f')); b.add(G.box, M(0.6, 4.85, 0, 0.6, 0.3, 0.4), C('#3d9bff')); }
      out.sign = [L[2], k === 'hospital' ? '#e8384f' : '#ffffff', k === 'hospital' ? '#ffffff' : L[0], 2.8, 0.7, 4.0, 2.25]; out.h = 4.8; out.col = 2.5; break;
    }
    case 'wheel': {
      for (const s of [-1, 1]) { b.add(G.box, M(s * 2.2, 3.2, 0.8, 0.3, 6.6, 0.3, 0, 0.25), C('#c9d3df')); b.add(G.box, M(s * 2.2, 3.2, -0.8, 0.3, 6.6, 0.3, 0, -0.25), C('#c9d3df')); }
      b.add(G.box, M(0, 0.15, 0, 5, 0.3, 3), C('#8592a6'));
      const wb = new Batch(), ring = new THREE.TorusGeometry(3.4, 0.14, 8, 32);
      wb.add(ring, M(0, 0, 0), C('#ff6fae'));
      for (let s = 0; s < 8; s++) { const a = s / 8 * Math.PI * 2; wb.add(G.box, M(Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0, 3.4, 0.1, 0.1, 0, 0, a), C('#ffffff')); wb.add(G.box, M(Math.cos(a) * 3.4, Math.sin(a) * 3.4 - 0.5, 0, 0.9, 0.8, 0.9), C(['#e8384f', '#ffd23f', '#3d9bff', '#34c759'][s % 4])); }
      out.extra.push({ geo: wb, y: 6.4, spin: 0.5 }); out.h = 10; out.col = 1.2; break;
    }
    case 'play': {
      b.add(G.box, M(-1.2, 1.1, -0.6, 1.2, 2.2, 1.2), C('#ffd23f')); b.add(G.box, M(-1.2, 2.25, -0.6, 1.4, 0.15, 1.4), C('#e8384f'));
      b.add(G.box, M(-1.2, 1.1, 1.1, 0.9, 0.12, 2.6, 0, 0.75), C('#3d9bff'));
      for (const s of [-1, 1]) b.add(G.box, M(1.4 + s * 0.9, 1.2, 0.4, 0.12, 2.4, 0.12), C('#ff6fae'));
      b.add(G.box, M(1.4, 2.4, 0.4, 2, 0.12, 0.12), C('#ff6fae')); b.add(G.box, M(1.4, 0.7, 0.4, 0.6, 0.08, 0.3), C('#34c759'));
      b.add(G.box, M(0.6, 0.12, -1.8, 2, 0.24, 1.2), C('#ffe7a8'));
      out.h = 2.5; out.col = 0; break;
    }
    case 'fountain': {
      b.add(G.cyl, M(0, 0.3, 0, 4, 0.6, 4), C('#c9d3df')); w.add(G.cyl, M(0, 0.62, 0, 3.4, 0.05, 3.4), C('#7fd4ff'));
      b.add(G.cyl, M(0, 1.2, 0, 0.5, 1.8, 0.5), C('#e6ecf5')); b.add(G.cyl, M(0, 2.1, 0, 1.6, 0.25, 1.6), C('#c9d3df'));
      out.fountain = true; out.h = 1; out.col = 1.9; break;
    }
    case 'tree': {
      const n = 1 + (rnd() < 0.5 ? 1 : 0);
      for (let t = 0; t < n; t++) { const x = n > 1 ? (t ? 1.2 : -1.2) : 0, z = n > 1 ? (t ? -0.8 : 0.8) : 0, s = 0.8 + rnd() * 0.4; b.add(G.cyl, M(x, 1.2 * s, z, 0.4 * s, 2.4 * s, 0.4 * s), C('#8a5a3c')); leafBall(x, 3 * s, z, 2.6 * s); leafBall(x + 0.5 * s, 3.6 * s, z - 0.3 * s, 1.8 * s); leafBall(x - 0.5 * s, 3.4 * s, z + 0.4 * s, 1.7 * s); }
      out.h = 4; out.col = 0.4; break;
    }
    case 'flower': {
      b.add(G.box, M(0, 0.1, 0, 4.4, 0.2, 4.4), C('#7a5232'));
      for (let f = 0; f < 22; f++) { const x = rand(-1.9, 1.9), z = rand(-1.9, 1.9); b.add(G.cyl, M(x, 0.35, z, 0.06, 0.5, 0.06), C('#34c759')); b.add(G.ball, M(x, 0.65, z, 0.35, 0.25, 0.35), C(pick(['#ff6fae', '#ffd23f', '#ffffff', '#c79cff', '#ff8a3d']))); }
      out.h = 0.8; out.col = 0; break;
    }
    case 'lamp': {
      b.add(G.cyl, M(0, 2, 0, 0.18, 4, 0.18), C('#5b6474')); b.add(G.box, M(0.5, 3.95, 0, 1.2, 0.12, 0.12), C('#5b6474'));
      w.add(G.ball, M(1, 3.75, 0, 0.55, 0.45, 0.55), C('#fff6c4')); out.h = 4; out.col = 0.25; break;
    }
    case 'light': {
      b.add(G.cyl, M(2.4, 1.8, 2.4, 0.16, 3.6, 0.16), C('#5b6474')); b.add(G.box, M(2.4, 3.9, 2.4, 0.5, 1.4, 0.5), C('#2d3436'));
      out.lights = [[2.4, 4.3, 2.66, 'red'], [2.4, 3.55, 2.66, 'green'], [2.4, 4.3, 2.14, 'red'], [2.4, 3.55, 2.14, 'green']];
      out.h = 0; out.col = 0; break;
    }
    case 'cross': {
      for (let s = 0; s < 6; s++) b.add(G.box, M(-2.25 + s * 0.9, 0.07, 0, 0.5, 0.04, 5.2), C('#ffffff'));
      out.h = 0; out.col = 0; break;
    }
  }
  return out;
}

// ---------- 지도에 놓기 ----------
function islRoadDir(i, j) {
  const R = ISL.roadSet;
  for (const [di, dj] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (R.has(ckey(i + di, j + dj))) return Math.atan2(di, dj);
  return 0;
}
function islDoor(e) {
  const c = ICARD[e.k], W = XW.island, O = W.O; if (!c || !c.door) return null;
  const [lx, lz] = cpos(e.i, e.j), ry = e.ry, d = e.k === 'apt' ? 3.2 : 3.0;
  const x = O.x + lx + Math.sin(ry) * d, z = O.z + lz + Math.cos(ry) * d;
  const door = { kind: 'house', id: 70000 + (Math.abs(wonHash(e.id)) % 20000), x, y: O.y, z, ry, isl: e.id };
  if (c.door === 'shop') { door.kind = 'shop'; door.shop = e.k; }
  if (c.door === 'place') door.place = PLACES.find(p => p.id === e.k) || null;
  return door;
}
function islMeshAdd(e) {
  const W = XW.island, O = W.O, rnd = srand(Math.abs(wonHash(e.id)) + 7);
  const sh = islShape(e.k, rnd), g = new THREE.Group();
  const [lx, lz] = cpos(e.i, e.j); g.position.set(lx, 0, lz); g.rotation.y = e.ry;
  const geos = [];
  const addB = (bt, m) => { if (!bt.p.length) return null; const geo = bt.build(); geos.push(geo); const me = new THREE.Mesh(geo, m); me.castShadow = true; me.receiveShadow = true; g.add(me); return me; };
  addB(sh.b, solidMat); addB(sh.w, IMAT.win); addB(sh.lf, IMAT.leaf);
  if (sh.sign) { const [txt, bg, fg, sw, shh, y, z] = sh.sign; const s = new THREE.Mesh(new THREE.PlaneGeometry(sw, shh), signMat(txt, bg, fg)); s.position.set(0, y, z); g.add(s); geos.push(s.geometry); }
  const anims = [];
  for (const ex of sh.extra) { const geo = ex.geo.build(); geos.push(geo); const me = new THREE.Mesh(geo, solidMat); me.position.y = ex.y; g.add(me); anims.push({ m: me, spin: ex.spin }); }
  const lights = [];
  if (sh.lights) for (const [x, y, z, c] of sh.lights) { const me = new THREE.Mesh(G.ball, c === 'red' ? IMAT.red : IMAT.green); me.scale.setScalar(0.32); me.position.set(x, y, z); g.add(me); lights.push(me); }
  W.group.add(g);
  // 충돌
  let col = null;
  if (sh.col > 0) {
    const hx = sh.col, hz = sh.col;
    col = { x0: O.x + lx - hx, x1: O.x + lx + hx, z0: O.z + lz - hz, z1: O.z + lz + hz, h: O.y + sh.h, isl: true };
    SPACE.cols.push(col);
  }
  const rec = { e, g, geos, col, anims, lights, door: islDoor(e), fountain: sh.fountain ? [O.x + lx, O.y + 2.2, O.z + lz] : null, born: 0 };
  g.scale.setScalar(0.05);
  ISL.bm.set(e.id, rec); ISL.occ.set(ckey(e.i, e.j), e.id);
  return rec;
}
function islMeshRemove(id) {
  const rec = ISL.bm.get(id); if (!rec) return;
  XW.island.group.remove(rec.g); rec.geos.forEach(g => g.dispose());
  if (rec.col) { const k = SPACE.cols.indexOf(rec.col); if (k >= 0) SPACE.cols.splice(k, 1); }
  ISL.bm.delete(id); if (ISL.occ.get(ckey(rec.e.i, rec.e.j)) === id) ISL.occ.delete(ckey(rec.e.i, rec.e.j));
}
// 길: 칸마다 회색 타일 + 가운데 점선 (이웃한 길을 보고 방향을 정해요)
function islRoadsBuild() {
  const W = XW.island; if (!W.group) return;
  if (ISL.roads) { W.group.remove(ISL.roads); ISL.roads.geometry.dispose(); ISL.roads = null; }
  const S = islState(); ISL.roadSet = new Set(S.r);
  if (!S.r.length) return;
  const b = new Batch(), R = ISL.roadSet;
  for (const key of S.r) {
    const [i, j] = key.split(',').map(Number), [x, z] = cpos(i, j);
    b.add(G.box, M(x, 0.03, z, IS, 0.06, IS), C('#5b6474'));
    const ew = R.has(ckey(i + 1, j)) || R.has(ckey(i - 1, j)), ns = R.has(ckey(i, j + 1)) || R.has(ckey(i, j - 1));
    if (ew && !ns) for (const d of [-1.8, 1.8]) b.add(G.box, M(x + d, 0.065, z, 1.4, 0.02, 0.22), C('#ffe066'));
    else if (ns && !ew) for (const d of [-1.8, 1.8]) b.add(G.box, M(x, 0.065, z + d, 0.22, 0.02, 1.4), C('#ffe066'));
    else if (ew && ns) b.add(G.cyl, M(x, 0.065, z, 1.2, 0.02, 1.2), C('#8592a6'));
    // 길가 보도
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!R.has(ckey(i + di, j + dj))) b.add(G.box, M(x + di * (IS / 2 - 0.3), 0.09, z + dj * (IS / 2 - 0.3), dj ? IS : 0.6, 0.18, di ? IS : 0.6), C('#d9dee6'));
  }
  ISL.roads = new THREE.Mesh(b.build(), IMAT.road); ISL.roads.receiveShadow = true; W.group.add(ISL.roads);
}
function islRebuildAll() {
  const W = XW.island; if (!W.group) return;
  for (const id of [...ISL.bm.keys()]) islMeshRemove(id);
  ISL.occ.clear();
  islRoadsBuild();
  for (const e of islState().b) { const r = islMeshAdd(e); r.born = 1; r.g.scale.setScalar(1); }
  islCarsReset(); islResReset();
}

// ---------- 짓기 / 지우기 (내가 해도, 친구가 해도 같은 함수) ----------
function islApply(d, fromNet) {
  const S = islState();
  if (d.op === 'b') {
    const e = d.b; if (!e || !ICARD[e.k] || S.b.some(x => x.id === e.id)) return false;
    if (ISL.occ.has(ckey(e.i, e.j))) return false;
    S.b.push(e); if (XW.island.built) islMeshAdd(e);
    if (ICARD[e.k].home) islResReset(true);
  } else if (d.op === 'x') {
    const k = S.b.findIndex(x => x.id === d.id); if (k < 0) return false;
    const e = S.b[k]; S.b.splice(k, 1); islMeshRemove(d.id);
    if (XW.island.built) PS.burst(XW.island.O.x + e.i * IS, XW.island.O.y + 1, XW.island.O.z + e.j * IS, 30, ['#ffffff', '#d9dee6'], 4);
    if (ICARD[e.k].home) islResReset();
  } else if (d.op === 'r' || d.op === 'rx') {
    const set = new Set(S.r);
    for (const c of d.c || []) { const k = ckey(c[0] | 0, c[1] | 0); if (d.op === 'r') { if (!ISL.occ.has(k) || islOnRoadOnly(k)) set.add(k); } else set.delete(k); }
    if (d.op === 'rx') for (const c of d.c || []) { const id = ISL.occ.get(ckey(c[0], c[1])); const e = id && S.b.find(x => x.id === id); if (e && ICARD[e.k].road) islApply({ op: 'x', id }, true); }
    S.r = [...set]; if (XW.island.built) { islRoadsBuild(); islCarsReset(); }
  } else if (d.op === 'rot') {
    const e = S.b.find(x => x.id === d.id); if (!e) return false;
    e.ry = +d.ry || 0; islMeshRemove(e.id); if (XW.island.built) { const r = islMeshAdd(e); r.born = 0.6; }
  } else if (d.op === 'name') { S.name = String(d.name || '').slice(0, 16); }
  else if (d.op === 'party') { if (inIsland()) islPartyFx(); }
  if (!ISL.shared || fromNet === 'host') islSave();
  return true;
}
const islOnRoadOnly = k => { const id = ISL.occ.get(k); const e = id && islState().b.find(x => x.id === id); return !!(e && ICARD[e.k].road); };
function islDo(d) {
  if (!islApply(d)) return false;
  if (typeof netSend === 'function' && (NET.role === 'host' || (NET.role === 'client' && ISL.shared))) netSend(Object.assign({ t: 'isl', id: NET.myId }, d));
  return true;
}
function islCanPlace(k, i, j) {
  const [x, z] = cpos(i, j), c = ICARD[k];
  if (Math.hypot(x, z) > IR) return '여기는 바다라서 못 지어요 🌊';
  if (Math.abs(x) < 9 && z > 58) return '여기는 선착장 길이에요 🚤';
  if (c.road) { if (!ISL.roadSet.has(ckey(i, j))) return `${c.icon} ${c.name}은 길 위에 놓아요 🛣️`; if (ISL.occ.has(ckey(i, j))) return '여기는 벌써 있어요!'; return null; }
  if (ISL.roadSet.has(ckey(i, j))) return '여기는 길이에요! 길 옆에 지어요 🛣️';
  if (ISL.occ.has(ckey(i, j))) return '여기는 벌써 건물이 있어요!';
  const W = XW.island, px = P.pos.x - W.O.x, pz = P.pos.z - W.O.z;
  if ((ICARD[k].home || !['flower', 'cross'].includes(k)) && Math.abs(px - x) < 3 && Math.abs(pz - z) < 3) return '내가 서 있는 곳이에요! 조금 비켜요 🚶';
  return null;
}
function islPlace(k, i, j) {
  const why = islCanPlace(k, i, j);
  if (why) { Snd.bump(); toast(why); return false; }
  const e = { id: islId(), k, i, j, ry: ICARD[k].road ? 0 : islRoadDir(i, j) };
  if (k === 'cross') { const R = ISL.roadSet; e.ry = (R.has(ckey(i + 1, j)) || R.has(ckey(i - 1, j))) ? 0 : Math.PI / 2; }
  islDo({ op: 'b', b: e }); islHist({ op: 'x', id: e.id });
  const W = XW.island, [x, z] = cpos(i, j);
  Snd.pop(); Snd.tone(700, 0.2, 'triangle', 0.08, 1300);
  PS.burst(W.O.x + x, W.O.y + 1.5, W.O.z + z, 50, ['#ffd23f', '#ff8fc8', '#7fe8ff', '#ffffff'], 6);
  const c = ICARD[k]; say(P, `${c.icon} ${c.name} 뿅!`, 1.2);
  islAfterBuild(k);
  return true;
}
function islErase(i, j) {
  const id = ISL.occ.get(ckey(i, j));
  if (id) { islRemove(id); return true; }
  if (ISL.roadSet.has(ckey(i, j))) { islDo({ op: 'rx', c: [[i, j]] }); islHist({ op: 'r', c: [[i, j]] }); Snd.pop(); return true; }
  return false;
}

// ---------- 🗑️ 없애기 · 🔄 돌리기 · ↩️ 되돌리기 ----------
ISL.hist = [];
function islHist(undo) { ISL.hist.push(undo); if (ISL.hist.length > 30) ISL.hist.shift(); const u = $('islUndo'); if (u) u.classList.remove('off'); }
function islUndo() {
  const u = ISL.hist.pop(); const b = $('islUndo'); if (b) b.classList.toggle('off', !ISL.hist.length);
  if (!u) { toast('↩️ 되돌릴 게 없어요'); return; }
  if (u.op === 'x' && !islState().b.some(e => e.id === u.id)) { islUndo(); return; }
  islDo(u); Snd.tone(600, 0.15, 'triangle', 0.08, 300);
  toast(u.op === 'x' ? '↩️ 방금 지은 걸 없앴어요' : u.op === 'b' ? '↩️ 없앤 걸 다시 지었어요' : u.op === 'rot' ? '↩️ 방향을 되돌렸어요' : '↩️ 길을 되돌렸어요');
}
function islRemove(id) {
  const e = islState().b.find(x => x.id === id); if (!e) return;
  islDo({ op: 'x', id }); islHist({ op: 'b', b: Object.assign({}, e) });
  Snd.pop(); Snd.tone(300, 0.25, 'triangle', 0.08, 120);
  say(P, `${ICARD[e.k].icon} 없앴어요!`, 1.2);
}
function islRotate(id) {
  const e = islState().b.find(x => x.id === id); if (!e) return;
  const was = e.ry; islDo({ op: 'rot', id, ry: (e.ry + Math.PI / 2) % (Math.PI * 2) }); islHist({ op: 'rot', id, ry: was });
  Snd.boing();
}
function islBldMenu(id) {
  const e = islState().b.find(x => x.id === id); if (!e) return;
  const c = ICARD[e.k], opts = [
    { icon: '🗑️', label: `${c.name} 없애기`, sub: '되돌리기로 살려요', fn: () => islRemove(id) },
  ];
  if (!c.road || e.k === 'cross') opts.push({ icon: '🔄', label: '방향 돌리기', sub: '옆으로 빙글', fn: () => { islRotate(id); setTimeout(() => islBldMenu(id), 80); } });
  opts.push({ icon: '👍', label: '그대로 둘래요', sub: '닫기', fn: () => {} });
  sheet(`${c.icon} ${c.name}`, opts);
}
function islRoadMenu(i, j) {
  sheet('🛣️ 길', [
    { icon: '🗑️', label: '이 길 없애기', sub: '한 칸만 없어져요', fn: () => islErase(i, j) },
    { icon: '👍', label: '그대로 둘래요', sub: '닫기', fn: () => {} },
  ]);
}
// 고른 카드로 땅을 톡: 빈 칸이면 짓고, 건물이 있으면 없애기/돌리기 메뉴
function islTapCell(k, i, j) {
  const id = ISL.occ.get(ckey(i, j));
  if (id && !ICARD[k].road) { islBldMenu(id); return; }
  islPlace(k, i, j);
}

// ---------- 주민 수 · 마을 등급 · 부탁 ----------
const islHomes = () => islState().b.reduce((n, e) => n + (ICARD[e.k].home || 0), 0);
const islScore = () => islState().b.length + islHomes();
const islLevel = () => { let l = 0; ISL_LV.forEach((v, i) => { if (islScore() >= v[0]) l = i; }); return l; };
function islAfterBuild(k) {
  const S = islState();
  if (ICARD[k].home) setTimeout(() => toast(`🧳 새 주민이 이사 왔어요! 우리 섬 주민 ${islHomes()}명`), 900);
  if (ISL.req && ISL.req.k === k) {
    const r = ISL.req; ISL.req = null; save.stars = (save.stars | 0) + 3; store(); if (typeof renderMission === 'function') renderMission();
    Snd.fanfare(); setTimeout(() => toast(`🙋 부탁을 들어줬어요! "${ICARD[k].name} 고마워요!" ⭐ +3`), 1600);
    if (r.who && r.who.p) { r.who.cheer = 3; say(r.who, '와~ 고마워요! 💕', 2.4); }
    islCardsUI();
  }
  const lv = islLevel();
  if (!ISL.shared && lv > (S.lv | 0)) {
    S.lv = lv; islSave();
    setTimeout(() => { Snd.fanfare(); islFireworks(8); save.stars = (save.stars | 0) + 2; store(); toast(`${ISL_LV[lv][1]} 우리 섬이 "${ISL_LV[lv][2]}"(으)로 자랐어요! ⭐ +2`); }, 2400);
  }
  if (!ISL.told.five && S.b.length >= 5 && !S.name) { ISL.told.five = true; setTimeout(() => toast('🎉 섬 메뉴에서 우리 섬 이름을 짓고 입주 파티를 열어요!'), 3500); }
}
function islNewRequest() {
  const have = new Set(islState().b.map(e => e.k));
  const want = ['play', 'bakery', 'school', 'hospital', 'fountain', 'icecream', 'fire', 'tree', 'wheel', 'toy', 'flower', 'lamp', 'police', 'pizza'].filter(k => !have.has(k));
  if (!ISL.roadSet.size) want.unshift('road');
  if (!want.length || !ISL.res.length) return;
  const who = pick(ISL.res.filter(r => r.out)) || null; if (!who) return;
  const k = want[0] === 'road' && Math.random() < 0.7 ? 'road' : pick(want.filter(x => x !== 'road')) || 'road';
  if (k === 'road') { say(who, '🛣️ 길이 있으면 좋겠어요!', 3); toast('🙋 주민 부탁: "🛣️ 길을 그려 주세요!" (길 그리기 카드)'); return; }
  ISL.req = { k, who }; islCardsUI();
  say(who, `${ICARD[k].icon} ${ICARD[k].name}이 있으면 좋겠어요!`, 3.4);
  toast(`🙋 주민 부탁: "${ICARD[k].icon} ${ICARD[k].name}이 있으면 좋겠어요!" 반짝이는 카드를 놓아 줘요`);
}

// ---------- 🚗 자동차 ----------
function islCarMesh(col) {
  const b = new Batch();
  b.add(G.box, M(0, 0.5, 0, 1.5, 0.6, 2.6), C(col)); b.add(G.box, M(0, 1.0, -0.15, 1.3, 0.55, 1.4), C(col)); b.add(G.box, M(0, 1.0, -0.15, 1.34, 0.4, 1.2), C('#bfe6ff'));
  for (const [x, z] of [[-0.75, 0.85], [0.75, 0.85], [-0.75, -0.85], [0.75, -0.85]]) b.add(G.cyl, M(x, 0.3, z, 0.55, 0.3, 0.55, 0, 0, Math.PI / 2), C('#2d3436'));
  b.add(G.box, M(-0.45, 0.6, 1.31, 0.3, 0.18, 0.04), C('#fff6c4')); b.add(G.box, M(0.45, 0.6, 1.31, 0.3, 0.18, 0.04), C('#fff6c4'));
  const m = new THREE.Mesh(b.build(), solidMat); m.castShadow = true; return m;
}
function islCarsReset() {
  for (const c of ISL.cars) { XW.island.group.remove(c.m); c.m.geometry.dispose(); }
  ISL.cars = [];
  const cells = [...ISL.roadSet]; if (cells.length < 3) return;
  const n = Math.min(10, Math.floor(cells.length / 4) + 1);
  for (let k = 0; k < n; k++) {
    const key = pick(cells), [i, j] = key.split(',').map(Number);
    const m = islCarMesh(pick(['#e8384f', '#3d9bff', '#ffd23f', '#34c759', '#ff8a3d', '#ffffff', '#8f6bff'])); XW.island.group.add(m);
    const car = { m, a: [i, j], b: [i, j], t: 1, sp: rand(4.5, 6.5), h: 0, wait: 0 };
    ISL.cars.push(car);
  }
}
function islNextCell(car) {
  const [i, j] = car.b, R = ISL.roadSet, back = car.a;
  const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([di, dj]) => [i + di, j + dj]).filter(c => R.has(ckey(c[0], c[1])));
  if (!nb.length) return [i, j];
  const fw = nb.filter(c => c[0] !== back[0] || c[1] !== back[1]);
  return pick(fw.length ? fw : nb);
}
function islCarsTick(dt) {
  const W = XW.island, O = W.O, red = ISL.phase === 0;
  for (const car of ISL.cars) {
    if (car.t >= 1) {
      const nx = islNextCell(car), k = ckey(nx[0], nx[1]);
      // 빨간불이거나, 횡단보도에 사람이 있으면 멈춰요
      const id = ISL.occ.get(k), e = id && ISL.bm.get(id) && ISL.bm.get(id).e;
      let stop = false;
      if (e && e.k === 'light' && red) stop = true;
      if (e && e.k === 'cross') { const [cx, cz] = cpos(nx[0], nx[1]); if (Math.hypot(P.pos.x - O.x - cx, P.pos.z - O.z - cz) < 4.5) stop = true; for (const r of ISL.res) if (r.out && Math.hypot(r.pos.x - O.x - cx, r.pos.z - O.z - cz) < 3.5) stop = true; }
      // 앞에 내가 서 있으면 빵빵!
      const [nx2, nz2] = cpos(nx[0], nx[1]);
      if (Math.hypot(P.pos.x - O.x - nx2, P.pos.z - O.z - nz2) < 2.2 && P.mode === 'walk') { stop = true; if (!car.honk || time - car.honk > 3) { car.honk = time; Snd.tone(420, 0.18, 'square', 0.04); Snd.tone(420, 0.18, 'square', 0.04, 0, 0.25); } }
      if (stop) { car.wait += dt; if (car.wait < 12) continue; }
      car.wait = 0; car.a = car.b; car.b = nx; car.t = 0;
      if (car.a[0] === car.b[0] && car.a[1] === car.b[1]) car.t = 1;
    }
    car.t = Math.min(1, car.t + dt * car.sp / IS);
    const [ax, az] = cpos(car.a[0], car.a[1]), [bx, bz] = cpos(car.b[0], car.b[1]);
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
    if (L > 0.1) car.h = angDamp(car.h, Math.atan2(dx, dz), 10, dt);
    const ox = Math.cos(car.h) * 1.3, oz = -Math.sin(car.h) * 1.3;    // 오른쪽 차선
    car.m.position.set(ax + dx * car.t + ox, 0.02, az + dz * car.t + oz); car.m.rotation.y = car.h;
  }
}

// ---------- 🧳 주민 ----------
function islResReset(arrive) {
  const W = XW.island; if (!W.built) return;
  const homes = islState().b.filter(e => ICARD[e.k].home);
  const want = Math.min(16, homes.reduce((n, e) => n + ICARD[e.k].home, 0));
  // 집이 없어진 주민은 떠나요
  for (let k = ISL.res.length - 1; k >= 0; k--) { const r = ISL.res[k]; if (!homes.some(h => h.id === r.home) || k >= want) { W.group.remove(r.p.g); ISL.res.splice(k, 1); } }
  let hi = 0;
  while (ISL.res.length < want && homes.length) {
    const h = homes[hi++ % homes.length]; if (ISL.res.filter(r => r.home === h.id).length >= Math.min(ICARD[h.k].home, 3) && hi < homes.length * 3) continue;
    const p = makePerson(Object.assign(randomPersonOpts(), { scale: Math.random() < 0.35 ? 0.72 : 1 }));
    const rec = ISL.bm.get(h.id), d = rec && rec.door ? rec.door : { x: W.O.x + h.i * IS, z: W.O.z + h.j * IS + 3 };
    const fromDock = arrive && ISL.res.length === want - 1, start = fromDock ? W.dock.clone().setY(W.O.y) : new THREE.Vector3(d.x, W.O.y, d.z);
    const r = { p, pos: start, home: h.id, tgt: null, out: true, wait: rand(0, 3), cheer: 0, said: false };
    p.g.position.copy(r.pos).sub(W.O); W.group.add(p.g); ISL.res.push(r);
    if (fromDock) { r.tgt = new THREE.Vector3(d.x, W.O.y, d.z); say(r, '안녕하세요! 이사 왔어요 🧳', 3); }
  }
}
function islPickTarget(r) {
  const W = XW.island, O = W.O;
  if (ISL.roadSet.size && Math.random() < 0.6) { const [i, j] = pick([...ISL.roadSet]).split(',').map(Number), [x, z] = cpos(i, j); return new THREE.Vector3(O.x + x + rand(-2.5, 2.5), O.y, O.z + z + rand(-2.5, 2.5)); }
  const b = pick(islState().b); if (b) { const rec = ISL.bm.get(b.id); if (rec && rec.door) return new THREE.Vector3(rec.door.x + rand(-1, 1), O.y, rec.door.z + rand(-1, 1)); }
  const a = rand(0, Math.PI * 2), d = rand(5, 50); return new THREE.Vector3(O.x + Math.cos(a) * d, O.y, O.z + Math.sin(a) * d);
}
function islResTick(dt) {
  const W = XW.island, O = W.O, night = ISL.night;
  for (const r of ISL.res) {
    const p = r.p;
    if (r.cheer > 0) { r.cheer -= dt; pose(p, 'cheer', 1, time); p.g.position.copy(r.pos).sub(O); continue; }
    if (!r.out) { if (!night) { r.out = true; p.g.visible = true; r.wait = rand(0, 4); if (Math.random() < 0.3) say(r, pick(['좋은 아침! ☀️', '출근해요~ 💼', '학교 가요! 🎒']), 2); } continue; }
    if (night && !r.goHome) { r.goHome = true; const rec = ISL.bm.get(r.home); r.tgt = rec && rec.door ? new THREE.Vector3(rec.door.x, O.y, rec.door.z) : null; }
    if (!night) r.goHome = false;
    if (!r.tgt) { r.wait -= dt; pose(p, 'idle', 1, time); if (r.wait <= 0) r.tgt = islPickTarget(r); }
    else {
      const dx = r.tgt.x - r.pos.x, dz = r.tgt.z - r.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.4) { r.tgt = null; r.wait = rand(1.5, 6); if (r.goHome) { r.out = false; p.g.visible = false; } }
      else {
        const sp = 1.7 * (p.g.scale.x < 0.9 ? 0.85 : 1);
        r.pos.x += dx / d * sp * dt; r.pos.z += dz / d * sp * dt; r.pos.y = O.y;
        // 건물에 부딪히면 옆으로 비켜요
        if (pushOutBuildings(r.pos, 0.3, r.pos.y)) { r.tgt = Math.random() < 0.5 ? null : r.tgt; r.wait = 0.3; }
        p.phase += dt * 6; pose(p, 'walk', 0.8); p.g.rotation.y = Math.atan2(dx, dz);
      }
    }
    p.g.position.copy(r.pos).sub(O);
    if (!r.said && r.pos.distanceTo(P.pos) < 4) { r.said = true; say(r, pick(['우리 섬 최고! 🏝️', '안녕! 👋', `${myName()}(이)가 시장님이에요? 😮`, '오늘 날씨 좋다~']), 2.2); }
  }
}

// ---------- 🌦️ 낮·밤·계절 ----------
const ISL_DAY = 240;
function islSky(k) {
  // k: 0 = 한밤, 1 = 한낮
  const lerpC = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
  const season = islSeason();
  const dayTop = season === 3 ? '#8fc8ff' : '#3fa9ff', dayHor = season === 2 ? '#ffe6c4' : '#e8f6ff';
  setSky(lerpC('#0b1446', dayTop, k), lerpC('#3a2a7a', dayHor, k));
  scene.fog.color.set(lerpC('#1a2050', '#d6ecff', k)); scene.fog.near = 120; scene.fog.far = 600;
  hemi.color.set(lerpC('#7a88ff', '#ffffff', k)); hemi.groundColor.set(lerpC('#1a1a4a', '#7fbf6a', k)); hemi.intensity = 0.55 + 0.9 * k;
  IMAT.win.emissiveIntensity = (1 - k) * 1.2;
  if (typeof sun !== 'undefined') { sun.intensity = 0.35 + 2.2 * k; sun.color.set(lerpC('#8090ff', '#fff0dc', k)); }
  SPACE.stars.visible = k < 0.5; SPACE.stars.material.opacity = clamp(1 - k * 2, 0, 1);
}
const islSeason = () => Math.floor((islState().day | 0) / 2) % 4;
function islDayK() {
  const t = islState().t % 1;
  // 0~0.5 낮, 0.5~0.6 노을, 0.6~0.9 밤, 0.9~1 새벽
  return t < 0.5 ? 1 : t < 0.6 ? 1 - (t - 0.5) / 0.1 : t < 0.9 ? 0 : (t - 0.9) / 0.1;
}
function islSeasonApply() {
  const s = islSeason(), W = XW.island;
  IMAT.leaf.color.set(SEASON_LEAF[s]); if (W.ground) W.ground.material.color.set(SEASON_GRASS[s]);
  if (W.snow) W.snow.visible = s === 3;
  ISL.season = s;
}
function islEnv() {
  islSeasonApply(); islSky(islDayK()); ISL.night = islDayK() < 0.4;
  sky.visible = true; scene.background = null; camera.far = ENV.far; camera.updateProjectionMatrix();
}
function islTimeTick(dt) {
  const S = islState();
  if (!ISL.shared) { S.t += dt / ISL_DAY; if (S.t >= 1) { S.t -= 1; S.day = (S.day | 0) + 1; islSave(); } }
  else S.t += dt / ISL_DAY, S.t >= 1 && (S.t -= 1, S.day = (S.day | 0) + 1);
  ISL.envT -= dt;
  if (ISL.envT <= 0) {
    ISL.envT = 0.4; const k = islDayK(); islSky(k);
    const night = k < 0.4;
    if (ISL.night !== null && night !== ISL.night) toast(night ? '🌙 밤이 됐어요! 창문에 불이 반짝 켜져요. 주민들은 집으로~' : '☀️ 아침이에요! 주민들이 밖으로 나와요');
    ISL.night = night;
    if (islSeason() !== ISL.season) { const was = ISL.season; islSeasonApply(); if (was >= 0) { const s = SEASONS[ISL.season]; toast(`${s[1]} ${s[2]}이 왔어요! ${['꽃이 활짝 피었어요', '나뭇잎이 초록초록해요', '나뭇잎이 알록달록 물들어요', '하얀 눈이 소복소복 쌓였어요'][ISL.season]}`); } }
  }
  // 계절 날씨: 봄 꽃잎, 가을 낙엽, 겨울 눈
  const s = ISL.season;
  if ((s === 0 || s === 2 || s === 3) && Math.random() < dt * (s === 3 ? 30 : 10)) PS.emit(P.pos.x + rand(-18, 18), P.pos.y + rand(8, 14), P.pos.z + rand(-18, 18), rand(-0.6, 0.6), -1.2, rand(-0.6, 0.6), 6, s === 0 ? pick(['#ffb3d9', '#ffffff']) : s === 2 ? pick(['#ff9a3d', '#e8384f', '#ffd23f']) : '#ffffff');
  // 신호등
  ISL.phaseT += dt; if (ISL.phaseT > 5) { ISL.phaseT = 0; ISL.phase = 1 - ISL.phase; }
  IMAT.red.color.set(ISL.phase === 0 ? '#ff3b3b' : '#4a1a1a'); IMAT.green.color.set(ISL.phase === 1 ? '#3bff6a' : '#1a4a2a');
}

// ---------- 🎉 이름 짓기 · 입주 파티 ----------
function islFireworks(n) {
  const W = XW.island;
  for (let k = 0; k < n; k++) setTimeout(() => { if (!inIsland()) return; PS.burst(P.pos.x + rand(-14, 14), W.O.y + rand(14, 24), P.pos.z + rand(-14, 14), 80, [pick(['#ff4f6d', '#ffd23f', '#5fc3ff', '#b98cff', '#7dff9a']), '#ffffff'], 9); Snd.tone(rand(600, 1300), 0.3, 'triangle', 0.08, 200); }, k * 320);
}
function islPartyFx() {
  Snd.fanfare(); P.cheerT = 3; islFireworks(14);
  for (const r of ISL.res) if (r.out) { r.tgt = new THREE.Vector3(P.pos.x + rand(-5, 5), XW.island.O.y, P.pos.z + rand(-5, 5)); r.wait = 0; setTimeout(() => { r.cheer = 4; say(r, pick(['축하해요! 🎉', '입주 파티 최고! 🥳', '우리 섬 만세! 🙌', '신난다~ 💃']), 2.5); }, 2500 + Math.random() * 1500); }
  toast(`🎉 "${islState().name || '우리 섬'}" 입주 파티! 주민들이 모두 모였어요!`);
}
function islNameMenu() {
  const opts = ISL_NAMES.map(n => ({ icon: '🏷️', label: n, sub: '이 이름으로 지어요', fn: () => {
    islDo({ op: 'name', name: n });
    const W = XW.island; W.group.remove(W.sign); W.sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), signMat(`🏝️ ${n}`, '#ff6fae', '#ffffff')); W.sign.position.set(0, 3.2, 74.05); W.group.add(W.sign);
    setTimeout(() => sheet(`🎉 "${n}" 멋진 이름이에요!`, [{ icon: '🥳', label: '입주 파티 열기', sub: '주민들이 모두 모여요', fn: () => { islDo({ op: 'party' }); islPartyFx(); if (!ISL.shared && !islState().party) { islState().party = 1; save.stars = (save.stars | 0) + 5; store(); setTimeout(() => toast('⭐ +5 첫 입주 파티!'), 2500); } } }, { icon: '⏭️', label: '나중에', sub: '계속 지을래요', fn: () => {} }]), 80);
  } }));
  sheet('🏷️ 우리 섬 이름을 골라요', opts);
}
function islMenu() {
  const S = islState(), lv = islLevel(), s = SEASONS[islSeason()];
  sheet(`${ISL_LV[lv][1]} ${S.name || '나만의 도시'} · ${ISL_LV[lv][2]}`, [
    { icon: '🏗️', label: ISL.build ? '짓기 그만하기' : '짓기 시작', sub: '카드를 톡! 땅을 톡!', fn: () => islBuildMode(!ISL.build) },
    { icon: '🗑️', label: '건물 없애기', sub: '짓기에서 건물을 톡 누르면 돼요', fn: () => { islBuildMode(true); ISL.tool = null; islCardsSel(); toast('🗑️ 없앨 건물을 톡! 누르면 없애기 메뉴가 나와요 (🧹 지우기 카드로 쓱쓱 지워도 돼요)'); } },
    { icon: '🏷️', label: '이름 짓고 입주 파티', sub: S.name ? `지금 이름: ${S.name}` : '멋진 이름을 골라요', fn: () => setTimeout(islNameMenu, 60) },
    { icon: '🧳', label: '우리 섬 주민', sub: `${islHomes()}명 · 건물 ${S.b.length}개`, fn: () => toast(`🧳 주민 ${islHomes()}명, 건물 ${S.b.length}개, 길 ${S.r.length}칸! 집과 아파트를 지으면 주민이 늘어요`) },
    { icon: s[1], label: '계절 바꾸기', sub: `지금은 ${s[2]}`, fn: () => { if (ISL.shared) { toast('친구 섬에서는 방장만 바꿀 수 있어요'); return; } S.day = ((Math.floor((S.day | 0) / 2) + 1) % 4) * 2; islSave(); ISL.envT = 0; } },
    { icon: '🌙', label: '낮 ↔ 밤', sub: ISL.night ? '아침으로 바꿔요' : '밤으로 바꿔요', fn: () => { if (ISL.shared) { toast('친구 섬에서는 방장만 바꿀 수 있어요'); return; } S.t = ISL.night ? 0.02 : 0.62; ISL.envT = 0; } },
    { icon: '🚤', label: '마을로 돌아가기', sub: '배를 타고 슝~', fn: islLeave },
  ]);
}

// ---------- 🏗️ 짓기 화면 ----------
(() => {
  const st = document.createElement('style');
  st.textContent = `
#islBar{position:fixed;left:max(19vw,140px);right:max(19vw,140px);bottom:max(1.2vh,6px);z-index:16;display:flex;gap:6px;align-items:stretch;background:rgba(255,255,255,.88);border:3px solid #fff;border-radius:20px;padding:5px;box-shadow:0 6px 18px rgba(40,20,90,.3)}
#islCards{flex:1;display:flex;gap:5px;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;touch-action:pan-x}
#islCards::-webkit-scrollbar{display:none}
#islCards{padding-bottom:17px!important}
.icd{flex:0 0 auto;width:min(13vh,54px);height:min(15vh,60px);border-radius:14px;border:2px solid #e3dbff;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:0;color:#3b2f6b;font-weight:900;box-shadow:0 3px 0 #d0c4ff;touch-action:none}
.icd b{font-size:min(6.4vh,26px);line-height:1;font-family:"Segoe UI Emoji","Noto Color Emoji",sans-serif;font-weight:400}
.icd span{font-size:min(2.6vh,10.5px);white-space:nowrap;line-height:1.1}
.icd.on{background:#ffe9f4;border-color:#ff6fae;box-shadow:0 3px 0 #ff6fae;transform:translateY(-3px)}
.icd.tool{background:#eef3ff}
.icd.want{animation:icdGlow .7s ease-in-out infinite alternate}
@keyframes icdGlow{from{box-shadow:0 3px 0 #ffd23f,0 0 0 0 rgba(255,210,63,.8)}to{box-shadow:0 3px 0 #ffd23f,0 0 0 6px rgba(255,210,63,.25)}}
#islUndo{flex:0 0 auto;border:none;border-radius:14px;background:linear-gradient(145deg,#ffd23f,#ff8a3d);color:#fff;font-weight:900;font-size:min(3vh,12px);padding:0 8px;box-shadow:0 3px 0 #c0662f;line-height:1.15}
#islUndo.off{opacity:.45}
#islDone{flex:0 0 auto;border:none;border-radius:14px;background:linear-gradient(145deg,#34c759,#2aa84a);color:#fff;font-weight:900;font-size:min(3.2vh,13px);padding:0 10px;box-shadow:0 3px 0 #1f7a36}
#islPills{position:fixed;left:50%;transform:translateX(-50%);bottom:max(2vh,8px);z-index:16;display:flex;gap:8px}
#islPills button{border:3px solid #fff;border-radius:999px;padding:.9vh 3vw;font-weight:900;font-size:min(3.8vh,15px);color:#fff;background:linear-gradient(145deg,#ff8a3d,#ff6fae);box-shadow:0 4px 0 #c0452f,0 6px 14px rgba(40,20,90,.3);white-space:nowrap}
#islPills button.b2{background:linear-gradient(145deg,#8f6bff,#3d9bff);box-shadow:0 4px 0 #4a3fb3,0 6px 14px rgba(40,20,90,.3)}
#islGhost{position:fixed;z-index:17;pointer-events:none;font-size:34px;transform:translate(-50%,-80%);display:none;font-family:"Segoe UI Emoji","Noto Color Emoji",sans-serif;filter:drop-shadow(0 4px 6px rgba(0,0,0,.35))}
`;
  document.head.appendChild(st);
  const bar = document.createElement('div'); bar.id = 'islBar'; bar.className = 'hidden';
  bar.innerHTML = '<div id="islCards"></div><button id="islUndo" class="off">↩️<br>되돌리기</button><button id="islDone">✅ 다 했어요</button>';
  document.body.appendChild(bar);
  const pills = document.createElement('div'); pills.id = 'islPills'; pills.className = 'hidden';
  pills.innerHTML = '<button id="islBuildBtn">🏗️ 짓기</button><button id="islMenuBtn" class="b2">🏝️ 섬 메뉴</button>';
  document.body.appendChild(pills);
  const gh = document.createElement('div'); gh.id = 'islGhost'; document.body.appendChild(gh);
  const tap = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Snd.init(); Snd.click(); fn(); });
  tap('islDone', () => islBuildMode(false)); tap('islUndo', islUndo); tap('islBuildBtn', () => islBuildMode(true)); tap('islMenuBtn', islMenu);
})();
function islCardsUI() {
  const box = $('islCards'); if (!box) return;
  box.textContent = '';
  const mk = (k, icon, name, tool) => {
    const b = document.createElement('button'); b.className = 'icd' + (tool ? ' tool' : '') + (ISL.tool === k ? ' on' : '') + (ISL.req && ISL.req.k === k ? ' want' : '');
    b.dataset.k = k; b.innerHTML = '<b></b><span></span>'; b.children[0].textContent = icon; b.children[1].textContent = name;
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); Snd.init();
      ISL.drag = { id: e.pointerId, k, x: e.clientX, y: e.clientY, sl: box.scrollLeft, mode: null };
      try { b.setPointerCapture(e.pointerId); } catch (_) {}
    });
    b.addEventListener('pointermove', e => {
      const d = ISL.drag; if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.mode) { if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) d.mode = 'scroll'; else if (dy < -16 && ICARD[d.k]) d.mode = 'place'; }
      if (d.mode === 'scroll') box.scrollLeft = d.sl - dx;
      if (d.mode === 'place') { const g = $('islGhost'); g.style.display = 'block'; g.textContent = ICARD[d.k].icon; g.style.left = e.clientX + 'px'; g.style.top = e.clientY + 'px'; }
    });
    const up = e => {
      const d = ISL.drag; ISL.drag = null; $('islGhost').style.display = 'none';
      if (!d || d.id !== e.pointerId || e.type === 'pointercancel') return;
      if (d.mode === 'place') {
        const barTop = $('islBar').getBoundingClientRect().top;
        if (e.clientY < barTop - 6) { ISL.tool = d.k; islCardsSel(); const c = islPick(e.clientX, e.clientY); if (c) islTapCell(d.k, c[0], c[1]); }
        return;
      }
      if (d.mode) return;
      // 톡: 고르기 / 한 번 더 톡: 그만 고르기
      Snd.click();
      ISL.tool = ISL.tool === k ? null : k; islCardsSel();
      if (ISL.tool) { const c = ICARD[k]; if (typeof koSpeak === 'function') koSpeak(c ? c.name : name); if (!ISL.told[k]) { ISL.told[k] = 1; toast(k === 'road' ? '🛣️ 땅을 손가락으로 쓱쓱 그리면 길이 생겨요!' : k === 'erase' ? '🧹 없앨 건물이나 길을 톡!' : `${icon} 땅을 톡! 누르거나 카드를 위로 끌어다 놓아요`); } }
    };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    box.appendChild(b);
  };
  for (const [k, icon, name] of ITOOLS) mk(k, icon, name, true);
  for (const c of ICARDS) mk(c[0], c[1], c[2], false);
}
function islCardsSel() { for (const b of document.querySelectorAll('.icd')) b.classList.toggle('on', b.dataset.k === ISL.tool); }
function islBuildMode(on) {
  if (on && !inIsland()) return;
  ISL.build = on; ISL.tool = null;
  $('islBar').classList.toggle('hidden', !on);
  if (on) {
    islCardsUI(); cam.pitch = 1.0; cam.tDist = 26; cam.lastDrag = time;
    if (!ISL.told.build) { ISL.told.build = true; toast('🏗️ 아래 카드를 고르고 땅을 톡! 누르면 지어져요'); }
    if (P.hero) { if (P.mode === 'fly') P.mode = 'walk'; setSuit(false); heroReset(); }
  } else { cam.pitch = 0.42; cam.tDist = 11; }
  uiKey = '';
}
// 화면 좌표 → 섬의 칸
const _iray = new THREE.Raycaster(), _ipl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), _ihit = new THREE.Vector3();
function islPick(sx, sy) {
  const W = XW.island;
  _iray.setFromCamera(new THREE.Vector2(sx / window.innerWidth * 2 - 1, -(sy / window.innerHeight) * 2 + 1), camera);
  _ipl.constant = -W.O.y;
  if (!_iray.ray.intersectPlane(_ipl, _ihit)) return null;
  const lx = _ihit.x - W.O.x, lz = _ihit.z - W.O.z;
  return [Math.round(lx / IS), Math.round(lz / IS)];
}
// 짓기 모드에서 땅을 톡 / 쓱쓱
(() => {
  const touch = $('touch');
  let down = null;
  const joyZone = e => e.clientX < window.innerWidth * 0.2 && e.clientY > window.innerHeight * 0.55;
  let tapNo = null;
  touch.addEventListener('pointerdown', e => {
    if (ISL.build && !ISL.tool && inIsland() && !blocked() && !joyZone(e)) tapNo = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    if (!ISL.build || !ISL.tool || !inIsland() || blocked() || joyZone(e)) return;
    e.stopImmediatePropagation(); e.preventDefault();
    try { touch.setPointerCapture(e.pointerId); } catch (_) {}
    down = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, cells: [] };
    if (ISL.tool === 'road' || ISL.tool === 'erase') islStroke(e);
  }, true);
  touch.addEventListener('pointermove', e => {
    if (!down || e.pointerId !== down.id) return;
    e.stopImmediatePropagation();
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) down.moved = true;
    if (ISL.tool === 'road' || ISL.tool === 'erase') islStroke(e);
    else if (down.moved) { cam.yaw -= (e.clientX - down.lx) * 0.006; cam.pitch = clamp(cam.pitch + (e.clientY - down.ly) * 0.005, 0.05, 1.35); cam.lastDrag = time; }
    down.lx = e.clientX; down.ly = e.clientY;
  }, true);
  touch.addEventListener('pointerup', e => {
    const t = tapNo; tapNo = null;
    if (!t || t.id !== e.pointerId || ISL.tool || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 12 || performance.now() - t.t > 600) return;
    const c = islPick(e.clientX, e.clientY); if (!c) return;
    const id = ISL.occ.get(ckey(c[0], c[1]));
    if (id) islBldMenu(id);
    else if (ISL.roadSet.has(ckey(c[0], c[1]))) islRoadMenu(c[0], c[1]);
  }, true);
  const end = e => {
    if (!down || e.pointerId !== down.id) return;
    e.stopImmediatePropagation();
    const d = down; down = null;
    if (ISL.tool === 'road' && d.cells.length) { islDo({ op: 'r', c: d.cells }); islHist({ op: 'rx', c: d.cells }); Snd.tone(500, 0.2, 'triangle', 0.06, 800); if (!ISL.told.car && ISL.roadSet.size >= 3) { ISL.told.car = true; setTimeout(() => toast('🚗 길이 생기니까 자동차가 다녀요! 🚦 신호등, 🦓 횡단보도도 놓아 봐요'), 600); } }
    else if (ICARD[ISL.tool] && !d.moved) { const c = islPick(e.clientX, e.clientY); if (c) islTapCell(ISL.tool, c[0], c[1]); }
    ISL.ghost = null;
  };
  touch.addEventListener('pointerup', end, true); touch.addEventListener('pointercancel', end, true);
  function islStroke(e) {
    const c = islPick(e.clientX, e.clientY); if (!c) return;
    const [x, z] = cpos(c[0], c[1]); if (Math.hypot(x, z) > IR || (Math.abs(x) < 9 && z > 58)) return;
    if (ISL.tool === 'erase') { islErase(c[0], c[1]); return; }
    const k = ckey(c[0], c[1]);
    if (ISL.roadSet.has(k) || ISL.occ.has(k) || down.cells.some(q => q[0] === c[0] && q[1] === c[1])) return;
    // 대각선으로 그으면 사이 칸도 채워 줘요 (길이 끊기지 않게)
    const last = down.cells[down.cells.length - 1];
    if (last && Math.abs(last[0] - c[0]) === 1 && Math.abs(last[1] - c[1]) === 1) { const mid = [c[0], last[1]]; if (!ISL.occ.has(ckey(mid[0], mid[1]))) { down.cells.push(mid); ISL.roadSet.add(ckey(mid[0], mid[1])); } }
    down.cells.push(c); ISL.roadSet.add(k);
    // 그리는 동안 바로 보이게
    const S = islState(); S.r = [...new Set(S.r.concat(down.cells.map(q => ckey(q[0], q[1]))))];
    islRoadsBuild(); Snd.tone(300 + down.cells.length * 20, 0.05, 'sine', 0.04);
  }
})();

// ---------- 들어가기 / 가고 오기 ----------
function islGo() {
  if (typeof netSend === 'function' && NET.role === 'client') netSend({ t: 'islReq', id: NET.myId });
  if (P.hero) { P.mode = 'walk'; setSuit(false); heroReset(); }
  if (typeof wonAnimal === 'function') wonAnimal(null);
  travel('🏝️ 슝~ 나만의 도시 섬으로!', () => {
    if (INT.active) { clearInterior(); INT.spaceMode = null; }
    xwEnter('island');
    const W = XW.island;
    P.pos.set(W.O.x, W.O.y + 0.4, W.O.z + 52); P.vel.set(0, 0, 0); P.mode = 'walk'; P.onGround = true; P.heading = Math.PI;
    cam.yaw = 0; cam.pitch = 0.5; cam.tDist = 14; cam.lastDrag = time;
    Snd.fanfare();
    const S = islState();
    if (!S.b.length && !S.r.length) toast('🏝️ 텅 빈 섬이에요! 🏗️ 짓기를 눌러서 나만의 도시를 만들어 봐요');
    else toast(`🏝️ ${S.name || '나만의 도시'}에 왔어요! 주민 ${islHomes()}명이 반겨요`);
    if (ISL.shared) setTimeout(() => toast('👫 친구랑 같이 짓는 섬이에요! 한 명은 길, 한 명은 건물을 놓아 봐요'), 2600);
  });
}
function islLeave() {
  islBuildMode(false);
  landBack('town');
}
function islInteract() {
  if (P.mode !== 'walk' || ISL.build) return null;
  const W = XW.island;
  if (P.pos.distanceTo(W.dock) < 6) return { type: 'xw', icon: '🚤', label: '마을로 돌아가기', fn: islLeave };
  // 건물 문 앞
  let best = null, bd = 2.6;
  for (const rec of ISL.bm.values()) {
    const e = rec.e, [lx, lz] = cpos(e.i, e.j), dx = P.pos.x - W.O.x - lx, dz = P.pos.z - W.O.z - lz, d = Math.hypot(dx, dz);
    if (d > 5.5) continue;
    if (rec.door) { const dd = Math.hypot(P.pos.x - rec.door.x, P.pos.z - rec.door.z); if (dd < bd) { bd = dd; best = { rec, door: true }; } }
    else if (['school', 'fire', 'hospital', 'police', 'wheel', 'fountain'].includes(e.k) && d < 5 && (!best || !best.door)) best = { rec, door: false };
  }
  if (best && best.door) { const c = ICARD[best.rec.e.k]; return { type: 'xw', icon: '🚪', label: `${c.name} 들어가기`, fn: () => enterDoor(best.rec.door) }; }
  if (best) {
    const k = best.rec.e.k;
    if (k === 'school') return { type: 'xw', icon: '🏫', label: '학교에서 글자 공부', fn: () => koQuiz(true) };
    if (k === 'hospital') return { type: 'xw', icon: '🩺', label: '건강 검진', fn: () => { Snd.bell(); say(P, '튼튼해요! 💪', 1.6); setTimeout(() => toast('🩺 의사 선생님: "아주 건강해요! 칭찬 스티커 ⭐"'), 600); } };
    if (k === 'fire') return { type: 'xw', icon: '🚨', label: '소방차 사이렌', fn: () => { for (let s = 0; s < 6; s++) Snd.tone(s % 2 ? 700 : 950, 0.3, 'square', 0.05, 0, s * 0.3); say(P, '삐뽀삐뽀~ 🚒', 1.8); } };
    if (k === 'police') return { type: 'xw', icon: '🚨', label: '경찰차 사이렌', fn: () => { for (let s = 0; s < 6; s++) Snd.tone(s % 2 ? 600 : 1000, 0.25, 'sawtooth', 0.04, 0, s * 0.25); say(P, '우우웅~ 🚓 안전 지킴이!', 1.8); } };
    if (k === 'wheel') return { type: 'xw', icon: '🎡', label: '관람차 구경', fn: () => { const a = best.rec.anims[0]; if (a) a.boost = 4; Snd.fanfare(); say(P, '빙글빙글~ 🎡', 1.6); } };
    if (k === 'fountain') return { type: 'xw', icon: '🪙', label: '소원 빌기', fn: () => { Snd.tone(1200, 0.2, 'triangle', 0.1, 1800); say(P, pick(['우리 섬이 커지게 해 주세요 ✨', '친구가 많이 오게 해 주세요 💕']), 2); } };
  }
  return null;
}
function islMini(ctx) {
  const W = XW.island, O = W.O, sc = 1.6;
  const X = x => 150 + (x - P.pos.x) * sc, Z = z => 150 + (z - P.pos.z) * sc;
  ctx.fillStyle = '#3cb6ff'; ctx.fillRect(0, 0, 300, 300);
  ctx.fillStyle = '#ffe7a8'; ctx.beginPath(); ctx.arc(X(O.x), Z(O.z), 80 * sc, 0, 7); ctx.fill();
  ctx.fillStyle = '#8fdc6a'; ctx.beginPath(); ctx.arc(X(O.x), Z(O.z), 70 * sc, 0, 7); ctx.fill();
  ctx.fillStyle = '#5b6474';
  for (const k of ISL.roadSet) { const [i, j] = k.split(',').map(Number); ctx.fillRect(X(O.x + i * IS - IS / 2), Z(O.z + j * IS - IS / 2), IS * sc + 0.5, IS * sc + 0.5); }
  ctx.font = '15px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const rec of ISL.bm.values()) { const e = rec.e; if (e.k === 'cross' || e.k === 'light' || e.k === 'lamp') continue; ctx.fillText(ICARD[e.k].icon, X(O.x + e.i * IS), Z(O.z + e.j * IS)); }
  ctx.fillText('🚤', X(W.dock.x), Z(W.dock.z));
  if (ISL.req && ISL.req.who) ctx.fillText('❗', X(ISL.req.who.pos.x), Z(ISL.req.who.pos.z));
}
function islTick(dt) {
  const W = XW.island;
  const here = SPACE.mode === 'island';
  if (ISL.shared && (typeof NET === 'undefined' || NET.role !== 'client')) islUnshare();
  const pills = $('islPills');
  if (pills) pills.classList.toggle('hidden', !here || INT.active || ISL.build || !playing || blocked());
  if (!here) { if (ISL.build) islBuildMode(false); return; }
  if (!W.built) return;
  if (INT.active) return;
  islTimeTick(dt); islCarsTick(dt); islResTick(dt);
  // 새로 지은 건물이 뿅! 커져요
  for (const rec of ISL.bm.values()) {
    if (rec.born < 1) { rec.born = Math.min(1, rec.born + dt * 3); const s = rec.born, k = s < 1 ? 1 + Math.sin(s * Math.PI) * 0.25 : 1; rec.g.scale.setScalar(Math.max(0.05, s) * k); }
    for (const a of rec.anims) { a.boost = Math.max(0, (a.boost || 0) - dt); a.m.rotation.z += dt * a.spin * (a.boost > 0 ? 4 : 1); }
    if (rec.fountain && Math.random() < dt * 14) PS.emit(rec.fountain[0] + rand(-0.2, 0.2), rec.fountain[1], rec.fountain[2] + rand(-0.2, 0.2), rand(-1.2, 1.2), rand(3, 5), rand(-1.2, 1.2), 1.1, pick(['#bfefff', '#7fd4ff', '#ffffff']));
  }
  // 섬 밖(바다)으로는 못 나가요
  const lx = P.pos.x - W.O.x, lz = P.pos.z - W.O.z, d = Math.hypot(lx, lz);
  const onDock = Math.abs(lx) < 2.2 && lz > 70 && lz < 92;
  if (d > 80 && !onDock && P.mode === 'walk') { P.pos.x = W.O.x + lx / d * 80; P.pos.z = W.O.z + lz / d * 80; if (!ISL.told.sea) { ISL.told.sea = true; say(P, '바다는 깊어요! 🌊', 1.4); } }
  if (onDock && P.mode === 'walk' && P.pos.y < W.O.y + 0.4) P.pos.y = W.O.y + 0.4;
  // 주민 부탁
  ISL.reqT -= dt;
  if (ISL.reqT <= 0) { ISL.reqT = ISL.req ? 70 : 40; if (!ISL.req && !ISL.build) islNewRequest(); }
  if (ISL.req && ISL.req.who && Math.random() < dt * 0.3 && ISL.req.who.out) say(ISL.req.who, `❗ ${ICARD[ISL.req.k].icon}`, 1.5);
}

// ---------- 👫 친구랑 같이 ----------
function islNet(d, from) {
  const host = NET.role === 'host';
  if (d.t === 'islReq') { if (host) NET.b.sendAll(JSON.stringify({ t: 'islAll', id: 0, s: save.isl })); return; }
  if (d.t === 'islAll') {
    if (host || !d.s || !Array.isArray(d.s.b)) return;
    ISL.host = d.s; if (!Array.isArray(ISL.host.r)) ISL.host.r = [];
    const was = ISL.shared; ISL.shared = true;
    if (XW.island.built) { islRebuildAll(); if (SPACE.mode === 'island') islEnv(); }
    if (!was && SPACE.mode === 'island') toast('👫 친구(방장)의 섬에 왔어요! 같이 지어요');
    return;
  }
  if (d.t === 'isl') {
    if (host) { d.id = from; NET.b.sendExcept(from, JSON.stringify(d)); }
    if (!host && !ISL.shared) return;      // 아직 방장 섬을 못 받았으면 다음 전체 보내기를 기다려요
    islApply(d, host ? 'host' : 'net');
    const pr = NET.peers.get(d.id);
    if (pr && d.op === 'b' && ICARD[d.b.k] && SPACE.mode === 'island') say(pr, `${ICARD[d.b.k].icon} ${ICARD[d.b.k].name} 뿅!`, 1.4);
  }
}
{
  const _om = onNetMsg;
  onNetMsg = function (d, from, raw) {
    if (d && (d.t === 'isl' || d.t === 'islReq' || d.t === 'islAll')) { islNet(d, from); return; }
    _om(d, from, raw);
    // 친구랑 연결되면 방장 섬을 받아요 / 친구가 나가서 혼자가 되면 내 섬으로
    if (d && d.t === 'welcome') setTimeout(() => netSend({ t: 'islReq', id: NET.myId }), 900);
  };
  const _ns = netStop;
  netStop = function () { _ns(); islUnshare(); };
}
function islUnshare() {
  if (!ISL.shared) return;
  ISL.shared = false; ISL.host = null;
  if (XW.island.built) { islRebuildAll(); if (SPACE.mode === 'island') { islEnv(); toast('🏝️ 다시 내 섬이에요'); } }
}

// ---------- 원래 세계 함수에 이어 붙이기 ----------
{
  const _xe = xwEnter, _xenv = xwEnv, _xi = xwInteract, _xm = xwMini, _xt = xwTick;
  xwEnter = function (mode) {
    if (mode !== 'island') return _xe(mode);
    if (!SPACE.built) buildSpace();
    const W = XW.island;
    if (!W.built) { buildIsland(); W.built = true; islRebuildAll(); }
    setSpaceEnv('island'); moveCompsHere(scene);
  };
  xwEnv = function (mode) { if (mode === 'island') islEnv(); else _xenv(mode); };
  xwInteract = function () { return SPACE.mode === 'island' ? islInteract() : _xi(); };
  xwMini = function (ctx) { if (SPACE.mode === 'island') islMini(ctx); else _xm(ctx); };
  xwTick = function (dt) { _xt(dt); islTick(dt); };
  const _wm = wonMenu;
  wonMenu = function () { const o = _wm(); if (!o.length) return o; o.splice(1, 0, { icon: '🏝️', label: '나만의 도시', sub: islState().b.length ? `건물 ${islState().b.length}개 · 주민 ${islHomes()}명` : '빈 섬에 도시 짓기', fn: islGo }); return o; };
}

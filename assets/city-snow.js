'use strict';
// ===== 꼬마 시티 탐험 (눈꽃별): 하얀 눈이 내리는 별에 동물 친구 넷이 살아요 =====
// 펭귄 토리, 물개 몽이, 토끼 솜이, 부엉이 호호. 집에 들어가면 친구를 만나 같이 놀아요.
// 눈꽃별 땅은 마을에서 아주 높은 곳(SN)에 따로 있어요.
const SN = new THREE.Vector3(0, 40000, 0);
const SNOW = { group: null, doors: [], sled: null, sledSpot: null, lake: { x: 62, z: 30, r: 20 }, hill: { x: 0, z: -110, r: 60, h: 16 },
  flakes: null, anim: [], smoke: [], onIce: false, signs: [] };
const FRIENDS = {
  tori: { name: '토리', animal: '펭귄', icon: '🐧', house: '이글루 집', bg: '#2c6fd6', fg: '#ffffff', wall: '#e3f2ff', floor: 'wood', gift: 'cocoa',
    act: { icon: '💃', label: '토리랑 신나게 춤추기' },
    lines: ['눈썰매 타 봤어? 언덕 위에서 슝~ 🛷', '호수가 꽁꽁 얼어서 미끌미끌해! ⛸️', '난 춤추는 게 제일 좋아! 💃', '우주에서 온 친구는 처음이야! ✨', '코코아 마시면 몸이 따뜻해져 ☕'] },
  mongi: { name: '몽이', animal: '물개', icon: '🦭', house: '등대 집', bg: '#e8384f', fg: '#ffffff', wall: '#dcf6f2', floor: 'wood', gift: 'fish',
    act: { icon: '⚽', label: '몽이랑 공놀이하기' },
    lines: ['난 공놀이 선수야! 코 위에 공을 올릴 수 있어 ⚽', '등대 불빛이 밤에 친구들 길을 밝혀 줘 💡', '얼음 낚시를 했는데 물고기가 웃었어 🐟', '수영은 내가 최고야! 🌊', '배가 고프면 생선 냠냠! 😋'] },
  somi: { name: '솜이', animal: '토끼', icon: '🐰', house: '당근 집', bg: '#ff8a3d', fg: '#ffffff', wall: '#ffe6ef', floor: 'pink', gift: 'cookie',
    act: { icon: '🍪', label: '솜이랑 쿠키 굽기' },
    lines: ['우리 집 지붕은 당근이야! 귀엽지? 🥕', '같이 쿠키 구울래? 🍪', '내 꽃밭엔 눈 속에서도 꽃이 펴 🌸', '친구들이랑 차 마시는 게 행복해 ☕', '깡총깡총! 나랑 뛰기 시합할래? 🐰'] },
  hoho: { name: '호호', animal: '부엉이', icon: '🦉', house: '나무 집', bg: '#6b4bc8', fg: '#fff3b0', wall: '#2e3266', floor: 'wood', gift: 'book',
    act: { icon: '🔭', label: '망원경으로 별 보기' },
    lines: ['밤하늘 별을 세는 게 내 취미예요 ✨', '망원경으로 보면 지구도 보여요 🌍', '책 속엔 재미있는 이야기가 가득해요 📚', '호호호~ 궁금한 건 언제든 물어봐요!', '부엉부엉~ 밤에도 눈이 반짝반짝 👀'] },
};
// 친구네 집 자리 (마을 가운데 광장을 바라봐요)
const PAL_HOMES = { tori: [-26, -12, Math.PI / 2], mongi: [26, -12, -Math.PI / 2], somi: [-26, 12, Math.PI / 2], hoho: [26, 12, -Math.PI / 2] };
const PAD_SPOT = [-44, 34];

// ---------- 땅 ----------
const sstep = t => t * t * (3 - 2 * t);
function snowH(x, z) {
  const d = Math.hypot(x, z);
  let h = (Math.sin(x * 0.03) * Math.cos(z * 0.027) * 1.6 + Math.sin((x + z) * 0.011) * 1.2 + 1.0) * sstep(clamp((d - 55) / 40, 0, 1));
  const H = SNOW.hill, hd = Math.hypot(x - H.x, z - H.z) / H.r;
  if (hd < 1) h += H.h * (0.5 + 0.5 * Math.cos(hd * Math.PI));
  if (d > 250) h += (d - 250) * 0.4 * (0.65 + 0.35 * Math.sin(Math.atan2(z, x) * 7));
  const L = SNOW.lake, ld = Math.hypot(x - L.x, z - L.z);
  if (ld < L.r + 5) h = -0.25 + (h + 0.25) * sstep(clamp((ld - L.r) / 5, 0, 1));
  return h;
}
const snowGround = (x, z) => SN.y + snowH(x - SN.x, z - SN.z);
const snowIce = (x, z) => SPACE.mode === 'snow' && Math.hypot(x - SN.x - SNOW.lake.x, z - SN.z - SNOW.lake.z) < SNOW.lake.r;

// 집 하나를 돌려서 놓을 때 쓰는 도우미 (집 앞쪽이 +z)
function homeT(hx, hz, ry) {
  const c = Math.cos(ry), s = Math.sin(ry), y0 = snowH(hx, hz);
  const at = (x, z) => [hx + x * c + z * s, hz - x * s + z * c];
  return {
    hx, hz, ry, y0, at,
    m(x, y, z, sx = 1, sy = 1, sz = 1, r2 = 0, rx = 0, rz = 0) { const [px, pz] = at(x, z); return M(px, y0 + y, pz, sx, sy, sz, ry + r2, rx, rz); },
    col(x0, x1, z0, z1, h) {
      const pts = [at(x0, z0), at(x1, z0), at(x0, z1), at(x1, z1)];
      SPACE.cols.push({ x0: SN.x + Math.min(...pts.map(p => p[0])), x1: SN.x + Math.max(...pts.map(p => p[0])), z0: SN.z + Math.min(...pts.map(p => p[1])), z1: SN.z + Math.max(...pts.map(p => p[1])), h: SN.y + y0 + h });
    },
  };
}
const TORUS = new THREE.TorusGeometry(0.5, 0.12, 8, 24);
function pine(b, x, z, s, snowy = true) {
  const y = snowH(x, z);
  b.add(G.cyl, M(x, y + 0.7 * s, z, 0.45 * s, 1.4 * s, 0.45 * s), C('#6b4a2a'));
  for (let k = 0; k < 3; k++) {
    const r = (2.4 - k * 0.6) * s, yy = y + (1.3 + k * 1.15) * s;
    b.add(G.cone, M(x, yy + 0.8 * s, z, r * 2, 1.9 * s, r * 2, k), shade('#2f7d4a', 0.85 + k * 0.08));
    if (snowy) b.add(G.cone, M(x, yy + 1.25 * s, z, r * 1.25, 1.0 * s, r * 1.25, k + 0.3), C('#ffffff'));
  }
  SPACE.cols.push({ x0: SN.x + x - 0.4 * s, x1: SN.x + x + 0.4 * s, z0: SN.z + z - 0.4 * s, z1: SN.z + z + 0.4 * s, h: SN.y + y + 6 * s });
}
function snowmanSN(b, x, z, ry, hatCol) {
  const y = snowH(x, z), W = C('#ffffff');
  b.add(G.ball, M(x, y + 0.55, z, 1.2, 1.1, 1.2), W);
  b.add(G.ball, M(x, y + 1.4, z, 0.85, 0.8, 0.85), W);
  b.add(G.ball, M(x, y + 2.05, z, 0.6, 0.58, 0.6), W);
  const f = (dx, dy, dz) => [x + Math.sin(ry) * dz + Math.cos(ry) * dx, y + dy, z + Math.cos(ry) * dz - Math.sin(ry) * dx];
  for (const sx of [-0.11, 0.11]) { const p = f(sx, 2.12, 0.27); b.add(G.ball, M(p[0], p[1], p[2], 0.07, 0.07, 0.05), C('#1b1f2a')); }
  { const p = f(0, 2.02, 0.4); b.add(G.cone, M(p[0], p[1], p[2], 0.09, 0.32, 0.09, ry, Math.PI / 2), C('#ff8a3d')); }
  for (const dy of [1.55, 1.35, 1.15]) { const p = f(0, dy, 0.42); b.add(G.ball, M(p[0], p[1], p[2], 0.07, 0.07, 0.05), C('#1b1f2a')); }
  { const p = f(0, 2.4, 0); b.add(G.cyl, M(p[0], p[1], p[2], 0.42, 0.36, 0.42), C(hatCol)); b.add(G.cyl, M(p[0], p[1] - 0.16, p[2], 0.62, 0.05, 0.62), C(hatCol)); }
  { const p = f(0, 1.75, 0); b.add(G.cyl, M(p[0], p[1], p[2], 0.72, 0.13, 0.72), C('#e8384f')); }
  for (const sx of [-1, 1]) { const p = f(sx * 0.62, 1.55, 0); b.add(G.cyl, M(p[0], p[1], p[2], 0.05, 0.8, 0.05, ry, 0, sx * 1.0), C('#6b4a2a')); }
  SPACE.cols.push({ x0: SN.x + x - 0.55, x1: SN.x + x + 0.55, z0: SN.z + z - 0.55, z1: SN.z + z + 0.55, h: SN.y + y + 2.6 });
}
function lamp(b, gl, x, z) {
  const y = snowH(x, z);
  b.add(G.cyl, M(x, y + 1.5, z, 0.14, 3, 0.14), C('#2d3436'));
  b.add(G.cyl, M(x, y + 3.05, z, 0.5, 0.1, 0.5), C('#2d3436'));
  gl.add(G.ball, M(x, y + 3.3, z, 0.42, 0.42, 0.42), C('#fff2b3'));
  b.add(G.cone, M(x, y + 3.62, z, 0.55, 0.26, 0.55), C('#ffffff'));
}
function signPost(b, x, z, ry, text, bg, fg) {
  const y = snowH(x, z), c = Math.cos(ry), s = Math.sin(ry);
  for (const o of [-1.3, 1.3]) b.add(G.box, M(x + o * c, y + 1.1, z - o * s, 0.14, 2.2, 0.14), C('#6b4a2a'));
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.12), signMat(text, bg, fg));
  sg.position.set(x + s * 0.09, y + 2.0, z + c * 0.09); sg.rotation.y = ry;
  SNOW.group.add(sg);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.12), signMat(text, bg, fg));
  back.position.set(x - s * 0.09, y + 2.0, z - c * 0.09); back.rotation.y = ry + Math.PI;
  SNOW.group.add(back);
}

// ---------- 친구네 집 (밖) ----------
function homeIgloo(b, gl, T) {
  const ice = C('#eef7ff'), line = C('#bcd8f0');
  b.add(G.ball, T.m(0, 0, 0, 9, 7.2, 9), ice);
  for (const y of [1.1, 2.2, 3.0]) { const r = 4.5 * Math.sqrt(1 - Math.pow(y / 3.6, 2)); b.add(G.cyl, T.m(0, y, 0, r * 2 + 0.06, 0.08, r * 2 + 0.06), line); }
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; b.add(G.box, T.m(Math.sin(a) * 4.42, 0.55, Math.cos(a) * 4.42, 0.08, 1.1, 0.4, a), line); }
  // 앞 굴
  b.add(G.cyl, T.m(0, 0, 4.3, 3.8, 2.4, 3.2, 0, Math.PI / 2), ice);
  b.add(G.cyl, T.m(0, 0, 4.3, 3.9, 0.1, 3.3, 0, Math.PI / 2), line);
  b.add(G.box, T.m(0, 1.0, 5.86, 1.3, 2.0, 0.1), C('#e8384f'));
  b.add(G.ball, T.m(0.42, 1.0, 5.93, 0.12, 0.12, 0.06), C('#ffd23f'));
  b.add(G.cyl, T.m(0, 2.0, 5.88, 1.3, 0.1, 0.12, 0, Math.PI / 2), C('#e8384f'));
  // 동그란 창문과 굴뚝
  for (const sx of [-1, 1]) { gl.add(G.cyl, T.m(sx * 3.3, 2.0, 2.6, 1.0, 0.1, 1.0, sx * 0.9, Math.PI / 2), C('#ffe9a8')); b.add(G.cyl, T.m(sx * 3.32, 2.0, 2.62, 1.2, 0.08, 1.2, sx * 0.9, Math.PI / 2), C('#7fb3e0')); }
  b.add(G.cyl, T.m(1.6, 3.6, -1.0, 0.7, 1.6, 0.7), C('#8a92a3'));
  b.add(G.cyl, T.m(1.6, 4.45, -1.0, 0.9, 0.2, 0.9), C('#5b6474'));
  // 눈썰매와 깃발
  b.add(G.box, T.m(-2.6, 0.25, 5.2, 0.9, 0.1, 1.8, 0.3), C('#ff8a3d'));
  b.add(G.cyl, T.m(2.4, 1.2, 5.6, 0.07, 2.4, 0.07), C('#c9cfda'));
  b.add(G.box, T.m(2.75, 2.15, 5.6, 0.7, 0.45, 0.04), C('#3d9bff'));
  T.col(-3.6, 3.6, -3.6, 3.6, 4); T.col(-1.9, 1.9, 3.4, 5.9, 2.4);
  const [sx, sz] = T.at(1.6, -1.0); SNOW.smoke.push({ x: SN.x + sx, y: SN.y + T.y0 + 4.7, z: SN.z + sz });
  return 5.9;
}
function homeLighthouse(b, gl, T) {
  // 빨강·하양 줄무늬 등대
  for (let k = 0; k < 6; k++) { const r = 2.6 - k * 0.12; b.add(G.cyl, T.m(0, 0.75 + k * 1.5, -1, r * 2, 1.5, r * 2), C(k % 2 ? '#ffffff' : '#e8384f')); }
  b.add(G.cyl, T.m(0, 9.1, -1, 4.4, 0.25, 4.4), C('#2d3436'));
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; b.add(G.box, T.m(Math.sin(a) * 2.1, 9.6, -1 + Math.cos(a) * 2.1, 0.06, 0.8, 0.06), C('#2d3436')); }
  gl.add(G.cyl, T.m(0, 10.1, -1, 2.2, 1.6, 2.2), C('#fff3b0'));
  b.add(G.cone, T.m(0, 11.6, -1, 3.0, 1.5, 3.0), C('#e8384f'));
  b.add(G.ball, T.m(0, 12.45, -1, 0.35, 0.35, 0.35), C('#ffd23f'));
  for (let k = 0; k < 3; k++) gl.add(G.cyl, T.m(0, 3.3 + k * 2.4, 1.36 - k * 0.12, 0.7, 0.08, 0.7, 0, Math.PI / 2), C('#bfefff'));
  // 앞 오두막
  b.add(G.box, T.m(0, 1.5, 1.7, 5.0, 3.0, 3.2), C('#3d8bd9'));
  b.add(G.box, T.m(0, 3.15, 1.7, 5.4, 0.3, 3.6), C('#ffffff'));
  b.add(G.box, T.m(0, 1.05, 3.31, 1.3, 2.1, 0.08), C('#ffd23f'));
  b.add(G.ball, T.m(0.42, 1.05, 3.37, 0.12, 0.12, 0.06), C('#2d3436'));
  for (const sx of [-1.7, 1.7]) { gl.add(G.cyl, T.m(sx, 1.8, 3.32, 0.8, 0.06, 0.8, 0, Math.PI / 2), C('#bfefff')); b.add(G.cyl, T.m(sx, 1.8, 3.31, 0.98, 0.04, 0.98, 0, Math.PI / 2), C('#ffffff')); }
  b.add(TORUS, T.m(-1.7, 2.8, 3.35, 0.9, 0.9, 0.9, 0, 0), C('#ff6b3d'));
  // 닻
  b.add(G.box, T.m(2.0, 0.5, 4.2, 0.12, 1.0, 0.12), C('#5b6474')); b.add(G.box, T.m(2.0, 0.12, 4.2, 0.8, 0.1, 0.12), C('#5b6474'));
  T.col(-2.7, 2.7, -3.7, 3.3, 12);
  // 빙글빙글 도는 불빛
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.6, 16, 16, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6c4', transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  beam.geometry.translate(0, -8, 0); beam.geometry.rotateZ(Math.PI / 2);
  const [bx, bz] = T.at(0, -1); beam.position.set(bx, T.y0 + 10.1, bz); SNOW.group.add(beam);
  SNOW.anim.push(dt => { beam.rotation.y += dt * 0.9; });
  return 3.3;
}
function homeCarrot(b, gl, T) {
  b.add(G.cyl, T.m(0, 1.6, 0, 7.2, 3.2, 7.2), C('#fff4e0'));
  b.add(G.cyl, T.m(0, 0.15, 0, 7.4, 0.3, 7.4), C('#e8c9a8'));
  // 당근 지붕
  b.add(G.cone, T.m(0, 6.0, 0, 8.6, 5.6, 8.6), C('#ff8a3d'));
  for (let k = 0; k < 4; k++) { const y = 4.0 + k * 1.2, r = 4.3 * (1 - (y - 3.2) / 5.6); b.add(G.cyl, T.m(0, y, 0, r * 2 + 0.08, 0.1, r * 2 + 0.08, k), C('#e86a1f')); }
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; b.add(G.ball, T.m(Math.sin(a) * 0.35, 9.4, Math.cos(a) * 0.35, 0.5, 1.9, 0.25, a, Math.sin(a) * 0.4, Math.cos(a) * 0.4), C(k % 2 ? '#34c759' : '#2ea84d')); }
  // 분홍 둥근 문과 창문
  b.add(G.box, T.m(0, 1.0, 3.62, 1.3, 2.0, 0.1), C('#ff8fb8'));
  b.add(G.cyl, T.m(0, 2.0, 3.62, 1.3, 0.1, 0.4, 0, Math.PI / 2), C('#ff8fb8'));
  b.add(G.ball, T.m(0.4, 1.0, 3.7, 0.12, 0.12, 0.06), C('#ffd23f'));
  for (const sx of [-1, 1]) {
    gl.add(G.box, T.m(sx * 2.2, 1.9, 2.95, 1.0, 0.9, 0.06, sx * 0.62), C('#fff3c4'));
    b.add(G.box, T.m(sx * 2.25, 1.35, 3.0, 1.2, 0.3, 0.4, sx * 0.62), C('#c0834a'));
    for (let k = 0; k < 3; k++) b.add(G.ball, T.m(sx * 2.25 + (k - 1) * 0.3 * Math.cos(sx * 0.62), 1.6, 3.0 - (k - 1) * 0.3 * Math.sin(sx * 0.62), 0.24, 0.24, 0.24), C(['#ff6fae', '#ffd23f', '#ffffff'][k]));
  }
  // 눈 속 당근밭과 울타리
  for (let i = 0; i < 6; i++) {
    const x = -3 + (i % 3) * 1.1, z = 5.2 + Math.floor(i / 3) * 0.9;
    b.add(G.cone, T.m(x + 6, 0.08, z - 3, 0.22, 0.3, 0.22, 0, Math.PI), C('#ff8a3d'));
    b.add(G.ball, T.m(x + 6, 0.32, z - 3, 0.12, 0.4, 0.12), C('#34c759'));
  }
  for (let k = 0; k < 7; k++) b.add(G.box, T.m(2.0 + k * 0.6, 0.45, 4.2, 0.12, 0.9, 0.12), C('#ffffff'));
  b.add(G.box, T.m(3.8, 0.6, 4.2, 3.7, 0.1, 0.06), C('#ffffff'));
  T.col(-3.3, 3.3, -3.3, 3.3, 9);
  const [sx, sz] = T.at(-1.8, -1.2); SNOW.smoke.push({ x: SN.x + sx, y: SN.y + T.y0 + 7.0, z: SN.z + sz });
  b.add(G.cyl, T.m(-1.8, 6.4, -1.2, 0.5, 1.4, 0.5), C('#c0834a'));
  return 3.7;
}
function homeTree(b, gl, T) {
  const bark = '#7a5232';
  b.add(G.cyl, T.m(0, 4.5, 0, 6.0, 9, 6.0), C(bark));
  b.add(G.cyl, T.m(0, 0.4, 0, 7.4, 0.8, 7.4), shade(bark, 0.85));
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; b.add(G.box, T.m(Math.sin(a) * 2.98, 4.5, Math.cos(a) * 2.98, 0.14, 8.6, 0.2, a), shade(bark, 0.75)); }
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + 0.3; b.add(G.box, T.m(Math.sin(a) * 3.4, 0.35, Math.cos(a) * 3.4, 0.7, 0.5, 2.2, a), shade(bark, 0.8)); }
  // 잎과 눈
  for (const [x, y, z, s] of [[0, 11.2, 0, 7.6], [-3, 10, 1.5, 5], [3, 10.2, -1.2, 5.2], [0.5, 13.2, -0.8, 5], [-2, 12.4, -2.4, 4.4], [2.4, 12, 2.2, 4.4]]) {
    b.add(G.ball, T.m(x, y, z, s, s * 0.78, s), C('#2f8a4a'));
    b.add(G.ball, T.m(x, y + s * 0.22, z, s * 0.86, s * 0.5, s * 0.86), C('#ffffff'));
  }
  // 문, 둥근 창, 발코니, 망원경
  b.add(G.box, T.m(0, 1.15, 3.0, 1.4, 2.3, 0.12), C('#4b2e83'));
  b.add(G.cyl, T.m(0, 2.3, 3.0, 1.4, 0.12, 0.5, 0, Math.PI / 2), C('#4b2e83'));
  b.add(G.ball, T.m(0.45, 1.1, 3.08, 0.12, 0.12, 0.06), C('#ffd23f'));
  gl.add(G.cyl, T.m(-1.6, 4.4, 2.6, 1.0, 0.08, 1.0, -0.55, Math.PI / 2), C('#ffe9a8'));
  gl.add(G.cyl, T.m(1.4, 6.6, 2.7, 0.9, 0.08, 0.9, 0.5, Math.PI / 2), C('#ffe9a8'));
  b.add(G.cyl, T.m(0, 7.6, 0, 8.4, 0.25, 8.4), C('#a8754a'));
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; b.add(G.box, T.m(Math.sin(a) * 4.1, 8.1, Math.cos(a) * 4.1, 0.08, 0.8, 0.08), C('#6b4a2a')); }
  b.add(G.cyl, T.m(0, 8.5, 0, 8.2, 0.08, 8.2), C('#6b4a2a'));
  b.add(G.cyl, T.m(2.6, 8.7, 2.0, 0.5, 2.2, 0.5, 0, -0.7), C('#d4af37'));
  b.add(G.cyl, T.m(2.6, 8.0, 2.0, 0.08, 0.9, 0.08), C('#2d3436'));
  // 그네
  for (const sx of [-0.5, 0.5]) b.add(G.box, T.m(-3.8 + sx, 6.4, 1.5, 0.04, 4.6, 0.04), C('#c9cfda'));
  b.add(G.box, T.m(-3.8, 4.1, 1.5, 1.3, 0.1, 0.5), C('#ff6fae'));
  b.add(G.box, T.m(-3.4, 8.7, 1.5, 2.2, 0.35, 0.35, 0, 0, 0.2), C(bark));
  T.col(-2.7, 2.7, -2.7, 2.7, 14);
  return 3.0;
}

// ---------- 동물 친구 (몸은 하나로 합치고 팔만 따로 움직여요) ----------
const ANI = {};
function eyePair(b, y, z, sp, s = 1) {
  for (const sx of [-1, 1]) {
    b.add(G.ball, M(sx * sp, y, z, 0.17 * s, 0.2 * s, 0.08), C('#ffffff'));
    b.add(G.ball, M(sx * sp, y - 0.01, z + 0.035, 0.11 * s, 0.13 * s, 0.06), C('#1b1f2a'));
    b.add(G.ball, M(sx * sp + 0.025 * s, y + 0.035 * s, z + 0.07, 0.04 * s, 0.04 * s, 0.03), C('#ffffff'));
  }
}
const cheeks = (b, y, z, sp) => { for (const sx of [-1, 1]) b.add(G.ball, M(sx * sp, y, z, 0.12, 0.07, 0.04), C('#ffa3b8')); };
function animalGeo(kind) {
  if (ANI[kind]) return ANI[kind];
  const b = new Batch(), arm = new Batch();
  let armX = 0.42, armY = 0.85;
  if (kind === 'tori') {
    const N = C('#2c3e6b'), Wt = C('#ffffff'), O = C('#ff9f1c');
    b.add(G.ball, M(0, 0.56, 0, 0.92, 1.02, 0.82), N);
    b.add(G.ball, M(0, 0.5, 0.13, 0.7, 0.82, 0.62), Wt);
    b.add(G.ball, M(0, 1.16, 0, 0.8, 0.74, 0.74), N);
    b.add(G.ball, M(0, 1.12, 0.12, 0.64, 0.54, 0.54), Wt);
    eyePair(b, 1.19, 0.37, 0.14);
    cheeks(b, 1.05, 0.35, 0.23);
    b.add(G.cone, M(0, 1.07, 0.44, 0.16, 0.2, 0.1, 0, Math.PI / 2), O);
    for (const sx of [-1, 1]) b.add(G.ball, M(sx * 0.17, 0.05, 0.2, 0.24, 0.09, 0.34), O);
    b.add(G.ball, M(0, 1.42, -0.01, 0.76, 0.46, 0.72), C('#e8384f'));
    b.add(G.cyl, M(0, 1.36, 0, 0.8, 0.1, 0.76), Wt);
    b.add(G.ball, M(0, 1.68, -0.02, 0.22, 0.22, 0.22), Wt);
    b.add(G.cyl, M(0, 0.86, 0, 0.76, 0.12, 0.68), C('#34c759'));
    b.add(G.box, M(0.18, 0.7, 0.33, 0.13, 0.32, 0.05), C('#34c759'));
    b.add(G.box, M(0.18, 0.6, 0.34, 0.135, 0.05, 0.055), Wt);
    arm.add(G.ball, M(0, -0.25, 0, 0.15, 0.52, 0.28), N);
  } else if (kind === 'mongi') {
    const Bd = C('#93a9bf'), L = C('#e2ebf3'), Dk = C('#7b91a8');
    b.add(G.ball, M(0, 0.52, -0.05, 0.98, 1.08, 0.95), Bd);
    b.add(G.ball, M(0, 0.46, 0.14, 0.72, 0.82, 0.7), L);
    for (const sx of [-1, 1]) b.add(G.ball, M(sx * 0.22, 0.07, -0.48, 0.32, 0.09, 0.48, sx * 0.5), Dk);
    b.add(G.ball, M(0, 1.12, 0.02, 0.82, 0.74, 0.76), Bd);
    eyePair(b, 1.22, 0.34, 0.16);
    for (const sx of [-1, 1]) b.add(G.ball, M(sx * 0.085, 1.02, 0.34, 0.21, 0.17, 0.17), C('#ffffff'));
    b.add(G.ball, M(0, 1.1, 0.42, 0.13, 0.09, 0.09), C('#1b1f2a'));
    for (const sx of [-1, 1]) for (const dy of [-0.03, 0.03]) b.add(G.box, M(sx * 0.27, 1.02 + dy, 0.37, 0.24, 0.012, 0.012, 0, 0, sx * dy * 4), C('#5b6474'));
    cheeks(b, 1.0, 0.33, 0.27);
    b.add(G.cyl, M(0, 1.5, 0, 0.58, 0.24, 0.58), C('#ffd23f'));
    b.add(G.cyl, M(0, 1.41, 0, 0.9, 0.04, 0.9), C('#ffd23f'));
    b.add(G.cyl, M(0, 1.5, 0, 0.6, 0.07, 0.6), C('#3d8bd9'));
    arm.add(G.ball, M(0, -0.2, 0.05, 0.19, 0.46, 0.32), Dk);
    armX = 0.46; armY = 0.75;
  } else if (kind === 'somi') {
    const Wt = C('#fffaf5'), Pk = C('#ffb3c7');
    b.add(G.ball, M(0, 0.5, 0, 0.76, 0.86, 0.7), Wt);
    b.add(G.box, M(0, 0.45, 0.32, 0.5, 0.52, 0.05), C('#ff8fb8'));
    b.add(G.box, M(0, 0.3, 0.35, 0.36, 0.14, 0.02), C('#ffffff'));
    for (const sx of [-1, 1]) b.add(G.box, M(sx * 0.2, 0.8, 0.27, 0.06, 0.3, 0.04, 0, -0.3), C('#ff8fb8'));
    b.add(G.ball, M(0, 1.1, 0, 0.8, 0.72, 0.72), Wt);
    for (const sx of [-1, 1]) {
      b.add(G.ball, M(sx * 0.15, 1.68, -0.02, 0.19, 0.66, 0.15, 0, 0, -sx * 0.16), Wt);
      b.add(G.ball, M(sx * 0.15, 1.68, 0.04, 0.1, 0.5, 0.06, 0, 0, -sx * 0.16), Pk);
    }
    b.add(G.ball, M(0.27, 1.55, 0.1, 0.2, 0.2, 0.1), C('#ff6fae'));
    b.add(G.ball, M(0.27, 1.55, 0.15, 0.09, 0.09, 0.06), C('#ffd23f'));
    eyePair(b, 1.14, 0.33, 0.15);
    b.add(G.ball, M(0, 1.04, 0.37, 0.09, 0.07, 0.06), Pk);
    b.add(G.box, M(0, 0.95, 0.35, 0.09, 0.08, 0.02), C('#ffffff'));
    cheeks(b, 1.0, 0.31, 0.23);
    for (const sx of [-1, 1]) b.add(G.ball, M(sx * 0.17, 0.06, 0.14, 0.25, 0.11, 0.4), Wt);
    b.add(G.ball, M(0, 0.35, -0.37, 0.27, 0.27, 0.27), Wt);
    arm.add(G.ball, M(0, -0.18, 0, 0.17, 0.42, 0.17), Wt);
    armX = 0.36; armY = 0.76;
  } else {
    const Br = C('#a8754a'), Cr = C('#f3e2c4'), Dk = C('#8a5a33'), Go = C('#d4af37');
    b.add(G.ball, M(0, 0.64, 0, 1.02, 1.18, 0.92), Br);
    b.add(G.ball, M(0, 0.5, 0.16, 0.72, 0.76, 0.62), Cr);
    for (let k = 0; k < 6; k++) b.add(G.box, M(((k % 3) - 1) * 0.16, 0.38 + Math.floor(k / 3) * 0.18, 0.47, 0.08, 0.025, 0.02, 0, 0, k % 2 ? 0.5 : -0.5), Dk);
    for (const sx of [-1, 1]) b.add(G.ball, M(sx * 0.18, 1.0, 0.3, 0.38, 0.38, 0.14), Cr);
    eyePair(b, 1.0, 0.37, 0.18, 1.35);
    for (const sx of [-1, 1]) b.add(TORUS, M(sx * 0.18, 1.0, 0.43, 0.32, 0.32, 0.32), Go);
    b.add(G.box, M(0, 1.03, 0.43, 0.1, 0.03, 0.02), Go);
    b.add(G.cone, M(0, 0.86, 0.43, 0.1, 0.16, 0.08, 0, Math.PI), C('#ff9f1c'));
    for (const sx of [-1, 1]) b.add(G.cone, M(sx * 0.32, 1.28, 0, 0.18, 0.34, 0.12, 0, 0, -sx * 0.4), Br);
    for (const sx of [-1, 1]) b.add(G.ball, M(sx * 0.15, 0.05, 0.18, 0.18, 0.08, 0.22), C('#ff9f1c'));
    for (const sx of [-1, 1]) b.add(G.cone, M(sx * 0.1, 0.72, 0.43, 0.14, 0.18, 0.08, 0, 0, sx * Math.PI / 2), C('#a66bff'));
    arm.add(G.ball, M(0, -0.26, 0, 0.17, 0.62, 0.44), Dk);
    armX = 0.5; armY = 0.88;
  }
  return ANI[kind] = { body: b.build(), arm: arm.build(), armX, armY };
}
function makeAnimal(kind) {
  const geo = animalGeo(kind), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const bm = new THREE.Mesh(geo.body, solidMat); bm.castShadow = true; body.add(bm);
  const arms = [-1, 1].map(sx => { const p = new THREE.Group(); p.position.set(sx * geo.armX, geo.armY, 0); const m = new THREE.Mesh(geo.arm, solidMat); m.castShadow = true; p.add(m); body.add(p); return p; });
  return { kind, g, body, armL: arms[0], armR: arms[1], pos: g.position, t: Math.random() * 6, act: 'idle', actT: 0, heading: 0 };
}
function animalTick(a, dt) {
  a.t += dt;
  if (a.actT > 0) { a.actT -= dt; if (a.actT <= 0) a.act = 'idle'; }
  const t = a.t, B = a.body;
  B.position.y = 0; B.rotation.set(0, 0, 0);
  a.armL.rotation.set(0, 0, 0); a.armR.rotation.set(0, 0, 0);
  if (a.act === 'dance') {
    B.position.y = Math.abs(Math.sin(t * 7)) * 0.3; B.rotation.y = Math.sin(t * 3.5) * 1.1; B.rotation.z = Math.sin(t * 7) * 0.15;
    a.armL.rotation.z = -2.2 - Math.sin(t * 14) * 0.5; a.armR.rotation.z = 2.2 + Math.sin(t * 14) * 0.5;
  } else if (a.act === 'happy') {
    B.position.y = Math.abs(Math.sin(t * 9)) * 0.35;
    a.armL.rotation.z = -2.5; a.armR.rotation.z = 2.5;
  } else if (a.act === 'wave') {
    B.rotation.z = Math.sin(t * 3) * 0.05;
    a.armR.rotation.z = 2.4 + Math.sin(t * 12) * 0.45;
  } else if (a.act === 'ball') {
    B.rotation.x = -0.25; B.position.y = Math.abs(Math.sin(t * 5)) * 0.06;
    a.armL.rotation.z = -0.9 - Math.sin(t * 10) * 0.3; a.armR.rotation.z = 0.9 + Math.sin(t * 10) * 0.3;
  } else if (a.act === 'busy') {
    B.rotation.z = Math.sin(t * 8) * 0.08; a.armL.rotation.x = -1.2 + Math.sin(t * 10) * 0.4; a.armR.rotation.x = -1.2 - Math.sin(t * 10) * 0.4;
  } else {
    B.position.y = Math.abs(Math.sin(t * 2)) * 0.03; B.rotation.z = Math.sin(t * 1.5) * 0.05;
    a.armL.rotation.z = -0.12 - Math.sin(t * 2) * 0.08; a.armR.rotation.z = 0.12 + Math.sin(t * 2) * 0.08;
  }
}

// ---------- 눈꽃별 만들기 ----------
function snowPlanetMesh(R) {
  const tex = planetTex(512, 256, g => {
    const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#cfe9ff'); gr.addColorStop(1, '#ffffff');
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    const r = srand(13);
    for (let i = 0; i < 30; i++) blob(g, r() * 512, 30 + r() * 200, 20 + r() * 50, 6 + r() * 14, `rgba(${120 + r() * 60 | 0},${180 + r() * 50 | 0},255,0.35)`, 512);
    for (let i = 0; i < 120; i++) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(r() * 512, r() * 256, 1 + r() * 2, 0, 7); g.fill(); }
  });
  const g = new THREE.Group();
  g.add(new THREE.Mesh(SPH, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: '#3a5a80', emissiveIntensity: 0.25 })));
  const at = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.28, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  at.scale.setScalar(1.1); g.add(at);
  g.scale.setScalar(R);
  SPACE.anim.push(dt => { g.children[0].rotation.y += dt * 0.012; });
  return g;
}
function buildSnow() {
  const Sg = SPACE.snow = SNOW.group = new THREE.Group(); Sg.position.copy(SN); Sg.visible = false; scene.add(Sg);
  // 땅
  const tg = new THREE.PlaneGeometry(800, 800, 160, 160).rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, cols = new Float32Array(tp.count * 3);
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i), h = snowH(x, z);
    tp.setY(i, h);
    const rock = h > 22 ? clamp((h - 22) / 30, 0, 0.5) : 0, n = (Math.random() - 0.5) * 0.03;
    cols[i * 3] = 0.94 - rock * 0.4 + n; cols[i * 3 + 1] = 0.97 - rock * 0.3 + n; cols[i * 3 + 2] = 1.0 - rock * 0.15 + n;
  }
  tg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  tg.computeVertexNormals();
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }));
  terrain.receiveShadow = true; Sg.add(terrain);
  // 꽁꽁 언 호수
  const L = SNOW.lake;
  const ice = new THREE.Mesh(new THREE.CircleGeometry(L.r + 0.6, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#b9e6ff', roughness: 0.12, metalness: 0.25 }));
  ice.position.set(L.x, -0.2, L.z); ice.receiveShadow = true; Sg.add(ice);
  const b = new Batch(), gl = new Batch();
  for (let k = 0; k < 9; k++) { const a = k * 0.7, r = 4 + k * 1.7; b.add(G.box, M(L.x + Math.cos(a) * r, -0.17, L.z + Math.sin(a) * r, 2.6, 0.01, 0.05, a + 0.6), C('#e8f7ff')); }
  // 광장과 길
  b.add(G.cyl, M(0, 0.02, 0, 28, 0.06, 28), C('#cdd6e2'));
  b.add(G.cyl, M(0, 0.03, 0, 24, 0.06, 24), C('#e3e9f1'));
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; b.add(G.box, M(Math.cos(a) * 13, 0.07, Math.sin(a) * 13, 0.12, 0.04, 1.6, -a), C('#b7c2d0')); }
  for (const [x0, x1, z] of [[-20.1, -7.2, -12], [7.2, 22.7, -12], [-22.3, -7.2, 12], [7.2, 23, 12], [-38, 1.2, 30]]) b.add(G.box, M((x0 + x1) / 2, 0.05, z, Math.abs(x1 - x0), 0.06, 2.4), C('#d8c7ad'));
  b.add(G.box, M(0, 0.05, 22, 2.4, 0.06, 16), C('#d8c7ad'));
  b.add(G.box, M(0, 0.05, -32, 2.4, 0.06, 36), C('#d8c7ad'));
  // 가운데 반짝 트리
  b.add(G.cyl, M(0, 0.8, 0, 0.9, 1.6, 0.9), C('#6b4a2a'));
  for (let k = 0; k < 4; k++) { const r = 4.6 - k * 1.05, y = 1.4 + k * 2.0; b.add(G.cone, M(0, y + 1.3, 0, r * 2, 3.0, r * 2, k * 0.4), shade('#2f7d4a', 0.9 + k * 0.06)); b.add(G.cone, M(0, y + 2.1, 0, r * 1.2, 1.4, r * 1.2, k), C('#ffffff')); }
  const orn = ['#ff4f6d', '#ffd23f', '#5fc3ff', '#b98cff', '#7dff9a'], rr = srand(3);
  for (let i = 0; i < 46; i++) { const y = 1.8 + rr() * 7.6, r = (4.6 - (y - 1.4) / 2 * 1.05) * 0.88, a = rr() * Math.PI * 2; gl.add(G.ball, M(Math.cos(a) * r, y, Math.sin(a) * r, 0.34, 0.34, 0.34), C(orn[i % 5])); }
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), new THREE.MeshBasicMaterial({ color: '#ffe066', fog: false }));
  star.position.set(0, 11.4, 0); star.scale.set(1, 1.2, 0.5); Sg.add(star);
  SNOW.anim.push(dt => { star.rotation.y += dt * 1.2; });
  SPACE.cols.push({ x0: SN.x - 2.2, x1: SN.x + 2.2, z0: SN.z - 2.2, z1: SN.z + 2.2, h: SN.y + 11 });
  // 의자와 가로등
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 9, z = Math.sin(a) * 9;
    b.add(G.box, M(x, 0.45, z, 2.2, 0.12, 0.6, -a + Math.PI / 2), C('#c0834a'));
    b.add(G.box, M(x + Math.cos(a) * 0.28, 0.8, z + Math.sin(a) * 0.28, 2.2, 0.5, 0.1, -a + Math.PI / 2), C('#c0834a'));
    b.add(G.box, M(x, 0.22, z, 1.8, 0.44, 0.12, -a + Math.PI / 2), C('#2d3436'));
  }
  for (const [x, z] of [[-14, -14.2], [14, -14.2], [-14, 14.2], [14, 14.2], [-30, 32.5], [-20, 32.5], [2.5, -24], [2.5, -40], [2.5, 22]]) lamp(b, gl, x, z);
  snowmanSN(b, 11, 0, 1.2, '#2d3436'); snowmanSN(b, -11, 0, -1.2, '#3d9bff'); snowmanSN(b, 46, 6, -0.9, '#e8384f'); snowmanSN(b, -6, -48, 0.3, '#34c759');
  // 친구네 집
  SNOW.doors = [];
  const builders = { tori: homeIgloo, mongi: homeLighthouse, somi: homeCarrot, hoho: homeTree };
  for (const k in PAL_HOMES) {
    const [hx, hz, ry] = PAL_HOMES[k], T = homeT(hx, hz, ry), f = FRIENDS[k];
    const front = builders[k](b, gl, T);
    const [dx, dz] = T.at(0, front + 1.3);
    SNOW.doors.push({ friend: k, kind: 'friend', x: SN.x + dx, z: SN.z + dz, y: SN.y + T.y0, ry, fx: hx, fz: hz });
    const [sx, sz] = T.at(3.6, front + 1.8);
    signPost(b, sx, sz, ry, `${f.icon} ${f.name}네 집`, f.bg, f.fg);
    // 우체통
    const [mx, mz] = T.at(-2.6, front + 1.6);
    b.add(G.cyl, M(mx, 0.6, mz, 0.12, 1.2, 0.12), C('#6b4a2a'));
    b.add(G.box, M(mx, 1.35, mz, 0.5, 0.4, 0.7, ry), C(f.bg));
  }
  // 안내판
  signPost(b, -34, 26, Math.PI / 2, '❄️ 눈꽃 마을', '#5fb2f2', '#ffffff');
  signPost(b, 5, -46, 0, '🛷 눈썰매장', '#ff6b3d', '#ffffff');
  signPost(b, 42, 18, -Math.PI / 2 - 0.4, '⛸️ 꽁꽁 호수', '#3d8bd9', '#ffffff');
  // 눈썰매장 꼭대기
  const H = SNOW.hill, ty = snowH(0, -104);
  SNOW.sledSpot = { x: SN.x, z: SN.z - 102, y: SN.y + ty };
  for (let k = 0; k < 3; k++) b.add(G.box, M(3.2, ty + 0.2 + k * 0.22, -105, 1.0, 0.12, 1.9, 0.1 * k), C(['#e8384f', '#3d9bff', '#ffd23f'][k]));
  signPost(b, -4.2, -101, 0, '🛷 여기서 출발!', '#ff6b3d', '#ffffff');
  // 우주선 발사대
  const [px, pz] = PAD_SPOT;
  SPACE.pads.snow = makePad(Sg, b, px, snowH(px, pz) + 0.2, pz, SN, SPACE.cols);
  // 소나무 숲
  const r = srand(41);
  let placed = 0;
  for (let i = 0; i < 400 && placed < 95; i++) {
    const a = r() * Math.PI * 2, d = 44 + r() * 200, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.hypot(x - L.x, z - L.z) < L.r + 7) continue;
    if (Math.abs(x) < 9 && z < -20 && z > -170) continue;
    if (z > 25 && z < 37 && x > -42 && x < 3) continue;
    if (Math.hypot(x - px, z - pz) < 14 || Math.hypot(x + 34, z - 26) < 5 || Math.hypot(x, z - 34) < 8) continue;
    if (Object.values(PAL_HOMES).some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 10)) continue;
    pine(b, x, z, 0.8 + r() * 0.7); placed++;
  }
  for (const [x, z] of [[-34, -20], [-37, 0], [-35, 20], [34, -20], [37, 0], [35, 21], [-14, -28], [14, -28], [16, 38], [-12, 40]]) pine(b, x, z, 0.75 + r() * 0.3);
  const solid = new THREE.Mesh(b.build(), solidMat); solid.castShadow = true; solid.receiveShadow = true; Sg.add(solid);
  Sg.add(new THREE.Mesh(gl.build(), glowMat));
  // 눈썰매 (탈 때만 보여요)
  const sb = new Batch();
  sb.add(G.box, M(0, 0.18, 0, 0.9, 0.12, 1.7), C('#e8384f'));
  sb.add(G.box, M(0, 0.4, -0.78, 0.9, 0.36, 0.1), C('#e8384f'));
  for (const sx of [-0.38, 0.38]) { sb.add(G.box, M(sx, 0.04, 0, 0.06, 0.06, 1.9), C('#c9cfda')); sb.add(G.cyl, M(sx, 0.1, 0.92, 0.06, 0.24, 0.06, 0, 0.6), C('#c9cfda')); }
  SNOW.sled = new THREE.Mesh(sb.build(), solidMat); SNOW.sled.visible = false; SNOW.sled.castShadow = true; scene.add(SNOW.sled);
  // 내리는 눈
  const n = 900, fp = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { fp[i * 3] = rand(-40, 40); fp[i * 3 + 1] = rand(-5, 35); fp[i * 3 + 2] = rand(-40, 40); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3).setUsage(THREE.DynamicDrawUsage));
  SNOW.flakes = new THREE.Points(fg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.32, map: TEX.spark, transparent: true, depthWrite: false, opacity: 0.95 }));
  SNOW.flakes.frustumCulled = false; SNOW.flakes.visible = false; scene.add(SNOW.flakes);
}

// ---------- 오가기 ----------
function goSnow() {
  travel('❄️ 눈꽃별에 도착!', () => {
    setSpaceEnv('snow');
    moveCompsHere(scene);
    P.pos.set(SN.x, snowGround(SN.x, SN.z + 32) + 30, SN.z + 32); P.vel.set(0, -6, 0);
    cam.tDist = 13; cam.pitch = 0.3; cam.yaw = 0; P.heading = Math.PI; cam.lastDrag = time;
    toast('❄️ 눈꽃별에 왔어요! 동물 친구들이 사는 마을이에요. 변신을 풀고 친구네 집에 놀러 가요');
  });
}
function snowInteract() {
  for (const d of SNOW.doors) {
    if (Math.abs(d.y - P.pos.y) < 1.6 && Math.hypot(d.x - P.pos.x, d.z - P.pos.z) < 2.0) {
      const f = FRIENDS[d.friend];
      return { type: 'door', dr: d, icon: f.icon, label: `${f.name}네 집 들어가기` };
    }
  }
  const s = SNOW.sledSpot;
  if (s && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 3) return { type: 'sled', icon: '🛷', label: '눈썰매 타기' };
  return null;
}
function startSled() {
  const s = SNOW.sledSpot;
  P.mode = 'sled'; P.sled = { v: 1.5, t: 0 };
  P.pos.set(s.x, snowGround(s.x, s.z - 2) + 0.15, s.z - 2); P.heading = 0; P.vel.set(0, 0, 0);
  cam.yaw = Math.PI; cam.pitch = 0.32; cam.tDist = 9; cam.lastDrag = -99;
  SNOW.sled.visible = true;
  Snd.boing(); say(P, '출발! 🛷', 1.4);
  uiKey = '';
}
const _sn = new THREE.Vector3();
function snowTick(dt) {
  const on = SPACE.mode === 'snow';
  if (SNOW.flakes) SNOW.flakes.visible = on;
  if (!on) { if (SNOW.sled) SNOW.sled.visible = false; return; }
  for (const f of SNOW.anim) f(dt);
  // 눈 내리기
  const p = SNOW.flakes.geometry.attributes.position, a = p.array, c = camera.position;
  SNOW.flakes.position.set(Math.floor(c.x / 80) * 80, c.y - 10, Math.floor(c.z / 80) * 80);
  for (let i = 0; i < a.length; i += 3) {
    a[i + 1] -= dt * (1.4 + (i % 7) * 0.12);
    a[i] += Math.sin(time * 0.8 + i) * dt * 0.4;
    if (a[i + 1] < -5) a[i + 1] += 40;
    const lx = a[i] + SNOW.flakes.position.x - c.x, lz = a[i + 2] + SNOW.flakes.position.z - c.z;
    if (lx < -40) a[i] += 80; else if (lx > 40) a[i] -= 80;
    if (lz < -40) a[i + 2] += 80; else if (lz > 40) a[i + 2] -= 80;
  }
  p.needsUpdate = true;
  // 굴뚝 연기
  if (Math.random() < dt * 4) for (const s of SNOW.smoke) PS.emit(s.x + rand(-0.2, 0.2), s.y, s.z + rand(-0.2, 0.2), rand(-0.3, 0.3), rand(0.8, 1.4), rand(-0.3, 0.3), 1.6, pick(['#ffffff', '#e3e9f1', '#cfd8e3']));
  // 얼음 위는 미끌미끌
  const ice = P.mode === 'walk' && P.onGround && snowIce(P.pos.x, P.pos.z);
  if (ice && !SNOW.onIce) say(P, pick(['미끌미끌~ ⛸️', '우와 미끄러워! 😆', '스케이트 타는 것 같아! ⛸️']), 1.6);
  SNOW.onIce = ice;
  // 눈썰매
  const sl = SNOW.sled;
  if (P.mode !== 'sled') { sl.visible = false; return; }
  const S = P.sled; S.t += dt;
  const lz = P.pos.z - SN.z, slope = (snowH(P.pos.x - SN.x, lz) - snowH(P.pos.x - SN.x, lz + 0.6)) / 0.6;
  S.v = clamp(S.v + (slope * 14 - 0.8 - S.v * 0.04) * dt, 0, 22);
  P.pos.z += S.v * dt;
  P.pos.y = snowGround(P.pos.x, P.pos.z) + 0.15;
  sl.position.set(P.pos.x, P.pos.y - 0.12, P.pos.z); sl.rotation.set(-Math.atan(slope) * 0.9, 0, 0);
  const pp = P.person;
  pose(pp, 'sit', 1, time); pp.armL.rotation.z = 2.4; pp.armR.rotation.z = -2.4;
  pp.g.position.set(P.pos.x, P.pos.y + 0.12, P.pos.z); pp.g.rotation.set(-Math.atan(slope) * 0.9, 0, 0);
  if (S.v > 3 && Math.random() < 0.9) PS.emit(P.pos.x + rand(-0.5, 0.5), P.pos.y + 0.1, P.pos.z - 0.9, rand(-1, 1), rand(0.8, 2), -S.v * 0.15, 0.5, '#ffffff');
  cam.yaw = angDamp(cam.yaw, Math.PI, 3, dt);
  Snd.windLevel(clamp(S.v / 18, 0, 0.8));
  if ((S.t > 1 && S.v < 0.4) || lz > -18) {
    P.mode = 'walk'; P.sled = null; pp.g.rotation.set(0, 0, 0); sl.visible = false; Snd.windLevel(0);
    P.pos.y = snowGround(P.pos.x, P.pos.z);
    say(P, pick(['야호! 또 타고 싶어! 🛷', '슝~ 정말 빨랐어! 🎉']), 1.8); Snd.land();
    uiKey = '';
  }
}

// ---------- 친구네 집 안 ----------
function buildFriendInt(R, door) {
  const k = door.friend, f = FRIENDS[k], y = 0, W = 12, D = 10, H = 3.6;
  const x0 = IO.x - W / 2, x1 = IO.x + W / 2, z0 = IO.z - D / 2, z1 = IO.z + D / 2;
  room(R, x0, x1, z0, z1, y, H, f.wall, f.floor, { front: { c: IO.x, w: 1.6 } });
  INT.rooms = [{ x0, x1, z0, z1, y, h: H }];
  F(R, 0, y, D / 2, 1.5, 2.55, 0.14, f.bg, true);
  FB(R, 0.5, y + 1.25, D / 2 - 0.1, 0.1, '#ffd23f');
  FG(R, 0, y + H - 0.06, 0, 0.9, 0.08, 0.9, '#fff6d6');
  // 친구들 사진 액자
  const pic = iMesh(new THREE.PlaneGeometry(1.6, 0.56), signMat('🐧🦭🐰🦉', '#ffffff', '#000000'));
  pic.position.set(IO.x - 2.2, y + 2.35, z0 + 0.17);
  F(R, -2.2, y + 2.0, -D / 2 + 0.12, 1.75, 0.7, 0.04, '#c0834a');
  const nameSign = iMesh(new THREE.PlaneGeometry(2.6, 0.9), signMat(`${f.icon} ${f.name}네 ${f.house}`, f.bg, f.fg));
  nameSign.position.set(IO.x + 2.0, y + 2.6, z0 + 0.17);
  INT.glowFx = null; INT.ball = null;
  if (k === 'tori') {
    // 침대, 벽난로, 썰매, 코코아 탁자
    F(R, -4.1, y, -3.75, 1.8, 0.4, 2.3, '#7fb3e0', true); F(R, -4.1, y + 0.4, -3.75, 1.7, 0.22, 2.2, '#ffffff');
    F(R, -4.1, y + 0.62, -3.3, 1.72, 0.1, 1.4, '#3d9bff'); F(R, -4.1, y + 0.62, -4.45, 1.0, 0.16, 0.5, '#ffffff');
    F(R, 3.6, y, -4.55, 2.6, 1.6, 0.8, '#b7c2d0', true); F(R, 3.6, y + 1.6, -4.55, 2.9, 0.15, 0.95, '#8a92a3');
    F(R, 3.6, y, -4.2, 1.6, 1.0, 0.1, '#2d3436');
    INT.glowFx = iMesh(new THREE.BoxGeometry(1.3, 0.6, 0.1), new THREE.MeshBasicMaterial({ color: '#ff8a2e', fog: false }));
    INT.glowFx.position.set(IO.x + 3.6, y + 0.35, IO.z - 4.12);
    F(R, -5.6, y, 1.0, 0.12, 0.25, 1.8, '#ff8a3d'); F(R, -5.75, y + 0.9, 1.0, 0.1, 1.8, 0.12, '#ff8a3d');
    for (const z of [2.6, 3.0]) F(R, -5.7, y + 1.0, z, 0.06, 2.0, 0.12, '#3d9bff');
    R.solid.add(G.cyl, M(IO.x, y + 0.01, IO.z + 1.2, 4.0, 0.02, 3.0), C('#bfe0ff'));
    FC(R, 3.2, y, 1.8, 0.08, 0.72, '#8a92a3', true);
    R.solid.add(G.cyl, M(IO.x + 3.2, y + 0.74, IO.z + 1.8, 1.3, 0.06, 1.3), C('#ffffff'));
    for (const [cx, cz] of [[2.95, 1.7], [3.4, 1.95]]) { FC(R, cx, y + 0.77, cz, 0.08, 0.14, '#ffffff'); FC(R, cx, y + 0.9, cz, 0.065, 0.01, '#6b3e1f'); }
    chair(R, 3.2, y, 2.7, '#3d9bff'); chair(R, 4.1, y, 1.8, '#e8384f');
    windowGlow(R, -5.84, y + 1.8, -1.2, 1.4, 1.0, false); windowGlow(R, 5.84, y + 1.8, 0.2, 1.4, 1.0, false);
    addItem(-2.85, -3.1, y, '😴', '푹신한 침대에서 자기', () => restAt('sleep', IO.x - 4.1, y - 0.02, IO.z - 3.75, 0));
  } else if (k === 'mongi') {
    // 어항, 낚싯대, 구명튜브, 배 침대
    F(R, 4.3, y, -4.5, 2.4, 0.7, 0.9, '#5b6474', true);
    R.glass.add(G.box, M(IO.x + 4.3, y + 1.25, IO.z - 4.5, 2.3, 1.1, 0.8), C('#ffffff'));
    FG(R, 4.3, y + 1.2, -4.5, 2.1, 0.95, 0.6, '#4fc3f7');
    for (let i = 0; i < 6; i++) FB(R, 3.5 + i * 0.32, y + 0.95 + (i % 3) * 0.28, -4.4 + (i % 2) * 0.2, 0.16, pick(['#ff8a3d', '#ffd23f', '#ff6fae']));
    for (const z of [-2.2, -1.6, -1.0]) { F(R, -5.75, y + 1.6, z, 0.06, 2.6, 0.06, '#c0834a'); F(R, -5.75, y + 2.9, z, 0.02, 0.02, 0.02, '#ffffff'); }
    const buoy = iMesh(TORUS.clone(), new THREE.MeshStandardMaterial({ color: '#ff6b3d', roughness: 0.6 }));
    buoy.position.set(IO.x + 5.8, y + 2.0, IO.z + 1.5); buoy.rotation.y = Math.PI / 2; buoy.scale.setScalar(0.9);
    R.solid.add(G.box, M(IO.x - 4.0, y + 0.35, IO.z - 3.6, 2.0, 0.7, 2.6), C('#a86a3a')); iCol(IO.x - 5, IO.x - 3, IO.z - 4.9, IO.z - 2.3, y, y + 0.7);
    F(R, -4.0, y + 0.7, -3.6, 1.8, 0.15, 2.4, '#ffffff'); F(R, -4.0, y + 0.85, -3.2, 1.8, 0.08, 1.4, '#3d8bd9');
    for (const z of [-0.5, 2.5]) { FG(R, 5.84, y + 1.8, z, 0.05, 0.8, 0.8, '#bfefff'); }
    FG(R, -5.84, y + 1.8, 2.4, 0.05, 0.8, 0.8, '#bfefff');
    R.solid.add(G.cyl, M(IO.x, y + 0.01, IO.z + 1.2, 4.0, 0.02, 3.0), C('#9be7ff'));
    INT.ball = new THREE.Mesh(G.ball, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 }));
    INT.ball.scale.setScalar(0.38); INT.ball.position.set(IO.x + 1.6, y + 0.19, IO.z - 1.0); INT.group.add(INT.ball);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 20), new THREE.MeshStandardMaterial({ color: '#e8384f' })); INT.ball.add(stripe); INT.geos.push(stripe.geometry);
    addItem(-2.6, -3.4, y, '😴', '배 침대에서 자기', () => restAt('sleep', IO.x - 4.0, y + 0.35, IO.z - 3.6, 0));
  } else if (k === 'somi') {
    // 부엌(오븐), 케이크 탁자, 당근 바구니, 꽃
    F(R, 3.6, y, -4.5, 4.0, 0.9, 0.8, '#ffffff', true); F(R, 3.6, y + 0.9, -4.5, 4.1, 0.06, 0.85, '#ffb3c7');
    F(R, 4.6, y, -4.12, 1.0, 0.7, 0.06, '#2d3436');
    INT.glowFx = iMesh(new THREE.BoxGeometry(0.8, 0.45, 0.05), new THREE.MeshBasicMaterial({ color: '#5b3a29', fog: false }));
    INT.glowFx.position.set(IO.x + 4.6, y + 0.38, IO.z - 4.08);
    F(R, 2.6, y + 0.93, -4.5, 0.6, 0.04, 0.4, '#c9cfda');
    F(R, 3.6, y + 1.9, -4.82, 4.0, 0.7, 0.35, '#fff0f5');
    F(R, -3.4, y, 1.8, 1.8, 0.75, 1.2, '#c0834a', true);
    FC(R, -3.4, y + 0.75, 1.8, 0.42, 0.32, '#ffffff'); FC(R, -3.4, y + 1.07, 1.8, 0.3, 0.24, '#ff9ad5');
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; FB(R, -3.4 + Math.cos(a) * 0.32, y + 1.12, 1.8 + Math.sin(a) * 0.32, 0.12, '#e8384f'); }
    chair(R, -3.4, y, 2.75, '#ff8fb8'); chair(R, -2.4, y, 1.8, '#ffd23f');
    FC(R, -5.2, y, -4.3, 0.45, 0.5, '#c0834a', true);
    for (let i = 0; i < 5; i++) R.solid.add(G.cone, M(IO.x - 5.2 + rand(-0.25, 0.25), y + 0.62, IO.z - 4.3 + rand(-0.25, 0.25), 0.16, 0.42, 0.16, 0, Math.PI / 2 + rand(-0.4, 0.4)), C('#ff8a3d'));
    plantPot(R, -5.3, y, 4.3, 0.8); plantPot(R, 5.3, y, 4.3, 0.8);
    for (let i = 0; i < 5; i++) FB(R, 5.3 + rand(-0.25, 0.25), y + 1.4, 4.3 + rand(-0.25, 0.25), 0.2, pick(['#ff6fae', '#ffd23f', '#ffffff']));
    windowGlow(R, -5.84, y + 1.8, -1.0, 1.4, 1.0, false); windowGlow(R, 5.84, y + 1.8, -0.4, 1.4, 1.0, false);
    addItem(-3.4, 3.2, y, '🍰', '케이크 먹기', () => { Snd.pop(); P.cheerT = 1.4; say(P, '냠냠~ 달콤해! 🍰', 2); PS.burst(P.pos.x, P.pos.y + 1.4, P.pos.z, 16, ['#ff9ad5', '#ffffff'], 2); });
  } else {
    // 밤하늘 방: 책장, 망원경, 지구본, 행성 모빌
    for (const lx of [-5.6, 5.6]) {
      F(R, lx, y, -1.2, 0.6, 2.8, 4.4, '#7a5232', true);
      for (let sh = 0; sh < 4; sh++) for (let i = 0; i < 12; i++) F(R, lx * 0.97, y + 0.25 + sh * 0.68, -3.1 + i * 0.32, 0.4, 0.46, 0.22, pick(['#e8384f', '#3d9bff', '#ffd23f', '#34c759', '#a66bff', '#ff8a3d']));
    }
    FC(R, 2.2, y, -3.9, 0.06, 1.2, '#8a92a3');
    for (const a of [0, 2.1, 4.2]) R.solid.add(G.cyl, M(IO.x + 2.2 + Math.sin(a) * 0.3, y + 0.55, IO.z - 3.9 + Math.cos(a) * 0.3, 0.05, 1.2, 0.05, a, 0.25), C('#2d3436'));
    R.solid.add(G.cyl, M(IO.x + 2.2, y + 1.55, IO.z - 4.1, 0.32, 1.6, 0.32, 0, -0.9), C('#d4af37'));
    FG(R, 2.2, y + 2.4, -4.84, 2.2, 1.2, 0.04, '#0d1440');
    F(R, -2.6, y, -4.3, 1.8, 0.75, 0.9, '#7a5232', true);
    FC(R, -2.2, y + 0.75, -4.3, 0.06, 0.4, '#8a92a3'); FG(R, -2.2, y + 1.2, -4.3, 0.3, 0.2, 0.3, '#fff3b0');
    FC(R, -3.1, y + 0.75, -4.3, 0.05, 0.14, '#8a92a3'); FB(R, -3.1, y + 1.06, -4.3, 0.36, '#3d9bff');
    F(R, -2.8, y + 0.76, -4.2, 0.5, 0.02, 0.35, '#ffffff');
    for (let i = 0; i < 24; i++) FG(R, rand(-5.3, 5.3), y + H - 0.03, rand(-4.6, 4.6), 0.07, 0.03, 0.07, '#fff6c4');
    for (let i = 0; i < 18; i++) FG(R, rand(-5.4, 5.4), y + rand(2.0, 3.3), -4.83, 0.07, 0.07, 0.02, '#fff6c4');
    for (const [px, pz, s, c] of [[-1.5, 1.5, 0.45, '#ff8a3d'], [1.6, 0.8, 0.32, '#5fc3ff'], [0.2, 3.0, 0.38, '#ffd23f']]) {
      F(R, px, y + 2.85, pz, 0.02, 0.75, 0.02, '#c9cfda'); R.glow.add(G.ball, M(IO.x + px, y + 2.6, IO.z + pz, s, s, s), C(c));
    }
    R.solid.add(G.cyl, M(IO.x, y + 0.01, IO.z + 1.4, 4.0, 0.02, 3.0), C('#6b4bc8'));
    F(R, 3.6, y, 2.6, 1.3, 0.45, 0.9, '#a66bff', true); F(R, 3.6, y + 0.45, 3.0, 1.3, 0.5, 0.2, '#a66bff');
    addItem(3.6, 1.8, y, '🛋️', '푹신 의자에 앉기', () => restAt('sit', IO.x + 3.6, y - 0.12, IO.z + 2.6, Math.PI));
  }
  // 친구
  const a = makeAnimal(k);
  a.g.position.set(IO.x - 1.4, y, IO.z - 2.3); INT.group.add(a.g);
  iCol(IO.x - 1.9, IO.x - 0.9, IO.z - 2.8, IO.z - 1.8, y, y + 1.6);
  INT.pal = { a, key: k, pos: a.g.position, said: false, line: 0, busyT: 0 };
  addItem(-1.2, -1.1, y, f.icon, `${f.name}랑 놀기`, () => palMenu(), 2.0);
  addItem(0, D / 2 - 0.9, y, '🚪', '나가기', () => exitInterior(false));
  return { x: IO.x + 0.7, y, z: IO.z + D / 2 - 2.6, h: Math.PI, f: 0 };
}
function palCount() { save.pals = save.pals || {}; return Object.keys(FRIENDS).filter(k => save.pals[k]).length; }
function palMenu() {
  const pl = INT.pal; if (!pl) return;
  const f = FRIENDS[pl.key];
  sheet(`${f.icon} ${f.name}랑 무엇을 하고 놀까요?`, [
    { icon: '💬', label: '이야기하기', sub: `${f.animal} ${f.name}의 이야기`, fn: palTalk },
    { icon: '🤗', label: '꼭 안아 주기', sub: '좋아하는 친구에게', fn: palHug },
    { icon: f.act.icon, label: f.act.label, sub: '같이 하면 더 재밌어요', fn: palAct },
    { icon: ITEMS[f.gift].icon, label: '선물 받기', sub: `${ITEMS[f.gift].name}`, fn: () => palGift() },
  ]);
}
function palTalk() {
  const pl = INT.pal, f = FRIENDS[pl.key];
  say(pl, f.lines[pl.line++ % f.lines.length], 3.2);
  pl.a.act = 'wave'; pl.a.actT = 1.8;
  Snd.tone(880, 0.1, 'triangle', 0.1); Snd.tone(1175, 0.12, 'triangle', 0.08, 0, 0.1);
}
function palHug() {
  const pl = INT.pal, f = FRIENDS[pl.key];
  P.cheerT = 1.8; pl.a.act = 'happy'; pl.a.actT = 1.8;
  say(P, '꼬옥~ 🤗', 1.8); say(pl, pick(['헤헤 좋아! 💕', `${myName()} 최고! 💖`, '우리는 단짝 친구야! 💞']), 2.4);
  Snd.tone(523, 0.2, 'sine', 0.12); Snd.tone(784, 0.3, 'sine', 0.1, 0, 0.15);
  for (let i = 0; i < 18; i++) PS.emit((P.pos.x + pl.pos.x) / 2 + rand(-0.5, 0.5), P.pos.y + 1.4 + rand(0, 0.5), (P.pos.z + pl.pos.z) / 2 + rand(-0.3, 0.3), rand(-0.6, 0.6), rand(1, 2), rand(-0.6, 0.6), 1.2, pick(['#ff6fae', '#ff4f6d', '#ffb3c7']));
}
function palGift() {
  const pl = INT.pal, f = FRIENDS[pl.key];
  takeItem(f.gift);
  say(pl, pick([`선물이야! ${ITEMS[f.gift].icon}`, `${myName()}에게 주는 선물! 🎁`]), 2.4);
  pl.a.act = 'wave'; pl.a.actT = 1.5;
}
function palAct() {
  const pl = INT.pal, k = pl.key, a = pl.a;
  if (pl.busyT > 0) return;
  if (k === 'tori') {
    pl.busyT = 4.2; a.act = 'dance'; a.actT = 4.2; P.cheerT = 4.2;
    say(pl, '음악 시작! 신나게 춤춰요~ 🎵', 2.6); say(P, '랄라~ 💃', 2);
    [523, 659, 784, 659, 523, 659, 784, 1047, 880, 784, 659, 784].forEach((fr, i) => Snd.tone(fr, 0.22, 'square', 0.07, 0, i * 0.3));
  } else if (k === 'mongi') {
    pl.busyT = 4.0; a.act = 'ball'; a.actT = 4.0;
    say(pl, '봐 봐! 코 위에 공을 올려요 ⚽', 2.6);
    Snd.boing();
  } else if (k === 'somi') {
    pl.busyT = 3.2; a.act = 'busy'; a.actT = 3.0;
    say(pl, '오븐에 쿠키를 넣었어! 조금만 기다려 🍪', 2.8);
    Snd.tone(330, 0.4, 'sine', 0.08);
    setTimeout(() => { if (INT.pal === pl) { Snd.ding(); takeItem('cookie'); say(pl, '짜잔! 맛있는 쿠키 완성! 🍪', 2.4); a.act = 'happy'; a.actT = 1.5; } }, 3000);
  } else {
    pl.busyT = 3.0; Snd.tone(660, 0.6, 'sine', 0.08, 1320);
    fade(true, '🔭 반짝반짝 별이 보여요… 🌠 별똥별이다! 소원을 빌어요 ✨');
    setTimeout(() => { fade(false); if (INT.pal === pl) { say(pl, '와~ 소원이 꼭 이루어질 거예요! 🌟', 2.6); a.act = 'happy'; a.actT = 1.6; PS.burst(P.pos.x, P.pos.y + 2.2, P.pos.z, 40, ['#fff6c4', '#ffd23f', '#9fcbff'], 3); Snd.fanfare(); } }, 2300);
  }
  missionEvent('palplay', k);
}
function friendIntTick(dt) {
  const pl = INT.pal; if (!pl) return;
  const a = pl.a, f = FRIENDS[pl.key];
  pl.busyT = Math.max(0, pl.busyT - dt);
  animalTick(a, dt);
  // 가까이 오면 바라보고 반갑게 인사해요
  const dx = P.pos.x - a.pos.x, dz = P.pos.z - a.pos.z, d = Math.hypot(dx, dz);
  if (a.act !== 'dance') a.g.rotation.y = angDamp(a.g.rotation.y, Math.atan2(dx, dz), 4, dt);
  if (!pl.said && d < 4.2) {
    pl.said = true; a.act = 'wave'; a.actT = 2.2;
    say(pl, `안녕 ${myName()}! 나는 ${f.animal} ${f.name}야! ${f.icon}`, 3.4);
    save.pals = save.pals || {};
    if (!save.pals[pl.key]) {
      save.pals[pl.key] = true; store();
      const n = palCount();
      Snd.fanfare(); P.cheerT = 1.5;
      toast(n >= 4 ? '🎉 눈꽃별 친구 4명을 모두 만났어요! 우리는 모두 친구! 💕' : `${f.icon} ${f.name}를 만났어요! 눈꽃별 친구 ${n}/4`);
    } else Snd.bell();
    missionEvent('meet', pl.key);
  }
  // 몽이의 공
  if (INT.ball) {
    if (a.act === 'ball') {
      const h = Math.abs(Math.sin(a.t * 5)) * 0.9;
      INT.ball.position.set(a.pos.x + Math.sin(a.g.rotation.y) * 0.45, a.pos.y + 1.55 + h, a.pos.z + Math.cos(a.g.rotation.y) * 0.45);
      INT.ball.rotation.x += dt * 6;
    } else INT.ball.position.set(IO.x + 1.6, 0.19, IO.z - 1.0);
  }
  // 벽난로·오븐 불빛
  if (INT.glowFx) {
    if (pl.key === 'tori') INT.glowFx.material.color.setHSL(0.07 + Math.sin(time * 9) * 0.02, 1, 0.5 + Math.sin(time * 13) * 0.08);
    else INT.glowFx.material.color.set(a.act === 'busy' ? (Math.sin(time * 10) > 0 ? '#ff8a2e' : '#ffb347') : '#5b3a29');
  }
}
function drawSnowMini(ctx) {
  const sc = 1.15, O = SN;
  const X = x => 150 + (x - P.pos.x) * sc, Z = z => 150 + (z - P.pos.z) * sc;
  ctx.fillStyle = '#eaf4ff'; ctx.beginPath(); ctx.arc(150, 150, 145, 0, 7); ctx.fill();
  ctx.fillStyle = '#9fd4ff'; ctx.beginPath(); ctx.arc(X(O.x + SNOW.lake.x), Z(O.z + SNOW.lake.z), SNOW.lake.r * sc, 0, 7); ctx.fill();
  ctx.fillStyle = '#d4e3f2'; ctx.beginPath(); ctx.arc(X(O.x), Z(O.z), 14 * sc, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(160,190,220,0.45)'; ctx.beginPath(); ctx.arc(X(O.x + SNOW.hill.x), Z(O.z + SNOW.hill.z), SNOW.hill.r * sc * 0.7, 0, 7); ctx.fill();
  ctx.font = '22px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const d of SNOW.doors) ctx.fillText(FRIENDS[d.friend].icon, X(O.x + d.fx), Z(O.z + d.fz));
  ctx.fillText('🎄', X(O.x), Z(O.z));
  ctx.fillText('🛷', X(SNOW.sledSpot.x), Z(SNOW.sledSpot.z));
  ctx.fillText('🚀', X(SPACE.pads.snow.x), Z(SPACE.pads.snow.z));
  for (const f of SPACE.flags) ctx.fillText('🚩', X(f.position.x), Z(f.position.z));
}

'use strict';
// ===== 꼬마 시티 탐험 (바닷속 마을): 바다에서 잠수하면 물속 마을과 용왕님이 사는 용궁이 있어요 =====
// 물속에서는 헤엄쳐서 다녀요. 물고기 친구들이 많아요. 물속 땅은 마을에서 아주 높은 곳(UW)에 따로 있어요.
const UW = new THREE.Vector3(0, 50000, 0);
const UND = { group: null, built: false, doors: [], pals: [], schools: [], rays: [], kelp: [], chest: null, back: null, palace: { x: 0, z: -78 }, top: 40, shellCols: [] };
const SEA_PALS = [
  { kind: 'turtle', name: '별주부', icon: '🐢', at: [9, -44], lines: ['어서 오세요! 여기는 용왕님이 계신 용궁이에요 🏯', '용궁 문으로 들어가면 용왕님을 만날 수 있어요 🐉', '저는 용왕님을 모시는 거북이 별주부랍니다 🐢', '천천히 헤엄쳐도 괜찮아요~ 저처럼요!'] },
  { kind: 'octopus', name: '무무', icon: '🐙', at: [-30, 8], lines: ['다리가 여덟 개라 한꺼번에 여덟 명이랑 악수해! 🐙', '먹물 뿜기는 비밀이야~ 쉿!', '우리 조개집 예쁘지? 🐚'] },
  { kind: 'puffer', name: '뽀글이', icon: '🐡', at: [22, 12], lines: ['깜짝 놀라면 몸이 동그랗게 부풀어! 🐡', '뽀글뽀글~ 물방울 놀이 하자!', '용궁 잔치에 가 봤어? 🎉'] },
  { kind: 'crab', name: '집게', icon: '🦀', at: [-12, 30], lines: ['나는 옆으로 걸어! 사사삭~ 🦀', '반짝이는 조개를 모으는 게 취미야 ✨', '가위바위보 하면 난 맨날 가위야! ✌️'] },
  { kind: 'dolphin', name: '돌돌이', icon: '🐬', at: [0, 10], lines: ['헤엄 시합 할래? 내가 제일 빨라! 🐬', '끼익끼익~ 돌고래 말로 안녕이야!', '물 위로 점프하는 게 제일 신나! 🌊'] },
  { kind: 'jelly', name: '말랑이', icon: '🪼', at: [32, -20], lines: ['나는 말랑말랑 해파리야~ 🪼', '둥실둥실 떠다니는 게 좋아', '밤에는 반짝반짝 빛이 나 ✨'] },
];

// ---------- 바닥 ----------
function seaH(x, z) {
  const d = Math.hypot(x, z), P = UND.palace;
  let h = Math.sin(x * 0.045) * Math.cos(z * 0.04) * 1.2 + Math.sin((x - z) * 0.02) * 1.0;
  const pd = Math.hypot(x - P.x, z - P.z);
  h *= sstep(clamp((pd - 24) / 12, 0, 1)) * (0.4 + 0.6 * sstep(clamp((d - 20) / 30, 0, 1)));
  if (d > 160) h += (d - 160) * 0.5 * (0.7 + 0.3 * Math.sin(Math.atan2(z, x) * 5));
  return h;
}
const seaGround = (x, z) => UW.y + seaH(x - UW.x, z - UW.z);

// ---------- 물고기 친구 모양 ----------
const SEAG = {};
function seaPalGeo(kind) {
  if (SEAG[kind]) return SEAG[kind];
  const b = new Batch();
  if (kind === 'turtle') {
    b.add(G.ball, M(0, 0.55, 0, 1.3, 0.75, 1.5), C('#3f8f4a'));
    for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI * 2; b.add(G.ball, M(i ? Math.sin(a) * 0.35 : 0, 0.86, i ? Math.cos(a) * 0.4 : 0, 0.32, 0.12, 0.32), C('#2e6e37')); }
    b.add(G.ball, M(0, 0.45, 0, 1.2, 0.35, 1.4), C('#e8d39a'));
    b.add(G.ball, M(0, 0.75, 0.9, 0.5, 0.48, 0.55), C('#8fd18a'));
    eyePair(b, 0.86, 1.14, 0.11, 0.8); cheeks(b, 0.68, 1.13, 0.16);
    b.add(G.cyl, M(0, 1.05, 0.88, 0.36, 0.14, 0.36), C('#2d3436')); b.add(G.cyl, M(0, 1.0, 0.88, 0.6, 0.03, 0.6), C('#2d3436'));
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) b.add(G.ball, M(sx * 0.7, 0.4, sz * 0.5, 0.6, 0.12, 0.32, sx * sz * 0.5), C('#8fd18a'));
  } else if (kind === 'octopus') {
    const Pk = C('#ff7fae');
    b.add(G.ball, M(0, 1.15, 0, 1.0, 1.05, 0.95), Pk);
    eyePair(b, 1.12, 0.42, 0.17); cheeks(b, 0.98, 0.42, 0.28);
    b.add(G.ball, M(0, 0.95, 0.45, 0.14, 0.1, 0.08), C('#d94f86'));
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; for (let k = 0; k < 3; k++) b.add(G.ball, M(Math.sin(a) * (0.35 + k * 0.18), 0.58 - k * 0.2, Math.cos(a) * (0.35 + k * 0.18), 0.22 - k * 0.04, 0.22 - k * 0.04, 0.22 - k * 0.04), Pk); }
  } else if (kind === 'puffer') {
    b.add(G.ball, M(0, 0.9, 0, 1.1, 1.0, 1.0), C('#ffd23f'));
    b.add(G.ball, M(0, 0.8, 0.08, 0.9, 0.75, 0.85), C('#fff3c4'));
    for (let i = 0; i < 18; i++) { const u = (i % 6) / 6 * Math.PI * 2, v = 0.5 + Math.floor(i / 6) * 0.6; b.add(G.cone, M(Math.sin(u) * Math.sin(v) * 0.55, 0.9 + Math.cos(v) * 0.5, Math.cos(u) * Math.sin(v) * 0.55 - 0.05, 0.08, 0.2, 0.08, u, v * Math.cos(u), -v * Math.sin(u)), C('#e8a33f')); }
    eyePair(b, 1.02, 0.47, 0.2); b.add(G.ball, M(0, 0.82, 0.52, 0.16, 0.12, 0.08), C('#ff7f9a'));
    for (const s of [-1, 1]) b.add(G.ball, M(s * 0.55, 0.85, 0.05, 0.08, 0.3, 0.2, 0, 0, s * 0.5), C('#ffb347'));
    b.add(G.cone, M(0, 0.9, -0.62, 0.4, 0.35, 0.1, 0, -Math.PI / 2), C('#ffb347'));
  } else if (kind === 'crab') {
    const R = C('#e8503a');
    b.add(G.ball, M(0, 0.5, 0, 1.1, 0.5, 0.8), R);
    for (const s of [-1, 1]) {
      b.add(G.cyl, M(s * 0.14, 0.85, 0.22, 0.05, 0.35, 0.05), R);
      b.add(G.ball, M(s * 0.14, 1.05, 0.24, 0.2, 0.2, 0.2), C('#ffffff')); b.add(G.ball, M(s * 0.14, 1.06, 0.33, 0.1, 0.1, 0.06), C('#1b1f2a'));
      b.add(G.ball, M(s * 0.75, 0.62, 0.45, 0.45, 0.32, 0.3, s * 0.4), R); b.add(G.cone, M(s * 0.9, 0.66, 0.66, 0.14, 0.3, 0.1, 0, Math.PI / 2), R);
      for (let k = 0; k < 3; k++) b.add(G.box, M(s * 0.68, 0.3, -0.25 + k * 0.22, 0.6, 0.06, 0.06, 0, 0, s * 0.6), C('#c7402e'));
    }
    b.add(G.box, M(0, 0.48, 0.4, 0.3, 0.04, 0.02), C('#7a2a2a'));
  } else if (kind === 'dolphin') {
    const Bl = C('#6fa8dc');
    b.add(G.ball, M(0, 0, 0, 0.9, 0.85, 2.4), Bl);
    b.add(G.ball, M(0, -0.12, 0.2, 0.7, 0.55, 1.9), C('#e8f2fb'));
    b.add(G.ball, M(0, -0.08, 1.3, 0.35, 0.28, 0.6), Bl);
    eyePair(b, 0.14, 0.9, 0.26, 0.8);
    b.add(G.cone, M(0, 0.5, -0.1, 0.12, 0.6, 0.5, 0, -0.5), Bl);
    for (const s of [-1, 1]) { b.add(G.ball, M(s * 0.5, -0.2, 0.35, 0.6, 0.08, 0.3, s * 0.6), Bl); b.add(G.ball, M(s * 0.3, 0, -1.35, 0.6, 0.06, 0.32, s * 0.6), Bl); }
  } else {
    // 해파리: 몸통만 (투명 재질은 따로)
    b.add(G.ball, M(0, 1.6, 0, 1.1, 0.75, 1.1), C('#ffb3e6'));
    eyePair(b, 1.55, 0.5, 0.15, 0.8); cheeks(b, 1.44, 0.48, 0.25);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.add(G.cyl, M(Math.sin(a) * 0.32, 0.75, Math.cos(a) * 0.32, 0.04, 1.4, 0.04, 0, Math.sin(a) * 0.1, Math.cos(a) * 0.1), C('#ffd6f2')); }
  }
  return SEAG[kind] = b.build();
}

// ---------- 용왕님 ----------
let KING_GEO = null;
function makeDragonKing() {
  if (!KING_GEO) {
    const b = new Batch(), Gd = C('#ffcf33'), Gr = C('#3fae7a'), Rd = C('#c8283a'), Wt = C('#ffffff');
    // 붉은 곤룡포
    b.add(G.cyl, M(0, 0.85, 0, 1.25, 1.3, 1.0), Rd);
    b.add(G.cyl, M(0, 1.6, 0, 0.95, 0.5, 0.78), Rd);
    b.add(G.cyl, M(0, 1.3, 0.02, 1.05, 0.14, 0.86), Gd);
    b.add(G.ball, M(0, 1.6, 0.4, 0.36, 0.36, 0.06), Gd);
    b.add(G.box, M(0, 0.55, 0.48, 0.5, 0.7, 0.05), C('#e8a33f'));
    for (const s of [-1, 1]) { b.add(G.ball, M(s * 0.62, 1.38, 0.15, 0.36, 0.6, 0.36, 0, 0.5, s * 0.3), Rd); b.add(G.ball, M(s * 0.7, 1.05, 0.42, 0.2, 0.2, 0.2), Gr); }
    // 용 머리
    b.add(G.ball, M(0, 2.2, 0, 0.78, 0.7, 0.72), Gr);
    b.add(G.ball, M(0, 2.08, 0.42, 0.5, 0.36, 0.5), C('#6fd3a0'));
    for (const s of [-1, 1]) b.add(G.ball, M(s * 0.09, 2.15, 0.66, 0.06, 0.05, 0.04), C('#1f6a45'));
    eyePair(b, 2.33, 0.33, 0.17);
    for (const s of [-1, 1]) {
      b.add(G.box, M(s * 0.17, 2.47, 0.33, 0.18, 0.05, 0.03, 0, 0, s * 0.25), C('#1b1f2a'));
      // 뿔
      b.add(G.cyl, M(s * 0.2, 2.75, -0.1, 0.07, 0.5, 0.07, 0, -0.3, s * -0.3), Gd);
      b.add(G.cyl, M(s * 0.32, 2.85, -0.05, 0.05, 0.25, 0.05, 0, 0, s * -1.0), Gd);
      // 긴 수염
      b.add(G.cyl, M(s * 0.42, 2.0, 0.55, 0.025, 0.6, 0.025, 0, 0, s * 1.2), Wt);
      b.add(G.cyl, M(s * 0.72, 1.86, 0.55, 0.025, 0.4, 0.025, 0, 0, s * 0.5), Wt);
    }
    b.add(G.cone, M(0, 1.72, 0.4, 0.3, 0.55, 0.2, 0, Math.PI), Wt);
    // 왕관
    b.add(G.cyl, M(0, 2.58, 0, 0.5, 0.2, 0.5), Gd);
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; b.add(G.cone, M(Math.sin(a) * 0.22, 2.75, Math.cos(a) * 0.22, 0.1, 0.18, 0.1), Gd); }
    b.add(G.ball, M(0, 2.6, 0.25, 0.1, 0.1, 0.06), C('#5fc3ff'));
    // 꼬리
    for (let k = 0; k < 7; k++) b.add(G.ball, M(Math.sin(k * 0.7) * 0.6, 0.3 + k * 0.05, -0.6 - k * 0.3, 0.42 - k * 0.04, 0.42 - k * 0.04, 0.42 - k * 0.04), Gr);
    KING_GEO = b.build();
  }
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const m = new THREE.Mesh(KING_GEO, solidMat); m.castShadow = true; body.add(m);
  return { g, body, pos: g.position, t: 0, act: 'idle', actT: 0 };
}

// ---------- 바닷속 만들기 ----------
function shellHouse(b, gl, x, z, ry, col, icon) {
  const y = seaH(x, z);
  b.add(G.ball, M(x, y + 0.2, z, 6.4, 6.0, 6.4), C(col));
  for (let k = 0; k < 7; k++) { const a = k / 7 * Math.PI; b.add(G.box, M(x + Math.cos(a + ry) * 0.01, y + 0.4, z, 0.12, 5.9, 6.5, ry + a), shade(col, 0.85)); }
  b.add(G.cone, M(x, y + 3.6, z, 1.2, 1.4, 1.2, 0.5), shade(col, 1.1));
  const fx = Math.sin(ry), fz = Math.cos(ry);
  b.add(G.cyl, M(x + fx * 3.05, y + 1.0, z + fz * 3.05, 1.3, 0.12, 2.0, ry, Math.PI / 2), C('#7a4b2a'));
  gl.add(G.cyl, M(x + fx * 2.7 + fz * 1.6, y + 2.0, z + fz * 2.7 - fx * 1.6, 0.8, 0.08, 0.8, ry, Math.PI / 2), C('#fff3b0'));
  UND.shellCols.push([x, z, y]);
  SPACE.cols.push({ x0: UW.x + x - 2.6, x1: UW.x + x + 2.6, z0: UW.z + z - 2.6, z1: UW.z + z + 2.6, h: UW.y + y + 3.2 });
}
function coral(b, gl, x, z, s, col) {
  const y = seaH(x, z);
  for (let k = 0; k < 5; k++) {
    const a = k * 1.3, h = (0.8 + (k % 3) * 0.5) * s;
    b.add(G.cyl, M(x + Math.cos(a) * 0.3 * s, y + h / 2, z + Math.sin(a) * 0.3 * s, 0.22 * s, h, 0.22 * s, 0, Math.cos(a) * 0.35, Math.sin(a) * 0.35), C(col));
    b.add(G.ball, M(x + Math.cos(a) * (0.3 + h * 0.3) * s, y + h, z + Math.sin(a) * (0.3 + h * 0.3) * s, 0.32 * s, 0.32 * s, 0.32 * s), shade(col, 1.15));
  }
}
function buildPalaceOut(b, gl) {
  const { x: px, z: pz } = UND.palace, y = seaH(px, pz);
  const Rd = C('#c8283a'), Wt = C('#fff6e8'), Rf = C('#1f6f78'), Gd = C('#ffcf33'), St = C('#a9bccb');
  // 돌 기단과 계단
  b.add(G.box, M(px, y + 1.0, pz, 34, 2, 26), St);
  b.add(G.box, M(px, y + 2.1, pz, 30, 0.2, 22), C('#c9d6e2'));
  for (let k = 0; k < 4; k++) b.add(G.box, M(px, y + 0.25 + k * 0.5, pz + 13.6 + (3 - k) * 0.7, 8, 0.5, 1.4), St);
  // 본채
  const by = y + 2.2;
  b.add(G.box, M(px, by + 4, pz - 1, 22, 8, 13), Wt);
  for (let i = 0; i < 8; i++) { const x = px - 10.5 + i * 3; b.add(G.cyl, M(x, by + 4.2, pz + 5.8, 0.8, 8.4, 0.8), Rd); }
  for (let i = 0; i < 7; i++) if (i !== 3) { const x = px - 9 + i * 3; gl.add(G.box, M(x, by + 3.6, pz + 5.52, 2.0, 3.6, 0.05), C('#ffe9b0')); for (let k = 0; k < 3; k++) b.add(G.box, M(x, by + 2.4 + k * 1.2, pz + 5.56, 2.0, 0.08, 0.06), Rd); }
  b.add(G.box, M(px, by + 2.0, pz + 5.55, 3.0, 4.0, 0.12), C('#8a1f2c'));
  b.add(G.box, M(px, by + 8.2, pz - 1, 24, 0.5, 15), Rd);
  // 처마가 위로 휜 기와지붕 (두 층)
  for (const [ry, w, d, hh] of [[by + 8.4, 30, 20, 4.2], [by + 13.4, 16, 10, 3.4]]) {
    b.add(G.pyr, M(px, ry + hh / 2, pz - 1, w, hh, d), Rf);
    b.add(G.box, M(px, ry + hh - 0.1, pz - 1, w * 0.45, 0.5, 0.6), Gd);
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) b.add(G.cone, M(px + sx * w * 0.5, ry + 0.6, pz - 1 + sz * d * 0.5, 0.5, 1.6, 0.5, 0, sz * 0.7, -sx * 0.7), Gd);
  }
  b.add(G.box, M(px, by + 12.7, pz - 1, 12, 1.4, 7), Wt);
  for (let i = 0; i < 5; i++) b.add(G.cyl, M(px - 5.6 + i * 2.8, by + 12.7, pz + 2.6, 0.5, 1.6, 0.5), Rd);
  b.add(G.ball, M(px, by + 17.4, pz - 1, 1.4, 1.4, 1.4), C('#7fe8ff'));
  gl.add(G.ball, M(px, by + 17.4, pz - 1, 1.0, 1.0, 1.0), C('#bff6ff'));
  SPACE.cols.push({ x0: UW.x + px - 11, x1: UW.x + px + 11, z0: UW.z + pz - 7.5, z1: UW.z + pz + 5.6, h: UW.y + by + 18 });
  SPACE.cols.push({ x0: UW.x + px - 17, x1: UW.x + px + 17, z0: UW.z + pz - 13, z1: UW.z + pz + 11, h: UW.y + y + 2.1 });
  // 큰 문 (일주문)
  const gz = pz + 26, gy = seaH(px, gz);
  for (const s of [-1, 1]) { b.add(G.cyl, M(px + s * 4.5, gy + 3.5, gz, 0.9, 7, 0.9), Rd); SPACE.cols.push({ x0: UW.x + px + s * 4.5 - 0.5, x1: UW.x + px + s * 4.5 + 0.5, z0: UW.z + gz - 0.5, z1: UW.z + gz + 0.5, h: UW.y + gy + 9 }); }
  b.add(G.box, M(px, gy + 7.2, gz, 11, 0.6, 1.4), Rd);
  b.add(G.pyr, M(px, gy + 8.6, gz, 13, 2.2, 3.4), Rf);
  for (const s of [-1, 1]) b.add(G.cone, M(px + s * 6.5, gy + 7.9, gz, 0.4, 1.2, 0.4, 0, 0, -s * 0.8), Gd);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.47), signMat('🐉 용궁', '#8a1f2c', '#ffcf33'));
  sign.position.set(px, gy + 6.0, gz + 0.75); UND.group.add(sign);
  const sign2 = sign.clone(); sign2.position.z = gz - 0.75; sign2.rotation.y = Math.PI; UND.group.add(sign2);
  // 진주 조개와 등불
  for (const s of [-1, 1]) {
    const cx = px + s * 9, cz = pz + 18, cy = seaH(cx, cz);
    b.add(G.ball, M(cx, cy + 0.4, cz, 2.6, 0.8, 2.2), C('#e9d8ff'));
    b.add(G.ball, M(cx, cy + 1.2, cz - 0.6, 2.6, 0.5, 1.8, 0, -0.7), C('#d9c2ff'));
    gl.add(G.ball, M(cx, cy + 0.95, cz + 0.1, 0.7, 0.7, 0.7), C('#fffaf0'));
    for (const zz of [6, 14]) { const lx = px + s * 6.5, lz = pz + 14 + zz, ly = seaH(lx, lz); b.add(G.cyl, M(lx, ly + 1.2, lz, 0.2, 2.4, 0.2), Rd); gl.add(G.ball, M(lx, ly + 2.8, lz, 0.9, 1.1, 0.9), C('#ffb347')); }
  }
  const door = { kind: 'palace', palace: true, x: UW.x + px, y: UW.y + by, z: UW.z + pz + 7.4, ry: 0 };
  UND.doors.push(door);
}
function buildUnderSea() {
  const S = SPACE.sea = UND.group = new THREE.Group(); S.position.copy(UW); S.visible = false; scene.add(S);
  // 모래 바닥
  const tg = new THREE.PlaneGeometry(500, 500, 120, 120).rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, cols = new Float32Array(tp.count * 3);
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i), h = seaH(x, z);
    tp.setY(i, h);
    const v = clamp(0.85 + h * 0.01 + (Math.random() - 0.5) * 0.05, 0.6, 0.95);
    cols[i * 3] = v; cols[i * 3 + 1] = v * 0.93; cols[i * 3 + 2] = v * 0.75;
  }
  tg.setAttribute('color', new THREE.BufferAttribute(cols, 3)); tg.computeVertexNormals();
  const sand = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); sand.receiveShadow = true; S.add(sand);
  const b = new Batch(), gl = new Batch(), r = srand(71);
  buildPalaceOut(b, gl);
  // 물속 마을: 조개집
  const homes = [[-30, 2, 0.5, '#ffd1e8'], [22, 4, -0.6, '#fff3c4'], [-14, 34, 2.6, '#ffe0c4'], [30, 30, -2.4, '#d6f0ff'], [-40, 30, 1.6, '#e9d8ff'], [42, 6, -1.4, '#d9f7d6']];
  for (const [x, z, ry, c] of homes) shellHouse(b, gl, x, z, ry, c);
  // 산호와 말미잘
  const cc = ['#ff6f91', '#ff9f43', '#a66bff', '#ffd23f', '#5fd3c9', '#ff8fc8'];
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, d = 12 + r() * 140, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (Math.hypot(x - UND.palace.x, z - UND.palace.z) < 30 || Math.abs(x) < 6 && z > -60 && z < 60) continue;
    if (homes.some(h => Math.hypot(x - h[0], z - h[1]) < 6)) continue;
    if (r() < 0.6) coral(b, gl, x, z, 0.8 + r() * 1.2, cc[i % cc.length]);
    else { const y = seaH(x, z), s = 0.5 + r(); b.add(G.cyl, M(x, y + 0.3 * s, z, 0.7 * s, 0.6 * s, 0.7 * s), C('#ff8a5c')); for (let k = 0; k < 8; k++) { const aa = k / 8 * Math.PI * 2; b.add(G.cyl, M(x + Math.cos(aa) * 0.25 * s, y + 0.8 * s, z + Math.sin(aa) * 0.25 * s, 0.08 * s, 0.6 * s, 0.08 * s, 0, Math.sin(aa) * 0.4, -Math.cos(aa) * 0.4), C('#ffd1e8')); } }
  }
  // 바위
  for (let i = 0; i < 50; i++) { const a = r() * Math.PI * 2, d = 25 + r() * 150, x = Math.cos(a) * d, z = Math.sin(a) * d, s = 0.8 + r() * 3.5; if (Math.hypot(x - UND.palace.x, z - UND.palace.z) < 30 || homes.some(h => Math.hypot(x - h[0], z - h[1]) < 7)) continue; b.add(G.sph, M(x, seaH(x, z) + s * 0.25, z, s, s * 0.7, s * 0.9, r() * 3), shade('#7d8a96', 0.8 + r() * 0.4)); }
  // 가라앉은 배와 보물상자
  const sx = 62, sz = 34, sy = seaH(sx, sz);
  b.add(G.box, M(sx, sy + 1.4, sz, 5, 3, 14, 0.4, 0, 0.25), C('#6b4a2a'));
  b.add(G.box, M(sx, sy + 3.0, sz, 4.6, 0.2, 13.4, 0.4, 0, 0.25), C('#8a5e34'));
  b.add(G.cyl, M(sx + 0.8, sy + 7, sz, 0.35, 9, 0.35, 0.4, 0, 0.35), C('#5b3a29'));
  b.add(G.box, M(sx + 1.6, sy + 8.5, sz, 0.08, 3.5, 4, 0.4, 0, 0.35), C('#e8e0d0'));
  SPACE.cols.push({ x0: UW.x + sx - 4, x1: UW.x + sx + 4, z0: UW.z + sz - 7, z1: UW.z + sz + 7, h: UW.y + sy + 3.2 });
  const cx = sx - 5, cz = sz + 7, cy = seaH(cx, cz);
  b.add(G.box, M(cx, cy + 0.4, cz, 1.4, 0.8, 1.0), C('#8a5e34'));
  b.add(G.box, M(cx, cy + 0.42, cz + 0.51, 1.42, 0.12, 0.04), C('#ffcf33'));
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.3, 1.04).translate(0, 0.15, 0.52), solidMat.clone()); lid.material.vertexColors = false; lid.material.color.set('#7a4b2a');
  lid.position.set(cx, cy + 0.8, cz - 0.52); S.add(lid);
  const gold = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd23f' })); gold.scale.set(1.1, 0.4, 0.8); gold.position.set(cx, cy + 0.85, cz); gold.visible = false; S.add(gold);
  UND.chest = { x: UW.x + cx, z: UW.z + cz, y: UW.y + cy, lid, gold, open: false, t: 0 };
  // 다시마 숲 (흔들흔들)
  const kg = new THREE.Group(); S.add(kg);
  const km = new THREE.MeshStandardMaterial({ color: '#2f8a4a', roughness: 0.8, side: THREE.DoubleSide });
  const kgeo = new THREE.PlaneGeometry(0.8, 9, 1, 6).translate(0, 4.5, 0);
  for (let i = 0; i < 40; i++) {
    const x = -70 + r() * 30, z = -20 + r() * 60, m = new THREE.Mesh(kgeo, km);
    m.position.set(x, seaH(x, z), z); m.rotation.y = r() * 3; m.scale.y = 0.7 + r() * 0.8; kg.add(m); UND.kelp.push(m);
  }
  for (let i = 0; i < 25; i++) {
    const a = r() * Math.PI * 2, d = 60 + r() * 90, x = Math.cos(a) * d, z = Math.sin(a) * d, m = new THREE.Mesh(kgeo, km);
    m.position.set(x, seaH(x, z), z); m.rotation.y = r() * 3; m.scale.y = 0.6 + r(); kg.add(m); UND.kelp.push(m);
  }
  const solid = new THREE.Mesh(b.build(), solidMat); solid.castShadow = true; solid.receiveShadow = true; S.add(solid);
  S.add(new THREE.Mesh(gl.build(), glowMat));
  // 위에서 내려오는 햇살
  const rayM = new THREE.MeshBasicMaterial({ color: '#bff0ff', transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  for (let i = 0; i < 10; i++) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 5, 60, 10, 1, true), rayM);
    m.position.set(-60 + r() * 120, 30, -60 + r() * 120); m.rotation.z = 0.25; S.add(m); UND.rays.push(m);
  }
  // 물 위 (위를 보면 반짝이는 수면)
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(600, 600).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#7fd4ff', transparent: true, opacity: 0.55, side: THREE.DoubleSide, fog: false }));
  surf.position.y = UND.top + 1.5; S.add(surf);
  // 물고기 떼
  const fcol = ['#ffd23f', '#ff6f91', '#5fc3ff', '#ff9f43', '#a66bff', '#7dff9a', '#ffffff'];
  for (let k = 0; k < 7; k++) {
    const fb = new Batch(), col = C(fcol[k]);
    fb.add(G.ball, M(0, 0, 0, 0.22, 0.32, 0.6), col);
    fb.add(G.cone, M(0, 0, -0.36, 0.05, 0.3, 0.3, 0, -Math.PI / 2), shade(fcol[k], 0.85));
    for (const s of [-1, 1]) fb.add(G.ball, M(s * 0.09, 0.05, 0.18, 0.05, 0.05, 0.03), C('#1b1f2a'));
    const n = 14, im = new THREE.InstancedMesh(fb.build(), solidMat, n); im.frustumCulled = false; S.add(im);
    const R2 = 14 + k * 9;
    UND.schools.push({ im, n, R: R2, cx: (r() - 0.5) * 50, cz: (r() - 0.5) * 50, y: 4 + r() * 18, sp: (0.12 + r() * 0.1) * (k % 2 ? 1 : -1), ph: r() * 6, offs: Array.from({ length: n }, () => [rand(-2.5, 2.5), rand(-1.2, 1.2), rand(-2.5, 2.5)]) });
  }
  // 물고기 친구들
  const jm = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.75, roughness: 0.3 });
  for (const d of SEA_PALS) {
    const g = new THREE.Group(), m = new THREE.Mesh(seaPalGeo(d.kind), d.kind === 'jelly' ? jm : solidMat); m.castShadow = true; g.add(m);
    const [x, z] = d.at, y = seaH(x, z) + (d.kind === 'dolphin' ? 5 : d.kind === 'jelly' ? 3 : 0);
    g.position.set(x, y, z); S.add(g);
    UND.pals.push({ d, g, m, base: new THREE.Vector3(x, y, z), pos: new THREE.Vector3(), t: r() * 6, line: 0, said: false, happyT: 0 });
  }
  UND.built = true;
}

// ---------- 오가기 ----------
function goUnderSea() {
  if (!SPACE.built) buildSpace();
  if (P.hero) { setSuit(false); heroReset(); }
  UND.back = { x: P.pos.x, z: P.pos.z };
  travel('🫧 보글보글~ 바닷속으로 잠수!', () => {
    setSpaceEnv('sea');
    moveCompsHere(scene);
    P.mode = 'dive'; P.swim = false; P.run = false;
    P.pos.set(UW.x, UW.y + 26, UW.z + 62); P.vel.set(0, -2, 0); P.heading = Math.PI;
    cam.yaw = 0; cam.pitch = 0.25; cam.tDist = 9; cam.lastDrag = time;
    UND.pals.forEach(p => { p.said = false; });
    toast('🐠 바닷속 마을에 왔어요! 헤엄쳐서 용궁에 가 봐요 (⬆️⬇️ 버튼으로 위아래)');
    missionEvent('sea');
  });
}
function goSurfaceFromSea() {
  travel('🌊 퐁! 물 위로 올라왔어요', () => {
    restoreEarthEnv();
    moveCompsHere(world.group);
    const bk = UND.back || { x: world.size / 2, z: world.seaZ + 20 };
    P.mode = 'walk'; P.pos.set(bk.x, groundAt(bk.x, bk.z), bk.z); P.vel.set(0, 0, 0); P.onGround = true;
    cam.pitch = 0.4; cam.tDist = 9;
  });
}
function seaInteract() {
  const adv = typeof advInteract === 'function' ? advInteract() : null;
  if (adv) return adv;
  let best = null, bd = 1e9;
  for (const p of UND.pals) { const d = p.pos.distanceTo(P.pos); if (d < 4.2 && d < bd) { bd = d; best = { type: 'sea', icon: p.d.icon, label: `${p.d.name}랑 이야기`, fn: () => seaTalk(p) }; } }
  for (const dr of UND.doors) { const d = Math.hypot(dr.x - P.pos.x, dr.z - P.pos.z); if (d < 3.4 && Math.abs(P.pos.y - dr.y) < 3 && d < bd) { bd = d; best = { type: 'sea', icon: '🐉', label: '용궁 안으로 들어가기', fn: () => { P.mode = 'walk'; P.vel.set(0, 0, 0); P.pos.y = dr.y; enterDoor(dr); if (P.mode === 'walk' && !INT.active) P.mode = 'dive'; } }; } }
  const c = UND.chest;
  if (c && !c.open && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 2.8 && P.pos.y - c.y < 3) return { type: 'sea', icon: '💰', label: '보물상자 열기', fn: openSeaChest };
  if (best) return best;
  return { type: 'sea', icon: '🌊', label: '물 위로 올라가기', fn: goSurfaceFromSea };
}
function seaTalk(p) {
  say(p, p.d.lines[p.line++ % p.d.lines.length], 3);
  p.happyT = 1.5; Snd.tone(900, 0.1, 'sine', 0.1); Snd.tone(1200, 0.12, 'sine', 0.08, 0, 0.1);
  for (let i = 0; i < 10; i++) PS.emit(p.pos.x + rand(-0.4, 0.4), p.pos.y + 1.5, p.pos.z + rand(-0.4, 0.4), rand(-0.3, 0.3), rand(1, 2), rand(-0.3, 0.3), 1.2, '#dff6ff');
}
function openSeaChest() {
  const c = UND.chest; c.open = true; c.t = 0; c.gold.visible = true;
  Snd.fanfare(); P.cheerT = 2;
  PS.burst(c.x, c.y + 1.2, c.z, 70, ['#ffd23f', '#fff3b0', '#7fe8ff', '#ffffff'], 5);
  toast('💰 가라앉은 배에서 보물을 찾았어요! 반짝반짝~');
  say(P, '보물이다! 💰✨', 2.2);
}

// ---------- 헤엄치기 (매 프레임) ----------
function seaMove(dt) {
  if (P.mode !== 'dive' || SPACE.busy) return;
  const inp = moveInput(), p = P.person;
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  const mx = fx * -inp.y + rx * inp.x, mz = fz * -inp.y + rz * inp.x, ml = Math.hypot(mx, mz) || 1;
  const sp = (P.run || keys.ShiftLeft ? 9 : 5.5) * inp.m;
  const vdir = (held.up || keys.Space ? 1 : 0) - (held.down || keys.KeyC ? 1 : 0);
  P.vel.x = damp(P.vel.x, mx / ml * sp, 2.5, dt); P.vel.z = damp(P.vel.z, mz / ml * sp, 2.5, dt);
  P.vel.y = damp(P.vel.y, vdir * 4.5 - 0.25, 2.5, dt);
  P.pos.addScaledVector(P.vel, dt);
  const gy = seaGround(P.pos.x, P.pos.z);
  if (P.pos.y < gy + 0.2) { P.pos.y = gy + 0.2; P.vel.y = Math.max(0, P.vel.y); }
  pushOutBuildings(P.pos, 0.4, P.pos.y);
  if (P.pos.y > UW.y + UND.top) { P.pos.y = UW.y + UND.top; if (vdir > 0) goSurfaceFromSea(); }
  if (inp.m > 0.05) P.heading = angDamp(P.heading, Math.atan2(mx, mz), 6, dt);
  p.phase += dt * (3 + 4 * inp.m);
  pose(p, 'swim', 1, time);
  const tilt = inp.m > 0.1 ? 1.25 - P.vel.y * 0.08 : 0.35 - P.vel.y * 0.05;
  p.b.position.y = 0.6; p.b.rotation.x = clamp(tilt, -0.2, 1.6); p.head.rotation.x = -p.b.rotation.x * 0.7;
  p.g.position.copy(P.pos); p.g.rotation.y = P.heading;
  if (Math.random() < dt * (2 + inp.m * 4)) PS.emit(P.pos.x + rand(-0.2, 0.2), P.pos.y + 1.4, P.pos.z + rand(-0.2, 0.2), rand(-0.2, 0.2), rand(1.2, 2), rand(-0.2, 0.2), 1.4, '#e6f8ff');
}
function seaTick(dt) {
  if (SPACE.mode !== 'sea' || !UND.built) return;
  for (const m of UND.kelp) m.rotation.z = Math.sin(time * 0.9 + m.position.x * 0.3) * 0.12;
  UND.rays.forEach((m, i) => { m.material.opacity = 0.07 + Math.sin(time * 0.6 + i) * 0.03; m.rotation.z = 0.25 + Math.sin(time * 0.2 + i) * 0.05; });
  // 물고기 떼 (가까이 가면 슝 흩어져요)
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const lp = P.pos.clone().sub(UW);
  for (const s of UND.schools) {
    const a = s.ph + time * s.sp, cx = s.cx + Math.cos(a) * s.R, cz = s.cz + Math.sin(a) * s.R, cy = s.y + Math.sin(time * 0.4 + s.ph) * 2;
    const hd = Math.atan2(-Math.sin(a) * s.R * s.sp, Math.cos(a) * s.R * s.sp);
    for (let i = 0; i < s.n; i++) {
      const o = s.offs[i];
      v.set(cx + o[0] + Math.sin(time * 2 + i) * 0.3, cy + o[1], cz + o[2]);
      const dx = v.x - lp.x, dy = v.y - lp.y, dz = v.z - lp.z, d = Math.hypot(dx, dy, dz);
      if (d < 5) v.add(new THREE.Vector3(dx, dy, dz).multiplyScalar((5 - d) / Math.max(d, 0.1) * 0.8));
      v.y = Math.max(v.y, seaH(v.x, v.z) + 0.6);
      e.set(0, hd + Math.sin(time * 6 + i) * 0.15, 0); q.setFromEuler(e);
      mtx.compose(v, q, one); s.im.setMatrixAt(i, mtx);
    }
    s.im.instanceMatrix.needsUpdate = true;
  }
  // 물고기 친구들
  for (const p of UND.pals) {
    p.t += dt; p.happyT = Math.max(0, p.happyT - dt);
    const g = p.g, t = p.t, k = p.d.kind;
    g.position.copy(p.base);
    if (k === 'dolphin') { const a = t * 0.35; g.position.x += Math.cos(a) * 12; g.position.z += Math.sin(a) * 12; g.position.y += Math.sin(t * 1.5) * 1.2; g.rotation.y = -a; g.rotation.x = Math.cos(t * 1.5) * 0.2; }
    else if (k === 'jelly') { g.position.y += Math.sin(t * 0.8) * 1.5; g.scale.set(1 + Math.sin(t * 3) * 0.06, 1 - Math.sin(t * 3) * 0.06, 1 + Math.sin(t * 3) * 0.06); }
    else if (k === 'crab') { g.position.x += Math.sin(t * 0.6) * 3; g.rotation.y = 0; }
    else if (k === 'puffer') { const s = p.happyT > 0 ? 1.35 : 1 + Math.sin(t * 2) * 0.04; g.scale.setScalar(s); g.position.y += 1.2 + Math.sin(t * 1.3) * 0.4; }
    else g.position.y += Math.abs(Math.sin(t * 1.4)) * 0.15;
    if (p.happyT > 0) g.position.y += Math.abs(Math.sin(t * 10)) * 0.4;
    p.pos.copy(g.position).add(UW);
    if (k !== 'dolphin') g.rotation.y = angDamp(g.rotation.y, Math.atan2(lp.x - g.position.x, lp.z - g.position.z), 2, dt);
    if (!p.said && p.pos.distanceTo(P.pos) < 6) {
      p.said = true; say(p, `안녕! 나는 ${p.d.name}야 ${p.d.icon}`, 2.6);
      save.seaPals = save.seaPals || {};
      if (!save.seaPals[p.d.name]) { save.seaPals[p.d.name] = 1; store(); toast(`${p.d.icon} 물고기 친구 ${p.d.name}를 만났어요! (${Object.keys(save.seaPals).length}/${SEA_PALS.length})`); Snd.bell(); }
    }
  }
  const c = UND.chest;
  if (c && c.open && c.t < 1) { c.t = Math.min(1, c.t + dt * 2); c.lid.rotation.x = -c.t * 1.9; }
  if (Math.random() < dt * 6) PS.emit(UW.x + rand(-40, 40), UW.y + rand(0, 4), UW.z + rand(-40, 40), 0, rand(1, 2), 0, 3, '#e6f8ff');
}

// ---------- 용궁 안 ----------
function buildPalaceInt(R, door) {
  const y = 0, W = 20, D = 18, H = 6;
  const x0 = IO.x - W / 2, x1 = IO.x + W / 2, z0 = IO.z - D / 2, z1 = IO.z + D / 2;
  room(R, x0, x1, z0, z1, y, H, '#fff1e0', 'marble', { front: { c: IO.x, w: 2.2, h: 3 } });
  INT.rooms = [{ x0, x1, z0, z1, y, h: H }];
  F(R, 0, y, D / 2, 2.1, 3, 0.14, '#8a1f2c', true);
  // 붉은 기둥과 금빛 장식
  for (const lx of [-6, 6]) for (const lz of [-5, -1, 3, 7]) { FC(R, lx, y, lz, 0.45, H, '#c8283a', true); FC(R, lx, y + H - 0.4, lz, 0.55, 0.3, '#ffcf33'); }
  F(R, 0, y + 0.01, 0.5, 3, 0.02, 15, '#c8283a');
  for (const s of [-1, 1]) F(R, s * 1.55, y + 0.02, 0.5, 0.12, 0.02, 15, '#ffcf33');
  // 옥좌
  F(R, 0, y, -6.6, 8, 0.6, 4, '#ffcf33', true); F(R, 0, y + 0.6, -7.0, 6, 0.5, 3, '#e8b33a', true);
  F(R, 0, y, -4.3, 4, 0.3, 0.8, '#e8b33a');
  F(R, 0, y + 1.1, -7.4, 2.4, 0.5, 1.6, '#c8283a'); F(R, 0, y + 1.6, -8.1, 2.6, 2.2, 0.3, '#ffcf33');
  for (const s of [-1, 1]) F(R, s * 1.25, y + 1.1, -7.4, 0.25, 1.0, 1.6, '#ffcf33');
  // 해·달·산 병풍
  const scr = canvasTex(512, 160, g => {
    g.fillStyle = '#1f6f78'; g.fillRect(0, 0, 512, 160);
    g.fillStyle = '#e9f3ff'; g.beginPath(); g.moveTo(0, 160); for (let i = 0; i <= 5; i++) { g.lineTo(i * 102 + 51, 50 + (i % 2) * 20); g.lineTo(i * 102 + 102, 160); } g.fill();
    g.fillStyle = '#2f8a4a'; g.beginPath(); g.moveTo(0, 160); for (let i = 0; i <= 5; i++) { g.lineTo(i * 102 + 51, 80 + (i % 2) * 20); g.lineTo(i * 102 + 102, 160); } g.fill();
    g.fillStyle = '#e8384f'; g.beginPath(); g.arc(120, 34, 20, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(392, 34, 18, 0, 7); g.fill();
    g.strokeStyle = '#ffcf33'; g.lineWidth = 8; g.strokeRect(4, 4, 504, 152);
  });
  scr.wrapS = scr.wrapT = THREE.ClampToEdgeWrapping;
  const sm = iMesh(new THREE.PlaneGeometry(9, 2.8), new THREE.MeshBasicMaterial({ map: scr }));
  sm.position.set(IO.x, y + 3.3, z0 + 0.18);
  // 여의주와 보물
  FC(R, 4.2, y, -6.2, 0.4, 1.0, '#ffcf33', true);
  FG(R, 4.2, y + 1.35, -6.2, 0.7, 0.7, 0.7, '#bff6ff');
  for (const lx of [-8, 8]) { F(R, lx, y, -6.5, 1.6, 0.9, 1.0, '#8a5e34', true); FB(R, lx, y + 1.0, -6.5, 0.6, '#ffd23f'); }
  for (const lx of [-8.6, 8.6]) for (const lz of [-2, 4]) { FC(R, lx, y, lz, 0.08, 1.6, '#5b3a29'); R.glow.add(G.ball, M(IO.x + lx, y + 1.9, IO.z + lz, 0.6, 0.75, 0.6), C('#ffb347')); }
  for (let i = 0; i < 12; i++) R.glow.add(G.ball, M(IO.x + rand(-9, 9), y + rand(3.5, 5.5), IO.z + rand(-8, 8), 0.12, 0.12, 0.12), C('#dff6ff'));
  // 용왕님과 별주부
  const k = makeDragonKing(); k.g.position.set(IO.x, y + 0.75, IO.z - 7.2); k.g.scale.setScalar(1.15); INT.group.add(k.g);
  const tg = new THREE.Group(); tg.add(new THREE.Mesh(seaPalGeo('turtle'), solidMat)); tg.position.set(IO.x + 2.6, y + 0.6, IO.z - 4.6); tg.rotation.y = -0.4; INT.group.add(tg);
  INT.king = { k, turtle: tg, said: false, busyT: 0, line: 0, pos: new THREE.Vector3(IO.x, y + 1.7, IO.z - 7.2) };
  addItem(0, -3.4, y, '🐉', '용왕님께 가기', kingMenu, 2.4);
  addItem(4.2, -5.0, y, '🔮', '여의주 보기', () => { say(P, '우와~ 반짝반짝 여의주! 🔮', 2); PS.burst(IO.x + 4.2, y + 1.6, IO.z - 6.2, 30, ['#bff6ff', '#ffffff', '#ffd23f'], 2.5); Snd.bell(); });
  addItem(0, D / 2 - 0.9, y, '🚪', '나가기', () => exitInterior(false));
  return { x: IO.x, y, z: IO.z + D / 2 - 2.6, h: Math.PI, f: 0 };
}
const KING_LINES = ['허허, 바닷속 용궁에 온 걸 환영하노라! 🐉', '이 용궁은 바닷속에서 가장 큰 궁궐이란다 🏯', '물고기 친구들과 사이좋게 지내거라 🐠', '별주부는 아주 성실한 신하란다 🐢', '네 웃음소리가 바다를 반짝이게 하는구나 ✨'];
function kingMenu() {
  sheet('🐉 용왕님과 무엇을 할까요?', [
    { icon: '💬', label: '이야기 듣기', sub: '용왕님의 바다 이야기', fn: () => { const K = INT.king; say(K, KING_LINES[K.line++ % KING_LINES.length], 3.2); K.k.act = 'nod'; K.k.actT = 1.5; } },
    { icon: '🙇', label: '공손히 인사 드리기', sub: '안녕하세요, 용왕님!', fn: () => { const K = INT.king; P.bowT = 1.4; say(P, '안녕하세요, 용왕님! 🙇', 1.8); setTimeout(() => { if (INT.king === K) { say(K, '허허허, 예의 바른 아이로구나! 😊', 2.6); K.k.act = 'laugh'; K.k.actT = 1.8; } }, 900); } },
    { icon: '🔮', label: '여의주 선물 받기', sub: '소원을 들어주는 구슬', fn: () => { takeItem('pearl'); say(INT.king, '소중히 간직하거라 🔮', 2.4); } },
    { icon: '🎉', label: '용궁 잔치 열기', sub: '물고기들과 신나는 잔치', fn: kingParty },
  ]);
}
function kingParty() {
  const K = INT.king; if (!K || K.busyT > 0) return;
  K.busyT = 4.5; K.k.act = 'laugh'; K.k.actT = 4.5; P.cheerT = 4.5;
  say(K, '잔치를 열어라~! 🎉', 2.4); say(P, '신난다! 🎶', 2);
  [523, 587, 659, 784, 880, 784, 659, 587, 523, 659, 784, 1047].forEach((f, i) => Snd.tone(f, 0.28, 'triangle', 0.08, 0, i * 0.32));
  for (let i = 0; i < 8; i++) setTimeout(() => { if (INT.king === K) PS.burst(IO.x + rand(-7, 7), rand(2, 5), IO.z + rand(-6, 6), 30, ['#ffd23f', '#ff6f91', '#5fc3ff', '#7dff9a', '#ffffff'], 4); }, i * 500);
}
function palaceIntTick(dt) {
  const K = INT.king; if (!K) return;
  K.busyT = Math.max(0, K.busyT - dt);
  const k = K.k; k.t += dt;
  if (k.actT > 0) { k.actT -= dt; if (k.actT <= 0) k.act = 'idle'; }
  k.body.rotation.set(0, 0, 0); k.body.position.y = 0;
  if (k.act === 'nod') k.body.rotation.x = Math.sin(k.t * 6) * 0.08;
  else if (k.act === 'laugh') { k.body.position.y = Math.abs(Math.sin(k.t * 8)) * 0.12; k.body.rotation.z = Math.sin(k.t * 8) * 0.05; }
  else k.body.rotation.z = Math.sin(k.t * 1.2) * 0.02;
  K.turtle.position.y = 0.6 + (K.busyT > 0 ? Math.abs(Math.sin(k.t * 9)) * 0.4 : 0);
  if (K.busyT > 0) K.turtle.rotation.y += dt * 4;
  if (P.bowT > 0) { P.bowT -= dt; if (P.mode === 'walk') { P.person.b.rotation.x = Math.sin(Math.min(1, (1.4 - P.bowT) / 0.5) * Math.PI / 2) * 0.9 * (P.bowT > 0.3 ? 1 : P.bowT / 0.3); } }
  if (!K.said && Math.hypot(P.pos.x - IO.x, P.pos.z - (IO.z - 7)) < 8) {
    K.said = true; say(K, `허허, ${myName()}(이)로구나! 용궁에 잘 왔도다 🐉`, 3.4); Snd.fanfare();
    toast('🐉 용왕님을 만났어요!'); missionEvent('king');
  }
}
function drawSeaMini(ctx) {
  const sc = 1.0, X = x => 150 + (x - P.pos.x) * sc, Z = z => 150 + (z - P.pos.z) * sc;
  ctx.fillStyle = '#0d5a8c'; ctx.fillRect(0, 0, 300, 300);
  ctx.font = '22px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('🏯', X(UW.x + UND.palace.x), Z(UW.z + UND.palace.z));
  for (const p of UND.pals) ctx.fillText(p.d.icon, X(p.pos.x), Z(p.pos.z));
  if (UND.chest) ctx.fillText('💰', X(UND.chest.x), Z(UND.chest.z));
}

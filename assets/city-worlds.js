'use strict';
// ===== 꼬마 시티 탐험 (새 세계): 🌙 꿈나라 · 🦖 공룡 시대 · 🚀 미래 도시 =====
// 꿈나라는 우리 집 침대에서 잠들면 가요. 공룡 시대와 미래 도시는 타임머신으로 가요.
// 세계마다 마을에서 아주 높은 곳에 따로 있어요.
const XW = {
  dream: { name: '꿈나라', icon: '🌙', O: new THREE.Vector3(0, 60000, 0), built: false, group: null },
  dino: { name: '공룡 시대', icon: '🦖', O: new THREE.Vector3(0, 70000, 0), built: false, group: null },
  future: { name: '미래 도시', icon: '🚀', O: new THREE.Vector3(0, 80000, 0), built: false, group: null },
};
const isXW = m => !!XW[m];
// ---------- 땅 ----------
function dreamH(x, z) { return Math.sin(x * 0.04) * Math.cos(z * 0.035) * 1.4 + Math.sin((x + z) * 0.017) * 0.8; }
function dinoH(x, z) {
  const d = Math.hypot(x, z);
  let h = (Math.sin(x * 0.03) * Math.cos(z * 0.028) * 2.2 + Math.sin((x - z) * 0.013) * 1.5) * sstep(clamp((d - 40) / 40, 0, 1));
  const vd = Math.hypot(x, z + 220); if (vd < 90) h += 55 * Math.pow(1 - vd / 90, 1.6) - (vd < 14 ? (14 - vd) * 1.2 : 0);
  return h;
}
const futureH = () => 0;
const XH = { dream: dreamH, dino: dinoH, future: futureH };
function xwGround(mode, x, z, y) {
  const W = XW[mode], O = W.O;
  let g = O.y + XH[mode](x - O.x, z - O.z);
  if (y !== undefined && W.plats) for (const p of W.plats) if (Math.hypot(x - p.x, z - p.z) < p.r && y >= p.top - 0.7 && p.top > g) g = p.top;
  return g;
}
function makeTerrain(group, size, seg, hFn, colFn, mat0) {
  const tg = new THREE.PlaneGeometry(size, size, seg, seg).rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, cols = new Float32Array(tp.count * 3), c = new THREE.Color();
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i), h = hFn(x, z); tp.setY(i, h); colFn(c, x, z, h); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b; }
  tg.setAttribute('color', new THREE.BufferAttribute(cols, 3)); tg.computeVertexNormals();
  const m = new THREE.Mesh(tg, mat0 || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.receiveShadow = true; group.add(m);
  return m;
}
const xwCol = (O, x0, x1, z0, z1, h) => SPACE.cols.push({ x0: O.x + x0, x1: O.x + x1, z0: O.z + z0, z1: O.z + z1, h: O.y + h });

// ---------- ⏳ 타임머신 ----------
function timeMachineGeo(b, gl, x, y, z) {
  b.add(G.cyl, M(x, y + 0.2, z, 7, 0.4, 7), C('#5b6474'));
  gl.add(G.cyl, M(x, y + 0.42, z, 5.6, 0.06, 5.6), C('#7fe8ff'));
  const ring = new THREE.TorusGeometry(2.6, 0.32, 10, 36);
  b.add(ring, M(x, y + 3.0, z, 1, 1, 1), C('#d4af37'));
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; gl.add(G.ball, M(x + Math.cos(a) * 2.6, y + 3.0 + Math.sin(a) * 2.6, z + 0.3, 0.3, 0.3, 0.3), C(k % 3 ? '#7fe8ff' : '#ffd23f')); }
  for (const s of [-1, 1]) b.add(G.box, M(x + s * 2.6, y + 0.9, z, 0.5, 1.4, 0.6), C('#5b6474'));
  b.add(G.cyl, M(x, y + 6.3, z, 1.2, 0.2, 1.2, 0, Math.PI / 2), C('#ffffff')); b.add(G.box, M(x, y + 6.45, z + 0.12, 0.06, 0.5, 0.04), C('#2d3436')); b.add(G.box, M(x + 0.15, y + 6.3, z + 0.12, 0.35, 0.06, 0.04), C('#2d3436'));
}
const TM = { town: null, spots: {}, busy: false };
function timeMachineTown() {
  if (!world || !world.pad) return null;
  if (TM.world === world) return TM.town;
  TM.world = world;
  const x = world.pad.x, z = world.pad.z + 18, y = 0.25;
  const b = new Batch(), gl = new Batch(); timeMachineGeo(b, gl, x, y, z);
  const g = new THREE.Group(); g.add(new THREE.Mesh(b.build(), solidMat)); g.add(new THREE.Mesh(gl.build(), glowMat));
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.26), signMat('⏳ 타임머신', '#2b1d55', '#7fe8ff')); sg.position.set(x, y + 7.6, z + 0.1); g.add(sg);
  world.group.add(g);
  TM.town = { x, y, z };
  return TM.town;
}
function timeMenu() {
  const here = SPACE.mode || 'now';
  const opts = [];
  if (here !== 'dino') opts.push({ icon: '🦖', label: '공룡 시대', sub: '아주아주 먼 옛날, 공룡들이 살던 때', fn: () => timeGo('dino') });
  if (here !== 'future') opts.push({ icon: '🚀', label: '미래 도시', sub: '하늘을 나는 자동차와 로봇 친구', fn: () => timeGo('future') });
  if (here !== 'now') opts.push({ icon: '🏙️', label: '지금으로 돌아가기', sub: '우리 마을로', fn: () => timeGo('now') });
  sheet('⏳ 타임머신을 타고 어디로 갈까요?', opts);
}
function timeGo(dest) {
  if (TM.busy) return;
  if (P.hero) { if (P.mode === 'fly') P.mode = 'walk'; setSuit(false); heroReset(); }
  TM.busy = true;
  if (typeof netSend === 'function') netSend({ t: 'trip', id: NET.myId, dest: 'tm:' + dest });
  Snd.tone(200, 1.4, 'sawtooth', 0.06, 1600); Snd.tone(1600, 1.4, 'sine', 0.05, 200, 0.2);
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; PS.emit(P.pos.x + Math.cos(a) * 1.5, P.pos.y + 1 + Math.sin(i) , P.pos.z + Math.sin(a) * 1.5, -Math.sin(a) * 4, 2, Math.cos(a) * 4, 0.8, pick(['#7fe8ff', '#ffd23f', '#ffffff'])); }
  travel(dest === 'dino' ? '🦖 슈우웅~ 아주 먼 옛날로!' : dest === 'future' ? '🚀 슈우웅~ 먼 미래로!' : '🏙️ 슈우웅~ 지금으로!', () => {
    TM.busy = false;
    if (dest === 'now') {
      restoreEarthEnv(); moveCompsHere(world.group);
      const t = timeMachineTown(); P.pos.set(t.x + 2.5, groundAt(t.x + 2.5, t.z + 4), t.z + 4);
      toast('🏙️ 지금의 우리 마을로 돌아왔어요!');
    } else {
      xwEnter(dest);
      const s = TM.spots[dest]; P.pos.set(s.x + 2.5, xwGround(dest, s.x + 2.5, s.z + 4), s.z + 4);
      toast(dest === 'dino' ? '🦖 공룡 시대에 왔어요! 공룡 엄마의 알을 찾아 주고, 목 긴 공룡을 타 봐요' : '🚀 미래 도시에 왔어요! 로봇 볼트의 배터리를 찾아 줘요');
    }
    P.mode = 'walk'; P.vel.set(0, 0, 0); P.onGround = true; P.heading = Math.PI;
    cam.yaw = 0; cam.pitch = 0.3; cam.tDist = 10; cam.lastDrag = time;
  });
}
function xwEnter(mode) {
  if (!SPACE.built) buildSpace();
  const W = XW[mode];
  if (!W.built) { ({ dream: buildDream, dino: buildDino, future: buildFuture, toy: buildToy })[mode](); W.built = true; }
  setSpaceEnv(mode);
  moveCompsHere(scene);
}
function xwEnv(mode) {
  sky.visible = true; scene.background = null; SPACE.stars.visible = false;
  camera.far = ENV.far; camera.updateProjectionMatrix();
  if (mode === 'dream') {
    setSky('#7a5cff', '#ffc4ec'); scene.fog.color.set('#f6d6ff'); scene.fog.near = 70; scene.fog.far = 420;
    hemi.color.set('#fff0ff'); hemi.groundColor.set('#b98cff'); hemi.intensity = 1.5;
    SPACE.stars.visible = true; SPACE.stars.material.opacity = 0.8;
  } else if (mode === 'dino') {
    setSky('#7fc3ff', '#ffe9c4'); scene.fog.color.set('#e9f0d0'); scene.fog.near = 90; scene.fog.far = 520;
    hemi.color.set('#fff8e8'); hemi.groundColor.set('#6a8a3a'); hemi.intensity = 1.6;
  } else if (mode === 'toy') {
    sky.visible = false; scene.background = new THREE.Color('#e9d6b8'); scene.fog.color.set('#e9d6b8'); scene.fog.near = 90; scene.fog.far = 320;
    hemi.color.set('#fff6e6'); hemi.groundColor.set('#a8865a'); hemi.intensity = 1.6;
  } else {
    setSky('#0b0f3a', '#5a2a9a'); scene.fog.color.set('#3a2a7a'); scene.fog.near = 80; scene.fog.far = 480;
    hemi.color.set('#bfe6ff'); hemi.groundColor.set('#3a1a6a'); hemi.intensity = 1.3;
    SPACE.stars.visible = true; SPACE.stars.material.opacity = 0.6;
  }
}

// ---------- 🌙 꿈나라 ----------
function buildDream() {
  const W = XW.dream, O = W.O, g = W.group = new THREE.Group(); g.position.copy(O); g.visible = false; scene.add(g);
  makeTerrain(g, 500, 100, dreamH, (c, x, z, h) => c.set(Math.sin(x * 0.02 + z * 0.01) > 0 ? '#ffd6f0' : '#e6d6ff').offsetHSL(0, 0, h * 0.01));
  const b = new Batch(), gl = new Batch(), r = srand(61);
  W.plats = [];
  // 솜사탕 구름 (밟으면 통통 튀어요)
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + r(), d = 14 + r() * 50, x = Math.cos(a) * d, z = Math.sin(a) * d, top = 3 + i * 1.6 + r() * 2, rr = 2.6 + r() * 2;
    const col = pick(['#ffffff', '#ffd1ec', '#d6ecff', '#fff3c4']);
    for (let k = 0; k < 5; k++) b.add(G.ball, M(x + Math.cos(k * 1.3) * rr * 0.5, top - 0.6, z + Math.sin(k * 1.3) * rr * 0.5, rr * 1.3, 1.2, rr * 1.3), C(col));
    W.plats.push({ x: O.x + x, z: O.z + z, top: O.y + top, r: rr * 1.1, bounce: true });
  }
  // 사탕 나무
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = 20 + r() * 120, x = Math.cos(a) * d, z = Math.sin(a) * d, y = dreamH(x, z), h = 3 + r() * 3;
    for (let k = 0; k < h / 0.5; k++) b.add(G.cyl, M(x, y + k * 0.5 + 0.25, z, 0.35, 0.5, 0.35), C(k % 2 ? '#ffffff' : '#ff4f6d'));
    const cc = pick(['#ff8fc8', '#7fe8ff', '#ffd23f', '#a6ff8a', '#c79cff']);
    b.add(G.cyl, M(x, y + h + 1.1, z, 2.6, 0.5, 2.6, 0, Math.PI / 2), C(cc)); b.add(G.cyl, M(x, y + h + 1.1, z + 0.02, 1.6, 0.52, 1.6, 0, Math.PI / 2), C('#ffffff')); b.add(G.cyl, M(x, y + h + 1.1, z + 0.04, 0.8, 0.54, 0.8, 0, Math.PI / 2), C(cc));
    xwCol(O, x - 0.25, x + 0.25, z - 0.25, z + 0.25, y + h);
  }
  for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 220, z = (r() - 0.5) * 220; b.add(G.sph, M(x, dreamH(x, z) + 0.3, z, 0.9, 0.7, 0.9), C(pick(['#ff4f6d', '#ffd23f', '#7dff9a', '#5fc3ff', '#b98cff']))); }
  // 커다란 케이크 집
  const kx = -30, kz = -40, ky = dreamH(kx, kz);
  b.add(G.cyl, M(kx, ky + 2, kz, 16, 4, 16), C('#f2c48a')); b.add(G.cyl, M(kx, ky + 4.15, kz, 16.3, 0.4, 16.3), C('#ffffff'));
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; b.add(G.ball, M(kx + Math.cos(a) * 8.1, ky + 3.8, kz + Math.sin(a) * 8.1, 0.8, 1.2, 0.8), C('#ffffff')); }
  b.add(G.cyl, M(kx, ky + 6, kz, 11, 3.6, 11), C('#ff9ad5')); b.add(G.cyl, M(kx, ky + 7.9, kz, 11.3, 0.4, 11.3), C('#ffffff'));
  for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; b.add(G.cyl, M(kx + Math.cos(a) * 3, ky + 9, kz + Math.sin(a) * 3, 0.4, 2, 0.4), C(pick(['#5fc3ff', '#ffd23f', '#7dff9a']))); gl.add(G.ball, M(kx + Math.cos(a) * 3, ky + 10.3, kz + Math.sin(a) * 3, 0.35, 0.55, 0.35), C('#ffb347')); }
  b.add(G.ball, M(kx, ky + 8.6, kz, 2, 1.6, 2), C('#e8384f'));
  b.add(G.box, M(kx, ky + 1.3, kz + 8.05, 2, 2.6, 0.2), C('#8a5a33'));
  W.plats.push({ x: O.x + kx, z: O.z + kz, top: O.y + ky + 4.35, r: 7.6 }, { x: O.x + kx, z: O.z + kz, top: O.y + ky + 8.1, r: 5.2 });
  xwCol(O, kx - 5.6, kx + 5.6, kz - 5.6, kz + 5.6, ky + 4.3);
  // 양 울타리
  const fx = 22, fz = 18, fy = dreamH(fx, fz);
  for (let k = -4; k <= 4; k++) b.add(G.box, M(fx + k * 0.8, fy + 0.6, fz, 0.12, 1.2, 0.12), C('#ffffff'));
  for (const yy of [0.5, 1.0]) b.add(G.box, M(fx, fy + yy, fz, 7.2, 0.1, 0.06), C('#ffffff'));
  W.fence = { x: O.x + fx, z: O.z + fz, y: O.y + fy, count: 0 };
  // 거꾸로 섬 (하늘에 뒤집혀 떠 있어요)
  const ux = 40, uz = -30, uy = 42;
  b.add(G.cone, M(ux, uy + 3, uz, 18, 7, 18, 0, 0), C('#9a7a5a')); b.add(G.cyl, M(ux, uy - 0.2, uz, 18, 1, 18), C('#a6e88a'));
  for (let k = 0; k < 3; k++) { b.add(G.cyl, M(ux - 4 + k * 4, uy - 2.2, uz, 0.4, 3.4, 0.4), C('#8a5a33')); b.add(G.ball, M(ux - 4 + k * 4, uy - 4.6, uz, 2.6, 2.2, 2.6), C('#5cbf4a')); }
  b.add(G.box, M(ux + 4, uy - 2, uz + 4, 3, 3, 3), C('#fff1e0')); b.add(G.pyr, M(ux + 4, uy - 4.2, uz + 4, 4, 1.6, 4, 0, Math.PI), C('#e8384f'));
  const us = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.54), signMat('🙃 거꾸로 섬', '#7a5cff', '#ffffff')); us.position.set(ux, uy + 1, uz + 9.1); g.add(us);
  // 큰 달
  const moon = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: '#fff6c4', fog: false })); moon.scale.setScalar(40); moon.position.set(-150, 160, -380); g.add(moon);
  gl.add(G.ball, M(0, 0.3, 0, 0.1, 0.1, 0.1), C('#ffffff'));
  g.add(new THREE.Mesh(b.build(), solidMat)); g.add(new THREE.Mesh(gl.build(), glowMat));
  // 양들
  const sb = new Batch();
  sb.add(G.ball, M(0, 0.7, 0, 1.1, 0.9, 1.4), C('#ffffff'));
  for (let k = 0; k < 6; k++) sb.add(G.ball, M(Math.cos(k) * 0.4, 0.95 + Math.sin(k * 2) * 0.1, Math.sin(k) * 0.5, 0.6, 0.5, 0.6), C('#fffaf0'));
  sb.add(G.ball, M(0, 0.8, 0.8, 0.45, 0.5, 0.45), C('#2d3436'));
  for (const s of [-1, 1]) { sb.add(G.ball, M(s * 0.12, 0.9, 1.0, 0.1, 0.12, 0.06), C('#ffffff')); sb.add(G.cyl, M(s * 0.3, 0.2, s * 0.4, 0.14, 0.4, 0.14), C('#2d3436')); sb.add(G.cyl, M(-s * 0.3, 0.2, s * 0.4, 0.14, 0.4, 0.14), C('#2d3436')); }
  const sgeo = sb.build();
  W.sheep = [];
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(sgeo, solidMat); m.castShadow = true; g.add(m); W.sheep.push({ m, t: i * 1.4 }); }
  // 꿈 조각 (구름 위에 반짝)
  W.shards = [];
  const shardGeo = new THREE.OctahedronGeometry(0.5, 0), shardM = new THREE.MeshBasicMaterial({ color: '#fff27a' });
  [1, 4, 7, 10, 13, 15].forEach(i => { const p = W.plats[i]; const m = new THREE.Mesh(shardGeo, shardM); m.position.set(p.x - O.x, p.top - O.y + 1.2, p.z - O.z); g.add(m); W.shards.push({ m, got: false }); });
  TM.spots.dream = { x: O.x, z: O.z + 30 };
}
function goDream() {
  if (!SPACE.built) buildSpace();
  travel('💤 스르르… 꿈나라로', () => {
    if (INT.active) { clearInterior(); INT.pal = null; INT.king = null; INT.spaceMode = null; }
    P.rest = null; P.person.b.rotation.set(0, 0, 0);
    xwEnter('dream');
    const W = XW.dream; W.shards.forEach(s => { s.got = false; s.m.visible = true; }); W.got = 0;
    P.pos.set(W.O.x, xwGround('dream', W.O.x, W.O.z + 30) + 12, W.O.z + 30); P.vel.set(0, -2, 0); P.mode = 'walk'; P.onGround = false;
    cam.yaw = 0; cam.pitch = 0.3; cam.tDist = 11; cam.lastDrag = time;
    toast('🌙 꿈나라에 왔어요! 솜사탕 구름을 밟으면 통통~ 꿈 조각 6개를 모아 봐요');
  });
}
function wakeUp() {
  travel('☀️ 잘 잤다! 쭈욱~', () => {
    restoreEarthEnv(); moveCompsHere(world.group);
    const d = myHomeDoor();
    if (d) { buildInterior(d, 0, false); P.pos.set(IO.x + 8.9, 0, IO.z + 5.4); P.heading = Math.PI / 2; }
    P.mode = 'walk'; P.vel.set(0, 0, 0); P.onGround = true; cam.tDist = 5;
    const W = XW.dream;
    if (W.got >= W.shards.length) { setTimeout(() => { takeItem('dreamlamp'); toast('🌙 꿈 조각을 다 모아서 꿈 램프가 생겼어요! 장식장에 있어요'); }, 600); }
    else toast('☀️ 잘 잤어요! 꿈속에서 본 것들이 생각나요');
  });
}
function sleepPrompt() {
  if (!(INT.active && INT.kind === 'home' && INT.door === myHomeDoor())) return;
  setTimeout(() => { if (P.mode === 'rest' && P.rest && P.rest.kind === 'sleep') sheet('💤 꿈나라로 갈까요?', [{ icon: '🌙', label: '꿈나라로 가기', sub: '솜사탕 구름, 케이크 집, 거꾸로 섬', fn: goDream }, { icon: '😴', label: '그냥 푹 자기', sub: '', fn: () => {} }]); }, 1400);
}

// ---------- 🦖 공룡 시대 ----------
const DINO_GEO = {};
function dinoGeo(kind) {
  if (DINO_GEO[kind]) return DINO_GEO[kind];
  const b = new Batch();
  const eyes = (x, y, z, s) => { for (const sx of [-1, 1]) { b.add(G.ball, M(x + sx * s * 0.9, y, z, s * 0.6, s * 0.7, s * 0.3), C('#ffffff')); b.add(G.ball, M(x + sx * s * 0.95, y, z + s * 0.12, s * 0.35, s * 0.4, s * 0.2), C('#1b1f2a')); } };
  if (kind === 'longneck') {
    const Gc = C('#7bbf6a'), L = C('#b9e3a6');
    b.add(G.ball, M(0, 4, 0, 5, 4, 8), Gc); b.add(G.ball, M(0, 3.4, 0.3, 4, 2.6, 6.6), L);
    for (const [sx, sz] of [[1, 2.4], [-1, 2.4], [1, -2.4], [-1, -2.4]]) b.add(G.cyl, M(sx * 1.6, 1.4, sz, 1.3, 3, 1.3), Gc);
    for (let k = 0; k < 7; k++) b.add(G.ball, M(0, 5 + k * 1.05, 3.6 + k * 0.6, 1.5 - k * 0.07, 1.5 - k * 0.07, 1.5 - k * 0.07), Gc);
    b.add(G.ball, M(0, 12.6, 8.2, 1.6, 1.2, 2.2), Gc); eyes(0, 12.9, 8.9, 0.42);
    for (let k = 0; k < 7; k++) b.add(G.ball, M(0, 3.6 - k * 0.35, -4.2 - k * 1.1, 1.6 - k * 0.2, 1.6 - k * 0.2, 1.6 - k * 0.2), Gc);
    b.add(G.box, M(0, 6.1, -0.5, 2.4, 0.3, 2.6), C('#c0834a'));
  } else if (kind === 'trex') {
    const Or = C('#e07b39');
    b.add(G.ball, M(0, 3.2, 0, 2.4, 2.8, 3.6), Or);
    for (const s of [-1, 1]) { b.add(G.cyl, M(s * 0.9, 1.2, -0.2, 0.9, 2.4, 1.1), Or); b.add(G.ball, M(s * 0.9, 0.15, 0.4, 0.9, 0.3, 1.4), Or); b.add(G.cyl, M(s * 0.9, 3.3, 1.6, 0.25, 0.9, 0.25, 0, 0.8), Or); }
    b.add(G.ball, M(0, 5.2, 1.8, 2.0, 1.8, 2.8), Or); b.add(G.box, M(0, 4.6, 2.9, 1.6, 0.25, 1.4), C('#ffffff'));
    eyes(0, 5.8, 2.9, 0.34);
    for (let k = 0; k < 6; k++) b.add(G.ball, M(0, 3.0 - k * 0.2, -2 - k * 0.9, 1.8 - k * 0.25, 1.8 - k * 0.25, 1.8 - k * 0.25), Or);
  } else if (kind === 'tri') {
    const Bl = C('#5fa3d9');
    b.add(G.ball, M(0, 1.8, 0, 2.6, 2.2, 4), Bl);
    for (const [sx, sz] of [[1, 1.3], [-1, 1.3], [1, -1.3], [-1, -1.3]]) b.add(G.cyl, M(sx * 0.9, 0.6, sz, 0.8, 1.3, 0.8), Bl);
    b.add(G.ball, M(0, 2.4, 2.4, 1.6, 1.5, 1.8), Bl);
    b.add(G.cyl, M(0, 3.0, 2.0, 3.2, 0.3, 2.6, 0, -1.0), C('#ffb347'));
    for (const s of [-1, 1]) b.add(G.cone, M(s * 0.5, 3.0, 3.1, 0.25, 1.2, 0.25, 0, 1.2), C('#fff3d6'));
    b.add(G.cone, M(0, 2.4, 3.4, 0.22, 0.6, 0.22, 0, 1.4), C('#fff3d6'));
    eyes(0, 2.7, 3.15, 0.3);
    b.add(G.cone, M(0, 1.6, -2.6, 0.9, 2, 0.9, 0, -1.4), Bl);
  } else if (kind === 'ptero') {
    const Pu = C('#b07ad9');
    b.add(G.ball, M(0, 0, 0, 0.8, 0.7, 2), Pu); b.add(G.cone, M(0, 0.4, 1.4, 0.4, 1.4, 0.4, 0, 1.2), Pu); b.add(G.cone, M(0, 0.5, 0.6, 0.2, 1.0, 0.6, 0, -0.8), C('#ff8a3d'));
    eyes(0, 0.45, 1.0, 0.18);
  } else if (kind === 'baby') {
    const Gc = C('#a6e88a');
    b.add(G.ball, M(0, 0.45, 0, 0.6, 0.6, 0.8), Gc); b.add(G.ball, M(0, 0.85, 0.35, 0.55, 0.5, 0.55), Gc); eyes(0, 0.95, 0.6, 0.12);
    b.add(G.cone, M(0, 0.4, -0.5, 0.3, 0.6, 0.3, 0, -1.3), Gc);
  }
  return DINO_GEO[kind] = b.build();
}
function buildDino() {
  const W = XW.dino, O = W.O, g = W.group = new THREE.Group(); g.position.copy(O); g.visible = false; scene.add(g);
  makeTerrain(g, 600, 120, dinoH, (c, x, z, h) => h > 20 ? c.set('#7a5a44').lerp(new THREE.Color('#3a2a22'), clamp((h - 20) / 30, 0, 1)) : c.set(Math.sin(x * 0.05) * Math.cos(z * 0.04) > 0.3 ? '#c9b07a' : '#6fbf4a').offsetHSL(0, 0, (Math.random() - 0.5) * 0.04));
  const b = new Batch(), gl = new Batch(), r = srand(83);
  for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, d = 25 + r() * 160, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x, z + 220) < 95 || Math.hypot(x, z - 20) < 14) continue; palm(b, x, dinoH(x, z), z, 1.2 + r() * 0.8); xwCol(O, x - 0.4, x + 0.4, z - 0.4, z + 0.4, dinoH(x, z) + 6); }
  for (let i = 0; i < 90; i++) { const x = (r() - 0.5) * 300, z = (r() - 0.5) * 300; if (Math.hypot(x, z + 220) < 95) continue; const y = dinoH(x, z); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.3; b.add(G.box, M(x + Math.sin(a) * 0.5, y + 0.5, z + Math.cos(a) * 0.5, 0.35, 0.05, 1.6, a, 0.7), C(k % 2 ? '#3fae49' : '#2f8a3a')); } }
  gl.add(G.cyl, M(0, dinoH(0, -220) + 1, -220, 22, 1.2, 22), C('#ff5a1f'));
  // 둥지
  const nx = 30, nz = -28, ny = dinoH(nx, nz);
  b.add(G.cyl, M(nx, ny + 0.3, nz, 4.6, 0.6, 4.6), C('#a0784a')); b.add(G.cyl, M(nx, ny + 0.45, nz, 3.2, 0.5, 3.2), C('#7a5a34'));
  for (let k = 0; k < 2; k++) b.add(G.ball, M(nx + (k - 0.5) * 0.8, ny + 0.85, nz, 0.7, 0.9, 0.7), C('#fff3d6'));
  W.nest = { x: O.x + nx, z: O.z + nz, y: O.y + ny };
  // 타임머신
  const tx = 0, tz = 20, ty = dinoH(tx, tz);
  timeMachineGeo(b, gl, tx, ty, tz); TM.spots.dino = { x: O.x + tx, z: O.z + tz, y: O.y + ty };
  g.add(new THREE.Mesh(b.build(), solidMat)); g.add(new THREE.Mesh(gl.build(), glowMat));
  // 공룡들
  const mk = (kind, x, z, s = 1) => { const m = new THREE.Mesh(dinoGeo(kind), solidMat); m.castShadow = true; m.scale.setScalar(s); m.position.set(x, dinoH(x, z), z); g.add(m); return m; };
  W.dinos = [
    { kind: 'longneck', m: mk('longneck', 40, 20), path: { cx: 10, cz: 10, r: 45, sp: 0.05 }, t: 0, name: '목 긴 공룡' },
    { kind: 'trex', m: mk('trex', -40, 10), path: { cx: -40, cz: 10, r: 18, sp: -0.12 }, t: 2, name: '꼬마 티라노' },
    { kind: 'tri', m: mk('tri', nx + 5, nz + 3), path: null, t: 0, name: '엄마 트리케라' },
  ];
  W.pteros = []; for (let i = 0; i < 4; i++) { const m = mk('ptero', 0, 0, 1.6); W.pteros.push({ m, a: i * 1.6, r: 40 + i * 15, h: 30 + i * 6 }); }
  // 잃어버린 알
  const egg = new THREE.Mesh(G.ball, new THREE.MeshStandardMaterial({ color: '#fff3d6', roughness: 0.6 })); egg.scale.set(0.7, 0.9, 0.7);
  const ex = -70, ez = 60; egg.position.set(ex, dinoH(ex, ez) + 0.45, ez); g.add(egg);
  for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(G.ball, mat('#7bbf6a')); sp.scale.set(0.15, 0.15, 0.05); sp.position.set(Math.cos(k * 1.3) * 0.33, (k % 3 - 1) * 0.25, Math.sin(k * 1.3) * 0.33); sp.lookAt(0, 0, 0); egg.add(sp); }
  W.egg = { m: egg, state: 'lost', x: O.x + ex, z: O.z + ez };
}
// ---------- 🚀 미래 도시 ----------
function buildFuture() {
  const W = XW.future, O = W.O, g = W.group = new THREE.Group(); g.position.copy(O); g.visible = false; scene.add(g);
  const grid = canvasTex(256, 256, gg => { gg.fillStyle = '#141a40'; gg.fillRect(0, 0, 256, 256); gg.strokeStyle = '#3df0ff'; gg.lineWidth = 3; gg.strokeRect(0, 0, 256, 256); gg.strokeStyle = 'rgba(160,80,255,0.6)'; gg.lineWidth = 1.5; gg.beginPath(); gg.moveTo(128, 0); gg.lineTo(128, 256); gg.moveTo(0, 128); gg.lineTo(256, 128); gg.stroke(); });
  grid.repeat.set(100, 100);
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: grid, roughness: 0.4, metalness: 0.3, emissive: '#101030', emissiveMap: grid, emissiveIntensity: 0.6 }));
  gm.receiveShadow = true; g.add(gm);
  const b = new Batch(), gl = new Batch(), r = srand(97);
  // 빛나는 빌딩
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2, d = 30 + r() * 170, x = Math.cos(a) * d, z = Math.sin(a) * d, w = 6 + r() * 8, h = 15 + r() * 55;
    if (Math.abs(x) < 8 || Math.abs(z) < 8) continue;
    const c = pick(['#dfe6f5', '#c9d6ff', '#e9dcff', '#cfeff5']);
    b.add(G.cyl, M(x, h / 2, z, w, h, w), C(c));
    b.add(G.ball, M(x, h, z, w, w * 0.5, w), C(c));
    for (let k = 1; k < h / 4; k++) gl.add(G.cyl, M(x, k * 4, z, w + 0.1, 0.35, w + 0.1), C(pick(['#3df0ff', '#ff5adc', '#ffe066'])));
    xwCol(O, x - w * 0.45, x + w * 0.45, z - w * 0.45, z + w * 0.45, h + w * 0.25);
  }
  // 움직이는 길
  W.belts = [];
  for (const [x, z, ry, len] of [[0, -30, 0, 50], [-30, 0, Math.PI / 2, 50]]) {
    b.add(G.box, M(x, 0.05, z, ry ? len : 3, 0.1, ry ? 3 : len), C('#2a2f5a'));
    for (let k = -len / 2 + 2; k < len / 2; k += 4) gl.add(G.box, M(x + (ry ? k : 0), 0.12, z + (ry ? 0 : k), ry ? 1.2 : 0.5, 0.02, ry ? 0.5 : 1.2), C('#3df0ff'));
    W.belts.push({ x: O.x + x, z: O.z + z, ry, len, dir: ry ? [1, 0] : [0, -1] });
  }
  // 점프대
  W.jumps = [];
  for (const [x, z] of [[15, 15], [-18, -16], [24, -40]]) { gl.add(G.cyl, M(x, 0.1, z, 3, 0.2, 3), C('#ff5adc')); W.jumps.push({ x: O.x + x, z: O.z + z }); }
  // 타임머신
  timeMachineGeo(b, gl, 0, 0, 20); TM.spots.future = { x: O.x, z: O.z + 20, y: O.y };
  g.add(new THREE.Mesh(b.build(), solidMat)); g.add(new THREE.Mesh(gl.build(), glowMat));
  // 하늘을 나는 자동차
  const cb = new Batch();
  cb.add(G.ball, M(0, 0, 0, 2, 1, 4), C('#ffffff')); cb.add(G.ball, M(0, 0.4, 0.3, 1.5, 0.8, 2), C('#7fe8ff'));
  const cgeo = cb.build();
  W.cars = []; for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(cgeo, solidMat); const glow = new THREE.Mesh(G.ball, new THREE.MeshBasicMaterial({ color: pick(['#3df0ff', '#ff5adc', '#ffe066']) })); glow.scale.set(1.6, 0.2, 3.4); glow.position.y = -0.5; m.add(glow); g.add(m); W.cars.push({ m, a: r() * 6.3, r: 30 + r() * 80, h: 8 + r() * 25, sp: (0.1 + r() * 0.15) * (i % 2 ? 1 : -1) }); }
  // 로봇
  const rb = new Batch();
  rb.add(G.box, M(0, 0.9, 0, 0.9, 1.0, 0.6), C('#d9dde6')); rb.add(G.ball, M(0, 1.7, 0, 0.8, 0.7, 0.7), C('#d9dde6'));
  for (const s of [-1, 1]) { rb.add(G.ball, M(s * 0.17, 1.75, 0.32, 0.18, 0.12, 0.06), C('#3df0ff')); rb.add(G.cyl, M(s * 0.55, 1.0, 0, 0.18, 0.7, 0.18), C('#9aa3b5')); rb.add(G.cyl, M(s * 0.22, 0.25, 0, 0.22, 0.5, 0.22), C('#9aa3b5')); }
  rb.add(G.cyl, M(0, 2.2, 0, 0.05, 0.4, 0.05), C('#2d3436')); rb.add(G.ball, M(0, 2.42, 0, 0.16, 0.16, 0.16), C('#ff5adc'));
  rb.add(G.cyl, M(0, 1.0, 0.31, 0.35, 0.02, 0.35, 0, Math.PI / 2), C('#ffe066'));
  const rgeo = rb.build();
  W.robots = [];
  const lines = [['삐빅! 미래 도시에 온 걸 환영해요 🤖', '하늘을 나는 자동차 멋지죠? 🚗✨', '움직이는 길을 타 봐요!'], ['삐리리~ 나는 청소 로봇이에요 🧹', '분홍 점프대를 밟으면 슝! 🚀'], ['안녕하세요! 저는 안내 로봇이에요 📢', '미래에는 모두 사이좋게 지내요 💕']];
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(rgeo, solidMat); m.castShadow = true; g.add(m); W.robots.push({ m, pos: new THREE.Vector3(), a: i * 1.5, r: 8 + i * 6, name: i === 0 ? '볼트' : pick(['삐삐', '로보', '띠띠']), lines: i === 0 ? null : lines[i - 1], line: 0, said: false }); }
  // 볼트의 배터리 세 개
  W.bats = [[40, 35], [-45, -40], [10, -70]].map(([x, z]) => { const m = new THREE.Mesh(G.cyl, new THREE.MeshBasicMaterial({ color: '#7dff9a' })); m.scale.set(0.5, 0.9, 0.5); m.position.set(x, 0.8, z); g.add(m); return { m, got: false }; });
  W.quest = 'start';
}
// ---------- 매 프레임 ----------
function xwInteract() {
  const mode = SPACE.mode, W = XW[mode]; if (!W || P.mode !== 'walk') return null;
  if (mode === 'toy') return toyInteract();
  const s = TM.spots[mode];
  if (s && mode !== 'dream' && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 4.5) return { type: 'xw', icon: '⏳', label: '타임머신 타기', fn: timeMenu };
  if (mode === 'dream') {
    if (Math.hypot(W.fence.x - P.pos.x, W.fence.z - P.pos.z) < 6) return { type: 'xw', icon: '🐑', label: '양 세기', fn: () => { W.count++; say(P, `양 ${W.count}마리… 하암~ 😪`, 1.8); Snd.tone(392 + W.count * 10, 0.3, 'sine', 0.08); if (W.count % 5 === 0) toast('😴 졸려요~ (☀️ 잠에서 깨기를 누르면 집으로 가요)'); } };
    return { type: 'xw', icon: '☀️', label: '잠에서 깨기', fn: wakeUp };
  }
  if (mode === 'dino') {
    const e = W.egg;
    if (e.state === 'lost' && e.m.getWorldPosition(new THREE.Vector3()).distanceTo(P.pos) < 2.4) return { type: 'xw', icon: '🥚', label: '공룡 알 줍기', fn: () => { e.state = 'carry'; e.m.visible = false; giveItem(P.person, 'egg'); Snd.pop(); toast('🥚 알을 주웠어요! 엄마 트리케라 둥지로 데려다줘요'); } };
    if (e.state === 'carry' && Math.hypot(W.nest.x - P.pos.x, W.nest.z - P.pos.z) < 5) return { type: 'xw', icon: '🪺', label: '알을 둥지에 놓기', fn: dinoHatch };
    const ln = W.dinos[0], lp = ln.m.position.clone().add(W.O);
    if (Math.hypot(lp.x - P.pos.x, lp.z - P.pos.z) < 6) return { type: 'xw', icon: '🦕', label: '목 긴 공룡 등에 타기', fn: () => { P.mode = 'dinoride'; P.vel.set(0, 0, 0); Snd.boing(); toast('🦕 공룡 등에 탔어요! 높다~ (내리기를 누르면 내려요)'); uiKey = ''; } };
  }
  if (mode === 'future') {
    const bolt = W.robots[0];
    if (bolt.pos.distanceTo(P.pos) < 3) return { type: 'xw', icon: '🤖', label: '로봇 볼트랑 이야기', fn: boltTalk };
  }
  return null;
}
function dinoHatch() {
  const W = XW.dino; W.egg.state = 'home'; giveItem(P.person, null);
  const baby = new THREE.Mesh(dinoGeo('baby'), solidMat); baby.position.set(W.nest.x - W.O.x, W.nest.y - W.O.y + 0.5, W.nest.z - W.O.z); W.group.add(baby); W.baby = { m: baby, t: 0 };
  PS.burst(W.nest.x, W.nest.y + 1, W.nest.z, 50, ['#fff3d6', '#a6e88a', '#ffd23f'], 4); Snd.fanfare(); P.cheerT = 2;
  say(W.dinos[2].m.userData.say || { pos: new THREE.Vector3(W.nest.x, W.nest.y + 2.5, W.nest.z) }, '크앙~ 고마워! 💕', 2.5);
  toast('🐣 알에서 아기 공룡이 태어났어요! 엄마 공룡이 고마워해요');
  setTimeout(() => takeItem('fossil'), 1200);
}
function boltTalk() {
  const W = XW.future, bolt = W.robots[0];
  if (W.quest === 'start') { W.quest = 'find'; say(bolt, '삐빅… 배터리 세 개를 잃어버렸어요 🔋 찾아 줄래요?', 3); toast('🔋 초록색 배터리 세 개를 찾아요!'); }
  else if (W.quest === 'find') { const n = W.bats.filter(b => b.got).length; if (n >= 3) { W.quest = 'done'; bolt.dance = 4; say(bolt, '삐삐! 힘이 넘쳐요! 고마워요! 💃🤖', 3); Snd.fanfare(); P.cheerT = 2; setTimeout(() => takeItem('robot'), 1200); } else say(bolt, `배터리 ${n}/3… 조금만 더 찾아 줘요 🔋`, 2.4); }
  else { bolt.dance = 3; say(bolt, '삐리리~ 우리는 최고의 친구! 🤖💕', 2.4); }
}
function tmTownInteract() {
  const t = !SPACE.mode && !INT.active && P.mode === 'walk' ? timeMachineTown() : null;
  return t && Math.hypot(t.x - P.pos.x, t.z - P.pos.z) < 4.5 ? { type: 'xw', icon: '⏳', label: '타임머신 타기', fn: timeMenu } : null;
}
function xwTick(dt) {
  if (world && playing) timeMachineTown();
  const mode = SPACE.mode, W = XW[mode];
  if (!W || !W.built) return;
  const O = W.O;
  if (mode === 'toy') toyTick(dt);
  if (mode === 'dream') {
    // 구름 위에 내려앉으면 통통!
    if (P.mode === 'walk' && P.onGround) for (const p of W.plats) if (p.bounce && Math.abs(P.pos.y - p.top) < 0.05 && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < p.r) { P.vel.y = 11; P.onGround = false; Snd.boing(); PS.burst(P.pos.x, P.pos.y, P.pos.z, 10, ['#ffffff', '#ffd1ec'], 2); break; }
    W.sheep.forEach((s, i) => {
      s.t += dt * 0.35; const k = s.t % 1;
      const x = W.fence.x - O.x - 8 + k * 16, jump = Math.max(0, 1 - Math.abs(k - 0.5) * 8);
      s.m.position.set(x, W.fence.y - O.y + jump * 1.8 + Math.abs(Math.sin(s.t * 20)) * 0.1, W.fence.z - O.z + Math.sin(i) * 0.8); s.m.rotation.y = Math.PI / 2;
    });
    for (const s of W.shards) {
      if (s.got) continue;
      s.m.rotation.y += dt * 2;
      if (s.m.position.clone().add(O).distanceTo(P.pos) < 1.8) { s.got = true; s.m.visible = false; W.got = (W.got || 0) + 1; Snd.tone(1200, 0.2, 'triangle', 0.12, 1800); PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 30, ['#fff27a', '#ffffff'], 3); toast(`✨ 꿈 조각 ${W.got}/${W.shards.length}${W.got === W.shards.length ? ' 다 모았어요! 이제 잠에서 깨 봐요 ☀️' : ''}`); }
    }
    if (Math.random() < dt * 4) PS.emit(P.pos.x + rand(-15, 15), P.pos.y + rand(2, 10), P.pos.z + rand(-15, 15), 0, 0.3, 0, 2, pick(['#fff27a', '#ffd1ec', '#d6ecff']));
  } else if (mode === 'dino') {
    for (const d of W.dinos) {
      d.t += dt;
      if (d.path) { const a = d.t * d.path.sp, x = d.path.cx + Math.cos(a) * d.path.r, z = d.path.cz + Math.sin(a) * d.path.r; d.m.position.set(x, dinoH(x, z) + Math.abs(Math.sin(d.t * 3)) * 0.1, z); d.m.rotation.y = -a + (d.path.sp > 0 ? 0 : Math.PI); }
      else d.m.rotation.y = Math.sin(d.t * 0.5) * 0.4 + 0.4;
      if (d.kind === 'trex' && !d.roarT) d.roarT = 5;
      if (d.kind === 'trex') { d.roarT -= dt; const wp = d.m.position.clone().add(O); if (d.roarT <= 0 && wp.distanceTo(P.pos) < 25) { d.roarT = rand(5, 8); say({ pos: wp.add(new THREE.Vector3(0, 4, 0)) }, '크앙~! (안녕! 🦖)', 2); Snd.tone(120, 0.6, 'sawtooth', 0.08, 60); } }
    }
    for (const p of W.pteros) { p.a += dt * 0.25; p.m.position.set(Math.cos(p.a) * p.r, p.h + Math.sin(p.a * 3) * 2, Math.sin(p.a) * p.r); p.m.rotation.y = -p.a + Math.PI; p.m.scale.x = 1.6 * (1 + Math.sin(time * 6) * 0.25); }
    if (W.baby) { W.baby.t += dt; W.baby.m.position.y = W.nest.y - O.y + 0.5 + Math.abs(Math.sin(W.baby.t * 6)) * 0.4; W.baby.m.rotation.y += dt; }
    if (W.egg.state === 'lost') W.egg.m.rotation.z = Math.sin(time * 3) * 0.15;
    if (Math.random() < dt * 6) PS.emit(O.x + rand(-6, 6), O.y + dinoH(0, -220) + 2, O.z - 220 + rand(-6, 6), rand(-1, 1), rand(4, 8), rand(-1, 1), 3, pick(['#6b6f78', '#8a8f99', '#ff5a1f']));
    if (P.mode === 'dinoride') {
      const ln = W.dinos[0], h = ln.m.rotation.y;
      P.pos.copy(ln.m.position).add(O); P.pos.y += 6.3; P.heading = h;
      pose(P.person, 'sit', 1, time); P.person.armL.rotation.z = 2.3; P.person.armR.rotation.z = -2.3;
      P.person.g.position.copy(P.pos); P.person.g.rotation.y = h;
      cam.yaw = angDamp(cam.yaw, h + Math.PI, 1, dt);
    }
  } else if (mode === 'future') {
    for (const c of W.cars) { c.a += dt * c.sp; c.m.position.set(Math.cos(c.a) * c.r, c.h + Math.sin(c.a * 2) * 1.5, Math.sin(c.a) * c.r); c.m.rotation.y = -c.a + (c.sp > 0 ? 0 : Math.PI); }
    W.robots.forEach((rb, i) => {
      if (rb.dance > 0) { rb.dance -= dt; rb.m.rotation.y += dt * 8; rb.m.position.y = Math.abs(Math.sin(time * 10)) * 0.5; }
      else { rb.a += dt * 0.2 * (i === 0 ? 0 : 1); const x = (i === 0 ? 6 : Math.cos(rb.a) * rb.r), z = (i === 0 ? 8 : Math.sin(rb.a) * rb.r); rb.m.position.set(x, Math.abs(Math.sin(time * 4 + i)) * 0.05, z); rb.m.rotation.y = i === 0 ? Math.atan2(P.pos.x - O.x - x, P.pos.z - O.z - z) : -rb.a; }
      rb.pos.copy(rb.m.position).add(O);
      if (!rb.said && rb.pos.distanceTo(P.pos) < 5) { rb.said = true; say(rb, rb.lines ? rb.lines[0] : '삐빅… 도와주세요 😢 (말 걸어 봐요)', 2.6); }
      if (rb.lines && rb.said && Math.random() < dt * 0.1 && rb.pos.distanceTo(P.pos) < 8) say(rb, pick(rb.lines), 2.2);
    });
    for (const bt of W.bats) { if (bt.got) continue; bt.m.rotation.y += dt * 2; if (W.quest !== 'start' && bt.m.position.clone().add(O).distanceTo(P.pos) < 1.8) { bt.got = true; bt.m.visible = false; Snd.tone(900, 0.2, 'square', 0.08, 1400); toast(`🔋 배터리 ${W.bats.filter(b => b.got).length}/3`); } }
    if (P.mode === 'walk' && P.onGround) {
      for (const bl of W.belts) { const lx = P.pos.x - bl.x, lz = P.pos.z - bl.z, al = bl.ry ? lx : -lz, cr = bl.ry ? lz : lx; if (Math.abs(al) < bl.len / 2 && Math.abs(cr) < 1.5) { P.pos.x += bl.dir[0] * 6 * dt; P.pos.z += bl.dir[1] * 6 * dt; } }
      for (const j of W.jumps) if (Math.hypot(P.pos.x - j.x, P.pos.z - j.z) < 1.5) { P.vel.y = 16; P.onGround = false; Snd.boing(); PS.burst(j.x, P.pos.y, j.z, 20, ['#ff5adc', '#ffffff'], 4); say(P, '슝~! 🚀', 1); }
    }
  }
}
function xwMini(ctx) {
  const mode = SPACE.mode, W = XW[mode], O = W.O, sc = 1.2;
  const X = x => 150 + (x - P.pos.x) * sc, Z = z => 150 + (z - P.pos.z) * sc;
  ctx.fillStyle = mode === 'dream' ? '#f3d6ff' : mode === 'dino' ? '#8fcf6a' : mode === 'toy' ? '#c98a4e' : '#1a1f4a'; ctx.fillRect(0, 0, 300, 300);
  ctx.font = '20px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = TM.spots[mode]; if (s && mode !== 'dream') ctx.fillText('⏳', X(s.x), Z(s.z));
  if (mode === 'dream') { ctx.fillText('🎂', X(O.x - 30), Z(O.z - 40)); ctx.fillText('🐑', X(W.fence.x), Z(W.fence.z)); for (const sh of W.shards) if (!sh.got) ctx.fillText('✨', X(sh.m.position.x + O.x), Z(sh.m.position.z + O.z)); }
  if (mode === 'dino') { ctx.fillText('🪺', X(W.nest.x), Z(W.nest.z)); if (W.egg.state === 'lost') ctx.fillText('🥚', X(W.egg.x), Z(W.egg.z)); ctx.fillText('🦕', X(W.dinos[0].m.position.x + O.x), Z(W.dinos[0].m.position.z + O.z)); ctx.fillText('🌋', X(O.x), Z(O.z - 220)); }
  if (mode === 'future') { ctx.fillText('🤖', X(W.robots[0].pos.x), Z(W.robots[0].pos.z)); if (W.quest !== 'start') for (const b of W.bats) if (!b.got) ctx.fillText('🔋', X(b.m.position.x + O.x), Z(b.m.position.z + O.z)); }
}

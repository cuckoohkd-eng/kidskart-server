'use strict';
// ===== 꼬마 시티 탐험 (하늘): 낮과 밤, 비와 무지개, 특별한 날 =====
// 하루는 5분이에요. 시계 시간으로 정해서, 같이 노는 친구들 하늘도 똑같아요.
const DAY_LEN = 300;
const SKY = { offset: 0, force: {}, rain: 0, wet: 0, bow: 0, n: 0, s: 0, lampPts: null, lampWorld: null, rainObj: null, moon: null, rainbow: null,
  fireT: 3, puddles: [], umb: null, special: null, deco: null, gift: null, lastPud: -1 };
let LAMP_PTS = [];
const skyClock = () => Date.now() / 1000 + SKY.offset;
function dayPhase() { return SKY.force.phase !== undefined ? SKY.force.phase : (skyClock() % DAY_LEN) / DAY_LEN; }
// 밤 정도(n)와 노을 정도(s)
function nightOf(ph) {
  if (ph < 0.5) return [0, 0];
  if (ph < 0.6) { const t = (ph - 0.5) / 0.1; return [0.45 * t, Math.sin(t * Math.PI / 2)]; }
  if (ph < 0.68) { const t = (ph - 0.6) / 0.08; return [0.45 + 0.55 * t, 1 - t]; }
  if (ph < 0.9) return [1, 0];
  const t = (ph - 0.9) / 0.1; return [1 - t, Math.sin(t * Math.PI) * 0.8];
}
// 비: 세 번째 날마다 아침에 비가 오고, 비가 그치면 무지개
function rainTarget(ph) {
  if (SKY.force.rain !== undefined) return SKY.force.rain;
  const day = Math.floor(skyClock() / DAY_LEN);
  return day % 3 === 1 && ph > 0.12 && ph < 0.36 ? 1 : 0;
}
function bowTarget(ph) {
  if (SKY.force.bow !== undefined) return SKY.force.bow;
  const day = Math.floor(skyClock() / DAY_LEN);
  return day % 3 === 1 && ph > 0.37 && ph < 0.5 ? 1 : 0;
}
const _c1 = new THREE.Color(), _c2 = new THREE.Color(), _c3 = new THREE.Color();
function mixSky(base, sunsetC, nightC, rainC) {
  _c1.set(base).lerp(_c3.set(sunsetC), SKY.s * 0.85).lerp(_c3.set(nightC), SKY.n);
  if (SKY.rain > 0.01) _c1.lerp(_c3.set(rainC), SKY.rain * 0.55 * (1 - SKY.n * 0.7));
  return _c1.clone();
}
// 마을 하늘 (우주 쪽으로 높이 날면 깜깜해지는 것도 같이)
function earthSkyTick() {
  if (!world) return;
  if (SPACE.mode) return;
  if (INT.active) { if (!INT.night) { hemi.intensity = 1.6; sun.intensity = 2.6; sun.color.set('#fff0dc'); } return; }
  const up = playing && (P.mode === 'fly' || P.mode === 'fall' || P.mode === 'transform');
  const k = up ? clamp((P.pos.y - 90) / 140, 0, 1) : 0;
  SPACE.skyK = k;
  const T = world.T;
  const top = mixSky(T.sky[0], '#ff7e5f', '#0a1033', '#7d8a9c').lerp(SPACE_BG, k);
  const hor = mixSky(T.sky[1], '#ffc48a', '#26306a', '#a9b4c2').lerp(_c2.set('#1a2a5a'), k * 0.85);
  setSky(top, hor);
  scene.fog.color.copy(mixSky(new THREE.Color(T.fog[0]), '#ffb68a', '#1c2550', '#9aa6b5')).lerp(_c2.set('#1a2a5a'), k * 0.7);
  scene.fog.far = T.fog[2] * (1 - SKY.rain * 0.3) + k * 1600;
  hemi.intensity = 1.6 * (1 - 0.6 * SKY.n) * (1 - 0.25 * SKY.rain);
  sun.intensity = 2.6 * (1 - 0.85 * SKY.n) * (1 - 0.5 * SKY.rain);
  sun.color.set('#fff0dc').lerp(_c2.set('#ff9a5c'), SKY.s * 0.7).lerp(_c2.set('#9fb4ff'), SKY.n * 0.6);
  const starK = Math.max(k, SKY.n * (1 - SKY.rain));
  SPACE.stars.visible = starK > 0.05;
  SPACE.stars.material.opacity = clamp((starK - 0.15) / 0.6, 0, 1);
}

// ---------- 하늘 물건들 (달, 가로등 불빛, 비, 무지개, 웅덩이) ----------
function skyBuild() {
  if (SKY.moon) return;
  const mt = canvasTex(128, 128, g => {
    const r = g.createRadialGradient(64, 64, 10, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,230,1)'); r.addColorStop(0.55, 'rgba(255,250,210,1)'); r.addColorStop(0.62, 'rgba(255,250,200,0.35)'); r.addColorStop(1, 'rgba(255,250,200,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(200,200,170,0.35)'; for (const [x, y, s] of [[50, 52, 9], [76, 70, 7], [60, 80, 5]]) { g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  });
  mt.wrapS = mt.wrapT = THREE.ClampToEdgeWrapping;
  SKY.moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: mt, transparent: true, fog: false, depthWrite: false }));
  SKY.moon.scale.setScalar(90); SKY.moon.visible = false; scene.add(SKY.moon);
  // 비 줄기
  const n = 900, pos = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) { const x = rand(-35, 35), y = rand(-2, 30), z = rand(-35, 35); pos.set([x, y, z, x, y - 0.7, z], i * 6); }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  SKY.rainObj = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#cfe6ff', transparent: true, opacity: 0.55, depthWrite: false }));
  SKY.rainObj.frustumCulled = false; SKY.rainObj.visible = false; scene.add(SKY.rainObj);
  // 무지개
  const rb = new THREE.Group();
  ['#ff4f4f', '#ff9f43', '#ffe066', '#5fd36b', '#4fa8ff', '#5b5bd6', '#a66bff'].forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(320 - i * 9, 4.6, 6, 64, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    rb.add(m);
  });
  rb.visible = false; scene.add(rb); SKY.rainbow = rb;
}
// 가로등 불빛과 물웅덩이는 마을마다 새로 만들어요
function skyWorldSetup() {
  if (SKY.lampWorld === world) return;
  SKY.lampWorld = world;
  if (SKY.lampPts) { scene.remove(SKY.lampPts); SKY.lampPts.geometry.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(LAMP_PTS, 3));
  SKY.lampPts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffe9a0', size: 3.2, map: TEX.spark, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  SKY.lampPts.visible = false; world.group.add(SKY.lampPts);
  SKY.puddles = [];
  const pm = new THREE.MeshStandardMaterial({ color: '#6f8fb8', roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0, depthWrite: false });
  const pg = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  const r = srand(99);
  for (let i = 0; i < 400 && SKY.puddles.length < 26; i++) {
    const x = r() * world.size, z = r() * world.size;
    if (blockAt(x, z) || (world.seaZ !== undefined && z > world.seaZ - 3)) continue;
    const m = new THREE.Mesh(pg, pm); m.position.set(x, 0.04, z); m.scale.set(1 + r() * 1.4, 1, 0.8 + r()); m.visible = false; world.group.add(m);
    SKY.puddles.push(m);
  }
  SKY.pudMat = pm;
}
// 우산 (비 올 때 내 손에)
function umbrellaFor(p) {
  if (p.umb) return p.umb;
  const g = new THREE.Group();
  const stick = new THREE.Mesh(G.cyl, mat('#5b3a29')); stick.scale.set(0.035, 1.1, 0.035); stick.position.y = -0.5; g.add(stick);
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.42, 12, 1, true), mat(pick(['#ff6fae', '#ffd23f', '#3d9bff', '#34c759']), { side: THREE.DoubleSide }));
  top.position.y = -1.1; top.rotation.x = Math.PI; g.add(top);
  p.handR.add(g); p.umb = g;
  return g;
}
// ---------- 특별한 날 ----------
function specialToday() {
  if (SKY.force.special) return SKY.force.special;
  const d = new Date(), m = d.getMonth() + 1, day = d.getDate(), a = curAvatar();
  if (a.bmon && a.bday && +a.bmon === m && +a.bday === day) return 'bday';
  if (m === 12 && day >= 18 && day <= 26) return 'xmas';
  if ((m === 10 && day >= 24) || (m === 11 && day === 1)) return 'halloween';
  if (m === 1 && day <= 3) return 'newyear';
  if (m === 5 && day === 5) return 'kids';
  return null;
}
const SPECIAL = {
  bday: { toast: n => `🎂 오늘은 ${n}의 생일! 생일 축하해요! 🎉`, gift: ['teddy', 'balloon', 'cone'] },
  xmas: { toast: () => '🎄 메리 크리스마스! 선물 상자를 찾아봐요 🎁', gift: ['teddy', 'cookie', 'cocoa'] },
  halloween: { toast: () => '🎃 해피 할로윈! 호박 등불이 반짝반짝', gift: ['cookie', 'cone', 'balloon'] },
  newyear: { toast: () => '🎉 새해 복 많이 받아요! 밤하늘에 불꽃놀이가 펑펑', gift: ['balloon', 'bread', 'juice'] },
  kids: { toast: () => '🎈 어린이날 축하해요! 오늘은 마음껏 놀아요', gift: ['balloon', 'teddy', 'cone'] },
};
function specialSetup() {
  if (SKY.deco) { SKY.deco.parent && SKY.deco.parent.remove(SKY.deco); SKY.deco = null; }
  SKY.gift = null;
  const sp = SKY.special = specialToday();
  if (!sp || !world) return;
  const [x0, y0, z0] = spawnPoint(), g = new THREE.Group(); world.group.add(g); SKY.deco = g;
  const b = new Batch(), gl = new Batch(), r = srand(5);
  const ox = x0 + 4, oz = z0 + 3;
  if (sp === 'xmas') {
    b.add(G.cyl, M(ox, y0 + 0.6, oz, 0.6, 1.2, 0.6), C('#6b4a2a'));
    for (let k = 0; k < 4; k++) { const rr = 2.6 - k * 0.6; b.add(G.cone, M(ox, y0 + 1.6 + k * 1.2, oz, rr * 2, 2, rr * 2), shade('#2f7d4a', 0.9 + k * 0.05)); }
    for (let i = 0; i < 26; i++) { const y = y0 + 1.2 + r() * 4.5, rr = (2.6 - (y - y0 - 1.2) / 1.2 * 0.6) * 0.85, a = r() * 6.3; gl.add(G.ball, M(ox + Math.cos(a) * rr, y, oz + Math.sin(a) * rr, 0.24, 0.24, 0.24), C(pick(['#ff4f6d', '#ffd23f', '#5fc3ff', '#7dff9a']))); }
    gl.add(G.ball, M(ox, y0 + 6.6, oz, 0.6, 0.6, 0.6), C('#ffe066'));
  } else if (sp === 'halloween') {
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, x = x0 + Math.cos(a) * 7, z = z0 + Math.sin(a) * 7, y = groundAt(x, z);
      b.add(G.ball, M(x, y + 0.4, z, 0.9, 0.7, 0.9), C('#ff8a1f'));
      b.add(G.cyl, M(x, y + 0.82, z, 0.1, 0.2, 0.1), C('#3f8f4a'));
      for (const s of [-1, 1]) gl.add(G.box, M(x + Math.cos(a) * 0.1 + Math.sin(a) * s * 0.16, y + 0.5, z + Math.sin(a) * 0.1 - Math.cos(a) * s * 0.16, 0.12, 0.12, 0.12, -a), C('#fff07a'));
    }
  } else {
    // 풍선 다발 (생일, 어린이날, 새해)
    for (let i = 0; i < 9; i++) {
      const x = ox + rand(-1.2, 1.2), z = oz + rand(-1.2, 1.2), h = 3 + r() * 2.5;
      b.add(G.cyl, M((x + ox) / 2, y0 + h / 2, (z + oz) / 2, 0.02, h, 0.02), C('#ffffff'));
      b.add(G.ball, M(x, y0 + h + 0.4, z, 0.8, 0.95, 0.8), C(pick(['#ff4f6d', '#ffd23f', '#5fc3ff', '#a66bff', '#7dff9a', '#ff8fc8'])));
    }
    if (sp === 'bday') {
      const cx = x0 - 3, cz = z0 + 3, cy = groundAt(cx, cz);
      b.add(G.cyl, M(cx, cy + 0.4, cz, 1.6, 0.8, 1.6), C('#c0834a'));
      b.add(G.cyl, M(cx, cy + 0.95, cz, 1.0, 0.3, 1.0), C('#ffffff')); b.add(G.cyl, M(cx, cy + 1.2, cz, 0.8, 0.25, 0.8), C('#ff9ad5'));
      for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; b.add(G.cyl, M(cx + Math.cos(a) * 0.25, cy + 1.45, cz + Math.sin(a) * 0.25, 0.04, 0.25, 0.04), C('#5fc3ff')); gl.add(G.ball, M(cx + Math.cos(a) * 0.25, cy + 1.62, cz + Math.sin(a) * 0.25, 0.07, 0.11, 0.07), C('#ffd23f')); }
    }
  }
  // 선물 상자
  const gx = x0 + 2.2, gz = z0 + 4.5, gy = groundAt(gx, gz);
  b.add(G.box, M(gx, gy + 0.4, gz, 0.9, 0.8, 0.9), C(sp === 'halloween' ? '#7a3fbf' : '#e8384f'));
  b.add(G.box, M(gx, gy + 0.41, gz, 0.92, 0.82, 0.18), C('#ffd23f')); b.add(G.box, M(gx, gy + 0.41, gz, 0.18, 0.82, 0.92), C('#ffd23f'));
  b.add(G.ball, M(gx, gy + 0.9, gz, 0.4, 0.22, 0.25), C('#ffd23f'));
  const m1 = new THREE.Mesh(b.build(), solidMat); m1.castShadow = true; g.add(m1);
  if (!gl.empty) g.add(new THREE.Mesh(gl.build(), glowMat));
  SKY.gift = { x: gx, z: gz, y: gy, open: false };
  setTimeout(() => { if (playing) { toast(SPECIAL[sp].toast(myName())); if (sp === 'bday') [523, 523, 587, 523, 698, 659, 523, 523, 587, 523, 784, 698].forEach((f, i) => Snd.tone(f, 0.3, 'triangle', 0.1, 0, i * 0.35)); } }, 1800);
}
function openGift() {
  const g = SKY.gift; if (!g || g.open) return;
  g.open = true;
  const kind = pick(SPECIAL[SKY.special].gift);
  takeItem(kind);
  Snd.fanfare(); P.cheerT = 2;
  PS.burst(g.x, g.y + 1, g.z, 80, ['#ff4f6d', '#ffd23f', '#5fc3ff', '#7dff9a', '#ffffff'], 6);
  say(P, '우와! 선물이다! 🎁', 2);
}
// ---------- 매 프레임 ----------
const _sv3 = new THREE.Vector3();
function skyTick(dt) {
  if (!world) return;
  skyBuild(); skyWorldSetup();
  const ph = dayPhase(), [n, s] = nightOf(ph);
  SKY.n = SKY.force.night !== undefined ? SKY.force.night : n; SKY.s = SKY.force.night !== undefined ? 0 : s;
  SKY.rain = damp(SKY.rain, rainTarget(ph), 0.8, dt);
  SKY.wet = SKY.rain > 0.3 ? 1 : Math.max(0, SKY.wet - dt / 40);
  SKY.bow = damp(SKY.bow, bowTarget(ph), 0.6, dt);
  const town = !SPACE.mode && !INT.active;
  const snowMap = world.key === 'snow' || SKY.special === 'xmas' || !!SKY.force.snow;
  // 달
  SKY.moon.visible = town && SKY.n > 0.15;
  if (SKY.moon.visible) { SKY.moon.position.copy(camera.position).add(_sv3.set(-0.45, 0.55, -0.7).normalize().multiplyScalar(700)); SKY.moon.material.opacity = clamp((SKY.n - 0.15) * 2, 0, 1) * (1 - SKY.rain * 0.8); }
  // 가로등
  SKY.lampPts.visible = town && SKY.n > 0.2;
  SKY.lampPts.material.opacity = clamp((SKY.n - 0.2) * 1.6, 0, 1);
  // 비 (눈 마을이나 크리스마스엔 눈이 와요)
  const ro = SKY.rainObj, raining = town && SKY.rain > 0.05;
  ro.visible = raining;
  if (raining) {
    ro.material.opacity = 0.55 * SKY.rain;
    ro.material.color.set(snowMap ? '#ffffff' : '#cfe6ff');
    const a = ro.geometry.attributes.position.array, c = camera.position, fall = snowMap ? 3 : 26, len = snowMap ? 0.08 : 0.7;
    ro.position.set(c.x, c.y - 8, c.z);
    for (let i = 0; i < a.length; i += 6) {
      a[i + 1] -= fall * dt;
      if (snowMap) a[i] += Math.sin(time + i) * dt * 0.6;
      if (a[i + 1] < -6) { a[i + 1] += 34; a[i] = rand(-35, 35); a[i + 2] = rand(-35, 35); }
      a[i + 3] = a[i] + (snowMap ? 0.06 : 0); a[i + 4] = a[i + 1] - len; a[i + 5] = a[i + 2];
    }
    ro.geometry.attributes.position.needsUpdate = true;
    if (!snowMap && Math.random() < dt * 30) PS.emit(c.x + rand(-12, 12), groundAt(c.x, c.z) + 0.05, c.z + rand(-12, 12), 0, 1, 0, 0.25, '#e6f4ff');
  }
  // 물웅덩이
  const wet = town && !snowMap ? SKY.wet : 0;
  if (SKY.pudMat) SKY.pudMat.opacity = wet * 0.7;
  for (const m of SKY.puddles) m.visible = wet > 0.02;
  if (wet > 0.2 && playing && P.mode === 'walk' && P.onGround && P.moving > 0.2) {
    const i = SKY.puddles.findIndex(m => Math.hypot((m.position.x - P.pos.x) / m.scale.x, (m.position.z - P.pos.z) / m.scale.z) < 1);
    if (i >= 0 && i !== SKY.lastPud) { PS.burst(P.pos.x, 0.2, P.pos.z, 24, ['#cfe6ff', '#ffffff'], 3); Snd.water(); say(P, pick(['첨벙! 💦', '찰박찰박~', '물웅덩이다! 😆']), 1.2); }
    SKY.lastPud = i;
  }
  // 우산
  const p = P.person;
  if (p) {
    const umb = playing && town && SKY.rain > 0.35 && !snowMap && P.mode === 'walk' && !P.swim && !P.hero && !(p.item);
    if (umb) { const u = umbrellaFor(p); u.visible = true; p.armR.rotation.set(0, 0, -2.75); }
    else if (p.umb) p.umb.visible = false;
  }
  // 무지개
  SKY.rainbow.visible = town && SKY.bow > 0.02 && !snowMap;
  if (SKY.rainbow.visible) {
    SKY.rainbow.position.set(world.size / 2, -40, -260); SKY.rainbow.lookAt(camera.position.x, -40, camera.position.z);
    SKY.rainbow.children.forEach(m => { m.material.opacity = SKY.bow * 0.55 * (1 - SKY.n); });
  }
  // 밤 불꽃놀이 (새해에는 낮에도)
  if (town && playing && (SKY.n > 0.85 || SKY.special === 'newyear')) {
    SKY.fireT -= dt;
    if (SKY.fireT <= 0) {
      SKY.fireT = SKY.special === 'newyear' ? rand(0.8, 2) : rand(3, 7);
      const yaw = cam.yaw + Math.PI + rand(-0.6, 0.6), d = rand(50, 90);
      const x = P.pos.x + Math.sin(yaw) * d, z = P.pos.z + Math.cos(yaw) * d, y = rand(35, 60);
      PS.burst(x, y, z, 90, [pick(['#ff4f6d', '#ffd23f', '#5fc3ff', '#b98cff', '#7dff9a']), '#ffffff'], 10);
      Snd.tone(rand(500, 900), 0.4, 'triangle', 0.04, 150);
    }
  }
  // 할로윈 밤에는 박쥐가 휙휙
  if (SKY.special === 'halloween' && town && SKY.n > 0.5 && Math.random() < dt * 3) PS.emit(P.pos.x + rand(-20, 20), P.pos.y + rand(8, 16), P.pos.z + rand(-20, 20), rand(-4, 4), rand(-1, 1), rand(-4, 4), 1.5, '#2d1f3d');
}
const skyName = () => SKY.n > 0.7 ? '🌙 밤' : SKY.s > 0.3 ? (dayPhase() > 0.85 ? '🌅 새벽' : '🌇 저녁') : SKY.rain > 0.4 ? '🌧️ 비' : SKY.bow > 0.3 ? '🌈 무지개' : '☀️ 낮';

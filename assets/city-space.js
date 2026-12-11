'use strict';
// ===== 꼬마 시티 탐험 (우주): 하늘 높이 날면 우주! 달에 내려서 걷고, 지구로 돌아와요 =====
// 우주와 달은 마을에서 아주 높은 곳(SO, MO)에 따로 있어요. 처음 갈 때 한 번만 만들어요.
const SO = new THREE.Vector3(0, 10000, 0);
const MO = new THREE.Vector3(0, 20000, 0);
const MA = new THREE.Vector3(0, 30000, 0);
const SPACE = { mode: null, built: false, busy: false, space: null, moon: null, mars: null, pads: null, spd: 1, rover: null, cols: [], flags: [], prints: [], printIdx: 0, lastPrint: null,
  stars: null, skyK: 0, guides: null, flyT: 0, hotCD: 0, anim: [] };
const BODIES = {
  earth:  { name: '지구', icon: '🌍', rel: new THREE.Vector3(0, -820, 0), r: 650 },
  moon:   { name: '달', icon: '🌙', rel: new THREE.Vector3(1400, 250, -1800), r: 160 },
  sun:    { name: '태양', icon: '☀️', rel: new THREE.Vector3(-5200, 1600, -7200), r: 650 },
  saturn: { name: '토성', icon: '🪐', rel: new THREE.Vector3(3600, 500, 2600), r: 230 },
  mars:   { name: '화성', icon: '🔴', rel: new THREE.Vector3(-2600, -150, 3000), r: 150 },
  snow:   { name: '눈꽃별', icon: '❄️', rel: new THREE.Vector3(3000, 650, -900), r: 170 },
};
for (const k in BODIES) BODIES[k].pos = BODIES[k].rel.clone().add(SO);
const SPACE_BG = new THREE.Color('#02030c');

// ---------- 무늬 ----------
function planetTex(w, h, draw) { const t = canvasTex(w, h, draw); t.wrapT = THREE.ClampToEdgeWrapping; return t; }
const blob = (g, x, y, rx, ry, c, W) => { g.fillStyle = c; for (const ox of [-W, 0, W]) { g.beginPath(); g.ellipse(x + ox, y, rx, ry, 0, 0, 7); g.fill(); } };
const STEX = {};
function spaceTextures() {
  if (STEX.earth) return;
  STEX.earth = planetTex(1024, 512, g => {
    const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#1b4fa8'); gr.addColorStop(0.5, '#2a86e8'); gr.addColorStop(1, '#1b4fa8');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
    const r = srand(5);
    for (let i = 0; i < 13; i++) {
      const cx = r() * 1024, cy = 110 + r() * 290, s = 30 + r() * 70;
      for (let k = 0; k < 9; k++) blob(g, cx + (r() - 0.5) * s * 2.2, cy + (r() - 0.5) * s * 1.2, s * (0.4 + r() * 0.6), s * (0.3 + r() * 0.5), k % 4 === 0 ? '#c8a165' : k % 2 ? '#4caf50' : '#6cc644', 1024);
    }
    g.fillStyle = '#f4f8ff'; g.fillRect(0, 0, 1024, 26); g.fillRect(0, 486, 1024, 26);
    for (let x = 0; x < 1024; x += 16) { blob(g, x, 26, 14, 10 + r() * 10, '#f4f8ff', 1024); blob(g, x, 486, 14, 10 + r() * 10, '#f4f8ff', 1024); }
  });
  STEX.clouds = planetTex(1024, 512, g => {
    g.clearRect(0, 0, 1024, 512);
    const r = srand(9);
    for (let i = 0; i < 90; i++) {
      const x = r() * 1024, y = 40 + r() * 430;
      g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.4})`;
      for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + k * 14, y + (r() - 0.5) * 8, 24 + r() * 30, 6 + r() * 6, 0, 0, 7); g.fill(); }
    }
  });
  STEX.moon = planetTex(512, 256, g => {
    g.fillStyle = '#bdbdbd'; g.fillRect(0, 0, 512, 256);
    speckle(g, 512, 256, 3000, ['rgba(0,0,0,0.06)', 'rgba(255,255,255,0.08)'], 2);
    const r = srand(3);
    for (let i = 0; i < 9; i++) blob(g, r() * 512, 40 + r() * 170, 20 + r() * 50, 14 + r() * 30, 'rgba(90,90,100,0.35)', 512);
    for (let i = 0; i < 70; i++) {
      const x = r() * 512, y = 10 + r() * 236, s = 2 + r() * 12;
      g.strokeStyle = 'rgba(70,70,80,0.5)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, s, 0, 7); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.arc(x + 1, y + 1, s * 0.7, 0, 7); g.fill();
    }
  });
  STEX.mars = planetTex(512, 256, g => {
    g.fillStyle = '#c1440e'; g.fillRect(0, 0, 512, 256);
    const r = srand(11);
    for (let i = 0; i < 25; i++) blob(g, r() * 512, 30 + r() * 200, 20 + r() * 50, 8 + r() * 20, 'rgba(90,25,5,0.35)', 512);
    g.fillStyle = '#fff1e6'; g.fillRect(0, 0, 512, 10);
  });
  STEX.saturn = planetTex(512, 256, g => {
    const c = ['#e8d3a2', '#d9b97a', '#f2e2bc', '#c9a463', '#e3c995'];
    for (let y = 0; y < 256; y += 8) { g.fillStyle = c[(y / 8 | 0) % c.length]; g.fillRect(0, y, 512, 8); }
  });
  STEX.ring = (() => {
    const t = canvasTex(256, 8, g => {
      for (let x = 0; x < 256; x++) { const a = 0.25 + 0.5 * Math.abs(Math.sin(x * 0.17)) * (x % 37 < 4 ? 0.2 : 1); g.fillStyle = `rgba(230,210,170,${a})`; g.fillRect(x, 0, 1, 8); }
    });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  })();
  STEX.glow = (() => {
    const t = canvasTex(256, 256, g => {
      const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
      r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(0.18, 'rgba(255,230,140,0.9)'); r.addColorStop(0.45, 'rgba(255,170,60,0.25)'); r.addColorStop(1, 'rgba(255,140,40,0)');
      g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  })();
}
const SPH = new THREE.SphereGeometry(1, 64, 32);
function earthMesh(R) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(SPH, new THREE.MeshStandardMaterial({ map: STEX.earth, roughness: 0.7, metalness: 0 })));
  const cl = new THREE.Mesh(SPH, new THREE.MeshStandardMaterial({ map: STEX.clouds, transparent: true, depthWrite: false, roughness: 1 }));
  cl.scale.setScalar(1.015); g.add(cl);
  const at = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: '#6fc3ff', transparent: true, opacity: 0.22, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  at.scale.setScalar(1.08); g.add(at);
  g.scale.setScalar(R);
  SPACE.anim.push(dt => { g.children[0].rotation.y += dt * 0.01; cl.rotation.y += dt * 0.016; });
  return g;
}
function sunMesh(R) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: '#ffd54a' })));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: STEX.glow, color: '#ffcf6b', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.setScalar(6.5); g.add(glow);
  g.scale.setScalar(R);
  return g;
}

// ---------- 별 ----------
function makeStars() {
  const n = 2600, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    pos[i * 3] = Math.cos(a) * s * 9000; pos[i * 3 + 1] = u * 9000; pos[i * 3 + 2] = Math.sin(a) * s * 9000;
    const c = new THREE.Color(pick(['#ffffff', '#ffffff', '#cfe0ff', '#fff1c9', '#ffd6e8']));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  pts.frustumCulled = false; pts.renderOrder = -1; pts.visible = false;
  scene.add(pts);
  return pts;
}
SPACE.stars = makeStars();

// ---------- 달 땅 ----------
const CRATERS = (() => {
  const r = srand(77), out = [];
  while (out.length < 28) {
    const c = { x: (r() - 0.5) * 720, z: (r() - 0.5) * 720, r: 8 + r() * 42, d: 0.12 + r() * 0.2 };
    if (Math.hypot(c.x, c.z) > c.r + 30) out.push(c);
  }
  return out;
})();
function moonH(x, z) {
  let h = Math.sin(x * 0.013) * 1.3 + Math.cos(z * 0.011) * 1.5 + Math.sin((x + z) * 0.031) * 0.4;
  for (const c of CRATERS) {
    const d = Math.hypot(x - c.x, z - c.z) / c.r;
    if (d < 1) h -= c.r * c.d * (1 - d * d);
    if (d > 0.8 && d < 1.3) h += c.r * c.d * 0.3 * Math.max(0, 1 - Math.abs(d - 1.02) / 0.26);
  }
  return h;
}
const moonGround = (x, z) => MO.y + moonH(x - MO.x, z - MO.z);

// ---------- 화성 땅 ----------
const MARS_CRATERS = (() => {
  const r = srand(91), out = [];
  while (out.length < 14) {
    const c = { x: (r() - 0.5) * 700, z: (r() - 0.5) * 700, r: 10 + r() * 36, d: 0.1 + r() * 0.15 };
    if (Math.hypot(c.x, c.z) > c.r + 40) out.push(c);
  }
  return out;
})();
function marsH(x, z) {
  let h = Math.sin(x * 0.02 + Math.sin(z * 0.013) * 2) * 1.6 + Math.cos(z * 0.017) * 1.2 + Math.sin((x - z) * 0.045) * 0.35;
  for (const c of MARS_CRATERS) {
    const d = Math.hypot(x - c.x, z - c.z) / c.r;
    if (d < 1) h -= c.r * c.d * (1 - d * d);
    if (d > 0.8 && d < 1.3) h += c.r * c.d * 0.3 * Math.max(0, 1 - Math.abs(d - 1.02) / 0.26);
  }
  return h;
}
const marsGround = (x, z) => MA.y + marsH(x - MA.x, z - MA.z);
const onSurf = () => SPACE.mode === 'moon' || SPACE.mode === 'mars' || SPACE.mode === 'snow' || SPACE.mode === 'sea' || !!XW[SPACE.mode];
// 달과 화성은 몸이 가벼워요 (눈꽃별은 지구처럼)
const lowG = () => SPACE.mode === 'moon' || SPACE.mode === 'mars' || SPACE.mode === 'dream';
const surfO = () => XW[SPACE.mode] ? XW[SPACE.mode].O : SPACE.mode === 'mars' ? MA : SPACE.mode === 'snow' ? SN : SPACE.mode === 'sea' ? UW : MO;
const surfGround = (x, z, y) => XW[SPACE.mode] ? xwGround(SPACE.mode, x, z, y) : SPACE.mode === 'mars' ? marsGround(x, z) : SPACE.mode === 'snow' ? snowGround(x, z) : SPACE.mode === 'sea' ? seaGround(x, z) : moonGround(x, z);
const SURF_NAME = { moon: '달', mars: '화성', snow: '눈꽃별', sea: '바닷속 마을', dream: '꿈나라', dino: '공룡 시대', future: '미래 도시' };
function hideAllSpace() { for (const g of [SPACE.space, SPACE.moon, SPACE.mars, SPACE.snow, SPACE.sea]) if (g) g.visible = false; for (const k in XW) if (XW[k].group) XW[k].group.visible = false; SPACE.stars.visible = false; }
const MARS_BG = new THREE.Color('#e3a57c');
function buildMars() {
  const Mg = SPACE.mars = new THREE.Group(); Mg.position.copy(MA); Mg.visible = false; scene.add(Mg);
  const tg = new THREE.PlaneGeometry(800, 800, 160, 160).rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, cols = new Float32Array(tp.count * 3);
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i), h = marsH(x, z);
    tp.setY(i, h);
    const v = clamp(0.62 + h * 0.02 + (Math.random() - 0.5) * 0.06, 0.4, 0.85);
    cols[i * 3] = v * 1.0; cols[i * 3 + 1] = v * 0.48; cols[i * 3 + 2] = v * 0.28;
  }
  tg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  tg.computeVertexNormals();
  const dust = TEX.ground.clone(); dust.needsUpdate = true; dust.repeat.set(90, 90);
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, map: dust, roughness: 1 }));
  terrain.receiveShadow = true; Mg.add(terrain);
  const rb = new Batch(), rr = srand(57);
  for (let i = 0; i < 110; i++) {
    const x = (rr() - 0.5) * 600, z = (rr() - 0.5) * 600, s = 0.3 + rr() * rr() * 3.2;
    if (Math.hypot(x, z) < 10 || Math.hypot(x + 18, z - 14) < 9) continue;
    const y = marsH(x, z);
    rb.add(G.sph, M(x, y + s * 0.25, z, s, s * 0.7, s * 0.9, rr() * 3), shade('#8a3a1c', 0.7 + rr() * 0.5));
    if (s > 1.4) SPACE.cols.push({ x0: MA.x + x - s * 0.45, x1: MA.x + x + s * 0.45, z0: MA.z + z - s * 0.45, z1: MA.z + z + s * 0.45, h: MA.y + y + s * 0.6 });
  }
  // 멀리 보이는 평평한 바위산
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + rr(), d = 230 + rr() * 120, x = Math.cos(a) * d, z = Math.sin(a) * d, w = 20 + rr() * 30, h = 14 + rr() * 22;
    rb.add(new THREE.CylinderGeometry(0.42, 0.5, 1, 9), M(x, marsH(x, z) + h / 2 - 2, z, w, h, w * 0.8, rr() * 3), shade('#b5552a', 0.8 + rr() * 0.3));
  }
  // 화성 탐사 로봇
  const vx = 20, vz = -14, vy = marsH(vx, vz);
  rb.add(G.box, M(vx, vy + 1.2, vz, 2.2, 0.6, 3.0), C('#e8e8ee'));
  rb.add(G.box, M(vx, vy + 1.62, vz - 0.3, 2.8, 0.08, 2.2), C('#2e4bb8'));
  rb.add(G.cyl, M(vx + 0.6, vy + 2.4, vz + 1.1, 0.14, 1.6, 0.14), C('#c9cfda'));
  rb.add(G.box, M(vx + 0.6, vy + 3.25, vz + 1.15, 0.6, 0.35, 0.4), C('#e8e8ee'));
  rb.add(G.cyl, M(vx + 0.6, vy + 3.25, vz + 1.36, 0.22, 0.06, 0.22, 0, Math.PI / 2), C('#2d3436'));
  for (const sx of [-1.25, 1.25]) for (const sz of [-1.1, 0, 1.1]) rb.add(G.cyl, M(vx + sx, vy + 0.45, vz + sz, 0.9, 0.4, 0.9, 0, 0, Math.PI / 2), C('#3a3f4c'));
  SPACE.cols.push({ x0: MA.x + vx - 1.6, x1: MA.x + vx + 1.6, z0: MA.z + vz - 1.8, z1: MA.z + vz + 1.8, h: MA.y + vy + 2 });
  SPACE.rover = { x: MA.x + vx, z: MA.z + vz };
  const rocks = new THREE.Mesh(rb.build(), solidMat); rocks.castShadow = true; rocks.receiveShadow = true; Mg.add(rocks);
  // 하늘: 작은 해와 작은 달(포보스)
  const skySun = sunMesh(55); skySun.position.set(-2400, 1500, -3400); Mg.add(skySun);
  const phobos = new THREE.Mesh(SPH, new THREE.MeshStandardMaterial({ map: STEX.moon, roughness: 1, color: '#c9a58a' }));
  phobos.scale.setScalar(60); phobos.position.set(900, 700, -1600); Mg.add(phobos);
}

// ---------- 우주선 (발사대에서 타요) ----------
let ROCKET_GEO = null;
function makeRocket() {
  if (!ROCKET_GEO) {
    const b = new Batch(), cone20 = new THREE.ConeGeometry(0.5, 1, 20);
    const Wh = C('#f4f6fa'), R = C('#e8384f'), D = C('#3a3f4c'), Bl = C('#5fc3ff'), Y = C('#ffd23f');
    b.add(cyl20, M(0, 5.2, 0, 2.4, 7, 2.4), Wh);
    b.add(cone20, M(0, 10.0, 0, 2.4, 2.6, 2.4), R);
    b.add(cyl20, M(0, 3.0, 0, 2.46, 0.4, 2.46), R); b.add(cyl20, M(0, 8.4, 0, 2.46, 0.25, 2.46), Y);
    b.add(cyl20, M(0, 6.7, 1.16, 1.15, 0.12, 1.15, 0, Math.PI / 2), Y);
    b.add(cyl20, M(0, 6.7, 1.21, 0.9, 0.12, 0.9, 0, Math.PI / 2), Bl);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + Math.PI / 4;
      b.add(G.box, M(Math.sin(a) * 1.55, 2.5, Math.cos(a) * 1.55, 0.16, 2.6, 1.3, a), R);
      b.add(G.box, M(Math.sin(a) * 2.0, 0.65, Math.cos(a) * 2.0, 0.16, 1.4, 0.16, a, 0.35), D);
      b.add(G.cyl, M(Math.sin(a) * 2.2, 0.06, Math.cos(a) * 2.2, 0.6, 0.12, 0.6), D);
    }
    b.add(cone20, M(0, 1.2, 0, 1.7, 1.1, 1.7), D);
    ROCKET_GEO = b.build();
  }
  const g = new THREE.Group();
  const body = new THREE.Mesh(ROCKET_GEO, solidMat); body.castShadow = true; g.add(body);
  const fl = new THREE.Group(); fl.visible = false; g.add(fl);
  const fo = new THREE.Mesh(new THREE.ConeGeometry(0.85, 4, 16), new THREE.MeshBasicMaterial({ color: '#ff8a2e', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  fo.rotation.x = Math.PI; fo.position.y = -1.3; fl.add(fo);
  const fi = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.4, 12), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  fi.rotation.x = Math.PI; fi.position.y = -0.5; fl.add(fi);
  g.userData.flame = fl;
  return g;
}
// 받침대와 우주선을 만들고 pad 정보를 돌려줘요 (lx, ly, lz 는 부모 그룹 안의 위치)
function makePad(parent, solid, lx, ly, lz, origin, cols) {
  solid.add(G.cyl, M(lx, ly - 0.3, lz, 14, 0.7, 14), C('#9aa0ab'));
  solid.add(G.cyl, M(lx, ly + 0.02, lz, 12, 0.08, 12), C('#ffd23f'));
  solid.add(G.cyl, M(lx, ly + 0.05, lz, 10.8, 0.08, 10.8), C('#c4c9d2'));
  // 빨강·하양 발사탑
  const tx = lx + 4.2;
  for (const [ox, oz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) solid.add(G.box, M(tx + ox, ly + 6.5, lz + oz, 0.18, 13, 0.18), C('#e8384f'));
  for (let k = 0; k < 9; k++) solid.add(G.box, M(tx, ly + 0.8 + k * 1.5, lz, 1.6, 0.14, 1.6), C(k % 2 ? '#ffffff' : '#e8384f'));
  solid.add(G.box, M(tx - 1.6, ly + 8.5, lz, 2.4, 0.25, 0.5), C('#9aa0ab'));
  cols.push({ x0: origin.x + tx - 0.9, x1: origin.x + tx + 0.9, z0: origin.z + lz - 0.9, z1: origin.z + lz + 0.9, h: origin.y + ly + 13 });
  cols.push({ x0: origin.x + lx - 1.3, x1: origin.x + lx + 1.3, z0: origin.z + lz - 1.3, z1: origin.z + lz + 1.3, h: origin.y + ly + 11 });
  const rocket = makeRocket(); rocket.position.set(lx, ly, lz); parent.add(rocket);
  return { rocket, lx, ly, lz, x: origin.x + lx, y: origin.y + ly, z: origin.z + lz };
}
function buildSurfacePads() {
  SPACE.pads = {};
  for (const [k, grp, O, H] of [['moon', SPACE.moon, MO, moonH], ['mars', SPACE.mars, MA, marsH]]) {
    const b = new Batch(), lx = -18, lz = 14;
    SPACE.pads[k] = makePad(grp, b, lx, H(lx, lz) + 0.2, lz, O, SPACE.cols);
    const m = new THREE.Mesh(b.build(), solidMat); m.receiveShadow = true; grp.add(m);
  }
}
// 마을마다 하나씩 있는 우주 발사대 (마을 서쪽 풀밭)
function buildEarthPad(W, solid) {
  const lx = -W.RW / 2 - 13, lz = (Math.floor(W.N / 2) + 0.5) * W.cell;
  W.pad = makePad(W.group, solid, lx, 0.25, lz, new THREE.Vector3(), W.cols);
  const sg = addMesh(new THREE.PlaneGeometry(3.4, 1.19), signMat('🚀 우주 발사대', '#2b1d55', '#ffe66d'), false);
  sg.position.set(lx + 7.6, 2.2, lz); sg.rotation.y = Math.PI / 2;
  solid.add(G.box, M(lx + 7.55, 1.1, lz - 1.5, 0.14, 2.2, 0.14), C('#5b3a29')); solid.add(G.box, M(lx + 7.55, 1.1, lz + 1.5, 0.14, 2.2, 0.14), C('#5b3a29'));
}
const DESTS = {
  earth: { icon: '🌍', name: '지구', sub: '우리 마을로 돌아가기' },
  moon: { icon: '🌙', name: '달', sub: '폴짝폴짝 낮은 중력' },
  mars: { icon: '🔴', name: '화성', sub: '빨간 모래 행성 탐험' },
  snow: { icon: '❄️', name: '눈꽃별', sub: '동물 친구들이 사는 눈 마을' },
  saturn: { icon: '🪐', name: '토성 구경', sub: '슈퍼맨으로 우주 비행' },
};
const RK = { phase: null, t: 0, v: 0, dest: null, pad: null, n: 3, busy: false };
const curPad = () => SPACE.mode ? (SPACE.pads && SPACE.pads[SPACE.mode]) : world && world.pad;
function openRocketMenu() {
  const here = SPACE.mode || 'earth';
  sheet('🚀 우주선을 타고 어디로 갈까요?', Object.keys(DESTS).filter(k => k !== here).map(k => ({ icon: DESTS[k].icon, label: DESTS[k].name, sub: DESTS[k].sub, fn: () => rocketGo(k) })));
}
function rocketGo(dest) {
  const pad = curPad();
  if (!pad || RK.phase || P.mode !== 'walk') return;
  if (!SPACE.built) buildSpace();
  if (P.hero && !isFlyHero(heroType())) { setSuit(false); heroReset(); }
  Object.assign(RK, { phase: 'count', t: 0, v: 0, dest, pad, n: 3, busy: false });
  if (typeof netTrip === 'function') netTrip(dest);
  P.mode = 'rocket'; P.vel.set(0, 0, 0); P.run = false;
  P.person.g.visible = false; P.comps.forEach(c => { c.person.g.visible = false; });
  cam.tDist = 26; cam.pitch = 0.18; cam.lastDrag = -99;
  toast('🚀 우주선에 탔어요! 3…'); Snd.tone(660, 0.15, 'square', 0.1);
  uiKey = '';
}
const _rp = new THREE.Vector3();
function rocketTick(dt) {
  if (!RK.phase || RK.busy) return;
  RK.t += dt;
  const pad = RK.pad, r = pad.rocket, fl = r.userData.flame;
  r.getWorldPosition(_rp);
  P.pos.set(_rp.x, _rp.y + 4, _rp.z);
  const fire = (k) => {
    fl.visible = true; fl.scale.set(1 + Math.random() * 0.2, k * (0.8 + Math.random() * 0.4), 1 + Math.random() * 0.2);
    for (let i = 0; i < 3; i++) PS.emit(_rp.x + rand(-0.8, 0.8), _rp.y - 0.5, _rp.z + rand(-0.8, 0.8), rand(-3, 3), rand(-6, -2), rand(-3, 3), rand(0.4, 0.9), pick(['#ff8a2e', '#ffd23f', '#ffffff', '#ff5a2e']));
  };
  if (RK.phase === 'count') {
    r.position.x = pad.lx + rand(-0.05, 0.05);
    if (Math.random() < 0.5) PS.emit(_rp.x + rand(-2, 2), _rp.y + 0.3, _rp.z + rand(-2, 2), rand(-2, 2), rand(0.5, 1.5), rand(-2, 2), 1.0, '#d9dde6');
    const n = 3 - Math.floor(RK.t / 0.5);
    if (n < RK.n && n > 0) { RK.n = n; toast(`🚀 ${n}…`); Snd.tone(660, 0.15, 'square', 0.1); }
    if (RK.t > 1.0) fire(0.5);
    if (RK.t >= 1.5) { RK.phase = 'up'; RK.t = 0; r.position.x = pad.lx; toast(`🚀 발사! ${DESTS[RK.dest].icon} ${DESTS[RK.dest].name}(으)로 슝~`); Snd.hero(); flash(); }
  } else if (RK.phase === 'up') {
    RK.v += dt * (14 + RK.t * 45); r.position.y += RK.v * dt;
    fire(1.3);
    cam.pitch = damp(cam.pitch, 0.55, 2, dt);
    if (RK.t > 1.9) { RK.busy = true; rocketArrive(); }
  } else if (RK.phase === 'down') {
    const h = r.position.y - pad.ly;
    r.position.y = Math.max(pad.ly, r.position.y - Math.max(2.5, h * 1.8) * dt);
    fire(h > 3 ? 1 : 0.6);
    cam.pitch = damp(cam.pitch, 0.3, 2, dt);
    if (r.position.y <= pad.ly + 0.001) rocketLand();
  }
}
function rocketArrive() {
  const d = RK.dest;
  Snd.tone(180, 0.9, 'sawtooth', 0.06, 1400);
  fade(true, `${DESTS[d].icon} ${DESTS[d].name}(으)로 슝~ 🚀`);
  setTimeout(() => {
    const old = RK.pad; old.rocket.position.set(old.lx, old.ly, old.lz); old.rocket.userData.flame.visible = false;
    if (d === 'earth') { restoreEarthEnv(); moveCompsHere(world.group); }
    else { setSpaceEnv(d === 'saturn' ? 'space' : d); moveCompsHere(scene); }
    if (d === 'saturn') {
      RK.phase = null;
      const b = BODIES.saturn;
      P.pos.copy(b.pos).add(new THREE.Vector3(0, 120, b.r + 560)); P.vel.set(0, 0, 0);
      setSuit(true); P.mode = 'fly'; P.heading = Math.PI;
      P.comps.forEach((c, i) => { c.person.g.visible = true; c.pos.set(P.pos.x + (i + 1) * 0.8, P.pos.y, P.pos.z); });
      cam.yaw = 0; cam.pitch = 0.12; cam.tDist = 16; cam.lastDrag = time;
      toast('🪐 토성에 왔어요! 슈퍼맨으로 날아다녀요 (지구 쪽으로 날면 집!)');
      missionEvent('rocket', d);
    } else {
      const pad = RK.pad = d === 'earth' ? world.pad : SPACE.pads[d];
      pad.rocket.position.set(pad.lx, pad.ly + 80, pad.lz);
      RK.phase = 'down'; RK.t = 0;
      pad.rocket.getWorldPosition(_rp);
      cam.target.set(_rp.x, _rp.y + 5.4, _rp.z); cam.tDist = cam.dist = 28; cam.pitch = 0.5; cam.yaw = 0.4;
    }
    cam.target.set(P.pos.x, P.pos.y + 1.4, P.pos.z);
    RK.busy = false;
    fade(false);
    uiKey = '';
  }, 450);
}
function rocketLand() {
  const pad = RK.pad, r = pad.rocket;
  RK.phase = null; r.userData.flame.visible = false;
  r.getWorldPosition(_rp);
  const x = _rp.x + 2.6, z = _rp.z + 2.8;
  P.pos.set(x, groundAt(x, z, _rp.y + 2), z); P.vel.set(0, 0, 0); P.onGround = true;
  P.mode = 'walk'; P.heading = 0.6;
  P.person.g.visible = true;
  P.comps.forEach((c, i) => { c.person.g.visible = true; c.pos.set(x + (i + 1) * 0.9, P.pos.y, z + 0.4); });
  PS.burst(_rp.x, _rp.y + 0.5, _rp.z, 40, ['#d9dde6', '#ffffff', '#ffd23f'], 5);
  Snd.land();
  const msg = { earth: '🌍 집에 돌아왔어요! 우주 여행 재밌었죠?', moon: '🌙 달에 도착! 폴짝폴짝 뛰어 봐요', mars: '🔴 화성에 도착! 빨간 모래 행성을 탐험해요', snow: '❄️ 눈꽃별에 도착! 동물 친구들 집에 놀러 가요' }[RK.dest];
  toast(msg);
  missionEvent('rocket', RK.dest);
  uiKey = '';
}
function resetRocket() {
  if (!RK.phase && !RK.busy) return;
  for (const pad of [world && world.pad, SPACE.pads && SPACE.pads.moon, SPACE.pads && SPACE.pads.mars, SPACE.pads && SPACE.pads.snow]) if (pad) { pad.rocket.position.set(pad.lx, pad.ly, pad.lz); pad.rocket.userData.flame.visible = false; }
  RK.phase = null; RK.busy = false;
  if (P.person) P.person.g.visible = true;
  P.comps.forEach(c => { c.person.g.visible = true; });
}

function buildSpace() {
  spaceTextures();
  // 우주
  const S = SPACE.space = new THREE.Group(); S.position.copy(SO); S.visible = false; scene.add(S);
  const earth = earthMesh(BODIES.earth.r); earth.position.copy(BODIES.earth.rel); S.add(earth);
  const moon = new THREE.Mesh(SPH, new THREE.MeshStandardMaterial({ map: STEX.moon, roughness: 1 }));
  moon.scale.setScalar(BODIES.moon.r); moon.position.copy(BODIES.moon.rel); S.add(moon);
  const sunG = sunMesh(BODIES.sun.r); sunG.position.copy(BODIES.sun.rel); S.add(sunG);
  const mars = new THREE.Mesh(SPH, new THREE.MeshStandardMaterial({ map: STEX.mars, roughness: 1 }));
  mars.scale.setScalar(BODIES.mars.r); mars.position.copy(BODIES.mars.rel); S.add(mars);
  const sat = new THREE.Group(); sat.position.copy(BODIES.saturn.rel); S.add(sat);
  const sb = new THREE.Mesh(SPH, new THREE.MeshStandardMaterial({ map: STEX.saturn, roughness: 0.9 })); sb.scale.setScalar(BODIES.saturn.r); sat.add(sb);
  const ringGeo = new THREE.RingGeometry(BODIES.saturn.r * 1.3, BODIES.saturn.r * 2.2, 96, 1);
  const uv = ringGeo.attributes.uv, p = ringGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) { const rr = Math.hypot(p.getX(i), p.getY(i)); uv.setXY(i, (rr - BODIES.saturn.r * 1.3) / (BODIES.saturn.r * 0.9), 0.5); }
  const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: STEX.ring, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2 + 0.45; sat.add(ring);
  SPACE.anim.push(dt => { moon.rotation.y += dt * 0.004; mars.rotation.y += dt * 0.01; sb.rotation.y += dt * 0.02; });
  const snowP = snowPlanetMesh(BODIES.snow.r); snowP.position.copy(BODIES.snow.rel); S.add(snowP);
  // 가까이 있는 인공위성과 소행성
  const sb2 = new Batch();
  sb2.add(G.box, M(0, 0, 0, 3, 3, 6), C('#d9dde6'));
  sb2.add(G.box, M(0, 0, 0, 16, 0.15, 3.4), C('#2e4bb8'));
  for (const sx of [-5, 0, 5]) sb2.add(G.box, M(sx, 0.1, 0, 0.1, 0.2, 3.5), C('#9aa3b5'));
  sb2.add(G.cyl, M(0, 2.4, 1.5, 2.4, 0.3, 2.4, 0, 0.6), C('#ffffff'));
  sb2.add(G.box, M(0, 0, 3.4, 1.4, 1.4, 0.8), C('#ffd23f'));
  const satl = new THREE.Mesh(sb2.build(), solidMat); satl.position.set(35, -15, -60); S.add(satl);
  SPACE.anim.push(dt => { satl.rotation.y += dt * 0.15; satl.rotation.z = Math.sin(time * 0.3) * 0.2; });
  const ab = new Batch(), ar = srand(21);
  for (let i = 0; i < 40; i++) {
    const a = ar() * Math.PI * 2, d = 120 + ar() * 500, s = 1 + ar() * 7;
    ab.add(G.sph, M(Math.cos(a) * d, (ar() - 0.5) * 200, Math.sin(a) * d, s, s * (0.6 + ar() * 0.5), s * (0.7 + ar() * 0.4), ar() * 3, ar() * 3), shade('#8d7f72', 0.7 + ar() * 0.5));
  }
  const ast = new THREE.Mesh(ab.build(), solidMat); S.add(ast);
  SPACE.anim.push(dt => { ast.rotation.y += dt * 0.006; });

  // 달 땅
  const Mg = SPACE.moon = new THREE.Group(); Mg.position.copy(MO); Mg.visible = false; scene.add(Mg);
  const tg = new THREE.PlaneGeometry(800, 800, 160, 160).rotateX(-Math.PI / 2);
  const tp = tg.attributes.position, cols = new Float32Array(tp.count * 3);
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), z = tp.getZ(i), h = moonH(x, z);
    tp.setY(i, h);
    const v = clamp(0.6 + h * 0.012 + (Math.random() - 0.5) * 0.05, 0.38, 0.75);
    cols[i * 3] = v; cols[i * 3 + 1] = v; cols[i * 3 + 2] = v * 1.03;
  }
  tg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  tg.computeVertexNormals();
  const dust = TEX.ground.clone(); dust.needsUpdate = true; dust.repeat.set(90, 90);
  const terrain = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, map: dust, roughness: 1 }));
  terrain.receiveShadow = true; Mg.add(terrain);
  const rb = new Batch(), rr = srand(33);
  for (let i = 0; i < 120; i++) {
    const x = (rr() - 0.5) * 600, z = (rr() - 0.5) * 600, s = 0.3 + rr() * rr() * 3.5;
    if (Math.hypot(x, z) < 8) continue;
    const y = moonH(x, z);
    rb.add(G.sph, M(x, y + s * 0.25, z, s, s * 0.7, s * 0.9, rr() * 3), shade('#9e9e9e', 0.7 + rr() * 0.4));
    if (s > 1.4) SPACE.cols.push({ x0: MO.x + x - s * 0.45, x1: MO.x + x + s * 0.45, z0: MO.z + z - s * 0.45, z1: MO.z + z + s * 0.45, h: MO.y + y + s * 0.6 });
  }
  // 달 착륙선
  const lx = 14, lz = -12, ly = moonH(lx, lz);
  rb.add(G.box, M(lx, ly + 2.3, lz, 2.8, 1.6, 2.8), C('#e3b53a'));
  rb.add(G.box, M(lx, ly + 3.6, lz, 2.0, 1.2, 2.0), C('#d9dde6'));
  rb.add(G.cyl, M(lx + 0.6, ly + 4.6, lz, 0.9, 0.12, 0.9, 0, 0.5), C('#ffffff'));
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    rb.add(G.cyl, M(lx + sx * 1.8, ly + 1.0, lz + sz * 1.8, 0.14, 2.4, 0.14, 0, sz * 0.45, -sx * 0.45), C('#c9cfda'));
    rb.add(G.cyl, M(lx + sx * 2.3, ly + 0.05, lz + sz * 2.3, 0.7, 0.1, 0.7), C('#c9cfda'));
  }
  for (let k = 0; k < 5; k++) rb.add(G.box, M(lx, ly + 0.4 + k * 0.35, lz + 1.55, 0.6, 0.05, 0.08), C('#c9cfda'));
  SPACE.cols.push({ x0: MO.x + lx - 1.6, x1: MO.x + lx + 1.6, z0: MO.z + lz - 1.6, z1: MO.z + lz + 1.6, h: MO.y + ly + 4.3 });
  SPACE.lander = { x: MO.x + lx, z: MO.z + lz };
  const rocks = new THREE.Mesh(rb.build(), solidMat); rocks.castShadow = true; rocks.receiveShadow = true; Mg.add(rocks);
  // 달 하늘의 지구와 해
  const skyEarth = earthMesh(320); skyEarth.position.set(-450, 420, -1400); Mg.add(skyEarth);
  const skySun = sunMesh(120); skySun.position.set(-2600, 1300, -3600); Mg.add(skySun);
  // 발자국
  const fp = new THREE.CircleGeometry(1, 12), fm = new THREE.MeshBasicMaterial({ color: '#5c5c66', transparent: true, opacity: 0.7, depthWrite: false });
  for (let i = 0; i < 120; i++) { const m = new THREE.Mesh(fp, fm); m.rotation.x = -Math.PI / 2; m.scale.set(0.11, 0.2, 1); m.visible = false; scene.add(m); SPACE.prints.push(m); }
  // 길 안내 (화면 가장자리에 달·지구·태양 방향 표시)
  const box = document.createElement('div'); box.id = 'guides'; $('bubbles').appendChild(box);
  SPACE.guides = ['moon', 'earth', 'sun', 'saturn', 'mars', 'snow'].map(k => { const el = document.createElement('div'); el.className = 'guide'; box.appendChild(el); return { k, el }; });
  buildMars();
  buildSurfacePads();
  buildSnow();
  buildUnderSea();
  SPACE.built = true;
}

// ---------- 오가기 ----------
const ENV = { far: 1400 };
function setSpaceEnv(mode) {
  if (world) world.group.visible = false;
  sky.visible = false;
  scene.background = SPACE_BG;
  scene.fog.near = 1e5; scene.fog.far = 2e5;
  camera.far = 40000; camera.updateProjectionMatrix();
  hemi.color.set(mode === 'moon' ? '#d8dcff' : '#9fb0ff'); hemi.groundColor.set('#3a3a44');
  hemi.intensity = mode === 'moon' ? 0.6 : 0.35;
  SPACE.space.visible = mode === 'space'; SPACE.moon.visible = mode === 'moon'; SPACE.mars.visible = mode === 'mars'; SPACE.snow.visible = mode === 'snow'; SPACE.sea.visible = mode === 'sea';
  for (const k in XW) if (XW[k].group) XW[k].group.visible = mode === k;
  SPACE.stars.visible = mode !== 'mars' && mode !== 'snow' && mode !== 'sea'; SPACE.stars.material.opacity = 1;
  if (SPACE.prints.length) SPACE.prints[0].material.color.set(mode === 'snow' ? '#a9c3dc' : '#5c5c66');
  if (mode === 'mars') {
    // 화성은 낮 하늘이 주황빛이에요
    scene.background = MARS_BG; scene.fog.color.set('#dc9a70'); scene.fog.near = 90; scene.fog.far = 700;
    hemi.color.set('#ffe0c4'); hemi.groundColor.set('#8a3a1a'); hemi.intensity = 1.1;
  }
  if (mode === 'snow') {
    // 눈꽃별은 파란 하늘에 하얀 눈이 내려요
    scene.background = null; sky.visible = true; setSky('#5aaef0', '#eaf7ff');
    scene.fog.color.set('#e6f3ff'); scene.fog.near = 110; scene.fog.far = 650;
    hemi.color.set('#ffffff'); hemi.groundColor.set('#a9c8e8'); hemi.intensity = 1.35;
    camera.far = ENV.far; camera.updateProjectionMatrix();
  }
  if (mode === 'sea') {
    // 바닷속은 파랗고 조금 어두워요
    scene.background = new THREE.Color('#0b5a8a'); scene.fog.color.set('#0d6496'); scene.fog.near = 8; scene.fog.far = 130;
    hemi.color.set('#aee8ff'); hemi.groundColor.set('#0b3a5a'); hemi.intensity = 1.4;
    camera.far = 400; camera.updateProjectionMatrix();
  }
  if (XW[mode]) xwEnv(mode);
  const surf = mode === 'moon' || mode === 'mars';
  SPACE.prints.forEach(m => { m.visible = surf && m.userData.used; });
  SPACE.flags.forEach(f => { f.visible = surf; });
  SPACE.mode = mode;
  applyQuality();
}
function restoreEarthEnv() {
  SPACE.mode = null;
  if (SPACE.built) { SPACE.space.visible = false; SPACE.moon.visible = false; SPACE.mars.visible = false; SPACE.snow.visible = false; SPACE.sea.visible = false; for (const k in XW) if (XW[k].group) XW[k].group.visible = false; SPACE.prints.forEach(m => { m.visible = false; }); SPACE.flags.forEach(f => { f.visible = false; }); }
  if (world) {
    world.group.visible = true;
    const T = world.T;
    scene.fog.color.set(T.fog[0]); scene.fog.near = T.fog[1]; scene.fog.far = T.fog[2];
    hemi.color.set(T.hemi[0]); hemi.groundColor.set(T.hemi[1]);
    setSky(T.sky[0], T.sky[1]);
  }
  hemi.intensity = 1.6;
  sky.visible = true; scene.background = null;
  camera.far = ENV.far; camera.updateProjectionMatrix();
  SPACE.stars.visible = false; SPACE.skyK = 0;
  if (SPACE.guides) SPACE.guides.forEach(g => { g.el.style.display = 'none'; });
  applyQuality();
}
function moveCompsHere(parent) { P.comps.forEach(c => parent.add(c.person.g)); }
function travel(text, fn) {
  if (SPACE.busy) return;
  SPACE.busy = true;
  Snd.tone(180, 0.9, 'sawtooth', 0.06, 1400);
  fade(true, text);
  setTimeout(() => {
    fn();
    P.comps.forEach((c, i) => c.pos.set(P.pos.x - Math.cos(P.heading) * 0.8 * (i + 1), P.pos.y - 0.25 * (i + 1), P.pos.z + Math.sin(P.heading) * 0.8 * (i + 1)));
    cam.target.set(P.pos.x, P.pos.y + 1.4, P.pos.z);
    fade(false);
    SPACE.busy = false;
  }, 550);
}
function goSpace(from) {
  if (!SPACE.built) buildSpace();
  const fromName = SURF_NAME[from] || '달';
  travel(from ? `🚀 ${fromName}을 떠나 우주로!` : '🚀 우와! 우주로 나왔어요!', () => {
    setSpaceEnv('space');
    moveCompsHere(scene);
    if (from) {
      const out = new THREE.Vector3(0.2, 1, 0.5).normalize(), b = BODIES[from];
      P.pos.copy(b.pos).addScaledVector(out, b.r + 70);
      P.vel.copy(out).multiplyScalar(18);
    } else { P.pos.copy(SO); P.vel.set(0, 8, 0); }
    cam.tDist = Math.max(cam.tDist, 14); cam.pitch = 0.45; cam.lastDrag = time;
    const look = from ? BODIES.earth.pos : BODIES.moon.pos;
    cam.yaw = Math.atan2(P.pos.x - look.x, P.pos.z - look.z);
    P.heading = cam.yaw + Math.PI;
    toast(from ? '🌍 지구 쪽으로 날아가면 집으로 돌아가요! (🚀 속도 버튼으로 더 빨리!)' : '🌙 [달]이나 [화성] 표시를 따라 날아가 봐요! 🚀 속도 버튼으로 더 빨리!');
  });
}
function goMars() {
  travel('🔴 화성에 도착!', () => {
    setSpaceEnv('mars');
    moveCompsHere(scene);
    P.pos.set(MA.x, marsGround(MA.x, MA.z + 6) + 30, MA.z + 6); P.vel.set(0, -6, 0);
    cam.tDist = 12; cam.pitch = 0.15; cam.yaw = 0.6; P.heading = cam.yaw + Math.PI; cam.lastDrag = time;
    toast('🔴 화성에 왔어요! 빨간 모래 행성이에요. 변신을 풀면 걸을 수 있어요');
  });
}
function goMoon() {
  travel('🌙 달에 도착!', () => {
    setSpaceEnv('moon');
    moveCompsHere(scene);
    P.pos.set(MO.x, moonGround(MO.x, MO.z + 6) + 30, MO.z + 6); P.vel.set(0, -6, 0);
    // 카메라가 하늘의 지구를 바라보게 해요
    cam.tDist = 12; cam.pitch = 0.12; cam.yaw = Math.atan2(450, 1400); P.heading = cam.yaw + Math.PI; cam.lastDrag = time;
    toast('🌙 달에 왔어요! 저기 지구가 보여요 🌍 변신을 풀면 걸을 수 있어요');
  });
}
function goEarth() {
  travel('🌍 지구로 돌아가요!', () => {
    restoreEarthEnv();
    moveCompsHere(world.group);
    P.pos.set(world.size / 2, 200, world.size / 2); P.vel.set(0, -22, 0);
    cam.pitch = 0.6; cam.tDist = 20;
    SPACE.skyK = -1;
    toast(`🏙️ ${MAPS[world.key].name}로 돌아왔어요!`);
  });
}
function leaveSpaceNow() {
  if (!SPACE.mode) return;
  restoreEarthEnv();
  moveCompsHere(world.group);
}

// ---------- 매 프레임 ----------
function spaceFlyTick(dt) {
  if (SPACE.busy || P.mode !== 'fly') return;
  if (!SPACE.mode) { if (P.pos.y > 235) goSpace(false); return; }
  if (XW[SPACE.mode]) { P.pos.y = Math.min(P.pos.y, surfO().y + 140); return; }
  if (onSurf()) { if (P.pos.y - surfO().y > 170) goSpace(SPACE.mode); return; }
  SPACE.hotCD -= dt;
  for (const k in BODIES) {
    const b = BODIES[k], d = P.pos.distanceTo(b.pos);
    if (k === 'earth' && d < b.r + 70) return goEarth();
    if (k === 'moon' && d < b.r + 45) return goMoon();
    if (k === 'mars' && d < b.r + 45) return goMars();
    if (k === 'snow' && d < b.r + 45) return goSnow();
    const keep = k === 'sun' ? b.r + 450 : b.r + 60;
    if ((k === 'sun' || k === 'saturn') && d < keep) {
      const out = P.pos.clone().sub(b.pos).normalize();
      P.pos.copy(b.pos).addScaledVector(out, keep + 2);
      P.vel.copy(out).multiplyScalar(25);
      if (SPACE.hotCD <= 0) {
        SPACE.hotCD = 3;
        if (k === 'sun') { toast('🥵 앗 뜨거워! 태양은 너무 뜨거워서 못 가요!'); flash(); Snd.bump(); }
        else toast('🪐 토성은 가스로 된 별이라 내릴 땅이 없어요!');
      }
    }
  }
}
// 마을에서 높이 올라갈수록 하늘이 깜깜해지고 별이 보여요
function earthSkyTickOld() {
  if (SPACE.mode || INT.active || !world) return;
  const up = playing && (P.mode === 'fly' || P.mode === 'fall' || P.mode === 'transform');
  const k = up ? clamp((P.pos.y - 90) / 140, 0, 1) : 0;
  if (Math.abs(k - SPACE.skyK) < 0.015) return;
  SPACE.skyK = k;
  const T = world.T;
  const top = new THREE.Color(T.sky[0]).lerp(SPACE_BG, k), hor = new THREE.Color(T.sky[1]).lerp(new THREE.Color('#1a2a5a'), k * 0.85);
  setSky(top, hor);
  scene.fog.color.set(T.fog[0]).lerp(new THREE.Color('#1a2a5a'), k * 0.7);
  scene.fog.far = T.fog[2] + k * 1600;
  SPACE.stars.visible = k > 0.05;
  SPACE.stars.material.opacity = clamp((k - 0.15) / 0.6, 0, 1);
}
function spaceTick(dt) {
  if (SPACE.stars.visible) SPACE.stars.position.copy(camera.position);
  if (!SPACE.mode) return;
  for (const f of SPACE.anim) f(dt);
  updateGuides();
}
function updateGuides() {
  const show = SPACE.mode === 'space' && playing;
  for (const g of SPACE.guides) {
    if (!show) { g.el.style.display = 'none'; continue; }
    const b = BODIES[g.k];
    _bp.copy(b.pos).project(camera);
    let x = _bp.x, y = _bp.y;
    const behind = _bp.z > 1;
    if (behind) { x = -x; y = -y; }
    const out = behind || Math.abs(x) > 0.88 || Math.abs(y) > 0.8;
    if (out) { const m = Math.max(Math.abs(x) / 0.88, Math.abs(y) / 0.8, 1e-3); x /= m; y /= m; }
    const d = Math.max(0, P.pos.distanceTo(b.pos) - b.r);
    g.el.style.display = '';
    g.el.className = 'guide' + (out ? ' edge' : '') + (g.k === 'moon' || g.k === 'mars' || g.k === 'snow' ? ' moon' : '');
    g.el.textContent = `${b.icon} ${b.name} ${d > 1000 ? (d / 1000).toFixed(1) + 'km' : Math.round(d) + 'm'}`;
    g.el.style.transform = `translate(${(x + 1) / 2 * window.innerWidth}px,${(1 - y) / 2 * window.innerHeight}px) translate(-50%,-50%)`;
  }
}
function footprintTick() {
  if (!onSurf() || XW[SPACE.mode] || SPACE.mode === 'sea' || P.mode !== 'walk' || !P.onGround) return;
  if (SPACE.lastPrint && SPACE.lastPrint.distanceTo(P.pos) < 0.75) return;
  SPACE.lastPrint = (SPACE.lastPrint || new THREE.Vector3()).copy(P.pos);
  const m = SPACE.prints[SPACE.printIdx++ % SPACE.prints.length];
  const side = SPACE.printIdx % 2 ? 0.14 : -0.14;
  m.position.set(P.pos.x - Math.cos(P.heading) * side, P.pos.y + 0.03, P.pos.z + Math.sin(P.heading) * side);
  m.rotation.z = P.heading; m.visible = true; m.userData.used = true;
}
function plantFlag() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), mat('#ffffff', { metalness: 0.5, roughness: 0.3 })));
  g.children[0].position.y = 1.3;
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), signMat(`⭐ ${myName()}`, '#ff6fae', '#ffffff'));
  cloth.material.side = THREE.DoubleSide;
  cloth.position.set(0.78, 2.2, 0); g.add(cloth);
  g.position.set(P.pos.x + Math.sin(P.heading) * 0.9, P.pos.y, P.pos.z + Math.cos(P.heading) * 0.9);
  g.rotation.y = P.heading - Math.PI / 2;
  scene.add(g); SPACE.flags.push(g);
  Snd.fanfare(); P.cheerT = 1.8;
  PS.burst(g.position.x, g.position.y + 2, g.position.z, 50, ['#ffd23f', '#ff6fae', '#ffffff'], 4);
  toast(`🚩 ${SURF_NAME[SPACE.mode]}에 '${myName()}' 깃발을 꽂았어요! 우주 탐험가 최고!`);
  missionEvent('flag');
}
const nearFlag = () => SPACE.flags.some(f => f.position.distanceTo(P.pos) < 8);
function drawSpaceMini(ctx) {
  ctx.fillStyle = '#05061a'; ctx.fillRect(0, 0, 300, 300);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect((i * 97) % 300, (i * 57) % 300, 2, 2); }
  ctx.font = '26px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (SPACE.mode === 'space') {
    const sc = 300 / 16000;
    for (const k in BODIES) { const b = BODIES[k]; ctx.fillText(b.icon, 150 + (b.pos.x - P.pos.x) * sc * 2.2, 150 + (b.pos.z - P.pos.z) * sc * 2.2); }
  } else if (SPACE.mode === 'snow') drawSnowMini(ctx);
  else if (SPACE.mode === 'sea') drawSeaMini(ctx);
  else if (XW[SPACE.mode]) xwMini(ctx);
  else {
    const mars = SPACE.mode === 'mars';
    ctx.fillStyle = mars ? '#c0602e' : '#8a8a94'; ctx.beginPath(); ctx.arc(150, 150, 140, 0, 7); ctx.fill();
    const sc = 300 / 300, mk = mars ? SPACE.rover : SPACE.lander, pad = SPACE.pads[SPACE.mode];
    ctx.fillText(mars ? '🤖' : '🛸', 150 + (mk.x - P.pos.x) * sc, 150 + (mk.z - P.pos.z) * sc);
    ctx.fillText('🚀', 150 + (pad.x - P.pos.x) * sc, 150 + (pad.z - P.pos.z) * sc);
    for (const f of SPACE.flags) ctx.fillText('🚩', 150 + (f.position.x - P.pos.x) * sc, 150 + (f.position.z - P.pos.z) * sc);
  }
  if (typeof PARENTS !== 'undefined') {
    for (const k of ['mom', 'dad']) {
      const pr = PARENTS[k];
      if (pr.loc === SPACE.mode) {
        const sc = 300 / 300;
        ctx.fillText(pr.icon, clamp(150 + (pr.pos.x - P.pos.x) * sc, 16, 284), clamp(150 + (pr.pos.z - P.pos.z) * sc, 16, 284));
      }
    }
  }
  ctx.save(); ctx.translate(150, 150); ctx.rotate(-P.heading);
  ctx.fillStyle = '#7c5cff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(10, -9); ctx.lineTo(0, -4); ctx.lineTo(-10, -9); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

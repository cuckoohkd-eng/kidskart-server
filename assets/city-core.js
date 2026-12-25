'use strict';
// ===== 꼬마 시티 탐험 (1/4): 3D 기본, 재료, 사람, 탈것, 소리, 반짝이 =====
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const wrapA = a => { a = (a + Math.PI) % (Math.PI * 2); if (a < 0) a += Math.PI * 2; return a - Math.PI; };
const angDamp = (a, b, k, dt) => a + wrapA(b - a) * (1 - Math.exp(-k * dt));
// 같은 번호면 항상 같은 결과가 나오는 주사위 (집 안 가구가 매번 같도록)
function srand(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const spick = (r, a) => a[Math.floor(r() * a.length)];

// ---------- 저장 ----------
const save = { avatar: 0, map: 'city', quality: 'normal', nightCall: false, customs: [], stars: 0, harvest: {}, mission: {} };
try { Object.assign(save, JSON.parse(localStorage.getItem('city.save') || '{}')); } catch (e) {}
if (!['low', 'normal', 'high', 'ultra'].includes(save.quality)) save.quality = 'normal';
save.nightCall = !!save.nightCall;
if (!Array.isArray(save.customs)) save.customs = [];
if (!save.harvest || typeof save.harvest !== 'object') save.harvest = {};
if (!save.mission || typeof save.mission !== 'object') save.mission = {};
const store = () => { try { localStorage.setItem('city.save', JSON.stringify(save)); } catch (e) {} };
const harvestTotal = () => Object.values(save.harvest).reduce((a, b) => a + (b | 0), 0);

// ---------- 3D 기본 ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.15, 1400);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8aa070, 1.6);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0dc, 2.6);
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 260 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
scene.fog = new THREE.Fog(0xd6efff, 90, 330);

const QUALITY_CFG = {
  low:    { label: '🐢 그래픽: 나쁨', pr: 0.75, shadow: false, far: 1400, ped: 0.45 },
  normal: { label: '⚡ 그래픽: 보통', pr: 1.0,  shadow: false, far: 1400, ped: 0.7  },
  high:   { label: '✨ 그래픽: 좋음', pr: 1.25, shadow: true,  far: 1400, ped: 1.0  },
  ultra:  { label: '💎 그래픽: 최고', pr: 1.65, shadow: true,  far: 1800, ped: 1.2  },
};
const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function applyQuality() {
  const q = QUALITY_CFG[save.quality] || QUALITY_CFG.normal;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, IS_IOS ? Math.min(q.pr, 1.0) : q.pr));
  renderer.shadowMap.enabled = IS_IOS ? false : q.shadow;
  renderer.shadowMap.type = save.quality === 'ultra' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  sun.castShadow = !IS_IOS && q.shadow && !(typeof INT !== 'undefined' && INT.active);
  if (typeof SPACE === 'undefined' || !SPACE.mode || SPACE.mode === 'snow') {
    camera.far = q.far;
    camera.updateProjectionMatrix();
  }
  const qb = $('qBtn'); if (qb) qb.textContent = q.label;
}
function resize() {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
applyQuality(); resize();

const skyGeo = new THREE.SphereGeometry(1000, 24, 12);
skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(skyGeo.attributes.position.count * 3), 3));
const sky = new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
sky.renderOrder = -1;
scene.add(sky);
function setSky(top, hor) {
  const a = skyGeo.attributes.color, p = skyGeo.attributes.position, ct = new THREE.Color(top), ch = new THREE.Color(hor), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    c.copy(ch).lerp(ct, Math.pow(clamp(p.getY(i) / 1000, 0, 1), 0.55));
    a.setXYZ(i, c.r, c.g, c.b);
  }
  a.needsUpdate = true;
}

// ---------- 재료 & 무늬 ----------
const colorCache = {};
const C = hex => colorCache[hex] || (colorCache[hex] = new THREE.Color(hex));
const shade = (hex, f) => { const k = hex + '*' + f; return colorCache[k] || (colorCache[k] = new THREE.Color(hex).multiplyScalar(f)); };
const MAT = {};
function mat(color, extra) {
  const k = color + (extra ? JSON.stringify(extra) : '');
  return MAT[k] || (MAT[k] = new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8 }, extra || {})));
}
const solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
const glassMat = new THREE.MeshStandardMaterial({ color: 0xa8dcff, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.42 });
const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xdfe8ff, emissiveIntensity: 0.35, fog: false });

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
function speckle(g, w, h, n, colors, size = 2) {
  for (let i = 0; i < n; i++) { g.fillStyle = pick(colors); g.fillRect(Math.random() * w, Math.random() * h, size, size); }
}
const TEX = {
  facade: canvasTex(128, 128, (g) => {
    g.fillStyle = '#f5f5f5'; g.fillRect(0, 0, 128, 128);
    speckle(g, 128, 128, 160, ['rgba(0,0,0,0.04)', 'rgba(255,255,255,0.5)']);
    g.fillStyle = '#dde1e8'; g.fillRect(18, 20, 92, 88);
    const gr = g.createLinearGradient(0, 26, 0, 102); gr.addColorStop(0, '#7fa6dc'); gr.addColorStop(1, '#2e4672');
    g.fillStyle = gr; g.fillRect(24, 26, 80, 76);
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.beginPath(); g.moveTo(24, 70); g.lineTo(70, 26); g.lineTo(88, 26); g.lineTo(24, 88); g.fill();
    g.fillStyle = '#dde1e8'; g.fillRect(62, 26, 4, 76);
    g.fillStyle = '#c9cdd6'; g.fillRect(14, 104, 100, 6);
  }),
  tile: canvasTex(128, 128, (g) => {
    g.fillStyle = '#dcd8cf'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 4; i++) { g.fillStyle = pick(['#e2ded5', '#d6d2c8', '#dfdbd1']); g.fillRect((i % 2) * 64 + 2, (i >> 1) * 64 + 2, 60, 60); }
    speckle(g, 128, 128, 120, ['rgba(0,0,0,0.05)']);
    g.fillStyle = '#bdb8ad'; g.fillRect(0, 0, 128, 2); g.fillRect(0, 64, 128, 2); g.fillRect(0, 0, 2, 128); g.fillRect(64, 0, 2, 128);
  }),
  asphalt: canvasTex(256, 256, (g) => {
    g.fillStyle = '#4f545e'; g.fillRect(0, 0, 256, 256);
    speckle(g, 256, 256, 2600, ['rgba(255,255,255,0.06)', 'rgba(0,0,0,0.12)'], 2);
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 10, 256, 6); g.fillRect(0, 240, 256, 6);
    g.fillStyle = '#ffcf33'; g.fillRect(0, 124, 128, 8);
  }),
  snowroad: canvasTex(256, 256, (g) => {
    g.fillStyle = '#6b717d'; g.fillRect(0, 0, 256, 256);
    speckle(g, 256, 256, 1800, ['rgba(255,255,255,0.18)', 'rgba(0,0,0,0.08)'], 3);
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.fillRect(0, 0, 256, 22); g.fillRect(0, 234, 256, 22);
    g.fillStyle = '#ffffff'; g.fillRect(0, 125, 128, 6);
  }),
  dirt: canvasTex(256, 256, (g) => {
    g.fillStyle = '#c29a63'; g.fillRect(0, 0, 256, 256);
    speckle(g, 256, 256, 2200, ['rgba(90,60,20,0.18)', 'rgba(255,240,200,0.2)'], 3);
    g.fillStyle = 'rgba(110,75,35,0.28)'; g.fillRect(0, 52, 256, 26); g.fillRect(0, 178, 256, 26);
  }),
  ground: canvasTex(256, 256, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
    speckle(g, 256, 256, 3000, ['rgba(0,0,0,0.07)', 'rgba(0,40,0,0.05)', 'rgba(255,255,255,0.6)'], 3);
  }),
  water: canvasTex(256, 256, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(120,200,255,0.55)'; g.lineWidth = 3;
    for (let i = 0; i < 18; i++) {
      const y = Math.random() * 256, x = Math.random() * 256;
      g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 18, y - 6, x + 36, y); g.stroke();
    }
  }),
  wood: canvasTex(256, 256, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = pick(['#e8c9a0', '#dfbd92', '#ecd2ad', '#e3c39a']); g.fillRect(0, i * 32, 256, 32);
      g.fillStyle = 'rgba(120,80,40,0.25)'; g.fillRect(0, i * 32, 256, 2);
      g.fillRect((i * 97) % 256, i * 32, 2, 32);
    }
    speckle(g, 256, 256, 500, ['rgba(120,80,40,0.08)'], 3);
  }),
  marble: canvasTex(256, 256, (g) => {
    g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = 'rgba(160,160,170,0.25)'; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(Math.random() * 256, 0); g.bezierCurveTo(Math.random() * 256, 80, Math.random() * 256, 170, Math.random() * 256, 256); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, 256, 2); g.fillRect(0, 0, 2, 256); g.fillRect(0, 128, 256, 2); g.fillRect(128, 0, 2, 256);
  }),
  wall: canvasTex(128, 128, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(0,0,0,0.035)';
    for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 6, 128);
  }),
  spark: (() => {
    const t = canvasTex(64, 64, (g) => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.8)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  })(),
};
// 간판 (가게 이름이 반짝여요)
const signCache = {};
function signMat(text, bg, fg) {
  const k = text + bg + fg;
  if (signCache[k]) return signCache[k];
  const t = canvasTex(320, 112, (g) => {
    g.fillStyle = bg; g.beginPath(); g.roundRect ? g.roundRect(4, 4, 312, 104, 26) : g.rect(4, 4, 312, 104); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 6; g.stroke();
    g.fillStyle = fg; g.font = '900 52px "Jua","Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 160, 60);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return signCache[k] = new THREE.MeshBasicMaterial({ map: t, fog: false });
}

// ---------- 모양 합치기 (그리기 횟수를 줄여서 휴대폰에서도 빠르게) ----------
const G = {
  box: new THREE.BoxGeometry(1, 1, 1),
  plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
  cone: new THREE.ConeGeometry(0.5, 1, 10),
  pyr: new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4),
  sph: new THREE.IcosahedronGeometry(0.5, 1),
  ball: new THREE.SphereGeometry(0.5, 14, 10),
};
const NI = new Map();
const nonIndexed = g => { let n = NI.get(g); if (!n) { n = g.index ? g.toNonIndexed() : g; NI.set(g, n); } return n; };
const _v = new THREE.Vector3(), _n3 = new THREE.Matrix3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _sv = new THREE.Vector3(), _pv = new THREE.Vector3();
class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; }
  add(geo, m, col, uvFn) {
    const g = nonIndexed(geo), P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv;
    _n3.getNormalMatrix(m);
    const c = col || C('#ffffff');
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(Nn, i).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(c.r, c.g, c.b);
      let uu = U ? U.getX(i) : 0, vv = U ? U.getY(i) : 0;
      if (uvFn) { const r = uvFn(uu, vv, i); uu = r[0]; vv = r[1]; }
      this.u.push(uu, vv);
    }
  }
  get empty() { return !this.p.length; }
  build() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.computeBoundingSphere();
    return g;
  }
}
function M(x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rx = 0, rz = 0) {
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e);
  return new THREE.Matrix4().compose(_pv.set(x, y, z), _q, _sv.set(sx, sy, sz));
}
const box = (b, x, y, z, w, h, d, col, ry = 0) => b.add(G.box, M(x, y, z, w, h, d, ry), col);
// 건물 창문: 층과 칸에 맞춰 무늬를 반복, 지붕은 벽 색깔 부분만
const facadeUV = (w, h, d) => (u, v, i) => {
  const f = (i / 6) | 0;
  if (f === 2 || f === 3) return [0.02, 0.02];
  return [u * Math.max(1, Math.round((f < 2 ? d : w) / 4)), v * Math.max(1, Math.round(h / 3.4))];
};
const topUV = (w, d, rep) => (u, v, i) => ((i / 6) | 0) === 2 ? [u * w / rep, v * d / rep] : [0.25, 0.25];

// ---------- 사람 (아바타처럼 얼굴, 머리, 옷, 신발을 하나하나 꾸며요) ----------
const PG = {
  torso: new THREE.CapsuleGeometry(0.25, 0.36, 4, 16),
  arm: new THREE.CapsuleGeometry(0.085, 0.4, 3, 10).translate(0, -0.25, 0),
  hand: new THREE.SphereGeometry(0.078, 10, 8).translate(0, -0.55, 0),
  sleeve: new THREE.CapsuleGeometry(0.106, 0.1, 3, 10).translate(0, -0.08, 0),
  leg: new THREE.CapsuleGeometry(0.105, 0.4, 3, 10).translate(0, -0.27, 0),
  shorts: new THREE.CapsuleGeometry(0.13, 0.14, 3, 10).translate(0, -0.1, 0),
  head: new THREE.SphereGeometry(0.31, 26, 18),
  ear: new THREE.SphereGeometry(0.065, 10, 8),
  hairCap: new THREE.SphereGeometry(0.33, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
  hairLong: new THREE.CapsuleGeometry(0.29, 0.32, 4, 12),
  side: new THREE.CapsuleGeometry(0.1, 0.26, 4, 8),
  braid: new THREE.CapsuleGeometry(0.075, 0.42, 4, 8),
  capTop: new THREE.SphereGeometry(0.335, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
  brim: new THREE.BoxGeometry(0.36, 0.04, 0.26),
  spike: new THREE.ConeGeometry(0.09, 0.26, 6),
  shoe: new THREE.BoxGeometry(0.17, 0.12, 0.3).translate(0, -0.6, 0.04),
  sole: new THREE.BoxGeometry(0.185, 0.045, 0.32).translate(0, -0.665, 0.045),
  boot: new THREE.CylinderGeometry(0.12, 0.11, 0.3, 10).translate(0, -0.5, 0),
  foot: new THREE.BoxGeometry(0.15, 0.08, 0.27).translate(0, -0.61, 0.04),
  band: new THREE.BoxGeometry(0.19, 0.035, 0.07).translate(0, -0.6, 0.1),
  cape: new THREE.PlaneGeometry(0.62, 1.0, 1, 6).translate(0, -0.5, 0),
  skirt: new THREE.ConeGeometry(0.44, 0.5, 18, 1, true),
  longSkirt: new THREE.ConeGeometry(0.56, 1.05, 22, 1, true),
  bib: new THREE.BoxGeometry(0.36, 0.3, 0.06),
  strap: new THREE.BoxGeometry(0.06, 0.34, 0.04),
  tie: new THREE.BoxGeometry(0.08, 0.32, 0.04),
  pack: new THREE.BoxGeometry(0.4, 0.46, 0.2),
  ring: new THREE.CylinderGeometry(0.2, 0.23, 0.12, 12, 1, true),
  bowCone: new THREE.ConeGeometry(0.08, 0.16, 8),
  phone: new THREE.TorusGeometry(0.33, 0.035, 6, 16, Math.PI),
  disc: new THREE.CylinderGeometry(0.1, 0.1, 0.06, 12),
  collar: new THREE.BoxGeometry(0.15, 0.04, 0.11),
  panel: new THREE.BoxGeometry(0.2, 0.52, 0.03),
  thin: new THREE.BoxGeometry(0.03, 0.42, 0.02),
  string: new THREE.BoxGeometry(0.018, 0.16, 0.018),
  stripe: new THREE.BoxGeometry(0.025, 0.46, 0.04),
  print: new THREE.PlaneGeometry(0.24, 0.24),
  lens: new THREE.TorusGeometry(0.058, 0.012, 6, 20),
  lensSq: new THREE.TorusGeometry(0.07, 0.013, 4, 4),
  lensIn: new THREE.CircleGeometry(0.056, 18),
  pom: new THREE.SphereGeometry(0.09, 10, 8),
  scarf: new THREE.TorusGeometry(0.2, 0.07, 8, 20),
  chain: new THREE.TorusGeometry(0.21, 0.012, 5, 28),
  wing: new THREE.SphereGeometry(0.3, 12, 8),
};

// 옷감 무늬 (줄무늬, 땡땡이, 체크, 별, 하트, 꽃, 청바지, 색동)
const clothCache = {};
function clothMat(col, pat = 'plain', col2 = '#ffffff', dbl = false) {
  if (!pat || pat === 'plain') return mat(col, dbl ? { side: THREE.DoubleSide } : undefined);
  const k = col + pat + col2 + dbl;
  if (clothCache[k]) return clothCache[k];
  const heart = (g, x, y, s) => { g.beginPath(); g.moveTo(x, y + s * 0.9); g.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35); g.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.9); g.fill(); };
  const star = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); };
  const t = canvasTex(128, 128, (g) => {
    g.fillStyle = col; g.fillRect(0, 0, 128, 128);
    g.fillStyle = col2;
    switch (pat) {
      case 'stripe': for (let y = 0; y < 128; y += 32) g.fillRect(0, y, 128, 13); break;
      case 'dots': for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(x * 32 + (y % 2) * 16 + 8, y * 32 + 16, 6.5, 0, 7); g.fill(); } break;
      case 'check':
        g.globalAlpha = 0.5;
        for (let i = 0; i < 128; i += 32) { g.fillRect(i, 0, 14, 128); g.fillRect(0, i, 128, 14); }
        g.globalAlpha = 0.25; g.fillStyle = '#000000'; for (let i = 22; i < 128; i += 32) { g.fillRect(i, 0, 3, 128); g.fillRect(0, i, 128, 3); }
        g.globalAlpha = 1; break;
      case 'star': for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) star(g, x * 64 + (y % 2) * 32 + 20, y * 64 + 32, 13); break;
      case 'heart': for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) heart(g, x * 64 + (y % 2) * 32 + 20, y * 64 + 32, 12); break;
      case 'flower':
        for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
          const cx = x * 64 + (y % 2) * 32 + 20, cy = y * 64 + 32;
          for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.beginPath(); g.arc(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8, 6.5, 0, 7); g.fill(); }
          g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(cx, cy, 5, 0, 7); g.fill(); g.fillStyle = col2;
        }
        break;
      case 'camo':
        for (let i = 0; i < 26; i++) { g.fillStyle = pick([col2, shade(col, 0.7).getStyle(), shade(col, 1.25).getStyle()]); g.beginPath(); g.ellipse(Math.random() * 128, Math.random() * 128, rand(8, 20), rand(5, 12), rand(0, 3), 0, 7); g.fill(); }
        break;
      case 'denim':
        speckle(g, 128, 128, 1400, ['rgba(255,255,255,0.12)', 'rgba(0,0,30,0.12)'], 2);
        g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1;
        for (let i = -128; i < 128; i += 5) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); }
        g.strokeStyle = '#e8a23a'; g.setLineDash([4, 3]); g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(30, 0); g.lineTo(30, 128); g.stroke(); g.setLineDash([]);
        break;
      case 'web':
        g.strokeStyle = col2; g.lineWidth = 2.2;
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 100, 64 + Math.sin(a) * 100); g.stroke(); }
        for (const r of [16, 34, 54, 76]) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * Math.PI / 4, m = i ? (a - Math.PI / 8) : 0; const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r; if (!i) g.moveTo(x, y); else g.quadraticCurveTo(64 + Math.cos(m) * r * 0.8, 64 + Math.sin(m) * r * 0.8, x, y); } g.stroke(); }
        break;
      case 'plate':
        g.strokeStyle = col2; g.lineWidth = 3; g.strokeRect(6, 6, 116, 116); g.beginPath(); g.moveTo(64, 6); g.lineTo(64, 122); g.moveTo(6, 64); g.lineTo(122, 64); g.stroke();
        g.fillStyle = col2; for (const [x, y] of [[14, 14], [114, 14], [14, 114], [114, 114]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
        break;
      case 'saek': {
        const cs = ['#e8384f', '#ffd23f', '#34c759', '#3d9bff', '#a66bff', '#ff8fc8', '#ffffff'];
        for (let i = 0; i < 7; i++) { g.fillStyle = cs[i]; g.fillRect(0, i * 128 / 7, 128, 128 / 7 + 1); }
        break;
      }
    }
  });
  const rep = { stripe: [1, 1.6], dots: [4, 2.5], check: [3, 2], star: [3, 2], heart: [3, 2], flower: [3, 2], camo: [2, 1.5], denim: [2, 2], saek: [1, 1.2], web: [1.5, 1.5], plate: [2, 2] }[pat] || [2, 2];
  t.repeat.set(rep[0], rep[1]);
  return clothCache[k] = new THREE.MeshStandardMaterial({ map: t, roughness: pat === 'denim' ? 0.95 : pat === 'plate' ? 0.35 : 0.85, metalness: pat === 'plate' ? 0.55 : 0, side: dbl ? THREE.DoubleSide : THREE.FrontSide });
}
// 가슴 그림 (별, 하트, 공룡, 자동차…)
const printCache = {};
function printMat(kind) {
  if (printCache[kind]) return printCache[kind];
  const t = canvasTex(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128);
    const st = (x, y, r, f) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fillStyle = f; g.fill(); };
    switch (kind) {
      case 'star': st(64, 68, 54, '#ffd23f'); g.lineWidth = 5; g.strokeStyle = '#ff8a3d'; g.stroke(); break;
      case 'heart':
        g.fillStyle = '#ff4d6d'; g.beginPath(); g.moveTo(64, 112); g.bezierCurveTo(0, 70, 20, 10, 64, 40); g.bezierCurveTo(108, 10, 128, 70, 64, 112); g.fill(); break;
      case 'smile':
        g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fill();
        g.fillStyle = '#3a2a20'; g.beginPath(); g.arc(46, 52, 7, 0, 7); g.arc(82, 52, 7, 0, 7); g.fill();
        g.strokeStyle = '#3a2a20'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.arc(64, 66, 28, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); break;
      case 'rainbow':
        ['#e8384f', '#ff8a3d', '#ffd23f', '#34c759', '#3d9bff', '#a66bff'].forEach((c, i) => { g.strokeStyle = c; g.lineWidth = 8; g.beginPath(); g.arc(64, 96, 54 - i * 8, Math.PI, 0); g.stroke(); });
        break;
      case 'core': {
        const r = g.createRadialGradient(64, 64, 4, 64, 64, 46); r.addColorStop(0, '#ffffff'); r.addColorStop(0.45, '#7fe8ff'); r.addColorStop(1, 'rgba(60,180,255,0)');
        g.fillStyle = r; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#2b6fd6'; g.beginPath(); g.arc(64, 64, 34, 0, 7); g.stroke(); break;
      }
      case 'hero':
        g.fillStyle = '#ffd23f'; g.beginPath(); g.moveTo(64, 10); g.lineTo(122, 64); g.lineTo(64, 118); g.lineTo(6, 64); g.closePath(); g.fill();
        g.lineWidth = 6; g.strokeStyle = '#e8384f'; g.stroke(); st(64, 66, 34, '#e8384f'); break;
      default:
        g.font = '96px "Segoe UI Emoji","Noto Color Emoji","Apple Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText({ dino: '🦖', car: '🚗', rocket: '🚀', cat: '🐱', bunny: '🐰', ball: '⚽', spider: '🕸️', giant: '💪', ant: '🐜', pearl: '🐉', wind: '💨', snowflake: '❄️', ghost: '👻', mole: '⛏️', spring: '🌀', cloud: '☁️', drop: '💧', bubble: '🫧' }[kind] || '⭐', 64, 70);
    }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return printCache[kind] = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
}

const faceCache = {};
const LIP_COLORS = { none: null, pink: '#ff7f9f', red: '#e8384f', coral: '#ff8a65', berry: '#b03060' };
function drawFace(g, o) {
  g.scale(2, 2);
  g.fillStyle = o.skin; g.fillRect(0, 0, 256, 128);
  const ink = '#2a2230', E = [[53, 61], [75, 61]], eyeCol = o.eyeColor || '#5a3a22';
  const deco = o.deco || 'blush', lip = LIP_COLORS[o.lips] || null;
  const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const star = (x, y, r, fill) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fillStyle = fill; g.fill();
  };
  // 얼굴 그림자 (입체감)
  const sh = g.createRadialGradient(64, 66, 10, 64, 66, 46);
  sh.addColorStop(0, 'rgba(255,255,255,0.10)'); sh.addColorStop(1, 'rgba(120,60,40,0.10)');
  g.fillStyle = sh; g.fillRect(14, 20, 100, 100);
  if (deco === 'beard') {
    g.fillStyle = '#f4f4f4';
    g.beginPath(); g.ellipse(64, 100, 30, 34, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(58, 76, 9, 4, 0.3, 0, 7); g.ellipse(70, 76, 9, 4, -0.3, 0, 7); g.fill();
  }
  if (deco === 'blush' || deco === 'heart' || deco === 'star' || deco === 'beard') {
    g.fillStyle = 'rgba(255,120,130,0.38)';
    g.beginPath(); g.ellipse(42, 74, 7, 4, 0, 0, 7); g.ellipse(86, 74, 7, 4, 0, 0, 7); g.fill();
  }
  if (deco === 'cheek') { dot(42, 74, 7, 'rgba(255,90,110,0.5)'); dot(86, 74, 7, 'rgba(255,90,110,0.5)'); }
  // 눈썹
  const bc = new THREE.Color(o.hairColor || '#2b1d14'); bc.multiplyScalar(0.7);
  g.strokeStyle = '#' + bc.getHexString(); g.lineCap = 'round';
  for (const [x, y] of E) {
    const s = x < 64 ? 1 : -1, ox = x - 6.5 * s, ix = x + 6.5 * s;
    g.beginPath();
    switch (o.brows || 'soft') {
      case 'thick': g.lineWidth = 4.2; g.moveTo(ox, y - 11); g.quadraticCurveTo(x, y - 16, ix, y - 12); break;
      case 'straight': g.lineWidth = 3.4; g.moveTo(ox, y - 12.5); g.lineTo(ix, y - 12.5); break;
      case 'arch': g.lineWidth = 2.4; g.moveTo(ox, y - 10); g.quadraticCurveTo(x - s * 1.5, y - 19, ix, y - 12); break;
      case 'worried': g.lineWidth = 2.8; g.moveTo(ox, y - 10.5); g.lineTo(ix, y - 15); break;
      case 'brave': g.lineWidth = 3.4; g.moveTo(ox, y - 15); g.lineTo(ix, y - 11); break;
      case 'none': break;
      default: g.lineWidth = 2.2; g.moveTo(ox, y - 11); g.quadraticCurveTo(x, y - 15, ix, y - 11.5);
    }
    g.stroke();
  }
  // 눈
  const iris = (x, y, sx, sy, irisK = 1) => {
    g.save();
    g.beginPath(); g.ellipse(x, y, 6.2 * sx, 7.2 * sy, 0, 0, 7); g.fillStyle = '#ffffff'; g.fill(); g.clip();
    dot(x, y + 0.9 * sy, 4.9 * sx * irisK, eyeCol);
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(x, y + 0.9 * sy, 4.9 * sx * irisK, Math.PI * 1.1, Math.PI * 1.9); g.lineTo(x, y); g.fill();
    dot(x, y + 0.9 * sy, 2.3 * sx * irisK, '#120c10');
    g.restore();
    dot(x + 1.9 * sx, y - 2.2 * sy, 1.8 * sx, '#ffffff'); dot(x - 1.7 * sx, y + 3 * sy, 0.9 * sx, '#ffffff');
    g.strokeStyle = ink; g.lineWidth = 1.9; g.beginPath(); g.ellipse(x, y, 6.2 * sx, 7.2 * sy, 0, Math.PI * 1.02, Math.PI * 1.98); g.stroke();
  };
  const lashes = (x, y, sx, sy) => {
    const s = x < 64 ? -1 : 1;
    g.strokeStyle = ink; g.lineWidth = 1.6;
    for (let k = 0; k < 3; k++) { const a = -0.5 - k * 0.45; const bx = x + s * Math.cos(a) * 6.2 * sx, by = y + Math.sin(a) * 7.2 * sy; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + s * 2.6, by - 2.4); g.stroke(); }
  };
  g.strokeStyle = ink; g.lineWidth = 3; g.lineCap = 'round';
  switch (o.eyes || 'round') {
    case 'big': E.forEach(([x, y]) => { iris(x, y, 1.22, 1.3, 1.05); dot(x - 2.4, y - 1, 1.2, '#ffffff'); }); break;
    case 'cute': E.forEach(([x, y]) => { iris(x, y + 1, 1.08, 1.45, 1.15); lashes(x, y + 1, 1.08, 1.45); }); break;
    case 'lash': E.forEach(([x, y]) => { iris(x, y, 1, 1); lashes(x, y, 1, 1); }); break;
    case 'sharp': E.forEach(([x, y]) => { iris(x, y, 1.15, 0.72); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - 7.5, y - 2); g.lineTo(x + 7.5, y - 4); g.stroke(); }); break;
    case 'happy': E.forEach(([x, y]) => { g.lineWidth = 3; g.beginPath(); g.arc(x, y + 3, 5.5, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }); break;
    case 'sleepy':
      E.forEach(([x, y]) => { iris(x, y + 1, 1, 0.95); g.fillStyle = o.skin; g.fillRect(x - 8, y - 9, 16, 9.2); g.strokeStyle = ink; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x - 6.5, y + 0.2); g.lineTo(x + 6.5, y + 0.2); g.stroke(); });
      break;
    case 'wink':
      iris(E[0][0], E[0][1], 1, 1);
      g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.moveTo(71, 57); g.lineTo(78, 61); g.lineTo(71, 65); g.stroke(); break;
    case 'star': E.forEach(([x, y]) => star(x, y, 7.5, '#ffb800')); break;
    case 'dot': E.forEach(([x, y]) => { g.fillStyle = ink; g.beginPath(); g.ellipse(x, y, 4, 6, 0, 0, 7); g.fill(); dot(x + 1, y - 3, 1.4, '#fff'); }); break;
    default: E.forEach(([x, y]) => iris(x, y, 1, 1));
  }
  // 코
  switch (o.nose || 'dot') {
    case 'dot': dot(64, 70, 1.7, 'rgba(120,60,40,0.6)'); break;
    case 'round': dot(64, 70, 3.8, 'rgba(0,0,0,0.12)'); dot(63, 69, 1.4, 'rgba(255,255,255,0.4)'); break;
    case 'button': g.fillStyle = '#ff8fa3'; g.beginPath(); g.ellipse(64, 70, 3.6, 2.5, 0, 0, 7); g.fill(); break;
    case 'small': dot(62, 71, 1.1, 'rgba(110,50,40,0.7)'); dot(66, 71, 1.1, 'rgba(110,50,40,0.7)'); break;
    case 'tall': g.strokeStyle = 'rgba(110,60,40,0.5)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(65, 63); g.quadraticCurveTo(67, 70, 63, 72); g.stroke(); break;
  }
  // 입
  const mc = lip || '#7a3a3a';
  g.strokeStyle = mc; g.lineWidth = 2.6; g.lineCap = 'round';
  switch (o.mouth || 'smile') {
    case 'grin':
      g.fillStyle = '#7a2a2a'; g.beginPath(); g.moveTo(55, 76); g.quadraticCurveTo(64, 91, 73, 76); g.closePath(); g.fill();
      g.fillStyle = '#fff'; g.fillRect(57.5, 76, 13, 3.2);
      g.fillStyle = '#ff7f8f'; g.beginPath(); g.ellipse(64, 84, 4, 2, 0, 0, 7); g.fill();
      if (lip) { g.lineWidth = 1.6; g.beginPath(); g.moveTo(55, 76); g.quadraticCurveTo(64, 91, 73, 76); g.closePath(); g.stroke(); }
      break;
    case 'open': g.fillStyle = '#7a2a2a'; g.beginPath(); g.ellipse(64, 80, 3.8, 4.8, 0, 0, 7); g.fill(); if (lip) { g.lineWidth = 1.8; g.stroke(); } break;
    case 'tongue':
      g.beginPath(); g.arc(64, 74, 6, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      g.fillStyle = '#ff6f8f'; g.beginPath(); g.ellipse(66, 81, 3, 3, 0, 0, 7); g.fill(); break;
    case 'cat': g.beginPath(); g.arc(60, 76, 4, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(68, 76, 4, 0, Math.PI); g.stroke(); break;
    case 'lips': {
      g.fillStyle = lip || '#e0707a';
      g.beginPath(); g.moveTo(56, 78); g.quadraticCurveTo(60, 73, 64, 76); g.quadraticCurveTo(68, 73, 72, 78); g.quadraticCurveTo(64, 85, 56, 78); g.fill();
      g.strokeStyle = 'rgba(90,20,30,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(57, 78); g.quadraticCurveTo(64, 79.5, 71, 78); g.stroke();
      dot(66, 80.5, 1, 'rgba(255,255,255,0.6)');
      break;
    }
    case 'smirk': g.beginPath(); g.moveTo(57, 77); g.quadraticCurveTo(66, 80, 71, 73); g.stroke(); break;
    case 'kiss': g.lineWidth = 2.2; g.beginPath(); g.arc(64, 77, 2.8, 0, 7); g.stroke(); dot(64, 77, 2, lip || '#e0707a'); break;
    default: g.beginPath(); g.arc(64, 72, 6.5, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  }
  switch (deco) {
    case 'freckles': for (const [x, y] of [[41, 70], [45, 74], [39, 75], [87, 70], [83, 74], [89, 75]]) dot(x, y, 1.3, 'rgba(140,80,40,0.7)'); break;
    case 'glasses':
      g.strokeStyle = '#333a55'; g.lineWidth = 2.5;
      for (const [x, y] of E) { g.beginPath(); g.arc(x, y, 9.5, 0, 7); g.stroke(); }
      g.beginPath(); g.moveTo(62.5, 60); g.lineTo(65.5, 60); g.stroke(); break;
    case 'star': star(88, 74, 6, '#ffd23f'); break;
    case 'heart':
      g.fillStyle = '#ff4d6d'; g.beginPath(); g.moveTo(88, 78); g.bezierCurveTo(80, 72, 84, 66, 88, 71); g.bezierCurveTo(92, 66, 96, 72, 88, 78); g.fill(); break;
    case 'bandaid':
      g.save(); g.translate(42, 74); g.rotate(-0.5); g.fillStyle = '#f2c79a'; g.fillRect(-8, -3, 16, 6);
      g.fillStyle = '#e0a87c'; g.fillRect(-3, -3, 6, 6); g.restore(); break;
    case 'mustache':
      g.fillStyle = new THREE.Color(o.hairColor || '#2b1d14').getStyle();
      g.beginPath(); g.ellipse(59, 74, 6, 2.6, 0.25, 0, 7); g.ellipse(69, 74, 6, 2.6, -0.25, 0, 7); g.fill(); break;
    case 'whisker':
      g.strokeStyle = 'rgba(60,40,40,0.7)'; g.lineWidth = 1.4;
      for (const s of [-1, 1]) for (const dy of [-3, 1, 5]) { g.beginPath(); g.moveTo(64 + s * 10, 72 + dy * 0.5); g.lineTo(64 + s * 24, 70 + dy); g.stroke(); }
      dot(64, 70, 2.4, '#3a2a2a'); break;
    case 'mole': dot(74, 79, 1.3, 'rgba(60,30,20,0.85)'); break;
  }
}
function faceMat(o) {
  if (o.facePhoto && typeof o.facePhoto === 'string' && o.facePhoto.startsWith('data:image/')) {
    const key = 'photo|' + o.skin + '|' + o.facePhoto;
    if (faceCache[key]) return faceCache[key];
    const t = canvasTex(512, 256, g => {
      g.fillStyle = o.skin; g.fillRect(0, 0, 512, 256);
    });
    t.wrapS = THREE.ClampToEdgeWrapping;
    const m = faceCache[key] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.65 });
    const img = new Image();
    img.onload = () => {
      const cv = t.image, g = cv.getContext('2d');
      g.fillStyle = o.skin; g.fillRect(0, 0, 512, 256);
      g.save();
      g.beginPath(); g.ellipse(128, 130, 82, 92, 0, 0, Math.PI * 2); g.clip();
      g.drawImage(img, 128 - 86, 130 - 94, 172, 188);
      g.restore();
      const grad = g.createRadialGradient(128, 130, 56, 128, 130, 88);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, o.skin);
      g.fillStyle = grad;
      g.beginPath(); g.ellipse(128, 130, 86, 96, 0, 0, Math.PI * 2); g.fill();
      t.needsUpdate = true;
    };
    img.src = o.facePhoto;
    return m;
  }
  const key = [o.skin, o.eyes, o.eyeColor, o.brows, o.hairColor, o.nose, o.mouth, o.lips, o.deco].join('|');
  if (faceCache[key]) return faceCache[key];
  const t = canvasTex(512, 256, g => drawFace(g, o));
  t.wrapS = THREE.ClampToEdgeWrapping;
  return faceCache[key] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.65 });
}
function buildHair(gp, style, m) {
  const add = (geo, x, y, z, sx = 1, sy = 1, sz = 1) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.scale.set(sx, sy, sz); gp.add(me); return me; };
  if (style === 'bald') return;
  if (style === 'cap') { add(PG.capTop, 0, 0.02, 0); add(PG.brim, 0, 0.08, 0.3); return; }
  if (style === 'curly') { add(G.ball, 0, 0.1, -0.03, 0.8, 0.68, 0.78); return; }
  if (style === 'afro') { add(G.ball, 0, 0.14, -0.04, 0.98, 0.88, 0.96); return; }
  if (style === 'mohawk') {
    add(PG.hairCap, 0, 0, -0.01, 0.93, 0.9, 0.93).rotation.x = -0.25;
    for (let i = 0; i < 6; i++) { const a = -0.9 + i * 0.42, me = add(PG.spike, 0, Math.cos(a) * 0.33, Math.sin(a) * 0.33, 0.9, 1.2, 0.9); me.rotation.x = a; }
    return;
  }
  add(PG.hairCap, 0, 0, -0.01).rotation.x = -0.18;
  if (style === 'long' || style === 'wavy') add(PG.hairLong, 0, -0.28, -0.1);
  if (style === 'wavy') for (const s of [1, -1]) for (let k = 0; k < 3; k++) add(G.ball, s * 0.24, -0.12 - k * 0.17, -0.06, 0.2, 0.2, 0.2);
  if (style === 'bob') { add(PG.side, 0.27, -0.12, -0.02); add(PG.side, -0.27, -0.12, -0.02); add(G.ball, 0, -0.08, -0.15, 0.62, 0.48, 0.4); }
  if (style === 'pigtail') { add(G.ball, 0.37, -0.08, -0.06, 0.26, 0.34, 0.26); add(G.ball, -0.37, -0.08, -0.06, 0.26, 0.34, 0.26); }
  if (style === 'bun') add(G.ball, 0, 0.33, -0.12, 0.3, 0.3, 0.3);
  if (style === 'ponytail') { add(G.ball, 0, 0.12, -0.3, 0.2, 0.2, 0.2); add(PG.hairLong, 0, -0.16, -0.38, 0.42, 0.62, 0.42).rotation.x = 0.35; }
  if (style === 'braids') for (const s of [1, -1]) { add(PG.braid, s * 0.25, -0.38, -0.06).rotation.z = s * 0.12; add(G.ball, s * 0.27, -0.7, -0.06, 0.12, 0.12, 0.12); }
  if (style === 'side') add(G.ball, 0.1, 0.17, 0.2, 0.42, 0.16, 0.2).rotation.z = -0.4;
  if (style === 'spiky') for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2, me = add(PG.spike, Math.cos(a) * 0.17, 0.3, Math.sin(a) * 0.17 - 0.03);
    me.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
  }
}
// 안경 (진짜 테가 있는 안경)
function buildGlasses(head, kind) {
  if (!kind || kind === 'none') return;
  const frame = mat({ round: '#3a3f55', square: '#2d3436', sun: '#1c1c1c', pink: '#ff6fae', gold: '#d9a520' }[kind] || '#333', { metalness: kind === 'gold' ? 0.6 : 0.1, roughness: 0.35 });
  const lensM = kind === 'sun' ? mat('#1a1d2e', { roughness: 0.1, metalness: 0.5 }) : kind === 'pink' ? new THREE.MeshStandardMaterial({ color: '#ff9ad5', transparent: true, opacity: 0.45 }) : null;
  for (const s of [1, -1]) {
    const r = new THREE.Mesh(kind === 'square' ? PG.lensSq : PG.lens, frame);
    r.position.set(s * 0.083, 0.035, 0.305); if (kind === 'square') r.rotation.z = Math.PI / 4;
    r.rotation.y = s * 0.27; head.add(r);
    if (lensM) { const l = new THREE.Mesh(PG.lensIn, lensM); l.position.copy(r.position); l.rotation.y = r.rotation.y; head.add(l); }
  }
  const br = new THREE.Mesh(G.box, frame); br.scale.set(0.05, 0.012, 0.012); br.position.set(0, 0.045, 0.32); head.add(br);
}
const LOOK_DEFAULT = { name: '친구', skin: '#ffd9b8', face: 'round', brows: 'soft', hair: 'short', hairColor: '#2b1d14', eyes: 'round', eyeColor: '#5a3a22', nose: 'dot', mouth: 'smile', lips: 'none', deco: 'blush',
  outfit: 'tee', pattern: 'plain', print: 'none', shirt: '#ff7a59', shirt2: '#ffffff', bottom: 'pants', pants: '#3d5a80', shoeType: 'sneaker', shoes: '#ffffff', glasses: 'none', acc: 'none', scale: 1, hero: 'super', pet: 'none', petName: '뭉치', bmon: '', bday: '' };
const FACE_SHAPES = { round: [1, 1, 1], oval: [0.95, 1.06, 0.97], long: [0.9, 1.12, 0.95], wide: [1.08, 0.94, 1.02], baby: [1.07, 1.03, 1.05] };
const LONG_SLEEVE = { longtee: 1, shirt: 1, hoodie: 1, jacket: 1, sweater: 1, suit: 1, sporty: 1, hanbok: 1 };
// 사람: g(위치/방향) > b(허리, 기울이기) > 몸 부분들
function makePerson(look) {
  const o = Object.assign({}, LOOK_DEFAULT, look);
  if (!o.shoes) o.shoes = '#ffffff';
  const g = new THREE.Group(); g.rotation.order = 'YXZ';
  const b = new THREE.Group(); b.position.y = 1.0; b.rotation.order = 'YXZ'; g.add(b);
  const mesh = (geo, m, parent, x = 0, y = 0, z = 0) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); parent.add(me); return me; };
  const skinM = mat(o.skin), top = o.outfit, dress = top === 'dress', hanbok = top === 'hanbok';
  const topM = clothMat(o.shirt, o.pattern, o.shirt2), s2M = mat(o.shirt2);
  const torso = mesh(PG.torso, top === 'jacket' || hanbok ? mat(o.shirt) : topM, b, 0, -0.02, 0); torso.castShadow = true;
  const head = mesh(PG.head, faceMat(o), b, 0, 0.6, 0); head.castShadow = true;
  head.scale.set(...(FACE_SHAPES[o.face] || FACE_SHAPES.round));
  for (const s of [1, -1]) mesh(PG.ear, skinM, head, s * 0.3, 0, -0.02).scale.set(0.7, 1, 0.8);
  const hairG = new THREE.Group(); head.add(hairG);
  buildHair(hairG, o.hair, mat(o.hairColor, { roughness: 0.6 }));
  buildGlasses(head, o.glasses);
  // 팔: 긴소매면 옷감, 반소매면 피부 + 소매
  const longS = !!LONG_SLEEVE[top];
  const sleeveM = hanbok ? clothMat('#ffffff', 'saek') : top === 'jacket' ? mat(o.shirt) : topM;
  const limb = (geo, m, x, y) => { const pv = new THREE.Group(); pv.position.set(x, y, 0); b.add(pv); pv.add(new THREE.Mesh(geo, m)); return pv; };
  const armL = limb(PG.arm, longS ? sleeveM : skinM, 0.34, 0.24), armR = limb(PG.arm, longS ? sleeveM : skinM, -0.34, 0.24);
  for (const [a, s] of [[armL, 1], [armR, -1]]) {
    mesh(PG.hand, skinM, a);
    if (!longS) mesh(PG.sleeve, topM, a);
    if (top === 'sporty') mesh(PG.stripe, s2M, a, s * 0.08, -0.25, 0);
  }
  // 다리: 바지, 청바지, 반바지, 치마
  const bottom = dress ? 'skirt' : hanbok ? 'pants' : o.bottom;
  const legSkin = bottom === 'shorts' || bottom === 'skirt';
  const legM = legSkin ? skinM : bottom === 'jeans' ? clothMat(o.pants, 'denim') : mat(o.pants);
  const legL = limb(PG.leg, legM, 0.12, -0.38), legR = limb(PG.leg, legM, -0.12, -0.38);
  legL.children[0].castShadow = legR.children[0].castShadow = true;
  const shoes = [];
  for (const [l, s] of [[legL, 1], [legR, -1]]) {
    if (bottom === 'shorts') mesh(PG.shorts, mat(o.pants), l);
    if (top === 'sporty') mesh(PG.stripe, s2M, l, s * 0.1, -0.25, 0);
    const shoeM = mat(o.shoes);
    switch (o.shoeType) {
      case 'boots': shoes.push(mesh(PG.shoe, shoeM, l), mesh(PG.boot, shoeM, l)); mesh(PG.sole, mat('#3a3030'), l); break;
      case 'sandal': mesh(PG.foot, skinM, l); shoes.push(mesh(PG.sole, shoeM, l), mesh(PG.band, shoeM, l)); break;
      case 'formal': shoes.push(mesh(PG.shoe, shoeM, l)); shoes[shoes.length - 1].scale.set(0.92, 0.8, 1.04); mesh(PG.sole, mat('#2a2222'), l).scale.set(0.92, 0.7, 1); break;
      default: shoes.push(mesh(PG.shoe, shoeM, l)); mesh(PG.sole, mat('#ffffff'), l); mesh(PG.band, mat(o.shoes === '#ffffff' ? '#3d9bff' : '#ffffff'), l).position.y = 0.04;
    }
  }
  const handL = new THREE.Group(); handL.position.y = -0.55; armL.add(handL);
  const handR = new THREE.Group(); handR.position.y = -0.55; armR.add(handR);
  const extras = [];
  const extra = (geo, m, parent, x, y, z) => { const me = mesh(geo, m, parent, x, y, z); extras.push(me); return me; };
  // 윗옷 모양
  if (dress) extra(PG.skirt, clothMat(o.shirt, o.pattern, o.shirt2, true), b, 0, -0.42, 0);
  if (bottom === 'skirt' && !dress) extra(PG.skirt, mat(o.pants, { side: THREE.DoubleSide }), b, 0, -0.42, 0);
  switch (top) {
    case 'hoodie':
      extra(G.ball, topM, b, 0, 0.42, -0.22).scale.set(0.5, 0.3, 0.34);
      extra(PG.bib, mat(shade(o.shirt, 0.85).getStyle()), b, 0, -0.2, 0.235).scale.set(0.8, 0.5, 1);
      for (const s of [1, -1]) extra(PG.string, s2M, b, s * 0.06, 0.22, 0.25);
      break;
    case 'shirt':
      for (const s of [1, -1]) { const c = extra(PG.collar, s2M, b, s * 0.075, 0.36, 0.17); c.rotation.set(-0.35, s * 0.25, s * 0.45); }
      extra(PG.thin, s2M, b, 0, 0.06, 0.25);
      for (let k = 0; k < 3; k++) extra(G.ball, mat('#ffffff'), b, 0, 0.2 - k * 0.12, 0.262).scale.setScalar(0.03);
      break;
    case 'jacket':
      extra(PG.panel, topM, b, 0, 0.02, 0.238);
      for (const s of [1, -1]) { const l = extra(G.box, mat(shade(o.shirt, 0.85).getStyle()), b, s * 0.09, 0.2, 0.252); l.scale.set(0.06, 0.22, 0.02); l.rotation.z = s * 0.35; }
      extra(PG.thin, mat('#c9cfda'), b, 0.11, -0.05, 0.255).scale.set(0.5, 0.9, 1);
      break;
    case 'sweater': { const r = extra(PG.ring, mat(shade(o.shirt, 0.85).getStyle()), b, 0, 0.37, 0); r.scale.set(0.72, 0.8, 0.72); break; }
    case 'sporty': extra(PG.thin, s2M, b, 0, 0.02, 0.252); break;
    case 'overall':
      extra(PG.bib, mat(o.pants), b, 0, -0.06, 0.23);
      extra(PG.strap, mat(o.pants), b, 0.12, 0.2, 0.22); extra(PG.strap, mat(o.pants), b, -0.12, 0.2, 0.22);
      break;
    case 'suit': extra(PG.tie, mat('#e8384f'), b, 0, 0.06, 0.255); extra(PG.bib, mat('#ffffff'), b, 0, 0.24, 0.2).scale.set(0.5, 0.4, 1); break;
    case 'hanbok': {
      extra(PG.longSkirt, mat(o.pants, { side: THREE.DoubleSide }), b, 0, -0.6, 0);
      const col = extra(G.box, mat('#ffffff'), b, 0, 0.25, 0.2); col.scale.set(0.05, 0.26, 0.05); col.rotation.set(-0.3, 0, 0.55);
      extra(G.ball, s2M, b, 0.06, 0.08, 0.255).scale.set(0.09, 0.07, 0.05);
      for (const s of [1, -1]) { const r = extra(G.box, s2M, b, 0.06 + s * 0.035, -0.12, 0.255); r.scale.set(0.06, 0.34, 0.02); r.rotation.z = s * 0.12; }
      break;
    }
  }
  if (o.print && o.print !== 'none') extra(PG.print, printMat(o.print), b, 0, top === 'overall' ? -0.02 : 0.1, top === 'overall' || top === 'jacket' ? 0.265 : 0.256);
  // 장식
  switch (o.acc) {
    case 'backpack': extra(PG.pack, mat('#ff8a3d'), b, 0, 0.02, -0.3); break;
    case 'bow': {
      const m = mat('#ff6fae');
      const a = mesh(PG.bowCone, m, head, 0.1, 0.3, -0.12); a.rotation.z = Math.PI / 2;
      const c = mesh(PG.bowCone, m, head, -0.1, 0.3, -0.12); c.rotation.z = -Math.PI / 2;
      mesh(G.ball, m, head, 0, 0.3, -0.12).scale.setScalar(0.08);
      break;
    }
    case 'crown': {
      const m = mat('#ffd23f', { metalness: 0.5, roughness: 0.3 });
      mesh(PG.ring, m, head, 0, 0.33, 0);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; mesh(PG.spike, m, head, Math.cos(a) * 0.2, 0.44, Math.sin(a) * 0.2).scale.set(0.6, 0.6, 0.6); }
      break;
    }
    case 'headphones': {
      const ph = mesh(PG.phone, mat('#2d3436'), head, 0, 0.02, 0); ph.rotation.y = Math.PI / 2;
      for (const s of [1, -1]) { const d = mesh(PG.disc, mat('#ff6fae'), head, s * 0.33, 0, 0); d.rotation.z = Math.PI / 2; }
      break;
    }
    case 'flower':
      mesh(G.ball, mat('#ffd23f'), head, 0.24, 0.2, 0.1).scale.setScalar(0.1);
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; mesh(G.ball, mat('#ff8fc8'), head, 0.24 + Math.cos(a) * 0.07, 0.2 + Math.sin(a) * 0.07, 0.12).scale.setScalar(0.09); }
      break;
    case 'beanie': {
      const m = clothMat(o.shirt2 === '#ffffff' ? '#e8384f' : o.shirt2, 'stripe', '#ffffff');
      mesh(PG.capTop, m, head, 0, 0.04, -0.01).scale.set(1.04, 1.12, 1.04);
      mesh(PG.pom, mat('#ffffff'), head, 0, 0.44, -0.02);
      break;
    }
    case 'scarf': {
      const m = clothMat('#e8384f', 'check', '#ffd23f');
      const s = extra(PG.scarf, m, b, 0, 0.35, 0); s.rotation.x = Math.PI / 2; s.scale.set(1, 1, 0.8);
      extra(G.box, m, b, 0.1, 0.12, 0.24).scale.set(0.11, 0.34, 0.05);
      break;
    }
    case 'necklace': {
      const m = mat('#ffd23f', { metalness: 0.7, roughness: 0.25 });
      const c = extra(PG.chain, m, b, 0, 0.3, 0.02); c.rotation.x = Math.PI / 2 - 0.35;
      extra(G.ball, mat('#ff6fae', { metalness: 0.3, roughness: 0.2 }), b, 0, 0.15, 0.255).scale.setScalar(0.07);
      break;
    }
    case 'wings': {
      const m = new THREE.MeshStandardMaterial({ color: '#ffd6f2', transparent: true, opacity: 0.75, roughness: 0.3 });
      for (const s of [1, -1]) { const w = extra(PG.wing, m, b, s * 0.26, 0.2, -0.32); w.scale.set(0.9, 1.2, 0.12); w.rotation.set(0, s * 0.5, s * 0.5); }
      break;
    }
  }
  const p = { g, b, torso, head, hairG, armL, armR, legL, legR, handL, handR, shoes, extras, o, cape: null, phase: Math.random() * 6, item: null };
  g.scale.setScalar(o.scale || 1);
  return p;
}
function pose(p, kind, amt = 1, t = 0) {
  const s = Math.sin(p.phase) * amt;
  p.b.rotation.x = 0; p.b.rotation.z = 0; p.b.position.y = 1.0;
  p.torso.position.y = -0.02; p.head.position.y = 0.6; p.head.rotation.x = 0;
  p.armL.rotation.set(0, 0, 0.08); p.armR.rotation.set(0, 0, -0.08);
  p.legL.rotation.set(0, 0, 0); p.legR.rotation.set(0, 0, 0);
  if (kind === 'walk') {
    p.legL.rotation.x = s * 0.8; p.legR.rotation.x = -s * 0.8;
    p.armL.rotation.x = -s * 0.7; p.armR.rotation.x = s * 0.7;
    const bob = Math.abs(Math.cos(p.phase)) * 0.05 * amt;
    p.torso.position.y += bob; p.head.position.y += bob;
  } else if (kind === 'run') {
    p.legL.rotation.x = s * 1.2; p.legR.rotation.x = -s * 1.2;
    p.armL.rotation.x = -s * 1.3; p.armR.rotation.x = s * 1.3;
    p.armL.rotation.z = 0.28; p.armR.rotation.z = -0.28;
    p.b.rotation.x = 0.24 * amt; p.head.rotation.x = -0.18 * amt;
    p.b.position.y = 1.0 + Math.abs(Math.cos(p.phase)) * 0.12 * amt;
  } else if (kind === 'swim') {
    p.b.position.y = 0.3; p.b.rotation.x = 1.35; p.head.rotation.x = -1.05;
    p.armL.rotation.x = -1.6 + Math.sin(p.phase) * 1.5; p.armR.rotation.x = -1.6 - Math.sin(p.phase) * 1.5;
    p.legL.rotation.x = Math.sin(p.phase * 2) * 0.35; p.legR.rotation.x = -Math.sin(p.phase * 2) * 0.35;
  } else if (kind === 'idle') {
    const br = Math.sin(t * 2 + p.phase) * 0.012;
    p.torso.position.y += br; p.head.position.y += br;
  } else if (kind === 'sit') {
    p.legL.rotation.x = p.legR.rotation.x = -1.45;
  } else if (kind === 'ride') {
    p.legL.rotation.x = p.legR.rotation.x = -0.9;
    p.legL.rotation.z = 0.25; p.legR.rotation.z = -0.25;
    p.armL.rotation.x = p.armR.rotation.x = -1.1;
  } else if (kind === 'sleep') {
    p.b.rotation.x = -1.5;
    p.armL.rotation.z = 0.3; p.armR.rotation.z = -0.3;
  } else if (kind === 'fly') {
    p.armR.rotation.x = -2.95; p.armL.rotation.x = 0.25;
    p.legL.rotation.x = 0.12; p.legR.rotation.x = 0.28;
  } else if (kind === 'rise') {
    p.armL.rotation.x = p.armR.rotation.x = -3.0; p.armL.rotation.z = 0.12; p.armR.rotation.z = -0.12;
    p.legL.rotation.x = 0.05 + Math.sin(t * 20) * 0.04; p.legR.rotation.x = 0.15 - Math.sin(t * 20) * 0.04;
  } else if (kind === 'dive') {
    p.armL.rotation.z = 1.2; p.armR.rotation.z = -1.2;
    p.legL.rotation.x = -0.35; p.legR.rotation.x = -0.2; p.legL.rotation.z = 0.2; p.legR.rotation.z = -0.2;
  } else if (kind === 'hover') {
    p.legL.rotation.x = Math.sin(t * 3) * 0.15; p.legR.rotation.x = -Math.sin(t * 3) * 0.15;
    p.armL.rotation.z = 0.5; p.armR.rotation.z = -0.5;
  } else if (kind === 'wave') {
    p.armR.rotation.z = -2.6 + Math.sin(t * 12) * 0.35;
  } else if (kind === 'dodge') {
    p.armL.rotation.z = 2.4; p.armR.rotation.z = -2.4;
  } else if (kind === 'cheer') {
    p.armL.rotation.z = 2.6 + Math.sin(t * 10) * 0.2; p.armR.rotation.z = -2.6 - Math.sin(t * 10) * 0.2;
    p.torso.position.y += Math.abs(Math.sin(t * 8)) * 0.06;
  }
  if (p.item) { p.armL.rotation.x = Math.min(p.armL.rotation.x, -0.7); p.armL.rotation.z = 0.15; }
}

// 손에 드는 물건
const ITEMS = {
  cone: { icon: '🍦', name: '아이스크림' }, balloon: { icon: '🎈', name: '풍선' }, teddy: { icon: '🧸', name: '곰인형' },
  bread: { icon: '🥐', name: '빵' }, cocoa: { icon: '☕', name: '코코아' }, juice: { icon: '🧃', name: '주스' },
  cookie: { icon: '🍪', name: '쿠키' }, fish: { icon: '🐟', name: '물고기 인형' }, book: { icon: '📖', name: '별자리 동화책' }, pearl: { icon: '🔮', name: '여의주' }, parcel: { icon: '📦', name: '택배 상자' }, crown: { icon: '👑', name: '전설의 황금 왕관' }, egg: { icon: '🥚', name: '공룡 알' }, fossil: { icon: '🦴', name: '공룡 화석' }, robot: { icon: '🤖', name: '로봇 장난감' }, dreamlamp: { icon: '🌙', name: '꿈 조각 램프' }, rainbowpaint: { icon: '🌈', name: '무지개 물감' }, pizza: { icon: '🍕', name: '피자' }, burger: { icon: '🍔', name: '햄버거' }, cake: { icon: '🍰', name: '케이크' }, chefhat: { icon: '👨‍🍳', name: '요리사 모자' }, potion: { icon: '🧪', name: '물약' }, medal: { icon: '🏅', name: '박물관 탐험 메달' },
};
function makeItemMesh(kind) {
  const b = new Batch();
  switch (kind) {
    case 'cone':
      b.add(G.cone, M(0, -0.12, 0.05, 0.14, 0.26, 0.14, 0, Math.PI), C('#e8b36a'));
      b.add(G.ball, M(0, 0.04, 0.05, 0.17, 0.15, 0.17), C(pick(['#ff9ad5', '#fff3c4', '#a0522d', '#9be7ad'])));
      break;
    case 'balloon':
      b.add(G.cyl, M(0, 0.55, 0.05, 0.01, 1.1, 0.01), C('#ffffff'));
      b.add(G.ball, M(0, 1.3, 0.05, 0.42, 0.5, 0.42), C(pick(['#e8384f', '#3d9bff', '#ffd23f', '#a66bff'])));
      break;
    case 'teddy':
      b.add(G.ball, M(0, -0.05, 0.12, 0.28, 0.32, 0.24), C('#b07a4a'));
      b.add(G.ball, M(0, 0.17, 0.12, 0.22, 0.2, 0.2), C('#b07a4a'));
      b.add(G.ball, M(0.08, 0.27, 0.12, 0.08, 0.08, 0.06), C('#b07a4a')); b.add(G.ball, M(-0.08, 0.27, 0.12, 0.08, 0.08, 0.06), C('#b07a4a'));
      b.add(G.ball, M(0, 0.15, 0.22, 0.08, 0.06, 0.05), C('#f2d29b'));
      break;
    case 'bread': b.add(G.ball, M(0, 0, 0.08, 0.34, 0.16, 0.18, 0.4), C('#d9973c')); break;
    case 'cocoa':
      b.add(G.cyl, M(0, 0, 0.06, 0.13, 0.16, 0.13), C('#ffffff'));
      b.add(G.cyl, M(0, 0.075, 0.06, 0.11, 0.01, 0.11), C('#6b3e1f'));
      break;
    case 'cookie': b.add(G.cyl, M(0, 0, 0.08, 0.22, 0.05, 0.22, 0, Math.PI / 2), C('#d9973c')); for (const [x, y] of [[0.04, 0.04], [-0.05, -0.02], [0.03, -0.06]]) b.add(G.ball, M(x, y, 0.11, 0.04, 0.04, 0.03), C('#5b3a29')); break;
    case 'fish': b.add(G.ball, M(0, 0, 0.08, 0.3, 0.16, 0.1), C('#ff8a3d')); b.add(G.cone, M(-0.2, 0, 0.08, 0.14, 0.14, 0.05, 0, 0, Math.PI / 2), C('#ff8a3d')); b.add(G.ball, M(0.09, 0.03, 0.13, 0.04, 0.04, 0.02), C('#1b1f2a')); break;
    case 'book': b.add(G.box, M(0, 0, 0.08, 0.26, 0.32, 0.06), C('#6b4bc8')); b.add(G.box, M(0.012, 0, 0.08, 0.24, 0.3, 0.065), C('#ffffff')); b.add(G.box, M(0, 0.05, 0.115, 0.1, 0.1, 0.005), C('#ffd23f')); break;
    case 'pearl': b.add(G.ball, M(0, 0.02, 0.08, 0.26, 0.26, 0.26), C('#bff6ff')); b.add(G.ball, M(0.05, 0.07, 0.17, 0.07, 0.07, 0.04), C('#ffffff')); break;
    case 'parcel': b.add(G.box, M(0, 0.02, 0.12, 0.42, 0.32, 0.32), C('#c0834a')); b.add(G.box, M(0, 0.19, 0.12, 0.44, 0.03, 0.08), C('#e8c07a')); break;
    case 'crown': b.add(G.cyl, M(0, 0, 0.1, 0.32, 0.16, 0.32), C('#ffcf33')); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; b.add(G.cone, M(Math.sin(a) * 0.14, 0.13, 0.1 + Math.cos(a) * 0.14, 0.07, 0.12, 0.07), C('#ffcf33')); } b.add(G.ball, M(0, 0.02, 0.27, 0.06, 0.06, 0.04), C('#e8384f')); break;
    case 'egg': b.add(G.ball, M(0, 0.05, 0.14, 0.32, 0.4, 0.32), C('#fff3d6')); b.add(G.ball, M(0.08, 0.12, 0.29, 0.07, 0.07, 0.03), C('#7bbf6a')); break;
    case 'fossil': b.add(G.box, M(0, 0, 0.1, 0.4, 0.3, 0.08), C('#c9b08a')); b.add(G.cyl, M(0, 0, 0.15, 0.04, 0.3, 0.04, 0, 0, Math.PI / 2), C('#fff3d6')); for (const s of [-0.12, 0, 0.12]) b.add(G.cyl, M(s, 0, 0.15, 0.03, 0.18, 0.03), C('#fff3d6')); break;
    case 'robot': b.add(G.box, M(0, -0.02, 0.1, 0.18, 0.2, 0.14), C('#d9dde6')); b.add(G.ball, M(0, 0.14, 0.1, 0.17, 0.15, 0.15), C('#d9dde6')); b.add(G.ball, M(0, 0.15, 0.18, 0.1, 0.03, 0.02), C('#3df0ff')); break;
    case 'dreamlamp': b.add(G.cyl, M(0, -0.08, 0.1, 0.18, 0.06, 0.18), C('#7a5cff')); b.add(G.ball, M(0, 0.07, 0.1, 0.24, 0.24, 0.24), C('#fff27a')); break;
    case 'rainbowpaint': ['#ff4f4f', '#ffe066', '#5fd36b', '#4fa8ff'].forEach((c, i) => b.add(G.cyl, M(-0.12 + i * 0.08, 0, 0.1, 0.07, 0.2, 0.07), C(c))); break;
    case 'pizza': b.add(G.cyl, M(0, 0, 0.12, 0.42, 0.04, 0.42), C('#f2c48a')); b.add(G.cyl, M(0, 0.025, 0.12, 0.36, 0.02, 0.36), C('#d94f2a')); for (let k = 0; k < 4; k++) b.add(G.ball, M(Math.cos(k * 1.6) * 0.1, 0.04, 0.12 + Math.sin(k * 1.6) * 0.1, 0.07, 0.03, 0.07), C('#ffd54a')); break;
    case 'burger': b.add(G.ball, M(0, -0.04, 0.12, 0.3, 0.1, 0.3), C('#e0a050')); b.add(G.cyl, M(0, 0.02, 0.12, 0.3, 0.05, 0.3), C('#6b3a22')); b.add(G.cyl, M(0, 0.05, 0.12, 0.31, 0.02, 0.31), C('#5fd36b')); b.add(G.ball, M(0, 0.09, 0.12, 0.3, 0.13, 0.3), C('#e0a050')); break;
    case 'cake': b.add(G.cyl, M(0, 0, 0.12, 0.3, 0.2, 0.3), C('#f7e1b5')); b.add(G.cyl, M(0, 0.1, 0.12, 0.31, 0.03, 0.31), C('#ff9ad5')); b.add(G.ball, M(0, 0.14, 0.12, 0.07, 0.07, 0.07), C('#e8384f')); break;
    case 'chefhat': b.add(G.cyl, M(0, 0, 0.1, 0.24, 0.16, 0.24), C('#ffffff')); b.add(G.ball, M(0, 0.13, 0.1, 0.32, 0.2, 0.32), C('#ffffff')); break;
    case 'potion': b.add(G.ball, M(0, -0.02, 0.1, 0.2, 0.2, 0.2), C('#c06bff')); b.add(G.cyl, M(0, 0.12, 0.1, 0.07, 0.12, 0.07), C('#e6f6ff')); break;
    case 'medal': b.add(G.cyl, M(0, 0, 0.1, 0.22, 0.04, 0.22, 0, Math.PI / 2), C('#ffcf33')); b.add(G.box, M(0, 0.17, 0.1, 0.1, 0.18, 0.02), C('#3d9bff')); break;
    case 'juice': b.add(G.box, M(0, 0, 0.06, 0.1, 0.18, 0.08), C('#ffb347')); b.add(G.cyl, M(0.02, 0.13, 0.06, 0.012, 0.12, 0.012), C('#ffffff')); break;
  }
  const m = new THREE.Mesh(b.build(), solidMat);
  m.castShadow = true;
  return m;
}
function giveItem(p, kind) {
  if (p.item) { p.handL.remove(p.item.mesh); p.item.mesh.geometry.dispose(); }
  p.item = null;
  if (!kind) return;
  const m = makeItemMesh(kind);
  p.handL.add(m);
  p.item = { kind, mesh: m };
}
const SKINS = ['#fff0e2', '#ffe3cc', '#ffd9b8', '#f5c9a3', '#f2c29b', '#e0a87c', '#c68a5f', '#9c6644', '#6e4630'];
const SHIRTS = ['#ff7a59', '#5bc0eb', '#9bc53d', '#e55934', '#fde74c', '#a66bff', '#ff8fc8', '#2ec4b6', '#ffffff', '#3d5a80', '#e8384f', '#34c759', '#2d3436', '#f7c6d9', '#c7e9ff', '#ffe8a3'];
const PANTS = ['#3d5a80', '#2d3436', '#6c5ce7', '#8d6e63', '#1e88e5', '#4a4e69', '#c9b18a', '#556b2f'];
const HAIRS = ['#2b1d14', '#5b3a29', '#1c1c1c', '#c58c4e', '#7a4b2a', '#f2d16b', '#b0b0b8', '#e8384f', '#3d9bff', '#ff8fc8', '#a66bff', '#34c759'];
const EYE_COLORS = ['#5a3a22', '#1c1410', '#3d7bd9', '#3f9b5a', '#8a6a3a', '#7a5ac8', '#6b7a88'];
const DEFAULT_AVATARS = [
  { name: '민준', hero: 'super', pet: 'dog', petName: '뭉치', emoji: '👦', skin: '#ffd9b8', shirt: '#ff7a59', shirt2: '#ffffff', pattern: 'stripe', pants: '#3d5a80', bottom: 'jeans', hair: 'side', hairColor: '#2b1d14', shoes: '#ffffff', brows: 'thick', print: 'none' },
  { name: '서연', hero: 'ant', pet: 'cat', petName: '나비', emoji: '👧', skin: '#ffe3cc', shirt: '#ff8fc8', shirt2: '#ffffff', pattern: 'dots', pants: '#6c5ce7', bottom: 'skirt', hair: 'long', hairColor: '#5b3a29', shoes: '#ff6fae', shoeType: 'formal', acc: 'bow', eyes: 'cute', lips: 'pink', deco: 'blush' },
  { name: '하준', hero: 'giant', pet: 'dino', petName: '공룡이', emoji: '🧢', skin: '#f2c29b', shirt: '#34c759', pants: '#2d3436', bottom: 'shorts', hair: 'cap', hairColor: '#e8384f', shoes: '#ffffff', acc: 'backpack', print: 'dino', outfit: 'tee' },
  { name: '지우', hero: 'spider', pet: 'bunny', petName: '솜사탕', emoji: '👩', skin: '#ffd9b8', shirt: '#ffd23f', shirt2: '#ffffff', pattern: 'flower', pants: '#00a8e8', hair: 'pigtail', hairColor: '#1c1c1c', shoes: '#ff6fae', shoeType: 'sandal', outfit: 'dress', eyes: 'happy' },
  { name: '도윤', hero: 'iron', pet: 'chick', petName: '콩이', emoji: '🧑', skin: '#e0a87c', shirt: '#3d5a80', shirt2: '#ffffff', pants: '#c9b18a', outfit: 'shirt', hair: 'short', hairColor: '#1c1c1c', glasses: 'round', shoeType: 'formal', shoes: '#5b3a29', eyes: 'sharp', brows: 'straight' },
  { name: '하은', hero: 'super', pet: 'dog', petName: '초코', emoji: '👘', skin: '#fff0e2', shirt: '#ffe8a3', shirt2: '#e8384f', pants: '#e8384f', outfit: 'hanbok', hair: 'braids', hairColor: '#2b1d14', shoes: '#ff6fae', eyes: 'lash', lips: 'red', deco: 'cheek' },
];
{ const prev = save.defN || 4; if (prev !== DEFAULT_AVATARS.length && (save.avatar | 0) >= prev) save.avatar = (save.avatar | 0) + DEFAULT_AVATARS.length - prev; save.defN = DEFAULT_AVATARS.length; store(); }
const allAvatars = () => DEFAULT_AVATARS.concat(save.customs);
const curAvatar = () => { const a = allAvatars(); return a[clamp(save.avatar | 0, 0, a.length - 1)]; };
function randomPersonOpts() {
  const kid = Math.random() < 0.4, girl = Math.random() < 0.5;
  const outfit = pick(girl ? ['tee', 'tee', 'dress', 'longtee', 'hoodie', 'sweater', 'jacket', 'overall'] : ['tee', 'tee', 'longtee', 'hoodie', 'shirt', 'jacket', 'sporty', 'sweater', 'suit']);
  return { skin: pick(SKINS), shirt: pick(SHIRTS), shirt2: pick(['#ffffff', '#ffffff', '#2d3436', '#ffd23f', '#e8384f', '#3d9bff']),
    pattern: pick(['plain', 'plain', 'plain', 'stripe', 'dots', 'check', 'star']), print: pick(['none', 'none', 'none', 'star', 'heart', 'smile', 'dino', 'car']),
    pants: pick(PANTS), bottom: pick(girl ? ['pants', 'jeans', 'skirt', 'shorts'] : ['pants', 'jeans', 'jeans', 'shorts']),
    hair: pick(girl ? ['long', 'bob', 'bun', 'pigtail', 'ponytail', 'braids', 'wavy', 'curly'] : ['short', 'short', 'side', 'cap', 'spiky', 'curly', 'afro', 'mohawk', 'bald']),
    hairColor: pick(HAIRS.slice(0, 7)), eyes: pick(['round', 'round', 'happy', 'big', 'dot', 'lash', 'sharp']), eyeColor: pick(EYE_COLORS),
    brows: pick(['soft', 'soft', 'thick', 'straight', 'arch']), mouth: pick(['smile', 'smile', 'grin', 'open', 'lips']), lips: girl && !kid && Math.random() < 0.4 ? pick(['pink', 'red', 'coral']) : 'none',
    deco: pick(['blush', 'blush', 'none', 'freckles', 'none', 'mustache']), face: pick(['round', 'oval', 'long', 'wide', 'baby']),
    glasses: Math.random() < 0.18 ? pick(['round', 'square', 'sun']) : 'none', outfit, shoeType: pick(['sneaker', 'sneaker', 'boots', 'formal', 'sandal']),
    shoes: pick(['#ffffff', '#2d3436', '#5b3a29', '#e8384f', '#3d9bff']), acc: Math.random() < 0.25 ? pick(['backpack', 'headphones', 'scarf', 'necklace', 'beanie']) : 'none',
    scale: kid ? rand(0.72, 0.8) : rand(0.92, 1.04) };
}

// ---------- 탈것 ----------
const W4 = (x, y, z, r, w) => [[x, y, z, r, w], [-x, y, z, r, w], [x, y, -z, r, w], [-x, y, -z, r, w]];
const VT = {
  sedan:    { name: '자동차', icon: '🚗', len: 4.2, wid: 1.9, vmax: 18, accel: 8, turn: 1.7, enter: true, wheels: W4(0.86, 0.38, 1.35, 0.38, 0.3),
              seats: [[0.42, 0.3, 0.05], [-0.42, 0.3, 0.05], [0.42, 0.3, -0.85], [-0.42, 0.3, -0.85]] },
  taxi:     { name: '택시', icon: '🚕', base: 'sedan' },
  police:   { name: '경찰차', icon: '🚓', base: 'sedan', siren: [[0.3, 1.86, -0.25, '#3d6bff'], [-0.3, 1.86, -0.25, '#ff2d2d']] },
  suv:      { name: 'SUV', icon: '🚙', len: 4.6, wid: 2.0, vmax: 18, accel: 8, turn: 1.6, enter: true, wheels: W4(0.9, 0.44, 1.48, 0.44, 0.32),
              seats: [[0.42, 0.45, 0.15], [-0.42, 0.45, 0.15], [0.42, 0.5, -0.9], [-0.42, 0.5, -0.9]] },
  minicar:  { name: '꼬마차', icon: '🚘', len: 3.1, wid: 1.65, vmax: 15, accel: 9, turn: 2.0, enter: true, wheels: W4(0.74, 0.32, 1.0, 0.32, 0.26),
              seats: [[0.36, 0.26, -0.1], [-0.36, 0.26, -0.1]] },
  pickup:   { name: '픽업트럭', icon: '🛻', len: 5.0, wid: 2.0, vmax: 17, accel: 7, turn: 1.45, enter: true,
              wheels: [[0.92, 0.45, 1.6, 0.45, 0.32], [-0.92, 0.45, 1.6, 0.45, 0.32], [0.92, 0.45, -1.55, 0.45, 0.32], [-0.92, 0.45, -1.55, 0.45, 0.32]],
              seats: [[0.42, 0.48, 0.7], [-0.42, 0.48, 0.7], [0.5, 0.42, -1.3], [-0.5, 0.42, -1.3]] },
  ambulance:{ name: '구급차', icon: '🚑', len: 5.0, wid: 2.1, vmax: 17, accel: 7, turn: 1.4, enter: true,
              wheels: [[0.95, 0.42, 1.75, 0.42, 0.32], [-0.95, 0.42, 1.75, 0.42, 0.32], [0.95, 0.42, -1.6, 0.42, 0.32], [-0.95, 0.42, -1.6, 0.42, 0.32]],
              seats: [[0.45, 0.5, 1.5], [-0.45, 0.5, 1.5], [0.45, 0.62, -0.5], [-0.45, 0.62, -1.3]], siren: [[0.5, 2.48, 0.7, '#ff2d2d'], [-0.5, 2.48, 0.7, '#3d6bff']] },
  sports:   { name: '오픈카', icon: '🏎️', len: 4.1, wid: 1.9, vmax: 23, accel: 11, turn: 1.9, enter: true, wheels: W4(0.86, 0.36, 1.3, 0.36, 0.32),
              seats: [[0.42, 0.18, -0.1], [-0.42, 0.18, -0.1], [0.42, 0.24, -1.0], [-0.42, 0.24, -1.0]] },
  van:      { name: '승합차', icon: '🚐', len: 4.6, wid: 2.0, vmax: 15, accel: 6, turn: 1.5, enter: true, wheels: W4(0.9, 0.42, 1.5, 0.42, 0.32),
              seats: [[0.45, 0.55, 1.2], [-0.45, 0.55, 1.2], [0.45, 0.55, 0.1], [-0.45, 0.55, 0.1]] },
  icecream: { name: '아이스크림 차', icon: '🍦', base: 'van' },
  tractor:  { name: '트랙터', icon: '🚜', len: 3.2, wid: 1.9, vmax: 10, accel: 4.5, turn: 1.5, enter: true,
              wheels: [[0.85, 0.75, -0.6, 0.75, 0.45], [-0.85, 0.75, -0.6, 0.75, 0.45], [0.72, 0.42, 1.0, 0.42, 0.3], [-0.72, 0.42, 1.0, 0.42, 0.3]],
              seats: [[0, 1.0, -0.6], [-0.42, 1.15, -1.05]] },
  scooter:  { name: '스쿠터', icon: '🛵', len: 1.8, wid: 0.7, vmax: 16, accel: 9, turn: 2.3, enter: true, bike: true,
              wheels: [[0, 0.28, 0.66, 0.28, 0.13], [0, 0.28, -0.66, 0.28, 0.13]], seats: [[0, 0.26, -0.15], [0, 0.34, -0.62]] },
  motorbike:{ name: '오토바이', icon: '🏍️', len: 2.1, wid: 0.8, vmax: 22, accel: 11, turn: 2.3, enter: true, bike: true,
              wheels: [[0, 0.34, 0.8, 0.34, 0.15], [0, 0.34, -0.78, 0.34, 0.17]], seats: [[0, 0.36, -0.3], [0, 0.44, -0.75]] },
  bicycle:  { name: '자전거', icon: '🚲', len: 1.7, wid: 0.6, vmax: 9, accel: 5, turn: 2.2, enter: true, bike: true, pedal: true, quiet: true,
              wheels: [[0, 0.34, 0.56, 0.34, 0.05], [0, 0.34, -0.56, 0.34, 0.05]], seats: [[0, 0.52, -0.3]] },
  bus:      { name: '버스', icon: '🚌', len: 9, wid: 2.5, vmax: 12, accel: 4.5, turn: 1.1, enter: true, wheels: W4(1.15, 0.52, 3.1, 0.52, 0.36),
              seats: [[0.72, 0.9, 3.5], [-0.7, 0.9, 1.6], [0.7, 0.9, 1.6], [-0.7, 0.9, 0.2], [0.7, 0.9, 0.2]] },
  truck:    { name: '트럭', icon: '🚚', len: 5.2, wid: 2.1, vmax: 14, accel: 5, turn: 1.25, enter: true,
              wheels: [[0.95, 0.45, 1.7, 0.45, 0.34], [-0.95, 0.45, 1.7, 0.45, 0.34], [0.95, 0.45, -1.6, 0.45, 0.34], [-0.95, 0.45, -1.6, 0.45, 0.34]],
              seats: [[0.45, 0.78, 1.65], [-0.45, 0.78, 1.65]] },
  firetruck:{ name: '소방차', icon: '🚒', len: 6.4, wid: 2.3, vmax: 15, accel: 5.5, turn: 1.15, enter: true,
              wheels: [[1.05, 0.5, 2.0, 0.5, 0.36], [-1.05, 0.5, 2.0, 0.5, 0.36], [1.05, 0.5, -2.2, 0.5, 0.36], [-1.05, 0.5, -2.2, 0.5, 0.36]],
              seats: [[0.5, 0.82, 2.25], [-0.5, 0.82, 2.25]], siren: [[0.5, 2.42, 2.4, '#ff2d2d'], [-0.5, 2.42, 2.4, '#ff2d2d']] },
  // 배 (바다에서만 다녀요)
  motorboat:{ name: '모터보트', icon: '🚤', len: 4.8, wid: 1.9, vmax: 20, accel: 9, turn: 1.5, enter: true, boat: true, wheels: [],
              seats: [[0.42, 0.0, 0.0], [-0.42, 0.0, 0.0], [0.42, 0.0, -1.2], [-0.42, 0.0, -1.2]] },
  sailboat: { name: '돛단배', icon: '⛵', len: 4.6, wid: 1.8, vmax: 11, accel: 4, turn: 1.3, enter: true, boat: true, quiet: true, wheels: [],
              seats: [[0, -0.02, -1.35], [0.45, -0.02, -0.35], [-0.45, -0.02, -0.35]] },
  jetski:   { name: '제트스키', icon: '🌊', len: 2.7, wid: 0.95, vmax: 22, accel: 12, turn: 2.4, enter: true, boat: true, bike: true, wheels: [],
              seats: [[0, -0.02, -0.2], [0, 0.02, -0.78]] },
  yacht:    { name: '요트', icon: '🛥️', len: 9.4, wid: 3.0, vmax: 14, accel: 4.5, turn: 0.9, enter: true, boat: true, wheels: [],
              seats: [[0.55, 0.62, 1.6], [-0.55, 0.62, 1.6], [0.7, 0.62, -3.4], [-0.7, 0.62, -3.4], [0, 0.62, -3.4]] },
};
for (const k in VT) if (VT[k].base) VT[k] = Object.assign({}, VT[VT[k].base], { name: VT[k].name, icon: VT[k].icon, siren: VT[k].siren });
const BOATS = ['motorboat', 'sailboat', 'jetski', 'yacht'];
const CAR_COLORS = ['#e8384f', '#3d9bff', '#ffd23f', '#34c759', '#ffffff', '#ff8a3d', '#a66bff', '#2d3436', '#ff6fae', '#c9cfda', '#1e3a6e'];
const fixedColor = t => ({ taxi: '#ffd23f', police: '#ffffff', firetruck: '#e8384f', icecream: '#ffffff', ambulance: '#ffffff' })[t];
const VG = {}, WG = {}, SHP = {};
const cyl20 = new THREE.CylinderGeometry(0.5, 0.5, 1, 20);
const archGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 14, 1, false, 0, Math.PI);
const triGeo = new THREE.CylinderGeometry(1, 1, 1, 3);
function wheelGeo(r, w) {
  const k = r + ',' + w;
  if (WG[k]) return WG[k];
  const b = new Batch(), A = (s, ww, c) => b.add(cyl20, M(0, 0, 0, s * r, ww, s * r, 0, 0, Math.PI / 2), C(c));
  A(2, w, '#22242b'); A(1.42, w + 0.015, '#34373f'); A(1.14, w + 0.03, '#d5dae3');
  for (let k2 = 0; k2 < 3; k2++) b.add(G.box, M(0, 0, 0, w + 0.05, 0.17 * r, 1.06 * r, 0, k2 * Math.PI / 3), C('#98a0b0'));
  A(0.34, w + 0.07, '#5e6676');
  return WG[k] = b.build();
}
// 옆에서 본 모양(z, y 점들)을 차 폭만큼 두껍게 만들어요 (유리창, 돛)
function sideShape(pts, w) {
  const k = pts.join(';') + '|' + w;
  if (SHP[k]) return SHP[k];
  const s = new THREE.Shape();
  pts.forEach(([z, y], i) => i ? s.lineTo(-z, y) : s.moveTo(-z, y));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.translate(0, 0, -w / 2); g.rotateY(Math.PI / 2);
  return SHP[k] = g;
}
function vehicleGeo(type, color) {
  const key = type + color;
  if (VG[key]) return VG[key];
  const b = new Batch(), gl = new Batch(), gw = new Batch();
  const body = C(color), dark = C('#2b2f3a'), lite = C('#fff6c8'), red = C('#ff2a2a'), white = C('#ffffff'), seat = C('#3a3f52'), chrome = C('#d0d6e0'), black = C('#1c1e24'), amber = C('#ffb02e');
  const bx = (x, y, z, w, h, d, c, bb = b, ry = 0, rx = 0, rz = 0) => bb.add(G.box, M(x, y, z, w, h, d, ry, rx, rz), c);
  // 두 점을 잇는 막대 (기둥)
  const seg = (x, y0, z0, y1, z1, w, t, c, bb = b) => { const L = Math.hypot(y1 - y0, z1 - z0); bb.add(G.box, M(x, (y0 + y1) / 2, (z0 + z1) / 2, w, t, L, 0, Math.atan2(-(y1 - y0), z1 - z0)), c); };
  const lights = (zf, zb, y, sp, w = 0.42) => {
    bx(sp, y, zf, w, 0.16, 0.06, lite, gw); bx(-sp, y, zf, w, 0.16, 0.06, lite, gw);
    bx(sp, y, zb, w, 0.14, 0.06, red, gw); bx(-sp, y, zb, w, 0.14, 0.06, red, gw);
    bx(sp + Math.sign(sp) * (w / 2 + 0.06), y, zf, 0.1, 0.1, 0.05, amber, gw); bx(-sp - Math.sign(sp) * (w / 2 + 0.06), y, zf, 0.1, 0.1, 0.05, amber, gw);
  };
  const arches = (wid) => { for (const [x, y, z, r] of VT[type].wheels) if (x >= 0) b.add(archGeo, M(0, y, z, 2 * r + 0.2, wid + 0.03, 2 * r + 0.2, 0, 0, Math.PI / 2), black); };
  const plates = (zf, zb, y) => { bx(0, y, zf, 0.52, 0.13, 0.03, white); bx(0, y, zb, 0.52, 0.13, 0.03, white); bx(0, y, zb - Math.sign(zb) * 0.005, 0.3, 0.04, 0.035, C('#3a4a8a')); };
  const mirrors = (W, z, y) => { for (const s of [1, -1]) { bx(s * (W / 2 + 0.12), y, z, 0.22, 0.13, 0.12, body); bx(s * (W / 2 + 0.2), y, z + 0.065, 0.1, 0.1, 0.02, chrome); } };
  // 승용차 모양 (아래 몸통 + 유리 지붕 + 기둥 + 문 선 + 손잡이)
  const carShape = (o) => {
    const { L, W, y0, belt, roof, zfb, zft, zrt, zrb } = o;
    bx(0, (y0 + belt) / 2, 0, W, belt - y0, L, body);
    seg(0, belt, L / 2 - 0.05, belt + 0.06, zfb, W - 0.06, 0.08, body);
    bx(0, belt + 0.02, (zrb - L / 2) / 2, W - 0.06, 0.08, zrb + L / 2 + 0.02, body);
    gl.add(sideShape([[zrb, belt], [zfb, belt], [zft, roof], [zrt, roof]], W - 0.14), M(0, 0, 0));
    bx(0, roof + 0.04, (zft + zrt) / 2, W - 0.12, 0.08, zft - zrt + 0.12, body);
    for (const s of [1, -1]) {
      const x = s * (W / 2 - 0.08);
      seg(x, belt, zfb, roof, zft, 0.1, 0.09, body);
      seg(x, belt, zrb, roof, zrt, 0.1, 0.16, body);
      bx(x, (belt + roof) / 2, (zfb + zrb) / 2 - 0.15, 0.1, roof - belt, 0.12, body);
      bx(s * (W / 2 + 0.005), (y0 + belt) / 2 + 0.04, (zfb + zrb) / 2 - 0.15, 0.02, belt - y0 - 0.12, 0.03, dark);
      for (const dz of [0.45, -0.75]) bx(s * (W / 2 + 0.015), belt - 0.12, (zfb + zrb) / 2 + dz, 0.03, 0.05, 0.18, chrome);
    }
    bx(0, belt + 0.15, (zfb + zrb) / 2 + 0.3, W - 0.5, 0.35, 0.3, seat);
    bx(0, belt + 0.12, zrb + 0.45, W - 0.4, 0.3, 0.3, seat);
    bx(0, y0 + 0.08, L / 2 + 0.02, W + 0.04, 0.26, 0.2, dark); bx(0, y0 + 0.08, -L / 2 - 0.02, W + 0.04, 0.26, 0.2, dark);
    bx(0, (y0 + belt) / 2 + 0.06, L / 2 + 0.005, W * 0.42, 0.17, 0.03, black);
    for (let k = 0; k < 3; k++) bx(0, (y0 + belt) / 2 + 0.0 + k * 0.06, L / 2 + 0.02, W * 0.42, 0.015, 0.02, chrome);
    bx(0, y0 + 0.02, 0, W + 0.02, 0.1, L * 0.62, dark);
    arches(W);
    lights(L / 2 + 0.005, -L / 2 - 0.005, belt - 0.14, W / 2 - 0.36, 0.4);
    plates(L / 2 + 0.13, -L / 2 - 0.13, y0 + 0.12);
    mirrors(W, zfb - 0.15, belt + 0.1);
  };
  const hull = (L, W, yb, yt, col, zback) => {
    const hl = L - W * 0.75;
    bx(0, (yb + yt) / 2, zback + hl / 2, W, yt - yb, hl, col);
    b.add(triGeo, M(0, (yb + yt) / 2, zback + hl + W * 0.75 / 3, W / 1.732, yt - yb, W * 0.75 / 1.5), col);
    return zback + hl;
  };
  switch (type) {
    case 'sedan': case 'taxi': case 'police':
      carShape({ L: 4.2, W: 1.9, y0: 0.35, belt: 0.97, roof: 1.68, zfb: 1.25, zft: 0.55, zrt: -1.1, zrb: -1.62 });
      if (type === 'taxi') {
        bx(0, 1.86, -0.25, 0.72, 0.24, 0.32, white); bx(0, 1.86, -0.25, 0.74, 0.08, 0.34, C('#e8384f'));
        for (let k = 0; k < 8; k++) for (const s of [1, -1]) bx(s * 0.955, 0.86, -1.6 + k * 0.42, 0.01, 0.1, 0.2, k % 2 ? dark : white);
      }
      if (type === 'police') {
        bx(0, 0.64, 0, 1.92, 0.36, 2.4, C('#1e3a8a'));
        bx(0, 1.76, -0.25, 1.3, 0.1, 0.36, dark);
        for (const s of [1, -1]) bx(s * 0.96, 0.66, 0.05, 0.02, 0.18, 1.2, white);
      }
      break;
    case 'suv':
      carShape({ L: 4.6, W: 2.0, y0: 0.42, belt: 1.15, roof: 1.86, zfb: 1.2, zft: 0.6, zrt: -2.0, zrb: -2.12 });
      for (const s of [1, -1]) bx(s * 0.75, 1.96, -0.7, 0.06, 0.06, 2.4, chrome);
      b.add(cyl20, M(0, 1.0, -2.42, 0.78, 0.26, 0.78, 0, Math.PI / 2), black);
      b.add(cyl20, M(0, 1.0, -2.45, 0.42, 0.26, 0.42, 0, Math.PI / 2), body);
      bx(0, 0.55, 2.38, 1.6, 0.12, 0.1, chrome);
      break;
    case 'minicar':
      carShape({ L: 3.1, W: 1.65, y0: 0.3, belt: 0.9, roof: 1.62, zfb: 0.92, zft: 0.3, zrt: -1.1, zrb: -1.38 });
      for (const s of [1, -1]) b.add(cyl20, M(s * 0.5, 0.78, 1.555, 0.32, 0.06, 0.32, 0, Math.PI / 2), chrome), gw.add(cyl20, M(s * 0.5, 0.78, 1.565, 0.26, 0.06, 0.26, 0, Math.PI / 2), lite);
      bx(0, 1.72, -0.4, 0.5, 0.06, 0.8, white);
      break;
    case 'pickup':
      bx(0, 0.78, 0, 2.0, 0.66, 5.0, body);
      gl.add(sideShape([[-0.62, 1.11], [1.05, 1.11], [0.45, 1.84], [-0.55, 1.84]], 1.86), M(0, 0, 0));
      bx(0, 1.88, -0.05, 1.88, 0.08, 1.12, body);
      for (const s of [1, -1]) { seg(s * 0.92, 1.11, 1.05, 1.84, 0.45, 0.1, 0.09, body); bx(s * 0.92, 1.48, -0.6, 0.1, 0.74, 0.12, body); bx(s * 1.005, 0.86, 0.3, 0.02, 0.5, 0.03, dark); }
      bx(0, 1.15, 1.75, 1.94, 0.08, 1.4, body);
      bx(0, 1.16, -1.62, 1.8, 0.06, 1.75, C('#4a4e5c'));
      for (const s of [1, -1]) bx(s * 0.95, 1.36, -1.6, 0.1, 0.44, 1.8, body);
      bx(0, 1.36, -2.48, 2.0, 0.44, 0.08, body);
      bx(0, 0.43, 2.52, 2.06, 0.26, 0.16, dark); bx(0, 0.43, -2.52, 2.06, 0.26, 0.16, dark);
      bx(0, 0.88, 2.505, 0.9, 0.2, 0.03, black);
      arches(2.0);
      lights(2.505, -2.53, 0.92, 0.66);
      plates(2.62, -2.62, 0.48); mirrors(2.0, 0.9, 1.25);
      break;
    case 'ambulance':
      bx(0, 0.82, 0, 2.1, 0.74, 5.0, body);
      gl.add(sideShape([[1.35, 1.19], [2.3, 1.19], [1.78, 1.98], [1.35, 1.98]], 1.96), M(0, 0, 0));
      bx(0, 2.0, 1.75, 2.0, 0.08, 0.9, body);
      for (const s of [1, -1]) seg(s * 0.98, 1.19, 2.3, 1.98, 1.78, 0.1, 0.09, body);
      bx(0, 1.6, -0.75, 2.1, 1.66, 3.4, body);
      for (const s of [1, -1]) {
        bx(s * 1.055, 1.05, 0, 0.02, 0.2, 4.9, C('#e8384f'));
        bx(s * 1.06, 1.75, -0.75, 0.02, 0.62, 0.2, C('#e8384f')); bx(s * 1.06, 1.75, -0.75, 0.02, 0.2, 0.62, C('#e8384f'));
        bx(s * 1.06, 1.85, 0.6, 0.02, 0.45, 0.6, C('#3a4152'), gl);
      }
      bx(0, 1.75, -2.46, 0.62, 0.2, 0.02, C('#e8384f')); bx(0, 1.75, -2.46, 0.2, 0.62, 0.02, C('#e8384f'));
      bx(0, 2.46, 0.7, 1.5, 0.12, 0.34, dark);
      bx(0, 0.45, 2.52, 2.16, 0.26, 0.14, dark); bx(0, 0.45, -2.52, 2.16, 0.26, 0.14, dark);
      arches(2.1);
      lights(2.505, -2.47, 0.95, 0.7);
      plates(2.62, -2.62, 0.5); mirrors(2.1, 1.95, 1.35);
      break;
    case 'sports':
      bx(0, 0.6, 0, 1.9, 0.5, 4.1, body);
      seg(0, 0.85, 2.05, 0.95, 0.75, 1.8, 0.1, body);
      bx(0, 0.9, -1.55, 1.7, 0.12, 0.9, body);
      bx(0.42, 0.9, -0.3, 0.6, 0.12, 0.7, seat); bx(-0.42, 0.9, -0.3, 0.6, 0.12, 0.7, seat);
      bx(0.42, 1.2, -0.65, 0.6, 0.6, 0.12, seat); bx(-0.42, 1.2, -0.65, 0.6, 0.6, 0.12, seat);
      seg(0, 0.95, 0.62, 1.35, 0.32, 1.7, 0.04, white, gl);
      for (const s of [1, -1]) { seg(s * 0.86, 0.95, 0.62, 1.35, 0.32, 0.05, 0.05, chrome); b.add(G.cyl, M(s * 0.42, 1.38, -0.8, 0.07, 0.6, 0.07), chrome); }
      bx(0, 1.68, -0.8, 1.0, 0.07, 0.07, chrome);
      bx(0, 0.42, 2.06, 1.96, 0.2, 0.16, dark); bx(0, 0.42, -2.06, 1.96, 0.2, 0.16, dark);
      bx(0, 1.12, -1.95, 1.7, 0.06, 0.35, dark); for (const s of [1, -1]) bx(s * 0.7, 1.0, -1.95, 0.06, 0.22, 0.1, dark);
      bx(0, 0.62, 2.055, 0.8, 0.12, 0.03, black);
      arches(1.9);
      lights(2.06, -2.06, 0.74, 0.6, 0.36);
      plates(2.16, -2.16, 0.45);
      break;
    case 'van': case 'icecream':
      bx(0, 1.2, 0, 2.0, 1.7, 4.6, body);
      bx(0, 1.62, 2.31, 1.8, 0.62, 0.08, white, gl);
      bx(0, 1.6, -0.3, 2.04, 0.5, 2.6, white, gl);
      bx(0, 1.6, 1.6, 2.04, 0.5, 0.9, white, gl);
      for (const s of [1, -1]) { bx(s * 1.01, 1.0, 0.95, 0.02, 1.2, 0.03, dark); bx(s * 1.015, 1.1, 0.6, 0.03, 0.05, 0.18, chrome); }
      bx(0, 0.48, 2.34, 2.06, 0.26, 0.14, dark); bx(0, 0.48, -2.34, 2.06, 0.26, 0.14, dark);
      bx(0, 0.95, 2.305, 0.9, 0.2, 0.03, black);
      arches(2.0);
      lights(2.31, -2.31, 0.85, 0.65);
      plates(2.42, -2.42, 0.5); mirrors(2.0, 2.0, 1.4);
      if (type === 'icecream') {
        bx(0, 0.95, 0, 2.03, 0.22, 4.4, C('#ff8fc8'));
        b.add(G.cone, M(0, 2.55, -0.6, 0.9, 1.0, 0.9, 0, Math.PI, 0), C('#e8b36a'));
        b.add(G.ball, M(0, 3.1, -0.6, 1.0, 0.9, 1.0), C('#ff9ad5'));
        b.add(G.ball, M(0, 3.5, -0.6, 0.25, 0.25, 0.25), C('#e8384f'));
      }
      break;
    case 'tractor':
      bx(0, 1.05, 0.55, 1.1, 0.8, 1.8, body);
      bx(0, 0.95, -0.6, 1.2, 0.5, 1.2, body);
      bx(0, 1.25, 1.45, 1.0, 0.5, 0.1, dark);
      for (let k = 0; k < 4; k++) bx(0, 1.05 + k * 0.1 - 0.15, 1.46, 0.9, 0.03, 0.03, chrome);
      for (const sx of [0.62, -0.62]) for (const sz of [-0.15, -1.1]) bx(sx, 1.95, sz, 0.08, 1.3, 0.08, dark);
      bx(0, 2.62, -0.62, 1.4, 0.1, 1.3, body);
      bx(0, 1.25, -0.6, 0.6, 0.14, 0.55, seat); bx(0, 1.55, -0.88, 0.6, 0.5, 0.1, seat);
      b.add(G.cyl, M(0.35, 1.9, 1.1, 0.12, 0.9, 0.12), dark);
      bx(0.3, 1.15, 1.48, 0.25, 0.18, 0.05, lite, gw); bx(-0.3, 1.15, 1.48, 0.25, 0.18, 0.05, lite, gw);
      for (const sx of [0.85, -0.85]) bx(sx, 1.55, -0.6, 0.5, 0.08, 1.4, body);
      break;
    case 'scooter':
      bx(0, 0.38, -0.05, 0.36, 0.12, 1.1, dark);
      bx(0, 0.72, 0.52, 0.46, 0.72, 0.16, body);
      bx(0, 0.62, -0.42, 0.42, 0.42, 0.62, body);
      bx(0, 0.86, -0.38, 0.34, 0.1, 0.62, seat);
      bx(0, 1.12, 0.52, 0.7, 0.06, 0.06, dark);
      bx(0, 1.0, 0.56, 0.36, 0.3, 0.04, white, gl);
      bx(0, 0.95, 0.62, 0.18, 0.14, 0.06, lite, gw);
      bx(0, 0.62, -0.74, 0.18, 0.1, 0.04, red, gw);
      for (const s of [1, -1]) bx(s * 0.38, 1.18, 0.5, 0.1, 0.08, 0.04, chrome);
      break;
    case 'motorbike':
      bx(0, 0.58, 0, 0.22, 0.2, 1.3, dark);
      bx(0, 0.5, 0.05, 0.36, 0.32, 0.44, chrome);
      bx(0, 0.9, 0.22, 0.44, 0.3, 0.62, body);
      bx(0, 0.92, -0.38, 0.36, 0.12, 0.66, seat);
      bx(0, 0.86, -0.82, 0.3, 0.18, 0.32, body);
      bx(0, 0.86, -0.99, 0.18, 0.08, 0.04, red, gw);
      bx(0, 0.78, 0.74, 0.08, 0.78, 0.08, chrome);
      bx(0, 1.18, 0.62, 0.84, 0.06, 0.06, dark);
      gw.add(G.ball, M(0, 1.02, 0.86, 0.2, 0.2, 0.12), lite);
      b.add(G.ball, M(0, 1.02, 0.83, 0.26, 0.26, 0.14), chrome);
      b.add(G.cyl, M(0.22, 0.42, -0.45, 0.1, 0.9, 0.1, 0, Math.PI / 2), chrome);
      bx(0, 1.25, 0.66, 0.38, 0.26, 0.03, white, gl);
      break;
    case 'bicycle': {
      const tube = (x0, y0, z0, x1, y1, z1, c = body) => {
        const L = Math.hypot(x1 - x0, y1 - y0, z1 - z0), rx = Math.atan2(z1 - z0, y1 - y0);
        b.add(G.cyl, M((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0.05, L, 0.05, 0, rx), c);
      };
      tube(0, 0.36, 0.0, 0, 0.82, 0.42); tube(0, 0.36, 0.0, 0, 0.88, -0.28); tube(0, 0.82, 0.42, 0, 0.86, -0.26);
      tube(0, 0.36, 0.0, 0, 0.34, -0.56); tube(0, 0.86, -0.26, 0, 0.34, -0.56); tube(0, 0.82, 0.42, 0, 0.34, 0.56, chrome);
      tube(0, 0.82, 0.42, 0, 1.08, 0.44, dark);
      bx(0, 1.1, 0.44, 0.58, 0.04, 0.04, dark);
      bx(0, 0.98, -0.3, 0.16, 0.06, 0.28, seat);
      bx(0, 0.96, 0.66, 0.36, 0.22, 0.26, C('#c0834a'));
      b.add(G.cyl, M(0, 0.36, 0, 0.18, 0.06, 0.18, 0, 0, Math.PI / 2), chrome);
      gw.add(G.ball, M(0, 0.98, 0.5, 0.08, 0.08, 0.05), lite);
      break;
    }
    case 'bus':
      bx(0, 1.75, 0, 2.5, 2.6, 9, body);
      bx(0, 2.25, -0.4, 2.54, 0.9, 7.6, white, gl);
      bx(0, 2.0, 4.52, 2.2, 1.4, 0.06, white, gl);
      for (let k = 0; k < 7; k++) for (const s of [1, -1]) bx(s * 1.275, 2.25, -3.85 + k * 1.15, 0.02, 0.92, 0.08, body);
      bx(1.27, 1.55, 3.6, 0.03, 2.0, 1.1, C('#3a4152'), gl); bx(1.285, 1.55, 3.6, 0.02, 2.0, 0.04, dark);
      bx(0, 3.0, 4.52, 1.6, 0.3, 0.05, C('#ffb02e'), gw);
      bx(0, 0.6, 4.56, 2.56, 0.3, 0.14, dark); bx(0, 0.6, -4.56, 2.56, 0.3, 0.14, dark);
      bx(0, 1.15, 0, 2.54, 0.25, 9.02, white);
      bx(0, 3.1, -1.0, 1.6, 0.25, 3.0, C('#d0d6e0'));
      arches(2.5);
      lights(4.53, -4.53, 0.95, 0.85);
      plates(4.64, -4.64, 0.7); mirrors(2.5, 4.2, 2.5);
      break;
    case 'truck':
      bx(0, 1.25, 1.65, 2.1, 1.7, 1.9, body);
      bx(0, 1.65, 2.62, 1.9, 0.62, 0.06, white, gl);
      bx(0, 1.68, 1.75, 2.12, 0.56, 1.2, white, gl);
      bx(0, 0.9, -1.05, 2.1, 0.7, 3.1, C('#8d6e63'));
      bx(0, 1.35, -1.05, 2.1, 0.2, 3.1, C('#a1887f'));
      for (let k = 0; k < 5; k++) bx(0, 1.0, -2.4 + k * 0.68, 2.12, 0.5, 0.06, C('#7a5c50'));
      bx(0, 0.5, 2.62, 2.14, 0.24, 0.1, dark);
      bx(0, 0.95, 2.61, 1.0, 0.3, 0.03, black);
      arches(2.1);
      lights(2.62, -2.6, 0.85, 0.75);
      plates(2.7, -2.62, 0.55); mirrors(2.1, 2.3, 1.6);
      break;
    case 'firetruck':
      bx(0, 1.3, 2.2, 2.3, 1.95, 1.8, body);
      bx(0, 1.85, 3.11, 2.1, 0.62, 0.06, white, gl);
      bx(0, 1.85, 2.3, 2.32, 0.55, 1.2, white, gl);
      bx(0, 1.35, -1.0, 2.3, 1.7, 4.4, body);
      bx(0, 1.0, -1.0, 2.32, 0.16, 4.42, white); bx(0, 1.75, -1.0, 2.32, 0.1, 4.42, C('#ffd23f'));
      for (let k = 0; k < 3; k++) for (const s of [1, -1]) bx(s * 1.16, 1.35, -2.4 + k * 1.3, 0.02, 0.9, 1.1, C('#c9cfda'));
      for (const s of [0.5, -0.5]) bx(s, 2.32, -0.7, 0.08, 0.1, 5.2, chrome);
      for (let z = -3.1; z <= 1.7; z += 0.5) bx(0, 2.32, z, 1.0, 0.06, 0.06, chrome);
      b.add(G.cyl, M(1.16, 1.3, -2.4, 0.9, 0.3, 0.9, 0, 0, Math.PI / 2), C('#c9cfda'));
      bx(0, 0.5, 3.12, 2.34, 0.26, 0.12, dark);
      bx(0, 1.0, 3.11, 1.2, 0.3, 0.03, chrome);
      bx(0, 2.33, 2.4, 1.4, 0.12, 0.3, dark);
      arches(2.3);
      lights(3.12, -3.22, 0.95, 0.85);
      plates(3.2, -3.24, 0.55); mirrors(2.3, 2.9, 1.9);
      break;
    case 'motorboat': {
      const zf = hull(4.8, 1.9, -0.35, 0.35, white, -2.4);
      bx(0, 0.15, -0.6, 1.92, 0.12, 3.6, body); b.add(triGeo, M(0, 0.15, zf + 1.425 / 3, 1.92 / 1.732, 0.12, 1.425 / 1.5), body);
      bx(0, 0.37, -0.6, 1.7, 0.05, 3.4, C('#c8a070'));
      for (const s of [1, -1]) bx(s * 0.9, 0.48, -0.75, 0.1, 0.24, 3.3, white);
      bx(0, 0.48, -2.37, 1.9, 0.24, 0.1, white);
      seg(0, 0.45, 0.85, 0.85, 0.6, 1.5, 0.05, white, gl);
      bx(0.45, 0.6, 0.35, 0.55, 0.5, 0.4, white); b.add(G.cyl, M(0.45, 0.95, 0.25, 0.3, 0.04, 0.3, 0, -0.6), dark);
      for (const s of [1, -1]) { bx(s * 0.42, 0.5, -0.05, 0.6, 0.22, 0.6, C('#f2f2f2')); bx(s * 0.42, 0.8, -0.33, 0.6, 0.45, 0.12, C('#f2f2f2')); }
      bx(0, 0.5, -1.25, 1.4, 0.22, 0.6, C('#f2f2f2'));
      bx(0, 0.35, -2.62, 0.4, 0.9, 0.38, dark); bx(0, 0.85, -2.62, 0.48, 0.3, 0.5, body);
      for (const s of [1, -1]) seg(s * 0.6, 0.6, zf + 0.1, 0.6, zf + 1.1, 0.04, 0.04, chrome);
      gw.add(G.ball, M(0, 0.62, zf + 1.2, 0.12, 0.12, 0.12), C('#ff2a2a'));
      break;
    }
    case 'sailboat': {
      const zf = hull(4.6, 1.8, -0.35, 0.3, C('#ffffff'), -2.3);
      bx(0, 0.12, -0.55, 1.82, 0.1, 3.3, body);
      bx(0, 0.32, -0.6, 1.6, 0.05, 3.2, C('#c8a070'));
      for (const s of [1, -1]) bx(s * 0.85, 0.42, -0.7, 0.1, 0.2, 3.2, C('#a0703a'));
      b.add(G.cyl, M(0, 3.2, 0.55, 0.1, 5.8, 0.1), C('#a0703a'));
      bx(0, 1.05, -0.55, 0.08, 0.08, 2.3, C('#a0703a'));
      b.add(sideShape([[0.5, 1.15], [0.5, 5.9], [-1.65, 1.15]], 0.03), M(0, 0, 0), white);
      b.add(sideShape([[0.5, 1.15], [0.5, 2.0], [-1.65, 1.15]], 0.035), M(0, 0, 0), body);
      b.add(sideShape([[0.62, 5.4], [zf + 1.0, 0.45], [0.62, 0.9]], 0.03), M(0, 0, 0), C('#ffe8a3'));
      for (const s of [1, -1]) bx(s * 0.5, 0.45, -1.6, 0.25, 0.2, 1.0, C('#f2f2f2'));
      gw.add(G.ball, M(0, 6.15, 0.55, 0.12, 0.12, 0.12), C('#ffd23f'));
      break;
    }
    case 'jetski': {
      const zf = hull(2.7, 0.95, -0.25, 0.3, body, -1.35);
      bx(0, 0.35, -0.55, 0.8, 0.12, 1.6, white);
      bx(0, 0.52, -0.45, 0.42, 0.18, 1.3, seat);
      bx(0, 0.62, 0.4, 0.5, 0.3, 0.4, body); bx(0, 0.82, 0.45, 0.8, 0.06, 0.06, dark);
      seg(0, 0.65, 0.65, 0.82, 0.55, 0.4, 0.03, white, gl);
      gw.add(G.box, M(0, 0.45, zf + 0.5, 0.25, 0.08, 0.05), lite);
      bx(0, 0.1, -1.38, 0.5, 0.3, 0.06, dark);
      break;
    }
    case 'yacht': {
      const zf = hull(9.4, 3.0, -0.55, 0.85, white, -4.5);
      bx(0, 0.3, -1.05, 3.02, 0.18, 6.9, C('#1e3a6e')); b.add(triGeo, M(0, 0.3, zf + 2.25 / 3, 3.02 / 1.732, 0.18, 2.25 / 1.5), C('#1e3a6e'));
      bx(0, 0.87, -1.0, 2.8, 0.05, 6.8, C('#c8a070'));
      bx(0, 1.45, -0.8, 2.2, 1.1, 3.4, white);
      bx(0, 1.55, -0.8, 2.24, 0.38, 3.2, C('#2b3550'), gl);
      bx(0, 1.55, 0.92, 2.0, 0.38, 0.04, C('#2b3550'), gl);
      bx(0, 2.04, -0.8, 2.4, 0.08, 3.8, body);
      bx(0, 2.45, -1.3, 1.6, 0.75, 1.6, white); bx(0, 2.55, -0.49, 1.5, 0.3, 0.03, C('#2b3550'), gl);
      bx(0, 2.86, -1.3, 1.9, 0.07, 2.0, body);
      b.add(G.cyl, M(0, 3.6, -1.6, 0.06, 1.5, 0.06), chrome); bx(0, 4.0, -1.6, 0.6, 0.05, 0.05, chrome);
      for (const s of [1, -1]) { bx(s * 1.4, 1.15, -1.0, 0.04, 0.04, 6.6, chrome); for (let k = 0; k < 8; k++) bx(s * 1.4, 1.02, -4.2 + k * 0.92, 0.04, 0.3, 0.04, chrome); }
      bx(0, 0.98, 2.0, 1.8, 0.2, 1.4, C('#f2f2f2'));
      bx(0, 0.98, -3.5, 2.2, 0.22, 1.4, C('#f2f2f2')); bx(0, 1.25, -4.15, 2.2, 0.4, 0.15, C('#f2f2f2'));
      gw.add(G.ball, M(1.45, 1.2, zf - 0.5, 0.12, 0.12, 0.12), C('#34c759')); gw.add(G.ball, M(-1.45, 1.2, zf - 0.5, 0.12, 0.12, 0.12), C('#ff2a2a'));
      break;
    }
  }
  return VG[key] = { body: b.build(), glass: gl.empty ? null : gl.build(), glow: gw.empty ? null : gw.build() };
}
function makeVehicle(type, color) {
  const vt = VT[type];
  color = fixedColor(type) || color;
  const geo = vehicleGeo(type, color);
  const g = new THREE.Group(); g.rotation.order = 'YXZ';
  const tilt = new THREE.Group(); tilt.rotation.order = 'YXZ'; g.add(tilt);
  const body = new THREE.Mesh(geo.body, solidMat); body.castShadow = true; tilt.add(body);
  if (geo.glass) tilt.add(new THREE.Mesh(geo.glass, glassMat));
  if (geo.glow) tilt.add(new THREE.Mesh(geo.glow, glowMat));
  const wheels = vt.wheels.map(([x, y, z, r, w]) => {
    const pv = new THREE.Group(); pv.position.set(x, y, z);
    const m = new THREE.Mesh(wheelGeo(r, w), solidMat); pv.add(m); tilt.add(pv);
    return { pv, m, r, front: z > 0 };
  });
  const sirens = (vt.siren || []).map(([x, y, z, c]) => {
    const m = new THREE.Mesh(G.box, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.2 }));
    m.scale.set(0.36, 0.16, 0.26); m.position.set(x, y, z); tilt.add(m);
    return m;
  });
  return { type, vt, g, tilt, wheels, sirens, pos: new THREE.Vector3(), y: 0, heading: 0, v: 0, steer: 0, crank: 0, len: vt.len, wid: vt.wid,
    enter: !!vt.enter, parked: false, tr: null, waitT: 0, ghostT: 0, honkCD: 0, sirenT: 0, bob: Math.random() * 6 };
}

// ---------- 반짝이 ----------
const PS = (() => {
  const n = 600, pos = new Float32Array(n * 3).fill(-999), col = new Float32Array(n * 3), base = new Float32Array(n * 3), vel = new Float32Array(n * 3), life = new Float32Array(n), max = new Float32Array(n);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.55, map: TEX.spark, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false;
  scene.add(pts);
  let idx = 0;
  return {
    emit(x, y, z, vx, vy, vz, l, c) {
      const i = idx++ % n, cc = C(c);
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
      base[i * 3] = cc.r; base[i * 3 + 1] = cc.g; base[i * 3 + 2] = cc.b; life[i] = max[i] = l;
    },
    burst(x, y, z, k, colors, sp = 6) {
      for (let i = 0; i < k; i++) {
        const a = rand(0, Math.PI * 2), b = rand(-1, 1), s = rand(0.4, 1) * sp;
        this.emit(x, y, z, Math.cos(a) * Math.sqrt(1 - b * b) * s, b * s + 2, Math.sin(a) * Math.sqrt(1 - b * b) * s, rand(0.6, 1.2), pick(colors));
      }
    },
    update(dt) {
      for (let i = 0; i < n; i++) {
        if (life[i] <= 0) continue;
        life[i] -= dt;
        if (life[i] <= 0) { pos[i * 3 + 1] = -999; col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 0; continue; }
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        vel[i * 3 + 1] -= 3 * dt;
        const f = life[i] / max[i];
        col[i * 3] = base[i * 3] * f; col[i * 3 + 1] = base[i * 3 + 1] * f; col[i * 3 + 2] = base[i * 3 + 2] * f;
      }
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true;
    },
  };
})();

// ---------- 소리 ----------
const MEL = [67, 0, 72, 76, 74, 72, 69, 0, 71, 72, 74, 0, 72, 0, 67, 0, 65, 0, 69, 72, 71, 69, 67, 0, 69, 71, 72, 74, 72, 0, 0, 0];
const Snd = {
  ac: null, muted: false, music: false, step: 0, nextT: 0,
  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const ac = this.ac = new AC();
    this.master = ac.createGain(); this.master.gain.value = this.muted ? 0 : 0.7; this.master.connect(ac.destination);
    this.mus = ac.createGain(); this.mus.gain.value = 0.22; this.mus.connect(this.master);
    const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = 0;
    o.connect(f); o2.connect(f); f.connect(g); g.connect(this.master); o.start(); o2.start();
    this.eng = { o, o2, f, g };
    const len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const ws = ac.createBufferSource(), wf = ac.createBiquadFilter(), wg = ac.createGain();
    ws.buffer = buf; ws.loop = true; wf.type = 'bandpass'; wf.frequency.value = 600; wf.Q.value = 0.8; wg.gain.value = 0;
    ws.connect(wf); wf.connect(wg); wg.connect(this.master); ws.start();
    this.wind = { f: wf, g: wg };
    setInterval(() => this.tick(), 60);
  },
  setMuted(m) { this.muted = m; if (this.ac) this.master.gain.setTargetAtTime(m ? 0 : 0.7, this.ac.currentTime, 0.05); },
  engine(on, p) {
    if (!this.eng) return;
    const t = this.ac.currentTime;
    this.eng.o.frequency.setTargetAtTime(45 + p * 120, t, 0.1); this.eng.o2.frequency.setTargetAtTime(22 + p * 60, t, 0.1);
    this.eng.f.frequency.setTargetAtTime(280 + p * 800, t, 0.1); this.eng.g.gain.setTargetAtTime(on ? 0.035 + p * 0.04 : 0, t, 0.15);
  },
  windLevel(p) {
    if (!this.wind) return;
    const t = this.ac.currentTime;
    this.wind.g.gain.setTargetAtTime(p * 0.18, t, 0.2); this.wind.f.frequency.setTargetAtTime(400 + p * 900, t, 0.2);
  },
  tone(freq, dur, type = 'triangle', vol = 0.15, slide = 0, delay = 0, dest = null) {
    if (!this.ac) return;
    const t = this.ac.currentTime + delay, o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || this.master); o.start(t); o.stop(t + dur + 0.05);
  },
  click() { this.tone(1100, 0.06, 'triangle', 0.12); },
  pop() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.12, 'triangle', 0.14, 0, i * 0.06)); },
  door() { this.tone(220, 0.08, 'square', 0.1); this.tone(160, 0.1, 'square', 0.08, 0, 0.07); },
  bell() { [1568, 1319].forEach((f, i) => this.tone(f, 0.35, 'sine', 0.14, 0, i * 0.12)); },
  ding() { this.tone(1046, 0.6, 'sine', 0.18); this.tone(1318, 0.6, 'sine', 0.1, 0, 0.02); },
  horn() { this.tone(392, 0.35, 'square', 0.09); this.tone(494, 0.35, 'square', 0.07); },
  siren() { for (let i = 0; i < 6; i++) this.tone(i % 2 ? 720 : 960, 0.42, 'square', 0.06, 0, i * 0.42); },
  bump() { this.tone(140, 0.22, 'sine', 0.3, 60); },
  jump() { this.tone(330, 0.2, 'triangle', 0.12, 660); },
  boing() { this.tone(200, 0.35, 'sine', 0.22, 700); },
  plant() { this.tone(520, 0.12, 'triangle', 0.14, 780); this.tone(780, 0.15, 'triangle', 0.1, 0, 0.1); },
  water() { for (let i = 0; i < 5; i++) this.tone(rand(900, 1500), 0.08, 'sine', 0.06, 0, i * 0.05); },
  harvest() { [784, 988, 1175].forEach((f, i) => this.tone(f, 0.16, 'square', 0.08, 0, i * 0.07)); },
  hero() { this.tone(200, 0.8, 'sawtooth', 0.06, 1400); [784, 988, 1175, 1568].forEach((f, i) => this.tone(f, 0.25, 'triangle', 0.12, 0, 0.35 + i * 0.08)); },
  land() { this.tone(180, 0.25, 'sine', 0.25, 80); [1046, 1318].forEach((f, i) => this.tone(f, 0.2, 'triangle', 0.1, 0, 0.1 + i * 0.08)); },
  fanfare() { [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36], [784, 0.52], [1047, 0.64]].forEach(([f, d]) => this.tone(f, 0.28, 'square', 0.09, 0, d)); [523, 659, 784].forEach(f => this.tone(f, 1, 'triangle', 0.08, 0, 0.8)); },
  moo() { this.tone(160, 0.7, 'sawtooth', 0.06, 120); },
  tick() {
    if (!this.ac || !this.music || this.ac.state !== 'running') return;
    const now = this.ac.currentTime;
    if (this.nextT < now) this.nextT = now + 0.05;
    while (this.nextT < now + 0.2) {
      const i = this.step % MEL.length, d = this.nextT - now;
      if (MEL[i]) this.tone(440 * Math.pow(2, (MEL[i] - 69) / 12), 0.3, 'sine', 0.2, 0, d, this.mus);
      if (i % 4 === 0) this.tone(440 * Math.pow(2, ([48, 53, 55, 48][(i / 8 | 0) % 4] - 69) / 12), 0.5, 'triangle', 0.12, 0, d, this.mus);
      this.step++; this.nextT += 0.24;
    }
  },
};

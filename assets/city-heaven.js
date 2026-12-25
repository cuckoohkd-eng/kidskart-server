'use strict';
// ===== 꼬마 시티 탐험 (하늘 위 세계): 우주 위 무지개 문 → ☁️ 하늘 나라 · 🌋 도깨비 불꽃 나라 + 친구 탈것 보이기 =====

// ---------- 🚗 친구가 탄 자동차·배·기차가 내 화면에도 보여요 ----------
{
  const _mv = makeVehicle;
  makeVehicle = function (type, color) { const v = _mv(type, color); v.col = fixedColor(type) || color; return v; };
}
const _seat = new THREE.Vector3();
// 친구가 타고 있는 탈것을 내 마을에서 찾아요 (같은 종류 중 가장 가까운 것). 없으면 잠깐 하나 만들어요
function peerRide(pr, dt, show) {
  const info = show && pr.mode === 'drive' && Array.isArray(pr.veh) && world && !SPACE.mode && !INT.active && VT[pr.veh[0]] ? pr.veh : null;
  if (!info) { peerRideRelease(pr); return false; }
  const [type, col, h, sp] = info;
  let v = pr.rv && pr.rv.type === type ? pr.rv : null;
  if (!v) {
    peerRideRelease(pr);
    let bd = 30;
    for (const o of world.vehicles) {
      if (o.type !== type || o.tr || o === P.vehicle || (o.remote && o.remote !== pr) || !o.parked) continue;
      const d = Math.hypot(o.pos.x - pr.pos.x, o.pos.z - pr.pos.z);
      if (d < bd) { bd = d; v = o; }
    }
    if (!v) { v = makeVehicle(type, typeof col === 'string' ? col : '#3d9bff'); v.temp = true; world.group.add(v.g); world.vehicles.push(v); v.pos.copy(pr.pos); v.heading = +h || 0; }
    pr.rv = v;
  }
  v.remote = pr; v.parked = false;
  if (v.driver) { v.tilt.remove(v.driver.g); v.driver = null; }
  v.y = v.vt.boat ? 0 : pr.pos.y;
  v.pos.set(pr.pos.x, v.y, pr.pos.z);
  v.heading = angDamp(v.heading, +h || 0, 10, dt); v.v = +sp || 0;
  v.g.visible = true; v.g.position.set(v.pos.x, v.y, v.pos.z); v.g.rotation.y = v.heading; v.g.updateMatrixWorld(true);
  const s = v.vt.seats[0], g = pr.person.g;
  v.tilt.localToWorld(_seat.set(s[0], s[1], s[2]));
  g.position.copy(_seat); g.rotation.set(0, v.heading, 0); g.scale.setScalar(0.72);
  const p = pr.person;
  if (v.vt.bike) pose(p, 'ride', 1, time); else { pose(p, 'sit', 1, time); p.armL.rotation.x = p.armR.rotation.x = -1.1; }
  return true;
}
function peerRideRelease(pr) {
  const v = pr.rv; if (!v) return;
  pr.rv = null; v.remote = null; v.v = 0;
  if (v.temp) { world && world.group.remove(v.g); if (world) world.vehicles.splice(world.vehicles.indexOf(v), 1); }
  else v.parked = true;
}
// 친구가 기차를 몰면 내 기차도 같이 움직여요
function remoteTrain() {
  if (!NET.peers.size || !world || SPACE.mode || INT.active) return null;
  const pl = myPlace();
  for (const pr of NET.peers.values()) if (pr.has && pr.mode === 'train' && pr.place === pl && Array.isArray(pr.tr) && netNow() - pr.seen < 4000) return pr;
  return null;
}

// ---------- 새 물건 ----------
Object.assign(ITEMS, {
  cotton: { icon: '🍭', name: '구름 솜사탕' }, snowflake: { icon: '❄️', name: '하늘 눈송이' }, ember: { icon: '🔥', name: '도깨비 불씨' },
  bingsu: { icon: '🍧', name: '눈꽃 빙수' }, potato: { icon: '🍠', name: '군고구마' }, shield: { icon: '🛡️', name: '불꽃 방패' },
  hammer: { icon: '🔨', name: '도깨비 방망이' }, tteok: { icon: '🌶️', name: '불꽃 떡볶이' }, wing: { icon: '🪽', name: '천사 깃털' },
});
{
  const _mim = makeItemMesh;
  makeItemMesh = function (kind) {
    const b = new Batch();
    switch (kind) {
      case 'cotton': b.add(G.cyl, M(0, -0.15, 0.08, 0.03, 0.34, 0.03), C('#ffffff')); b.add(G.sph, M(0, 0.08, 0.08, 0.36, 0.32, 0.36), C('#ffc4ec')); b.add(G.sph, M(0.08, 0.14, 0.12, 0.2, 0.18, 0.2), C('#d6ecff')); break;
      case 'snowflake': for (let k = 0; k < 3; k++) b.add(G.box, M(0, 0.02, 0.1, 0.36, 0.04, 0.04, 0, 0, k * Math.PI / 3), C('#d6f2ff')); b.add(G.ball, M(0, 0.02, 0.1, 0.1, 0.1, 0.1), C('#ffffff')); break;
      case 'ember': b.add(G.ball, M(0, 0, 0.1, 0.22, 0.22, 0.22), C('#ff6a1f')); b.add(G.cone, M(0, 0.14, 0.1, 0.16, 0.24, 0.16), C('#ffd23f')); break;
      case 'bingsu': b.add(G.cone, M(0, -0.06, 0.1, 0.3, 0.16, 0.3, 0, Math.PI), C('#7fd4ff')); b.add(G.ball, M(0, 0.06, 0.1, 0.3, 0.24, 0.3), C('#ffffff')); b.add(G.ball, M(0, 0.17, 0.1, 0.08, 0.08, 0.08), C('#e8384f')); break;
      case 'potato': b.add(G.ball, M(0, 0, 0.1, 0.34, 0.18, 0.2, 0.3), C('#a0522d')); b.add(G.ball, M(0.12, 0.02, 0.12, 0.12, 0.12, 0.12), C('#ffcf5a')); break;
      case 'shield': b.add(G.cyl, M(0, 0, 0.14, 0.42, 0.05, 0.42, 0, Math.PI / 2), C('#e8384f')); b.add(G.cyl, M(0, 0, 0.17, 0.26, 0.05, 0.26, 0, Math.PI / 2), C('#ffcf33')); break;
      case 'hammer': b.add(G.cyl, M(0, -0.05, 0.1, 0.05, 0.4, 0.05), C('#8a5a1a')); b.add(G.cyl, M(0, 0.2, 0.1, 0.18, 0.3, 0.18, 0, 0, Math.PI / 2), C('#c0834a')); for (const s of [-1, 1]) b.add(G.cone, M(s * 0.08, 0.3, 0.1, 0.05, 0.08, 0.05), C('#ffcf33')); break;
      case 'tteok': b.add(G.cyl, M(0, -0.04, 0.1, 0.3, 0.08, 0.3), C('#ffffff')); for (let k = 0; k < 5; k++) b.add(G.cyl, M(Math.cos(k) * 0.07, 0.02, 0.1 + Math.sin(k) * 0.07, 0.05, 0.14, 0.05, 0, 0, Math.PI / 2), C('#e8384f')); break;
      case 'wing': b.add(G.ball, M(0, 0.05, 0.1, 0.12, 0.34, 0.06, 0, 0, 0.4), C('#ffffff')); b.add(G.ball, M(0.02, 0.15, 0.11, 0.06, 0.16, 0.04, 0, 0, 0.4), C('#fff2c4')); break;
      default: return _mim(kind);
    }
    const m = new THREE.Mesh(b.build(), solidMat); m.castShadow = true; return m;
  };
}
const holding = k => !!(P.person && P.person.item && P.person.item.kind === k);

// ---------- 세계 정의 ----------
XW.heaven = { name: '하늘 나라', icon: '☁️', O: new THREE.Vector3(0, 110000, 0), built: false, group: null };
XW.fire = { name: '도깨비 불꽃 나라', icon: '🌋', O: new THREE.Vector3(0, 120000, 0), built: false, group: null };
SURF_NAME.heaven = '하늘 나라'; SURF_NAME.fire = '도깨비 불꽃 나라';
const RIVER = { r0: 46, r1: 54 };
XH.heaven = (x, z) => Math.sin(x * 0.05) * Math.cos(z * 0.045) * 0.7 + Math.sin((x - z) * 0.02) * 0.5;
XH.fire = (x, z) => {
  const d = Math.hypot(x, z);
  if (d > RIVER.r0 && d < RIVER.r1) return -1.4;
  let h = Math.sin(x * 0.06) * Math.cos(z * 0.05) * 0.8;
  const vd = Math.hypot(x, z + 95); if (vd < 40) h += 30 * Math.pow(1 - vd / 40, 1.4) - (vd < 7 ? (7 - vd) * 2 : 0);
  return h;
};
const HV = { told: false, gate: null, gateLbl: null, gateCD: 0, wings: null, slide: null, surf: null, dragon: null, stars: [], towel: null, inPool: false, wxDone: false };
SW.hv = SW.hv && typeof SW.hv === 'object' ? SW.hv : {};
const HS = SW.hv;
for (const k of ['orbs', 'sheared', 'stars']) if (!Array.isArray(HS[k])) HS[k] = [];
for (const k of ['prank', 'gold', 'dragonHeat']) HS[k] = HS[k] | 0;
const hvDay = () => Math.floor(Date.now() / 86400000);
const lp = (W, x, z, up = 0) => new THREE.Vector3(W.O.x + x, xwGround(W === XW.heaven ? 'heaven' : 'fire', W.O.x + x, W.O.z + z) + up, W.O.z + z);
const hvStar = (n, msg) => { save.stars = (save.stars | 0) + n; store(); if (typeof renderMission === 'function') renderMission(); if (msg) toast(msg); };
const atLocal = (W, x, z, r) => Math.hypot(P.pos.x - (W.O.x + x), P.pos.z - (W.O.z + z)) < r;

// ---------- 🌈 우주 위의 무지개 문 ----------
const GATE_POS = SO.clone().add(new THREE.Vector3(0, 900, 0));
function gateBuild() {
  if (HV.gate) return;
  const g = new THREE.Group(); g.position.copy(GATE_POS); scene.add(g); g.visible = false;
  ['#ff4f4f', '#ff9f43', '#ffe066', '#5fd36b', '#4fa8ff', '#5b5bd6', '#a66bff'].forEach((c, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(46 - i * 3, 1.5, 8, 64), new THREE.MeshBasicMaterial({ color: c, fog: false })); g.add(m);
  });
  const disc = (col, x) => { const m = new THREE.Mesh(new THREE.CircleGeometry(14, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.75, side: THREE.DoubleSide, fog: false })); m.position.x = x; g.add(m); return m; };
  HV.discs = [disc('#fff6d6', -15), disc('#ff7a3d', 15)];
  const lbl = (t, x, bg, fg) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(22, 7.7), new THREE.MeshBasicMaterial({ map: signMat(t, bg, fg).map, transparent: true, side: THREE.DoubleSide, fog: false })); m.position.set(x, 21, 0); g.add(m); };
  lbl('☁️ 하늘 나라', -15, '#7fc8ff', '#ffffff'); lbl('🌋 불꽃 나라', 15, '#e8384f', '#ffffff');
  HV.gate = g;
  const el = document.createElement('div'); el.className = 'guide moon'; el.textContent = '🌈 무지개 문 (위로 쭉!)'; el.style.display = 'none'; $('bubbles').appendChild(el); HV.gateLbl = el;
}
function gateMenu() {
  sheet('🌈 무지개 문! 어디로 갈까요?', [
    { icon: '☁️', label: '하늘 나라', sub: '구름 점프·별 공장·소원 우체국', fn: () => landGo('heaven') },
    { icon: '🌋', label: '도깨비 불꽃 나라', sub: '꼬마 도깨비·용암 서핑·온천', fn: () => landGo('fire') },
    { icon: '🌌', label: '우주에 있을래요', sub: '조금 더 둘러볼래요', fn: () => { P.vel.set(0, -30, 0); P.pos.y -= 70; } },
  ]);
}
function landGo(mode) {
  if (P.hero) { P.mode = 'walk'; setSuit(false); heroReset(); }
  if (typeof wonAnimal === 'function') wonAnimal(null);
  travel(mode === 'heaven' ? '☁️ 폭신폭신~ 하늘 나라로!' : '🌋 뜨끈뜨끈~ 도깨비 불꽃 나라로!', () => {
    if (INT.active) { clearInterior(); INT.spaceMode = null; }
    xwEnter(mode);
    const W = XW[mode];
    P.pos.set(W.O.x, xwGround(mode, W.O.x, W.O.z + 30) + (mode === 'heaven' ? 8 : 0.5), W.O.z + 30); P.vel.set(0, -1, 0);
    P.mode = 'walk'; P.onGround = false; P.heading = Math.PI;
    cam.yaw = 0; cam.pitch = 0.32; cam.tDist = 11; cam.lastDrag = time;
    if (mode === 'heaven') toast('☁️ 하늘 나라에 왔어요! 날개가 생겼어요 🪽 점프를 여러 번 누르면 날아요');
    else toast('🌋 도깨비 불꽃 나라에 왔어요! 꼬마 도깨비들에게 말을 걸어 봐요 👹');
    Snd.fanfare();
  });
}
function landBack(to) {
  if (to === 'heaven' || to === 'fire') { landGo(to); return; }
  travel(to === 'space' ? '🌌 다시 우주로!' : '🏙️ 우리 마을로 슝~', () => {
    if (to === 'space') {
      setSpaceEnv('space'); moveCompsHere(scene);
      P.pos.copy(GATE_POS).add(new THREE.Vector3(0, -110, 30)); P.vel.set(0, -10, 0); P.mode = 'fly';
      if (!P.hero) { setSuit(true); P.hero = true; }
      cam.tDist = 16;
    } else {
      restoreEarthEnv(); moveCompsHere(world.group);
      const [x, y, z] = spawnPoint(); P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.mode = 'walk'; P.onGround = true; cam.tDist = 8;
      toast(`🏙️ ${MAPS[world.key].name}로 돌아왔어요!`);
    }
  });
}
function landGateMenu(here) {
  const other = here === 'heaven' ? 'fire' : 'heaven';
  sheet('🌈 무지개 문', [
    { icon: '🏙️', label: '마을로 돌아가기', sub: '우리 동네로 슝~', fn: () => landBack('town') },
    { icon: XW[other].icon, label: XW[other].name, sub: other === 'heaven' ? '구름 위 나라로' : '뜨끈한 불꽃 나라로', fn: () => landBack(other) },
    { icon: '🌌', label: '우주로', sub: '별 사이를 날아요', fn: () => landBack('space') },
    { icon: '🎁', label: '친구에게 선물', sub: '같이 접속한 친구에게 보내요', fn: () => giftMenu(here) },
  ]);
}
// 친구에게 선물 보내기 (다른 나라에 있어도 받아요)
const GIFTS = { heaven: [['cotton', '구름 솜사탕'], ['wing', '천사 깃털'], ['snowflake', '하늘 눈송이']], fire: [['ember', '도깨비 불씨'], ['potato', '군고구마'], ['tteok', '불꽃 떡볶이']] };
function giftMenu(here) {
  const peers = [...NET.peers.values()].filter(p => p.has);
  if (!peers.length) { toast('🎁 친구가 같이 접속하면 선물을 보낼 수 있어요!'); return; }
  const opts = [];
  for (const pr of peers) for (const [k, n] of GIFTS[here]) opts.push({ icon: ITEMS[k].icon, label: `${pr.name}에게`, sub: n, fn: () => {
    netSend({ t: 'xg', id: NET.myId, to: pr.id, g: k, w: here });
    Snd.fanfare(); P.cheerT = 1.2; PS.burst(P.pos.x, P.pos.y + 2, P.pos.z, 40, ['#ff6fae', '#ffd23f', '#7fe8ff'], 5);
    toast(`🎁 ${pr.name}에게 ${ITEMS[k].icon} ${n}을(를) 보냈어요!`);
  } });
  sheet('🎁 누구에게 무엇을 보낼까요?', opts);
}
function giftNet(d) {
  if (d.to !== NET.myId || !ITEMS[d.g]) return;
  const pr = NET.peers.get(d.id), land = XW[d.w] ? XW[d.w].name : '먼 곳';
  if (P.mode === 'walk' && !INT.active) takeItem(d.g); else Snd.pop();
  Snd.fanfare();
  toast(`🎁 ${pr ? pr.name : '친구'}가 ${land}에서 ${ITEMS[d.g].icon} ${ITEMS[d.g].name}을(를) 보냈어요!`);
}

// ---------- ☁️ 하늘 나라 ----------
function buildHeaven() {
  const W = XW.heaven, O = W.O, g = W.group = new THREE.Group(); g.position.copy(O); g.visible = false; scene.add(g);
  makeTerrain(g, 520, 104, XH.heaven, (c, x, z, h) => { const v = Math.sin(x * 0.03) * Math.cos(z * 0.03) + Math.sin((x + z) * 0.017) * 0.5; c.set(v > 0.55 ? '#ffc9e6' : v > 0 ? '#cfe6ff' : v > -0.6 ? '#fff0b8' : '#d9ccff').offsetHSL(0, 0, h * 0.012); });
  const b = new Batch(), gl = new Batch(), r = srand(71), H = XH.heaven;
  W.plats = [];
  const cloud = (x, z, top, rr, col, bounce) => {
    for (let k = 0; k < 6; k++) b.add(G.ball, M(x + Math.cos(k * 1.1) * rr * 0.55, top - 0.7, z + Math.sin(k * 1.1) * rr * 0.55, rr * 1.25, 1.4, rr * 1.25), C(col));
    W.plats.push({ x: O.x + x, z: O.z + z, top: O.y + top, r: rr * 1.05, bounce });
  };
  // 통통 튀는 구름 (빙글빙글 하늘로 올라가요)
  for (let i = 0; i < 12; i++) { const a = i * 0.7, d = 22 + i * 1.5; cloud(Math.cos(a) * d - 40, Math.sin(a) * d + 10, 3 + i * 2.6, 3, pick(['#ffffff', '#ffe4f3', '#e3f1ff', '#fff6d6']), true); }
  // 착한 일 구름 계단: 마을에서 도와준 만큼 계단이 높아져요
  const steps = Math.min(16, 5 + (SW.help | 0));
  for (let i = 0; i < steps; i++) cloud(40 + Math.cos(i * 0.5) * 9, -20 + Math.sin(i * 0.5) * 9, 1.6 + i * 1.6, 2.2, i === steps - 1 ? '#fff2a8' : '#ffffff', false);
  W.stairTop = { x: 40 + Math.cos((steps - 1) * 0.5) * 9, z: -20 + Math.sin((steps - 1) * 0.5) * 9, y: 1.6 + (steps - 1) * 1.6, steps };
  const st = W.stairTop; b.add(G.box, M(st.x, st.y + 0.5, st.z, 1.2, 0.9, 0.9), C('#ffcf33')); b.add(G.box, M(st.x, st.y + 1.0, st.z, 1.3, 0.25, 1.0), C('#fff2a8'));
  // 무지개 미끄럼틀 (높은 구름에서 아래로)
  const sp = W.plats[11], sx = sp.x - O.x, sz = sp.z - O.z, sy = sp.top - O.y, path = [];
  for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * Math.PI * 2.2; path.push(new THREE.Vector3(sx + 6 * t * 2 + Math.cos(a) * 9 * t, sy * (1 - t) + H(sx, sz) * t + 0.3, sz + Math.sin(a) * 9 * t + t * 10)); }
  const cols = ['#ff4f4f', '#ff9f43', '#ffe066', '#5fd36b', '#4fa8ff', '#a66bff'];
  for (let i = 0; i < 60; i++) { const a = path[i], q = path[i + 1], len = a.distanceTo(q), h = Math.atan2(q.x - a.x, q.z - a.z), p = Math.asin(clamp((a.y - q.y) / len, -1, 1)); b.add(G.box, M((a.x + q.x) / 2, (a.y + q.y) / 2 - 0.15, (a.z + q.z) / 2, 2.2, 0.2, len + 0.1, h, p), C(cols[i % 6])); }
  W.slide = path.map(v => v.clone().add(O)); W.slideTop = path[0].clone().add(O);
  // 무지개 구슬 7개
  const ocol = ['#ff4f4f', '#ff9f43', '#ffe066', '#5fd36b', '#4fa8ff', '#5b5bd6', '#a66bff'];
  W.orbs = ocol.map((c, i) => {
    const p = W.plats[[1, 3, 5, 6, 8, 9, 10][i]];
    const m = new THREE.Mesh(G.ball, new THREE.MeshBasicMaterial({ color: c })); m.scale.setScalar(0.9); m.position.set(p.x - O.x, p.top - O.y + 1.3, p.z - O.z); g.add(m);
    const got = HS.orbs.includes(i); m.visible = !got;
    return { i, c, m, got };
  });
  // 무지개 다리와 무지개 섬
  const bridge = new THREE.Group(); g.add(bridge); W.bridge = bridge;
  const bb = new Batch();
  for (let i = 0; i <= 30; i++) { const t = i / 30, x = -10 + t * 70, z = 60 + t * 20, y = H(x, z) + Math.sin(t * Math.PI) * 14; ocol.forEach((c, k) => bb.add(G.box, M(x, y + 0.1, z + (k - 3) * 0.55, 2.6, 0.25, 0.55, Math.atan2(70, 20)), C(c))); }
  bridge.add(new THREE.Mesh(bb.build(), solidMat));
  const ix = 70, iz = 86, iy = H(ix, iz);
  for (let k = 0; k < 8; k++) b.add(G.ball, M(ix + Math.cos(k) * 5, iy + 0.3, iz + Math.sin(k) * 5, 7, 2, 7), C('#fff6d6'));
  W.island = { x: O.x + ix, z: O.z + iz };
  bridge.visible = HS.orbs.length >= 7;
  // 건물: 별 공장, 소원 우체국, 날씨 공장
  const bld = (x, z, w, h, col, roof, label, bg) => {
    const y = H(x, z);
    b.add(G.box, M(x, y + h / 2, z, w, h, w), C(col)); b.add(G.cone, M(x, y + h + 1.4, z, w * 1.1, 2.8, w * 1.1), C(roof));
    gl.add(G.box, M(x, y + 1.2, z + w / 2 + 0.03, 1.6, 2.4, 0.05), C('#fff6d6'));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.75), signMat(label, bg, '#ffffff')); s.position.set(x, y + h + 0.2, z + w / 2 + 0.12); g.add(s);
    xwCol(O, x - w / 2, x + w / 2, z - w / 2, z + w / 2, y + h);
    return { x: O.x + x, z: O.z + z + w / 2 + 1.6 };
  };
  W.starF = bld(-18, -12, 7, 5, '#fff6d6', '#ffcf33', '⭐ 별 공장', '#ffb020');
  W.post = bld(16, -14, 6, 4.5, '#ffe4f3', '#ff6fae', '💌 소원 우체국', '#ff6fae');
  W.wxF = bld(-2, -36, 8, 6, '#e3f1ff', '#4fa8ff', '🌦️ 날씨 공장', '#3d9bff');
  // 날씨 공장 굴뚝에서 구름이 뭉게뭉게
  b.add(G.cyl, M(1.5, H(-2, -36) + 8, -36, 1.2, 4, 1.2), C('#ffffff'));
  // 구름 양 목장
  const fx = 30, fz = 30, fy = H(fx, fz);
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; b.add(G.box, M(fx + Math.cos(a) * 11, fy + 0.5, fz + Math.sin(a) * 11, 0.18, 1.0, 0.18), C('#fff2c4')); }
  const sgn = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.4), signMat('🐑 구름 양 목장', '#7fc8ff', '#ffffff')); sgn.position.set(fx, fy + 1.6, fz - 11.2); g.add(sgn);
  W.ranch = { x: O.x + fx, z: O.z + fz };
  const shb = new Batch();
  for (let k = 0; k < 7; k++) shb.add(G.ball, M(Math.cos(k) * 0.42, 0.95 + Math.sin(k * 2) * 0.12, Math.sin(k) * 0.5, 0.75, 0.62, 0.75), C('#ffffff'));
  shb.add(G.ball, M(0, 0.8, 0.8, 0.45, 0.5, 0.45), C('#ffd1ec'));
  for (const s of [-1, 1]) { shb.add(G.ball, M(s * 0.13, 0.9, 1.0, 0.1, 0.12, 0.06), C('#2d3436')); shb.add(G.cyl, M(s * 0.3, 0.25, 0.35, 0.14, 0.5, 0.14), C('#ffd1ec')); shb.add(G.cyl, M(s * 0.3, 0.25, -0.35, 0.14, 0.5, 0.14), C('#ffd1ec')); }
  const sgeo = shb.build();
  W.sheep = [];
  for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(sgeo, solidMat); m.castShadow = true; g.add(m); W.sheep.push({ i, m, a: i * 1.25, r: 3 + i * 1.3, sp: 0.25 + i * 0.05, small: 0 }); }
  // 무지개 문 (돌아가는 곳)
  for (let k = 0; k < 7; k++) b.add(G.cyl, M(0, H(0, 34) + 0.2, 34, 1, 1, 1), C('#ffffff'));
  ocol.forEach((c, k) => { for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16, rr = 6 - k * 0.45; b.add(G.box, M(Math.cos(a) * rr, H(0, 36) + Math.sin(a) * rr, 36, 0.6, 0.6, 0.6), C(c)); } });
  W.gate = { x: O.x, z: O.z + 36 };
  // 하늘 나무와 빛 방울
  for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = 60 + r() * 140, x = Math.cos(a) * d, z = Math.sin(a) * d; treeRound(b, x, H(x, z), z, 1 + r(), pick(['#ffd1ec', '#d6ecff', '#fff2a8'])); }
  for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 240, z = (r() - 0.5) * 240; gl.add(G.ball, M(x, H(x, z) + 4 + r() * 20, z, 0.4, 0.4, 0.4), C(pick(['#fff2a8', '#ffffff', '#ffd1ec']))); }
  const sun2 = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: '#fff6c4', fog: false })); sun2.scale.setScalar(30); sun2.position.set(120, 140, -300); g.add(sun2);
  g.add(new THREE.Mesh(b.build(), solidMat)); g.add(new THREE.Mesh(gl.build(), glowMat));
}
function starMenu() {
  const gold = holding('ember');
  const opts = [['#ffe066', '노란 별'], ['#ff8fc8', '분홍 별'], ['#7fd4ff', '파란 별'], ['#b98cff', '보라 별'], ['#7dff9a', '초록 별']].map(([c, n]) => ({ icon: '⭐', label: n, sub: gold ? '불씨를 넣어 황금별로!' : '내 이름을 붙여요', fn: () => {
    const g = gold ? 1 : 0;
    if (gold) giveItem(P.person, null);
    HS.stars.push({ c: g ? '#ffcf33' : c, g }); if (HS.stars.length > 12) HS.stars.shift();
    Snd.fanfare(); P.cheerT = 1.5; PS.burst(P.pos.x, P.pos.y + 3, P.pos.z, 80, [g ? '#ffcf33' : c, '#ffffff'], 7);
    hvStar(g ? 4 : 1, g ? `🌟 도깨비 불씨로 황금별을 만들었어요! 밤하늘에서 제일 반짝여요 ⭐ +4` : `⭐ ${myName()}의 ${n}이 생겼어요! 밤이 되면 마을 하늘에서 반짝여요 ⭐ +1`);
  } }));
  sheet(gold ? '🔥 불씨를 넣어 황금별을 만들어요!' : `⭐ 별 공장 (내 별 ${HS.stars.length}개)`, opts);
}
const WISHES = [['teddy', '🧸', '곰인형 친구'], ['balloon', '🎈', '풍선'], ['cone', '🍦', '아이스크림'], ['cookie', '🍪', '쿠키'], ['book', '📖', '동화책']];
function postMenu() {
  if (HS.wish && HS.wish.d === hvDay()) { toast(`💌 오늘 소원은 벌써 보냈어요! 내일 마을에서 답장을 받아요`); return; }
  sheet('💌 어떤 소원을 보낼까요?', WISHES.map(([k, ic, n]) => ({ icon: ic, label: n, sub: '구름 편지로 날려요', fn: () => {
    HS.wish = { d: hvDay(), k }; store(); Snd.harvest(); P.cheerT = 1.2;
    PS.burst(P.pos.x, P.pos.y + 2, P.pos.z, 40, ['#ffffff', '#ffd1ec'], 4);
    toast(`💌 "${n} 갖고 싶어요" 소원 편지를 보냈어요! 내일 마을에 가면 답장이 와요`);
  } })));
}
function wxFactoryMenu() {
  const opt = (k, ic, n, sub) => ({ icon: ic, label: n, sub, fn: () => { HS.skyWx = k; store(); Snd.hero(); PS.burst(P.pos.x, P.pos.y + 3, P.pos.z, 50, ['#ffffff', '#7fd4ff', '#ffe066'], 5); toast(`${ic} ${n} 기계를 켰어요! 마을로 돌아가면 이 날씨가 내려요`); } });
  sheet('🌦️ 날씨 공장 견학', [
    opt('rain', '🌧️', '비 구름 짜기', '보슬보슬 비'), opt('snow', '❄️', '눈송이 틀 찍기', '펑펑 눈'), opt('bow', '🌈', '무지개 칠하기', '일곱 빛깔'), opt('fire', '🎆', '번개 전구 켜기', '밤하늘 불꽃놀이'),
    { icon: '❄️', label: '눈송이 받기', sub: '불꽃 나라 도깨비에게 가져가요', fn: () => { takeItem('snowflake'); toast('❄️ 하늘 눈송이를 받았어요! 불꽃 나라 요리 대회에 가져가 봐요'); } },
  ]);
}
function stairChest() {
  const W = XW.heaven;
  if (HS.stairDay === hvDay()) { toast('🎁 오늘 착한 일 선물은 벌써 받았어요! 내일 또 와요'); return; }
  HS.stairDay = hvDay(); const n = 2 + Math.floor(W.stairTop.steps / 2);
  Snd.fanfare(); P.cheerT = 2; PS.burst(P.pos.x, P.pos.y + 1.5, P.pos.z, 90, ['#ffcf33', '#ffffff', '#ff8fc8'], 6);
  hvStar(n, `😇 착한 일 구름 계단 꼭대기! ⭐ +${n} (마을에서 도울수록 계단이 높아져요)`);
}
function slideStart(path, msg) {
  HV.slide = { path, i: 0 }; P.mode = 'hslide'; P.vel.set(0, 0, 0); uiKey = ''; Snd.boing(); if (msg) say(P, msg, 1.6);
}
function heavenInteract() {
  const W = XW.heaven, O = W.O, near = (x, z, r) => Math.hypot(P.pos.x - x, P.pos.z - z) < r;
  if (near(W.gate.x, W.gate.z, 5)) return { type: 'xw', icon: '🌈', label: '무지개 문', fn: () => landGateMenu('heaven') };
  if (near(W.starF.x, W.starF.z, 3)) return { type: 'xw', icon: '⭐', label: '별 만들기', fn: starMenu };
  if (near(W.post.x, W.post.z, 3)) return { type: 'xw', icon: '💌', label: '소원 보내기', fn: postMenu };
  if (near(W.wxF.x, W.wxF.z, 3.4)) return { type: 'xw', icon: '🌦️', label: '날씨 공장', fn: wxFactoryMenu };
  if (near(W.slideTop.x, W.slideTop.z, 3.2) && Math.abs(P.pos.y - W.slideTop.y) < 3) return { type: 'xw', icon: '🌈', label: '미끄럼틀 타기', fn: () => slideStart(W.slide, '무지개 미끄럼틀 슝~! 🌈') };
  const st = W.stairTop; if (near(O.x + st.x, O.z + st.z, 2.6) && Math.abs(P.pos.y - (O.y + st.y)) < 2.5) return { type: 'xw', icon: '😇', label: '착한 일 선물', fn: stairChest };
  for (const s of W.sheep) { const wp = s.m.position.clone().add(O); if (wp.distanceTo(P.pos) < 2.2) return { type: 'xw', icon: '✂️', label: s.small > 0 ? '쓰다듬기' : '털 깎기', fn: () => {
    if (s.small > 0) { say({ pos: wp.clone().setY(wp.y + 1.6) }, '메에~ 💗', 1.4); Snd.tone(500, 0.3, 'sine', 0.08, 420); return; }
    s.small = 25; takeItem('cotton'); Snd.tone(500, 0.3, 'sine', 0.08, 420); PS.burst(wp.x, wp.y + 1, wp.z, 40, ['#ffffff', '#ffd1ec'], 4);
    if (!HS.sheared.includes(s.i)) { HS.sheared.push(s.i); hvStar(1, HS.sheared.length >= 5 ? '🐑 구름 양 털을 모두 깎았어요! 솜사탕 부자! ⭐ +1' : `🍭 구름 양 털로 솜사탕을 만들었어요! ⭐ +1`); }
  } }; }
  return null;
}
function heavenTick(dt) {
  const W = XW.heaven, O = W.O;
  // 통통 구름
  if (P.mode === 'walk' && P.onGround) for (const p of W.plats) if (p.bounce && Math.abs(P.pos.y - p.top) < 0.06 && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < p.r) { P.vel.y = 10.5; P.onGround = false; Snd.boing(); PS.burst(P.pos.x, P.pos.y, P.pos.z, 10, ['#ffffff', '#ffd1ec'], 2); }
  // 날개: 천천히 내려와요
  if (P.mode === 'walk' && !P.onGround && P.vel.y < -3.2) P.vel.y = -3.2;
  for (const o of W.orbs) {
    if (o.got) continue;
    o.m.position.y += Math.sin(time * 2 + o.i) * 0.01;
    if (o.m.position.clone().add(O).distanceTo(P.pos) < 1.8) {
      o.got = true; o.m.visible = false; HS.orbs.push(o.i); store(); Snd.harvest(); PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 30, [o.c, '#ffffff'], 3);
      if (HS.orbs.length >= 7) { W.bridge.visible = true; Snd.fanfare(); flash(); hvStar(5, '🌈 무지개 구슬 7개! 무지개 다리가 생겼어요! 다리를 건너 무지개 섬으로 ⭐ +5'); }
      else toast(`🔮 무지개 구슬 ${HS.orbs.length}/7`);
    }
  }
  if (W.bridge.visible && !HS.isle && Math.hypot(P.pos.x - W.island.x, P.pos.z - W.island.z) < 5) { HS.isle = 1; takeItem('rainbowpaint'); hvStar(3, '🏝️ 무지개 섬 도착! 무지개 물감을 받았어요 ⭐ +3'); }
  // 무지개 다리 위를 걸을 수 있게
  if (W.bridge.visible && P.mode === 'walk') {
    const lx = P.pos.x - O.x, lz = P.pos.z - O.z, t = (lx + 10) / 70;
    if (t > 0 && t < 1 && Math.abs(lz - (60 + t * 20)) < 2.2) { const by = O.y + XH.heaven(lx, lz) + Math.sin(t * Math.PI) * 14 + 0.25; if (P.pos.y <= by + 0.3 && P.pos.y > by - 1.5) { P.pos.y = by; P.vel.y = Math.max(0, P.vel.y); P.onGround = true; } }
  }
  for (const s of W.sheep) {
    s.a += dt * s.sp; if (s.small > 0) s.small -= dt;
    const x = W.ranch.x - O.x + Math.cos(s.a) * s.r, z = W.ranch.z - O.z + Math.sin(s.a) * s.r;
    s.m.position.set(x, XH.heaven(x, z) + Math.abs(Math.sin(time * 6 + s.i)) * 0.12, z); s.m.rotation.y = -s.a;
    s.m.scale.setScalar(s.small > 0 ? 0.65 : 1.15);
  }
  if (Math.random() < dt * 6) PS.emit(W.wxF.x + 1.5, O.y + XH.heaven(-2, -36) + 10, W.wxF.z - 5, rand(-0.5, 0.5), 2, rand(-0.5, 0.5), 2, '#ffffff');
  if (Math.random() < dt * 5) PS.emit(P.pos.x + rand(-14, 14), P.pos.y + rand(1, 8), P.pos.z + rand(-14, 14), 0, 0.4, 0, 2, pick(['#fff2a8', '#ffffff', '#ffd1ec']));
}

// ---------- 🌋 도깨비 불꽃 나라 ----------
const GOBLIN_LOOK = [['#ff8a7a', '빨강이'], ['#7ab8ff', '파랑이'], ['#8fe08a', '초록이'], ['#ffc06b', '노랑이']];
function makeGoblin(skin, name) {
  const p = makePerson(Object.assign(randomPersonOpts(), { skin, hair: 'short', hairColor: '#3b2a20', shirt: '#ffd23f', shirt2: '#2d3436', pattern: 'stripe', pants: '#c0834a', outfit: 'tee', glasses: 'none', mouth: 'grin' }));
  for (const s of [-1, 1]) { const h = new THREE.Mesh(G.cone, mat('#fff3d6')); h.scale.set(0.12, 0.26, 0.12); h.position.set(s * 0.14, 0.34, 0); h.rotation.z = -s * 0.25; p.head.add(h); }
  const club = new THREE.Mesh(G.cyl, mat('#c0834a')); club.scale.set(0.12, 0.7, 0.12); club.position.set(0, -0.3, 0.1); club.rotation.x = 1.2; p.handR.add(club);
  for (let k = 0; k < 4; k++) { const sp = new THREE.Mesh(G.cone, mat('#fff3d6')); sp.scale.set(0.05, 0.08, 0.05); sp.position.set(Math.cos(k * 1.6) * 0.07, -0.5 + k * 0.08, 0.1 + Math.sin(k * 1.6) * 0.07); club.add(sp); }
  return p;
}
function buildFire() {
  const W = XW.fire, O = W.O, g = W.group = new THREE.Group(); g.position.copy(O); g.visible = false; scene.add(g);
  const F = XH.fire;
  makeTerrain(g, 460, 115, F, (c, x, z, h) => { const d = Math.hypot(x, z); if (d > RIVER.r0 - 0.5 && d < RIVER.r1 + 0.5) c.set('#3a2a2a'); else c.set(h > 6 ? '#6b3a2a' : Math.sin(x * 0.1) * Math.cos(z * 0.1) > 0.4 ? '#8a4a2a' : '#7a3f26').offsetHSL(0, 0, h * 0.004); });
  // 용암 강 (빛나요)
  const lava = new THREE.Mesh(new THREE.RingGeometry(RIVER.r0 - 0.2, RIVER.r1 + 0.2, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff6a1f' })); lava.position.y = -0.8; g.add(lava); W.lava = lava;
  const lava2 = new THREE.Mesh(new THREE.RingGeometry(RIVER.r0 + 2, RIVER.r1 - 2, 72).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.6 })); lava2.position.y = -0.75; g.add(lava2);
  const b = new Batch(), gl = new Batch(), r = srand(81);
  // 다리 4개
  for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) { const cx = Math.cos(a) * 50, cz = Math.sin(a) * 50; b.add(G.box, M(cx, 0.05, cz, 4, 0.4, 11, -a + Math.PI / 2), C('#8a8f9c')); for (const s of [-1.8, 1.8]) b.add(G.box, M(cx + Math.cos(a + Math.PI / 2) * s, 0.7, cz + Math.sin(a + Math.PI / 2) * s, 0.25, 0.9, 11, -a + Math.PI / 2), C('#6b6f78')); }
  W.bridges = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];
  // 큰 화산
  gl.add(G.cyl, M(0, F(0, -95) + 0.2, -95, 10, 0.4, 10), C('#ffb020'));
  // 온천
  const px = 24, pz = 14, py = F(px, pz);
  b.add(G.cyl, M(px, py + 0.25, pz, 13.6, 0.5, 13.6), C('#8a8f9c'));
  const pool = new THREE.Mesh(new THREE.CircleGeometry(6.2, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#7fd4ff', roughness: 0.1, transparent: true, opacity: 0.85 })); pool.position.set(px, py + 0.52, pz); g.add(pool);
  W.pool = { x: O.x + px, z: O.z + pz, y: O.y + py, r: 6 };
  const ps = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.4), signMat('♨️ 도깨비 온천', '#e8384f', '#ffffff')); ps.position.set(px, py + 2.4, pz - 7.2); g.add(ps);
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; b.add(G.sph, M(px + Math.cos(a) * 7.2, py + 0.6, pz + Math.sin(a) * 7.2, 1.4, 1.0, 1.4), C('#6b6f78')); }
  // 요리 대회 (용암 냄비)
  const kx = -22, kz = 12, ky = F(kx, kz);
  b.add(G.cyl, M(kx, ky + 0.6, kz, 3.2, 1.2, 3.2), C('#2d3440')); gl.add(G.cyl, M(kx, ky + 1.22, kz, 2.8, 0.05, 2.8), C('#ff4f2a'));
  for (const s of [-1, 1]) b.add(G.box, M(kx + s * 1.8, ky + 1.1, kz, 0.4, 0.2, 0.4), C('#2d3440'));
  b.add(G.box, M(kx + 4, ky + 0.5, kz, 3, 1, 1.4), C('#c0834a'));
  const cs = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.6), signMat('🌶️ 매운 요리 대회', '#ff4f2a', '#fff6d6')); cs.position.set(kx, ky + 3.2, kz - 1.6); g.add(cs);
  W.pot = { x: O.x + kx, z: O.z + kz, y: O.y + ky };
  // 대장간
  const ax = -26, az = -18, ay = F(ax, az);
  b.add(G.box, M(ax, ay + 2, az - 2, 7, 4, 3), C('#5b4a3f')); b.add(G.box, M(ax, ay + 4.2, az - 2, 7.6, 0.4, 3.6), C('#3b2a20'));
  gl.add(G.box, M(ax + 2, ay + 1, az - 0.45, 1.6, 1.2, 0.05), C('#ff7a1f'));
  b.add(G.box, M(ax, ay + 0.5, az + 1.4, 1.2, 1, 0.8), C('#2d3440')); b.add(G.box, M(ax, ay + 1.1, az + 1.4, 1.6, 0.25, 0.7), C('#4a4f5c'));
  xwCol(O, ax - 3.5, ax + 3.5, az - 3.5, az - 0.5, ay + 4);
  const fs = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.4), signMat('🔨 불꽃 대장간', '#3b2a20', '#ffcf33')); fs.position.set(ax, ay + 4.8, az - 0.3); g.add(fs);
  W.forge = { x: O.x + ax, z: O.z + az + 1.4, y: O.y + ay };
  // 아기 불꽃 용 알 둥지 (화산 앞)
  const nx = 8, nz = -48, ny = F(nx, nz);
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28; b.add(G.ball, M(nx + Math.cos(a) * 1.3, ny + 0.3, nz + Math.sin(a) * 1.3, 0.6, 0.4, 0.6), C('#8a5a1a')); }
  const egg = new THREE.Mesh(G.ball, mat('#ff8a3d', { emissive: '#ff3a1f', emissiveIntensity: 0.4 })); egg.scale.set(0.9, 1.15, 0.9); egg.position.set(nx, ny + 0.7, nz); g.add(egg);
  W.nest = { x: O.x + nx, z: O.z + nz, y: O.y + ny, egg };
  egg.visible = !HS.dragon;
  // 용암 서핑 선착장
  const dx = -30, dz = 30, dy = F(dx, dz);
  b.add(G.box, M(dx, dy + 0.15, dz + 1, 5, 0.3, 4), C('#8a5a1a')); for (const s of [-1, 1]) b.add(G.box, M(dx + s * 1.2, dy + 0.35, dz + 1, 0.8, 0.12, 2.2), C('#4a4f5c'));
  const ss = new THREE.Mesh(new THREE.PlaneGeometry(4, 1.4), signMat('🏄 용암 서핑', '#ff6a1f', '#ffffff')); ss.position.set(dx, dy + 2.2, dz + 3); g.add(ss);
  W.dock = { x: O.x + dx, z: O.z + dz };
  // 화산 미끄럼틀 (화산 위에서 빙글빙글)
  const vtop = new THREE.Vector3(0, F(0, -95) + 1, -86), path = [];
  for (let i = 0; i <= 70; i++) { const t = i / 70, a = -Math.PI / 2 + t * Math.PI * 3, rr = 9 + t * 22, x = Math.cos(a) * rr, z = -95 + Math.sin(a) * rr; path.push(new THREE.Vector3(x, Math.max(F(x, z), 0) + 0.4 + (1 - t) * 0.5, z)); }
  path[0].copy(vtop);
  for (let i = 0; i < 70; i++) { const a = path[i], q = path[i + 1], len = a.distanceTo(q), h = Math.atan2(q.x - a.x, q.z - a.z), p = Math.asin(clamp((a.y - q.y) / len, -1, 1)); b.add(G.box, M((a.x + q.x) / 2, (a.y + q.y) / 2 - 0.15, (a.z + q.z) / 2, 2.2, 0.2, len + 0.1, h, p), C(i % 2 ? '#ffb020' : '#ff6a1f')); }
  W.vslide = path.map(v => v.clone().add(O)); W.vbase = path[70].clone().add(O);
  // 장난꾸러기 보물 동굴
  const tx = 34, tz = -22, ty = F(tx, tz);
  b.add(G.sph, M(tx, ty + 2, tz, 8, 6, 6), C('#5b4a3f')); b.add(G.cyl, M(tx, ty + 1.4, tz + 2.8, 3, 2.8, 0.4, 0, Math.PI / 2), C('#1b1410'));
  const ts = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.6), signMat('😜 장난꾸러기 동굴', '#7a5cff', '#ffffff')); ts.position.set(tx, ty + 4.8, tz + 3.1); g.add(ts);
  W.cave = { x: O.x + tx, z: O.z + tz + 3.6 };
  // 무지개 문
  ['#ff4f4f', '#ff9f43', '#ffe066', '#5fd36b', '#4fa8ff', '#5b5bd6', '#a66bff'].forEach((c, k) => { for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16, rr = 6 - k * 0.45; b.add(G.box, M(Math.cos(a) * rr, F(0, 36) + Math.sin(a) * rr, 36, 0.6, 0.6, 0.6), C(c)); } });
  W.gate = { x: O.x, z: O.z + 36 };
  // 바위와 불꽃 나무
  W.rocks = [];
  for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = 12 + r() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.hypot(x - px, z - pz) < 9 || Math.hypot(x - kx, z - kz) < 6 || Math.hypot(x - ax, z - az) < 6 || Math.abs(x) < 4) continue; b.add(G.sph, M(x, F(x, z) + 0.6, z, 1.6 + r(), 1.2 + r(), 1.6 + r()), C(pick(['#5b4a3f', '#6b594c', '#4a3a30']))); if (W.rocks.length < 10) W.rocks.push({ x: O.x + x, z: O.z + z }); }
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 62 + r() * 120, x = Math.cos(a) * d, z = Math.sin(a) * d; treeRound(b, x, F(x, z), z, 1 + r(), pick(['#ff6a1f', '#ffb020', '#e8384f'])); }
  g.add(new THREE.Mesh(b.build(), solidMat)); g.add(new THREE.Mesh(gl.build(), glowMat));
  // 꼬마 도깨비들
  W.goblins = GOBLIN_LOOK.map(([skin, name], i) => {
    const p = makeGoblin(skin, name), home = [[-8, 18], [10, 20], [-14, -4], [14, -2]][i];
    p.g.position.set(home[0], F(home[0], home[1]), home[1]); g.add(p.g);
    return { i, name, p, home, pos: new THREE.Vector3(), tx: home[0], tz: home[1], wait: rand(1, 3), said: 0, hide: null, act: 0 };
  });
}
function goblinNear() {
  const W = XW.fire; let best = null, bd = 2.8;
  for (const gb of W.goblins) { const d = gb.pos.distanceTo(P.pos); if (d < bd) { bd = d; best = gb; } }
  return best;
}
function goblinMenu(gb) {
  const W = XW.fire;
  if (gb.hide) { gb.hide = null; Snd.fanfare(); P.cheerT = 1.5; say(gb, '앗! 들켰다! 너 정말 잘 찾는다 😆', 2.4); hvStar(2, `🙈 ${gb.name}를 찾았어요! ⭐ +2`); return; }
  if (HS.goldDay !== hvDay()) { HS.goldDay = hvDay(); HS.goldN = 0; }
  sheet(`👹 꼬마 도깨비 ${gb.name}랑 놀기`, [
    { icon: '🪄', label: '금 나와라 뚝딱!', sub: `오늘 ${5 - HS.goldN}번 남았어요`, fn: () => {
      if (HS.goldN >= 5) { say(gb, '오늘은 방망이가 졸려 💤 내일 또 해!', 2.2); return; }
      HS.goldN++; gb.act = 1.2; Snd.tone(300, 0.15, 'square', 0.1); Snd.tone(200, 0.15, 'square', 0.1, 0, 0.18);
      setTimeout(() => { Snd.fanfare(); PS.burst(gb.pos.x, gb.pos.y + 1, gb.pos.z, 70, ['#ffcf33', '#fff2a8', '#ffffff'], 6); say(gb, pick(['금 나와라 뚝딱! 💰', '은 나와라 뚝딱! ✨', '보물 나와라 뚝딱! 💎']), 2); hvStar(1, '💰 반짝반짝 보물이 튀어나왔어요! ⭐ +1'); }, 700);
    } },
    { icon: '🤼', label: '씨름 한판', sub: '누가 더 셀까?', fn: () => {
      gb.act = 2.2; P.cheerT = 0; Snd.tone(180, 0.6, 'sawtooth', 0.06, 120); say(P, '으라차차~! 💪', 1.6); say(gb, '끄응… 끄응…', 1.6);
      setTimeout(() => { const win = Math.random() < 0.7; if (win) { Snd.fanfare(); P.cheerT = 2; say(gb, '와! 네가 이겼어! 힘이 세다 😲', 2.4); hvStar(1, '🤼 씨름에서 이겼어요! ⭐ +1'); } else { Snd.bump(); say(gb, '헤헤 내가 이겼다! 다시 해 볼래? 😜', 2.4); } }, 2000);
    } },
    { icon: '🙈', label: '숨바꼭질', sub: '도깨비가 숨어요', fn: () => {
      const rk = pick(W.rocks); gb.hide = rk; gb.p.g.position.set(rk.x - W.O.x + 1.6, XH.fire(rk.x - W.O.x + 1.6, rk.z - W.O.z), rk.z - W.O.z); Snd.boing();
      toast(`🙈 ${gb.name}가 바위 뒤에 숨었어요! 찾아서 말을 걸어요`);
    } },
    { icon: '😜', label: '장난치기', sub: `장난 ${HS.prank}번 · 5번이면 동굴이 열려요`, fn: () => {
      HS.prank++; store(); gb.act = 1.6; Snd.tone(800, 0.1, 'square', 0.08, 1200); Snd.tone(600, 0.1, 'square', 0.08, 300, 0.12);
      say(gb, pick(['깔깔깔! 간지러워~ 😂', '메롱~ 😜', '히히 나도 장난칠 거야!']), 2); P.cheerT = 1;
      if (HS.prank === 5) setTimeout(() => toast('😜 장난을 5번 쳤어요! 장난꾸러기 동굴이 열렸어요!'), 800);
    } },
  ]);
}
function fireCookMenu() {
  const lv = (n, ic) => ({ icon: ic, label: `매운맛 ${n}단계`, sub: ['살짝 매콤', '후끈후끈', '불꽃 폭발!'][n - 1], fn: () => {
    const W = XW.fire, judge = W.goblins[0];
    Snd.tone(150, 1, 'sawtooth', 0.05, 90); say(P, '보글보글~ 🍳', 1.4);
    for (let i = 0; i < 30; i++) PS.emit(W.pot.x + rand(-1, 1), W.pot.y + 1.4, W.pot.z + rand(-1, 1), 0, rand(1, 3), 0, 1, pick(['#ff4f2a', '#ffb020', '#ffffff']));
    setTimeout(() => {
      judge.act = 1.4; say(judge, n === 3 ? '흐아아~ 불이야!! 🔥🔥🔥' : n === 2 ? '후끈후끈! 맛있다 🥵' : '음~ 냠냠! 최고야 😋', 2.6);
      for (let i = 0; i < 25 * n; i++) PS.emit(judge.pos.x, judge.pos.y + 1.5, judge.pos.z, Math.sin(judge.p.g.rotation.y) * 6 + rand(-1, 1), rand(-0.5, 1.5), Math.cos(judge.p.g.rotation.y) * 6 + rand(-1, 1), 0.8, pick(['#ff4f2a', '#ffb020', '#ffd23f']));
      Snd.fanfare(); takeItem('tteok'); hvStar(n, `🌶️ 매운맛 ${n}단계 떡볶이 완성! 도깨비 심사위원 합격! ⭐ +${n}`);
    }, 1500);
  } });
  const opts = [lv(1, '🌶️'), lv(2, '🌶️'), lv(3, '🔥')];
  if (holding('snowflake')) opts.unshift({ icon: '🍧', label: '눈꽃 빙수 만들기', sub: '하늘 눈송이로 시원하게!', fn: () => {
    giveItem(P.person, null); Snd.fanfare(); P.cheerT = 2; const judge = XW.fire.goblins[0];
    setTimeout(() => { takeItem('bingsu'); say(judge, '우와 시원해~! 불꽃 나라에서 빙수라니! 🍧', 2.6); hvStar(4, '🍧 하늘 눈송이로 눈꽃 빙수를 만들었어요! ⭐ +4'); }, 900);
  } });
  sheet('🌶️ 도깨비 요리 대회', opts);
}
function forgeMenu() {
  const mk = (k, ic, n) => ({ icon: ic, label: n, sub: '땅! 땅! 망치질', fn: () => {
    let c = 0; const iv = setInterval(() => { Snd.tone(1200, 0.08, 'square', 0.08, 600); PS.burst(XW.fire.forge.x, XW.fire.forge.y + 1.3, XW.fire.forge.z, 14, ['#ffd23f', '#ff6a1f', '#ffffff'], 4); if (++c >= 4) { clearInterval(iv); takeItem(k); Snd.fanfare(); hvStar(1, `${ic} ${n} 완성! 멋지다! ⭐ +1`); } }, 330);
    P.cheerT = 1.4;
  } });
  sheet('🔨 불꽃 대장간', [mk('crown', '👑', '반짝 왕관'), mk('shield', '🛡️', '불꽃 방패'), mk('hammer', '🔨', '도깨비 방망이'),
    { icon: '🔥', label: '불씨 받기', sub: '하늘 나라 별 공장에 가져가요', fn: () => { takeItem('ember'); toast('🔥 도깨비 불씨를 받았어요! 하늘 나라 별 공장에서 황금별을 만들어요'); } }]);
}
function eggWarm() {
  HS.dragonHeat++; store();
  const W = XW.fire, e = W.nest.egg;
  Snd.tone(300 + HS.dragonHeat * 120, 0.3, 'sine', 0.1); PS.burst(W.nest.x, W.nest.y + 1, W.nest.z, 20, ['#ff6a1f', '#ffd23f'], 3);
  if (HS.dragonHeat >= 3) {
    HS.dragon = 1; store(); e.visible = false; Snd.fanfare(); flash(); P.cheerT = 2;
    PS.burst(W.nest.x, W.nest.y + 1, W.nest.z, 90, ['#ff6a1f', '#ffd23f', '#ffffff'], 6);
    hvStar(5, '🐲 알에서 아기 불꽃 용이 태어났어요! 어디든 따라다녀요 ⭐ +5');
  } else toast(`🔥 알이 따뜻해져요… (${HS.dragonHeat}/3) 흔들흔들!`);
}
function caveChest() {
  if (HS.prank < 5) { toast(`😜 장난을 ${5 - HS.prank}번 더 치면 문이 열려요! 꼬마 도깨비에게 장난쳐 봐요`); return; }
  if (HS.caveDay === hvDay()) { toast('😜 오늘 동굴 보물은 벌써 받았어요!'); return; }
  HS.caveDay = hvDay(); Snd.fanfare(); P.cheerT = 2; PS.burst(P.pos.x, P.pos.y + 1.5, P.pos.z, 90, ['#b98cff', '#ffcf33', '#ffffff'], 6);
  hvStar(5, '😜 장난꾸러기 동굴 보물! 도깨비들이 깔깔 웃어요 ⭐ +5');
}
function surfStart() {
  const W = XW.fire, a0 = Math.atan2(W.dock.z - W.O.z, W.dock.x - W.O.x);
  HV.surf = { a0, a: a0, off: 0, coins: Array.from({ length: 10 }, (_, i) => ({ a: a0 + (i + 1) * 0.55, off: pick([-2.2, 0, 2.2]), got: false, m: null })), got: 0 };
  for (const c of HV.surf.coins) { const m = new THREE.Mesh(G.ball, new THREE.MeshBasicMaterial({ color: '#ffd23f' })); m.scale.setScalar(0.9); W.group.add(m); c.m = m; }
  P.mode = 'lsurf'; P.vel.set(0, 0, 0); uiKey = '';
  if (!HV.board) { HV.board = new THREE.Mesh(G.box, mat('#3d9bff')); HV.board.scale.set(0.8, 0.12, 2.2); scene.add(HV.board); }
  HV.board.visible = true; Snd.boing(); toast('🏄 용암 서핑! 조이스틱으로 좌우로 움직여 금화를 모아요');
}
function surfTick(dt) {
  const S = HV.surf, W = XW.fire, O = W.O; if (!S) return;
  const inp = moveInput();
  S.a += dt * 0.42; S.off = clamp(S.off + inp.x * dt * 6, -3, 3);
  const rr = (RIVER.r0 + RIVER.r1) / 2 + S.off, x = O.x + Math.cos(S.a) * rr, z = O.z + Math.sin(S.a) * rr, y = O.y - 0.55 + Math.sin(time * 5) * 0.08;
  P.pos.set(x, y + 0.15, z); P.heading = Math.atan2(-Math.sin(S.a), Math.cos(S.a));
  const p = P.person; p.g.position.copy(P.pos); p.g.rotation.set(0, P.heading, Math.sin(time * 3) * 0.06 - inp.x * 0.15);
  pose(p, 'walk', 0.2, time); p.armL.rotation.z = 1.2; p.armR.rotation.z = -1.2;
  HV.board.position.set(x, y, z); HV.board.rotation.set(0, P.heading, 0);
  cam.yaw = angDamp(cam.yaw, P.heading + Math.PI, 3, dt);
  if (Math.random() < 0.6) PS.emit(x + rand(-0.5, 0.5), y + 0.2, z + rand(-0.5, 0.5), rand(-1, 1), rand(1, 3), rand(-1, 1), 0.6, pick(['#ff6a1f', '#ffd23f']));
  for (const c of S.coins) {
    if (c.got) continue;
    const cr = (RIVER.r0 + RIVER.r1) / 2 + c.off; c.m.position.set(Math.cos(c.a) * cr, 0.6 + Math.sin(time * 3 + c.a) * 0.2, Math.sin(c.a) * cr);
    if (c.m.position.clone().add(O).distanceTo(P.pos) < 1.8) { c.got = true; c.m.visible = false; S.got++; Snd.harvest(); PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 16, ['#ffd23f', '#ffffff'], 3); }
  }
  if (S.a - S.a0 >= Math.PI * 2) {
    for (const c of S.coins) W.group.remove(c.m);
    HV.surf = null; HV.board.visible = false; P.mode = 'walk'; uiKey = '';
    P.pos.set(W.dock.x, xwGround('fire', W.dock.x, W.dock.z + 2) + 0.3, W.dock.z + 2); P.vel.set(0, 0, 0); P.onGround = true; p.g.rotation.set(0, P.heading, 0);
    hvStar(Math.max(1, Math.ceil(S.got / 3)), `🏄 서핑 한 바퀴 완주! 금화 ${S.got}/10 ⭐ +${Math.max(1, Math.ceil(S.got / 3))}`); Snd.fanfare();
  }
}
function fireInteract() {
  const W = XW.fire, near = (x, z, r) => Math.hypot(P.pos.x - x, P.pos.z - z) < r;
  if (near(W.gate.x, W.gate.z, 5)) return { type: 'xw', icon: '🌈', label: '무지개 문', fn: () => landGateMenu('fire') };
  const gb = goblinNear(); if (gb) return { type: 'xw', icon: '👹', label: gb.hide ? `${gb.name} 찾았다!` : `${gb.name}랑 놀기`, fn: () => goblinMenu(gb) };
  if (near(W.pot.x, W.pot.z, 3.4)) return { type: 'xw', icon: '🌶️', label: '요리 대회', fn: fireCookMenu };
  if (near(W.forge.x, W.forge.z, 2.8)) return { type: 'xw', icon: '🔨', label: '대장간', fn: forgeMenu };
  if (near(W.dock.x, W.dock.z, 3.2)) return { type: 'xw', icon: '🏄', label: '용암 서핑', fn: surfStart };
  if (near(W.vbase.x, W.vbase.z, 3.4)) return { type: 'xw', icon: '🌋', label: '화산 미끄럼틀', fn: () => { travelUp(); } };
  if (!HS.dragon && near(W.nest.x, W.nest.z, 3)) return { type: 'xw', icon: '🔥', label: '알 데우기', fn: eggWarm };
  if (near(W.cave.x, W.cave.z, 3)) return { type: 'xw', icon: '😜', label: '동굴 보물', fn: caveChest };
  if (near(W.pool.x, W.pool.z, W.pool.r + 1.5) && !HV.inPool) return { type: 'xw', icon: '🥚', label: '온천 계란', fn: () => { takeItem('egg'); say(P, '따끈따끈 온천 계란! 🥚', 1.8); } };
  return null;
}
// 화산 꼭대기로 휭~ 올라갔다가 미끄럼틀로 슝!
function travelUp() {
  const W = XW.fire; Snd.tone(300, 0.8, 'sine', 0.08, 1200); PS.burst(P.pos.x, P.pos.y, P.pos.z, 40, ['#ff6a1f', '#ffd23f'], 6);
  P.pos.copy(W.vslide[0]); P.vel.set(0, 0, 0);
  slideStart(W.vslide, '화산 꼭대기다! 미끄럼틀 슝~ 🌋');
}
function fireTick(dt) {
  const W = XW.fire, O = W.O;
  W.lava.material.color.setHSL(0.05 + Math.sin(time * 1.5) * 0.015, 1, 0.55);
  // 용암에 발이 닿으면 앗 뜨거! 하고 통 튀어요 (다리 위는 괜찮아요)
  if (P.mode === 'walk' && P.onGround) {
    const lx = P.pos.x - O.x, lz = P.pos.z - O.z, d = Math.hypot(lx, lz);
    const onBridge = W.bridges.some(a => { const ax = Math.cos(a), az = Math.sin(a), along = lx * ax + lz * az, cross = -lx * az + lz * ax; return along > 44 && along < 56 && Math.abs(cross) < 2.2; });
    if (onBridge) { P.pos.y = Math.max(P.pos.y, O.y + 0.25); }
    else if (d > RIVER.r0 && d < RIVER.r1) { const out = d < (RIVER.r0 + RIVER.r1) / 2 ? -1 : 1; P.vel.set(lx / d * out * 6, 9, lz / d * out * 6); P.onGround = false; Snd.boing(); say(P, '앗 뜨거! 🔥 다리로 건너요!', 1.4); PS.burst(P.pos.x, P.pos.y, P.pos.z, 20, ['#ff6a1f', '#ffd23f'], 4); }
  }
  // 화산 연기와 불꽃
  if (Math.random() < dt * 10) PS.emit(O.x + rand(-4, 4), O.y + XH.fire(0, -95) + 2, O.z - 95 + rand(-4, 4), rand(-1, 1), rand(5, 10), rand(-1, 1), 3, pick(['#ff6a1f', '#ffd23f', '#8a8f99', '#6b6f78']));
  if (Math.random() < dt * 8) { const a = rand(0, 6.28), rr = rand(RIVER.r0, RIVER.r1); PS.emit(O.x + Math.cos(a) * rr, O.y - 0.4, O.z + Math.sin(a) * rr, 0, rand(1, 3), 0, 0.8, pick(['#ff6a1f', '#ffd23f'])); }
  // 온천: 들어가면 앉아서 따뜻~
  const inPool = P.mode === 'walk' && Math.hypot(P.pos.x - W.pool.x, P.pos.z - W.pool.z) < W.pool.r - 0.6;
  if (inPool && !HV.inPool) { say(P, '아~ 따뜻해 ♨️', 2); Snd.water(); if (!HS.pool) { HS.pool = 1; hvStar(1, '♨️ 도깨비 온천에 들어갔어요! 양머리 수건 쏙 ⭐ +1'); } }
  HV.inPool = inPool;
  if (!HV.towel) { const t = new THREE.Group(), b = new Batch(); b.add(G.ball, M(0, 0.22, 0, 0.62, 0.32, 0.62), C('#ffffff')); for (const s of [-1, 1]) b.add(G.ball, M(s * 0.3, 0.22, 0, 0.18, 0.18, 0.18), C('#ffffff')); t.add(new THREE.Mesh(b.build(), solidMat)); HV.towel = t; }
  if (inPool) { if (HV.towel.parent !== P.person.head) P.person.head.add(HV.towel); HV.towel.visible = true; P.person.g.position.y -= 0.55; if (P.moving < 0.1) pose(P.person, 'sit', 1, time); if (Math.random() < dt * 10) PS.emit(P.pos.x + rand(-1, 1), P.pos.y + 0.6, P.pos.z + rand(-1, 1), 0, 0.8, 0, 1.4, '#ffffff'); }
  else if (HV.towel) HV.towel.visible = false;
  if (Math.random() < dt * 8) PS.emit(W.pool.x + rand(-5, 5), W.pool.y + 0.6, W.pool.z + rand(-5, 5), 0, 0.7, 0, 1.8, '#ffffff');
  // 도깨비들
  for (const gb of W.goblins) {
    const p = gb.p, gpos = p.g.position;
    if (gb.hide) { pose(p, 'idle', 1, time); p.g.rotation.y = Math.atan2(P.pos.x - (gpos.x + O.x), P.pos.z - (gpos.z + O.z)); if (Math.random() < dt * 0.3) say(gb, '킥킥… 🙊', 1); }
    else if (gb.act > 0) { gb.act -= dt; pose(p, 'cheer', 1, time); p.g.rotation.y = Math.atan2(P.pos.x - (gpos.x + O.x), P.pos.z - (gpos.z + O.z)); p.armR.rotation.x = -1.6 + Math.sin(time * 14) * 0.8; }
    else {
      const dx = gb.tx - gpos.x, dz = gb.tz - gpos.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { pose(p, 'idle', 1, time); if ((gb.wait -= dt) <= 0) { gb.tx = gb.home[0] + rand(-5, 5); gb.tz = gb.home[1] + rand(-5, 5); gb.wait = rand(2, 5); } }
      else { gpos.x += dx / d * 1.6 * dt; gpos.z += dz / d * 1.6 * dt; p.g.rotation.y = Math.atan2(dx, dz); p.phase += dt * 7; pose(p, 'walk', 1, time); }
      gpos.y = XH.fire(gpos.x, gpos.z);
    }
    gb.pos.copy(gpos).add(O);
    if (!gb.hide && gb.pos.distanceTo(P.pos) < 4 && time - gb.said > 10) { gb.said = time; say(gb, pick([`안녕! 나는 ${gb.name}야 👹`, '같이 놀자! 금 나와라 뚝딱~', '히히 뿔 멋지지? 😆']), 2.4); Snd.tone(700, 0.1, 'square', 0.06, 1000); }
  }
  if (W.nest.egg.visible) { W.nest.egg.rotation.z = Math.sin(time * (2 + HS.dragonHeat * 3)) * (0.05 + HS.dragonHeat * 0.06); }
  if (Math.random() < dt * 4) PS.emit(P.pos.x + rand(-14, 14), P.pos.y + rand(0, 6), P.pos.z + rand(-14, 14), 0, 1, 0, 1.5, pick(['#ff6a1f', '#ffb020']));
}

// ---------- 🐲 아기 불꽃 용 (어디든 따라와요) ----------
function dragonBuild() {
  const b = new Batch(), R = C('#ff6a3d'), Y = C('#ffd23f');
  b.add(G.ball, M(0, 0.5, 0, 0.6, 0.6, 0.8), R); b.add(G.ball, M(0, 0.45, 0.1, 0.4, 0.4, 0.5), Y);
  b.add(G.ball, M(0, 0.95, 0.35, 0.55, 0.5, 0.55), R); b.add(G.ball, M(0, 0.88, 0.62, 0.3, 0.22, 0.25), R);
  for (const s of [-1, 1]) { b.add(G.ball, M(s * 0.14, 1.06, 0.55, 0.12, 0.14, 0.08), C('#ffffff')); b.add(G.ball, M(s * 0.15, 1.06, 0.6, 0.06, 0.08, 0.04), C('#1b1f2a')); b.add(G.cone, M(s * 0.14, 1.28, 0.3, 0.1, 0.22, 0.1), Y); }
  for (let k = 0; k < 3; k++) b.add(G.cone, M(0, 0.95 - k * 0.1, 0.05 - k * 0.25, 0.12, 0.2, 0.12, 0, -0.4), Y);
  b.add(G.cone, M(0, 0.35, -0.6, 0.25, 0.6, 0.25, 0, -Math.PI / 2 - 0.3), R);
  const g = new THREE.Group(), body = new THREE.Mesh(b.build(), solidMat); body.castShadow = true; g.add(body);
  const wb = new Batch(); wb.add(G.ball, M(0.3, 0, 0, 0.6, 0.06, 0.4), C('#ffb020')); const wgeo = wb.build();
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * 0.25, 0.7, 0); const m = new THREE.Mesh(wgeo, solidMat); m.scale.x = s; w.add(m); g.add(w); return w; });
  scene.add(g);
  HV.dragon = { g, wings, pos: g.position, heading: 0, t: 0, breathT: 0 };
}
function dragonTick(dt) {
  if (!HS.dragon) return;
  if (!HV.dragon) dragonBuild();
  const d = HV.dragon, hide = !playing || INT.active || ['drive', 'train', 'rocket', 'coaster', 'lsurf', 'elev', 'sled'].includes(P.mode) || (SPACE.mode && !onSurf());
  d.g.visible = !hide; if (hide) return;
  d.t += dt;
  const tx = P.pos.x + Math.sin(P.heading + 2.4) * 1.6, tz = P.pos.z + Math.cos(P.heading + 2.4) * 1.6, ty = P.pos.y + 2.2 + Math.sin(d.t * 2) * 0.3;
  if (d.pos.distanceTo(P.pos) > 30) d.pos.set(tx, ty, tz);
  d.pos.x = damp(d.pos.x, tx, 3, dt); d.pos.z = damp(d.pos.z, tz, 3, dt); d.pos.y = damp(d.pos.y, ty, 3, dt);
  d.heading = angDamp(d.heading, P.heading, 4, dt); d.g.rotation.y = d.heading;
  const fl = Math.sin(d.t * 12) * 0.7; d.wings[0].rotation.z = -fl; d.wings[1].rotation.z = fl;
  if (d.breathT > 0) { d.breathT -= dt; for (let i = 0; i < 4; i++) PS.emit(d.pos.x + Math.sin(d.heading) * 0.7, d.pos.y + 0.9, d.pos.z + Math.cos(d.heading) * 0.7, Math.sin(d.heading) * 6 + rand(-1, 1), rand(-1.5, 0.5), Math.cos(d.heading) * 6 + rand(-1, 1), 0.6, pick(['#ff6a1f', '#ffd23f', '#ff3a1f'])); }
  // 마을의 눈사람을 녹여요
  if (typeof WON !== 'undefined' && WON.snowmen.length && !SPACE.mode) {
    for (let i = WON.snowmen.length - 1; i >= 0; i--) { const m = WON.snowmen[i], o = m.userData.o; if (o && Math.hypot(o[0] - d.pos.x, o[2] - d.pos.z) < 3) { d.breathT = 1; WON.g.remove(m); WON.snowmen.splice(i, 1); PS.burst(o[0], o[1] + 1, o[2], 40, ['#bfe8ff', '#ffffff'], 4); say(d, '후~ 🔥 눈사람이 녹았다!', 1.8); } }
  }
  if (Math.random() < dt * 0.04) say(d, pick(['뀨우~ 🐲', '불꽃 뿜뿜!', '날 따라와~']), 1.4);
}
function dragonTownInteract() {
  if (!HS.dragon || !HV.dragon || !HV.dragon.g.visible || P.mode !== 'walk' || HV.dragon.pos.distanceTo(P.pos) > 5.5) return null;
  return { type: 'xw', icon: '🍠', label: '고구마 구워 줘', fn: () => { HV.dragon.breathT = 1.4; Snd.tone(150, 0.8, 'sawtooth', 0.06, 80); setTimeout(() => { takeItem('potato'); say(HV.dragon, '군고구마 완성! 🍠 호호 불어 먹어', 2); }, 1300); } };
}

// ---------- ⭐ 내가 만든 별이 밤하늘에서 반짝여요 ----------
function starsTick() {
  const show = playing && !SPACE.mode && !INT.active && world && SKY.n > 0.5 && HS.stars.length;
  while (HV.stars.length < HS.stars.length) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.spark, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); scene.add(s); HV.stars.push(s); }
  HV.stars.forEach((s, i) => {
    const st = HS.stars[i]; s.visible = !!show && !!st; if (!s.visible) return;
    const a = cam.yaw + Math.PI + (i - (HS.stars.length - 1) / 2) * 0.22, el = 0.32 + (i % 3) * 0.07;
    s.position.set(camera.position.x + Math.sin(a) * 500 * Math.cos(el), camera.position.y + 500 * Math.sin(el), camera.position.z + Math.cos(a) * 500 * Math.cos(el));
    s.material.color.set(st.c); s.scale.setScalar((st.g ? 46 : 28) * (1 + Math.sin(time * 3 + i) * 0.15));
  });
  if (show && !HV.starTold) { HV.starTold = true; toast(`🌟 밤하늘에 ${myName()}가 만든 별 ${HS.stars.length}개가 반짝여요!`); }
  if (!show) HV.starTold = false;
}

// ---------- 매 프레임 ----------
function hvTick(dt) {
  if (!world) return;
  if (SPACE.built) gateBuild();
  if (HV.gate) {
    const inSpace = SPACE.mode === 'space';
    HV.gate.visible = inSpace; HV.gate.rotation.y = cam.yaw;
    HV.discs.forEach((m, i) => { m.material.opacity = 0.6 + Math.sin(time * 3 + i) * 0.2; });
    if (inSpace && playing) {
      placeOver(HV.gateLbl, GATE_POS.x, GATE_POS.y + 60, GATE_POS.z, 1); HV.gateLbl.textContent = P.pos.y < GATE_POS.y - 80 ? '🌈 무지개 문 (위로 쭉! ⬆️)' : '🌈 무지개 문';
      if (HV.gateLbl.style.display === 'none') { HV.gateLbl.style.display = ''; HV.gateLbl.style.transform = `translate(${window.innerWidth / 2}px, ${window.innerHeight * 0.3}px) translate(-50%, -50%)`; }
      if (!HV.told) { HV.told = true; setTimeout(() => { if (SPACE.mode === 'space') toast('🌈 위로 계속 올라가면 무지개 문이 있어요! ⬆️ 버튼을 꾹~'); }, 4500); }
      HV.gateCD -= dt;
      if (HV.gateCD <= 0 && !sheetOpen && !SPACE.busy && P.pos.distanceTo(GATE_POS) < 60) { HV.gateCD = 6; P.vel.set(0, 0, 0); Snd.fanfare(); gateMenu(); }
    } else HV.gateLbl.style.display = 'none';
  }
  // 하늘 나라 날개
  if (!HV.wings && P.person) { const m = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6d6', emissiveIntensity: 0.3, roughness: 0.5 }); HV.wings = [1, -1].map(s => { const w = new THREE.Mesh(PG.wing, m); w.scale.set(1.1, 1.4, 0.14); w.position.set(s * 0.26, 0.2, -0.32); w.rotation.set(0, s * 0.5, s * 0.5); w.userData.s = s; P.person.b.add(w); return w; }); }
  const winged = SPACE.mode === 'heaven' && (P.mode === 'walk' || P.mode === 'hslide') && !(typeof WON !== 'undefined' && WON.animal);
  if (HV.wings) HV.wings.forEach(w => { w.visible = winged; if (winged) w.rotation.z = w.userData.s * (0.5 + (P.onGround ? Math.sin(time * 2) * 0.05 : Math.sin(time * 18) * 0.5)); });
  // 미끄럼틀
  if (P.mode === 'hslide' && HV.slide) {
    const S = HV.slide; S.i += dt * 22;
    const i = Math.min(S.path.length - 2, Math.floor(S.i)), t = S.i - i, a = S.path[i], q = S.path[i + 1];
    P.pos.lerpVectors(a, q, Math.min(1, t)); P.heading = Math.atan2(q.x - a.x, q.z - a.z);
    const p = P.person; p.g.position.copy(P.pos); p.g.rotation.set(0, P.heading, 0); pose(p, 'sit', 1, time); p.armL.rotation.z = 2.4; p.armR.rotation.z = -2.4;
    cam.yaw = angDamp(cam.yaw, P.heading + Math.PI, 2.5, dt);
    if (Math.random() < 0.5) PS.emit(P.pos.x, P.pos.y + 0.2, P.pos.z, rand(-1, 1), rand(0.5, 1.5), rand(-1, 1), 0.6, pick(['#ff4f4f', '#ffe066', '#4fa8ff', '#a66bff']));
    if (S.i >= S.path.length - 1) { HV.slide = null; P.mode = 'walk'; P.vel.set(Math.sin(P.heading) * 4, 2, Math.cos(P.heading) * 4); P.onGround = false; uiKey = ''; Snd.fanfare(); say(P, pick(['또 탈래! 😆', '야호~! 🎉', '슝~ 재밌다!']), 1.6); }
  }
  if (P.mode === 'lsurf') surfTick(dt);
  if (SPACE.mode === 'heaven' && XW.heaven.built) heavenTick(dt);
  if (SPACE.mode === 'fire' && XW.fire.built) fireTick(dt);
  dragonTick(dt); starsTick();
  // 하늘 나라에서 만든 날씨와 소원 답장은 마을에서 받아요
  if (playing && world && !SPACE.mode && !INT.active && P.mode === 'walk') {
    if (HS.skyWx && typeof wxSet === 'function') { const k = HS.skyWx; HS.skyWx = null; store(); setTimeout(() => { wxSet(k); toast('☁️ 하늘 나라 날씨 공장에서 만든 날씨가 내려와요!'); }, 1200); }
    if (HS.wish && HS.wish.d < hvDay()) { const w = WISHES.find(q => q[0] === HS.wish.k); HS.wish = null; store(); if (w) setTimeout(() => { takeItem(w[0]); Snd.fanfare(); toast(`💌 하늘 나라에서 소원 답장이 왔어요! ${w[1]} ${w[2]} 선물!`); }, 2500); }
  }
}
function hvInteract() {
  if (P.mode !== 'walk') return null;
  return SPACE.mode === 'heaven' ? heavenInteract() : SPACE.mode === 'fire' ? fireInteract() : null;
}
function hvMini(ctx) {
  const mode = SPACE.mode, W = XW[mode], sc = 1.2, X = x => 150 + (x - P.pos.x) * sc, Z = z => 150 + (z - P.pos.z) * sc, O = W.O;
  ctx.fillStyle = mode === 'heaven' ? '#eaf4ff' : '#6b3a2a'; ctx.fillRect(0, 0, 300, 300);
  ctx.font = '20px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('🌈', X(W.gate.x), Z(W.gate.z));
  if (mode === 'heaven') { ctx.fillText('⭐', X(W.starF.x), Z(W.starF.z)); ctx.fillText('💌', X(W.post.x), Z(W.post.z)); ctx.fillText('🌦️', X(W.wxF.x), Z(W.wxF.z)); ctx.fillText('🐑', X(W.ranch.x), Z(W.ranch.z)); ctx.fillText('😇', X(O.x + W.stairTop.x), Z(O.z + W.stairTop.z)); for (const o of W.orbs) if (!o.got) ctx.fillText('🔮', X(o.m.position.x + O.x), Z(o.m.position.z + O.z)); }
  else {
    ctx.strokeStyle = '#ff6a1f'; ctx.lineWidth = (RIVER.r1 - RIVER.r0) * sc; ctx.beginPath(); ctx.arc(X(O.x), Z(O.z), (RIVER.r0 + RIVER.r1) / 2 * sc, 0, 7); ctx.stroke();
    ctx.fillText('♨️', X(W.pool.x), Z(W.pool.z)); ctx.fillText('🌶️', X(W.pot.x), Z(W.pot.z)); ctx.fillText('🔨', X(W.forge.x), Z(W.forge.z)); ctx.fillText('🏄', X(W.dock.x), Z(W.dock.z)); ctx.fillText('🌋', X(O.x), Z(O.z - 95)); ctx.fillText('😜', X(W.cave.x), Z(W.cave.z));
    for (const gb of W.goblins) if (!gb.hide) ctx.fillText('👹', X(gb.pos.x), Z(gb.pos.z));
  }
}
function hvEnv(mode) {
  sky.visible = true; scene.background = null; SPACE.stars.visible = false;
  camera.far = ENV.far; camera.updateProjectionMatrix();
  if (mode === 'heaven') { setSky('#3fa9ff', '#ffd9f0'); scene.fog.color.set('#cfe6ff'); scene.fog.near = 140; scene.fog.far = 620; hemi.color.set('#ffffff'); hemi.groundColor.set('#c9a8ff'); hemi.intensity = 1.25; }
  else { setSky('#4a1a2a', '#ff7a3d'); scene.fog.color.set('#a8402a'); scene.fog.near = 60; scene.fog.far = 380; hemi.color.set('#ffd2b0'); hemi.groundColor.set('#7a2a1a'); hemi.intensity = 1.4; }
}
// 원래 세계 함수에 새 나라를 이어 붙여요
{
  const _xe = xwEnter, _xenv = xwEnv, _xi = xwInteract, _xm = xwMini;
  xwEnter = function (mode) {
    if (mode !== 'heaven' && mode !== 'fire') return _xe(mode);
    if (!SPACE.built) buildSpace();
    const W = XW[mode];
    if (!W.built) { (mode === 'heaven' ? buildHeaven : buildFire)(); W.built = true; }
    setSpaceEnv(mode); moveCompsHere(scene);
  };
  xwEnv = function (mode) { if (mode === 'heaven' || mode === 'fire') hvEnv(mode); else _xenv(mode); };
  xwInteract = function () { return SPACE.mode === 'heaven' || SPACE.mode === 'fire' ? hvInteract() : _xi(); };
  xwMini = function (ctx) { if (SPACE.mode === 'heaven' || SPACE.mode === 'fire') hvMini(ctx); else _xm(ctx); };
}

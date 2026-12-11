'use strict';
// ===== 꼬마 시티 탐험 (신기한 마을 1): 보물 도감 · 땅파기와 지하 동굴 · 날씨 요술봉 · 동물 변신 =====
save.won = save.won && typeof save.won === 'object' ? save.won : {};
const SW = save.won;
for (const k of ['tre', 'wx', 'digDay', 'cave']) if (!SW[k] || typeof SW[k] !== 'object') SW[k] = {};
for (const k of ['bones', 'dinos', 'kept']) if (!Array.isArray(SW[k])) SW[k] = [];
for (const k of ['dug', 'help', 'resc', 'rides']) SW[k] = SW[k] | 0;

const WON = { world: null, g: null, tre: [], hint: null, hintT: 0, guide: null, guideT: 0, dig: [], digging: null, holes: [], caveDoor: null, moleT: 0, mole: null,
  flowers: [], flowerT: 0, snowmen: [], fireShow: 0, animal: null, animalG: null, stompT: 0, sniffT: 0, dinos: [] };
const inTown = () => !!world && playing && !SPACE.mode && !INT.active;
const wonDay = () => Math.floor(Date.now() / 86400000);
const wonHash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 100000, 7);
function wonStars(n, msg) {
  save.stars = (save.stars | 0) + n; store();
  if (typeof renderMission === 'function') renderMission();
  if (msg) toast(msg);
}
// 빈 땅(또는 옥상) 찾기
function wonSpot(r, kind = 'ground', near = null, rad = 0) {
  for (let i = 0; i < 300; i++) {
    const x = near ? near[0] + (r() - 0.5) * 2 * rad : r() * world.size, z = near ? near[1] + (r() - 0.5) * 2 * rad : r() * world.size;
    const bl = blockAt(x, z); if (!bl) continue;
    const gy = groundAt(x, z, 999);
    if (kind === 'roof') { if (gy < 3 || gy > 40) continue; return [x, gy, z]; }
    if (gy > bl.top + 0.01) continue;
    if (world.doors.some(d => Math.hypot(d.x - x, d.z - z) < 3.2) || world.plots.some(q => Math.hypot(q.x - x, q.z - z) < 2.6)) continue;
    const y = bl.top + 0.6; let bad = false;
    for (const [ax, az] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (inBuilding(x + ax, y, z + az)) { bad = true; break; }
    if (bad) continue;
    return [x, bl.top, z];
  }
  return null;
}
function wonMesh(batch, material = solidMat, parent = WON.g) {
  const m = new THREE.Mesh(ownGeo(batch.build()), material); m.castShadow = true; parent.add(m); return m;
}

// ---------- 🌰 숨은 보물 도감 (마을마다 황금 도토리 20개) ----------
const TRE_N = 20;
let acornG = null;
function acornGeo() {
  if (acornG) return acornG;
  const b = new Batch();
  b.add(G.ball, M(0, 0, 0, 0.55, 0.7, 0.55), C('#ffcf33'));
  b.add(G.ball, M(0, 0.26, 0, 0.62, 0.34, 0.62), C('#c9861f'));
  b.add(G.cyl, M(0, 0.48, 0, 0.07, 0.16, 0.07), C('#8a5a1a'));
  b.add(G.ball, M(0.14, 0.02, 0.2, 0.12, 0.2, 0.06), C('#fff7c2'));
  return acornG = b.build();
}
function treBuild() {
  const r = srand(4242 + wonHash(world.key)), got = SW.tre[world.key] = Array.isArray(SW.tre[world.key]) ? SW.tre[world.key] : [];
  WON.tre = [];
  for (let i = 0; i < TRE_N; i++) {
    const s = wonSpot(r, i % 5 === 4 ? 'roof' : 'ground') || wonSpot(r, 'ground'); if (!s) continue;
    const t = { i, x: s[0], y: s[1] + 0.9, z: s[2], got: got.includes(i), m: null };
    if (!t.got) { t.m = new THREE.Mesh(acornGeo(), glowMat); t.m.position.set(t.x, t.y, t.z); WON.g.add(t.m); }
    WON.tre.push(t);
  }
}
const treCount = k => (Array.isArray(SW.tre[k]) ? SW.tre[k].length : 0);
const treTotal = () => MAP_KEYS.reduce((a, k) => a + treCount(k), 0);
function treTick(dt) {
  for (const t of WON.tre) {
    if (t.got) continue;
    t.m.rotation.y += dt * 2.4; t.m.position.y = t.y + Math.sin(time * 2.5 + t.i) * 0.18;
    const dx = t.x - P.pos.x, dz = t.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d < 30 && Math.random() < dt * 5) PS.emit(t.x + rand(-0.4, 0.4), t.y + rand(-0.3, 0.5), t.z + rand(-0.4, 0.4), 0, 0.6, 0, 0.7, '#fff2a8');
    if (d < 1.7 && Math.abs(t.y - 0.9 - P.pos.y) < 3 && P.mode !== 'drive') {
      t.got = true; WON.g.remove(t.m); SW.tre[world.key].push(t.i);
      const n = treCount(world.key);
      PS.burst(t.x, t.y, t.z, 50, ['#ffd23f', '#fff2a8', '#ffffff'], 5); Snd.harvest(); P.cheerT = 1.2;
      if (WON.hint === t) WON.hint = null;
      if (n >= WON.tre.length) { Snd.fanfare(); wonStars(20, `👑 ${MAPS[world.key].name} 도토리를 다 모았어요! ⭐ +20`); }
      else wonStars(1, `🌰 황금 도토리 발견! (${n}/${WON.tre.length}) ⭐ +1`);
    }
  }
}
function treMenu() {
  const opts = MAP_KEYS.map(k => {
    const n = treCount(k);
    return { icon: n >= TRE_N ? '👑' : MAPS[k].icon, label: MAPS[k].name, sub: `🌰 ${n} / ${TRE_N}${k === world.key ? ' · 지금 여기!' : ''}`, on: k === world.key, done: false };
  });
  const left = WON.tre.filter(t => !t.got);
  if (SW.hintDay !== wonDay()) { SW.hintDay = wonDay(); SW.hintN = 0; }
  opts.push({ icon: '🔦', label: '힌트 보기', sub: left.length ? `가까운 도토리를 알려 줘요 (오늘 ${3 - SW.hintN}번 남음)` : '이 마을은 다 찾았어요!', fn: () => {
    if (!left.length) { toast('👑 이 마을 도토리는 다 찾았어요! 다른 마을로 가 봐요'); return; }
    if (SW.hintN >= 3) { toast('🔦 오늘 힌트는 다 썼어요. 내일 또 만나요!'); return; }
    SW.hintN++; store();
    let best = left[0]; for (const t of left) if (Math.hypot(t.x - P.pos.x, t.z - P.pos.z) < Math.hypot(best.x - P.pos.x, best.z - P.pos.z)) best = t;
    WON.hint = best; WON.hintT = 90;
    toast(best.y > 3 ? '🔦 저기 높은 곳에 있어요! 노란 화살표를 따라가요' : '🔦 노란 화살표를 따라가 봐요!');
  } });
  sheet(`🌰 보물 도감 (${treTotal()} / ${MAP_KEYS.length * TRE_N})`, opts);
}

// ---------- ⛏️ 땅파기: 화석 · 보물 · 두더지 · 지하 동굴 ----------
const BONES = [
  ['trex', '🦖', '티라노', ['머리뼈', '등뼈', '다리뼈', '꼬리뼈']],
  ['tri', '🦏', '트리케라톱스', ['뿔', '목 방패', '갈비뼈', '꼬리뼈']],
  ['ptero', '🦅', '익룡', ['날개뼈', '부리', '몸통뼈', '발톱']],
];
const DINO_TINT = { trex: '#ffffff', tri: '#ffb38a', ptero: '#b9a8ff' };
function digBuild() {
  const day = wonDay(), dd = SW.digDay[world.key];
  if (!dd || dd.day !== day) SW.digDay[world.key] = { day, done: [] };
  const done = SW.digDay[world.key].done, r = srand(day * 7 + wonHash(world.key));
  WON.dig = []; WON.holes = []; WON.caveDoor = null;
  const b = new Batch();
  b.add(G.ball, M(0, 0.05, 0, 1.3, 0.35, 1.3), C('#a8794a')); b.add(G.ball, M(0.3, 0.12, 0.2, 0.5, 0.25, 0.5), C('#8f6238')); b.add(G.ball, M(-0.35, 0.1, -0.1, 0.4, 0.2, 0.4), C('#b98a58'));
  const geo = ownGeo(b.build());
  for (let i = 0; i < 12; i++) {
    const s = wonSpot(r); if (!s) continue;
    const d = { i, x: s[0], y: s[1], z: s[2], done: done.includes(i), m: null };
    if (!d.done) { d.m = new THREE.Mesh(geo, solidMat); d.m.position.set(d.x, d.y, d.z); WON.g.add(d.m); }
    WON.dig.push(d);
  }
  const cv = SW.cave[world.key];
  if (Array.isArray(cv)) caveEntrance(cv[0], cv[1]);
}
function caveEntrance(x, z) {
  const y = baseGround(x, z), b = new Batch();
  b.add(G.cyl, M(x, y + 0.03, z, 2.2, 0.06, 2.2), C('#1b1410'));
  for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; b.add(G.sph, M(x + Math.cos(a) * 1.25, y + 0.2, z + Math.sin(a) * 1.25, 0.7, 0.5, 0.7), C(k % 2 ? '#8a8f9c' : '#a4a9b5')); }
  b.add(G.box, M(x + 0.5, y + 0.6, z, 0.08, 1.4, 0.08), C('#8a5a1a')); b.add(G.box, M(x - 0.5, y + 0.6, z, 0.08, 1.4, 0.08), C('#8a5a1a'));
  for (let k = 0; k < 4; k++) b.add(G.box, M(x, y + 0.2 + k * 0.33, z, 1.0, 0.07, 0.07), C('#b98a58'));
  wonMesh(b);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), signMat('🕳️ 지하 동굴', '#3b2a20', '#ffe9a8')); sg.position.set(x, y + 2.2, z); WON.g.add(sg); WON.caveSign = sg;
  WON.caveDoor = { id: 'cave', kind: 'house', x, y, z, ry: 0, place: { id: 'cave', icon: '🕳️', name: '지하 동굴' } };
}
function digStart(spot) {
  if (WON.digging || P.mode !== 'walk' || !P.onGround || P.swim) return;
  if (!spot && !blockAt(P.pos.x, P.pos.z)) { toast('🚗 찻길에서는 팔 수 없어요! 풀밭이나 인도에서 파요'); return; }
  WON.digging = { t: 0, n: 0, spot, x: spot ? spot.x : P.pos.x + Math.sin(P.heading) * 0.9, z: spot ? spot.z : P.pos.z + Math.cos(P.heading) * 0.9 };
  WON.digging.y = baseGround(WON.digging.x, WON.digging.z);
  P.heading = Math.atan2(WON.digging.x - P.pos.x, WON.digging.z - P.pos.z);
}
function digTick(dt) {
  if (WON.caveSign) WON.caveSign.rotation.y = cam.yaw;
  for (const d of WON.dig) if (!d.done && Math.hypot(d.x - P.pos.x, d.z - P.pos.z) < 35 && Math.random() < dt * 4) PS.emit(d.x + rand(-0.6, 0.6), d.y + rand(0.2, 0.9), d.z + rand(-0.6, 0.6), 0, 0.8, 0, 0.7, pick(['#fff2a8', '#ffffff', '#ffd23f']));
  // 두더지가 쏙 나왔다가 들어가요
  if (WON.mole) {
    const m = WON.mole; m.t += dt;
    m.g.position.y = m.y - 0.7 + Math.min(1, Math.sin(Math.min(m.t / 3.5, 1) * Math.PI) * 2.2) * 0.75;
    m.g.rotation.y = Math.atan2(P.pos.x - m.g.position.x, P.pos.z - m.g.position.z);
    if (m.t > 3.5) { WON.g.remove(m.g); WON.mole = null; }
  }
  const D = WON.digging; if (!D) return;
  D.t += dt;
  const p = P.person, sw = Math.sin(D.t * 11);
  p.b.rotation.x = 0.45 + sw * 0.15; p.armL.rotation.x = p.armR.rotation.x = -1.3 + sw * 0.7; p.armL.rotation.z = 0.25; p.armR.rotation.z = -0.25;
  if (D.t > D.n * 0.5 + 0.25 && D.n < 3) {
    D.n++; Snd.tone(150 + D.n * 30, 0.14, 'triangle', 0.2, 70);
    for (let i = 0; i < 16; i++) PS.emit(D.x, D.y + 0.2, D.z, rand(-2.5, 2.5), rand(2, 5), rand(-2.5, 2.5), 0.8, pick(['#8f6238', '#a8794a', '#6b4a2a']));
  }
  if (D.t >= 1.75) { WON.digging = null; p.b.rotation.x = 0; digLoot(D); }
}
function digHole(x, y, z) {
  const b = new Batch();
  b.add(G.cyl, M(0, 0.035, 0, 1.3, 0.05, 1.3), C('#2a1c12'));
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + 0.3; b.add(G.ball, M(Math.cos(a) * 0.8, 0.1, Math.sin(a) * 0.8, 0.5, 0.26, 0.5), C(k % 2 ? '#a8794a' : '#8f6238')); }
  const m = wonMesh(b); m.position.set(x, y, z);
  WON.holes.push(m);
  if (WON.holes.length > 8) WON.g.remove(WON.holes.shift());
}
function molePop(x, y, z) {
  const b = new Batch();
  b.add(G.ball, M(0, 0.35, 0, 0.7, 0.85, 0.7), C('#6b4a3a')); b.add(G.ball, M(0, 0.6, 0.3, 0.22, 0.16, 0.2), C('#ffb3c7'));
  for (const s of [-1, 1]) { b.add(G.ball, M(s * 0.14, 0.72, 0.28, 0.07, 0.08, 0.05), C('#1b1f2a')); b.add(G.ball, M(s * 0.3, 0.3, 0.22, 0.2, 0.12, 0.2), C('#ffd9c2')); }
  b.add(G.cyl, M(0, 0.86, 0, 0.5, 0.1, 0.5), C('#ffd23f')); b.add(G.cyl, M(0, 0.95, 0, 0.3, 0.14, 0.3), C('#ffd23f'));
  const g = new THREE.Group(); g.add(new THREE.Mesh(ownGeo(b.build()), solidMat)); g.position.set(x, y - 0.7, z); WON.g.add(g);
  WON.mole = { g, y, t: 0, pos: g.position };
  setTimeout(() => { if (WON.mole) say(WON.mole, pick(['안녕! 나는 두더지야! 🕶️', '땅속은 시원해~', '선물 줄게! 🪙']), 2.4); }, 500);
}
function digLoot(D) {
  SW.dug++;
  digHole(D.x, D.y, D.z);
  if (D.spot) { D.spot.done = true; WON.g.remove(D.spot.m); SW.digDay[world.key].done.push(D.spot.i); }
  const missing = []; BONES.forEach(([k, , , parts]) => parts.forEach((pn, i) => { if (!SW.bones.includes(k + i)) missing.push([k, i]); }));
  const r = Math.random(), good = !!D.spot;
  const fx = (cols, n = 40) => PS.burst(D.x, D.y + 0.6, D.z, n, cols, 5);
  let kind;
  if (good) kind = r < 0.36 && missing.length ? 'bone' : r < 0.5 ? 'chest' : r < 0.64 ? 'gem' : r < 0.76 ? 'mole' : r < 0.86 && !WON.caveDoor ? 'cave' : 'coin';
  else kind = r < 0.3 ? 'worm' : r < 0.55 ? 'coin' : r < 0.78 ? 'rock' : r < 0.87 && missing.length ? 'bone' : r < 0.95 ? 'mole' : 'gem';
  if (SW.dug === 1) kind = 'coin';
  if (kind === 'bone') {
    const [k, i] = pick(missing), def = BONES.find(q => q[0] === k);
    SW.bones.push(k + i); Snd.fanfare(); fx(['#fff3d6', '#ffffff', '#ffd23f'], 60); P.cheerT = 1.6;
    const have = def[3].filter((_, j) => SW.bones.includes(k + j)).length;
    if (have >= 4 && !SW.dinos.includes(k)) {
      SW.dinos.push(k); wonStars(10, `${def[1]} ${def[2]} 화석 완성! 공룡이 살아났어요! ⭐ +10`);
      setTimeout(() => { dinoSpawn(k, D.x, D.z); flash(); }, 900);
    } else wonStars(2, `🦴 ${def[2]} ${def[3][i]} 발견! (${have}/4) ⭐ +2`);
  } else if (kind === 'chest') { Snd.fanfare(); fx(['#ffd23f', '#ff8fc8', '#7dff9a', '#ffffff'], 80); P.cheerT = 1.6; wonStars(5, '📦 보물 상자다! 반짝반짝 ⭐ +5'); }
  else if (kind === 'gem') { Snd.harvest(); fx(['#7fe8ff', '#b98cff', '#ffffff']); wonStars(3, `${pick(['💎 다이아몬드', '🔮 보라 수정', '💚 에메랄드'])}를 캤어요! ⭐ +3`); }
  else if (kind === 'coin') { Snd.pop(); fx(['#ffd23f', '#fff2a8'], 20); wonStars(1, '🪙 옛날 동전을 찾았어요! ⭐ +1'); }
  else if (kind === 'mole') { Snd.boing(); molePop(D.x, D.y, D.z); wonStars(1, '🕶️ 두더지가 쏙! 인사하고 동전을 줬어요 ⭐ +1'); }
  else if (kind === 'worm') { Snd.tone(700, 0.2, 'sine', 0.1, 1100); say(P, pick(['꿈틀꿈틀! 지렁이야 안녕~ 🪱', '앗, 지렁이 집이었네! 미안~']), 2.2); }
  else if (kind === 'rock') { Snd.bump(); say(P, pick(['돌멩이만 나왔네! 🪨', '여긴 아무것도 없나 봐~', '✨ 반짝이는 땅을 찾아볼까?']), 2.2); }
  else if (kind === 'cave') {
    Snd.hero(); fx(['#b98cff', '#7fe8ff', '#ffffff'], 80);
    SW.cave[world.key] = [D.x, D.z]; caveEntrance(D.x, D.z);
    wonStars(3, '🕳️ 우와! 지하 동굴 입구를 찾았어요! 들어가 봐요 ⭐ +3');
  }
  store();
}
// 화석을 다 모으면 살아나는 공룡 친구
function dinoSpawn(kind, x, z, quiet) {
  if (WON.dinos.some(d => d.kind === kind)) return;
  const geo = petGeo('dino'), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, color: DINO_TINT[kind] || '#ffffff' });
  const m = new THREE.Mesh(geo.body, mt); m.castShadow = true; body.add(m);
  const tail = new THREE.Group(); tail.position.set(...geo.tailAt); tail.add(new THREE.Mesh(geo.tail, mt)); body.add(tail);
  g.scale.setScalar(kind === 'ptero' ? 2.2 : 3.4); g.position.set(x, baseGround(x, z), z); WON.g.add(g);
  const def = BONES.find(q => q[0] === kind);
  const d = { kind, name: def[2], g, body, tail, pos: g.position, heading: rand(0, 6), t: rand(0, 5), tx: x, tz: z, wait: 1, happy: 0 };
  WON.dinos.push(d);
  if (quiet) return;
  PS.burst(x, 2, z, 90, ['#7dff9a', '#ffd23f', '#ffffff'], 7);
  setTimeout(() => say(d, '크아앙! 깨워 줘서 고마워! 🦖', 3), 300);
}
function dinoTick(dt) {
  for (const d of WON.dinos) {
    d.t += dt;
    const dx = d.tx - d.pos.x, dz = d.tz - d.pos.z, dist = Math.hypot(dx, dz);
    if (d.happy > 0) { d.happy -= dt; d.body.position.y = Math.abs(Math.sin(d.t * 9)) * 0.25; }
    else if (dist < 0.5) {
      d.body.position.y = 0;
      if ((d.wait -= dt) <= 0) { const s = wonSpot(Math.random, 'ground', [d.pos.x, d.pos.z], 22); if (s) { d.tx = s[0]; d.tz = s[2]; } d.wait = rand(2, 5); }
    } else {
      d.pos.x += dx / dist * 2.2 * dt; d.pos.z += dz / dist * 2.2 * dt; d.pos.y = baseGround(d.pos.x, d.pos.z);
      d.heading = angDamp(d.heading, Math.atan2(dx, dz), 4, dt);
      d.body.position.y = Math.abs(Math.sin(d.t * 5)) * 0.06;
      if (inBuilding(d.pos.x, d.pos.y + 1, d.pos.z)) { d.tx = d.pos.x - dx / dist * 3; d.tz = d.pos.z - dz / dist * 3; }
    }
    d.g.rotation.y = d.heading; d.tail.rotation.y = Math.sin(d.t * 4) * 0.5;
    if (Math.random() < dt * 0.05 && Math.hypot(d.pos.x - P.pos.x, d.pos.z - P.pos.z) < 25) say(d, pick(['크앙~ 🦖', '쿵! 쿵!', '배고파~ 🌿']), 1.6);
  }
}
// 지하 동굴 (건물 안처럼 들어가요)
function buildCaveInt(R, door) {
  const y = 0, W = 30, D = 22, H = 7;
  const x0 = IO.x - W / 2, x1 = IO.x + W / 2, z0 = IO.z - D / 2, z1 = IO.z + D / 2;
  room(R, x0, x1, z0, z1, y, H, '#5b4a3f', 'dark', {});
  INT.rooms = [{ x0, x1, z0, z1, y, h: H }];
  INT.night = true; hemi.intensity = 1.15; sun.intensity = 0.9;
  // 사다리 (나가는 곳)
  for (const s of [-0.5, 0.5]) F(R, s, y, D / 2 - 0.5, 0.1, 5, 0.1, '#b98a58');
  for (let k = 0; k < 12; k++) F(R, 0, y + 0.3 + k * 0.4, D / 2 - 0.5, 1.0, 0.08, 0.08, '#d9a868');
  FG(R, 0, y + 6.2, D / 2 - 0.8, 1.6, 0.1, 1.6, '#fff6d6');
  addItem(0, D / 2 - 1.4, y, '🪜', '밖으로 올라가기', () => exitInterior(false));
  // 반짝이는 수정
  const r = srand(77);
  for (let i = 0; i < 26; i++) {
    const lx = (r() - 0.5) * (W - 3), lz = (r() - 0.5) * (D - 3); if (Math.abs(lx) < 2 && lz > 6) continue;
    const h = 0.6 + r() * 1.8, col = spick(r, ['#7fe8ff', '#b98cff', '#ff8fc8', '#7dff9a', '#ffe066']);
    R.glow.add(G.cone, M(IO.x + lx, y + h / 2, IO.z + lz, 0.5, h, 0.5, r() * 3, (r() - 0.5) * 0.4), C(col));
    R.glow.add(G.cone, M(IO.x + lx + 0.3, y + h * 0.3, IO.z + lz + 0.1, 0.3, h * 0.6, 0.3, 0, 0.3), C(col));
  }
  for (let i = 0; i < 14; i++) R.solid.add(G.cone, M(x0 + 1 + r() * (W - 2), y + H - 0.6, z0 + 1 + r() * (D - 2), 0.8, 1.4 + r(), 0.8, 0, Math.PI), C('#6b594c'));
  // 용암 강과 돌다리
  FG(R, -6, y + 0.06, 0, 2.6, 0.1, D - 0.6, '#ff7a1f'); FG(R, -6, y + 0.07, 0, 1.2, 0.11, D - 0.6, '#ffd23f');
  F(R, -6, y, 0, 3.4, 0.25, 2.2, '#8a8f9c'); iCol(IO.x - 7.3, IO.x - 4.7, z0, IO.z - 1.1, y, y + 1.2); iCol(IO.x - 7.3, IO.x - 4.7, IO.z + 1.1, z1, y, y + 1.2);
  // 커다란 빛 버섯
  for (const [lx, lz, s] of [[7, -6, 1.6], [9.5, -4, 1.0], [5, -8, 0.8]]) { FC(R, lx, y, lz, 0.25 * s, 1.6 * s, '#f3e9d6', true); R.glow.add(G.ball, M(IO.x + lx, y + 1.7 * s, IO.z + lz, 2.2 * s, 1.0 * s, 2.2 * s), C('#ff6fae')); }
  // 두더지 마을
  const moles = [];
  const moleAt = (lx, lz, line) => {
    const b = new Batch();
    b.add(G.ball, M(0, 0.55, 0, 0.9, 1.1, 0.9), C('#6b4a3a')); b.add(G.ball, M(0, 0.8, 0.4, 0.26, 0.2, 0.24), C('#ffb3c7')); b.add(G.ball, M(0, 0.4, 0.3, 0.6, 0.6, 0.4), C('#e9d4c0'));
    for (const s of [-1, 1]) { b.add(G.ball, M(s * 0.18, 0.98, 0.36, 0.09, 0.1, 0.06), C('#1b1f2a')); b.add(G.ball, M(s * 0.42, 0.45, 0.2, 0.24, 0.14, 0.24), C('#ffd9c2')); }
    b.add(G.cyl, M(0, 1.14, 0, 0.62, 0.1, 0.62), C('#ffd23f')); b.add(G.cyl, M(0, 1.25, 0, 0.38, 0.18, 0.38), C('#ffd23f'));
    const g = new THREE.Group(); g.add(iMesh(b.build(), solidMat)); g.position.set(IO.x + lx, y, IO.z + lz); INT.group.add(g);
    moles.push({ g, pos: g.position, line, said: 0, ph: lx });
    F(R, lx + 1.6, y, lz - 0.8, 1.6, 1.3, 1.4, '#8a6a4a', true); R.solid.add(G.cone, M(IO.x + lx + 1.6, y + 1.8, IO.z + lz - 0.8, 2.2, 1.0, 2.2), C('#c0834a')); FG(R, lx + 1.6, y + 0.7, lz - 0.08, 0.5, 0.5, 0.05, '#ffe9a8');
  };
  moleAt(4, 4, '어서 와! 여긴 두더지 마을이야 🕶️'); moleAt(9, 6, '수정이 반짝반짝 예쁘지? 💎'); moleAt(11, 1, '용암 강은 뜨거우니까 다리로 건너! 🌋');
  // 개미 여왕
  const ab = new Batch();
  for (const [ax, ay, s] of [[0, 0.6, 1.0], [0.9, 0.7, 0.75], [1.6, 0.9, 0.6]]) ab.add(G.ball, M(ax, ay, 0, s, s * 0.85, s * 0.85), C('#3a2a2a'));
  for (const s of [-1, 1]) { ab.add(G.ball, M(1.85, 1.0, s * 0.18, 0.12, 0.14, 0.1), C('#ffffff')); ab.add(G.cyl, M(1.7, 1.45, s * 0.15, 0.04, 0.6, 0.04, 0, 0, -0.5), C('#3a2a2a')); for (let k = 0; k < 3; k++) ab.add(G.cyl, M(0.3 + k * 0.5, 0.25, s * 0.5, 0.06, 0.6, 0.06, 0, s * 0.6), C('#3a2a2a')); }
  ab.add(G.cone, M(1.6, 1.35, 0, 0.4, 0.3, 0.4), C('#ffd23f'));
  const ant = new THREE.Group(); ant.add(iMesh(ab.build(), solidMat)); ant.position.set(IO.x - 11, y, IO.z - 6); ant.rotation.y = -0.6; INT.group.add(ant);
  moles.push({ g: ant, pos: ant.position, line: '나는 개미 여왕이란다. 개미 왕국에 온 걸 환영해! 🐜👑', said: 0, ph: 2 });
  // 오늘의 보물 상자
  F(R, -11, y, 6, 1.4, 0.9, 1.0, '#c0834a', true); F(R, -11, y + 0.9, 6, 1.5, 0.3, 1.1, '#ffd23f');
  addItem(-11, 7.4, y, '💎', '동굴 보물 상자 열기', () => {
    if (SW.caveChest === wonDay()) { toast('📦 오늘은 벌써 열었어요! 내일 또 와요'); return; }
    SW.caveChest = wonDay(); Snd.fanfare(); P.cheerT = 2;
    PS.burst(IO.x - 11, y + 1.5, IO.z + 6, 90, ['#ffd23f', '#7fe8ff', '#ff8fc8', '#ffffff'], 6);
    wonStars(5, '💎 동굴 보물을 찾았어요! ⭐ +5');
  }, 1.9);
  INT.anims.push(dt => {
    for (const m of moles) {
      m.g.position.y = y + Math.abs(Math.sin(time * 2 + m.ph)) * 0.08;
      const d = Math.hypot(P.pos.x - m.pos.x, P.pos.z - m.pos.z);
      if (d < 3.4 && time - m.said > 9) { m.said = time; say(m, m.line, 3); Snd.tone(500, 0.12, 'triangle', 0.08, 800); }
    }
    if (Math.random() < dt * 5) PS.emit(IO.x - 6 + rand(-1, 1), y + 0.2, IO.z + rand(-10, 10), 0, rand(1, 2.5), 0, 0.8, pick(['#ff7a1f', '#ffd23f']));
  });
  return { x: IO.x, y, z: IO.z + D / 2 - 2.6, h: Math.PI, f: 0 };
}
FUN_BUILD.cave = buildCaveInt;

// ---------- 🪄 날씨 요술봉 ----------
const WX = [
  ['sun', '☀️', '맑은 낮', '해님이 방긋', { phase: 0.25, rain: 0, bow: 0 }],
  ['rain', '🌧️', '비', '웅덩이에서 첨벙! 꽃이 쑥쑥', { phase: 0.25, rain: 1, bow: 0 }],
  ['bow', '🌈', '무지개', '일곱 빛깔 무지개', { phase: 0.3, rain: 0, bow: 1 }],
  ['snow', '❄️', '눈', '눈사람을 만들어요', { phase: 0.25, rain: 1, bow: 0, snow: true }],
  ['night', '🌙', '밤', '달과 별, 반딧불', { phase: 0.78, rain: 0, bow: 0 }],
  ['fire', '🎆', '불꽃놀이', '펑! 펑! 밤하늘 축제', { phase: 0.78, rain: 0, bow: 0 }],
];
function wxSet(key) {
  const w = WX.find(q => q[0] === key);
  const sp = SKY.force.special;
  SKY.force = w ? Object.assign({}, w[4]) : {};
  if (sp) SKY.force.special = sp;
  WON.fireShow = key === 'fire' ? 14 : 0;
  P.cheerT = 1.2; flash(); Snd.hero();
  PS.burst(P.pos.x, P.pos.y + 2.2, P.pos.z, 70, ['#ffd23f', '#b98cff', '#7fe8ff', '#ffffff'], 7);
  say(P, w ? `수리수리 마수리~ ${w[1]}!` : '원래 날씨로 돌아가라~ ✨', 2);
  if (w && !SW.wx[key]) { SW.wx[key] = 1; wonStars(1, `${w[1]} ${w[2]} 마법 성공! 새 날씨 발견 ⭐ +1`); }
  else toast(w ? `${w[1]} ${w[2]}(으)로 바뀌었어요!` : '🪄 원래 날씨로 돌아왔어요');
}
function wxMenu() {
  const cur = WX.find(q => SKY.force.phase === q[4].phase && (SKY.force.rain | 0) === q[4].rain && (SKY.force.bow | 0) === q[4].bow && !!SKY.force.snow === !!q[4].snow && (q[0] !== 'fire' || WON.fireShow > 0) && (q[0] !== 'night' || !WON.fireShow));
  const opts = WX.map(([k, icon, label, sub]) => ({ icon, label, sub, on: cur && cur[0] === k, fn: () => wxSet(k) }));
  opts.push({ icon: '🔄', label: '원래대로', sub: '저절로 바뀌는 하늘', fn: () => wxSet(null) });
  sheet('🪄 날씨 요술봉', opts);
}
let flowerG = null;
function wxFlower() {
  const s = wonSpot(Math.random, 'ground', [P.pos.x, P.pos.z], 9); if (!s) return;
  if (!flowerG) {
    flowerG = [];
    for (const col of ['#ff6fae', '#ffd23f', '#ff4f6d', '#b98cff', '#ffffff', '#ff9f43']) {
      const b = new Batch(); b.add(G.cyl, M(0, 0.25, 0, 0.05, 0.5, 0.05), C('#3f9b4a'));
      for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; b.add(G.ball, M(Math.cos(a) * 0.13, 0.52, Math.sin(a) * 0.13, 0.17, 0.08, 0.17), C(col)); }
      b.add(G.ball, M(0, 0.55, 0, 0.12, 0.1, 0.12), C('#ffe066')); b.add(G.ball, M(0.1, 0.12, 0, 0.2, 0.05, 0.1), C('#5cbf4a'));
      flowerG.push(b.build());
    }
  }
  const m = new THREE.Mesh(pick(flowerG), solidMat); m.position.set(s[0], s[1], s[2]); m.scale.setScalar(0.01); m.rotation.y = rand(0, 6); m.userData.t = 0;
  WON.g.add(m); WON.flowers.push(m);
  if (WON.flowers.length > 60) WON.g.remove(WON.flowers.shift());
}
function wxSnowman() {
  const x = P.pos.x + Math.sin(P.heading) * 1.6, z = P.pos.z + Math.cos(P.heading) * 1.6, y = baseGround(x, z), b = new Batch();
  snowman(b, x, y, z);
  const m = wonMesh(b); m.scale.setScalar(1); m.userData.t = 0; m.userData.pop = true; m.userData.o = [x, y, z];
  WON.snowmen.push(m); if (WON.snowmen.length > 6) WON.g.remove(WON.snowmen.shift());
  Snd.plant(); P.cheerT = 1.4; PS.burst(x, y + 1, z, 40, ['#ffffff', '#d6f0ff'], 4);
  say(P, pick(['짜잔! 눈사람 완성 ⛄', '눈사람아 안녕! ☃️', '코는 당근이야! 🥕']), 2);
  if (!SW.wx.snowman) { SW.wx.snowman = 1; wonStars(1, '⛄ 첫 눈사람을 만들었어요! ⭐ +1'); }
}
function wxTick(dt) {
  const rainy = SKY.rain > 0.5 && !SKY.force.snow && world.key !== 'snow';
  if (rainy && (WON.flowerT -= dt) <= 0) { WON.flowerT = 0.45; wxFlower(); }
  for (const m of WON.flowers) if (m.userData.t < 1) { m.userData.t = Math.min(1, m.userData.t + dt * 0.8); const k = m.userData.t; m.scale.setScalar((1.4 - 0.4 * k) * k * 1.3); }
  // 비 오는 날 이웃들도 우산을 써요
  if (SKY.rain > 0.35 && !SKY.force.snow && world.key !== 'snow') {
    for (const ped of world.peds) {
      if (ped.mode === 'follow' || !ped.person.g.visible || Math.hypot(ped.pos.x - P.pos.x, ped.pos.z - P.pos.z) > 32) { if (ped.person.umb) ped.person.umb.visible = false; continue; }
      umbrellaFor(ped.person).visible = true; ped.person.armR.rotation.set(0, 0, -2.75);
    }
    WON.umbOn = true;
  } else if (WON.umbOn) { WON.umbOn = false; for (const ped of world.peds) if (ped.person.umb) ped.person.umb.visible = false; }
  // 밤에는 반딧불
  if (SKY.n > 0.7 && Math.random() < dt * 6) PS.emit(P.pos.x + rand(-9, 9), P.pos.y + rand(0.4, 3), P.pos.z + rand(-9, 9), rand(-0.3, 0.3), rand(0.1, 0.5), rand(-0.3, 0.3), 1.6, '#e9ff7a');
  // 불꽃놀이
  if (WON.fireShow > 0) {
    WON.fireShow -= dt;
    if (Math.random() < dt * 3.2) {
      const yaw = cam.yaw + Math.PI + rand(-0.8, 0.8), d = rand(35, 70), x = P.pos.x + Math.sin(yaw) * d, z = P.pos.z + Math.cos(yaw) * d, y = rand(28, 50);
      PS.burst(x, y, z, 110, [pick(['#ff4f6d', '#ffd23f', '#5fc3ff', '#b98cff', '#7dff9a', '#ff8fc8']), '#ffffff'], 11);
      Snd.tone(rand(500, 900), 0.4, 'triangle', 0.05, 150); Snd.tone(90, 0.3, 'sine', 0.12, 50, 0.25);
    }
  }
}

// ---------- 🐾 동물 변신 ----------
const ANIMALS = {
  cat: { icon: '🐱', name: '고양이', sub: '폴짝! 지붕까지 높이 뛰어요', model: 'cat', sc: 1.7, spd: 1.25, jump: 1.95, snd: [900, 1300], say: ['야옹~ 🐱', '지붕 위가 좋아!', '폴짝!'] },
  dog: { icon: '🐶', name: '강아지', sub: '킁킁! 숨은 보물 냄새를 맡아요', model: 'dog', sc: 1.7, spd: 1.55, jump: 1.1, snd: [700, 500], say: ['멍멍! 🐶', '킁킁… 저쪽이야!', '신난다!'] },
  bunny: { icon: '🐰', name: '토끼', sub: '깡충깡충 뛰어다녀요', model: 'bunny', sc: 1.7, spd: 1.3, jump: 1.5, snd: [1300, 1600], say: ['깡충깡충! 🐰', '당근 먹고 싶다 🥕'] },
  bird: { icon: '🐦', name: '파랑새', sub: '점프를 또 누르면 훨훨 날아요', model: 'bird', sc: 1.5, spd: 1.3, jump: 1.2, snd: [1500, 2000], say: ['짹짹! 🐦', '하늘이 좋아~', '훨훨~'] },
  peng: { icon: '🐧', name: '펭귄', sub: '달리기를 켜면 배로 미끄럼!', model: 'chick', sc: 1.6, spd: 1.2, jump: 1, snd: [1100, 1300], say: ['뒤뚱뒤뚱 🐧', '슈웅~ 미끄럼!'] },
  dino: { icon: '🦖', name: '공룡', sub: '쿵! 쿵! 엄청 커져요', model: 'dino', sc: 4.2, spd: 1.35, jump: 1.3, snd: [220, 150], say: ['크아앙! 🦖', '쿵! 쿵! 쿵!', '나는 착한 공룡이야'] },
};
let birdG = null;
function birdGeo() {
  if (birdG) return birdG;
  const b = new Batch(), w = new Batch(), Bl = C('#3d9bff'), Lt = C('#bfe3ff');
  b.add(G.ball, M(0, 0.42, 0, 0.5, 0.5, 0.66), Bl); b.add(G.ball, M(0, 0.36, 0.1, 0.36, 0.34, 0.44), Lt);
  b.add(G.ball, M(0, 0.76, 0.2, 0.42, 0.4, 0.42), Bl); b.add(G.cone, M(0, 0.74, 0.46, 0.12, 0.2, 0.12, 0, Math.PI / 2), C('#ffb020'));
  for (const s of [-1, 1]) { b.add(G.ball, M(s * 0.12, 0.84, 0.36, 0.09, 0.1, 0.05), C('#1b1f2a')); b.add(G.cyl, M(s * 0.1, 0.1, 0.02, 0.05, 0.22, 0.05), C('#ffb020')); }
  b.add(G.cone, M(0, 0.4, -0.42, 0.3, 0.5, 0.1, 0, -Math.PI / 2 + 0.3), C('#2a6fd6')); b.add(G.cone, M(0, 0.98, 0.16, 0.12, 0.2, 0.06, 0, -0.4), C('#2a6fd6'));
  w.add(G.ball, M(0.34, 0, 0, 0.7, 0.07, 0.42), C('#2a6fd6'));
  return birdG = { body: b.build(), wing: w.build() };
}
function wonAnimal(kind) {
  if (WON.animalG) { scene.remove(WON.animalG); WON.animalG = null; }
  if (WON.animal && P.person) P.person.g.visible = true;
  WON.animal = kind && ANIMALS[kind] ? kind : null;
  uiKey = '';
  if (!WON.animal) return;
  const A = ANIMALS[kind], g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  if (A.model === 'bird') {
    const geo = birdGeo(), m = new THREE.Mesh(geo.body, solidMat); m.castShadow = true; body.add(m);
    g.userData.wings = [-1, 1].map(s => { const wg = new THREE.Group(); wg.position.set(s * 0.2, 0.52, 0); const wm = new THREE.Mesh(geo.wing, solidMat); wm.scale.x = s; wg.add(wm); body.add(wg); return wg; });
  } else {
    const geo = petGeo(A.model), m = new THREE.Mesh(geo.body, solidMat); m.castShadow = true; body.add(m);
    if (geo.tail) { const t = new THREE.Group(); t.position.set(...geo.tailAt); t.add(new THREE.Mesh(geo.tail, solidMat)); body.add(t); g.userData.tail = t; }
  }
  g.userData.body = body; g.scale.setScalar(A.sc); scene.add(g); WON.animalG = g;
  flash(); Snd.hero(); PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 60, ['#ffd23f', '#ff8fc8', '#7fe8ff', '#ffffff'], 6);
  Snd.tone(A.snd[0], 0.18, 'triangle', 0.14, 0, 0.4); Snd.tone(A.snd[1], 0.22, 'triangle', 0.14, 0, 0.6);
  toast(`${A.icon} ${A.name}로 변신! ${A.sub}`);
  if (kind === 'dino') cam.tDist = Math.max(cam.tDist, 14);
}
function animalMenu() {
  const opts = Object.entries(ANIMALS).map(([k, A]) => ({ icon: A.icon, label: A.name, sub: A.sub, on: WON.animal === k, fn: () => wonAnimal(k) }));
  opts.push({ icon: '🧒', label: '원래 모습', sub: '사람으로 돌아가요', fn: () => { wonAnimal(null); toast('🧒 원래 모습으로 돌아왔어요'); } });
  sheet('🐾 어떤 동물이 될까요?', opts);
}
const wonSpeed = () => WON.animal ? ANIMALS[WON.animal].spd * (WON.animal === 'peng' && P.run ? 1.7 : 1) : 1;
const wonJump = () => WON.animal ? ANIMALS[WON.animal].jump : 1;
// 새는 공중에서도 점프(날갯짓)할 수 있어요
function wonAirJump() {
  if ((WON.animal !== 'bird' && SPACE.mode !== 'heaven') || P.mode !== 'walk' || P.onGround || P.swim) return false;
  P.vel.y = SPACE.mode === 'heaven' ? 8.5 : 10; Snd.tone(1400, 0.1, 'triangle', 0.08, 1900);
  PS.burst(P.pos.x, P.pos.y + 0.5, P.pos.z, 6, ['#bfe3ff', '#ffffff'], 2);
  return true;
}
function wonAnimalTick(dt) {
  const k = WON.animal; if (!k) return;
  if ((P.mode !== 'walk' && P.mode !== 'fall') || P.hero || P.scale !== 1) { wonAnimal(null); return; }
  const A = ANIMALS[k], g = WON.animalG, body = g.userData.body, mv = P.moving || 0;
  P.person.g.visible = false;
  g.visible = true; g.position.copy(P.pos); g.rotation.y = P.heading;
  body.rotation.set(0, 0, 0); body.position.y = 0;
  const air = !P.onGround;
  if (k === 'bird') {
    const fl = air ? Math.sin(time * 26) * 0.9 : Math.sin(time * 3) * 0.08 - 1.2;
    g.userData.wings[0].rotation.z = -fl; g.userData.wings[1].rotation.z = fl;
    if (air) { body.rotation.x = 0.35; if (P.vel.y < -2.2) P.vel.y = -2.2; }
    else body.position.y = Math.abs(Math.sin(time * 12)) * 0.08 * mv;
  } else if (k === 'peng' && P.run && mv > 0.3 && !air) {
    body.rotation.x = 1.25; body.position.y = 0.25;
    if (Math.random() < 0.5) PS.emit(P.pos.x + rand(-0.3, 0.3), P.pos.y + 0.1, P.pos.z + rand(-0.3, 0.3), 0, 0.8, 0, 0.5, '#ffffff');
  } else if (k === 'bunny') {
    if (P.onGround && mv > 0.3 && !P.swim) { P.vel.y = 4.6; P.onGround = false; Snd.tone(900, 0.06, 'sine', 0.05, 1300); }
    body.rotation.x = air ? -0.25 : 0;
  } else if (k === 'dino') {
    body.position.y = Math.abs(Math.sin(time * 6)) * 0.05 * mv; body.rotation.z = Math.sin(time * 6) * 0.05 * mv;
    if (P.onGround && mv > 0.3 && (WON.stompT -= dt) <= 0) {
      WON.stompT = 0.42; Snd.tone(70, 0.2, 'sine', 0.3, 40);
      for (let i = 0; i < 8; i++) PS.emit(P.pos.x + rand(-1.5, 1.5), P.pos.y + 0.1, P.pos.z + rand(-1.5, 1.5), rand(-1, 1), rand(0.5, 2), rand(-1, 1), 0.6, '#d9cdb8');
      cam.target.y += 0.12;
      for (const ped of world.peds) if (ped.mode === 'path' && ped.pos.distanceTo(P.pos) < 9 && Math.random() < 0.15) { say(ped, pick(['우와! 공룡이다! 🦖', '엄청 크다! 😲', '착한 공룡이네~']), 1.8); ped.vy = 5; }
    }
  } else body.position.y = Math.abs(Math.sin(time * 12)) * 0.1 * mv + (air ? 0.05 : 0);
  if (air && k !== 'bird' && k !== 'peng') body.rotation.x = -0.3;
  if (g.userData.tail) g.userData.tail.rotation.y = Math.sin(time * (mv > 0.3 ? 14 : 5)) * 0.6;
  // 강아지는 보물 냄새를 맡아요
  if (k === 'dog' && inTown() && (WON.sniffT -= dt) <= 0) {
    WON.sniffT = 4;
    let best = null, bd = 70;
    for (const d of WON.dig) if (!d.done) { const q = Math.hypot(d.x - P.pos.x, d.z - P.pos.z); if (q < bd) { bd = q; best = d; } }
    for (const t of WON.tre) if (!t.got && t.y < 3) { const q = Math.hypot(t.x - P.pos.x, t.z - P.pos.z); if (q < bd) { bd = q; best = t; } }
    if (best) { WON.guide = { x: best.x, y: best.y + 1.6, z: best.z }; WON.guideT = 5; if (Math.random() < 0.5) say(P, pick(['킁킁… 저쪽에서 냄새가 나! 🐶', '멍! 보물 냄새다!']), 1.6); }
  }
  if (Math.random() < dt * 0.06) { say(P, pick(A.say), 1.5); Snd.tone(A.snd[0], 0.12, 'triangle', 0.08); }
}

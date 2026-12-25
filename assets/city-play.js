'use strict';
// ===== 꼬마 시티 탐험 (4/4): 플레이어, 조작, 카메라, 미션, 캐릭터 만들기, 메뉴 =====
let time = 0, playing = false;

// ---------- 플레이어 ----------
const P = { mode: 'walk', pos: new THREE.Vector3(), vel: new THREE.Vector3(), heading: 0, onGround: true, person: null, vehicle: null,
  hero: false, tT: 0, comps: [], moving: 0, rest: null, script: null, cheerT: 0, suitDone: false, run: false, swim: false, vdir: 0,
  scale: 1, scaleT: 1, climb: 0, zip: null, wasGround: true, shake: 0, spinT: 0, popT: 0 };
// 슈퍼맨 옷: 내 얼굴과 머리는 그대로, 옷만 파란 슈트와 빨간 부츠로
const heroLook = a => Object.assign({}, a, { outfit: 'longtee', shirt: '#2f5bea', pattern: 'plain', print: 'hero', bottom: 'pants', pants: '#2f5bea', shoeType: 'boots', shoes: '#e8384f', acc: 'none' });
function buildPlayer() {
  const keepItem = P.person && P.person.item ? P.person.item.kind : null;
  if (P.person) { if (P.person.g.parent) P.person.g.parent.remove(P.person.g); }
  const look = Object.assign({}, curAvatar(), { scale: 1 });
  const ht = heroType();
  const p = makePerson(P.hero ? heroLookFor(ht, look) : look);
  const cape = new THREE.Mesh(PG.cape, mat('#e8384f', { side: THREE.DoubleSide }));
  cape.position.set(0, 0.36, -0.26); cape.visible = P.hero && ht === 'super'; p.b.add(cape); p.cape = cape;
  if (P.hero) heroExtras(p, ht);
  p.g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  if (P.hero && ht === 'ghost') ghostify(p, 0.22);
  P.person = p;
  if (keepItem) giveItem(p, keepItem);
  if (playing) scene.add(p.g);
}
function setSuit(on) {
  P.hero = on;
  buildPlayer();
  if (P.person) { P.person.g.position.copy(P.pos); P.person.g.rotation.y = P.heading; }
}
function takeItem(kind, shop) {
  giveItem(P.person, kind);
  save.got = save.got || {}; if (!save.got[kind]) { save.got[kind] = 1; store(); }
  Snd.pop();
  PS.burst(P.pos.x, P.pos.y + 1.2, P.pos.z, 16, ['#ffd23f', '#ff8fc8', '#ffffff'], 2.5);
  toast(`${ITEMS[kind].icon} ${ITEMS[kind].name}을(를) 받았어요!`);
  if (shop) missionEvent('shop', shop);
}
const myName = () => (curAvatar().name || '친구');
function josaYa(name) {
  const ch = String(name || '').trim().slice(-1);
  if (!ch) return '야';
  const c = ch.charCodeAt(0);
  if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 > 0 ? '아' : '야';
  return '야';
}
const myCall = () => myName() + josaYa(myName());

// ---------- 입력 ----------
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
const keys = {};
const camPtrs = new Map();
let pinchD = 0;
const touchEl = $('touch'), joyEl = $('joy'), knob = $('joyKnob');
const joyR = () => Math.min(window.innerHeight * 0.115, 45);
const blocked = () => (window.Arcade && Arcade.isOpen()) || sheetOpen || CR.open || (typeof SK !== 'undefined' && SK.open) || (typeof KO !== 'undefined' && KO.open);
function joyIdle() {
  joy.id = null; joy.x = joy.y = 0;
  joyEl.classList.add('idle');
  joyEl.style.left = Math.max(window.innerWidth * 0.1, 78) + 'px';
  joyEl.style.top = (window.innerHeight - Math.max(window.innerHeight * 0.2, 78)) + 'px';
  knob.style.transform = '';
}
joyIdle();
window.addEventListener('resize', joyIdle);
touchEl.addEventListener('pointerdown', e => {
  Snd.init();
  if (!playing) return;
  try { touchEl.setPointerCapture(e.pointerId); } catch (_) {}
  if (joy.id === null && e.clientX < window.innerWidth * 0.45 && e.clientY > window.innerHeight * 0.3) {
    joy.id = e.pointerId; joy.ox = e.clientX; joy.oy = e.clientY;
    joyEl.classList.remove('idle'); joyEl.style.left = e.clientX + 'px'; joyEl.style.top = e.clientY + 'px';
    return;
  }
  camPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (camPtrs.size === 2) { const [a, b] = [...camPtrs.values()]; pinchD = Math.hypot(a.x - b.x, a.y - b.y); }
});
touchEl.addEventListener('pointermove', e => {
  if (e.pointerId === joy.id) {
    const R = joyR();
    let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy;
    const d = Math.hypot(dx, dy);
    if (d > R) { dx *= R / d; dy *= R / d; }
    joy.x = dx / R; joy.y = dy / R;
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    return;
  }
  const p = camPtrs.get(e.pointerId);
  if (!p) return;
  if (camPtrs.size === 1) {
    cam.yaw -= (e.clientX - p.x) * 0.006;
    cam.pitch = clamp(cam.pitch + (e.clientY - p.y) * 0.005, SPACE.mode === 'space' ? -1.2 : 0.05, 1.35);
    cam.lastDrag = time;
  }
  p.x = e.clientX; p.y = e.clientY;
  if (camPtrs.size === 2) {
    const [a, b] = [...camPtrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchD > 0) zoomBy(pinchD / d);
    pinchD = d;
  }
});
const ptrEnd = e => {
  if (e.pointerId === joy.id) joyIdle();
  camPtrs.delete(e.pointerId);
  if (camPtrs.size < 2) pinchD = 0;
};
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => touchEl.addEventListener(t, ptrEnd));
touchEl.addEventListener('wheel', e => { zoomBy(e.deltaY > 0 ? 1.12 : 0.89); e.preventDefault(); }, { passive: false });
window.addEventListener('keydown', e => {
  if (blocked()) return;
  keys[e.code] = true;
  if (!playing) return;
  if (e.code === 'KeyE' || e.code === 'Enter') doMain();
  if (e.code === 'KeyQ') letGo();
  if (e.code === 'KeyF') toggleHero();
  if (e.code === 'KeyH') horn();
  if (e.code === 'Space') { if (P.mode === 'walk') jump(); e.preventDefault(); }
  if (e.code === 'KeyR') toggleRun();
  if (e.code === 'KeyG') { if (!jobSpray() && !paintShoot() && !gameThrow()) heroPower(); }
  if (e.code === 'KeyB' && BLK.on) blkAdd();
  if (e.code === 'KeyV' && BLK.on) blkDel();
  if (e.code === 'Equal' || e.code === 'NumpadAdd') zoomBy(0.8);
  if (e.code === 'Minus' || e.code === 'NumpadSubtract') zoomBy(1.25);
});
window.addEventListener('keyup', e => { keys[e.code] = false; });
document.addEventListener('contextmenu', e => e.preventDefault());
function moveInput() {
  if (blocked() || GAME.freeze > 0 || (typeof WON !== 'undefined' && WON.digging)) return { x: 0, y: 0, m: 0 };
  let x = joy.x, y = joy.y;
  if (keys.KeyA || keys.ArrowLeft) x -= 1;
  if (keys.KeyD || keys.ArrowRight) x += 1;
  if (keys.KeyW || keys.ArrowUp) y -= 1;
  if (keys.KeyS || keys.ArrowDown) y += 1;
  const m = Math.hypot(x, y);
  if (m > 1) { x /= m; y /= m; }
  return { x, y, m: Math.min(1, m) };
}
const held = {};
function holdBtn(id, key) {
  const el = $(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); held[key] = true; el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (_) {} });
  const up = () => { held[key] = false; el.classList.remove('on'); };
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => el.addEventListener(t, up));
}
holdBtn('bUp', 'up'); holdBtn('bDown', 'down');
const tapBtn = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); fn(); });
tapBtn('bMain', () => doMain());
tapBtn('bHero', () => toggleHero());
tapBtn('bJump', () => jump());
tapBtn('bRun', () => toggleRun());
tapBtn('bPow', () => { if (!waterGun() && !jobSpray() && !paintShoot() && !gameThrow()) heroPower(); });
$('mini').addEventListener('click', () => { Snd.init(); bigMapOpen(); });
$('sketchChip').addEventListener('click', () => { Snd.init(); sketchOpen(); });
$('jobChip').addEventListener('click', () => { Snd.init(); Snd.click(); jobMenu(); });
$('buildChip').addEventListener('click', () => { Snd.init(); blkToggle(); });
$('advChip').addEventListener('click', () => { Snd.init(); Snd.click(); advMenu(); });
$('gameChip').addEventListener('click', () => { Snd.init(); Snd.click(); gameMenu(); });
tapBtn('bSpd', () => {
  SPACE.spd = SPACE.spd % 3 + 1;
  Snd.tone(500 + SPACE.spd * 200, 0.25, 'triangle', 0.12, 900 + SPACE.spd * 300);
  toast(['', '🚀 우주 비행 속도: 보통 (x1)', '🚀🚀 우주 비행 속도: 2배 빠르게!', '🚀🚀🚀 우주 비행 속도: 3배 빠르게!'][SPACE.spd]);
  uiKey = '';
});
tapBtn('bHorn', () => horn());
tapBtn('bLet', () => letGo());
tapBtn('bZoomIn', () => zoomBy(0.75));
tapBtn('bZoomOut', () => zoomBy(1.33));
tapBtn('bSound', () => { Snd.setMuted(!Snd.muted); $('bSound').textContent = Snd.muted ? '🔇' : '🔊'; });
tapBtn('bBack', () => { Snd.click(); toMenu(); });
$('mission').addEventListener('click', () => { Snd.click(); showMissionList(); });

// ---------- 카메라 ----------
const cam = { yaw: 0, pitch: 0.42, dist: 9, tDist: 9, target: new THREE.Vector3(), lastDrag: -99 };
const ZOOM = { train: [9, 45], rocket: [10, 60], walk: [2.8, 34], fly: [5, 70], fall: [5, 70], transform: [4, 40], drive: [5, 40], rest: [2.5, 20], elev: [2.5, 20], script: [2.5, 20] };
function zoomBy(f) {
  const z0 = INT.active ? [2.2, 8] : (ZOOM[P.mode] || ZOOM.walk), z = [z0[0] * Math.max(P.scale, 0.18), z0[1] * Math.max(P.scale, 0.25)];
  cam.tDist = clamp(cam.tDist * f, z[0], z[1]);
}
const curCols = () => SPACE.mode ? SPACE.cols : INT.active ? INT.cols : world.cols;
function inBuilding(x, y, z) {
  for (const c of curCols()) {
    if (SPACE.mode && onSurf() && Math.abs(c.h - surfO().y) > 800) continue;
    if (!c.off && x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1 && y < c.h && y > (c.y0 === undefined ? -1e9 : c.y0)) return true;
  }
  return false;
}
const _off = new THREE.Vector3();
function updateCamera(dt) {
  if (!playing) {
    cam.yaw += dt * 0.06;
    const c = world.size / 2;
    camera.position.set(c + Math.sin(cam.yaw) * world.size * 0.62, world.size * 0.38, c + Math.cos(cam.yaw) * world.size * 0.62);
    camera.lookAt(c, 0, c);
    return;
  }
  const z0 = INT.active ? [2.2, 8] : (ZOOM[P.mode] || ZOOM.walk), zs = P.scale, z = [z0[0] * Math.max(zs, 0.18), z0[1] * Math.max(zs, 0.25)];
  cam.tDist = clamp(cam.tDist, z[0], z[1]);
  let tx, ty, tz;
  if (P.mode === 'drive') { tx = P.vehicle.pos.x; ty = P.vehicle.y + 1.5; tz = P.vehicle.pos.z; }
  else { tx = P.pos.x; ty = P.pos.y + (P.mode === 'rest' && P.rest.kind === 'sleep' ? 0.9 : 1.4) * P.scale; tz = P.pos.z; }
  const k = P.mode === 'drive' ? 12 : 10;
  cam.target.x = damp(cam.target.x, tx, k, dt); cam.target.y = damp(cam.target.y, ty, k, dt); cam.target.z = damp(cam.target.z, tz, k, dt);
  if (time - cam.lastDrag > 1.6) {
    if (P.mode === 'drive' && Math.abs(P.vehicle.v) > 1) cam.yaw = angDamp(cam.yaw, P.vehicle.heading + Math.PI, 2.6, dt);
    else if (P.mode === 'fly' && P.vel.length() > 4) cam.yaw = angDamp(cam.yaw, P.heading + Math.PI, 1.6, dt);
    else if ((P.mode === 'walk' || P.mode === 'dive') && P.moving > 0.3 && !(INT.active && INT.kind === 'home')) cam.yaw = angDamp(cam.yaw, P.heading + Math.PI, 0.7, dt);
  }
  cam.dist = damp(cam.dist, cam.tDist, 8, dt);
  _off.set(Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), Math.cos(cam.yaw) * Math.cos(cam.pitch));
  let d = cam.dist;
  if (INT.active) {
    // 방 안에서는 벽에 닿기 전까지만 카메라를 뒤로 빼요 (벽 속으로 들어가지 않게)
    const r = INT.rooms[INT.floor] || INT.rooms[0];
    if (r) {
      const z0 = r.cab && cam.target.z < r.z0 ? r.z0 - 2.6 : r.z0;
      const lim = (o, t, lo, hi) => o > 1e-4 ? (hi - t) / o : o < -1e-4 ? (lo - t) / o : Infinity;
      d = Math.max(0.6, Math.min(d, lim(_off.x, cam.target.x, r.x0 + 0.35, r.x1 - 0.35), lim(_off.z, cam.target.z, z0 + 0.35, r.z1 - 0.35), lim(_off.y, cam.target.y, r.y + 0.4, r.y + r.h - 0.3)));
    }
  } else if (SPACE.mode !== 'maze') for (let i = 1; i <= 20; i++) {
    const f = i / 20 * d;
    if (inBuilding(cam.target.x + _off.x * f, cam.target.y + _off.y * f, cam.target.z + _off.z * f)) { d = Math.max(1.6, (i - 1) / 20 * d); break; }
  }
  // 벽 때문에 당겨진 카메라는 부드럽게 다시 멀어져요 (확대됐다 멀어졌다 튀지 않게)
  if (!INT.active) { cam.cd = cam.cd === undefined || !isFinite(cam.cd) ? d : d < cam.cd ? damp(cam.cd, d, 18, dt) : damp(cam.cd, d, 2.2, dt); if (d < cam.cd) cam.cd = Math.max(d, cam.cd - 40 * dt); d = Math.min(cam.cd, cam.dist); }
  else cam.cd = d;
  camera.position.copy(cam.target).addScaledVector(_off, d);
  if (!INT.active) camera.position.y = Math.max(camera.position.y, Math.max(groundAt(camera.position.x, camera.position.z), world.seaZ !== undefined && !SPACE.mode ? 0.1 : -1e9) + 0.4 * Math.min(1, P.scale * 2));
  camera.lookAt(cam.target);
  // 빨리 달리거나 날면 화면이 조금 넓어져서 속도감이 나요
  const fast = P.mode === 'fly' ? clamp((P.vel.length() - 6) / 26, 0, 1) : P.mode === 'walk' && P.run && P.moving > 0.5 && !P.swim ? 0.5 : P.mode === 'drive' ? clamp(Math.abs(P.vehicle.v) / 25, 0, 0.6) : 0;
  const fov = damp(camera.fov, 55 + fast * 14, 4, dt);
  if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

// ---------- 속도 효과: 슈퍼맨이 위아래로 날 때 바람 줄기가 휙휙 ----------
const SPD = (() => {
  const n = 54, pos = new Float32Array(n * 6), seeds = [];
  for (let i = 0; i < n; i++) seeds.push({ a: rand(0, Math.PI * 2), r: rand(1.3, 5), y: rand(-9, 9), l: rand(0.5, 1.5) });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const lines = new THREE.LineSegments(geo, m); lines.frustumCulled = false; lines.visible = false; scene.add(lines);
  // 화면 가장자리 줄무늬 그림 (한 번만 만들어요)
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 512;
  const g = cv.getContext('2d');
  for (let i = 0; i < 46; i++) {
    const x = Math.random() * 256, y = Math.random() * 512, h = rand(60, 200), w = rand(1.5, 3.5);
    const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(x, y, w, h); if (y + h > 512) g.fillRect(x, y - 512, w, h);
  }
  const fx = $('speedfx'); fx.style.backgroundImage = `url(${cv.toDataURL()})`;
  let bgY = 0, op = 0;
  return {
    update(dt) {
      const on = playing && P.mode === 'fly' && SPACE.mode !== 'space';
      const vy = on ? P.vel.y : 0, k = clamp((Math.abs(vy) - 5) / 15, 0, 1);
      m.opacity = damp(m.opacity, k * 0.9, 8, dt); lines.visible = m.opacity > 0.02;
      op = damp(op, k * 0.8, 8, dt);
      fx.style.opacity = op.toFixed(3);
      if (op > 0.01) { bgY += vy * dt * 55; fx.style.backgroundPosition = `0px ${bgY.toFixed(1)}px`; }
      if (!lines.visible) return;
      const c = P.pos, dir = Math.sign(vy) || 1, len = 1.2 + Math.abs(vy) * 0.1;
      for (let i = 0; i < n; i++) {
        const sd = seeds[i];
        sd.y -= vy * dt * 1.5;
        if (sd.y < -9) sd.y += 18; else if (sd.y > 9) sd.y -= 18;
        const x = c.x + Math.cos(sd.a) * sd.r, z = c.z + Math.sin(sd.a) * sd.r, y = c.y + 1 + sd.y;
        pos.set([x, y, z, x, y + dir * len * sd.l, z], i * 6);
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
})();

// ---------- 충돌 ----------
function pushOutBuildings(pos, r, feetY) {
  let hit = false;
  for (const c of curCols()) {
    if (SPACE.mode && onSurf() && Math.abs(c.h - surfO().y) > 800) continue;
    if (c.off || feetY >= c.h - 0.25) continue;
    if (c.antHole && P.scale < 0.5 && Math.abs(pos.x - c.antHole.x) < c.antHole.w) continue;
    if (c.y0 !== undefined && feetY + 1.7 < c.y0) continue;
    const qx = clamp(pos.x, c.x0, c.x1), qz = clamp(pos.z, c.z0, c.z1);
    const dx = pos.x - qx, dz = pos.z - qz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) continue;
    hit = true;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); pos.x = qx + dx / d * r; pos.z = qz + dz / d * r; }
    else {
      const m = Math.min(pos.x - c.x0, c.x1 - pos.x, pos.z - c.z0, c.z1 - pos.z);
      if (m === pos.x - c.x0) pos.x = c.x0 - r; else if (m === c.x1 - pos.x) pos.x = c.x1 + r; else if (m === pos.z - c.z0) pos.z = c.z0 - r; else pos.z = c.z1 + r;
    }
  }
  if (onSurf()) { const O = surfO(); pos.x = clamp(pos.x, O.x - 390, O.x + 390); pos.z = clamp(pos.z, O.z - 390, O.z + 390); }
  else if (!INT.active && !SPACE.mode) { pos.x = clamp(pos.x, world.min, world.max); pos.z = clamp(pos.z, world.min, world.zmax); }
  return hit;
}
// 차는 네모, 사람은 동그라미로 생각해서 밀어내요
function pushOutVehicle(pos, r, v) {
  const s = Math.sin(v.heading), c = Math.cos(v.heading);
  const dx = pos.x - v.pos.x, dz = pos.z - v.pos.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c, hx = v.wid / 2, hz = v.len / 2;
  const qx = clamp(lx, -hx, hx), qz = clamp(lz, -hz, hz), ex = lx - qx, ez = lz - qz, d2 = ex * ex + ez * ez;
  if (d2 >= r * r) return false;
  let nx, nz;
  if (d2 > 1e-8) { const d = Math.sqrt(d2); nx = qx + ex / d * r; nz = qz + ez / d * r; }
  else if (hx - Math.abs(lx) < hz - Math.abs(lz)) { nx = Math.sign(lx || 1) * (hx + r); nz = lz; }
  else { nx = lx; nz = Math.sign(lz || 1) * (hz + r); }
  pos.x = v.pos.x + nx * c + nz * s; pos.z = v.pos.z - nx * s + nz * c;
  return true;
}
function distToVehicle(x, z, v) {
  const s = Math.sin(v.heading), c = Math.cos(v.heading), dx = x - v.pos.x, dz = z - v.pos.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return Math.hypot(Math.max(0, Math.abs(lx) - v.wid / 2), Math.max(0, Math.abs(lz) - v.len / 2));
}

// ---------- 말풍선, 이름표, 알림 ----------
const bubbles = [];
function say(target, text, dur = 2.2, remote) {
  let b = bubbles.find(q => q.target === target);
  if (!b) {
    const el = document.createElement('div'); el.className = 'bub'; $('bubbles').appendChild(el);
    b = { el, target, t: 0 }; bubbles.push(b);
  }
  b.el.textContent = text; b.t = dur; b.dur = dur;
  if (!remote && typeof P !== 'undefined' && target === P && typeof netSend === 'function' && typeof myPlace === 'function') {
    netSend({ t: 'say', txt: String(text).slice(0, 48), w: myPlace() });
  }
}
const _bp = new THREE.Vector3();
function placeOver(el, x, y, z, scale = 1) {
  _bp.set(x, y, z).project(camera);
  if (_bp.z > 1 || Math.abs(_bp.x) > 1.2 || Math.abs(_bp.y) > 1.2) { el.style.display = 'none'; return; }
  el.style.display = '';
  el.style.transform = `translate(${(_bp.x + 1) / 2 * window.innerWidth}px,${(1 - _bp.y) / 2 * window.innerHeight}px) translate(-50%,-100%) scale(${scale})`;
}
function updateBubbles(dt) {
  for (let i = bubbles.length - 1; i >= 0; i--) {
    const b = bubbles[i];
    b.t -= dt;
    if (b.t <= 0) { b.el.remove(); bubbles.splice(i, 1); continue; }
    const tp = b.target.pos, sc = b.target.person ? b.target.person.g.scale.y : 1;
    b.el.style.opacity = Math.min(1, b.t * 3);
    placeOver(b.el, tp.x, tp.y + 2.3 * sc, tp.z, 0.6 + 0.4 * Math.min(1, (b.dur - b.t) * 6));
  }
  const tag = $('nameTag');
  if (!playing) { tag.style.display = 'none'; return; }
  tag.textContent = myName();
  if (P.mode === 'drive') placeOver(tag, P.vehicle.pos.x, P.vehicle.y + (P.vehicle.vt.bike ? 2.3 : 2.6), P.vehicle.pos.z);
  else placeOver(tag, P.pos.x, P.pos.y + (P.mode === 'rest' && P.rest.kind === 'sleep' ? 1.5 : 2.25), P.pos.z);
  if (bubbles.some(b => b.target === P)) tag.style.display = 'none';
  updateNpcTags();
}
const npcTagPool = [];
function updateNpcTags() {
  if (!playing || !world || !Array.isArray(world.peds) || (typeof INT !== 'undefined' && INT.active) || (typeof SPACE !== 'undefined' && SPACE.mode)) {
    for (const el of npcTagPool) el.style.display = 'none';
    return;
  }
  const ref = P.mode === 'drive' && P.vehicle ? P.vehicle.pos : P.pos;
  const near = [];
  const list = world.skyPeds ? world.peds.concat(world.skyPeds) : world.peds;
  for (const ped of list) {
    if (!ped.name || !ped.person || !ped.person.g.visible) continue;
    const dx = ped.pos.x - ref.x, dz = ped.pos.z - ref.z, d2 = dx * dx + dz * dz;
    if (d2 < 784 && Math.abs(ped.pos.y - ref.y) < 18 && !bubbles.some(b => b.target === ped)) near.push([d2, ped]);
  }
  near.sort((a, b) => a[0] - b[0]);
  const maxTags = Math.min(18, near.length);
  for (let i = 0; i < maxTags; i++) {
    let el = npcTagPool[i];
    if (!el) {
      el = document.createElement('div');
      el.className = 'tag npc-tag';
      el.style.background = 'rgba(22,26,58,0.68)';
      el.style.fontSize = '11px';
      $('bubbles').appendChild(el);
      npcTagPool.push(el);
    }
    const ped = near[i][1], sc = ped.person.g.scale.y || 1;
    el.textContent = ped.name;
    placeOver(el, ped.pos.x, ped.pos.y + 2.15 * sc, ped.pos.z, 0.85);
  }
  for (let i = maxTags; i < npcTagPool.length; i++) npcTagPool[i].style.display = 'none';
}
(() => { const t = document.createElement('div'); t.className = 'tag'; t.id = 'nameTag'; $('bubbles').appendChild(t); })();
let toastTimer = 0;
function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600); }
function flash() { const f = $('flash'); f.classList.add('on'); requestAnimationFrame(() => requestAnimationFrame(() => f.classList.remove('on'))); }
function fade(on, text = '') { const f = $('fade'); f.textContent = text; f.classList.toggle('on', on); }

// ---------- 고르기 창 ----------
let sheetOpen = false;
function sheet(title, opts) {
  sheetOpen = true;
  $('sheetTitle').textContent = title;
  const box = $('sheetOpts'); box.textContent = '';
  for (const o of opts) {
    const b = document.createElement('button');
    b.className = 'opt' + (o.on ? ' on' : '') + (o.done ? ' done' : '');
    b.innerHTML = `<span class="oi"></span><span class="ol"></span>${o.sub ? '<small></small>' : ''}`;
    b.querySelector('.oi').textContent = o.icon; b.querySelector('.ol').textContent = o.label;
    if (o.sub) b.querySelector('small').textContent = o.sub;
    if (o.fn) b.addEventListener('click', () => { Snd.click(); closeSheet(); o.fn(); });
    box.appendChild(b);
  }
  $('sheet').classList.add('show');
  $('sheet').querySelector('.panel').scrollTop = 0;
  requestAnimationFrame(fitAll);
}
function closeSheet() { sheetOpen = false; $('sheet').classList.remove('show'); }
$('sheetX').addEventListener('click', () => { Snd.click(); closeSheet(); });

// ---------- 행동 ----------
let interact = null;
function findInteract() {
  if (window.__duel && window.__duel.D && window.__duel.D.active) {
    return window.__duel.D.kind === 'hammer' ? { type: 'xw', icon: '🔨', label: '뽕망치 치기!', fn: window.__duel.swingHammer } : null;
  }
  const wu = wonUrgent();
  if (wu) return wu;
  if (P.mode === 'dinoride') return { type: 'xw', icon: '🦕', label: '내리기', fn: () => { P.mode = 'walk'; P.pos.x += 5; P.pos.y = groundAt(P.pos.x, P.pos.z); P.vel.set(0, 0, 0); uiKey = ''; } };
  if (P.mode === 'cloud') return { type: 'xw', icon: '🪂', label: '내리기', fn: cloudLand };
  if (P.mode === 'ride') return RIDE.exit ? { type: 'xw', icon: '🛑', label: '내리기', fn: rideStop } : null;
  const jb = jobInteract();
  if (jb) return jb;
  const co = coInteract();
  if (co) return co;
  const tm = tmTownInteract();
  if (tm) return tm;
  const r = findInteract0();
  if ((r && r.type !== 'hold' && r.type !== 'flag') || P.mode !== 'walk') return r;
  const g = SKY.gift;
  if (g && !g.open && !SPACE.mode && !INT.active && Math.hypot(g.x - P.pos.x, g.z - P.pos.z) < 2.2) return { type: 'gift', icon: '🎁', label: '선물 상자 열기' };
  const pr = nearPeer();
  if (pr) return { type: 'wave', pr, icon: '👋', label: `${pr.name}에게 인사` };
  return wonInteract() || r || wonLow();
}
function findInteract0() {
  if (P.mode === 'drive') return { type: 'exit', icon: '🚪', label: '내리기' };
  if (P.mode === 'rest') return { type: 'stand', icon: '🧍', label: '일어나기' };
  if (P.mode === 'dive') return seaInteract();
  if (P.mode !== 'walk' && P.mode !== 'fly' && P.mode !== 'fall') return null;
  if (typeof nearStrandedParent === 'function' && P.mode === 'walk' && !INT.active) {
    const pr = nearStrandedParent();
    if (pr) return { type: 'xw', icon: '🤝', label: `${pr.name} 손잡기`, fn: () => holdParent(pr.key) };
  }
  if (P.mode === 'walk') {
    // 우주 발사대의 우주선
    const pad = curPad();
    if (pad && Math.hypot(pad.x - P.pos.x, pad.z - P.pos.z) < 4.6) return { type: 'rocket', icon: '🚀', label: '우주선 타기' };
  }
  if (SPACE.mode === 'snow' && P.mode === 'walk' && P.onGround) { const sn = snowInteract(); if (sn) return sn; }
  if (XW[SPACE.mode]) return xwInteract();
  if (SPACE.mode) return onSurf() && P.mode === 'walk' && P.onGround && !nearFlag() ? { type: 'flag', icon: '🚩', label: '깃발 꽂기' } : null;
  let best = null, bd = 1e9;
  const cand = (d, o) => { if (d < bd) { bd = d; best = o; } };
  if (INT.active) {
    for (const it of INT.items) {
      if (Math.abs(it.y - P.pos.y) > 1.5) continue;
      const d = Math.hypot(it.x - P.pos.x, it.z - P.pos.z);
      if (d < it.r) cand(d, { type: 'item', it, icon: it.icon, label: typeof it.label === 'function' ? it.label() : it.label });
    }
    return best;
  }
  if (P.mode === 'walk' && P.swim && world.seaZ !== undefined) return { type: 'dive', icon: '🤿', label: '물속 마을로 잠수!' };
  if (P.mode === 'walk' && world.island && !world.island.chest.open) {
    const c = world.island.chest, d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
    if (d < 2.4) cand(d - 1, { type: 'chest', icon: '💎', label: '보물상자 열기' });
  }
  if (P.mode === 'walk') {
    for (const v of world.vehicles) {
      if (!v.enter || !v.parked) continue;
      const d = distToVehicle(P.pos.x, P.pos.z, v);
      if (d < 1.8) cand(d, { type: 'ride', v, icon: v.vt.icon, label: `${v.vt.name} 타기` });
    }
    for (const dr of world.doors) {
      if (Math.abs(dr.y - P.pos.y) > 1.5) continue;
      const d = Math.hypot(dr.x - P.pos.x, dr.z - P.pos.z);
      if (d < 1.9) cand(d, { type: 'door', dr, icon: dr.shop ? SHOPS[dr.shop].icon : dr.kind === 'building' ? '🏢' : '🚪', label: dr.shop ? `${SHOPS[dr.shop].name} 들어가기` : dr.kind === 'roof' ? '계단으로 들어가기' : '들어가기' });
    }
    for (const pl of world.plots) {
      const d = Math.hypot(pl.x - P.pos.x, pl.z - P.pos.z);
      if (d < 1.7) { const [ic, lb] = plotLabel(pl); cand(d, { type: 'plot', pl, icon: ic, label: lb }); }
    }
  }
  if (P.comps.length < 4) for (const ped of world.peds) {
    if (ped.mode === 'follow' || !ped.person.g.visible) continue;
    const d = ped.pos.distanceTo(P.pos);
    if (d < 2.6) cand(d + 0.3, { type: 'hold', ped, icon: '🤝', label: ped.name ? `${ped.name}와 손잡기` : '손잡기' });
  }
  return best;
}
function doMain() {
  if (!interact || blocked()) return;
  switch (interact.type) {
    case 'hold': holdHands(interact.ped); break;
    case 'ride': enterVehicle(interact.v); break;
    case 'exit': exitVehicle(); break;
    case 'door': enterDoor(interact.dr); break;
    case 'item': interact.it.fn(); break;
    case 'plot': plotAction(interact.pl); break;
    case 'stand': standUp(); break;
    case 'flag': plantFlag(); break;
    case 'chest': openChest(); break;
    case 'rocket': openRocketMenu(); break;
    case 'sled': startSled(); break;
    case 'wave': netWave(interact.pr); break;
    case 'pet': petMenu(); break;
    case 'doodle': doodleMenu(interact.d); break;
    case 'heal': jobHeal(); break;
    case 'xw': interact.fn(); break;
    case 'coaster': coMenu(); break;
    case 'gift': openGift(); break;
    case 'dive': goUnderSea(); break;
    case 'sea': interact.fn(); break;
  }
  uiKey = '';
}
function openChest() {
  const c = world.island.chest;
  c.open = true; c.t = 0; c.gold.visible = true;
  Snd.fanfare(); P.cheerT = 2;
  PS.burst(c.x, 1.4, c.z, 80, ['#ffd23f', '#fff3b0', '#ff6fae', '#3d9bff'], 6);
  toast('💎 우와! 반짝반짝 보물을 찾았어요!');
  say(P, '보물이다! 💎✨', 2.4);
  missionEvent('chest');
}
function toggleRun() {
  if (P.mode !== 'walk') return;
  P.run = !P.run; Snd.click();
  $('bRun').classList.toggle('lit', P.run);
  if (P.run) say(P, pick(['달려라! 🏃', '슝슝~ 💨', '빨리빨리! 🏃']), 1.2);
}
function holdHands(ped) {
  if (P.scale !== 1) { toast('원래 크기로 돌아와야 손을 잡을 수 있어요 🤝'); return; }
  ped.mode = 'follow'; P.comps.push(ped);
  Snd.pop();
  say(ped, ped.name ? `${myCall()}, 같이 가자! 🤝` : pick(['좋아! 같이 가자 🤝', '손잡고 가요! 💕', '어디 갈까? 😊', '신난다! 🎈']));
  PS.burst(ped.pos.x, ped.pos.y + 1.5, ped.pos.z, 18, ['#ff6fae', '#ffd23f', '#ffffff'], 3);
}
function releasePed(ped, msg = true) {
  ped.mode = 'free'; ped.seated = false;
  ped.person.g.scale.setScalar(ped.person.o.scale || 1);
  ped.person.g.rotation.set(0, ped.heading, 0);
  if (ped.parentKey && typeof releaseParentPed === 'function') {
    releaseParentPed(ped, msg);
    return;
  }
  const bl = nearestBlock(ped.pos.x, ped.pos.z);
  ped.bl = bl; ped.s = closestS(bl, ped.pos.x, ped.pos.z);
  ped.target = perimeterAt(bl, ped.s);
  if (ped.person.g.parent !== world.group) world.group.add(ped.person.g);
  if (msg) say(ped, pick(['고마워! 또 놀자 💕', '재밌었어! 👋', '안녕~ 😊']));
}
function letGo() {
  if (!P.comps.length || P.mode === 'drive') return;
  if (INT.active) { toast('밖에 나가서 손을 놓아요 🚪'); return; }
  Snd.click();
  P.comps.forEach(c => releasePed(c));
  P.comps = [];
}
function enterVehicle(v) {
  if (P.scale !== 1) { toast('원래 크기로 돌아와야 탈 수 있어요 🚗'); return; }
  if (v.driver) { v.tilt.remove(v.driver.g); v.driver = null; }
  const seats = v.vt.seats;
  P.mode = 'drive'; P.vehicle = v; v.parked = false; v.v = 0;
  const pg = P.person.g;
  v.tilt.add(pg); pg.position.set(...seats[0]); pg.rotation.set(0, 0, 0); pg.scale.setScalar(0.72);
  if (v.vt.bike) pose(P.person, 'ride'); else { pose(P.person, 'sit'); P.person.armL.rotation.x = P.person.armR.rotation.x = -1.1; }
  P.comps.forEach((c, i) => {
    c.seated = i + 1 < seats.length;
    if (!c.seated) return;
    v.tilt.add(c.person.g); c.person.g.position.set(...seats[i + 1]); c.person.g.rotation.set(0, 0, 0);
    c.person.g.scale.setScalar(0.72 * (c.person.o.scale || 1));
    pose(c.person, v.vt.bike ? 'ride' : 'sit');
  });
  Snd.door();
  toast(`${v.vt.icon} ${v.vt.name} 출발! ${v.vt.pedal ? '씽씽~' : '부릉부릉~'}`);
  cam.tDist = Math.max(cam.tDist, v.vt.bike ? 7 : v.len > 6 ? 14 : 10);
  missionEvent('ride', v);
}
function exitVehicle() {
  const v = P.vehicle;
  if (Math.abs(v.v) > 3) { toast('먼저 멈춰요! (조이스틱을 아래로)'); return; }
  const lx = Math.cos(v.heading), lz = -Math.sin(v.heading);
  const out = new THREE.Vector3(v.pos.x + lx * (v.wid / 2 + 0.9), 0, v.pos.z + lz * (v.wid / 2 + 0.9));
  if (pushOutBuildings(out.clone(), 0.35, 0)) out.set(v.pos.x - lx * (v.wid / 2 + 0.9), 0, v.pos.z - lz * (v.wid / 2 + 0.9));
  pushOutBuildings(out, 0.35, 0);
  if (v.vt.boat && world.piers.length) {
    // 배에서 내릴 때 선착장이 옆에 있으면 선착장 위로 내려요
    for (const p of world.piers) {
      const qx = clamp(v.pos.x, p.x0 + 0.5, p.x1 - 0.5), qz = clamp(v.pos.z, p.z0 + 0.5, p.z1 - 0.5);
      if (Math.hypot(qx - v.pos.x, qz - v.pos.z) < v.wid / 2 + 3) { out.set(qx, 0, qz); break; }
    }
  }
  out.y = groundAt(out.x, out.z, 2);
  scene.add(P.person.g); P.person.g.scale.setScalar(1);
  P.pos.copy(out); P.vel.set(0, 0, 0); P.heading = v.heading; P.mode = 'walk';
  P.comps.forEach((c, i) => {
    if (c.seated) { world.group.add(c.person.g); c.person.g.scale.setScalar(c.person.o.scale || 1); c.pos.set(out.x + lx * 0.8 * (i + 1), out.y, out.z + lz * 0.8 * (i + 1)); }
    c.seated = false;
  });
  v.parked = true; v.v = 0; v.sirenT = 0; P.vehicle = null;
  Snd.door(); Snd.engine(false, 0);
  cam.tDist = clamp(cam.tDist, 3, 14);
}
function horn() {
  if (P.mode === 'train') { trainWhistle(); say(P, '뿌뿌~! 🚂', 1.2); return; }
  if (P.mode !== 'drive') return;
  const v = P.vehicle;
  if (v.vt.siren) { v.sirenT = 3; Snd.siren(); }
  else if (v.vt.boat) { Snd.tone(146, 0.9, 'sawtooth', 0.09); Snd.tone(110, 0.9, 'square', 0.05); }
  else if (v.vt.pedal) Snd.tone(1800, 0.12, 'sine', 0.12), Snd.tone(1800, 0.12, 'sine', 0.12, 0, 0.18);
  else Snd.horn();
  for (const ped of world.peds) if (ped.mode !== 'follow' && ped.pos.distanceTo(v.pos) < 14 && Math.random() < 0.5)
    say(ped, v.vt.siren ? pick(['우와! 출동이다! 🚨', '멋져요! 👍']) : pick(['빵빵! 🚗', '와~ 멋지다! 😍', '안녕! 👋']));
}
function jump() {
  if (wonAirJump()) return;
  if (P.mode !== 'walk' || !P.onGround || P.swim) return;
  P.vel.y = (heroJumpV() || (lowG() ? 6 : 7)) * wonJump(); P.onGround = false; Snd.jump();
  if (lowG()) { say(P, pick(['둥실~ 🌙', '와! 엄청 높이 뛰어요!', '폴짝~ 🐰']), 1.4); PS.burst(P.pos.x, P.pos.y + 0.1, P.pos.z, 12, SPACE.mode === 'mars' ? ['#d9784a', '#a8502a'] : ['#cfcfd8', '#9e9ea8'], 1.5); }
}
function toggleHero() {
  if (INT.active) return;
  const ht = heroType();
  if (!isFlyHero(ht)) { heroAltToggle(ht); return; }
  if (P.mode === 'walk' || P.mode === 'fall') {
    P.mode = 'transform'; P.tT = 0; P.suitDone = false;
    Snd.hero(); flash();
    PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 60, ['#ffd23f', '#3d9bff', '#e8384f', '#ffffff'], 7);
  } else if (P.mode === 'fly') {
    if (SPACE.mode === 'space') { toast('🚀 우주에는 땅이 없어요! 달이나 지구로 먼저 가요'); return; }
    P.mode = 'fall'; Snd.click();
    toast('사뿐히 내려가요~ 🪂');
  }
}
function restAt(kind, x, y, z, heading) {
  P.rest = { kind, back: P.pos.clone(), backH: P.heading };
  P.mode = 'rest';
  P.pos.set(x, y, z); P.heading = heading;
  pose(P.person, kind);
  if (kind === 'sleep') { say(P, '쿨쿨… 💤', 3); Snd.tone(392, 0.5, 'sine', 0.08, 262); sleepPrompt(); }
  else Snd.click();
}
function standUp() {
  if (P.mode !== 'rest') return;
  P.pos.copy(P.rest.back); P.heading = P.rest.backH;
  if (P.rest.kind === 'sleep') toast('푹 잤어요! 기운이 펄펄 ☀️');
  P.rest = null; P.mode = 'walk';
}
function scriptMove(from, to, dur, poseKind, heading) {
  P.script = { from: new THREE.Vector3(...from), to: new THREE.Vector3(...to), t: 0, dur, pose: poseKind };
  P.mode = 'script'; P.heading = heading;
  Snd.boing();
}
function openArcade(gid) {
  Snd.music = false;
  Arcade.open(gid, { onExit: (r) => {
    Snd.music = true;
    if (r.played) { toast(`🎮 ${Arcade.GAMES[r.id].name} 점수 ${r.best}점! 재밌었다!`); missionEvent('arcade', r.id); }
  } });
}

// ---------- 업데이트 ----------
function updatePlayer(dt) {
  const inp = moveInput();
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  const mx = fx * -inp.y + rx * inp.x, mz = fz * -inp.y + rz * inp.x;
  const p = P.person;
  P.moving = inp.m;
  P.cheerT = Math.max(0, P.cheerT - dt);
  if (P.mode !== 'walk') P.swim = false;
  if (P.mode === 'walk' || P.mode === 'fall') {
    const fall = P.mode === 'fall';
    const running = (P.run || keys.ShiftLeft) && !P.swim && !fall && !INT.active;
    const sp = (fall ? 4 : P.swim ? 2.6 : running ? 3.5 + 6.5 * inp.m : 2.4 + 4.0 * inp.m) * inp.m * heroSpeed() * wonSpeed();
    if (inp.m > 0.05) P.heading = angDamp(P.heading, Math.atan2(mx, mz), 12, dt);
    const ml = Math.hypot(mx, mz) || 1;
    // 꽁꽁 언 호수 위에서는 미끌미끌 미끄러져요
    const grip = P.onGround && snowIce(P.pos.x, P.pos.z) ? 1.5 : 14;
    P.vel.x = damp(P.vel.x, mx / ml * sp, grip, dt); P.vel.z = damp(P.vel.z, mz / ml * sp, grip, dt);
    const moon = lowG();
    P.vel.y -= (moon ? (fall ? 2.5 : 3.6) : fall ? 18 : 22) * dt;
    if (fall) P.vel.y = Math.max(P.vel.y, moon ? -7 : -14);
    P.pos.addScaledVector(P.vel, dt);
    // 먼저 땅(옥상 포함)에 세우고 그다음 벽을 확인해요. 반대로 하면 옥상에서 미끄러져 떨어져요
    let gy = groundAt(P.pos.x, P.pos.z, P.pos.y + 0.6 + heroGrow());
    if (heroIce() && !SPACE.mode && !INT.active && isSwimGround(gy)) gy = 0.02;
    // 땅에 닿았거나 (턱을 내려갈 때처럼) 거의 닿았으면 착지. 내려가는 중이었다면 변신도 여기서 풀어요
    if (P.pos.y <= gy || (P.pos.y <= gy + 0.25 && P.vel.y <= 0)) {
      P.pos.y = gy; P.vel.y = 0; P.onGround = true;
      if (fall) { setSuit(false); P.mode = 'walk'; Snd.land(); PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 40, ['#ffd23f', '#ffffff', '#3d9bff'], 5); }
    } else if (P.pos.y > gy + 0.25) P.onGround = false;
    // 깊은 바다에서는 헤엄쳐요
    const wasSwim = P.swim;
    P.swim = !INT.active && !SPACE.mode && P.onGround && isSwimGround(gy);
    if (P.swim && !wasSwim) { Snd.tone(500, 0.3, 'sine', 0.12, 150); PS.burst(P.pos.x, 0.2, P.pos.z, 26, ['#ffffff', '#bfe8ff'], 3.5); if (!P.swimTold) { P.swimTold = true; toast('🏊 첨벙! 수영해요~ 💦'); } }
    if (P.swim && inp.m > 0.2 && Math.random() < 0.35) PS.emit(P.pos.x + rand(-0.5, 0.5), 0.15, P.pos.z + rand(-0.5, 0.5), rand(-0.6, 0.6), rand(0.6, 1.4), rand(-0.6, 0.6), 0.5, '#ffffff');
    if (running && P.onGround && inp.m > 0.5 && Math.random() < 0.3) PS.emit(P.pos.x + rand(-0.2, 0.2), P.pos.y + 0.1, P.pos.z + rand(-0.2, 0.2), -P.vel.x * 0.1, rand(0.3, 0.8), -P.vel.z * 0.1, 0.45, moon ? '#cfcfd8' : '#e8dcc6');
    if (pushOutBuildings(P.pos, heroRadius(), P.pos.y + heroGrow())) heroWallHit(inp);
    if (!INT.active && P.scale > 0.5) for (const v of world.vehicles) if (Math.abs(v.pos.x - P.pos.x) < 6 && Math.abs(v.pos.z - P.pos.z) < 6 && P.pos.y < v.y + 1.6) pushOutVehicle(P.pos, heroRadius(), v);
    if (INT.active) { const r = INT.rooms[INT.floor]; if (r && P.pos.y > r.y + r.h - 1.95) { P.pos.y = r.y + r.h - 1.95; P.vel.y = Math.min(P.vel.y, 0); } }
    p.phase += dt * (P.swim ? 2 + 3 * inp.m : 3 + (running ? 9.5 : 6) * inp.m);
    if (fall) pose(p, P.vel.y < -8 ? 'dive' : 'hover', 1, time);
    else if (P.swim) pose(p, 'swim', 1, time);
    else if (P.cheerT > 0) pose(p, 'cheer', 1, time);
    else if (!P.onGround) { pose(p, 'walk', 0.3, time); p.armL.rotation.z = 0.9; p.armR.rotation.z = -0.9; if (moon) { p.legL.rotation.x = -0.5; p.legR.rotation.x = 0.4; } }
    else if (inp.m > 0.05) pose(p, running ? 'run' : 'walk', inp.m);
    else pose(p, 'idle', 1, time);
    if (p.cape.visible) p.cape.rotation.x = -0.15 - Math.sin(time * 6) * 0.08;
  } else if (P.mode === 'transform') {
    P.tT += dt;
    P.pos.y += dt * 2.2;
    p.g.rotation.y += dt * 22;
    if (P.tT > 0.45 && !P.suitDone) { setSuit(true); P.suitDone = true; PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 40, ['#ffd23f', '#e8384f', '#ffffff'], 6); }
    pose(p, 'hover', 1, time);
    if (P.tT > 0.9) { P.mode = 'fly'; P.vel.set(0, 6, 0); toast('🦸 슈퍼맨 변신! 하늘을 날아요!'); cam.tDist = Math.max(cam.tDist, 12); }
  } else if (P.mode === 'fly') {
    const inSpace = SPACE.mode === 'space';
    SPACE.flyT = inSpace && inp.m > 0.2 ? SPACE.flyT + dt : 0;
    // 우주에서는 오래 날수록 빨라져요 (슝~)
    const SP = (inSpace ? (70 + Math.min(SPACE.flyT, 4) * 25) * SPACE.spd : 24) * (heroType() === 'iron' ? 1.5 : 1);
    const vdir = (held.up || keys.Space ? 1 : 0) - (held.down || keys.ShiftLeft || keys.KeyC ? 1 : 0);
    const vy = vdir * 24 * (inSpace ? 4 * SPACE.spd : 1);
    if (vdir && vdir !== P.vdir) { Snd.tone(vdir > 0 ? 260 : 900, 0.55, 'sine', 0.1, vdir > 0 ? 1100 : 220); Snd.tone(vdir > 0 ? 520 : 600, 0.4, 'triangle', 0.05, vdir > 0 ? 1600 : 160, 0.05); }
    P.vdir = vdir;
    if (inSpace) {
      // 카메라가 바라보는 쪽(위아래 포함)으로 날아가요
      const cp = Math.cos(cam.pitch), f3x = -Math.sin(cam.yaw) * cp, f3y = -Math.sin(cam.pitch), f3z = -Math.cos(cam.yaw) * cp;
      P.vel.x = damp(P.vel.x, (f3x * -inp.y + rx * inp.x) * SP, 2.5, dt);
      P.vel.y = damp(P.vel.y, f3y * -inp.y * SP + vy, 2.5, dt);
      P.vel.z = damp(P.vel.z, (f3z * -inp.y + rz * inp.x) * SP, 2.5, dt);
    } else {
      const ml = Math.hypot(mx, mz) || 1;
      P.vel.x = damp(P.vel.x, mx / ml * SP * inp.m, 3, dt);
      P.vel.z = damp(P.vel.z, mz / ml * SP * inp.m, 3, dt);
      P.vel.y = damp(P.vel.y, vy, 5, dt);
    }
    P.pos.addScaledVector(P.vel, dt);
    const gy = groundAt(P.pos.x, P.pos.z, P.pos.y);
    if (P.pos.y < gy + 0.3) { P.pos.y = gy + 0.3; P.vel.y = Math.max(0, P.vel.y); }
    if (!SPACE.mode) P.pos.y = Math.min(P.pos.y, 260);
    spaceFlyTick(dt);
    pushOutBuildings(P.pos, 0.5, P.pos.y);
    const hs = Math.hypot(P.vel.x, P.vel.z);
    if (hs > 1) P.heading = angDamp(P.heading, Math.atan2(P.vel.x, P.vel.z), 6, dt);
    const lean = clamp((inSpace ? P.vel.length() : hs) / SP, 0, 1) * 1.35;
    const vert = inSpace ? 0 : P.vel.y;
    pose(p, hs > 3 ? 'fly' : vert > 5 ? 'rise' : vert < -5 ? 'dive' : 'hover', 1, time);
    p.b.rotation.x = lean;
    p.cape.rotation.x = vert < -5 && hs < 3 ? -2.6 - Math.sin(time * 16) * 0.15 : -(0.25 + lean * 0.75) - Math.sin(time * 14) * 0.12 * (0.3 + lean) - (vert > 5 ? Math.sin(time * 18) * 0.08 : 0);
    if (Math.abs(vert) > 8 && Math.random() < 0.9) PS.emit(P.pos.x + rand(-0.4, 0.4), P.pos.y + (vert > 0 ? 0 : 2), P.pos.z + rand(-0.4, 0.4), rand(-0.5, 0.5), -vert * 0.35, rand(-0.5, 0.5), 0.5, pick(['#ffd23f', '#ffffff', '#7fd4ff', '#e8384f']));
    if (hs > 6 && Math.random() < 0.7) PS.emit(P.pos.x + rand(-0.3, 0.3), P.pos.y + 1, P.pos.z + rand(-0.3, 0.3), 0, 0, 0, 0.6, pick(['#ffd23f', '#ffffff', '#7fd4ff']));
    Snd.windLevel(clamp(Math.hypot(hs, P.vel.y) / SP, 0, 1));
  } else if (P.mode === 'drive') {
    driveUpdate(dt, inp);
  } else if (P.mode === 'rest') {
    if (inp.m > 0.4 || keys.Space) standUp();
    else { pose(p, P.rest.kind, 1, time); if (P.rest.kind === 'sleep' && Math.random() < dt * 0.6) say(P, pick(['쿨쿨… 💤', 'Zzz…', '음냐음냐 😴']), 1.6); }
  } else if (P.mode === 'script') {
    const s = P.script;
    s.t += dt;
    const k = Math.min(1, s.t / s.dur);
    P.pos.lerpVectors(s.from, s.to, k);
    pose(p, s.pose, 1, time); p.armL.rotation.z = 2.4; p.armR.rotation.z = -2.4;
    if (k >= 1) { P.mode = 'walk'; P.script = null; P.vel.set(0, 0, 0); say(P, '야호! 🎉', 1.4); }
  } else if (P.mode === 'elev') {
    pose(p, 'idle', 1, time);
  }
  if (P.mode !== 'fly') Snd.windLevel(0);
  if (P.mode !== 'drive' && P.mode !== 'transform') { p.g.position.copy(P.pos); p.g.rotation.y = P.heading; }
  else if (P.mode === 'transform') p.g.position.copy(P.pos);
  if (P.comps.length && P.mode !== 'drive' && P.mode !== 'rest' && !P.swim) { p.armR.rotation.z = -0.55; p.armR.rotation.x = 0; }
}
function driveUpdate(dt, inp) {
  const v = P.vehicle, vt = v.vt;
  let thr = -inp.y, st = inp.x;
  if (Math.abs(thr) < 0.12) thr = 0;
  if (thr > 0) v.v += vt.accel * thr * dt * (v.v < 0 ? 2.5 : 1);
  else if (thr < 0) v.v -= (v.v > 0.3 ? 14 : vt.accel * 0.6) * -thr * dt;
  else v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v), 3 * dt);
  v.v = clamp(v.v, -5, vt.vmax);
  v.steer = damp(v.steer, st, 8, dt);
  v.heading -= v.steer * vt.turn * clamp(v.v / 5, -1, 1) * dt;
  const fx = Math.sin(v.heading), fz = Math.cos(v.heading);
  v.pos.x += fx * v.v * dt; v.pos.z += fz * v.v * dt;
  const r = v.wid / 2, off = Math.max(0, v.len / 2 - r);
  let hit = false;
  const W = world, sea = W.seaZ !== undefined;
  for (const sgn of [1, -1]) {
    const pt = new THREE.Vector3(v.pos.x + fx * off * sgn, 0, v.pos.z + fz * off * sgn), ox = pt.x, oz = pt.z;
    if (vt.boat) {
      // 배는 바다에서만: 모래사장, 선착장, 보물섬에 부딪히면 멈춰요
      if (pt.z < W.seaZ + 1.2 + r) { pt.z = W.seaZ + 1.2 + r; hit = true; }
      if (pt.z > W.seaZ + 300) { pt.z = W.seaZ + 300; hit = true; }
      pt.x = clamp(pt.x, W.min - 150, W.max + 150);
      for (const pr of W.piers) {
        const qx = clamp(pt.x, pr.x0, pr.x1), qz = clamp(pt.z, pr.z0, pr.z1), dx = pt.x - qx, dz = pt.z - qz, d = Math.hypot(dx, dz);
        if (d < r) { hit = true; if (d > 1e-4) { pt.x = qx + dx / d * r; pt.z = qz + dz / d * r; } else pt.x = pt.x < (pr.x0 + pr.x1) / 2 ? pr.x0 - r : pr.x1 + r; }
      }
      const is = W.island;
      if (is) { const dx = pt.x - is.x, dz = pt.z - is.z, d = Math.hypot(dx, dz), R = is.r + r - 1; if (d < R) { hit = true; pt.x = is.x + dx / d * R; pt.z = is.z + dz / d * R; } }
    } else {
      if (pushOutBuildings(pt, r, v.y + 0.2)) hit = true;
      if (sea && pt.z > W.seaZ - 1 - r) { pt.z = W.seaZ - 1 - r; hit = true; }
    }
    for (const o of world.vehicles) {
      if (o === v || Math.abs(o.pos.x - pt.x) > 10 || Math.abs(o.pos.z - pt.z) > 10) continue;
      if (pushOutVehicle(pt, r, o)) hit = true;
    }
    v.pos.x += pt.x - ox; v.pos.z += pt.z - oz;
  }
  if (!vt.boat) { v.pos.x = clamp(v.pos.x, world.min, world.max); v.pos.z = clamp(v.pos.z, world.min, sea ? W.seaZ - 1 - r : world.zmax); }
  if (vt.boat && Math.abs(v.v) > 3 && Math.random() < 0.9) {
    for (const s2 of [1, -1]) PS.emit(v.pos.x - fx * v.len / 2 + Math.cos(v.heading) * s2 * v.wid * 0.4, 0.2, v.pos.z - fz * v.len / 2 - Math.sin(v.heading) * s2 * v.wid * 0.4, rand(-0.5, 0.5) + s2 * Math.cos(v.heading) * 1.2, rand(0.8, 2), rand(-0.5, 0.5) - s2 * Math.sin(v.heading) * 1.2, 0.7, '#ffffff');
  }
  if (hit && Math.abs(v.v) > 2) { Snd.bump(); v.v *= -0.25; }
  else if (hit) v.v *= 0.6;
  if (vt.pedal) {
    v.crank += v.v * dt * 2.2;
    const pp = P.person;
    pp.legL.rotation.x = -0.9 + Math.sin(v.crank) * 0.5; pp.legR.rotation.x = -0.9 - Math.sin(v.crank) * 0.5;
  }
  for (const ped of world.peds) {
    if (ped.mode === 'follow' || ped.mode === 'dodge') continue;
    const dx = ped.pos.x - v.pos.x, dz = ped.pos.z - v.pos.z, ahead = dx * fx + dz * fz;
    if (Math.abs(v.v) > 1.5 && ahead > -1 && ahead < v.len / 2 + 3.5 && Math.abs(dx * fz - dz * fx) < v.wid / 2 + 0.9) {
      const side = (dx * fz - dz * fx) >= 0 ? 1 : -1;
      ped.mode = 'dodge'; ped.t = 0.5; ped.vy = 4.5; ped.dodgeV = [fz * side * 6, -fx * side * 6];
      say(ped, pick(['앗! 깜짝이야! 😲', '조심해요~ 🚗', '우와! 😮']));
    }
  }
  Snd.engine(!vt.quiet, Math.abs(v.v) / vt.vmax);
  $('speed').innerHTML = `${Math.round(Math.abs(v.v) * 3.6)} <small>km/h</small>`;
}
function updateCompanions(dt) {
  const n = P.comps.length;
  if (!n || P.mode === 'rocket') return;
  const fly = P.mode === 'fly' || P.mode === 'transform' || P.mode === 'fall';
  const drive = P.mode === 'drive';
  const rx = -Math.cos(P.heading), rz = Math.sin(P.heading);
  P.comps.forEach((c, i) => {
    if (drive && c.seated) return;
    let tx, tz, ty, k = fly ? 10 : 7, hd = P.heading;
    if (drive) {
      const v = P.vehicle, fx = Math.sin(v.heading), fz = Math.cos(v.heading);
      tx = v.pos.x - fx * (v.len / 2 + 1.2 + i * 0.9) + Math.cos(v.heading) * 0.6 * (i % 2 ? 1 : -1);
      tz = v.pos.z - fz * (v.len / 2 + 1.2 + i * 0.9) - Math.sin(v.heading) * 0.6 * (i % 2 ? 1 : -1);
      k = 4; hd = v.heading;
      if (Math.hypot(tx - c.pos.x, tz - c.pos.z) > 30) c.pos.set(tx, c.pos.y, tz);
    } else { tx = P.pos.x + rx * 0.8 * (i + 1); tz = P.pos.z + rz * 0.8 * (i + 1); }
    ty = fly ? P.pos.y - 0.25 * (i + 1) : groundAt(tx, tz, P.pos.y + 0.3);
    const ox = c.pos.x, oz = c.pos.z;
    c.pos.x = damp(c.pos.x, tx, k, dt); c.pos.z = damp(c.pos.z, tz, k, dt);
    if (INT.active && !fly) pushOutBuildings(c.pos, 0.35, c.pos.y + 0.5);
    c.pos.y = fly ? damp(c.pos.y, ty, k, dt) : Math.max(groundAt(c.pos.x, c.pos.z, P.pos.y + 0.3), damp(c.pos.y, ty, 12, dt));
    const sp = Math.hypot(c.pos.x - ox, c.pos.z - oz) / Math.max(dt, 1e-4);
    c.heading = angDamp(c.heading, drive && sp > 0.5 ? Math.atan2(c.pos.x - ox, c.pos.z - oz) : hd, 10, dt);
    const p = c.person;
    p.phase += dt * (3 + sp * 1.5);
    if (fly) { pose(p, P.person.b.rotation.x > 0.4 ? 'fly' : 'hover', 1, time); p.b.rotation.x = P.person.b.rotation.x; p.armR.rotation.x = 0; }
    else if (!drive && !INT.active && !SPACE.mode && isSwimGround(groundAt(c.pos.x, c.pos.z, c.pos.y + 0.6))) { p.phase += dt * 2; pose(p, 'swim', 1, time); }
    else pose(p, sp > 0.3 ? (P.run && sp > 5 ? 'run' : 'walk') : 'idle', clamp(sp / 4, 0, 1), time);
    if (!drive && !P.swim) { p.armL.rotation.z = 0.55; p.armL.rotation.x = 0; if (i < n - 1) { p.armR.rotation.z = -0.55; p.armR.rotation.x = 0; } }
    p.g.position.copy(c.pos); p.g.rotation.y = c.heading;
  });
}
function updatePeds(dt) {
  const camP = camera.position;
  for (const ped of world.peds) {
    if (ped.mode === 'follow') continue;
    const p = ped.person;
    const far = Math.hypot(ped.pos.x - camP.x, ped.pos.z - camP.z);
    p.g.visible = far < 125;
    ped.greetCD -= dt;
    let moving = 0;
    if (ped.mode === 'path') {
      ped.t -= dt;
      if (ped.t < -rand(6, 14)) ped.t = rand(1.5, 3.5);
      if (ped.t <= 0) {
        const ox = ped.pos.x, oz = ped.pos.z;
        ped.s += ped.dir * ped.speed * dt;
        const [x, z] = perimeterAt(ped.bl, ped.s);
        ped.pos.x = x; ped.pos.z = z;
        if (Math.abs(x - ox) + Math.abs(z - oz) > 1e-5) ped.heading = angDamp(ped.heading, Math.atan2(x - ox, z - oz), 10, dt);
        moving = 1;
      }
    } else if (ped.mode === 'free') {
      const [tx, tz] = ped.target, dx = tx - ped.pos.x, dz = tz - ped.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.2) ped.mode = 'path';
      else { ped.pos.x += dx / d * Math.min(d, 1.5 * dt); ped.pos.z += dz / d * Math.min(d, 1.5 * dt); ped.heading = angDamp(ped.heading, Math.atan2(dx, dz), 8, dt); moving = 1; }
    } else if (ped.mode === 'dodge') {
      ped.t -= dt;
      ped.pos.x += ped.dodgeV[0] * dt; ped.pos.z += ped.dodgeV[1] * dt;
      if (ped.t <= 0) { ped.mode = 'free'; ped.s = closestS(ped.bl, ped.pos.x, ped.pos.z); ped.target = perimeterAt(ped.bl, ped.s); }
    } else if (ped.mode === 'greet') {
      ped.t -= dt;
      ped.heading = angDamp(ped.heading, Math.atan2(P.pos.x - ped.pos.x, P.pos.z - ped.pos.z), 8, dt);
      if (ped.t <= 0) ped.mode = 'path';
    }
    const gy = baseGround(ped.pos.x, ped.pos.z);
    ped.vy -= 20 * dt; ped.pos.y += ped.vy * dt;
    if (ped.pos.y <= gy) { ped.pos.y = gy; ped.vy = 0; }
    if (playing && !INT.active && !SPACE.mode && ped.mode === 'path' && ped.greetCD <= 0 && P.mode !== 'drive' && ped.pos.distanceTo(P.pos) < 4.5) {
      ped.mode = 'greet'; ped.t = 1.6; ped.greetCD = rand(12, 20);
      say(ped, ped.name ? (MS.def && MS.def.kind === 'find' && MS.npc === ped ? '나 여기 있어! 찾았다! 🎉' : `${myName()}야 안녕! 👋`)
        : P.hero ? pick(['와! 슈퍼맨이다! 🦸', '멋지다! ✨', '나도 날고 싶어! 😍']) : pick([`${myName()}야 안녕! 👋`, '반가워! 😊', '같이 놀자! 🎈', '좋은 하루! ☀️']));
    }
    if (!p.g.visible) continue;
    p.phase += dt * 6.5 * moving;
    if (ped.mode === 'greet') pose(p, 'wave', 1, time);
    else if (ped.mode === 'dodge') pose(p, 'dodge', 1, time);
    else pose(p, moving ? 'walk' : 'idle', 0.8, time);
    p.g.position.copy(ped.pos); p.g.rotation.y = ped.heading;
  }
}
function updateTraffic(dt) {
  for (const car of world.cars) {
    const fx = Math.sin(car.heading), fz = Math.cos(car.heading);
    let blockedBy = false, byPlayer = false;
    const look = 8 + car.len / 2;
    const check = (x, z, rad, pl, ignorable) => {
      const dx = x - car.pos.x, dz = z - car.pos.z, ahead = dx * fx + dz * fz;
      if (ahead <= 0 || ahead > look) return;
      if (Math.abs(dx * fz - dz * fx) < 1.2 + rad) { if (ignorable && car.ghostT > 0) return; blockedBy = true; byPlayer = byPlayer || pl; }
    };
    if (playing && !INT.active && !SPACE.mode) {
      if (P.mode === 'drive') check(P.vehicle.pos.x, P.vehicle.pos.z, P.vehicle.wid / 2, true);
      else if (P.pos.y < 3) check(P.pos.x, P.pos.z, 0.4, true);
      for (const c of P.comps) if (c.pos.y < 3 && !c.seated) check(c.pos.x, c.pos.z, 0.4, true);
    }
    for (const o of world.vehicles) {
      if (o === car || o === P.vehicle) continue;
      if (o.tr) { if (Math.sin(o.heading) * fx + Math.cos(o.heading) * fz > 0.5) check(o.pos.x, o.pos.z, o.wid / 2, false); }
      else check(o.pos.x, o.pos.z, o.wid / 2, false, true);
    }
    let target = blockedBy ? 0 : car.cruise;
    const tr0 = car.tr;
    if (world.lights && tr0.phase === 'edge') {
      const par = world.lights.get(tr0.b[0] * 100 + tr0.b[1]);
      if (par !== undefined) {
        const st = sigState(par, tr0.d[0] !== 0 ? 0 : 1), rem = tr0.len - tr0.s, stop = 2.8 + car.len / 2;
        // 빨간불이면 정지선 앞에서 멈춰요 (노란불인데 너무 가까우면 그냥 지나가요)
        if (st !== 'g' && rem > stop - 0.8 && !(st === 'y' && rem < stop + 3)) target = Math.min(target, Math.max(0, (rem - stop) * 1.4));
      }
    }
    car.v = car.v < target ? Math.min(target, car.v + 4 * dt) : Math.max(target, car.v - 14 * dt);
    car.ghostT -= dt; car.honkCD -= dt;
    if (blockedBy && car.v < 0.3) {
      car.waitT += dt;
      if (!byPlayer && car.waitT > 2.5) car.ghostT = 3;
      if (byPlayer && car.waitT > 3 && car.honkCD <= 0) {
        car.honkCD = 7;
        if (car.pos.distanceTo(P.mode === 'drive' ? P.vehicle.pos : P.pos) < 25) { Snd.horn(); say(car, '빵빵! 비켜 주세요~ 🚗'); }
      }
    } else car.waitT = 0;
    const tr = car.tr;
    tr.s += car.v * dt;
    let guard = 0;
    while (tr.s >= tr.len && guard++ < 4) { tr.s -= tr.len; if (tr.phase === 'edge') startTurn(car); else startEdge(car); }
    placeOnPath(car);
    car.heading = angDamp(car.heading, car.targetH, 10, dt);
  }
}
function updateVehicleVisuals(dt) {
  const cp = camera.position;
  for (const v of world.vehicles) {
    v.g.visible = v === P.vehicle || Math.abs(v.pos.x - cp.x) + Math.abs(v.pos.z - cp.z) < 260;
    if (!v.g.visible) continue;
    if (v.vt.boat) {
      v.y = -0.02 + Math.sin(time * 1.5 + v.bob) * 0.07;
      v.g.position.set(v.pos.x, v.y, v.pos.z); v.g.rotation.y = v.heading;
      v.tilt.rotation.x = -clamp(v.v / v.vt.vmax, -0.3, 1) * 0.1 + Math.sin(time * 1.2 + v.bob) * 0.025;
      v.tilt.rotation.z = (v === P.vehicle ? -v.steer * (v.vt.bike ? 0.3 : 0.08) * clamp(Math.abs(v.v) / 8, 0, 1) : 0) + Math.sin(time * 1.7 + v.bob) * 0.03;
      continue;
    }
    const gy = v.remote ? v.y : v.tr ? 0 : baseGround(v.pos.x, v.pos.z);
    v.y = damp(v.y, gy, 12, dt);
    v.g.position.set(v.pos.x, v.y, v.pos.z);
    v.g.rotation.y = v.heading;
    for (const w of v.wheels) {
      w.m.rotation.x += v.v * dt / w.r;
      if (w.front) w.pv.rotation.y = (v === P.vehicle ? v.steer : 0) * 0.45;
    }
    if (v.vt.bike) v.tilt.rotation.z = v === P.vehicle ? -v.steer * 0.32 * clamp(Math.abs(v.v) / 8, 0, 1) : 0.12;
    else v.tilt.rotation.z = v === P.vehicle ? -v.steer * 0.04 * clamp(Math.abs(v.v) / 10, 0, 1) : 0;
    if (v.sirens.length) {
      v.sirenT = Math.max(0, v.sirenT - dt);
      const on = v.sirenT > 0, ph = (time * 6 | 0) % 2;
      v.sirens.forEach((m, i) => { m.material.emissiveIntensity = on ? ((i + ph) % 2 ? 2.2 : 0.1) : 0.2; });
    }
  }
}
function updateCows(dt) {
  for (const c of world.cows) {
    c.t -= dt; c.moo -= dt;
    if (c.t <= 0) { c.t = rand(3, 8); c.tx = rand(c.pa.x0, c.pa.x1); c.tz = rand(c.pa.z0, c.pa.z1); }
    const dx = c.tx - c.x, dz = c.tz - c.z, d = Math.hypot(dx, dz);
    if (d > 0.3) { c.x += dx / d * 0.8 * dt; c.z += dz / d * 0.8 * dt; c.h = angDamp(c.h, Math.atan2(dx, dz), 3, dt); }
    c.m.position.set(c.x, c.pa.y + (d > 0.3 ? Math.abs(Math.sin(time * 6)) * 0.05 : 0), c.z);
    c.m.rotation.y = c.h;
    if (playing && !INT.active && !SPACE.mode && c.moo <= 0 && Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 10) { c.moo = rand(8, 16); Snd.moo(); say({ pos: new THREE.Vector3(c.x, c.pa.y - 0.3, c.z) }, '음메~ 🐄', 1.8); }
  }
}

// ---------- 미션 ----------
const MISSIONS = {
  city: [
    { kind: 'find', icon: '🔍', who: '보라', look: { shirt: '#a66bff', pants: '#ffffff', outfit: 'dress', hair: 'bun', hairColor: '#7a4b2a', eyes: 'big', acc: 'flower', skin: '#ffe3cc', scale: 0.8 }, text: "도시 어딘가에 있는 친구 '보라'를 찾아요" },
    { kind: 'shop', arg: 'icecream', icon: '🍦', text: '아이스크림 가게에서 아이스크림 받기' },
    { kind: 'ride', arg: ['firetruck'], icon: '🚒', text: '빨간 소방차를 찾아서 타 보기' },
    { kind: 'elevator', arg: 2, icon: '🛗', text: '빌딩 엘리베이터 타고 3층 놀이방 가기' },
    { kind: 'arcade', icon: '🎮', text: '오락실에서 게임 한 판 하기' },
    { kind: 'plant', n: 2, icon: '🌱', text: '텃밭에 씨앗 2개 심기' },
    { kind: 'friends', n: 3, icon: '🤝', text: '친구 3명과 손잡고 분수 공원 가기' },
    { kind: 'harvest', n: 2, icon: '🧺', text: '다 자란 채소 2개 수확하기' },
    { kind: 'high', icon: '🦸', text: '슈퍼맨이 되어 제일 높은 빌딩 옥상에 내려앉기' },
    { kind: 'ride', arg: ['bus'], icon: '🚌', text: '커다란 버스 운전해 보기' },
  ],
  country: [
    { kind: 'find', icon: '🔍', who: '농부 할아버지', look: { shirt: '#8d6e63', pants: '#3d5a80', outfit: 'overall', hair: 'cap', hairColor: '#e3b53a', deco: 'beard', eyes: 'happy', skin: '#f2c29b' }, text: '농장 어딘가에 있는 농부 할아버지 찾기' },
    { kind: 'ride', arg: ['tractor'], icon: '🚜', text: '트랙터 타고 부릉부릉 달려 보기' },
    { kind: 'plant', n: 3, icon: '🌱', text: '텃밭에 씨앗 3개 심기' },
    { kind: 'enterHouse', icon: '🏠', text: '' },
    { kind: 'arcade', icon: '🎮', text: '마을 오락실에서 게임 한 판 하기' },
    { kind: 'friends', n: 2, icon: '🤝', text: '친구 2명과 손잡고 연못 가기' },
    { kind: 'harvest', n: 3, icon: '🧺', text: '다 자란 채소 3개 수확하기' },
    { kind: 'high', icon: '🦸', text: '슈퍼맨이 되어 풍차 꼭대기보다 높이 날기' },
    { kind: 'ride', arg: ['bicycle'], icon: '🚲', text: '자전거 타고 씽씽 달리기' },
    { kind: 'shop', arg: 'bakery', icon: '🍞', text: '빵집에서 빵 받기' },
  ],
  beach: [
    { kind: 'find', icon: '🔍', who: '구조대원 하나', look: { shirt: '#e8384f', pants: '#ffd23f', hair: 'long', hairColor: '#c58c4e', acc: 'headphones', skin: '#e0a87c', eyes: 'wink' }, text: '바닷가 어딘가에 있는 구조대원 하나 찾기' },
    { kind: 'shop', arg: 'icecream', icon: '🍦', text: '아이스크림 가게에서 아이스크림 받기' },
    { kind: 'ride', arg: ['icecream'], icon: '🍦', text: '아이스크림 차 운전해 보기' },
    { kind: 'arcade', icon: '🎮', text: '오락실에서 게임 한 판 하기' },
    { kind: 'plant', n: 2, icon: '🌱', text: '텃밭에 씨앗 2개 심기' },
    { kind: 'high', icon: '🦸', text: '슈퍼맨이 되어 등대 꼭대기까지 날아가기' },
    { kind: 'enterHouse', icon: '🏠', text: '' },
    { kind: 'harvest', n: 2, icon: '🧺', text: '다 자란 채소 2개 수확하기' },
    { kind: 'ride', arg: ['motorbike'], icon: '🏍️', text: '오토바이 타고 바닷가 달리기' },
    { kind: 'friends', n: 3, icon: '🤝', text: '친구 3명과 손잡고 분수 광장 가기' },
  ],
  snow: [
    { kind: 'find', icon: '🔍', who: '산타 할아버지', look: { shirt: '#e8384f', pants: '#e8384f', hair: 'cap', hairColor: '#e8384f', deco: 'beard', eyes: 'happy', acc: 'backpack', skin: '#ffd9b8' }, text: '눈꽃 마을 어딘가에 있는 산타 할아버지 찾기' },
    { kind: 'shop', arg: 'toy', icon: '🧸', text: '장난감 가게에서 풍선이나 곰인형 받기' },
    { kind: 'ride', arg: ['firetruck'], icon: '🚒', text: '소방차 타고 출동하기' },
    { kind: 'arcade', icon: '🎮', text: '오락실에서 게임 한 판 하기' },
    { kind: 'friends', n: 3, icon: '🤝', text: '친구 3명과 손잡고 크리스마스 트리 가기' },
    { kind: 'plant', n: 2, icon: '🌱', text: '눈 속 마법 텃밭에 씨앗 2개 심기' },
    { kind: 'high', icon: '🦸', text: '슈퍼맨이 되어 트리 꼭대기 별까지 날기' },
    { kind: 'harvest', n: 2, icon: '🧺', text: '다 자란 채소 2개 수확하기' },
    { kind: 'shop', arg: 'bakery', icon: '🍞', text: '빵집에서 따끈한 빵 받기' },
    { kind: 'enterHouse', icon: '🏠', text: '' },
  ],
  skycity: [
    { kind: 'find', icon: '🔍', who: '구름 요정', look: { shirt: '#66d9ff', pants: '#ffffff', outfit: 'dress', hair: 'pigtail', hairColor: '#a29bfe', acc: 'wings', eyes: 'big', skin: '#ffe3cc', scale: 0.82 }, text: '하늘 도시 어딘가에 있는 구름 요정 찾기' },
    { kind: 'high', icon: '🦸', text: '슈퍼맨이 되어 구름 위 제일 높은 빌딩까지 날기' },
    { kind: 'shop', arg: 'icecream', icon: '🍦', text: '아이스크림 가게에서 구름 아이스크림 받기' },
    { kind: 'arcade', icon: '🎮', text: '하늘 오락실에서 게임 한 판 하기' },
    { kind: 'friends', n: 3, icon: '🤝', text: '친구 3명과 손잡고 공원 가기' },
  ],
  under: [
    { kind: 'find', icon: '🔍', who: '보석 탐험가', look: { shirt: '#9b5de5', pants: '#2d3436', outfit: 'jacket', hair: 'cap', hairColor: '#ffd23f', acc: 'backpack', eyes: 'sharp', skin: '#f5c9a3' }, text: '지하 도시 어딘가에 있는 보석 탐험가 찾기' },
    { kind: 'ride', arg: ['suv', 'truck'], icon: '🚙', text: '지하 탐험 차를 타고 달려 보기' },
    { kind: 'shop', arg: 'toy', icon: '🧸', text: '장난감 가게에서 선물 받기' },
    { kind: 'arcade', icon: '🎮', text: '지하 오락실에서 게임 한 판 하기' },
    { kind: 'friends', n: 3, icon: '🤝', text: '친구 3명과 손잡고 수정 공원 가기' },
  ],
};
// v3.2: 건물 이름표, 배, 보물섬 미션
MISSIONS.city.push(
  { kind: 'place', arg: 'hospital', icon: '🏥', text: '병원 간판을 찾아서 들어가 보기' },
  { kind: 'ride', arg: ['ambulance', 'police'], icon: '🚑', text: '구급차나 경찰차 타고 삐뽀삐뽀 출동하기' },
  { kind: 'ride', arg: BOATS, icon: '🚤', text: '⚓ 선착장에서 배 타고 바다로 나가기' },
  { kind: 'chest', icon: '💎', text: '배를 타고 보물섬에 가서 보물상자 열기' });
MISSIONS.beach.push(
  { kind: 'ride', arg: BOATS, icon: '⛵', text: '⚓ 선착장에서 배 타고 바다로 나가기' },
  { kind: 'chest', icon: '💎', text: '배를 타고 보물섬에 가서 보물상자 열기' });
MISSIONS.snow.push({ kind: 'ride', arg: ['suv', 'pickup'], icon: '🚙', text: '튼튼한 SUV나 픽업트럭 운전하기' });
MISSIONS.country.push({ kind: 'ride', arg: ['pickup'], icon: '🛻', text: '픽업트럭 짐칸에 친구 태우고 달리기' });
for (const k of ['city', 'beach']) MISSIONS[k].push({ kind: 'king', icon: '🐉', text: '🤿 바다에서 헤엄치다 잠수해서 용궁의 용왕님 만나기' });
for (const k in MISSIONS) MISSIONS[k].push({ kind: 'rocket', icon: '🚀', text: '🚀 우주 발사대에서 우주선 타고 화성에 가 보기' });
for (const k in MISSIONS) MISSIONS[k].push({ kind: 'pals', n: 4, icon: '❄️', text: '❄️ 우주선 타고 눈꽃별에 가서 동물 친구 4명 만나기' });
// 모든 지도의 마지막 미션: 우주 여행
for (const k in MISSIONS) MISSIONS[k].push({ kind: 'moon', icon: '🌙', text: '슈퍼맨으로 하늘 끝까지 날아 우주에 가서 달에 깃발 꽂기' });
const MS = { list: [], idx: 0, count: 0, def: null, npc: null, door: null, text: '', partyT: 0 };
function missionInit() {
  MS.list = MISSIONS[world.key];
  MS.idx = (save.mission[world.key] || 0) % MS.list.length;
  MS.npc = null;
  setupMission();
}
function setupMission() {
  const d = MS.def = MS.list[MS.idx];
  MS.count = 0; MS.text = d.text; MS.door = null; MS.pm = new Set();
  if (d.kind === 'find') {
    if (!MS.npc || MS.npc.name !== d.who) {
      const far = world.blocks.slice().sort((a, b) => Math.hypot(b.cx - P.pos.x, b.cz - P.pos.z) - Math.hypot(a.cx - P.pos.x, a.cz - P.pos.z));
      MS.npc = addPed(world, d.look, pick(far.slice(0, 3)), rand(0, 200), d.who);
    }
  }
  if (d.kind === 'enterHouse') {
    const houses = world.doors.filter(q => q.kind === 'house' && !q.shop);
    MS.door = houses.length ? pick(houses) : null;
    const cn = MS.door ? (COLOR_NAMES[MS.door.roof] || '예쁜') : '';
    MS.text = !MS.door ? '아무 집에나 들어가 보기' : MS.door.owner ? `${cn} 지붕 '${MS.door.owner}네 집'에 놀러 가기` : `${cn} 지붕 집을 찾아 들어가 보기`;
  }
  if (d.kind === 'chest' && world.island && world.island.chest.open) {
    // 이미 열린 상자는 다시 닫아 둬요
    const c = world.island.chest; c.open = false; c.t = 0; c.lid.rotation.x = 0; c.gold.visible = false;
  }
  renderMission();
}
function missionEvent(type, a) {
  const d = MS.def;
  if (!d || !playing) return;
  let ok = false;
  switch (d.kind) {
    case 'enterHouse': ok = type === 'enter' && (!MS.door || a === MS.door); break;
    case 'ride': ok = type === 'ride' && d.arg.includes(a.type); break;
    case 'elevator': ok = type === 'elevator' && a === d.arg; break;
    case 'shop': ok = type === 'shop' && a === d.arg; break;
    case 'arcade': ok = type === 'arcade'; break;
    case 'plant': ok = type === 'plant'; break;
    case 'harvest': ok = type === 'harvest'; break;
    case 'moon': ok = type === 'flag'; break;
    case 'place': ok = type === 'enter' && !!a.place && a.place.id === d.arg; break;
    case 'chest': ok = type === 'chest'; break;
    case 'rocket': ok = type === 'rocket' && a === 'mars'; break;
    case 'king': ok = type === 'king'; break;
    case 'pals': ok = type === 'meet' && !MS.pm.has(a); if (ok) MS.pm.add(a); break;
  }
  if (!ok) return;
  MS.count++;
  if (MS.count >= (d.n || 1)) completeMission(); else renderMission();
}
function missionTick(dt) {
  if (MS.partyT > 0) { MS.partyT -= dt; if (MS.partyT <= 0) renderMission(); }
  const d = MS.def;
  if (!d || INT.active || SPACE.mode) return;
  if (d.kind === 'find' && MS.npc && MS.npc.pos.distanceTo(P.pos) < 2.8) { say(MS.npc, `${myName()}야, 찾아줘서 고마워! 🎉`, 3); completeMission(); }
  else if (d.kind === 'friends' && P.comps.length >= d.n && world.landmark && Math.hypot(P.pos.x - world.landmark.x, P.pos.z - world.landmark.z) < 12) completeMission();
  else if (d.kind === 'friends' && P.comps.length !== MS.count) { MS.count = Math.min(P.comps.length, d.n); renderMission(); }
  else if (d.kind === 'high' && world.high) {
    const h = world.high;
    if (h.col) { const c = h.col; if (P.onGround && P.mode === 'walk' && P.pos.x > c.x0 && P.pos.x < c.x1 && P.pos.z > c.z0 && P.pos.z < c.z1 && P.pos.y >= c.roofY - 0.3) completeMission(); }
    else if (Math.hypot(P.pos.x - h.x, P.pos.z - h.z) < 14 && P.pos.y >= h.y - 1) completeMission();
  }
}
function completeMission() {
  save.stars = (save.stars | 0) + 1;
  MS.idx = (MS.idx + 1) % MS.list.length;
  save.mission[world.key] = MS.idx;
  store();
  Snd.fanfare(); P.cheerT = 1.8;
  PS.burst(P.pos.x, P.pos.y + 1.5, P.pos.z, 90, ['#ffd23f', '#ff6fae', '#3d9bff', '#34c759', '#ffffff'], 8);
  toast(MS.idx === 0 ? '🏆 모든 미션 성공! 정말 대단해요!' : `🎉 미션 성공! ⭐ +1 (모두 ${save.stars}개)`);
  $('mission').classList.add('done'); setTimeout(() => $('mission').classList.remove('done'), 1900);
  // 다음 미션은 바로 시작해요 (축하 화면만 잠깐 보여 줘요)
  setupMission();
  MS.partyT = 2.4;
  $('mIcon').textContent = '🎉'; $('mHead').textContent = '미션 성공!'; $('mText').textContent = `다음 미션: ${MS.text}`;
  $('mStars').textContent = `⭐ ${save.stars}`;
}
function renderMission() {
  const d = MS.def;
  if (!d || MS.partyT > 0) return;
  $('mIcon').textContent = d.icon;
  $('mHead').textContent = `🎯 미션 ${MS.idx + 1}/${MS.list.length}`;
  $('mText').textContent = MS.text + ((d.n || 1) > 1 ? ` (${Math.min(MS.count, d.n)}/${d.n})` : '');
  $('mStars').textContent = `⭐ ${save.stars | 0}`;
}
function showMissionList() {
  if (!MS.list.length) return;
  sheet(`🎯 ${MAPS[world.key].name} 미션`, MS.list.map((d, i) => ({
    icon: i < MS.idx ? '✅' : d.icon,
    label: i === MS.idx && MS.text ? MS.text : d.kind === 'enterHouse' ? '지붕 색깔 집 찾아 들어가기' : d.text,
    on: i === MS.idx, done: i < MS.idx,
  })));
}
function missionTarget() {
  const d = MS.def;
  if (!d) return null;
  const nearest = (arr, f) => { let b = null, bd = 1e9; for (const o of arr) { const p = f(o); const dd = Math.hypot(p.x - P.pos.x, p.z - P.pos.z); if (dd < bd) { bd = dd; b = p; } } return b; };
  switch (d.kind) {
    case 'find': return MS.npc ? { x: MS.npc.pos.x, y: MS.npc.pos.y + 2.6, z: MS.npc.pos.z } : null;
    case 'enterHouse': return MS.door ? { x: MS.door.x, y: MS.door.y + 3, z: MS.door.z } : null;
    case 'ride': {
      if (P.mode === 'drive') return null;
      return nearest(world.vehicles.filter(v => v.parked && d.arg.includes(v.type)), v => ({ x: v.pos.x, y: v.y + 4, z: v.pos.z }));
    }
    case 'elevator': return nearest(world.doors.filter(q => q.kind === 'building' && !q.shop), q => ({ x: q.x, y: q.y + 3, z: q.z }));
    case 'shop': case 'arcade': { const k = d.kind === 'arcade' ? 'arcade' : d.arg; const q = world.doors.find(o => o.shop === k); return q ? { x: q.x, y: q.y + 3, z: q.z } : null; }
    case 'plant': case 'harvest': return world.garden ? { x: world.garden.x, y: 3.5, z: world.garden.z } : null;
    case 'friends': return world.landmark ? { x: world.landmark.x, y: 6, z: world.landmark.z } : null;
    case 'high': return world.high ? { x: world.high.x, y: world.high.y + 3, z: world.high.z } : null;
    case 'king': return world.seaZ !== undefined ? { x: world.size / 2, y: 4, z: world.seaZ + 18 } : null;
    case 'pals': case 'rocket': return world.pad ? { x: world.pad.x, y: 14, z: world.pad.z } : null;
    case 'place': { const q = world.doors.find(o => o.place && o.place.id === d.arg); return q ? { x: q.x, y: q.y + 3, z: q.z } : null; }
    case 'chest': {
      if (!world.island) return null;
      const c = world.island.chest;
      if (P.mode !== 'drive' && P.pos.z < world.seaZ && world.dock) return { x: world.dock.x, y: 3.5, z: world.dock.z };
      return { x: c.x, y: 2.6, z: c.z };
    }
  }
  return null;
}
const marker = (() => {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: '#ffd23f', fog: false, transparent: true, opacity: 0.95 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 16), m); cone.rotation.x = Math.PI; g.add(cone);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.09, 8, 28), m); ring.rotation.x = Math.PI / 2; ring.position.y = 0.9; g.add(ring);
  g.visible = false; scene.add(g);
  return g;
})();
function updateMarker() {
  let t = playing && !INT.active && !SPACE.mode ? (wonTarget() || jobTarget() || advTarget() || missionTarget()) : null;
  if (!t && playing && !INT.active && typeof PARENTS !== 'undefined') {
    const here = SPACE.mode || 'town';
    for (const k of ['mom', 'dad']) {
      if (PARENTS[k].loc === here) { t = { x: PARENTS[k].pos.x, y: PARENTS[k].pos.y + 2.6, z: PARENTS[k].pos.z }; break; }
    }
  }
  marker.visible = !!t && Math.hypot(t.x - P.pos.x, t.z - P.pos.z) > 4;
  if (!marker.visible) return;
  const far = Math.hypot(t.x - camera.position.x, t.z - camera.position.z);
  marker.position.set(t.x, t.y + Math.sin(time * 3) * 0.3, t.z);
  marker.rotation.y = time * 2;
  marker.scale.setScalar(clamp(far / 25, 1, 5));
}

// ---------- 화면 ----------
const MODE_TXT = { burrow: '⛏️ 땅굴 파는 중', ufo: '🛸 UFO 타는 중', bubble: '🫧 비눗방울 타는 중', swing: '🙌 그네 타는 중', seesaw: '⚖️ 시소 타는 중', fish: '🎣 낚시 중', lsurf: '🏄 용암 서핑 중', hslide: '🌈 미끄럼틀 슝~', train: '🚂 기차 운전 중', walk: '🚶 걷는 중', fly: '🦸 나는 중', fall: '🪂 내려가는 중', transform: '✨ 변신 중!', drive: '🚗 운전 중', rest: '😌 쉬는 중', elev: '🛗 이동 중', script: '🎢 슝~', zip: '🕸️ 거미줄 타는 중', ride: '🎢 타는 중', dive: '🤿 헤엄치는 중', cloud: '☁️ 그림 타고 나는 중', dinoride: '🦕 공룡 타는 중', coaster: '🎢 롤러코스터 타는 중' };
let uiKey = '';
function setBtn(id, show, ic, lb) {
  const el = $(id);
  el.classList.toggle('hidden', !show);
  if (show && ic !== undefined) { el.children[0].textContent = ic; el.children[1].textContent = lb; }
}
function updateUI() {
  interact = findInteract();
  const mode = P.mode;
  const key = mode + '|' + (interact ? interact.type + interact.label : '') + '|' + P.comps.length + '|' + INT.active + '|' + INT.floor + '|' + SPACE.mode + '|' + P.swim + '|' + P.run + '|' + SPACE.spd + '|' + P.hero + '|' + curAvatar().hero + '|' + GAME.on + GAME.kind + '|' + JOB.on + JOB.kind + '|' + BLK.on + '|' + P.tempHero + '|' + PAINT.on;
  if (key === uiKey) return;
  uiKey = key;
  if (interact) setBtn('bMain', true, interact.icon, interact.label); else setBtn('bMain', false);
  const ht = heroType(), H = HEROES[ht];
  setBtn('bHero', !INT.active && (mode === 'walk' || mode === 'fly' || mode === 'fall') && !(mode === 'walk' && P.swim), H.icon, mode === 'fly' || (P.hero && !isFlyHero(ht)) ? '변신 풀기' : '변신');
  setBtn('bPow', !!(P.hero && H.pow && !INT.active && SPACE.mode !== 'space' && (mode === 'walk' || (ht === 'iron' && mode === 'fly'))), H.pow ? H.pow[0] : '', H.pow ? H.pow[1] : '');
  setBtn('bJump', mode === 'walk' && !P.swim);
  setBtn('bRun', (mode === 'walk' && !P.swim) || mode === 'dive');
  setBtn('bSpd', mode === 'fly' && SPACE.mode === 'space', ['', '🚀', '🚀', '🚀'][SPACE.spd], `속도 x${SPACE.spd}`);
  $('bSpd').classList.toggle('lit', SPACE.spd > 1);
  if (GAME.on && GAME.kind === 'snow') setBtn('bPow', mode === 'walk', '❄️', '눈 던지기');
  if (JOB.on && JOB.kind === 'fire') setBtn('bPow', mode === 'walk' || (mode === 'drive' && P.vehicle === JOB.car), '💦', '물대포');
  if (PAINT.on) setBtn('bPow', mode === 'walk' || mode === 'fly', '🖌️', '물감 쏘기');
  if (INT.active && INT.kind === 'water') setBtn('bPow', mode === 'walk', '💦', '물총');
  if (BLK.on) setBtn('bPow', false);
  setBtn('bUp', mode === 'fly' || mode === 'dive' || mode === 'cloud'); setBtn('bDown', mode === 'fly' || mode === 'dive' || mode === 'cloud');
  const v = P.vehicle;
  setBtn('bHorn', mode === 'drive' || mode === 'train', mode === 'train' ? '🚂' : v && v.vt.siren ? '🚨' : v && v.vt.pedal ? '🔔' : '📣', mode === 'train' ? '뿌뿌' : v && v.vt.siren ? '사이렌' : v && v.vt.pedal ? '따르릉' : '빵빵');
  setBtn('bLet', P.comps.length > 0 && mode !== 'drive' && !INT.active);
  $('speed').classList.toggle('hidden', mode !== 'drive');
  let mt = mode === 'drive' ? `${v.vt.icon} ${v.vt.name} 운전 중` : MODE_TXT[mode] || '';
  if (mode === 'walk' && P.swim) mt = '🏊 수영 중';
  else if (mode === 'walk' && P.run && !INT.active) mt = '🏃 달리는 중';
  else if (mode === 'walk' && P.hero && !isFlyHero(ht)) mt = `${H.icon} ${H.name}`;
  const sn = XW[SPACE.mode] ? `${XW[SPACE.mode].icon} ${XW[SPACE.mode].name}` : SPACE.mode === 'mars' ? '🔴 화성' : SPACE.mode === 'snow' ? '❄️ 눈꽃별' : SPACE.mode === 'sea' ? '🐠 바닷속 마을' : '🌙 달';
  if (mode === 'rocket') mt = '🚀 우주선 비행 중';
  else if (mode === 'sled') mt = '🛷 눈썰매 타는 중';
  else if (SPACE.mode) mt = SPACE.mode === 'space' ? `🌌 우주 여행 중${SPACE.spd > 1 ? ' x' + SPACE.spd : ''}` : mode === 'walk' ? `${sn} 산책 중` : mode === 'fly' ? `${sn} 위를 나는 중` : mode === 'dive' ? `${sn} 헤엄치는 중` : mode === 'cloud' || mode === 'dinoride' ? MODE_TXT[mode] : mt;
  else if (INT.active && mode === 'walk') mt =INT.kind === 'shop' ? `${SHOPS[INT.door.shop].icon} ${SHOPS[INT.door.shop].name}` : INT.kind === 'tower' ? `${FLOOR_ICONS[INT.floor]} ${FLOOR_NAMES[INT.floor]}` : INT.door.place && FUN_BUILD[INT.door.place.id] ? `${INT.door.place.icon} ${INT.door.place.name}` : INT.kind === 'home' ? (INT.door.homeOf ? `⭐ ${INT.door.homeOf.name}네 집` : '⭐ 우리 집') : INT.kind === 'palace' ? '🐉 용궁' : INT.kind === 'friend' ? `${FRIENDS[INT.door.friend].icon} ${FRIENDS[INT.door.friend].name}네 집` : '🏠 집 안';
  $('modeChip').textContent = mt;
  $('friendChip').classList.toggle('hidden', !P.comps.length);
  $('friendChip').textContent = `🤝 ${P.comps.length}명`;
}
const mini = $('mini'), mctx = mini.getContext('2d');
function drawMini() {
  mctx.clearRect(0, 0, 300, 300);
  mctx.save();
  mctx.beginPath(); mctx.roundRect ? mctx.roundRect(0, 0, 300, 300, 46) : mctx.rect(0, 0, 300, 300); mctx.clip();
  if (SPACE.mode) { drawSpaceMini(mctx); mctx.restore(); return; }
  if (INT.active && INT.spaceMode) {
    // 눈꽃별 친구네 집 안
    mctx.fillStyle = '#eaf4ff'; mctx.fillRect(0, 0, 300, 300);
    mctx.font = '110px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; mctx.textAlign = 'center'; mctx.textBaseline = 'middle';
    mctx.fillText(INT.door.palace ? '🐉' : INT.door.friend ? FRIENDS[INT.door.friend].icon : '🏠', 150, 160); mctx.restore(); return;
  }
  mctx.globalAlpha = 0.92; mctx.drawImage(miniBase, 0, 0); mctx.globalAlpha = 1;
  for (const v of world.vehicles) {
    const [x, y] = miniXY(v.pos.x, v.pos.z);
    mctx.fillStyle = v.tr ? 'rgba(40,40,60,0.7)' : '#ff8a3d';
    mctx.beginPath(); mctx.arc(x, y, v.tr ? 4 : 6, 0, 7); mctx.fill();
    if (!v.tr) { mctx.strokeStyle = '#fff'; mctx.lineWidth = 2; mctx.stroke(); }
  }
  const t = jobTarget() || advTarget() || missionTarget();
  if (t) {
    const [x, y] = miniXY(t.x, t.z);
    mctx.fillStyle = '#ffd23f'; mctx.strokeStyle = '#7a5a00'; mctx.lineWidth = 2;
    mctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 5 : 12) * (1 + Math.sin(time * 5) * 0.15); mctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    mctx.closePath(); mctx.fill(); mctx.stroke();
  }
  miniExtras(mctx);
  for (const c of P.comps) { if (INT.active) break; const [x, y] = miniXY(c.pos.x, c.pos.z); mctx.fillStyle = '#ff6fae'; mctx.beginPath(); mctx.arc(x, y, 5, 0, 7); mctx.fill(); }
  const pp = INT.active ? INT.door : P.mode === 'drive' ? P.vehicle.pos : P.pos;
  const hd = INT.active ? INT.door.ry : P.mode === 'drive' ? P.vehicle.heading : P.heading;
  const [x, y] = miniXY(pp.x, pp.z);
  mctx.translate(x, y); mctx.rotate(-hd);
  mctx.fillStyle = '#7c5cff'; mctx.strokeStyle = '#fff'; mctx.lineWidth = 3;
  mctx.beginPath(); mctx.moveTo(0, 14); mctx.lineTo(10, -9); mctx.lineTo(0, -4); mctx.lineTo(-10, -9); mctx.closePath(); mctx.fill(); mctx.stroke();
  mctx.restore();
}

// ---------- 캐릭터 만들기 ----------
const CR = { open: false, look: null, edit: -1, tab: 'face', r: null, sc: null, cam: null, person: null, yaw: 0, drag: null };
const CR_TABS = [['face', '😊 얼굴'], ['eyes', '👀 눈코입'], ['hair', '💇 머리'], ['top', '👕 윗옷'], ['bottom', '👖 아래옷'], ['acc', '🎀 꾸미기'], ['hero', '🦸 히어로'], ['pet', '🐾 펫·생일']];
const CR_OPTS = {
  face: [['skin', '피부색', 'color', SKINS],
    ['face', '얼굴형', 'chips', [['round', '🙂 동글'], ['oval', '🥚 갸름'], ['long', '📏 길쭉'], ['wide', '😊 넓적'], ['baby', '👶 아기']]],
    ['deco', '얼굴 꾸미기', 'chips', [['blush', '🌸 볼터치'], ['cheek', '🍎 빨간 볼'], ['freckles', '🟤 주근깨'], ['mole', '• 점'], ['star', '⭐ 별 스티커'], ['heart', '❤️ 하트'], ['bandaid', '🩹 반창고'], ['whisker', '🐱 고양이 수염'], ['mustache', '👨 콧수염'], ['beard', '🎅 하얀 수염'], ['none', '없음']]]],
  eyes: [['eyes', '눈 모양', 'chips', [['round', '👀 동글'], ['big', '✨ 반짝'], ['cute', '🥺 초롱초롱'], ['lash', '👁️ 속눈썹'], ['sharp', '😎 멋진 눈'], ['happy', '😊 웃는 눈'], ['sleepy', '😪 졸린 눈'], ['wink', '😉 윙크'], ['star', '🤩 별 눈'], ['dot', '• 콩 눈']]],
    ['eyeColor', '눈동자 색', 'color', EYE_COLORS],
    ['brows', '눈썹', 'chips', [['soft', '〰️ 부드러운'], ['thick', '➖ 진한'], ['straight', '▬ 일자'], ['arch', '🌈 둥근'], ['worried', '🥺 순한'], ['brave', '😠 씩씩한'], ['none', '없음']]],
    ['nose', '코', 'chips', [['dot', '• 콕'], ['small', '‥ 콧구멍'], ['round', '● 동글'], ['tall', '👃 오똑'], ['button', '🌸 분홍'], ['none', '없음']]],
    ['mouth', '입', 'chips', [['smile', '🙂 웃음'], ['grin', '😁 활짝'], ['open', '😮 오!'], ['lips', '👄 입술'], ['kiss', '😗 뽀뽀'], ['smirk', '😏 씩'], ['tongue', '😛 메롱'], ['cat', '😺 고양이']]],
    ['lips', '입술 색', 'chips', [['none', '그대로'], ['pink', '💗 분홍'], ['red', '❤️ 빨강'], ['coral', '🧡 산호'], ['berry', '💜 자두']]]],
  hair: [['hair', '머리 모양', 'chips', [['short', '짧은 머리'], ['side', '가르마'], ['spiky', '뾰족'], ['mohawk', '닭벼슬'], ['curly', '곱슬'], ['afro', '뽀글뽀글'], ['long', '긴 머리'], ['wavy', '웨이브'], ['bob', '단발'], ['ponytail', '포니테일'], ['pigtail', '양갈래'], ['braids', '땋은 머리'], ['bun', '똥머리'], ['cap', '🧢 모자'], ['bald', '민머리']]],
    ['hairColor', '머리 색', 'color', HAIRS]],
  top: [['outfit', '윗옷', 'chips', [['tee', '👕 반팔 티'], ['longtee', '👚 긴팔 티'], ['shirt', '👔 셔츠'], ['hoodie', '🧥 후드티'], ['sweater', '🧶 니트'], ['jacket', '🧥 재킷'], ['sporty', '🏃 운동복'], ['dress', '👗 원피스'], ['overall', '👖 멜빵'], ['suit', '🤵 정장'], ['hanbok', '🎎 한복']]],
    ['shirt', '옷 색', 'color', SHIRTS],
    ['pattern', '무늬', 'chips', [['plain', '없음'], ['stripe', '〰️ 줄무늬'], ['dots', '⚪ 땡땡이'], ['check', '🏁 체크'], ['star', '⭐ 별'], ['heart', '💗 하트'], ['flower', '🌼 꽃'], ['camo', '🌿 얼룩']]],
    ['shirt2', '무늬·포인트 색', 'color', ['#ffffff', '#2d3436', '#ffd23f', '#e8384f', '#3d9bff', '#34c759', '#ff8fc8', '#a66bff']],
    ['print', '가슴 그림', 'chips', [['none', '없음'], ['star', '⭐'], ['heart', '❤️'], ['smile', '😊'], ['rainbow', '🌈'], ['dino', '🦖'], ['car', '🚗'], ['rocket', '🚀'], ['cat', '🐱'], ['bunny', '🐰'], ['ball', '⚽']]]],
  bottom: [['bottom', '아래옷', 'chips', [['pants', '👖 긴바지'], ['jeans', '👖 청바지'], ['shorts', '🩳 반바지'], ['skirt', '👗 치마']]],
    ['pants', '바지·치마 색', 'color', PANTS.concat(['#ff8fc8', '#ffffff', '#e8384f', '#34c759', '#ffd23f'])],
    ['shoeType', '신발', 'chips', [['sneaker', '👟 운동화'], ['boots', '🥾 부츠'], ['sandal', '🩴 샌들'], ['formal', '👞 구두']]],
    ['shoes', '신발 색', 'color', ['#ffffff', '#2d3436', '#5b3a29', '#e8384f', '#3d9bff', '#ff6fae', '#ffd23f', '#34c759']]],
  acc: [['glasses', '안경', 'chips', [['none', '없음'], ['round', '👓 동그란'], ['square', '🤓 네모'], ['sun', '🕶️ 선글라스'], ['pink', '💗 분홍'], ['gold', '✨ 금테']]],
    ['acc', '장식', 'chips', [['none', '없음'], ['backpack', '🎒 가방'], ['bow', '🎀 리본'], ['crown', '👑 왕관'], ['headphones', '🎧 헤드폰'], ['flower', '🌼 꽃핀'], ['beanie', '🧢 털모자'], ['scarf', '🧣 목도리'], ['necklace', '📿 목걸이'], ['wings', '🧚 요정 날개']]]],
  hero: [['hero', '나의 히어로 능력 (게임에서 변신 버튼을 눌러요)', 'chips', Object.entries(HEROES).map(([k, h]) => [k, `${h.icon} ${h.name} · ${h.power}`])]],
  pet: [['pet', '나의 반려동물 (어디든 졸졸 따라와요)', 'chips', [['none', '없음']].concat(Object.entries(PET_TYPES).map(([k, t]) => [k, `${t.icon} ${t.name}`]))],
    ['petName', '반려동물 이름', 'chips', PET_NAMES.map(n => [n, n])],
    ['bmon', '🎂 내 생일 (월) — 생일날 마을에서 파티가 열려요', 'chips', [['', '모름']].concat(Array.from({ length: 12 }, (_, i) => [String(i + 1), `${i + 1}월`]))],
    ['bday', '🎂 내 생일 (일)', 'chips', [['', '모름']].concat(Array.from({ length: 31 }, (_, i) => [String(i + 1), `${i + 1}일`]))]],
};
function randomLook() {
  const l = {};
  for (const tab in CR_OPTS) for (const [k, , type, vals] of CR_OPTS[tab]) { const v = pick(vals); l[k] = type === 'color' ? v : v[0]; }
  return l;
}
function openCreator(editIdx = -1) {
  Snd.init(); Snd.click();
  CR.edit = editIdx;
  CR.look = Object.assign({}, LOOK_DEFAULT, editIdx >= 0 ? save.customs[editIdx] : randomLook());
  if (editIdx < 0) CR.look.name = '';
  $('cname').value = CR.look.name || '';
  $('cDel').classList.toggle('hidden', editIdx < 0);
  CR.tab = 'face'; CR.open = true; CR.yaw = 0.3;
  $('creator').classList.add('show');
  if (!CR.cvInit) {
    CR.cvInit = true;
    crSetup();
    const cv = $('cprev');
    cv.addEventListener('pointerdown', e => { CR.drag = e.clientX; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
    cv.addEventListener('pointermove', e => { if (CR.drag !== null) { CR.yaw += (e.clientX - CR.drag) * 0.012; CR.drag = e.clientX; } });
    ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { CR.drag = null; }));
  }
  renderCreatorUI(); rebuildPreview();
}
// 미리보기 3D (캐릭터 만들기와 얼굴 사진에 같이 써요)
function crSetup() {
  if (CR.r) return;
  CR.r = new THREE.WebGLRenderer({ canvas: $('cprev'), antialias: true, alpha: true, preserveDrawingBuffer: true });
  CR.r.outputColorSpace = THREE.SRGBColorSpace;
  CR.sc = new THREE.Scene();
  CR.sc.add(new THREE.HemisphereLight(0xffffff, 0xb89cff, 2.2));
  const dl = new THREE.DirectionalLight(0xffffff, 2.2); dl.position.set(2, 4, 3); CR.sc.add(dl);
  CR.ped = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.18, 32), mat('#ffffff', { roughness: 0.4 })); CR.ped.position.y = -0.09; CR.sc.add(CR.ped);
  CR.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
}
const THUMBS = {};
function avatarThumb(a) {
  const key = JSON.stringify(a);
  if (THUMBS[key] !== undefined) return THUMBS[key];
  try {
    crSetup();
    const p = makePerson(Object.assign({}, a, { scale: 1 }));
    pose(p, 'idle', 1, 0); p.g.rotation.y = 0.25;
    CR.sc.add(p.g); CR.ped.visible = false;
    CR.r.setPixelRatio(1); CR.r.setSize(128, 128, false);
    CR.cam.aspect = 1; CR.cam.fov = 32; CR.cam.updateProjectionMatrix();
    CR.cam.position.set(0, 1.66, 1.75); CR.cam.lookAt(0, 1.56, 0);
    CR.r.render(CR.sc, CR.cam);
    THUMBS[key] = CR.r.domElement.toDataURL('image/png');
    CR.sc.remove(p.g); CR.ped.visible = true;
  } catch (e) { THUMBS[key] = ''; }
  return THUMBS[key];
}
function closeCreator() { CR.open = false; $('creator').classList.remove('show'); }
function rebuildPreview() {
  if (CR.person) CR.sc.remove(CR.person.g);
  // 히어로 칸에서는 변신한 모습을 보여줘요
  const hl = CR.tab === 'hero' ? heroLookFor(HEROES[CR.look.hero] ? CR.look.hero : 'super', CR.look) : CR.look;
  CR.person = makePerson(Object.assign({}, hl, { scale: 1 }));
  if (CR.petG) { CR.sc.remove(CR.petG); CR.petG = null; }
  if (CR.tab === 'pet' && PET_TYPES[CR.look.pet]) { const pt = makePet(CR.look.pet, CR.look.petName); scene.remove(pt.g); pt.g.visible = true; pt.g.position.set(0.85, 0, 0.35); pt.g.rotation.y = -0.4; CR.sc.add(pt.g); CR.petG = pt.g; }
  if (CR.tab === 'hero') { const ht = HEROES[CR.look.hero] ? CR.look.hero : 'super'; heroExtras(CR.person, ht); if (ht === 'super') { const cape = new THREE.Mesh(PG.cape, mat('#e8384f', { side: THREE.DoubleSide })); cape.position.set(0, 0.36, -0.26); cape.rotation.x = -0.25; CR.person.b.add(cape); } }
  CR.sc.add(CR.person.g);
}
function renderCreatorUI() {
  const tabs = $('ctabs'); tabs.textContent = '';
  for (const [k, lb] of CR_TABS) {
    const b = document.createElement('button'); b.className = 'ctab' + (CR.tab === k ? ' on' : ''); { const sp = lb.indexOf(' '); b.innerHTML = '<b></b><span></span>'; b.children[0].textContent = lb.slice(0, sp); b.children[1].textContent = lb.slice(sp + 1); }
    b.addEventListener('click', () => { Snd.click(); const was = CR.tab; CR.tab = k; renderCreatorUI(); if ((was === 'hero') !== (k === 'hero') || (was === 'pet') !== (k === 'pet')) rebuildPreview(); });
    tabs.appendChild(b);
  }
  const box = $('copts'); box.textContent = '';
  if (CR.tab === 'face') {
    const grp = document.createElement('div'); grp.className = 'cgroup';
    const p = document.createElement('p'); p.textContent = '내 사진 / AI 얼굴 이미지'; grp.appendChild(p);
    const row = document.createElement('div'); row.className = 'crow';
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none';
    inp.addEventListener('change', () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      const r = new FileReader();
      r.onload = () => {
        const img = new Image();
        img.onload = () => {
          const cv = document.createElement('canvas'); cv.width = 192; cv.height = 192;
          const g = cv.getContext('2d'), s = Math.min(img.width, img.height);
          g.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 192, 192);
          try {
            const d = g.getImageData(72, 96, 48, 32).data;
            let rr = 0, gg = 0, bb = 0, n = d.length / 4;
            for (let i = 0; i < d.length; i += 4) { rr += d[i]; gg += d[i + 1]; bb += d[i + 2]; }
            CR.look.skin = '#' + [rr / n, gg / n, bb / n].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
          } catch (_) {}
          CR.look.facePhoto = cv.toDataURL('image/jpeg', 0.78);
          Snd.fanfare(); renderCreatorUI(); rebuildPreview();
        };
        img.src = r.result;
      };
      r.readAsDataURL(f);
    });
    const pickBtn = document.createElement('button'); pickBtn.className = 'cchip' + (CR.look.facePhoto ? ' on' : '');
    pickBtn.textContent = CR.look.facePhoto ? '📷 얼굴 사진 바꾸기' : '📷 내 사진으로 얼굴 만들기';
    pickBtn.addEventListener('click', () => { Snd.click(); inp.click(); });
    row.append(inp, pickBtn);
    if (CR.look.facePhoto) {
      const delBtn = document.createElement('button'); delBtn.className = 'cchip'; delBtn.textContent = '🗑️ 사진 지우기';
      delBtn.addEventListener('click', () => { Snd.click(); delete CR.look.facePhoto; renderCreatorUI(); rebuildPreview(); });
      row.appendChild(delBtn);
    }
    grp.appendChild(row); box.appendChild(grp);
  }
  for (const [key, label, type, vals] of CR_OPTS[CR.tab]) {
    const grp = document.createElement('div'); grp.className = 'cgroup';
    const p = document.createElement('p'); p.textContent = label; grp.appendChild(p);
    const row = document.createElement('div'); row.className = 'crow';
    for (const v of vals) {
      const b = document.createElement('button');
      if (type === 'color') { b.className = 'sw' + (CR.look[key] === v ? ' on' : ''); b.style.background = v; }
      else { b.className = 'cchip' + (CR.look[key] === v[0] ? ' on' : ''); b.textContent = v[1]; }
      b.addEventListener('click', () => { Snd.click(); CR.look[key] = type === 'color' ? v : v[0]; renderCreatorUI(); rebuildPreview(); });
      row.appendChild(b);
    }
    grp.appendChild(row); box.appendChild(grp);
  }
}
function renderCreator(dt) {
  const cv = $('cprev'), w = cv.clientWidth, h = cv.clientHeight;
  if (!w || !h) return;
  if (cv.width !== Math.round(w * Math.min(devicePixelRatio, 2)) || cv.height !== Math.round(h * Math.min(devicePixelRatio, 2))) {
    CR.r.setPixelRatio(Math.min(devicePixelRatio, 2)); CR.r.setSize(w, h, false);
    CR.cam.aspect = w / h; CR.cam.updateProjectionMatrix();
  }
  // 얼굴·머리를 꾸밀 때는 얼굴을 크게, 옷을 고를 때는 온몸을 보여줘요
  const close = CR.tab === 'face' || CR.tab === 'eyes' || CR.tab === 'hair';
  CR.z = damp(CR.z || 0, close ? 1 : 0, 6, dt);
  if (CR.drag === null) CR.yaw = close ? angDamp(CR.yaw, Math.sin(time * 0.7) * 0.6, 2, dt) : CR.yaw + dt * 0.5;
  CR.person.phase += dt * 2;
  pose(CR.person, !close && Math.sin(time * 0.7) > 0.6 ? 'wave' : 'idle', 1, time);
  CR.person.g.rotation.y = CR.yaw;
  const far = Math.max(4.6, 2.4 / Math.min(1, CR.cam.aspect) + 1.8), near = Math.max(2.3, 1.4 / Math.min(1, CR.cam.aspect) + 0.9);
  CR.cam.position.set(0, lerp(1.25, 1.6, CR.z), lerp(far, near, CR.z)); CR.cam.lookAt(0, lerp(1.0, 1.48, CR.z), 0);
  CR.r.render(CR.sc, CR.cam);
}
$('cRand').addEventListener('click', () => { Snd.click(); const n = CR.look.name; CR.look = Object.assign({}, LOOK_DEFAULT, randomLook(), { name: n }); renderCreatorUI(); rebuildPreview(); });
$('cCancel').addEventListener('click', () => { Snd.click(); closeCreator(); });
$('cDel').addEventListener('click', () => {
  Snd.click();
  save.customs.splice(CR.edit, 1); save.avatar = 0; store();
  closeCreator(); buildPlayer(); renderAvatars();
});
$('cOk').addEventListener('click', () => {
  const name = $('cname').value.trim().slice(0, 8) || '나';
  const look = Object.assign({}, CR.look, { name, scale: 1 });
  look.emoji = look.outfit === 'hanbok' ? '👘' : ['long', 'pigtail', 'bob', 'bun', 'ponytail', 'braids', 'wavy'].includes(look.hair) || look.outfit === 'dress' ? '👧' : look.hair === 'cap' ? '🧢' : '👦';
  if (CR.edit >= 0) { save.customs[CR.edit] = look; save.avatar = DEFAULT_AVATARS.length + CR.edit; }
  else { save.customs.push(look); save.avatar = DEFAULT_AVATARS.length + save.customs.length - 1; }
  store();
  Snd.fanfare();
  closeCreator(); buildPlayer(); renderAvatars();
});

// ---------- 메뉴 ----------
const avBox = $('avatars'), mapBox = $('mapsel');
// 🏎️ 카트 게임에서도 내 캐릭터와 펫이 함께 달려요
function saveCityMe() {
  try { const a = curAvatar(), f = avatarThumb(a); if (f) localStorage.setItem('city.me', JSON.stringify({ name: myName(), face: f, pet: a.pet || null })); } catch (e) {}
  // 🏙️ 카트 '미래 도시' 맵에 내 집과 우리 동네 가게가 나와요
  try {
    if (!world || !world.doors) { setTimeout(saveCityMe, 2000); return; }
    const shops = [];
    for (const d of world.doors) {
      const q = d.shop ? SHOPS[d.shop] : d.place;
      if (q && q.name && !shops.some(x => x[0] === q.name)) shops.push([q.name, q.icon || '🏪', q.bg || '#3d9bff', q.fg || '#ffffff']);
      if (shops.length >= 10) break;
    }
    localStorage.setItem('city.kart', JSON.stringify({ name: myName(), wall: myHome().wall, shops }));
  } catch (e) {}
}
function renderAvatars() {
  setTimeout(saveCityMe, 0);
  const keep = avBox.scrollTop;
  avBox.textContent = '';
  // ➕ 만들기는 맨 앞에 두어서 언제나 보여요
  const mk = document.createElement('button'); mk.className = 'av make'; mk.innerHTML = '➕<span>만들기</span>';
  mk.addEventListener('click', () => openCreator(-1));
  avBox.appendChild(mk);
  allAvatars().forEach((a, i) => {
    const b = document.createElement('button'); b.className = 'av' + (i === save.avatar ? ' sel' : '');
    b.innerHTML = `<span class="em"></span><span><i></i><b class="nm"></b></span>`;
    const th = avatarThumb(a);
    if (th) { const im = document.createElement('img'); im.src = th; im.alt = ''; b.querySelector('.em').appendChild(im); }
    else b.querySelector('.em').textContent = a.emoji || '🙂';
    b.querySelector('i').style.background = a.shirt;
    b.querySelector('.nm').textContent = a.name;
    b.addEventListener('click', () => { Snd.init(); Snd.click(); save.avatar = i; store(); buildPlayer(); renderAvatars(); });
    if (i >= DEFAULT_AVATARS.length && i === save.avatar) {
      const ed = document.createElement('span'); ed.className = 'ed'; ed.textContent = '✏️'; ed.style.display = 'flex'; ed.style.alignItems = 'center'; ed.style.justifyContent = 'center';
      ed.addEventListener('click', e => { e.stopPropagation(); openCreator(i - DEFAULT_AVATARS.length); });
      b.appendChild(ed);
    }
    avBox.appendChild(b);
  });
  avBox.scrollTop = keep;
  $('starChip').textContent = `⭐ ${save.stars | 0} · 🧺 ${harvestTotal()}`;
}
function renderMaps() {
  mapBox.textContent = '';
  MAP_KEYS.forEach(k => {
    const m = MAPS[k], b = document.createElement('button'); b.className = 'mp' + (save.map === k ? ' sel' : ''); b.style.background = m.grad;
    b.innerHTML = `<div class="mi"></div><b></b><small></small><span class="prog"></span>`;
    b.querySelector('.mi').textContent = m.icon; b.querySelector('b').textContent = m.name; b.querySelector('small').textContent = m.desc;
    b.querySelector('.prog').textContent = `🎯 ${(save.mission[k] || 0)}/${MISSIONS[k].length}`;
    b.addEventListener('click', () => { Snd.init(); Snd.click(); if (save.map === k) return; save.map = k; store(); renderMaps(); loadMap(k); });
    mapBox.appendChild(b);
  });
}
// 같은 지도는 어느 휴대폰에서나 똑같이 만들어져요 (친구랑 같이 놀 때 건물 자리가 같도록)
function buildWorldSeeded(k) {
  const orig = Math.random; Math.random = srand(1234 + [...String(k)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) % 100000);
  LAMP_PTS = []; HOME.key = '';
  try { buildWorld(k); } finally { Math.random = orig; }
}
function loadMap(k) {
  $('loading').classList.remove('done');
  setTimeout(() => { buildWorldSeeded(k); $('loading').classList.add('done'); }, 40);
}
const Q_ORDER = ['low', 'normal', 'high', 'ultra'];
$('qBtn').addEventListener('click', () => {
  Snd.click();
  const i = Q_ORDER.indexOf(save.quality);
  save.quality = Q_ORDER[(i + 1) % Q_ORDER.length];
  store();
  applyQuality();
  if (typeof koSpeak === 'function') koSpeak($('qBtn').textContent);
});
function updateCallBtn() {
  const b = $('callBtn');
  if (b) b.textContent = save.nightCall ? '📞 밤 전화: 켬' : '📵 밤 전화: 끔';
}
updateCallBtn();
if ($('callBtn')) $('callBtn').addEventListener('click', () => {
  Snd.click();
  save.nightCall = !save.nightCall;
  store();
  updateCallBtn();
  if (typeof koSpeak === 'function') koSpeak($('callBtn').textContent);
  if (!save.nightCall && typeof ngReset === 'function') ngReset();
});
function updateSrvBtn() {
  const b = $('srvBtn');
  if (!b) return;
  const s = save.serverUrl || '';
  b.textContent = (s === 'wifi' || s === 'local') ? '📶 서버: 같은 와이파이' : s ? `🌐 서버: ${s}` : '🌐 서버: 온라인 자동';
}
updateSrvBtn();
if ($('srvBtn')) $('srvBtn').addEventListener('click', () => {
  Snd.click();
  const cur = save.serverUrl || '';
  const v = window.prompt('서버 주소 입력 (비우면 기본 온라인 서버 자동 연결, wifi 입력 시 같은 와이파이 모드):', cur);
  if (v === null) return;
  save.serverUrl = v.trim();
  store();
  updateSrvBtn();
  if (typeof koSpeak === 'function') koSpeak(save.serverUrl ? '서버 설정이 바뀌었어요' : '온라인 자동 연결로 바꿨어요');
});
$('mBack').addEventListener('click', () => { location.href = 'index.html'; });
$('goBtn').addEventListener('click', () => { Snd.init(); Snd.click(); startPlay(); });
function spawnPoint() {
  const W = world, c = Math.floor((W.N - 1) / 2);
  const bl = W.blocks[c * W.N + c];
  if (W.key === 'country') return [c * W.cell, 0, c * W.cell + W.RW / 2 + 3];
  return [bl.x0 + 1.6, bl.top, bl.z0 + 1.6];
}
function startPlay() {
  playing = true;
  document.body.classList.add('play');
  const [x, y, z] = spawnPoint();
  P.pos.set(x, y, z); P.vel.set(0, 0, 0); P.mode = 'walk'; P.heading = Math.PI * 0.75; P.comps = []; P.vehicle = null; P.rest = null;
  setSuit(false); heroReset();
  scene.add(P.person.g); P.person.g.scale.setScalar(1);
  cam.yaw = P.heading + Math.PI; cam.pitch = 0.4; cam.dist = 20; cam.tDist = 8;
  cam.target.set(x, y + 1.4, z);
  uiKey = '';
  Snd.music = true;
  missionInit();
  specialSetup(); PET.key = '';
  wonStart();
  toast(`${MAPS[save.map].icon} ${MAPS[save.map].name}에 왔어요! 🎯 미션을 해 봐요!`);
}
function toMenu() {
  wonReset();
  resetRocket();
  leaveSpaceNow();
  if (typeof resetParents === 'function') resetParents();
  if (P.mode === 'rocket') P.mode = 'walk';
  if (INT.active) { clearInterior(); world.group.visible = true; sky.visible = true; if (INT.saved) { scene.fog.near = INT.saved.near; scene.fog.far = INT.saved.far; scene.background = INT.saved.bg; } applyQuality(); }
  if (INT.spaceMode) { INT.spaceMode = null; restoreEarthEnv(); }
  if (P.mode === 'sled') { P.sled = null; P.person.g.rotation.set(0, 0, 0); }
  if (P.mode === 'drive') { P.vehicle.v = 0; exitVehicle(); }
  if (P.hero) setSuit(false);
  heroReset();
  gameEnd(false); jobEnd(false); paintEnd(false); P.tempHero = null; renderer.domElement.style.filter = ''; sketchClose();
  if (P.mode === 'coaster' || P.mode === 'cloud' || P.mode === 'dinoride') { P.mode = 'walk'; CO.ride = null; P.person.g.rotation.set(0, 0, 0); }
  if (BLK.on) { BLK.on = false; $('buildBar').classList.add('hidden'); if (BLK.dirty) blkSave(); }
  P.comps.forEach(c => releasePed(c, false)); P.comps = [];
  P.mode = 'walk'; P.rest = null; P.run = false; P.swim = false; $('bRun').classList.remove('lit');
  playing = false; marker.visible = false;
  camera.fov = 55; camera.updateProjectionMatrix();
  document.body.classList.remove('play');
  scene.remove(P.person.g);
  Snd.engine(false, 0); Snd.windLevel(0);
  bubbles.forEach(b => b.el.remove()); bubbles.length = 0;
  joyIdle(); closeSheet(); fade(false);
  renderAvatars(); renderMaps();
}
window.handleBack = () => {
  if (typeof KO !== 'undefined' && KO.open) { if (!KO.q && !(KO.wr && KO.wr.gate)) koClose(); return true; }
  if (window.Arcade && Arcade.isOpen()) { Arcade.close(); return true; }
  if (CR.open) { closeCreator(); return true; }
  if (sheetOpen) { closeSheet(); return true; }
  if (playing) {
    if (P.mode === 'rest') { standUp(); return true; }
    if (INT.active && P.mode === 'walk') { exitInterior(false); return true; }
    toMenu(); return true;
  }
  location.href = 'index.html'; return true;
};
document.addEventListener('visibilitychange', () => { if (Snd.ac) { if (document.hidden) Snd.ac.suspend(); else Snd.ac.resume(); } });

// ---------- 메인 루프 ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt;
  if (window.Arcade && Arcade.isOpen()) { requestAnimationFrame(loop); return; }
  if (CR.open) { renderCreator(dt); requestAnimationFrame(loop); return; }
  if (world) {
    if (playing) { updatePlayer(dt); heroTick(dt); seaMove(dt); rocketTick(dt); updateCompanions(dt); missionTick(dt); }
    updatePeds(dt); updateTraffic(dt); updateVehicleVisuals(dt); updateCows(dt); updatePlots(dt); updateInterior(dt);
    for (const f of world.anim) f(dt);
    PS.update(dt);
    updateCamera(dt);
    if (playing) heroCamFx();
    updateMarker();
    earthSkyTick(); spaceTick(dt); snowTick(dt); seaTick(dt); netTick(dt); footprintTick(); skyTick(dt); petTick(dt); homeTick(dt); gameTick(dt); jobTick(dt); blkTick(dt); advTick(dt); xwTick(dt); sketchTick(dt); paintTick(dt); coTick(dt); funTick(dt); wonTick(dt); hvTick(dt); parkTick(dt); koTick(dt); fun2Tick(dt); SPD.update(dt);
    if (playing) { updateUI(); if ((time * 30 | 0) % 2 === 0) drawMini(); }
    updateBubbles(dt);
    const fp = playing ? (P.mode === 'drive' ? P.vehicle.pos : P.pos) : cam.target;
    if (SPACE.mode === 'space') sun.position.copy(BODIES.sun.pos).sub(fp).setLength(150).add(fp);
    else if (onSurf()) sun.position.set(fp.x - 60, fp.y + 50, fp.z - 85);
    else sun.position.set(fp.x + 40, fp.y + 80, fp.z + 25);
    sun.target.position.copy(fp);
    sky.position.copy(camera.position);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(loop);
}
buildPlayer();
renderAvatars(); renderMaps();
setTimeout(() => {
  buildWorldSeeded(save.map);
  $('loading').classList.add('done');
  requestAnimationFrame(loop);
}, 30);

// 테스트용 (게임에는 영향 없음)
window.__city = { HV, HS, XW, WON, TR, PR, RQ, RS, FE, SW, RK, rocketGo, P, get world() { return world; }, INT, MS, startPlay, toMenu, cam, enterDoor, rideElevator, openCreator, CR, enterVehicle, toggleRun, setSuit, avatarThumb };

// ---------- 글자 맞추기: 한 줄(또는 두세 줄)에 들어가도록 글자를 조금씩 줄여요 ----------
const FIT_ONE = '#sheet h3, .act:not(.main) .lb, .chip, .tip, .mp b, #mission .ms, .av span, .lbl';
const FIT_MULTI = [['.act.main .lb', 2], ['.opt .ol', 2], ['.opt small', 2], ['.mp small', 2], ['#mText', 2]];
function fitEl(el, multi) {
  const key = el.textContent + '|' + el.clientWidth + '|' + el.clientHeight;
  if (el._fitKey === key) return;
  el.style.fontSize = '';
  if (!el.clientWidth) return;
  let fs = parseFloat(getComputedStyle(el).fontSize) || 14;
  const min = Math.max(8, fs * 0.6);
  const over = () => multi ? el.scrollHeight > el.clientHeight + 1 : el.scrollWidth > el.clientWidth + 1;
  while (over() && fs > min) { fs -= 0.5; el.style.fontSize = fs + 'px'; }
  el._fitKey = el.textContent + '|' + el.clientWidth + '|' + el.clientHeight;
}
function fitAll() {
  document.querySelectorAll(FIT_ONE).forEach(el => fitEl(el, false));
  for (const [sel] of FIT_MULTI) document.querySelectorAll(sel).forEach(el => fitEl(el, true));
}
setInterval(fitAll, 300);
window.addEventListener('resize', () => setTimeout(fitAll, 50));

// ---------- 🎒 메뉴: 놀이 · 직업 · 만들기 · 모험 · 그림을 버튼 하나에 ----------
const MENU_ITEMS = [
  ['gameChip', '🎈', '놀이', () => gameMenu()],
  ['jobChip', '👷', '직업 체험', () => jobMenu()],
  ['buildChip', '🧱', '블록 만들기', () => blkToggle()],
  ['advChip', '🗺️', '보물지도 모험', () => advMenu()],
  ['sketchChip', '✏️', '마법 그림', () => sketchOpen()],
];
const chipOn = id => { const el = $(id); return el && !el.classList.contains('hidden'); };
function openMainMenu() {
  const opts = [];
  for (const [id, icon, label, fn] of MENU_ITEMS) {
    if (!chipOn(id)) continue;
    const txt = $(id).textContent.trim();
    const sub = id === 'buildChip' ? (BLK.on ? '지금 만드는 중 · 누르면 끝내요' : '블록을 쌓아요') : id === 'sketchChip' ? '그림이 살아나요'
      : id === 'gameChip' ? (GAME.on || PAINT.on ? txt : '별찾기·숨바꼭질') : id === 'jobChip' ? (JOB.on ? txt : '소방관·경찰·의사') : txt.replace(/^\S+\s*/, '');
    opts.push({ icon, label: id === 'buildChip' && BLK.on ? '만들기 끝내기' : label, sub, on: (id === 'gameChip' && (GAME.on || PAINT.on)) || (id === 'jobChip' && JOB.on) || (id === 'buildChip' && BLK.on), fn: () => setTimeout(fn, 60) });
  }
  for (const o of wonMenu()) opts.push(Object.assign({}, o, { fn: () => setTimeout(o.fn, 60) }));
  if (!opts.length) { toast('여기서는 할 수 있는 게 없어요'); return; }
  sheet('🎒 무엇을 할까요?', opts);
}
function menuChipTick() {
  const el = $('menuChip'); if (!el) return;
  const any = MENU_ITEMS.some(([id]) => chipOn(id)) || wonMenu().length > 0;
  el.classList.toggle('hidden', !playing || !any);
  // 놀이나 일을 하는 중이면 그 상태를 보여 줘요
  const busy = (GAME.on || PAINT.on) ? $('gameChip').textContent : JOB.on ? $('jobChip').textContent : BLK.on ? '🧱 만드는 중' : '';
  const t = busy || '🎒 메뉴';
  if (el.textContent !== t) el.textContent = t;
}
setInterval(menuChipTick, 200);
$('menuChip').addEventListener('click', () => { Snd.init(); Snd.click(); openMainMenu(); });

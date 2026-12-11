'use strict';
// ===== 꼬마 시티 탐험 (새 히어로): ⛏️ 두더지맨 · 🌀 용수철맨 · ☁️ 구름맨 · 💧 물방울맨 · 🫧 비눗방울맨 + 🔄 히어로 바로 바꾸기 =====

// 고른 히어로를 캐릭터마다 기억해요
save.heroOf = save.heroOf && typeof save.heroOf === 'object' ? save.heroOf : {};
(() => { const a = allAvatars(); for (const k in save.heroOf) { const av = a[k | 0]; if (av && HEROES[save.heroOf[k]]) av.hero = save.heroOf[k]; } })();

// ---------- ⛏️ 두더지맨: 땅굴 파기 ----------
function moleDig() {
  if (P.mode !== 'walk' || !P.onGround) return;
  if (INT.active || SPACE.mode === 'space') { say(P, '여기는 땅이 없어요! 🙅', 1.4); return; }
  const fx = Math.sin(P.heading), fz = Math.cos(P.heading);
  let d = 16;
  // 바다로는 못 파요: 땅이 있는 곳까지만
  while (d > 3 && isSwimGround(groundAt(P.pos.x + fx * d, P.pos.z + fz * d))) d -= 1;
  HERO_FX.mole = { t: 0, dur: 1.4, from: P.pos.clone(), to: new THREE.Vector3(P.pos.x + fx * d, 0, P.pos.z + fz * d) };
  P.mode = 'burrow'; P.vel.set(0, 0, 0); P.person.g.visible = false; uiKey = '';
  Snd.tone(90, 0.8, 'sawtooth', 0.08, 50); Snd.bump();
  PS.burst(P.pos.x, P.pos.y + 0.2, P.pos.z, 50, ['#8a5a3c', '#b98a5c', '#5b3a29'], 5);
}
function moleTick(dt) {
  const m = HERO_FX.mole; if (!m || P.mode !== 'burrow') { HERO_FX.mole = null; return; }
  m.t += dt; const k = Math.min(1, m.t / m.dur);
  P.pos.x = m.from.x + (m.to.x - m.from.x) * k; P.pos.z = m.from.z + (m.to.z - m.from.z) * k;
  P.pos.y = groundAt(P.pos.x, P.pos.z, -1e9);
  // 땅 위로 흙이 불룩불룩 지나가요
  for (let i = 0; i < 3; i++) PS.emit(P.pos.x + rand(-0.4, 0.4), P.pos.y + 0.1, P.pos.z + rand(-0.4, 0.4), rand(-1, 1), rand(1.5, 3), rand(-1, 1), 0.5, pick(['#8a5a3c', '#b98a5c', '#6b4a2f']));
  if (Math.random() < dt * 6) Snd.tone(rand(70, 110), 0.12, 'square', 0.03, 50);
  if (k >= 1) {
    pushOutBuildings(P.pos, 0.4, P.pos.y);
    P.pos.y = groundAt(P.pos.x, P.pos.z, -1e9);
    P.mode = 'walk'; P.onGround = false; P.vel.set(0, 6, 0); P.person.g.visible = true; HERO_FX.mole = null; uiKey = '';
    Snd.boing(); PS.burst(P.pos.x, P.pos.y + 0.3, P.pos.z, 60, ['#8a5a3c', '#b98a5c', '#ffd23f'], 6);
    if (Math.random() < 0.3) {
      const t = pick([['💎', '보석'], ['🪙', '금화'], ['🦴', '공룡 뼈'], ['🥔', '감자'], ['🐛', '꿈틀이']]);
      save.stars = (save.stars | 0) + 1; store(); if (typeof renderMission === 'function') renderMission();
      Snd.harvest(); say(P, `${t[0]} ${t[1]} 발견! ⭐+1`, 2); P.cheerT = 1.4;
    } else say(P, pick(['뿅! 여기로 나왔다! ⛏️', '두더지 등장! 🐹', '짠! 땅속 여행 끝!']), 1.4);
  }
}

// ---------- ☁️ 구름맨: 구름 빚기 (올라설 수 있는 구름 계단) ----------
HERO_FX.clouds = []; HERO_FX.cw = null;
function cloudClear() {
  for (const c of HERO_FX.clouds) { scene.remove(c.m); const i = c.list.indexOf(c.roof); if (i >= 0) c.list.splice(i, 1); }
  HERO_FX.clouds = [];
}
function cloudMake() {
  if (P.mode !== 'walk') return;
  const xw = SPACE.mode && XW[SPACE.mode];
  if (INT.active || (SPACE.mode && !xw)) { say(P, '여기선 구름이 안 만들어져요 ☁️', 1.4); return; }
  const here = xw || world;
  if (HERO_FX.cw !== here) { cloudClear(); HERO_FX.cw = here; }
  const fx = Math.sin(P.heading), fz = Math.cos(P.heading);
  const x = P.pos.x + fx * 2.1, z = P.pos.z + fz * 2.1, top = P.pos.y + 1.0;
  if (top > (xw ? xw.O.y : 0) + 120) { say(P, '이제 더 높이는 안 돼요! ☁️', 1.4); return; }
  const g = new THREE.Group(), cw = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, transparent: true, opacity: 1 });
  for (const [ox, oy, oz, r] of [[0, 0, 0, 0.8], [0.7, -0.05, 0.2, 0.6], [-0.7, -0.05, -0.1, 0.65], [0.15, 0.05, -0.65, 0.55], [-0.2, 0, 0.65, 0.55], [0.6, 0, -0.5, 0.45], [-0.6, 0, 0.5, 0.45]]) {
    const b = new THREE.Mesh(G.ball, cw); b.position.set(ox, oy, oz); b.scale.set(r * 2, r * 1.1, r * 2); b.castShadow = true; g.add(b);
  }
  g.position.set(x, top - 0.35, z); g.scale.setScalar(0.05); scene.add(g);
  // 마을에서는 지붕처럼, 다른 나라에서는 발판처럼 올라설 수 있어요
  const roof = xw ? { x, z, top, r: 1.5, cloud: true } : { x0: x - 1.2, x1: x + 1.2, z0: z - 1.2, z1: z + 1.2, roofY: top, cloud: true };
  const list = xw ? (xw.plats || (xw.plats = [])) : world.roofs; list.push(roof);
  HERO_FX.clouds.push({ m: g, roof, list, t: 0, life: 60, mat: cw });
  if (HERO_FX.clouds.length > 14) { const o = HERO_FX.clouds.shift(); scene.remove(o.m); const i = o.list.indexOf(o.roof); if (i >= 0) o.list.splice(i, 1); }
  Snd.pop(); Snd.tone(500, 0.3, 'sine', 0.06, 900);
  PS.burst(x, top, z, 26, ['#ffffff', '#dff3ff'], 3);
  say(P, HERO_FX.clouds.length === 1 ? '뭉게뭉게~ 올라가 봐요! ☁️' : '구름 계단 하나 더! ☁️', 1.4);
}
function cloudsTick(dt) {
  if (HERO_FX.cw !== ((SPACE.mode && XW[SPACE.mode]) || world) && HERO_FX.clouds.length) cloudClear();
  for (let i = HERO_FX.clouds.length - 1; i >= 0; i--) {
    const c = HERO_FX.clouds[i]; c.t += dt;
    const s = Math.min(1, c.t * 4); c.m.scale.setScalar(s * (1 + Math.sin(c.t * 2) * 0.03));
    if (c.t > c.life - 3) c.mat.opacity = Math.max(0, (c.life - c.t) / 3);
    if (c.t >= c.life) { scene.remove(c.m); const j = c.list.indexOf(c.roof); if (j >= 0) c.list.splice(j, 1); HERO_FX.clouds.splice(i, 1); }
  }
}

// ---------- 💧 물방울맨: 물대포 ----------
function waterBlast() {
  if (P.mode !== 'walk') return;
  const h = P.heading, fx = Math.sin(h), fz = Math.cos(h);
  HERO_FX.waterT = 0.9; Snd.water(); P.cheerT = 0.3;
  if (world && !SPACE.mode && !INT.active) for (const ped of world.peds) {
    const dx = ped.pos.x - P.pos.x, dz = ped.pos.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d < 11 && d > 0.1 && (dx * fx + dz * fz) / d > 0.75) say(ped, pick(['으악! 시원해! 💦', '꺄~ 물이다! 😆', '비가 오나? ☔']), 1.6);
  }
  if (typeof PET !== 'undefined' && PET.me && PET.me.pos.distanceTo(P.pos) < 8) say(PET.me, '푸르르~ 💦', 1.2);
  say(P, '물대포 발사! 💦', 1.2);
}
function waterTickHero(dt) {
  if (!(HERO_FX.waterT > 0)) return;
  HERO_FX.waterT -= dt;
  const h = P.heading, fx = Math.sin(h), fz = Math.cos(h), p = P.person;
  p.armL.rotation.x = p.armR.rotation.x = -1.5;
  for (let i = 0; i < 6; i++) {
    const sp = rand(9, 14);
    PS.emit(P.pos.x + fx * 0.6, P.pos.y + 1.2, P.pos.z + fz * 0.6, fx * sp + rand(-0.8, 0.8), rand(1, 3), fz * sp + rand(-0.8, 0.8), 0.8, pick(['#7fd4ff', '#bfefff', '#ffffff', '#3d9bff']));
  }
}
// 물로 된 몸 (내 몸만 투명한 파란색)
function waterBody(p) {
  const blue = new THREE.Color('#5fc3ff');
  p.g.traverse(o => {
    if (!o.isMesh || o.name === 'heroBubble') return;
    o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; o.material.depthWrite = false;
    if (o.material.color) o.material.color.lerp(blue, 0.55);
    if (o.material.emissive) { o.material.emissive.set('#1f6fd6'); o.material.emissiveIntensity = 0.25; }
  });
}

// ---------- 매 프레임 ----------
function hero2Tick(dt) {
  moleTick(dt); cloudsTick(dt); waterTickHero(dt);
  const p = P.person; if (!p) return;
  const t = P.hero ? heroType() : '';
  if (t === 'water' && HERO_FX.wp !== p) { waterBody(p); HERO_FX.wp = p; }
  if (t === 'water' && P.mode === 'walk' && P.moving > 0.2 && Math.random() < dt * 10) PS.emit(P.pos.x + rand(-0.3, 0.3), P.pos.y + rand(0.2, 1.6), P.pos.z + rand(-0.3, 0.3), 0, rand(-1, 0), 0, 0.5, '#bfefff');
  // 구름맨: 구름 위에 둥실 / 천천히 내려와요
  if (t === 'cloud' && P.mode === 'walk' && !P.swim) {
    p.g.position.y = P.pos.y + 0.32 + Math.sin(time * 2.4) * 0.06;
    if (!P.onGround && P.vel.y < -3) P.vel.y = -3;
    if (P.moving > 0.3 && Math.random() < dt * 8) PS.emit(P.pos.x + rand(-0.5, 0.5), P.pos.y + 0.1, P.pos.z + rand(-0.5, 0.5), 0, 0.2, 0, 0.7, '#ffffff');
  }
  const cl = p.g.getObjectByName('heroCloud'); if (cl) cl.visible = P.mode === 'walk' && !P.swim;
  // 비눗방울맨: 보호막이 몽글몽글 / 사뿐사뿐 내려와요
  if (t === 'bubble') {
    const sh = p.g.getObjectByName('heroBubble');
    if (sh) { sh.scale.set(2.3 + Math.sin(time * 3) * 0.06, 2.3 + Math.sin(time * 3 + 1.4) * 0.06, 2.3); sh.material.emissive.setHSL((time * 0.15) % 1, 0.8, 0.6); sh.visible = P.mode === 'walk' || P.mode === 'fall'; }
    if (P.mode === 'walk' && !P.onGround && P.vel.y < -2.2) P.vel.y = -2.2;
  }
  // 용수철맨: 착지할 때 통! 하고 한 번 더 튀어요
  if (t === 'spring' && P.mode === 'walk') {
    if (!P.onGround) HERO_FX.sprAir = Math.max(HERO_FX.sprAir || 0, -P.vel.y);
    else if (HERO_FX.sprAir > 9) { P.vel.y = HERO_FX.sprAir * 0.45; P.onGround = false; Snd.boing(); HERO_FX.sprAir = 0; }
    else HERO_FX.sprAir = 0;
    const s = !P.onGround ? 1.12 : 1; p.legL.scale.y = p.legR.scale.y = s;
  }
  // 바로 바꾸기 버튼은 변신 버튼과 함께 보여요
  const hb = $('bHero'), pk = $('bHeroPick');
  if (pk) pk.classList.toggle('hidden', hb.classList.contains('hidden') || P.mode === 'fly');
}
{
  const _ht = heroTick;
  heroTick = function (dt) { _ht(dt); hero2Tick(dt); };
}

// ---------- 🔄 히어로 바로 바꾸기 ----------
function heroPickMenu() {
  if (P.mode === 'fly' || P.mode === 'transform') { toast('땅에 내려와서 바꿔요 🪂'); return; }
  sheet('🦸 어떤 히어로가 될까요?', Object.entries(HEROES).map(([k, h]) => ({ icon: h.icon, label: h.name, sub: h.power, on: heroType() === k, fn: () => {
    if (P.hero) { setSuit(false); heroReset(); }
    const av = curAvatar(); av.hero = k; save.heroOf[save.avatar | 0] = k; P.tempHero = null; store();
    Snd.pop(); uiKey = '';
    toast(`${h.icon} ${h.name}! 변신~`);
    if (P.mode === 'walk' && !INT.active && !P.swim) setTimeout(() => { if (!P.hero && P.mode === 'walk') toggleHero(); }, 350);
  } })));
}
window.addEventListener('DOMContentLoaded', () => {
  const st = document.createElement('style');
  st.textContent = `#bHeroPick{position:absolute;right:calc((var(--M) - var(--S)) / 2 + var(--S) / 2 - 31px);bottom:calc(var(--M) + 12px + var(--S));width:62px;height:24px;border-radius:999px;border:2px solid #fff;background:linear-gradient(145deg,#8f6bff,#ff6fae);color:#fff;font-weight:900;font-size:12px;line-height:1;padding:0;white-space:nowrap;box-shadow:0 3px 0 #8a3fd1,0 5px 10px rgba(40,20,90,.25)}
#bHeroPick:active{transform:translateY(2px)}`;
  document.head.appendChild(st);
  const b = document.createElement('button'); b.id = 'bHeroPick'; b.className = 'hidden'; b.textContent = '🔄 히어로';
  $('actions').appendChild(b);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Snd.init(); Snd.click(); heroPickMenu(); });
});
{
  const _hr = heroReset;
  heroReset = function () { _hr(); if (P.mode === 'burrow') { P.mode = 'walk'; } HERO_FX.mole = null; HERO_FX.waterT = 0; if (P.person) P.person.g.visible = true; cloudClear(); };
}
advHeroPick = heroPickMenu;

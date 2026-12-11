'use strict';
// ===== 꼬마 시티 탐험 (보물지도 대모험): 마을 → 달 → 눈꽃별 → 바닷속 용궁 =====
// 지도 조각 세 개를 모으고 마지막 비밀 문을 열면 전설의 보물! 히어로 능력을 바꿔 가며 풀어요.
// 친구랑 같이 하면 한 사람이 찾은 조각이 둘 다에게 생기고, 버튼 두 개를 같이 누를 수 있어요.
const ADV_STEPS = [
  { place: 'town', icon: '🏙️', title: '첫 번째 조각', hint: () => `🗺️ 첫 번째 조각은 ${world && world.high ? world.high.name : '높은 곳'} 꼭대기에! 하늘을 날거나 벽을 타서 올라가요 (🦸 슈퍼맨·🤖 로봇맨·🕸️ 거미맨)` },
  { place: 'moon', icon: '🌙', title: '두 번째 조각', hint: () => '🌙 달의 작은 동굴 안에! 문이 너무 작아서 🐜 개미맨처럼 작아져야 들어가요 (우주선 타고 달로)' },
  { place: 'snow', icon: '❄️', title: '세 번째 조각', hint: () => '❄️ 눈꽃별 언덕 아래 꽁꽁 언 얼음 상자! 🗿 거인맨이 쿵쿵 하거나, 친구 둘이 같이 옆에 서면 열려요' },
  { place: 'sea', icon: '🐉', title: '전설의 보물', hint: () => '🐉 바닷속 용궁 옆 비밀 문! 버튼 두 개를 동시에 눌러요 (바위를 밀어서 올리거나 친구랑 같이)' },
];
const ADV = { st: null, beam: null, built: {}, rock: null, plates: null, gateOpen: 0, chest: null, iceOpen: false, last: '' };
const advStage = () => (save.adv && save.adv.stage) | 0;
function advSet(stage, by) {
  save.adv = save.adv || {}; if (stage <= advStage()) return;
  save.adv.stage = stage; store();
  if (stage >= 4) { save.adv.done = (save.adv.done | 0) + 1; store(); }
  if (by) toast(`🗺️ ${by}(이)가 ${ADV_STEPS[stage - 1].title}을(를) 찾았어요! 같이 모아요`);
  uiKey = '';
}
function advMenu() {
  const s = advStage();
  const rows = ADV_STEPS.map((st, i) => ({ icon: i < s ? '✅' : i === s ? st.icon : '🔒', label: `${i + 1}. ${st.title}`, sub: i === s ? st.hint().replace(/^🗺️\s*/, '').split('!')[0] + '!' : i < s ? '찾았어요!' : '', fn: () => {} }));
  rows.push({ icon: '🦸', label: '히어로 바꾸기', sub: `모험할 때만 · 지금 ${HEROES[heroType()].icon} ${HEROES[heroType()].name}`, fn: () => setTimeout(advHeroPick, 60) });
  if (s >= 4) rows.push({ icon: '🔁', label: '모험 처음부터 다시 하기', sub: `보물을 ${save.adv.done | 0}번 찾았어요`, fn: () => { save.adv.stage = 0; store(); toast('🗺️ 새 모험 시작! 첫 번째 조각을 찾아요'); } });
  sheet(s >= 4 ? '👑 전설의 보물을 찾았어요!' : `🗺️ 보물지도 대모험 (조각 ${Math.min(s, 3)}/3)`, rows);
}
function advHeroPick() {
  sheet('🦸 어떤 히어로로 바꿀까요?', Object.entries(HEROES).map(([k, h]) => ({ icon: h.icon, label: h.name, sub: h.power, on: heroType() === k, fn: () => {
    if (P.hero) { if (isFlyHero(heroType()) && P.mode === 'fly') { toast('땅에 내려와서 바꿔요 🪂'); return; } setSuit(false); heroReset(); }
    P.tempHero = k === (curAvatar().hero || 'super') ? null : k;
    toast(`${h.icon} ${h.name}(으)로 바꿨어요! 변신 버튼을 눌러요`); Snd.pop(); uiKey = '';
  } })));
}
// 지금 있는 곳 이름 (town / moon / snow / sea)
const advPlace = () => INT.active ? 'in' : SPACE.mode ? SPACE.mode : 'town';
function advTarget() {
  const s = advStage();
  if (s === 0 && world && world.high && advPlace() === 'town') return { x: world.high.x, y: world.high.y + 3, z: world.high.z };
  return null;
}
// ---------- 조각과 장치 만들기 ----------
let ADV_PIECE_GEO = null;
function advPiece() {
  if (!ADV_PIECE_GEO) {
    const b = new Batch();
    b.add(G.box, M(0, 0, 0, 0.9, 0.7, 0.05), C('#f2dcae'));
    b.add(G.cyl, M(-0.45, 0, 0, 0.12, 0.72, 0.12), C('#d9b980')); b.add(G.cyl, M(0.45, 0, 0, 0.12, 0.72, 0.12), C('#d9b980'));
    b.add(G.box, M(0.12, -0.08, 0.03, 0.18, 0.04, 0.02, 0, 0, 0.8), C('#e8384f')); b.add(G.box, M(0.12, -0.08, 0.03, 0.18, 0.04, 0.02, 0, 0, -0.8), C('#e8384f'));
    b.add(G.box, M(-0.15, 0.12, 0.03, 0.3, 0.02, 0.02, 0, 0, 0.3), C('#8a5a33'));
    ADV_PIECE_GEO = b.build();
  }
  const m = new THREE.Mesh(ADV_PIECE_GEO, solidMat); m.scale.setScalar(1.3);
  return m;
}
function advBeam() {
  if (ADV.beam) return ADV.beam;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 60, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.geometry.translate(0, 30, 0); scene.add(m); ADV.beam = m;
  return m;
}
function advBuildMoon() {
  if (ADV.built.moon || !SPACE.built) return;
  ADV.built.moon = true;
  const lx = 46, lz = -36, y = moonH(lx, lz), b = new Batch(), R = C('#8d8d96');
  // 바위 동굴: 벽 넷과 지붕, 앞쪽에 아주 작은 구멍
  b.add(G.box, M(lx, y + 1.6, lz - 3.2, 7, 3.2, 0.6), R); b.add(G.box, M(lx - 3.2, y + 1.6, lz, 0.6, 3.2, 7), R); b.add(G.box, M(lx + 3.2, y + 1.6, lz, 0.6, 3.2, 7), R);
  b.add(G.box, M(lx, y + 1.6, lz + 3.2, 7, 3.2, 0.6), R);
  b.add(G.sph, M(lx, y + 3.4, lz, 8, 2.4, 8), C('#7d7d86'));
  b.add(G.cyl, M(lx, y + 0.22, lz + 3.52, 0.5, 0.06, 0.5, 0, Math.PI / 2), C('#15151c'));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.05), signMat('🐜 작은 문', '#3d2b1f', '#ffe66d'));
  sign.position.set(lx, y + 2.4, lz + 3.53); SPACE.moon.add(sign);
  const m = new THREE.Mesh(b.build(), solidMat); m.castShadow = true; SPACE.moon.add(m);
  const O = MO;
  for (const [x0, x1, z0, z1] of [[-3.5, 3.5, -3.5, -2.9], [-3.5, -2.9, -3.5, 3.5], [2.9, 3.5, -3.5, 3.5]]) SPACE.cols.push({ x0: O.x + lx + x0, x1: O.x + lx + x1, z0: O.z + lz + z0, z1: O.z + lz + z1, h: O.y + y + 3.2 });
  // 앞벽: 개미만 지나갈 수 있어요
  SPACE.cols.push({ x0: O.x + lx - 3.5, x1: O.x + lx + 3.5, z0: O.z + lz + 2.9, z1: O.z + lz + 3.5, h: O.y + y + 3.2, antHole: { x: O.x + lx, w: 0.5 } });
  SPACE.cols.push({ x0: O.x + lx - 3.6, x1: O.x + lx + 3.6, z0: O.z + lz - 3.6, z1: O.z + lz + 3.6, y0: O.y + y + 3.1, h: O.y + y + 4.8 });
  ADV.moonPiece = { x: O.x + lx, y: O.y + y + 0.6, z: O.z + lz };
}
function advBuildSnow() {
  if (ADV.built.snow || !SPACE.built) return;
  ADV.built.snow = true;
  const lx = -38, lz = -40, y = snowH(lx, lz);
  const box = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 2.6), new THREE.MeshStandardMaterial({ color: '#bfefff', transparent: true, opacity: 0.6, roughness: 0.05, metalness: 0.2 }));
  box.position.set(lx, y + 1.3, lz); SPACE.snow.add(box);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.12), signMat('🧊 얼음 상자', '#3d8bd9', '#ffffff'));
  sign.position.set(lx, y + 3.4, lz + 1.31); SPACE.snow.add(sign);
  const col = { x0: SN.x + lx - 1.3, x1: SN.x + lx + 1.3, z0: SN.z + lz - 1.3, z1: SN.z + lz + 1.3, h: SN.y + y + 2.6 };
  SPACE.cols.push(col);
  ADV.ice = { box, col, x: SN.x + lx, y: SN.y + y, z: SN.z + lz, piece: null };
  const pc = advPiece(); pc.position.set(lx, y + 1.3, lz); SPACE.snow.add(pc); ADV.ice.piece = pc;
}
function advBuildSea() {
  if (ADV.built.sea || !UND.built) return;
  ADV.built.sea = true;
  const gx = 46, gz = -70, y = seaH(gx, gz), b = new Batch(), Rd = C('#c8283a'), Gd = C('#ffcf33');
  // 비밀 문: 기둥 둘과 지붕, 그 뒤에 보물 방
  for (const s of [-1, 1]) b.add(G.cyl, M(gx + s * 2.6, y + 2.5, gz, 0.8, 5, 0.8), Rd);
  b.add(G.box, M(gx, y + 5.2, gz, 6.6, 0.6, 1.2), Rd); b.add(G.pyr, M(gx, y + 6.2, gz, 7.6, 1.6, 2.2), C('#1f6f78'));
  for (const s of [-1, 1]) b.add(G.box, M(gx + s * 4.5, y + 2, gz - 4, 0.6, 4, 8), C('#a9bccb'));
  b.add(G.box, M(gx, y + 2, gz - 8, 9.6, 4, 0.6), C('#a9bccb'));
  // 버튼 두 개
  ADV.plates = [{ x: gx - 5, z: gz + 6 }, { x: gx + 5, z: gz + 6 }].map(p => {
    const py = seaH(p.x, p.z);
    b.add(G.cyl, M(p.x, py + 0.1, p.z, 2.2, 0.2, 2.2), C('#5b6474'));
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.25, 20), new THREE.MeshStandardMaterial({ color: '#ff4f6d', emissive: '#550010' }));
    top.position.set(p.x, py + 0.3, p.z); UND.group.add(top);
    return { x: UW.x + p.x, z: UW.z + p.z, y: UW.y + py, top, on: false };
  });
  const m = new THREE.Mesh(b.build(), solidMat); m.castShadow = true; UND.group.add(m);
  for (const s of [-1, 1]) SPACE.cols.push({ x0: UW.x + gx + s * 4.5 - 0.3, x1: UW.x + gx + s * 4.5 + 0.3, z0: UW.z + gz - 8, z1: UW.z + gz, h: UW.y + y + 4 });
  SPACE.cols.push({ x0: UW.x + gx - 4.8, x1: UW.x + gx + 4.8, z0: UW.z + gz - 8.3, z1: UW.z + gz - 7.7, h: UW.y + y + 4 });
  // 쇠창살 문
  const bars = new THREE.Group();
  for (let i = 0; i < 6; i++) { const bar = new THREE.Mesh(G.cyl, mat('#ffcf33', { metalness: 0.6, roughness: 0.3 })); bar.scale.set(0.16, 4.6, 0.16); bar.position.set(-1.9 + i * 0.76, 2.3, 0); bars.add(bar); }
  bars.position.set(gx, y, gz); UND.group.add(bars);
  ADV.gate = { bars, col: { x0: UW.x + gx - 2.4, x1: UW.x + gx + 2.4, z0: UW.z + gz - 0.3, z1: UW.z + gz + 0.3, h: UW.y + y + 5 }, y };
  SPACE.cols.push(ADV.gate.col);
  // 미는 바위
  const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#7d8a96', roughness: 1, flatShading: true }));
  rock.position.set(gx - 12, seaH(gx - 12, gz + 12) + 0.9, gz + 12); UND.group.add(rock);
  ADV.rock = { m: rock, r: 1.0 };
  // 전설의 보물 상자
  const cb = new Batch();
  cb.add(G.box, M(0, 0.6, 0, 2.2, 1.2, 1.5), C('#c0834a')); cb.add(G.box, M(0, 0.62, 0.76, 2.24, 0.16, 0.04), Gd);
  cb.add(G.box, M(0, 1.35, 0, 2.3, 0.4, 1.6), C('#a86a3a')); cb.add(G.box, M(0, 0.9, 0.77, 0.36, 0.4, 0.06), Gd);
  const chest = new THREE.Mesh(cb.build(), solidMat); chest.position.set(gx, y, gz - 5); UND.group.add(chest);
  ADV.chest = { m: chest, x: UW.x + gx, y: UW.y + y, z: UW.z + gz - 5, open: false };
}
// 얼음 상자: 거인맨 쿵쿵!
function advStomp() {
  if (advStage() !== 2 || SPACE.mode !== 'snow' || !ADV.ice || ADV.iceOpen) return;
  if (Math.hypot(ADV.ice.x - P.pos.x, ADV.ice.z - P.pos.z) < 9) advIceOpen(true);
}
function advIceOpen(mine) {
  if (ADV.iceOpen) return;
  ADV.iceOpen = true;
  const I = ADV.ice; I.box.visible = false; I.col.off = true;
  PS.burst(I.x, I.y + 1.3, I.z, 60, ['#bfefff', '#ffffff'], 6); Snd.bump(); Snd.tone(1200, 0.4, 'triangle', 0.1, 400);
  toast('🧊 쨍그랑! 얼음 상자가 깨졌어요! 조각을 주워요');
  if (mine && typeof netSend === 'function') netSend({ t: 'adv', id: NET.myId, w: 'ice' });
}
function advGot(stage, mine) {
  if (advStage() !== stage) return;
  advSet(stage + 1, mine ? null : '친구');
  if (mine) {
    Snd.fanfare(); P.cheerT = 2; flash();
    PS.burst(P.pos.x, P.pos.y + 1.5, P.pos.z, 60, ['#ffd23f', '#f2dcae', '#ffffff'], 5);
    if (stage < 3) toast(`🗺️ 지도 조각 ${stage + 1}/3 찾았어요! 다음: ${ADV_STEPS[stage + 1].hint()}`);
    if (typeof netSend === 'function') netSend({ t: 'adv', id: NET.myId, w: 'got', s: stage });
  }
}
function advInteract() {
  // 바닷속 보물 상자 열기
  const c = ADV.chest;
  if (advStage() === 3 && SPACE.mode === 'sea' && c && !c.open && ADV.gateOpen > 0.9 && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 3.2) return { type: 'sea', icon: '👑', label: '전설의 보물 열기!', fn: advChestOpen };
  return null;
}
function advChestOpen() {
  const c = ADV.chest; if (!c || c.open) return;
  c.open = true; c.m.scale.y = 0.6;
  takeItem('crown');
  Snd.fanfare(); setTimeout(() => Snd.fanfare(), 900); P.cheerT = 3; flash();
  for (let i = 0; i < 6; i++) setTimeout(() => PS.burst(c.x + rand(-3, 3), c.y + rand(2, 6), c.z + rand(-3, 3), 60, ['#ffd23f', '#ff6fae', '#5fc3ff', '#7dff9a', '#ffffff'], 6), i * 300);
  advSet(4);
  save.stars = (save.stars | 0) + 3; store(); if (typeof renderMission === 'function') renderMission();
  setTimeout(() => sheet('👑 전설의 보물을 찾았어요! 대모험 성공!', [{ icon: '👑', label: '황금 왕관', sub: '⭐ +3 · 우리 집 장식장에도 있어요', fn: () => {} }]), 1200);
  if (typeof netSend === 'function') netSend({ t: 'adv', id: NET.myId, w: 'got', s: 3 });
}
function advNet(d, pr) {
  if (d.w === 'got') advGot(d.s | 0, false);
  else if (d.w === 'ice') advIceOpen(false);
}
// 친구가 버튼 위에 서 있나요?
function peersAt(x, z, r, place) {
  const out = [];
  if (typeof NET !== 'undefined') for (const pr of NET.peers.values()) if (pr.has && pr.place === place && Math.hypot(pr.pos.x - x, pr.pos.z - z) < r) out.push(pr);
  return out;
}
const _bv = new THREE.Vector3();
function advTick(dt) {
  const chip = $('advChip');
  if (chip) { chip.classList.toggle('hidden', !playing); const s = advStage(); chip.textContent = s >= 4 ? '👑 모험' : `🗺️ 모험 ${Math.min(s, 3)}/3`; }
  if (!playing || !world) { if (ADV.beam) ADV.beam.visible = false; return; }
  advBuildMoon(); advBuildSnow(); advBuildSea();
  const s = advStage(), pl = advPlace();
  const beam = advBeam(); beam.visible = false;
  // 1. 마을: 제일 높은 곳의 조각
  if (!ADV.townPiece || ADV.townWorld !== world) {
    if (ADV.townPiece) ADV.townPiece.parent && ADV.townPiece.parent.remove(ADV.townPiece);
    ADV.townWorld = world; ADV.townPiece = null;
    if (world.high) { const m = advPiece(); m.position.set(world.high.x, world.high.y + 1.2, world.high.z); world.group.add(m); ADV.townPiece = m; }
  }
  if (ADV.townPiece) {
    ADV.townPiece.visible = s === 0; ADV.townPiece.rotation.y += dt * 2;
    if (s === 0 && pl === 'town') {
      beam.visible = true; beam.position.set(world.high.x, world.high.y, world.high.z);
      if (ADV.townPiece.getWorldPosition(_bv).distanceTo(P.pos) < 2.6 * Math.max(1, P.scale)) advGot(0, true);
    }
  }
  // 2. 달 동굴
  if (ADV.moonPiece) {
    if (!ADV.moonMesh) { ADV.moonMesh = advPiece(); ADV.moonMesh.position.set(ADV.moonPiece.x - MO.x, ADV.moonPiece.y - MO.y, ADV.moonPiece.z - MO.z); SPACE.moon.add(ADV.moonMesh); }
    ADV.moonMesh.visible = s === 1; ADV.moonMesh.rotation.y += dt * 2;
    if (s === 1 && pl === 'moon') {
      beam.visible = true; beam.position.set(ADV.moonPiece.x, ADV.moonPiece.y + 4, ADV.moonPiece.z);
      if (Math.hypot(ADV.moonPiece.x - P.pos.x, ADV.moonPiece.z - P.pos.z) < 1.4) advGot(1, true);
    }
  }
  // 3. 눈꽃별 얼음 상자 (친구 둘이 옆에 서도 열려요)
  if (ADV.ice) {
    const I = ADV.ice;
    I.piece.visible = s === 2; I.piece.rotation.y += dt * 2;
    if (!ADV.iceOpen) I.box.visible = true;
    if (s === 2 && pl === 'snow') {
      beam.visible = true; beam.position.set(I.x, I.y + 2.6, I.z);
      const near = Math.hypot(I.x - P.pos.x, I.z - P.pos.z) < 3.4;
      if (!ADV.iceOpen && near && peersAt(I.x, I.z, 3.4, 'snow').length) advIceOpen(true);
      if (!ADV.iceOpen && near && ADV.last !== 'ice') { ADV.last = 'ice'; say(P, '꽁꽁 얼었어요! 🧊 거인맨 쿵쿵이나 친구랑 같이!', 2.4); }
      if (ADV.iceOpen && Math.hypot(I.x - P.pos.x, I.z - P.pos.z) < 2) advGot(2, true);
    }
  }
  // 4. 바닷속 비밀 문
  if (ADV.plates && pl === 'sea') {
    // 바위 밀기
    const rk = ADV.rock, rp = rk.m.position.clone().add(UW);
    const dx = rp.x - P.pos.x, dz = rp.z - P.pos.z, d = Math.hypot(dx, dz), need = rk.r + 0.5;
    if (d < need && P.pos.y - rp.y < 1.8) {
      const push = need - d;
      rk.m.position.x += dx / d * push; rk.m.position.z += dz / d * push;
      rk.m.position.y = seaH(rk.m.position.x, rk.m.position.z) + 0.9; rk.m.rotation.x += push; rk.m.rotation.z -= push * 0.5;
    }
    let both = true;
    for (const p of ADV.plates) {
      const rpx = rk.m.position.x + UW.x, rpz = rk.m.position.z + UW.z;
      p.on = Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < 1.3 && P.pos.y - p.y < 2.5 || Math.hypot(rpx - p.x, rpz - p.z) < 1.4 || peersAt(p.x, p.z, 1.3, 'sea').length > 0;
      p.top.position.y = p.y - UW.y + (p.on ? 0.15 : 0.3); p.top.material.color.set(p.on ? '#34c759' : '#ff4f6d');
      both = both && p.on;
    }
    const was = ADV.gateOpen;
    if (ADV.gateOpen >= 1) ADV.latched = true;
    ADV.gateOpen = clamp(ADV.gateOpen + (both || s >= 4 || ADV.latched ? dt : -dt) * 0.8, 0, 1);
    ADV.gate.bars.position.y = ADV.gate.y - ADV.gateOpen * 4.6; ADV.gate.col.off = ADV.gateOpen > 0.8;
    if (was < 0.05 && ADV.gateOpen >= 0.05) { Snd.tone(150, 1.2, 'sawtooth', 0.05, 90); toast('🔓 덜컹! 비밀 문이 열려요!'); }
    if (s === 3) { beam.visible = true; beam.position.set(ADV.chest.x, ADV.chest.y + 1, ADV.chest.z); }
  }
}

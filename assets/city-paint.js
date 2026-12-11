'use strict';
// ===== 꼬마 시티 탐험 (색깔 도둑): 마을의 색이 사라졌어요! 물감을 쏴서 색을 되찾아요 =====
// 회색으로 변한 건물에 물감을 다섯 번 맞히면 색이 돌아와요. 다 칠하면 색깔 도둑이 내려와요.
const PAINT = { on: false, id: 0, shells: [], balls: [], splats: [], thief: null, ci: 0, solo: true, mine: 0, scores: new Map(), gray: 0 };
const PAINT_COLORS = ['#ff4f4f', '#ff9f43', '#ffe066', '#5fd36b', '#4fa8ff', '#5b5bd6', '#c06bff'];
function paintStart(opt, mine) {
  if (PAINT.on) paintEnd(false);
  if (GAME.on) gameEnd(false);
  opt = opt || { seed: (Math.random() * 1e6) | 0, cx: P.pos.x, cz: P.pos.z, id: (Math.random() * 1e9) | 0 };
  Object.assign(PAINT, { on: true, id: opt.id, opt, shells: [], balls: [], splats: [], ci: 0, mine: 0, scores: new Map(), done: false });
  PAINT.solo = !(typeof NET !== 'undefined' && [...NET.peers.values()].some(p => p.has && p.place === myPlace()));
  if (mine && !PAINT.solo) netSend({ t: 'paint', id: NET.myId, opt });
  // 가까운 건물 열 채를 골라 회색 껍질을 씌워요
  const cand = world.cols.filter(c => !c.blk && !c.off && !c.y0 && c.h > 2.5 && (c.x1 - c.x0) * (c.z1 - c.z0) > 6)
    .map(c => ({ c, d: Math.hypot((c.x0 + c.x1) / 2 - opt.cx, (c.z0 + c.z1) / 2 - opt.cz) })).filter(q => q.d < 80).sort((a, b) => a.d - b.d).slice(0, 10);
  const gm = () => new THREE.MeshStandardMaterial({ color: '#8f8f8f', roughness: 0.9 });
  cand.forEach(({ c }, i) => {
    const w = c.x1 - c.x0 + 0.4, d = c.z1 - c.z0 + 0.4, h = c.h + 0.3;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), gm()); m.position.set((c.x0 + c.x1) / 2, h / 2, (c.z0 + c.z1) / 2); m.castShadow = true; world.group.add(m);
    PAINT.shells.push({ m, c, p: 0, col: new THREE.Color(PAINT_COLORS[i % 7]), done: false, x0: c.x0 - 0.3, x1: c.x1 + 0.3, z0: c.z0 - 0.3, z1: c.z1 + 0.3, h });
  });
  // 색깔 도둑 (회색 구름 도둑)
  const tb = new Batch();
  for (let k = 0; k < 6; k++) tb.add(G.ball, M(Math.cos(k) * 0.9, Math.sin(k * 2) * 0.3, Math.sin(k) * 0.6, 1.4, 1.1, 1.2), C('#9aa0ab'));
  tb.add(G.box, M(0, 0.25, 0.75, 1.6, 0.35, 0.1), C('#2d3436'));
  for (const s of [-1, 1]) { tb.add(G.ball, M(s * 0.38, 0.27, 0.82, 0.22, 0.18, 0.06), C('#ffffff')); tb.add(G.ball, M(s * 0.38, 0.26, 0.86, 0.1, 0.1, 0.04), C('#1b1f2a')); }
  tb.add(G.box, M(0, -0.25, 0.8, 0.5, 0.06, 0.04, 0, 0, 0.2), C('#2d3436'));
  tb.add(G.ball, M(0, 0.1, -1.0, 1.0, 1.1, 0.9), C('#c9a87a')); tb.add(G.box, M(0, 0.7, -1.0, 0.4, 0.1, 0.4), C('#8a5a33'));
  const th = new THREE.Mesh(tb.build(), solidMat); th.castShadow = true; world.group.add(th);
  PAINT.thief = { m: th, a: 0, hp: 6, down: false, laugh: 2 };
  Snd.tone(300, 0.8, 'sawtooth', 0.06, 120);
  toast('🦹 색깔 도둑이 마을 색을 훔쳐 갔어요! 🖌️ 물감으로 회색 건물을 칠해요');
  say({ pos: th.position }, '히히! 색깔은 다 내 거야~ 🎨', 2.6);
  uiKey = '';
}
function paintShoot() {
  if (!PAINT.on || P.mode !== 'walk' && P.mode !== 'fly') return false;
  const h = cam.yaw + Math.PI, up = -Math.sin(cam.pitch) * 0.2 + 0.25;
  if (P.mode === 'walk') P.heading = h;
  const dir = new THREE.Vector3(Math.sin(h), up, Math.cos(h)).normalize();
  const col = PAINT_COLORS[PAINT.ci++ % 7];
  paintBall(P.pos.clone().add(new THREE.Vector3(Math.sin(h) * 0.6, 1.5 * P.scale, Math.cos(h) * 0.6)), dir, col, true);
  Snd.tone(600, 0.1, 'triangle', 0.08, 300); P.cheerT = 0.25;
  return true;
}
function paintBall(from, dir, col, mine) {
  const m = new THREE.Mesh(G.ball, mat(col)); m.scale.setScalar(0.4); m.position.copy(from); scene.add(m);
  PAINT.balls.push({ m, v: dir.clone().multiplyScalar(24), t: 0, mine, col });
  if (mine && !PAINT.solo) netSend({ t: 'pb', id: NET.myId, p: [from.x, from.y, from.z], d: [dir.x, dir.y, dir.z], c: col });
}
function paintHitShell(i, col, mine, who) {
  const s = PAINT.shells[i]; if (!s || s.done) return;
  s.p = Math.min(1, s.p + 0.2);
  s.m.material.color.set('#8f8f8f').lerp(s.col, s.p);
  if (mine) { PAINT.mine++; if (!PAINT.solo) netSend({ t: 'pt', id: NET.myId, pid: PAINT.id, i, c: col }); }
  else if (who !== undefined) PAINT.scores.set(who, (PAINT.scores.get(who) || 0) + 1);
  if (s.p >= 1) {
    s.done = true; world.group.remove(s.m);
    PS.burst((s.x0 + s.x1) / 2, s.h * 0.6, (s.z0 + s.z1) / 2, 80, PAINT_COLORS, 7);
    Snd.harvest(); toast(`🌈 색이 돌아왔어요! (${PAINT.shells.filter(q => q.done).length}/${PAINT.shells.length})`);
    for (const sp of PAINT.splats.filter(q => q.shell === i)) scene.remove(sp.m);
    if (PAINT.shells.every(q => q.done)) { PAINT.thief.down = true; toast('🦹 앗! 색깔 도둑이 도망가요! 물감을 여섯 번 맞혀요!'); Snd.siren(); }
  }
}
function paintHitThief(mine, who) {
  const T = PAINT.thief; if (!T || T.hp <= 0) return;
  T.hp--; T.hitT = 0.4;
  if (mine) { PAINT.mine++; if (!PAINT.solo) netSend({ t: 'pthief', id: NET.myId, pid: PAINT.id }); } else if (who !== undefined) PAINT.scores.set(who, (PAINT.scores.get(who) || 0) + 1);
  say({ pos: T.m.position }, pick(['앗 차가워! 🥶', '으악 물감이다! 😵', '그만~! 돌려줄게! 😭']), 1.4);
  Snd.bump();
  if (T.hp <= 0) paintWin();
}
function paintWin() {
  const T = PAINT.thief;
  PS.burst(T.m.position.x, T.m.position.y, T.m.position.z, 120, PAINT_COLORS.concat(['#ffffff']), 9);
  T.m.visible = false; PAINT.done = true;
  Snd.fanfare(); setTimeout(() => Snd.fanfare(), 800); P.cheerT = 3; flash();
  SKY.force.bow = 1; setTimeout(() => { delete SKY.force.bow; }, 25000);
  takeItem('rainbowpaint');
  save.stars = (save.stars | 0) + 2; store(); if (typeof renderMission === 'function') renderMission();
  const rows = [{ name: myName() + ' (나)', sc: PAINT.mine }];
  for (const [id, sc] of PAINT.scores) { const pr = NET.peers.get(id); rows.push({ name: pr ? pr.name : '친구', sc }); }
  rows.sort((a, b) => b.sc - a.sc);
  setTimeout(() => sheet('🌈 마을에 색이 돌아왔어요! 색깔 도둑이 색을 돌려줬어요', rows.map((r, i) => ({ icon: ['🥇', '🥈', '🥉', '🎖️'][Math.min(i, 3)], label: r.name, sub: `${r.sc}번 칠했어요 · ⭐ +2`, fn: () => {} }))), 900);
  setTimeout(() => paintEnd(true), 1500);
}
function paintEnd(keep) {
  if (!PAINT.on) return;
  PAINT.on = false;
  for (const s of PAINT.shells) world.group.remove(s.m);
  for (const b of PAINT.balls) scene.remove(b.m);
  for (const sp of PAINT.splats) scene.remove(sp.m);
  if (PAINT.thief) world.group.remove(PAINT.thief.m);
  PAINT.shells = []; PAINT.balls = []; PAINT.splats = []; PAINT.thief = null;
  uiKey = '';
}
function paintNet(d, pr) {
  if (d.t === 'paint') {
    if (!pr || pr.place !== myPlace() || SPACE.mode || INT.active) return;
    sheet(`🦹 ${pr.name}(이)가 색깔 도둑을 잡으러 가요!`, [{ icon: '🖌️', label: '같이 칠하기!', sub: '누가 더 많이 칠하나 시합해요', fn: () => paintStart(d.opt, false) }, { icon: '🙅', label: '안 할래요', sub: '', fn: () => {} }]);
  } else if (!PAINT.on) return;
  else if (d.t === 'pb' && Array.isArray(d.p)) paintBall(new THREE.Vector3(...d.p), new THREE.Vector3(...d.d), String(d.c || '#ffffff'), false);
  else if (d.t === 'pt' && d.pid === PAINT.id) paintHitShell(d.i | 0, d.c, false, d.id);
  else if (d.t === 'pthief' && d.pid === PAINT.id) paintHitThief(false, d.id);
}
function paintTick(dt) {
  const town = playing && world && !SPACE.mode && !INT.active;
  // 회색 정도: 칠할수록 화면에 색이 돌아와요
  const left = PAINT.on && PAINT.shells.length ? PAINT.shells.filter(s => !s.done).length / PAINT.shells.length : 0;
  const target = PAINT.on && town && !PAINT.done ? 0.25 + left * 0.6 : 0;
  PAINT.gray = damp(PAINT.gray, target, 2, dt);
  renderer.domElement.style.filter = PAINT.gray > 0.01 ? `grayscale(${PAINT.gray.toFixed(2)})` : '';
  if (!PAINT.on) return;
  if (!playing) { paintEnd(false); return; }
  // 물감 공
  for (let i = PAINT.balls.length - 1; i >= 0; i--) {
    const b = PAINT.balls[i]; b.t += dt; b.v.y -= 9 * dt; b.m.position.addScaledVector(b.v, dt);
    const p = b.m.position;
    let hit = b.t > 3 || p.y < groundAt(p.x, p.z, p.y + 1);
    if (!hit) PAINT.shells.forEach((s, k) => { if (!hit && !s.done && p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1 && p.y < s.h) { hit = true; if (b.mine) paintHitShell(k, b.col, true); const sp = new THREE.Mesh(G.ball, mat(b.col)); sp.scale.set(0.9, 0.9, 0.9); sp.position.copy(p); scene.add(sp); PAINT.splats.push({ m: sp, shell: k }); } });
    const T = PAINT.thief;
    if (!hit && T && T.down && T.hp > 0 && p.distanceTo(T.m.position) < 2.0) { hit = true; if (b.mine) paintHitThief(true); }
    if (hit) { PS.burst(p.x, p.y, p.z, 14, [b.col, '#ffffff'], 3); scene.remove(b.m); PAINT.balls.splice(i, 1); }
  }
  // 도둑은 하늘을 빙빙 돌다가, 다 칠하면 내려와서 도망다녀요
  const T = PAINT.thief;
  if (T && T.hp > 0) {
    T.a += dt * (T.down ? 0.35 : 0.2);
    const o = PAINT.opt, r = T.down ? 10 : 22;
    const x = o.cx + Math.cos(T.a) * r, z = o.cz + Math.sin(T.a * 1.3) * r;
    const y = (T.down ? groundAt(x, z, 50) + 3.2 : 28) + Math.sin(time * 2) * 0.6;
    T.m.position.set(x, y, z); T.m.rotation.y = -T.a;
    if (T.hitT > 0) { T.hitT -= dt; T.m.scale.setScalar(1 + Math.sin(time * 40) * 0.1); } else T.m.scale.setScalar(1);
    T.laugh -= dt; if (T.laugh <= 0) { T.laugh = rand(6, 10); say({ pos: T.m.position }, T.down ? pick(['잡아 봐라~ 🏃', '메롱~ 😝']) : pick(['히히! 색깔은 내 거야~ 🎨', '회색 마을이 좋아! 😈']), 1.8); }
    if (Math.random() < dt * 5) PS.emit(x, y - 0.5, z, rand(-1, 1), -1, rand(-1, 1), 1, '#9aa0ab');
  }
}

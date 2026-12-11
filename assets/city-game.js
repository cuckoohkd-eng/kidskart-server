'use strict';
// ===== 꼬마 시티 탐험 (놀이): 혼자서도, 친구랑 같이도 하는 미니게임 =====
// ⭐ 별 찾기 시합 · 🙈 숨바꼭질 · ⛄ 눈싸움 · 🫧 비눗방울 잡기
const GAMES = {
  paint: { icon: '🎨', name: '색깔 도둑 잡기', sub: '회색이 된 마을을 물감으로 칠해요', len: 0 },
  star: { icon: '⭐', name: '반짝 별 찾기 시합', sub: '1분 동안 별을 많이 모아요', len: 60 },
  hide: { icon: '🙈', name: '숨바꼭질', sub: '숨은 친구를 찾아요', len: 75 },
  snow: { icon: '⛄', name: '눈싸움', sub: '눈덩이로 눈사람을 맞혀요', len: 60 },
  bubble: { icon: '🫧', name: '비눗방울 잡기', sub: '헤엄치며 방울을 톡톡', len: 60 },
};
const GAME = { on: false, kind: null, t: 0, score: 0, scores: new Map(), stars: null, mesh: null, hiders: [], seeker: null, freeze: 0, balls: [], targets: [], bubbles: [], solo: true, ended: 0, endT: 0, id: 0 };
const gamesHere = () => {
  if (INT.active || !world) return [];
  if (SPACE.mode === 'sea') return ['bubble'];
  if (SPACE.mode === 'snow') return ['snow', 'star'];
  if (SPACE.mode === 'moon' || SPACE.mode === 'mars') return ['star'];
  if (SPACE.mode) return [];
  return world.key === 'snow' ? ['paint', 'star', 'hide', 'snow'] : ['paint', 'star', 'hide'];
};
function gameMenu() {
  if (PAINT.on) { sheet('🎨 색깔 도둑 잡는 중이에요', [{ icon: '🛑', label: '그만하기', sub: '', fn: () => paintEnd(false) }, { icon: '▶️', label: '계속하기', sub: '', fn: () => {} }]); return; }
  if (GAME.on) { sheet(`${GAMES[GAME.kind].icon} ${GAMES[GAME.kind].name} 중이에요`, [{ icon: '🛑', label: '그만하기', sub: '', fn: () => gameEnd(true) }, { icon: '▶️', label: '계속하기', sub: '', fn: () => {} }]); return; }
  const list = gamesHere();
  if (!list.length) { toast('여기서는 놀이를 할 수 없어요. 밖으로 나가 봐요!'); return; }
  const friends = typeof NET !== 'undefined' ? [...NET.peers.values()].filter(p => p.has && p.place === myPlace()).length : 0;
  sheet(`🎈 무슨 놀이를 할까요?${friends ? ` (친구 ${friends}명이랑 같이!)` : ''}`, list.map(k => ({ icon: GAMES[k].icon, label: GAMES[k].name, sub: GAMES[k].sub, fn: () => k === 'paint' ? paintStart(null, true) : gameStart(k, null, true) })));
}
// seed와 중심점이 같으면 어느 휴대폰에서나 별 자리가 똑같아요
function gameStart(kind, opt, mine) {
  if (GAME.on) gameEnd(false);
  opt = opt || { seed: (Math.random() * 1e6) | 0, cx: P.pos.x, cy: P.pos.y, cz: P.pos.z, seeker: typeof NET !== 'undefined' ? NET.myId : 0, id: (Math.random() * 1e9) | 0 };
  Object.assign(GAME, { on: true, kind, t: GAMES[kind].len, score: 0, scores: new Map(), freeze: 0, opt, id: opt.id, ended: 0, endT: 0, caught: false });
  if (typeof NET !== 'undefined') for (const pr of NET.peers.values()) pr.hideFound = false;
  GAME.solo = !(typeof NET !== 'undefined' && [...NET.peers.values()].some(p => p.has && p.place === myPlace()));
  if (mine && typeof netSend === 'function' && !GAME.solo) netSend({ t: 'game', id: NET.myId, kind, opt });
  const r = srand(opt.seed);
  if (kind === 'star') gameStars(r, opt);
  if (kind === 'hide') gameHide(r, opt);
  if (kind === 'snow') gameSnow(r, opt);
  if (kind === 'bubble') gameBubbles(r, opt);
  Snd.fanfare();
  toast(`${GAMES[kind].icon} ${GAMES[kind].name} 시작!`);
  uiKey = '';
}
// ---------- ⭐ 별 찾기 ----------
function gameStars(r, o) {
  GAME.stars = [];
  const geo = new THREE.OctahedronGeometry(0.45, 0), m = new THREE.MeshBasicMaterial({ color: '#ffe066' });
  for (let i = 0; i < 300 && GAME.stars.length < 24; i++) {
    const a = r() * Math.PI * 2, d = 4 + r() * 34, x = o.cx + Math.cos(a) * d, z = o.cz + Math.sin(a) * d;
    const y = groundAt(x, z, o.cy + 1);
    if (Math.abs(y - o.cy) > 6 || inBuilding(x, y + 0.6, z)) continue;
    if (world.seaZ !== undefined && !SPACE.mode && z > world.seaZ - 1) continue;
    const me = new THREE.Mesh(geo, m); me.position.set(x, y + 1.1, z); me.scale.y = 1.4; scene.add(me);
    GAME.stars.push({ x, y: y + 1.1, z, me, got: false });
  }
}
function gameSpin() { if (GAME.on && GAME.kind === 'star') for (const s of GAME.stars) if (!s.got && Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 6) starGot(s, true); }
function starGot(s, mineGot, who) {
  if (s.got) return;
  s.got = true; s.me.visible = false;
  PS.burst(s.x, s.y, s.z, 20, ['#ffe066', '#ffffff'], 3);
  if (mineGot) {
    GAME.score++; Snd.tone(880 + GAME.score * 20, 0.12, 'triangle', 0.12);
    if (!GAME.solo) netSend({ t: 'gs', id: NET.myId, gid: GAME.id, i: GAME.stars.indexOf(s) });
  } else if (who !== undefined) GAME.scores.set(who, (GAME.scores.get(who) || 0) + 1);
  if (GAME.stars.every(q => q.got)) GAME.t = Math.min(GAME.t, 0.01);
}
// ---------- 🙈 숨바꼭질 ----------
// 혼자: 마을 아이 셋이 숨어요. 친구랑: 시작한 사람이 술래, 나머지는 숨어요
function gameHide(r, o) {
  GAME.hiders = [];
  const iAmSeeker = GAME.solo || o.seeker === (typeof NET !== 'undefined' ? NET.myId : 0);
  GAME.seeker = iAmSeeker;
  if (GAME.solo) {
    const cols = world.cols.filter(c => !c.y0 && c.h > 2 && Math.hypot((c.x0 + c.x1) / 2 - o.cx, (c.z0 + c.z1) / 2 - o.cz) < 55 && Math.hypot((c.x0 + c.x1) / 2 - o.cx, (c.z0 + c.z1) / 2 - o.cz) > 12);
    for (let i = 0; i < 3 && cols.length; i++) {
      const c = cols.splice((r() * cols.length) | 0, 1)[0];
      // 건물 뒤쪽 (시작한 곳에서 안 보이는 쪽)
      const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, dx = cx - o.cx, dz = cz - o.cz;
      let x, z;
      if (Math.abs(dx) > Math.abs(dz)) { x = dx > 0 ? c.x1 + 0.7 : c.x0 - 0.7; z = c.z0 + r() * (c.z1 - c.z0); }
      else { z = dz > 0 ? c.z1 + 0.7 : c.z0 - 0.7; x = c.x0 + r() * (c.x1 - c.x0); }
      if (inBuilding(x, 0.5, z)) continue;
      const look = Object.assign(randomPersonOpts(), { scale: 0.72 });
      const p = makePerson(look); const y = groundAt(x, z);
      p.g.position.set(x, y, z); p.g.rotation.y = Math.atan2(cx - x, cz - z) + Math.PI; world.group.add(p.g);
      GAME.hiders.push({ p, pos: p.g.position, name: pick(['서아', '도하', '이안', '지호', '하린', '유나', '시우']), found: false, giggle: 4 + r() * 6 });
    }
  }
  if (iAmSeeker) {
    GAME.freeze = 8; fade(true, '🙈 눈 감고 열까지 세요… 친구들이 숨는 중!');
    P.vel.set(0, 0, 0);
  } else toast('🏃 빨리 숨어요! 술래가 열까지 세고 있어요');
}
function hideFound(h) {
  h.found = true; GAME.score++;
  Snd.fanfare(); P.cheerT = 1.5;
  say(h, pick(['앗! 들켰다! 😆', '찾았다! 🙈', '어떻게 알았어? 😲']), 2);
  PS.burst(h.pos.x, h.pos.y + 1.5, h.pos.z, 30, ['#ffd23f', '#ff8fc8', '#ffffff'], 4);
  toast(`🙈 ${h.name} 찾았다! (${GAME.score}/${GAME.hiders.length})`);
  if (GAME.hiders.every(q => q.found)) GAME.t = Math.min(GAME.t, 1.5);
}
// ---------- ⛄ 눈싸움 ----------
function gameSnow(r, o) {
  GAME.targets = [];
  const sb = new Batch(), W = C('#ffffff');
  sb.add(G.ball, M(0, 0.5, 0, 1.0, 0.95, 1.0), W); sb.add(G.ball, M(0, 1.25, 0, 0.72, 0.68, 0.72), W);
  for (const s of [-0.1, 0.1]) sb.add(G.ball, M(s, 1.33, 0.3, 0.07, 0.07, 0.05), C('#1b1f2a'));
  sb.add(G.cone, M(0, 1.25, 0.42, 0.08, 0.28, 0.08, 0, Math.PI / 2), C('#ff8a3d')); sb.add(G.cyl, M(0, 1.62, 0, 0.4, 0.3, 0.4), C('#e8384f'));
  GAME.snowGeo = sb.build();
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(GAME.snowGeo, solidMat); m.castShadow = true; scene.add(m); const t = { m, a: r() * 6.3, d: 7 + r() * 9, sp: (0.25 + r() * 0.35) * (i % 2 ? 1 : -1), pop: 0 }; GAME.targets.push(t); }
}
function snowThrow(from, dir, mine) {
  const m = new THREE.Mesh(G.ball, mat('#ffffff')); m.scale.setScalar(0.32); m.position.copy(from); scene.add(m);
  GAME.balls.push({ m, v: dir.clone().multiplyScalar(17).add(new THREE.Vector3(0, 4.5, 0)), t: 0, mine });
  if (mine) { Snd.tone(500, 0.15, 'triangle', 0.1, 250); if (!GAME.solo) netSend({ t: 'gb', id: NET.myId, p: [from.x, from.y, from.z], d: [dir.x, dir.y, dir.z] }); }
}
function gameThrow() {
  if (!GAME.on || GAME.kind !== 'snow' || P.mode !== 'walk') return false;
  const dir = new THREE.Vector3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw));
  P.heading = Math.atan2(dir.x, dir.z); P.cheerT = 0.3;
  snowThrow(P.pos.clone().add(new THREE.Vector3(dir.x * 0.6, 1.6, dir.z * 0.6)), dir, true);
  return true;
}
// ---------- 🫧 비눗방울 ----------
function gameBubbles(r, o) {
  GAME.bubbles = [];
  const m = new THREE.MeshStandardMaterial({ color: '#dff6ff', transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.3, depthWrite: false });
  for (let i = 0; i < 36; i++) {
    const me = new THREE.Mesh(G.ball, m); const s = 0.8 + r() * 0.9; me.scale.setScalar(s); scene.add(me);
    const b = { me, s, x: o.cx + (r() - 0.5) * 50, z: o.cz + (r() - 0.5) * 50, y: 0, sp: 0.8 + r() * 1.4, got: false };
    b.y = seaGround(b.x, b.z) + r() * 25; GAME.bubbles.push(b);
  }
}
// ---------- 끝 ----------
function gameEnd(show) {
  if (!GAME.on) return;
  const kind = GAME.kind;
  GAME.on = false; GAME.freeze = 0; fade(false);
  if (GAME.stars) for (const s of GAME.stars) scene.remove(s.me); GAME.stars = null;
  for (const h of GAME.hiders) h.p.g.parent && h.p.g.parent.remove(h.p.g); GAME.hiders = [];
  for (const t of GAME.targets) scene.remove(t.m); GAME.targets = [];
  for (const b of GAME.balls) scene.remove(b.m); GAME.balls = [];
  for (const b of GAME.bubbles) scene.remove(b.me); GAME.bubbles = [];
  if (!show) { uiKey = ''; return; }
  save.stars = (save.stars | 0) + 1; store();
  if (typeof renderMission === 'function') renderMission();
  const rows = [{ name: myName() + ' (나)', sc: GAME.score }];
  if (typeof NET !== 'undefined') for (const [id, sc] of GAME.scores) { const pr = NET.peers.get(id); rows.push({ name: pr ? pr.name : '친구', sc }); }
  rows.sort((a, b) => b.sc - a.sc);
  const unit = kind === 'hide' ? (GAME.seeker ? '명 찾음' : '') : '점';
  const medal = ['🥇', '🥈', '🥉', '🎖️'];
  let title = `${GAMES[kind].icon} 놀이 끝! ⭐ +1`;
  if (kind === 'hide' && !GAME.seeker) title = GAME.caught ? '🙈 들켰어요! 다음엔 더 꼭꼭 숨어요' : '🎉 끝까지 안 들켰어요! 숨기 왕!';
  Snd.fanfare(); P.cheerT = 2;
  sheet(title, rows.map((r, i) => ({ icon: medal[Math.min(i, 3)], label: r.name, sub: unit ? `${r.sc}${unit}` : '', fn: () => {} })));
  if (!GAME.solo && typeof netSend === 'function') netSend({ t: 'gend', id: NET.myId, gid: GAME.id, sc: GAME.score });
  uiKey = '';
}
// ---------- 친구 메시지 ----------
function gameNet(d, pr) {
  if (d.t === 'game') {
    if (!GAMES[d.kind] || !pr || pr.place !== myPlace() || !gamesHere().includes(d.kind)) return;
    sheet(`${GAMES[d.kind].icon} ${pr.name}(이)가 ${GAMES[d.kind].name}을(를) 시작했어요!`, [
      { icon: '🙌', label: '같이 하기!', sub: d.kind === 'hide' ? `${pr.name}(이)가 술래예요` : '', fn: () => gameStart(d.kind, d.opt, false) },
      { icon: '🙅', label: '안 할래요', sub: '', fn: () => {} },
    ]);
  } else if (!GAME.on) return;
  else if (d.t === 'gs' && d.gid === GAME.id && GAME.stars) { const s = GAME.stars[d.i]; if (s && !s.got) starGot(s, false, d.id); }
  else if (d.t === 'gb' && Array.isArray(d.p)) { snowThrow(new THREE.Vector3(...d.p), new THREE.Vector3(...d.d), false); }
  else if (d.t === 'gh') { if (d.to === NET.myId) { flash(); say(P, '앗 차가워! ❄️😆', 1.5); Snd.bump(); } else GAME.scores.set(d.id, (GAME.scores.get(d.id) || 0) + 1); }
  else if (d.t === 'gf') { if (d.to === NET.myId) { GAME.caught = true; toast(`🙈 ${pr ? pr.name : '술래'}에게 들켰어요!`); Snd.bump(); } }
  else if (d.t === 'gend' && d.gid === GAME.id) GAME.scores.set(d.id, d.sc);
}
// ---------- 매 프레임 ----------
function gameTick(dt) {
  const chip = $('gameChip');
  if (chip) {
    chip.classList.toggle('hidden', !playing || (!GAME.on && !gamesHere().length));
    chip.textContent = PAINT.on ? `🎨 칠하기 ${PAINT.shells.filter(s => s.done).length}/${PAINT.shells.length}` : GAME.on ? `${GAMES[GAME.kind].icon} ⏱️ ${Math.ceil(Math.max(0, GAME.freeze > 0 ? GAME.freeze : GAME.t))} · ${GAME.kind === 'hide' && !GAME.seeker ? '숨는 중' : GAME.score + '점'}` : '🎈 놀이';
  }
  if (!GAME.on) return;
  if (!playing) { gameEnd(false); return; }
  if (GAME.freeze > 0) {
    GAME.freeze -= dt;
    $('fade').textContent = `🙈 눈 감고 세는 중… ${Math.ceil(GAME.freeze)}`;
    if (GAME.freeze <= 0) { fade(false); toast('👀 다 숨었니? 찾으러 간다~!'); Snd.ding(); }
    return;
  }
  GAME.t -= dt;
  if (GAME.t <= 0) { gameEnd(true); return; }
  const k = GAME.kind;
  if (k === 'star' && GAME.stars) {
    for (const s of GAME.stars) {
      if (s.got) continue;
      s.me.rotation.y += dt * 3; s.me.position.y = s.y + Math.sin(time * 3 + s.x) * 0.2;
      if (Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 1.5 * Math.max(1, P.scale) && Math.abs(s.y - P.pos.y - 1) < 2.5 * Math.max(1, P.scale)) starGot(s, true);
    }
  } else if (k === 'hide') {
    if (GAME.seeker) {
      for (const h of GAME.hiders) {
        if (h.found) continue;
        h.p.phase += dt; pose(h.p, 'sit', 1, time);
        h.giggle -= dt;
        const d = h.pos.distanceTo(P.pos);
        if (h.giggle <= 0) { h.giggle = rand(6, 10); if (d < 30) { say(h, pick(['히히 🤭', '쉿… 🤫', '여기 없지롱~']), 1.6); Snd.tone(1200, 0.08, 'sine', 0.05); } }
        if (d < 2.6) hideFound(h);
      }
      // 친구 찾기
      if (!GAME.solo) for (const pr of NET.peers.values()) {
        if (!pr.has || pr.place !== myPlace() || pr.hideFound) continue;
        if (pr.pos.distanceTo(P.pos) < 2.6) { pr.hideFound = true; GAME.score++; Snd.fanfare(); say(pr, '앗! 들켰다! 😆', 2); toast(`🙈 ${pr.name} 찾았다!`); netSend({ t: 'gf', id: NET.myId, to: pr.id }); }
      }
    }
  } else if (k === 'snow') {
    const o = GAME.opt;
    for (const t of GAME.targets) {
      t.a += t.sp * dt;
      const x = o.cx + Math.cos(t.a) * t.d, z = o.cz + Math.sin(t.a) * t.d;
      t.m.position.set(x, groundAt(x, z, o.cy + 1), z); t.m.rotation.y = -t.a;
      if (t.pop > 0) { t.pop -= dt; t.m.scale.setScalar(Math.max(0.01, 1 - t.pop)); } else t.m.scale.setScalar(1);
    }
    for (let i = GAME.balls.length - 1; i >= 0; i--) {
      const b = GAME.balls[i];
      b.t += dt; b.v.y -= 14 * dt; b.m.position.addScaledVector(b.v, dt);
      let hit = b.m.position.y < groundAt(b.m.position.x, b.m.position.z, b.m.position.y + 1) || b.t > 3;
      if (b.mine && !hit) {
        for (const t of GAME.targets) if (t.pop <= 0 && Math.hypot(t.m.position.x - b.m.position.x, t.m.position.z - b.m.position.z) < 0.9 && b.m.position.y - t.m.position.y < 2) {
          hit = true; t.pop = 1; t.a += rand(1, 3); GAME.score++; Snd.pop(); toast(`⛄ 맞혔다! ${GAME.score}점`);
        }
        if (!GAME.solo) for (const pr of NET.peers.values()) if (pr.has && pr.place === myPlace() && pr.pos.distanceTo(b.m.position) < 1.2 && b.m.position.y - pr.pos.y < 2) {
          hit = true; GAME.score++; Snd.pop(); say(pr, '앗 차가워! ❄️', 1.4); netSend({ t: 'gh', id: NET.myId, to: pr.id });
        }
      }
      if (hit) { PS.burst(b.m.position.x, b.m.position.y, b.m.position.z, 16, ['#ffffff', '#dff6ff'], 3); scene.remove(b.m); GAME.balls.splice(i, 1); }
    }
  } else if (k === 'bubble') {
    for (const b of GAME.bubbles) {
      b.y += b.sp * dt;
      if (b.y > UW.y + UND.top - 2) { b.y = seaGround(b.x, b.z) + 0.5; b.got = false; b.me.visible = true; }
      b.me.position.set(b.x + Math.sin(time + b.s * 5) * 0.4, b.y, b.z);
      if (!b.got && b.me.position.distanceTo(P.pos) < 1.3 + b.s * 0.5) { b.got = true; b.me.visible = false; GAME.score++; Snd.tone(1000 + Math.random() * 600, 0.08, 'sine', 0.12); PS.burst(b.me.position.x, b.me.position.y, b.me.position.z, 10, ['#ffffff', '#bff0ff'], 2); }
    }
  }
}

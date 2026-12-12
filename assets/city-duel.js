'use strict';
// ===== 온라인 1:1 이색 대결 6종 (폭탄돌리기 · 뽕망치 · 거인vs개미 · 범퍼카 · 하늘링 · 바닥이 용암) =====
(function () {
  const DUELS = {
    bomb:   { icon: '💣', name: '폭탄 돌리기', sub: '15초! 부딪혀서 폭탄을 넘겨요', dur: 15 },
    hammer: { icon: '🔨', name: '별 뽕망치 밀어내기', sub: '공중 링 밖으로 떨어뜨리면 승리!', dur: 45 },
    giant:  { icon: '🦖', name: '거인 vs 개미 추격전', sub: '30초! 잡히지 말고 도망가요', dur: 30 },
    bumper: { icon: '🚗', name: '즉석 범퍼카 배틀', sub: '20초! 부딪혀서 점수를 따요', dur: 20 },
    ring:   { icon: '🦸', name: '슈퍼맨 하늘 링 레이스', sub: '하늘 무지개 링 10개 먼저 통과!', dur: 60 },
    lava:   { icon: '🌋', name: '바닥이 용암이야!', sub: '초록 안전 원 안으로 피하세요!', dur: 28 },
  };

  const D = {
    active: false, kind: '', peerId: null, peerName: '로봇 친구', isHost: true,
    cx: 0, cy: 0, cz: 0, t: 0, cd: 0, myScore: 0, opScore: 0,
    holder: 'me', group: null, bombMesh: null, rings: [], ringIdx: 0,
    safeX: 0, safeZ: 0, safeR: 5.5, lavaPhase: 'safe', lavaT: 0,
    bot: null, botPos: new THREE.Vector3(), botVel: new THREE.Vector3(), botH: 0,
    kart: null, hud: null, ended: false,
  };

  // 상단 대결 점수판 HUD
  (() => {
    const h = document.createElement('div');
    h.id = 'duelHud';
    h.style.cssText = 'position:fixed;left:50%;top:max(14vh,54px);transform:translateX(-50%);z-index:8;display:none;align-items:center;gap:12px;padding:8px 20px;border-radius:999px;background:linear-gradient(145deg,rgba(45,30,100,.88),rgba(200,50,120,.88));border:2px solid #fff;color:#fff;font-weight:900;font-size:min(4.2vh,18px);box-shadow:0 6px 20px rgba(0,0,0,.35);white-space:nowrap;pointer-events:none';
    document.body.appendChild(h);
    D.hud = h;
  })();

  function sendDuel(payload) {
    if (D.peerId === null || typeof netSend !== 'function') return;
    netSend(Object.assign({ t: 'duel', to: D.peerId }, payload));
  }

  function getOpponentPos() {
    if (D.peerId !== null && typeof NET !== 'undefined') {
      const pr = NET.peers.get(D.peerId);
      if (pr && pr.has) return pr.pos;
    }
    return D.bot ? D.botPos : null;
  }

  function makeSimpleKart(col) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.55, 2.3), mat(col));
    body.position.y = 0.45; g.add(body);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.14, 8, 20), new THREE.MeshBasicMaterial({ color: '#ffd23f' }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.35; g.add(ring);
    return g;
  }

  function cleanupDuel() {
    D.active = false;
    D.hud.style.display = 'none';
    if (D.group && D.group.parent) D.group.parent.remove(D.group);
    D.group = null; D.bombMesh = null; D.rings = [];
    if (D.bot && D.bot.g && D.bot.g.parent) D.bot.g.parent.remove(D.bot.g);
    D.bot = null;
    if (D.kart && D.kart.parent) D.kart.parent.remove(D.kart);
    D.kart = null;
    if (P.mode === 'bumper') P.mode = 'walk';
    if (P.scale !== 1) { P.scale = 1; P.person.g.scale.setScalar(1); }
    if (P.hero && D.kind === 'ring') { P.mode = 'walk'; setSuit(false); heroReset(); }
    uiKey = '';
  }

  function endDuel(win, reason) {
    if (!D.active || D.ended) return;
    D.ended = true;
    const kind = D.kind;
    cleanupDuel();
    if (win) {
      save.stars = (save.stars | 0) + 3; store();
      if (typeof renderMission === 'function') renderMission();
      Snd.fanfare(); P.cheerT = 2.2;
      PS.burst(P.pos.x, P.pos.y + 1.5, P.pos.z, 60, ['#ffd23f', '#ff6fae', '#34c759', '#ffffff'], 6);
      toast(`🏆 '${DUELS[kind].name}' 승리! ⭐ +3 (${reason})`);
      if (typeof koSpeak === 'function') koSpeak(`대결 승리! 정말 잘했어요!`, true);
    } else {
      Snd.bump();
      toast(`😅 아쉽다! '${DUELS[kind].name}' 패배 (${reason})`);
      if (typeof koSpeak === 'function') koSpeak(`아쉽지만 다음엔 꼭 이길 수 있어요!`, true);
    }
  }

  function startDuel(kind, peerId, peerName, isHost, cx, cz) {
    if (D.active || !DUELS[kind]) return;
    if (P.mode === 'drive' && P.vehicle) { P.vehicle.v = 0; exitVehicle(); }
    if (P.mode === 'rest') standUp();
    D.active = true; D.ended = false; D.kind = kind; D.peerId = peerId;
    D.peerName = peerName || '로봇 친구'; D.isHost = isHost;
    D.cx = cx; D.cz = cz; D.cy = groundAt(cx, cz);
    D.t = DUELS[kind].dur; D.cd = 0; D.myScore = 0; D.opScore = 0;
    D.holder = isHost ? 'me' : 'op';
    D.group = new THREE.Group(); scene.add(D.group);
    D.hud.style.display = 'flex';

    // 솔로 연습 시 AI 로봇 상대 생성
    if (peerId === null) {
      const botP = makePerson(Object.assign({}, LOOK_DEFAULT, { name: '로봇 친구', shirt: '#ff6fae', hair: 'cap', hairColor: '#3d9bff' }));
      scene.add(botP.g);
      D.bot = botP;
      D.botPos.set(cx + 4, D.cy, cz);
      D.botVel.set(0, 0, 0);
      D.botH = Math.PI;
    }

    const side = isHost ? -3.5 : 3.5;
    if (kind === 'hammer') {
      D.cy += 12;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 0.8, 32), mat('#ffd23f'));
      ring.position.set(cx, D.cy - 0.4, cz); D.group.add(ring);
      const line = new THREE.Mesh(new THREE.RingGeometry(9.4, 9.9, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff4f6d', side: THREE.DoubleSide }));
      line.position.set(cx, D.cy + 0.03, cz); D.group.add(line);
      P.pos.set(cx + side, D.cy + 0.1, cz); P.vel.set(0, 0, 0); P.onGround = true;
      if (D.bot) D.botPos.set(cx + 3.5, D.cy + 0.1, cz);
    } else if (kind === 'giant') {
      P.pos.set(cx + side, D.cy, cz); P.vel.set(0, 0, 0);
      P.scale = isHost ? 2.5 : 0.38; P.person.g.scale.setScalar(P.scale);
      if (D.bot) { D.botPos.set(cx + 4, D.cy, cz); D.bot.g.scale.setScalar(0.38); }
      toast(isHost ? '🦖 당신은 거인! 30초 안에 개미를 잡아요!' : '🐜 당신은 개미! 30초 동안 도망가요!');
    } else if (kind === 'bumper') {
      const fence = new THREE.Mesh(new THREE.TorusGeometry(13, 0.35, 8, 36).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#3df0ff' }));
      fence.position.set(cx, D.cy + 0.5, cz); D.group.add(fence);
      D.kart = makeSimpleKart(isHost ? '#3d9bff' : '#ff6fae');
      scene.add(D.kart);
      P.mode = 'bumper'; P.pos.set(cx + side, D.cy, cz); P.vel.set(0, 0, 0);
      if (D.bot) {
        const bk = makeSimpleKart('#ff6fae'); D.bot.g.add(bk);
        D.botPos.set(cx + 3.5, D.cy, cz);
      }
    } else if (kind === 'ring') {
      D.rings = []; D.ringIdx = 0;
      for (let i = 0; i < 10; i++) {
        const rx = cx + Math.sin(i * 0.7) * 18, ry = D.cy + 14 + i * 2.5, rz = cz - (i + 1) * 16;
        const m = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.35, 10, 28), new THREE.MeshBasicMaterial({ color: i === 0 ? '#ffd23f' : '#ff6fae' }));
        m.position.set(rx, ry, rz); D.group.add(m);
        D.rings.push({ x: rx, y: ry, z: rz, m });
      }
      setSuit(true); P.mode = 'fly'; P.pos.set(cx + side, D.cy + 12, cz); P.vel.set(0, 0, 0);
      if (D.bot) D.botPos.set(cx + 3.5, D.cy + 12, cz);
    } else if (kind === 'lava') {
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 0.3, 32), new THREE.MeshBasicMaterial({ color: '#ff5a1f' }));
      floor.position.set(cx, D.cy + 0.12, cz); D.group.add(floor); D.lavaFloor = floor;
      const safe = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 0.35, 28), new THREE.MeshBasicMaterial({ color: '#34c759' }));
      safe.position.set(cx, D.cy + 0.16, cz); D.group.add(safe); D.safeMesh = safe;
      D.safeX = cx; D.safeZ = cz; D.safeR = 5.5; D.lavaPhase = 'safe'; D.lavaT = 3.5;
      P.pos.set(cx + side * 0.5, D.cy + 0.35, cz); P.vel.set(0, 0, 0);
      if (D.bot) D.botPos.set(cx + 2, D.cy + 0.35, cz);
    } else if (kind === 'bomb') {
      const bm = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 12), new THREE.MeshBasicMaterial({ color: '#ff3d6e' }));
      D.group.add(bm); D.bombMesh = bm;
      P.pos.set(cx + side, D.cy, cz); P.vel.set(0, 0, 0);
      if (D.bot) D.botPos.set(cx + 4, D.cy, cz);
    }

    Snd.hero();
    toast(`⚔️ '${DUELS[kind].name}' 시작!`);
    if (typeof koSpeak === 'function') koSpeak(`${DUELS[kind].name} 시작!`, true);
    uiKey = '';
  }

  function swingHammer() {
    if (!D.active || D.kind !== 'hammer' || D.cd > 0) return;
    D.cd = 0.65;
    Snd.boing();
    P.cheerT = 0.35;
    const op = getOpponentPos();
    if (!op) return;
    const d = Math.hypot(op.x - P.pos.x, op.z - P.pos.z);
    if (d < 3.6) {
      const dx = op.x - P.pos.x, dz = op.z - P.pos.z, l = Math.hypot(dx, dz) || 1;
      PS.burst(op.x, op.y + 1, op.z, 25, ['#ffd23f', '#ff6fae', '#ffffff'], 5);
      if (D.bot) {
        D.botVel.x += (dx / l) * 14;
        D.botVel.z += (dz / l) * 14;
      } else {
        sendDuel({ op: 'hit', vx: (dx / l) * 14, vz: (dz / l) * 14 });
      }
    }
  }

  function duelTick(dt) {
    if (!D.active || D.ended) return;
    D.t -= dt; D.cd = Math.max(0, D.cd - dt);

    // 봇 AI 움직임 (솔로 연습용)
    if (D.bot) {
      const bx = D.botPos.x, bz = D.botPos.z;
      let tx = D.cx, tz = D.cz, ty = D.cy;
      if (D.kind === 'bomb') {
        if (D.holder === 'op') { tx = P.pos.x; tz = P.pos.z; }
        else { tx = bx + (bx - P.pos.x); tz = bz + (bz - P.pos.z); }
      } else if (D.kind === 'hammer') {
        tx = P.pos.x; tz = P.pos.z;
      } else if (D.kind === 'giant') {
        tx = bx + (bx - P.pos.x); tz = bz + (bz - P.pos.z);
      } else if (D.kind === 'bumper') {
        tx = P.pos.x; tz = P.pos.z;
      } else if (D.kind === 'ring') {
        const rg = D.rings[Math.min(D.opScore, D.rings.length - 1)];
        if (rg) { tx = rg.x; ty = rg.y; tz = rg.z; if (D.botPos.distanceTo(new THREE.Vector3(tx, ty, tz)) < 2.5) { D.opScore++; if (D.opScore >= 10) { endDuel(false, '로봇이 먼저 10개 통과!'); return; } } }
      } else if (D.kind === 'lava') {
        tx = D.safeX; tz = D.safeZ;
      }
      const dx = tx - bx, dz = tz - bz, dl = Math.hypot(dx, dz) || 1;
      const bsp = D.kind === 'ring' ? 15 : D.kind === 'bumper' ? 9 : 4.6;
      D.botPos.x += ((dx / dl) * bsp + D.botVel.x) * dt;
      D.botPos.z += ((dz / dl) * bsp + D.botVel.z) * dt;
      D.botVel.multiplyScalar(Math.exp(-5 * dt));
      if (D.kind === 'ring') D.botPos.y = damp(D.botPos.y, ty, 3, dt);
      else D.botPos.y = D.cy;
      D.botH = angDamp(D.botH, Math.atan2(dx, dz), 8, dt);
      D.bot.g.position.copy(D.botPos); D.bot.g.rotation.y = D.botH;
      D.bot.phase += dt * 7; pose(D.bot, 'walk', 1, time);
      if (D.kind === 'hammer' && Math.hypot(D.botPos.x - D.cx, D.botPos.z - D.cz) > 10.3) { endDuel(true, '로봇이 링 밖으로 떨어졌어요!'); return; }
    }

    const op = getOpponentPos();

    // 각 대결 로직
    if (D.kind === 'bomb') {
      const holderPos = D.holder === 'me' ? P.pos : (op || P.pos);
      if (D.bombMesh) {
        const s = 1 + Math.sin(time * 10) * 0.15 + (15 - Math.max(0, D.t)) * 0.04;
        D.bombMesh.position.set(holderPos.x, holderPos.y + 2.4, holderPos.z);
        D.bombMesh.scale.setScalar(s);
      }
      if (D.holder === 'me' && op && D.cd <= 0 && Math.hypot(op.x - P.pos.x, op.z - P.pos.z) < 2.2) {
        D.cd = 1.0; D.holder = 'op'; Snd.pop();
        PS.burst(op.x, op.y + 1.5, op.z, 20, ['#ff3d6e', '#ffd23f'], 4);
        toast('💣 폭탄을 상대에게 넘겼어요!');
        sendDuel({ op: 'bomb', holder: D.peerId });
      }
      if (D.t <= 0) { endDuel(D.holder !== 'me', D.holder !== 'me' ? '폭탄 피하기 성공!' : '앗! 내 머리에서 펑!'); return; }
    } else if (D.kind === 'hammer') {
      if (P.pos.y < D.cy - 1.5 || Math.hypot(P.pos.x - D.cx, P.pos.z - D.cz) > 10.5) {
        sendDuel({ op: 'win' });
        endDuel(false, '링 밖으로 떨어졌어요!');
        return;
      }
      if (P.onGround && P.pos.y < D.cy) { P.pos.y = D.cy; P.vel.y = 0; }
      if (D.t <= 0) { endDuel(true, '시간 종료 무승부 승리!'); return; }
    } else if (D.kind === 'giant') {
      if (D.isHost && op && Math.hypot(op.x - P.pos.x, op.z - P.pos.z) < 2.5) {
        sendDuel({ op: 'caught' });
        endDuel(true, '개미를 잡았어요!');
        return;
      }
      if (D.t <= 0) { endDuel(!D.isHost, D.isHost ? '시간 안에 못 잡았어요!' : '끝까지 살아남았어요!'); return; }
    } else if (D.kind === 'bumper' && P.mode === 'bumper') {
      const inp = moveInput();
      const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
      const mx = fx * -inp.y + rx * inp.x, mz = fz * -inp.y + rz * inp.x;
      if (inp.m > 0.05) P.heading = angDamp(P.heading, Math.atan2(mx, mz), 10, dt);
      const ml = Math.hypot(mx, mz) || 1;
      P.vel.x = damp(P.vel.x, (mx / ml) * 14 * inp.m, 6, dt);
      P.vel.z = damp(P.vel.z, (mz / ml) * 14 * inp.m, 6, dt);
      P.pos.x += P.vel.x * dt; P.pos.z += P.vel.z * dt;
      const distC = Math.hypot(P.pos.x - D.cx, P.pos.z - D.cz);
      if (distC > 12.2) { const k = 12.2 / distC; P.pos.x = D.cx + (P.pos.x - D.cx) * k; P.pos.z = D.cz + (P.pos.z - D.cz) * k; P.vel.multiplyScalar(-0.5); Snd.bump(); }
      P.pos.y = D.cy;
      if (D.kart) { D.kart.position.copy(P.pos); D.kart.rotation.y = P.heading; }
      P.person.g.position.set(P.pos.x, P.pos.y + 0.55, P.pos.z); P.person.g.rotation.y = P.heading; pose(P.person, 'sit', 1, time);
      if (op && D.cd <= 0 && Math.hypot(op.x - P.pos.x, op.z - P.pos.z) < 2.5) {
        D.cd = 0.9; D.myScore++; Snd.bump();
        const dx = P.pos.x - op.x, dz = P.pos.z - op.z, l = Math.hypot(dx, dz) || 1;
        P.vel.x = (dx / l) * 15; P.vel.z = (dz / l) * 15;
        PS.burst((P.pos.x + op.x) / 2, P.pos.y + 1, (P.pos.z + op.z) / 2, 24, ['#ffd23f', '#3df0ff'], 5);
        sendDuel({ op: 'score', s: D.myScore });
      }
      if (D.t <= 0) { endDuel(D.myScore >= D.opScore, `${D.myScore} : ${D.opScore}`); return; }
    } else if (D.kind === 'ring') {
      const rg = D.rings[D.ringIdx];
      if (rg && P.pos.distanceTo(new THREE.Vector3(rg.x, rg.y, rg.z)) < 4.5) {
        rg.m.material.color.set('#34c759');
        D.ringIdx++; D.myScore = D.ringIdx;
        Snd.tone(700 + D.ringIdx * 60, 0.2, 'triangle', 0.12);
        if (D.rings[D.ringIdx]) D.rings[D.ringIdx].m.material.color.set('#ffd23f');
        sendDuel({ op: 'score', s: D.myScore });
        if (D.ringIdx >= 10) { sendDuel({ op: 'lose' }); endDuel(true, '10개 링 모두 통과!'); return; }
      }
      if (D.t <= 0) { endDuel(D.myScore >= D.opScore, `${D.myScore} : ${D.opScore}`); return; }
    } else if (D.kind === 'lava') {
      D.lavaT -= dt;
      if (D.lavaPhase === 'safe' && D.lavaT <= 0) {
        D.lavaPhase = 'lava'; D.lavaT = 2.0;
        if (D.lavaFloor) D.lavaFloor.material.color.set('#ff2a00');
        Snd.tone(240, 0.4, 'sawtooth', 0.08);
      } else if (D.lavaPhase === 'lava') {
        if (Math.hypot(P.pos.x - D.safeX, P.pos.z - D.safeZ) > D.safeR) {
          sendDuel({ op: 'win' });
          endDuel(false, '용암을 밟았어요!');
          return;
        }
        if (D.lavaT <= 0) {
          D.lavaPhase = 'safe'; D.lavaT = 3.2;
          D.safeR = Math.max(2.0, D.safeR - 0.9);
          if (D.isHost || D.peerId === null) {
            D.safeX = D.cx + rand(-5, 5); D.safeZ = D.cz + rand(-5, 5);
            sendDuel({ op: 'lava', x: D.safeX, z: D.safeZ, r: D.safeR });
          }
          if (D.safeMesh) { D.safeMesh.position.set(D.safeX, D.cy + 0.16, D.safeZ); D.safeMesh.scale.set(D.safeR / 5.5, 1, D.safeR / 5.5); }
          if (D.lavaFloor) D.lavaFloor.material.color.set('#ff9f43');
        }
      }
      if (D.t <= 0) { endDuel(true, '끝까지 살아남았어요!'); return; }
    }

    // HUD 업데이트
    const sec = Math.max(0, Math.ceil(D.t));
    if (D.kind === 'bomb') D.hud.textContent = `💣 ${D.holder === 'me' ? '내 머리 위!' : '상대 머리 위!'} · ⏱️ ${sec}초`;
    else if (D.kind === 'lava') D.hud.textContent = `🌋 ${D.lavaPhase === 'lava' ? '🔥 용암!' : '안전 구역 이동!'} · ⏱️ ${sec}초`;
    else if (D.kind === 'bumper' || D.kind === 'ring') D.hud.textContent = `${DUELS[D.kind].icon} 나 ${D.myScore} : ${D.opScore} ${D.peerName} · ⏱️ ${sec}초`;
    else D.hud.textContent = `${DUELS[D.kind].icon} ${DUELS[D.kind].name} · ⏱️ ${sec}초`;
  }

  function openDuelMenu(pr) {
    const opts = [
      { icon: '👋', label: '반갑게 인사하기', sub: '손 흔들기', fn: () => _origWave(pr) },
    ];
    for (const k of Object.keys(DUELS)) {
      const du = DUELS[k];
      opts.push({
        icon: du.icon, label: `${du.name} 대결!`, sub: du.sub,
        fn: () => {
          if (pr) {
            const cx = (P.pos.x + pr.pos.x) / 2, cz = (P.pos.z + pr.pos.z) / 2;
            netSend({ t: 'duel', op: 'invite', to: pr.id, kind: k, fromName: myName(), cx, cz });
            toast(`⚔️ ${pr.name}님에게 '${du.name}' 대결을 신청했어요!`);
          } else {
            startDuel(k, null, '로봇 친구', true, P.pos.x, P.pos.z);
          }
        },
      });
    }
    sheet(pr ? `🤝 ${pr.name}님과 무엇을 할까요?` : '⚔️ 1:1 대결 연습 (로봇 친구)', opts);
  }

  // 기존 인사(netWave) & 메뉴 & 루프 연결
  const _origWave = typeof netWave === 'function' ? netWave : () => {};
  if (typeof netWave === 'function') {
    netWave = function (pr) { openDuelMenu(pr); };
  }

  if (typeof wonInteract === 'function') {
    const _wi = wonInteract;
    wonInteract = function () {
      if (D.active && D.kind === 'hammer') return { type: 'xw', icon: '🔨', label: '뽕망치 치기!', fn: swingHammer };
      return _wi();
    };
  }

  if (typeof wonMenu === 'function') {
    const _wm = wonMenu;
    wonMenu = function () {
      const arr = _wm();
      if (!SPACE.mode && !INT.active && !D.active) {
        arr.unshift({ icon: '⚔️', label: '1:1 이색 대결 연습', sub: '폭탄·뽕망치·거인·범퍼카·링·용암', fn: () => openDuelMenu(null) });
      }
      return arr;
    };
  }

  if (typeof xwTick === 'function') {
    const _xt = xwTick;
    xwTick = function (dt) { _xt(dt); duelTick(dt); };
  }

  if (typeof onNetMsg === 'function') {
    const _nm = onNetMsg;
    onNetMsg = function (d, from, raw) {
      if (d && d.t === 'duel' && d.to === NET.myId) {
        const pr = NET.peers.get(d.id);
        if (d.op === 'invite' && DUELS[d.kind]) {
          const du = DUELS[d.kind];
          sheet(`⚔️ ${d.fromName || '친구'}님의 대결 신청!`, [
            { icon: du.icon, label: `'${du.name}' 수락하기!`, sub: du.sub, fn: () => {
              netSend({ t: 'duel', op: 'accept', to: d.id, kind: d.kind, cx: d.cx, cz: d.cz });
              startDuel(d.kind, d.id, pr ? pr.name : d.fromName, false, d.cx, d.cz);
            } },
            { icon: '🙅', label: '다음에 할래요', sub: '', fn: () => {} },
          ]);
          if (typeof koSpeak === 'function') koSpeak(`${d.fromName || '친구'}님이 ${du.name} 대결을 신청했어요!`, true);
        } else if (d.op === 'accept' && DUELS[d.kind]) {
          startDuel(d.kind, d.id, pr ? pr.name : '친구', true, d.cx, d.cz);
        } else if (D.active && d.id === D.peerId) {
          if (d.op === 'bomb') { D.holder = 'me'; D.cd = 1.0; Snd.pop(); toast('💣 앗! 내 머리 위로 폭탄이 넘어왔어요!'); }
          else if (d.op === 'hit') { P.vel.x += d.vx || 0; P.vel.z += d.vz || 0; Snd.boing(); }
          else if (d.op === 'score') { D.opScore = d.s | 0; }
          else if (d.op === 'lava') { D.safeX = d.x; D.safeZ = d.z; D.safeR = d.r; if (D.safeMesh) { D.safeMesh.position.set(D.safeX, D.cy + 0.16, D.safeZ); D.safeMesh.scale.set(D.safeR / 5.5, 1, D.safeR / 5.5); } }
          else if (d.op === 'win') { endDuel(true, '상대가 탈락했어요!'); }
          else if (d.op === 'lose') { endDuel(false, '상대가 먼저 성공했어요!'); }
          else if (d.op === 'caught') { endDuel(false, '거인에게 잡혔어요!'); }
        }
        return;
      }
      _nm(d, from, raw);
    };
  }
})();

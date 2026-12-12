'use strict';
// ===== 온라인/로봇 1:1 이색 대결 6종 (고퀄리티 3D + 기존 게임 UI/UX 통일) =====
(function () {
  const DUELS = {
    bomb:   { icon: '💣', name: '폭탄 돌리기', sub: '15초! 부딪혀서 폭탄을 넘겨요', dur: 15 },
    hammer: { icon: '🔨', name: '별 뽕망치 밀어내기', sub: '하늘 링 밖으로 떨어뜨리면 승리!', dur: 45 },
    giant:  { icon: '🦖', name: '거인 vs 개미 추격전', sub: '30초! 잡히지 말고 도망가요', dur: 30 },
    bumper: { icon: '🚗', name: '즉석 범퍼카 배틀', sub: '20초! 부딪혀서 점수를 따요', dur: 20 },
    ring:   { icon: '🦸', name: '슈퍼맨 하늘 링 레이스', sub: '무지개 링 10개 먼저 통과!', dur: 60 },
    lava:   { icon: '🌋', name: '바닥이 용암이야!', sub: '초록 안전 원 안으로 피하세요!', dur: 28 },
  };

  const D = {
    active: false, kind: '', peerId: null, peerName: '로봇 친구', isHost: true,
    cx: 0, cy: 0, cz: 0, t: 0, cd: 0, myScore: 0, opScore: 0,
    holder: 'me', group: null, bombMesh: null, bombSpark: null, bombRing: null,
    rings: [], ringIdx: 0,
    safeX: 0, safeZ: 0, safeR: 5.5, lavaPhase: 'safe', lavaT: 0, lavaFloor: null, safeMesh: null,
    bot: null, botPos: new THREE.Vector3(), botVel: new THREE.Vector3(), botH: 0, botTag: null,
    kart: null, myHammer: null, botHammer: null, swingT: 0,
    hud: null, hudTxt: null, quitBtn: null, countEl: null, countT: 0, ended: false,
  };

  // 기존 게임 .glass 스타일에 맞춘 대결 HUD & 카운트다운
  (() => {
    const h = document.createElement('div');
    h.id = 'duelHud';
    h.className = 'glass';
    h.style.cssText = 'position:fixed;left:50%;top:max(14vh,56px);transform:translateX(-50%);z-index:8;display:none;align-items:center;gap:10px;padding:6px 14px;border-radius:999px;font-weight:900;font-size:min(4vh,17px);white-space:nowrap;pointer-events:auto';
    const txt = document.createElement('span');
    const q = document.createElement('button');
    q.textContent = '🏳️ 그만';
    q.style.cssText = 'border-radius:999px;padding:4px 10px;background:rgba(255,80,100,.85);color:#fff;font-weight:900;font-size:min(3.4vh,14px)';
    q.addEventListener('click', () => {
      Snd.click();
      if (D.active) { sendDuel({ op: 'win' }); endDuel(false, '중간에 그만뒀어요'); }
    });
    h.append(txt, q);
    document.body.appendChild(h);
    D.hud = h; D.hudTxt = txt; D.quitBtn = q;

    const c = document.createElement('div');
    c.style.cssText = 'position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);z-index:11;display:none;font-size:min(14vh,64px);font-weight:900;color:#fff;text-shadow:0 6px 24px rgba(40,10,90,.6);pointer-events:none';
    document.body.appendChild(c);
    D.countEl = c;
  })();

  function showCountdown(msg) {
    D.countEl.textContent = msg;
    D.countEl.style.display = 'block';
    setTimeout(() => { if (D.countEl.textContent === msg) D.countEl.style.display = 'none'; }, 750);
  }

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

  // 3D 카툰 폭탄 모델
  function makeBombMesh() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 14), mat('#242938', { roughness: 0.3, metalness: 0.35 }));
    g.add(body);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.16, 12), mat('#8a92a6', { metalness: 0.6 }));
    cap.position.y = 0.44; g.add(cap);
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8), mat('#f2e6d0'));
    fuse.position.set(0.05, 0.58, 0); fuse.rotation.z = -0.35; g.add(fuse);
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: '#ffcf3f' }));
    spark.position.set(0.12, 0.72, 0); g.add(spark);
    D.bombSpark = spark;
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.4, 1.75, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff3d6e', side: THREE.DoubleSide, transparent: true, opacity: 0.75 }));
    D.bombRing = ring;
    return g;
  }

  // 3D 별 뽕망치 모델
  function makeToyHammer() {
    const g = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.75, 10), mat('#ffd23f'));
    handle.position.y = -0.35; g.add(handle);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.58, 16), mat('#ff4f6d'));
    head.rotation.z = Math.PI / 2; head.position.y = -0.72; g.add(head);
    for (const s of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 16), mat('#ffd23f'));
      cap.rotation.z = Math.PI / 2; cap.position.set(s * 0.28, -0.72, 0); g.add(cap);
    }
    g.position.set(0, -0.52, 0.15);
    g.rotation.x = Math.PI / 2;
    return g;
  }

  // 고퀄리티 3D 범퍼카 모델 (유선형 차체 + 고무 범퍼 + 네온 LED + 운전대 + 휠 + 안테나)
  function makeBumperKart(col) {
    const g = new THREE.Group();
    // 하부 고무 범퍼 (타원형)
    const rubber = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.22, 12, 32), mat('#1b1f2a', { roughness: 0.7 }));
    rubber.rotation.x = Math.PI / 2; rubber.scale.set(0.86, 1.18, 1); rubber.position.y = 0.28; g.add(rubber);
    const led = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.045, 8, 32), new THREE.MeshBasicMaterial({ color: col === '#3d9bff' ? '#3df0ff' : '#ffd23f' }));
    led.rotation.x = Math.PI / 2; led.scale.set(0.86, 1.18, 1); led.position.y = 0.31; g.add(led);
    // 유선형 본체
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 1.02, 0.48, 24), mat(col, { roughness: 0.25, metalness: 0.2 }));
    body.scale.set(0.92, 1, 1.32); body.position.set(0, 0.48, 0); body.castShadow = true; g.add(body);
    // 앞 보닛 & 흰색 레이싱 스트라이프
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(col, { roughness: 0.25 }));
    hood.scale.set(0.95, 0.45, 1.1); hood.position.set(0, 0.52, 0.45); g.add(hood);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 1.1), mat('#ffffff'));
    stripe.position.set(0, 0.74, 0.55); g.add(stripe);
    // 좌석 & 등받이
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.2, 0.65), mat('#2d3436'));
    seat.position.set(0, 0.45, -0.18); g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.55, 0.16), mat('#2d3436'));
    back.position.set(0, 0.72, -0.48); back.rotation.x = -0.18; g.add(back);
    // 앞 유리 & 운전대
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.28, 0.06), new THREE.MeshStandardMaterial({ color: '#aee8ff', transparent: true, opacity: 0.65, roughness: 0.1 }));
    glass.position.set(0, 0.84, 0.42); glass.rotation.x = -0.45; g.add(glass);
    const colm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 8), mat('#cfd6e6'));
    colm.position.set(0, 0.72, 0.34); colm.rotation.x = 0.5; g.add(colm);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.035, 8, 16), mat('#1b1f2a'));
    wheel.position.set(0, 0.88, 0.24); wheel.rotation.x = 0.5; g.add(wheel);
    // 헤드라이트 & 후미등
    for (const sx of [-0.45, 0.45]) {
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff6b0' }));
      hl.position.set(sx, 0.55, 1.18); g.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.08), new THREE.MeshBasicMaterial({ color: '#ff3b30' }));
      tl.position.set(sx, 0.55, -1.16); g.add(tl);
    }
    // 바퀴 4개 + 은색 휠캡
    for (const [wx, wz] of [[-0.82, 0.68], [0.82, 0.68], [-0.82, -0.68], [0.82, -0.68]]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 14), mat('#16181f'));
      w.rotation.z = Math.PI / 2; w.position.set(wx, 0.24, wz); g.add(w);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.2, 10), mat('#dfe6f5'));
      rim.rotation.z = Math.PI / 2; rim.position.set(wx, 0.24, wz); g.add(rim);
    }
    // 뒤쪽 범퍼카 전기 안테나 + 반짝이 전구
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.5, 8), mat('#dfe6f5', { metalness: 0.6 }));
    pole.position.set(-0.42, 1.22, -0.75); g.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: col }));
    bulb.position.set(-0.42, 1.98, -0.75); g.add(bulb);
    return g;
  }

  // 뽕망치 하늘 링 지면 지원 (groundAt 래핑)
  if (typeof groundAt === 'function') {
    const _ga = groundAt;
    groundAt = function (x, z, y) {
      if (D.active && D.kind === 'hammer') {
        if (Math.hypot(x - D.cx, z - D.cz) <= 10.2) return D.cy;
        return D.cy - 25;
      }
      return _ga(x, z, y);
    };
  }

  function cleanupDuel() {
    D.active = false;
    D.hud.style.display = 'none';
    D.countEl.style.display = 'none';
    if (D.group && D.group.parent) D.group.parent.remove(D.group);
    D.group = null; D.bombMesh = null; D.bombSpark = null; D.bombRing = null; D.rings = [];
    if (D.bot && D.bot.g && D.bot.g.parent) D.bot.g.parent.remove(D.bot.g);
    D.bot = null;
    if (D.botTag) { D.botTag.remove(); D.botTag = null; }
    if (D.kart && D.kart.parent) D.kart.parent.remove(D.kart);
    D.kart = null;
    if (D.myHammer && D.myHammer.parent) D.myHammer.parent.remove(D.myHammer);
    D.myHammer = null; D.botHammer = null;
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
    if (INT.active) clearInterior();
    D.active = true; D.ended = false; D.kind = kind; D.peerId = peerId;
    D.peerName = peerName || '로봇 친구'; D.isHost = isHost;
    D.cx = cx; D.cz = cz; D.cy = groundAt(cx, cz);
    D.t = DUELS[kind].dur; D.cd = 0; D.myScore = 0; D.opScore = 0; D.swingT = 0;
    D.holder = isHost ? 'me' : 'op';
    D.group = new THREE.Group(); scene.add(D.group);
    D.hud.style.display = 'flex';
    showCountdown(`${DUELS[kind].icon} 시작!`);

    if (peerId === null) {
      const botP = makePerson(Object.assign({}, LOOK_DEFAULT, { name: '로봇 친구', shirt: '#ff6fae', hair: 'cap', hairColor: '#3d9bff' }));
      scene.add(botP.g);
      D.bot = botP;
      D.botPos.set(cx + 4.5, D.cy, cz);
      D.botVel.set(0, 0, 0);
      D.botH = Math.PI;
      const tag = document.createElement('div');
      tag.className = 'tag';
      tag.style.background = 'linear-gradient(135deg,#ff6fae,#ff9f1c)';
      tag.textContent = kind === 'giant' ? '🐜 로봇 개미' : '🤖 로봇 친구';
      $('bubbles').appendChild(tag);
      D.botTag = tag;
    }

    const side = isHost ? -3.5 : 3.5;
    if (kind === 'hammer') {
      D.cy = groundAt(cx, cz) + 12;
      const plat = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 10.2, 1.0, 36), mat('#ffd23f'));
      plat.position.set(cx, D.cy - 0.5, cz); D.group.add(plat);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 8.8, 1.04, 36), mat('#fff3d6'));
      inner.position.set(cx, D.cy - 0.5, cz); D.group.add(inner);
      const line = new THREE.Mesh(new THREE.RingGeometry(9.2, 9.9, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff4f6d', side: THREE.DoubleSide }));
      line.position.set(cx, D.cy + 0.03, cz); D.group.add(line);
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + Math.PI / 4;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 2.2, 10), mat('#ff6fae'));
        post.position.set(cx + Math.cos(a) * 9.8, D.cy + 1.1, cz + Math.sin(a) * 9.8); D.group.add(post);
      }
      D.myHammer = makeToyHammer(); P.person.armR.add(D.myHammer);
      if (D.bot) { D.botHammer = makeToyHammer(); D.bot.armR.add(D.botHammer); D.botPos.set(cx + 3.5, D.cy, cz); }
      P.pos.set(cx + side, D.cy, cz); P.vel.set(0, 0, 0); P.onGround = true;
      cam.tDist = 11;
    } else if (kind === 'giant') {
      const fence = new THREE.Mesh(new THREE.RingGeometry(24, 24.6, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#34c759', side: THREE.DoubleSide }));
      fence.position.set(cx, D.cy + 0.08, cz); D.group.add(fence);
      P.pos.set(cx + side, D.cy, cz); P.vel.set(0, 0, 0);
      P.scale = isHost ? 2.5 : 0.38; P.person.g.scale.setScalar(P.scale);
      if (D.bot) { D.botPos.set(cx + 6, D.cy, cz); D.bot.g.scale.setScalar(0.38); }
      cam.tDist = isHost ? 14 : 8;
      toast(isHost ? '🦖 당신은 거인! 30초 안에 작은 개미를 잡아요!' : '🐜 당신은 개미! 30초 동안 거인을 피해 도망가요!');
    } else if (kind === 'bumper') {
      // 전용 체커보드 범퍼카 경기장
      const chk = canvasTex(256, 256, gg => {
        gg.fillStyle = '#252942'; gg.fillRect(0, 0, 256, 256);
        gg.fillStyle = '#313758';
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) if ((x + y) % 2) gg.fillRect(x * 32, y * 32, 32, 32);
      });
      chk.repeat.set(6, 6);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(14.0, 14.2, 0.24, 48), new THREE.MeshStandardMaterial({ map: chk, roughness: 0.7 }));
      pad.position.set(cx, D.cy + 0.12, cz); pad.receiveShadow = true; D.group.add(pad);
      const wall = new THREE.Mesh(new THREE.TorusGeometry(13.8, 0.45, 10, 48).rotateX(Math.PI / 2), mat('#ff4f6d'));
      wall.position.set(cx, D.cy + 0.45, cz); D.group.add(wall);
      const rail = new THREE.Mesh(new THREE.TorusGeometry(13.8, 0.12, 8, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#3df0ff' }));
      rail.position.set(cx, D.cy + 0.92, cz); D.group.add(rail);
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * Math.PI * 2;
        const py = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 3.2, 10), mat('#3a4060'));
        py.position.set(cx + Math.cos(a) * 14.0, D.cy + 1.6, cz + Math.sin(a) * 14.0); D.group.add(py);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), new THREE.MeshBasicMaterial({ color: k % 2 ? '#ffd23f' : '#3df0ff' }));
        lamp.position.set(cx + Math.cos(a) * 14.0, D.cy + 3.3, cz + Math.sin(a) * 14.0); D.group.add(lamp);
      }
      D.cy += 0.24;
      D.kart = makeBumperKart(isHost ? '#3d9bff' : '#ff6fae');
      scene.add(D.kart);
      P.mode = 'bumper'; P.pos.set(cx + side, D.cy, cz); P.vel.set(0, 0, 0); P.heading = Math.PI / 2;
      if (D.bot) { D.bot.g.add(makeBumperKart('#ff6fae')); D.botPos.set(cx + 4.5, D.cy, cz); }
      cam.tDist = 11; cam.pitch = 0.45;
    } else if (kind === 'ring') {
      D.rings = []; D.ringIdx = 0;
      for (let i = 0; i < 10; i++) {
        const rx = cx + Math.sin(i * 0.75) * 16, ry = D.cy + 14 + i * 2.4, rz = cz - (i + 1) * 16;
        const m = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.38, 12, 32), new THREE.MeshBasicMaterial({ color: i === 0 ? '#ffd23f' : '#ff6fae' }));
        m.position.set(rx, ry, rz); D.group.add(m);
        const num = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.0), signMat(`${i + 1}`, '#6c5ce7', '#ffffff'));
        num.position.set(rx, ry + 4.1, rz); D.group.add(num);
        D.rings.push({ x: rx, y: ry, z: rz, m });
      }
      setSuit(true); P.mode = 'fly'; P.pos.set(cx + side, D.cy + 12, cz); P.vel.set(0, 0, 0);
      if (D.bot) D.botPos.set(cx + 3.5, D.cy + 12, cz);
      cam.tDist = 12;
    } else if (kind === 'lava') {
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 0.3, 36), new THREE.MeshBasicMaterial({ color: '#ff9f43' }));
      floor.position.set(cx, D.cy + 0.12, cz); D.group.add(floor); D.lavaFloor = floor;
      const safe = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 0.36, 32), new THREE.MeshBasicMaterial({ color: '#34c759' }));
      safe.position.set(cx, D.cy + 0.16, cz); D.group.add(safe); D.safeMesh = safe;
      D.safeX = cx; D.safeZ = cz; D.safeR = 5.5; D.lavaPhase = 'safe'; D.lavaT = 3.5;
      P.pos.set(cx + side * 0.5, D.cy + 0.36, cz); P.vel.set(0, 0, 0);
      if (D.bot) D.botPos.set(cx + 2, D.cy + 0.36, cz);
      cam.tDist = 12;
    } else if (kind === 'bomb') {
      D.bombMesh = makeBombMesh();
      D.group.add(D.bombMesh);
      D.group.add(D.bombRing);
      const arena = new THREE.Mesh(new THREE.RingGeometry(20, 20.5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd23f', side: THREE.DoubleSide }));
      arena.position.set(cx, D.cy + 0.08, cz); D.group.add(arena);
      P.pos.set(cx + side, D.cy, cz); P.vel.set(0, 0, 0);
      if (D.bot) D.botPos.set(cx + 4.5, D.cy, cz);
    }

    Snd.hero();
    toast(`⚔️ '${DUELS[kind].name}' 시작!`);
    if (typeof koSpeak === 'function') koSpeak(`${DUELS[kind].name} 시작!`, true);
    uiKey = '';
  }

  function swingHammer() {
    if (!D.active || D.kind !== 'hammer' || D.cd > 0) return;
    D.cd = 0.65;
    D.swingT = 0.35;
    Snd.boing();
    const op = getOpponentPos();
    if (!op) return;
    const d = Math.hypot(op.x - P.pos.x, op.z - P.pos.z);
    if (d < 3.8) {
      const dx = op.x - P.pos.x, dz = op.z - P.pos.z, l = Math.hypot(dx, dz) || 1;
      PS.burst(op.x, op.y + 1, op.z, 28, ['#ffd23f', '#ff6fae', '#ffffff'], 5);
      if (D.bot) {
        D.botVel.x += (dx / l) * 16;
        D.botVel.z += (dz / l) * 16;
      } else {
        sendDuel({ op: 'hit', vx: (dx / l) * 16, vz: (dz / l) * 16 });
      }
    }
  }

  function duelTick(dt) {
    if (!D.active || D.ended) return;
    D.t -= dt; D.cd = Math.max(0, D.cd - dt);

    // 뽕망치 휘두르기 애니메이션
    if (D.kind === 'hammer') {
      if (D.swingT > 0) {
        D.swingT -= dt;
        P.person.armR.rotation.x = -2.2 * Math.sin((D.swingT / 0.35) * Math.PI);
      }
      if (D.bot && D.bot.pos && Math.hypot(D.botPos.x - P.pos.x, D.botPos.z - P.pos.z) < 2.8 && Math.random() < dt * 1.4) {
        D.bot.armR.rotation.x = -1.8;
        const dx = P.pos.x - D.botPos.x, dz = P.pos.z - D.botPos.z, l = Math.hypot(dx, dz) || 1;
        P.vel.x += (dx / l) * 10; P.vel.z += (dz / l) * 10;
        Snd.boing();
      }
    }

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
        tx = bx + (bx - P.pos.x) + Math.sin(time * 2.5) * 4;
        tz = bz + (bz - P.pos.z) + Math.cos(time * 2.5) * 4;
      } else if (D.kind === 'bumper') {
        tx = P.pos.x; tz = P.pos.z;
      } else if (D.kind === 'ring') {
        const rg = D.rings[Math.min(D.opScore, D.rings.length - 1)];
        if (rg) { tx = rg.x; ty = rg.y; tz = rg.z; if (D.botPos.distanceTo(new THREE.Vector3(tx, ty, tz)) < 2.8) { D.opScore++; if (D.opScore >= 10) { endDuel(false, '로봇이 먼저 10개 통과!'); return; } } }
      } else if (D.kind === 'lava') {
        tx = D.safeX; tz = D.safeZ;
      }
      const dx = tx - bx, dz = tz - bz, dl = Math.hypot(dx, dz) || 1;
      const bsp = D.kind === 'ring' ? 14 : D.kind === 'bumper' ? 9.5 : D.kind === 'giant' ? 5.8 : 4.8;
      D.botPos.x += ((dx / dl) * bsp + D.botVel.x) * dt;
      D.botPos.z += ((dz / dl) * bsp + D.botVel.z) * dt;
      D.botVel.multiplyScalar(Math.exp(-5 * dt));

      // 경기장 이탈 방지 (링/거인/폭탄)
      if (D.kind === 'giant' || D.kind === 'bomb') {
        const maxR = D.kind === 'giant' ? 23 : 19;
        const dc = Math.hypot(D.botPos.x - D.cx, D.botPos.z - D.cz);
        if (dc > maxR) { D.botPos.x = D.cx + (D.botPos.x - D.cx) * maxR / dc; D.botPos.z = D.cz + (D.botPos.z - D.cz) * maxR / dc; }
        pushOutBuildings(D.botPos, 0.35, D.botPos.y + 0.5);
      }

      if (D.kind === 'bumper') {
        const dc = Math.hypot(D.botPos.x - D.cx, D.botPos.z - D.cz);
        if (dc > 12.2) { D.botPos.x = D.cx + (D.botPos.x - D.cx) * 12.2 / dc; D.botPos.z = D.cz + (D.botPos.z - D.cz) * 12.2 / dc; D.botVel.multiplyScalar(-0.5); }
      }
      if (D.kind === 'ring') D.botPos.y = damp(D.botPos.y, ty, 3, dt);
      else if (D.kind === 'hammer') D.botPos.y = groundAt(D.botPos.x, D.botPos.z);
      else if (D.kind === 'bumper') D.botPos.y = D.cy;
      else D.botPos.y = groundAt(D.botPos.x, D.botPos.z, D.botPos.y + 1);

      D.botH = angDamp(D.botH, Math.atan2(dx, dz), 8, dt);
      D.bot.g.position.copy(D.botPos); D.bot.g.rotation.y = D.botH;
      D.bot.phase += dt * 7; pose(D.bot, D.kind === 'bumper' ? 'sit' : 'walk', 1, time);
      if (D.botTag) placeOver(D.botTag, D.botPos.x, D.botPos.y + (D.kind === 'giant' ? 1.1 : 2.2), D.botPos.z);
      if (D.kind === 'hammer' && Math.hypot(D.botPos.x - D.cx, D.botPos.z - D.cz) > 10.3) { endDuel(true, '로봇이 링 밖으로 떨어졌어요!'); return; }
    }

    const op = getOpponentPos();

    // 각 대결 로직
    if (D.kind === 'bomb') {
      const holderPos = D.holder === 'me' ? P.pos : (op || P.pos);
      if (D.bombMesh) {
        const s = 1 + Math.sin(time * 12) * 0.14 + (15 - Math.max(0, D.t)) * 0.04;
        D.bombMesh.position.set(holderPos.x, holderPos.y + 2.5, holderPos.z);
        D.bombMesh.scale.setScalar(s);
      }
      if (D.bombSpark) D.bombSpark.scale.setScalar(0.8 + Math.sin(time * 25) * 0.4);
      if (D.bombRing) D.bombRing.position.set(holderPos.x, holderPos.y + 0.08, holderPos.z);
      if (D.holder === 'me' && op && D.cd <= 0 && Math.hypot(op.x - P.pos.x, op.z - P.pos.z) < 2.2) {
        D.cd = 1.0; D.holder = 'op'; Snd.pop();
        PS.burst(op.x, op.y + 1.5, op.z, 25, ['#ff3d6e', '#ffd23f'], 4);
        toast('💣 폭탄을 상대에게 넘겼어요!');
        sendDuel({ op: 'bomb', holder: D.peerId });
      }
      if (D.t <= 0) { endDuel(D.holder !== 'me', D.holder !== 'me' ? '폭탄 피하기 성공!' : '앗! 내 머리에서 펑!'); return; }
    } else if (D.kind === 'hammer') {
      if (P.pos.y < D.cy - 2.0 || Math.hypot(P.pos.x - D.cx, P.pos.z - D.cz) > 10.4) {
        sendDuel({ op: 'win' });
        endDuel(false, '링 밖으로 떨어졌어요!');
        return;
      }
      if (D.t <= 0) { endDuel(true, '시간 종료 무승부 승리!'); return; }
    } else if (D.kind === 'giant') {
      const dc = Math.hypot(P.pos.x - D.cx, P.pos.z - D.cz);
      if (dc > 23.8) { P.pos.x = D.cx + (P.pos.x - D.cx) * 23.8 / dc; P.pos.z = D.cz + (P.pos.z - D.cz) * 23.8 / dc; }
      if (D.isHost && op && Math.hypot(op.x - P.pos.x, op.z - P.pos.z) < 2.6) {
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
      P.person.g.position.set(P.pos.x, P.pos.y + 0.45, P.pos.z); P.person.g.rotation.y = P.heading; pose(P.person, 'sit', 1, time);
      if (op && D.cd <= 0 && Math.hypot(op.x - P.pos.x, op.z - P.pos.z) < 2.6) {
        D.cd = 1.4; D.myScore++; Snd.bump(); Snd.horn();
        const dx = P.pos.x - op.x, dz = P.pos.z - op.z, l = Math.hypot(dx, dz) || 1;
        P.vel.x = (dx / l) * 17; P.vel.z = (dz / l) * 17;
        if (D.bot) { D.botVel.x -= (dx / l) * 17; D.botVel.z -= (dz / l) * 17; }
        PS.burst((P.pos.x + op.x) / 2, P.pos.y + 1, (P.pos.z + op.z) / 2, 32, ['#ffd23f', '#3df0ff', '#ff6fae'], 6);
        sendDuel({ op: 'score', s: D.myScore });
      }
      if (D.t <= 0) { endDuel(D.myScore >= D.opScore, `${D.myScore} : ${D.opScore}`); return; }
    } else if (D.kind === 'ring') {
      const rg = D.rings[D.ringIdx];
      if (rg) {
        rg.m.rotation.z += dt * 1.5;
        if (P.pos.distanceTo(new THREE.Vector3(rg.x, rg.y, rg.z)) < 4.6) {
          rg.m.material.color.set('#34c759');
          D.ringIdx++; D.myScore = D.ringIdx;
          Snd.tone(700 + D.ringIdx * 60, 0.2, 'triangle', 0.12);
          PS.burst(rg.x, rg.y, rg.z, 24, ['#ffd23f', '#ffffff'], 4);
          if (D.rings[D.ringIdx]) D.rings[D.ringIdx].m.material.color.set('#ffd23f');
          sendDuel({ op: 'score', s: D.myScore });
          if (D.ringIdx >= 10) { sendDuel({ op: 'lose' }); endDuel(true, '10개 링 모두 통과!'); return; }
        }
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
          D.safeR = Math.max(2.2, D.safeR - 0.8);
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
    if (D.kind === 'bomb') D.hudTxt.textContent = `💣 ${D.holder === 'me' ? '내 머리 위!' : '상대 머리 위!'} · ⏱️ ${sec}초`;
    else if (D.kind === 'lava') D.hudTxt.textContent = `🌋 ${D.lavaPhase === 'lava' ? '🔥 용암!' : `안전 원으로! (${Math.ceil(D.lavaT)}초)`} · ⏱️ ${sec}초`;
    else if (D.kind === 'bumper' || D.kind === 'ring') D.hudTxt.textContent = `${DUELS[D.kind].icon} 나 ${D.myScore} : ${D.opScore} ${D.peerName} · ⏱️ ${sec}초`;
    else D.hudTxt.textContent = `${DUELS[D.kind].icon} ${DUELS[D.kind].name} · ⏱️ ${sec}초`;
  }

  function openDuelMenu(pr) {
    const opts = [];
    if (pr) opts.push({ icon: '👋', label: '반갑게 인사하기', sub: '손 흔들기', fn: () => _origWave(pr) });
    for (const k of Object.keys(DUELS)) {
      const du = DUELS[k];
      opts.push({
        icon: du.icon, label: `${du.name}`, sub: du.sub,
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
    sheet(pr ? `🤝 ${pr.name}님과 무엇을 할까요?` : '⚔️ 1:1 이색 대결 (로봇 친구)', opts);
  }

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
  window.__duel = { D, startDuel, swingHammer, endDuel };
})();

'use strict';
// ===== 꼬마 시티 탐험 확장팩 (#2 그림 소환·타기 / #4 집 좋아요 랭킹 / #5 진화하는 알 펫 / #9 매일 바뀌는 비밀 문) =====
(function () {
  // ---------- #2 그림 친구 소환·타기 (draw.html 연동) ----------
  const DRAW_KEY = 'draw.friends';
  const DRAW = { group: null, kind: 'car', name: '', ride: false, bob: 0, pets: [] };

  function loadDrawFriends() {
    try {
      const raw = JSON.parse(localStorage.getItem(DRAW_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter(d => d && typeof d.img === 'string' && d.img.startsWith('data:image/png')) : [];
    } catch (_) { return []; }
  }

  function makeDrawMesh(src, w = 2.2) {
    const tex = new THREE.TextureLoader().load(src);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.12, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w), mat);
    m.position.y = w * 0.5;
    return m;
  }

  function clearDrawRide() {
    if (DRAW.group && DRAW.group.parent) DRAW.group.parent.remove(DRAW.group);
    DRAW.group = null;
    if (P.mode === 'drawride') {
      P.mode = 'walk';
      P.person.g.rotation.set(0, P.heading, 0);
      P.person.b.rotation.set(0, 0, 0);
    }
  }

  function spawnDrawRide(d) {
    clearDrawRide();
    const g = new THREE.Group();
    const mesh = makeDrawMesh(d.img, d.kind === 'monster' ? 2.8 : 2.3);
    g.add(mesh);
    g.position.copy(P.pos);
    scene.add(g);
    DRAW.group = g;
    DRAW.kind = d.kind || 'car';
    DRAW.name = d.name || '그림 친구';
    P.mode = 'drawride';
    P.vel.set(0, 0, 0);
    Snd.fanfare();
    PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 30, ['#34c759', '#ffd23f', '#ff6fae', '#3d9bff'], 4);
    toast(`🎨 '${DRAW.name}'을(를) 타고 출발! (조이스틱으로 이동, 내리기로 하차)`);
    if (typeof koSpeak === 'function') koSpeak(`${DRAW.name} 출발!`, true);
    uiKey = '';
  }

  function openDrawMenu() {
    const list = loadDrawFriends();
    if (!list.length) {
      sheet('🎨 그림 친구 소환', [
        { icon: '🖌️', label: '그림 친구 그리러 가기', sub: '그림 친구 마을에서 내 그림을 그려요!', fn: () => { location.href = 'draw.html'; } },
        { icon: '✏️', label: '마법 스케치북 열기', sub: '시티에서 바로 낙서 친구 만들기', fn: () => { if (typeof sketchOpen === 'function') sketchOpen(); } },
      ]);
      return;
    }
    const opts = list.map(d => ({
      icon: d.kind === 'flyer' ? '🐦' : d.kind === 'monster' ? '🦖' : d.kind === 'fish' ? '🐟' : '🚗',
      label: `${d.name} 타고 달리기`,
      sub: d.kind === 'flyer' ? '하늘을 날아다녀요!' : '씽씽 타고 달려요!',
      fn: () => spawnDrawRide(d),
    }));
    opts.push({ icon: '🖌️', label: '새 그림 그리기', sub: '그림 친구 마을로 이동', fn: () => { location.href = 'draw.html'; } });
    if (DRAW.group) opts.unshift({ icon: '🛑', label: '그림에서 내리기', sub: '', fn: clearDrawRide });
    sheet('🎨 어떤 그림 친구를 탈까요?', opts);
  }

  function drawRideTick(dt) {
    if (P.mode !== 'drawride' || !DRAW.group) return;
    const inp = moveInput();
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    const mx = fx * -inp.y + rx * inp.x, mz = fz * -inp.y + rz * inp.x;
    const flyer = DRAW.kind === 'flyer';
    const sp = (flyer ? 16 : 13) * inp.m;
    if (inp.m > 0.05) P.heading = angDamp(P.heading, Math.atan2(mx, mz), 10, dt);
    const ml = Math.hypot(mx, mz) || 1;
    P.vel.x = damp(P.vel.x, mx / ml * sp, 8, dt);
    P.vel.z = damp(P.vel.z, mz / ml * sp, 8, dt);
    if (flyer) {
      const vdir = (held.up || keys.Space ? 1 : 0) - (held.down || keys.ShiftLeft ? 1 : 0);
      P.vel.y = damp(P.vel.y, vdir * 12, 6, dt);
      P.pos.addScaledVector(P.vel, dt);
      const gy = groundAt(P.pos.x, P.pos.z, P.pos.y + 1);
      if (P.pos.y < gy + 1.2) { P.pos.y = gy + 1.2; P.vel.y = Math.max(0, P.vel.y); }
    } else {
      P.vel.y -= 20 * dt;
      P.pos.addScaledVector(P.vel, dt);
      const gy = groundAt(P.pos.x, P.pos.z, P.pos.y + 1);
      if (P.pos.y <= gy) { P.pos.y = gy; P.vel.y = 0; P.onGround = true; }
    }
    pushOutBuildings(P.pos, 0.7, P.pos.y + 0.5);
    DRAW.bob += dt * 6;
    DRAW.group.position.set(P.pos.x, P.pos.y + (flyer ? Math.sin(DRAW.bob) * 0.25 : Math.abs(Math.sin(DRAW.bob)) * 0.08 * inp.m), P.pos.z);
    DRAW.group.rotation.y = P.heading + Math.PI / 2;
    P.person.g.position.set(P.pos.x, P.pos.y + 0.75, P.pos.z);
    P.person.g.rotation.y = P.heading;
    pose(P.person, 'sit', 1, time);
    if (inp.m > 0.3 && Math.random() < 0.35) PS.emit(P.pos.x, P.pos.y + 0.4, P.pos.z, rand(-0.6, 0.6), rand(0.4, 1.2), rand(-0.6, 0.6), 0.5, '#ffd23f');
  }

  // ---------- #4 집들이 좋아요 & 인기 집 랭킹 ----------
  save.homeLikes = save.homeLikes | 0;
  const LIKED_TODAY = new Set();

  function likeCurrentHouse() {
    if (!INT.active || INT.kind !== 'home' || !INT.door || !INT.door.homeOf) return;
    const ownerName = INT.door.homeOf.name;
    if (LIKED_TODAY.has(ownerName)) { toast(`💖 ${ownerName}님 집에는 이미 좋아요를 눌렀어요!`); return; }
    LIKED_TODAY.add(ownerName);
    let targetId = null;
    if (typeof NET !== 'undefined') {
      for (const pr of NET.peers.values()) {
        if (pr.homeDoor === INT.door || pr.name === ownerName) { targetId = pr.id; pr.homeLikes = (pr.homeLikes | 0) + 1; break; }
      }
      if (typeof netSend === 'function') netSend({ t: 'homelike', fromName: myName(), to: targetId, toName: ownerName });
    }
    Snd.fanfare();
    P.cheerT = 1.6;
    PS.burst(P.pos.x, P.pos.y + 1.5, P.pos.z, 35, ['#ff6fae', '#ffd23f', '#ffffff'], 4);
    toast(`💖 ${ownerName}님 집에 좋아요를 보냈어요! ⭐`);
    if (typeof koSpeak === 'function') koSpeak(`${ownerName}님 집 최고! 좋아요!`, true);
  }

  function openHouseRanking() {
    const rows = [{ name: `${myName()}네 집 (나)`, likes: save.homeLikes | 0, mine: true }];
    if (typeof NET !== 'undefined') {
      for (const pr of NET.peers.values()) {
        if (pr.home || pr.homeDoor) rows.push({ name: `${pr.name}네 집`, likes: pr.homeLikes | 0, mine: false });
      }
    }
    rows.sort((a, b) => b.likes - a.likes);
    sheet('🏆 우리 동네 인기 집 랭킹', rows.map((r, i) => ({
      icon: i === 0 ? '👑' : i === 1 ? '🥈' : i === 2 ? '🥉' : '🏠',
      label: `${i + 1}위 · ${r.name}`,
      sub: `💖 좋아요 ${r.likes}개`,
      on: r.mine,
      fn: () => {},
    })));
  }

  // ---------- #5 알에서 깨어나 진화하는 나만의 AI 펫 ----------
  if (!save.eggPet || typeof save.eggPet !== 'object') {
    save.eggPet = { stage: 'egg', dist: 0, evo: '', name: '콩이' };
  }
  const EP = save.eggPet;
  const EVO_INFO = {
    moon:  { icon: '🌙', title: '우주 별빛 펫', col: '#9b7cff', acc: '#ffd23f' },
    snow:  { icon: '❄️', title: '눈꽃 요정 펫', col: '#8be0ff', acc: '#ffffff' },
    dream: { icon: '☁️', title: '구름 솜사탕 펫', col: '#ffb8e6', acc: '#fff3c4' },
    star:  { icon: '🌈', title: '무지개 스타 펫', col: '#ffd23f', acc: '#ff6fae' },
  };
  const EP_OBJ = { g: null, pos: new THREE.Vector3(), lastPos: null, builtKey: '', msgT: 0 };

  function buildEggPetMesh() {
    const key = EP.stage + '|' + (EP.evo || '');
    if (EP_OBJ.g && EP_OBJ.builtKey === key) return;
    if (EP_OBJ.g && EP_OBJ.g.parent) EP_OBJ.g.parent.remove(EP_OBJ.g);
    const g = new THREE.Group();
    if (EP.stage === 'egg') {
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), mat('#fff6df', { roughness: 0.4 }));
      egg.scale.set(0.85, 1.18, 0.85); egg.position.y = 0.42; g.add(egg);
      for (let k = 0; k < 5; k++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), mat(['#ff6fae', '#3d9bff', '#ffd23f', '#34c759', '#a66bff'][k]));
        const a = k * 1.25;
        dot.position.set(Math.cos(a) * 0.25, 0.35 + (k % 2) * 0.16, Math.sin(a) * 0.25);
        g.add(dot);
      }
    } else {
      const inf = EVO_INFO[EP.evo] || { col: '#ffe28a', acc: '#ff8fc8' };
      const bodyCol = EP.stage === 'baby' ? '#fff0c2' : inf.col;
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), mat(bodyCol, { roughness: 0.5 }));
      body.position.y = 0.42; g.add(body);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 8), mat(EP.stage === 'baby' ? '#ffb8d2' : inf.acc));
        ear.position.set(s * 0.2, 0.78, 0.04); ear.rotation.z = -s * 0.28; g.add(ear);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), mat('#1b1f2a'));
        eye.position.set(s * 0.13, 0.48, 0.32); g.add(eye);
      }
      if (EP.stage === 'evolved') {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.04, 8, 20), new THREE.MeshBasicMaterial({ color: inf.acc }));
        halo.rotation.x = Math.PI / 2; halo.position.y = 0.96; g.add(halo);
      }
    }
    scene.add(g);
    EP_OBJ.g = g;
    EP_OBJ.builtKey = key;
    EP_OBJ.pos.copy(P.pos);
  }

  function eggPetTick(dt) {
    if (!playing || EP.hidden) { if (EP_OBJ.g) EP_OBJ.g.visible = false; return; }
    buildEggPetMesh();
    const g = EP_OBJ.g;
    g.visible = P.mode !== 'rocket' && P.mode !== 'elev';
    if (!g.visible) return;
    if (EP_OBJ.lastPos) {
      const moved = Math.hypot(P.pos.x - EP_OBJ.lastPos.x, P.pos.z - EP_OBJ.lastPos.z);
      if (moved < 10 && moved > 0.02) {
        EP.dist = (EP.dist || 0) + moved;
        if (EP.stage === 'egg' && EP.dist >= 40) {
          EP.stage = 'baby'; EP.dist = 0; store(); buildEggPetMesh();
          Snd.fanfare();
          PS.burst(EP_OBJ.pos.x, EP_OBJ.pos.y + 0.6, EP_OBJ.pos.z, 45, ['#ffd23f', '#ff6fae', '#ffffff'], 4);
          toast(`🐣 와! 알에서 아기 펫 '${EP.name}'(이)가 깨어났어요!`);
          if (typeof koSpeak === 'function') koSpeak(`와! 알에서 아기 펫 ${EP.name}가 깨어났어요!`, true);
        } else if (EP.stage === 'baby' && (SPACE.mode === 'moon' || SPACE.mode === 'snow' || SPACE.mode === 'dream' || EP.dist >= 100)) {
          EP.evo = SPACE.mode === 'moon' ? 'moon' : SPACE.mode === 'snow' ? 'snow' : SPACE.mode === 'dream' ? 'dream' : 'star';
          EP.stage = 'evolved'; store(); buildEggPetMesh();
          const inf = EVO_INFO[EP.evo];
          Snd.fanfare();
          PS.burst(EP_OBJ.pos.x, EP_OBJ.pos.y + 0.8, EP_OBJ.pos.z, 60, [inf.col, inf.acc, '#ffffff'], 5);
          toast(`✨ '${EP.name}'(이)가 ${inf.icon} ${inf.title}(으)로 진화했어요!`);
          if (typeof koSpeak === 'function') koSpeak(`${EP.name}가 ${inf.title}으로 진화했어요!`, true);
        }
      }
    }
    EP_OBJ.lastPos = (EP_OBJ.lastPos || new THREE.Vector3()).copy(P.pos);
    const tx = P.pos.x - Math.sin(P.heading) * 1.15 - Math.cos(P.heading) * 0.75;
    const tz = P.pos.z - Math.cos(P.heading) * 1.15 + Math.sin(P.heading) * 0.75;
    EP_OBJ.pos.x = damp(EP_OBJ.pos.x, tx, 6, dt);
    EP_OBJ.pos.z = damp(EP_OBJ.pos.z, tz, 6, dt);
    const gy = SPACE.mode === 'space' ? P.pos.y : groundAt(EP_OBJ.pos.x, EP_OBJ.pos.z, P.pos.y + 0.5);
    EP_OBJ.pos.y = damp(EP_OBJ.pos.y, gy, 10, dt);
    g.position.set(EP_OBJ.pos.x, EP_OBJ.pos.y + Math.abs(Math.sin(time * 5)) * 0.14, EP_OBJ.pos.z);
    g.rotation.y = P.heading;
  }

  function epIcon() {
    if (EP.stage === 'egg') return '🥚';
    if (EP.stage === 'baby') return '🐾';
    return (EVO_INFO[EP.evo] && EVO_INFO[EP.evo].icon) || '🐾';
  }
  function openEggPetMenu() {
    const inf = EVO_INFO[EP.evo];
    const desc = EP.stage === 'egg' ? `부화까지 ${Math.max(0, Math.ceil(40 - (EP.dist || 0)))}m 더 걸어요!`
      : EP.stage === 'baby' ? '달·눈꽃별·꿈나라에 데려가거나 100m 걸으면 진화해요!'
      : `${inf.icon} ${inf.title} · 멋지게 진화 완료!`;
    sheet(`${epIcon()} AI 펫 '${EP.name}'`, [
      { icon: '💗', label: '쓰다듬어 주기', sub: desc, fn: () => {
        Snd.pop();
        PS.burst(EP_OBJ.pos.x, EP_OBJ.pos.y + 0.8, EP_OBJ.pos.z, 20, ['#ff6fae', '#ffd23f'], 3);
        const msg = EP.stage === 'egg' ? '꼬물꼬물~ 따뜻해! 🥚' : `${myCall()} 사랑해! 멍멍~ 💕`;
        say({ pos: EP_OBJ.pos.clone().add(new THREE.Vector3(0, 1.1, 0)) }, msg, 2.4);
        if (typeof koSpeak === 'function') koSpeak(msg, true);
      } },
      { icon: '✏️', label: '펫 이름 바꾸기', sub: `지금 이름: ${EP.name}`, fn: () => {
        const n = window.prompt('새 펫 이름을 입력하세요:', EP.name);
        if (n && n.trim()) { EP.name = n.trim().slice(0, 8); store(); toast(`🐾 펫 이름이 '${EP.name}'(으)로 바뀌었어요!`); }
      } },
      { icon: '👋', label: '펫 내보내기', sub: '집으로 쉬러 보내요', fn: () => {
        EP.hidden = true; store();
        if (EP_OBJ.g) EP_OBJ.g.visible = false;
        Snd.click();
        toast(`👋 '${EP.name}'(을)를 집으로 보냈어요!`);
      } },
    ]);
  }

  // ---------- #9 매일 바뀌는 "비밀 문"과 미스터리 나라 ----------
  const SEC_THEMES = [
    { key: 'candy', icon: '🍭', name: '거대 과자 나라', sky: ['#ff9ad5', '#fff3c4'], ground: '#ffd6eb' },
    { key: 'mini',  icon: '🧀', name: '거인들의 부엌', sky: ['#8cd3ff', '#fff0d6'], ground: '#e8d2b0' },
    { key: 'volcano', icon: '🌋', name: '공룡 화산섬', sky: ['#ff7b47', '#3a1b45'], ground: '#4a3630' },
  ];
  const SEC = { door: null, doorPos: null, themeIdx: 0, built: false, group: null, O: new THREE.Vector3(0, 130000, 0), pads: [], dayClaimed: 0 };

  function todayKey() { return Math.floor(Date.now() / 86400000); }

  function ensureSecretDoor() {
    if (!world || SEC.world === world) return;
    SEC.world = world;
    SEC.themeIdx = todayKey() % SEC_THEMES.length;
    const r = srand(todayKey() + 777);
    const x = (r() - 0.5) * 90 + world.size / 2;
    const z = (r() - 0.5) * 90 + world.size / 2;
    const y = baseGround(x, z);
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 0.4), mat('#ffd23f', { emissive: '#ff8a3d', emissiveIntensity: 0.4 }));
    frame.position.y = 1.8; g.add(frame);
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 3.0), new THREE.MeshBasicMaterial({ color: '#a66bff', side: THREE.DoubleSide }));
    portal.position.set(0, 1.7, 0.22); g.add(portal);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.0), signMat('✨ 오늘의 비밀 문', '#6c5ce7', '#ffffff'));
    sg.position.set(0, 4.2, 0); g.add(sg);
    g.position.set(x, y, z);
    world.group.add(g);
    SEC.door = g;
    SEC.doorPos = new THREE.Vector3(x, y, z);
  }

  function buildSecretWorld() {
    if (SEC.built && SEC.group) { scene.remove(SEC.group); }
    const O = SEC.O, g = SEC.group = new THREE.Group();
    g.position.copy(O); g.visible = false; scene.add(g);
    const th = SEC_THEMES[SEC.themeIdx];
    const gm = new THREE.Mesh(new THREE.PlaneGeometry(320, 320).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: th.ground, roughness: 0.9 }));
    gm.receiveShadow = true; g.add(gm);
    SEC.pads = [];
    const b = new Batch(), r = srand(101 + SEC.themeIdx);
    if (th.key === 'candy') {
      for (let i = 0; i < 24; i++) {
        const a = r() * 6.28, d = 12 + r() * 75, x = Math.cos(a) * d, z = Math.sin(a) * d;
        b.add(G.cyl, M(x, 3, z, 0.4, 6, 0.4), C('#ffffff'));
        b.add(G.ball, M(x, 6.2, z, 3.2, 3.2, 0.9), C(pick(['#ff6fae', '#7fe8ff', '#ffd23f', '#a6ff8a'])));
      }
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 10, z = -18 - (i % 2) * 10;
        b.add(G.cyl, M(x, 0.5, z, 4.5, 1.0, 4.5), C('#fff1f8'));
        SEC.pads.push({ x: O.x + x, z: O.z + z, r: 2.5 });
      }
    } else if (th.key === 'mini') {
      b.add(G.box, M(-18, 8, -22, 10, 16, 10), C('#3d9bff')); // 거대 우유팩
      b.add(G.box, M(16, 3.5, -18, 12, 7, 9), C('#ffd23f'));  // 거대 치즈
      b.add(G.cyl, M(0, 0.8, -32, 16, 1.6, 16), C('#2d3436')); // 거대 프라이팬
      for (let i = 0; i < 5; i++) SEC.pads.push({ x: O.x - 10 + i * 5, z: O.z - 8, r: 2.0 });
    } else {
      b.add(G.cone, M(0, 16, -45, 45, 32, 45), C('#3a2a24'));
      const lava = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 0.5, 20), new THREE.MeshBasicMaterial({ color: '#ff5a1f' }));
      lava.position.set(0, 31.8, -45); g.add(lava);
      for (let i = 0; i < 8; i++) {
        const x = (r() - 0.5) * 80, z = (r() - 0.5) * 80;
        b.add(G.ball, M(x, 1.5, z, 3, 2.5, 3), C('#5b4640'));
      }
    }
    // 돌아가는 출구 문
    const exitDoor = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 0.5), new THREE.MeshBasicMaterial({ color: '#7fe8ff' }));
    exitDoor.position.set(0, 1.8, 16); g.add(exitDoor);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.0), signMat('🏙️ 마을로 나가기', '#2b1d55', '#ffffff'));
    sg.position.set(0, 4.2, 16); g.add(sg);
    g.add(new THREE.Mesh(b.build(), solidMat));
    SEC.built = true;
  }

  function enterSecretWorld() {
    if (!SPACE.built) buildSpace();
    XW.secret = { name: SEC_THEMES[SEC.themeIdx].name, icon: SEC_THEMES[SEC.themeIdx].icon, O: SEC.O, built: true, group: SEC.group };
    XH.secret = () => 0;
    travel(`${SEC_THEMES[SEC.themeIdx].icon} ${SEC_THEMES[SEC.themeIdx].name}로 슝~!`, () => {
      if (INT.active) clearInterior();
      buildSecretWorld();
      XW.secret.group = SEC.group;
      setSpaceEnv('secret');
      sky.visible = true; scene.background = null;
      const th = SEC_THEMES[SEC.themeIdx];
      setSky(th.sky[0], th.sky[1]);
      scene.fog.color.set(th.sky[1]); scene.fog.near = 60; scene.fog.far = 360;
      moveCompsHere(scene);
      P.pos.set(SEC.O.x, SEC.O.y, SEC.O.z + 6); P.vel.set(0, 0, 0); P.mode = 'walk'; P.onGround = true; P.heading = Math.PI;
      cam.yaw = 0; cam.pitch = 0.3; cam.tDist = 11;
      if (SEC.dayClaimed !== todayKey()) {
        SEC.dayClaimed = todayKey();
        save.stars = (save.stars | 0) + 2; store();
        if (typeof renderMission === 'function') renderMission();
        toast(`${th.icon} 오늘의 비밀 나라 '${th.name}'에 도착! ⭐ +2`);
      } else {
        toast(`${th.icon} '${th.name}'에 오신 걸 환영해요!`);
      }
      if (typeof koSpeak === 'function') koSpeak(`우와! 오늘의 비밀 나라 ${th.name}예요!`, true);
    });
  }

  function exitSecretWorld() {
    travel('🏙️ 우리 마을로 돌아가요!', () => {
      restoreEarthEnv();
      moveCompsHere(world.group);
      const d = SEC.doorPos || new THREE.Vector3(world.size / 2, 0, world.size / 2);
      P.pos.set(d.x, baseGround(d.x, d.z), d.z + 3); P.vel.set(0, 0, 0); P.mode = 'walk'; P.onGround = true;
    });
  }

  // ---------- 기존 루프/메뉴/상호작용 연결 ----------
  const _wi = wonInteract;
  wonInteract = function () {
    if (P.mode === 'drawride') return { type: 'xw', icon: '🛑', label: '그림에서 내리기', fn: clearDrawRide };
    if (INT.active && INT.kind === 'home' && INT.door && INT.door.homeOf && Math.hypot(P.pos.x - IO.x, P.pos.z - IO.z) < 4.5) {
      return { type: 'xw', icon: '💖', label: '이 집에 좋아요 누르기', fn: likeCurrentHouse };
    }
    if (!SPACE.mode && !INT.active && P.mode === 'walk' && SEC.doorPos && P.pos.distanceTo(SEC.doorPos) < 3.0) {
      return { type: 'xw', icon: SEC_THEMES[SEC.themeIdx].icon, label: '오늘의 비밀 문 열기', fn: enterSecretWorld };
    }
    if (SPACE.mode === 'secret' && P.mode === 'walk' && Math.hypot(P.pos.x - SEC.O.x, P.pos.z - (SEC.O.z + 16)) < 3.4) {
      return { type: 'xw', icon: '🏙️', label: '마을로 나가기', fn: exitSecretWorld };
    }
    return _wi();
  };

  const _wm = wonMenu;
  wonMenu = function () {
    const base = _wm();
    const extra = [
      { icon: '🎨', label: '그림 친구 타기', sub: '그림 친구 마을에서 그린 그림 소환', fn: openDrawMenu },
      EP.hidden
        ? { icon: epIcon(), label: `AI 펫 '${EP.name}' 부르기`, sub: '다시 데리고 다녀요', fn: () => { EP.hidden = false; store(); toast(`${epIcon()} '${EP.name}'(이)가 다시 왔어요!`); } }
        : { icon: epIcon(), label: `AI 펫 '${EP.name}'`, sub: EP.stage === 'egg' ? '걸으면 알이 깨어나요!' : '쓰다듬기 · 이름 · 내보내기', fn: openEggPetMenu },
      { icon: '🏆', label: '인기 집 랭킹', sub: `우리 집 좋아요 ${save.homeLikes | 0}개`, fn: openHouseRanking },
    ];
    if (!SPACE.mode && !INT.active) {
      extra.push({ icon: SEC_THEMES[SEC.themeIdx].icon, label: '오늘의 비밀 문 찾기', sub: `${SEC_THEMES[SEC.themeIdx].name}로 안내해요`, fn: () => {
        if (!SEC.doorPos) ensureSecretDoor();
        if (SEC.doorPos) { WON.guide = { x: SEC.doorPos.x, y: SEC.doorPos.y + 2.5, z: SEC.doorPos.z }; WON.guideT = 90; toast('✨ 노란 화살표를 따라 오늘의 비밀 문으로 가요!'); }
      } });
    }
    if (typeof PET !== 'undefined' && PET.me && PET.dismissed) {
      extra.splice(2, 0, { icon: '🐾', label: `${PET.me.name} 다시 부르기`, sub: '내 반려동물 부르기', fn: () => { PET.dismissed = false; PET.me.g.visible = true; PET.me.pos.copy(P.pos); toast(`🐾 ${PET.me.name}(이)가 돌아왔어요!`); } });
    }
    if (INT.active && INT.kind === 'home' && INT.door && INT.door.homeOf) {
      extra.unshift({ icon: '💖', label: `${INT.door.homeOf.name}님 집 좋아요`, sub: '하트를 눌러 응원해요!', fn: likeCurrentHouse });
    }
    return [...extra, ...base];
  };

  const _xt = xwTick;
  xwTick = function (dt) {
    _xt(dt);
    if (playing && world && !SPACE.mode && !INT.active) ensureSecretDoor();
    if (SEC.door) {
      SEC.door.children[0].rotation.y += dt * 0.6;
      SEC.door.children[1].material.color.setHSL((time * 0.25) % 1, 0.7, 0.65);
    }
    if (SPACE.mode === 'secret' && P.mode === 'walk' && P.onGround) {
      for (const p of SEC.pads) if (Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < p.r) { P.vel.y = 14; P.onGround = false; Snd.boing(); break; }
    }
    drawRideTick(dt);
    eggPetTick(dt);
  };

  const _me = miniExtras;
  miniExtras = function (ctx) {
    _me(ctx);
    if (SEC.doorPos && !SPACE.mode && !INT.active) {
      const [x, y] = miniXY(SEC.doorPos.x, SEC.doorPos.z);
      ctx.fillText('✨', x, y);
    }
  };

  if (typeof onNetMsg === 'function') {
    const _nm = onNetMsg;
    onNetMsg = function (d, from, raw) {
      if (d && d.t === 'homelike' && d.to === NET.myId) {
        save.homeLikes = (save.homeLikes | 0) + 1; store();
        Snd.fanfare();
        toast(`💖 ${d.fromName || '친구'}님이 우리 집에 좋아요를 눌렀어요! (총 ${save.homeLikes}개)`);
        if (typeof koSpeak === 'function') koSpeak(`${d.fromName || '친구'}님이 우리 집에 좋아요를 눌렀어요!`, true);
        return;
      }
      _nm(d, from, raw);
    };
  }

  // ---------- 🐾 화면의 펫을 직접 터치하면 바로 펫 메뉴 열기 ----------
  const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2();
  let _tapDown = null;
  const touchLayer = $('touch');
  if (touchLayer) {
    touchLayer.addEventListener('pointerdown', e => {
      _tapDown = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    });
    touchLayer.addEventListener('pointerup', e => {
      if (!playing || blocked() || !_tapDown || _tapDown.id !== e.pointerId) return;
      const dt = performance.now() - _tapDown.t;
      const dist = Math.hypot(e.clientX - _tapDown.x, e.clientY - _tapDown.y);
      _tapDown = null;
      if (dt > 350 || dist > 14) return;
      _ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      _ray.setFromCamera(_ndc, camera);
      if (EP_OBJ.g && EP_OBJ.g.visible && _ray.intersectObject(EP_OBJ.g, true).length) {
        Snd.click(); openEggPetMenu(); return;
      }
      if (typeof PET !== 'undefined' && PET.me && PET.me.g.visible && _ray.intersectObject(PET.me.g, true).length) {
        Snd.click(); petMenu(); return;
      }
    });
  }
})();

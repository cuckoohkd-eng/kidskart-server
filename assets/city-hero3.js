'use strict';
// ===== 추가 히어로 7종: 풀바디 슈트 변신 + 화려한 3D 스킬 이펙트 =====
(() => {
  if (typeof HEROES === 'undefined') return;

  Object.assign(HEROES, {
    flame:   { icon: '🔥', name: '불꽃맨',   power: '불꽃 대시로 슝 날아가고 어둠을 밝혀요', pow: ['🔥', '불꽃 대시'] },
    magnet:  { icon: '🧲', name: '자석맨',   power: '주변의 별과 아이템을 쭉 끌어당겨요',     pow: ['🧲', '자석 빔'] },
    rainbow: { icon: '🌈', name: '무지개맨', power: '발밑에 무지개 다리를 만들어 걸어요',     pow: ['🌈', '무지개 다리'] },
    dino:    { icon: '🦖', name: '공룡맨',   power: '크아앙! 포효해 주변을 들썩이게 해요',   pow: ['🦖', '공룡 포효'] },
    time:    { icon: '⏱️', name: '시간맨',   power: '세상을 느리게 만들고 나만 빨라져요',     pow: ['⏱️', '시간 정지'] },
    alien:   { icon: '🛸', name: '외계인맨', power: 'UFO 광선으로 주변을 붕 띄워 올려요',    pow: ['🛸', '반중력 빔'] },
    candy:   { icon: '🍭', name: '사탕맨',   power: '통통 튀는 젤리 트램펄린을 만들어요',     pow: ['🍭', '젤리 점프'] },
  });

  if (typeof allAvatars === 'function' && save && save.heroOf) {
    const a = allAvatars();
    for (const k in save.heroOf) {
      const av = a[k | 0];
      if (av && HEROES[save.heroOf[k]]) av.hero = save.heroOf[k];
    }
  }

  // ---------- 1. 풀바디 히어로 코스튬 (heroLookFor 확장) ----------
  const HERO3_LOOKS = {
    flame:   { outfit: 'sporty',  shirt: '#ff3b1f', shirt2: '#ffd23f', pattern: 'stripe', print: 'star',  bottom: 'pants', pants: '#c81d25', shoeType: 'boots',   shoes: '#ffd23f', acc: 'none', glasses: 'none' },
    magnet:  { outfit: 'sporty',  shirt: '#e8384f', shirt2: '#3d9bff', pattern: 'stripe', print: 'star',  bottom: 'pants', pants: '#2c3e50', shoeType: 'boots',   shoes: '#3d9bff', acc: 'none', glasses: 'none' },
    rainbow: { outfit: 'longtee', shirt: '#ffffff', shirt2: '#ff6fae', pattern: 'stripe', print: 'rainbow', bottom: 'pants', pants: '#72efdd', shoeType: 'sneaker', shoes: '#ffd23f', acc: 'none', glasses: 'none' },
    dino:    { outfit: 'hoodie',  shirt: '#2ec44d', shirt2: '#ffd23f', pattern: 'camo',   print: 'dino',  bottom: 'pants', pants: '#239b3c', shoeType: 'boots',   shoes: '#ffd23f', acc: 'none', glasses: 'none' },
    time:    { outfit: 'jacket',  shirt: '#1d2d50', shirt2: '#ffd23f', pattern: 'star',   print: 'star',  bottom: 'pants', pants: '#133b5c', shoeType: 'boots',   shoes: '#ffd23f', acc: 'none', glasses: 'none' },
    alien:   { outfit: 'sporty',  shirt: '#00d4aa', shirt2: '#7b2cbf', pattern: 'dots',   print: 'rocket', bottom: 'pants', pants: '#5a189a', shoeType: 'boots',   shoes: '#7dff9a', acc: 'none', glasses: 'none', skin: '#7dff9a', eyeColor: '#111111', eyes: 'big' },
    candy:   { outfit: 'sweater', shirt: '#ff6fae', shirt2: '#72efdd', pattern: 'dots',   print: 'heart', bottom: 'pants', pants: '#ff9ebb', shoeType: 'sneaker', shoes: '#ffffff', acc: 'none', glasses: 'none' },
  };

  if (typeof heroLookFor === 'function') {
    const _hlf = heroLookFor;
    heroLookFor = function (type, a) {
      if (HERO3_LOOKS[type]) return Object.assign({}, a, HERO3_LOOKS[type]);
      return _hlf(type, a);
    };
  }

  // ---------- 2. 입체 슈트 파츠 + 회전 오라 링 ----------
  function addHero3Suit(p, t) {
    if (!p || !p.b) return;
    const old = p.g.getObjectByName('hero3Suit');
    if (old) old.parent.remove(old);
    if (!P.hero || !HERO3_LOOKS[t]) return;

    const sg = new THREE.Group();
    sg.name = 'hero3Suit';
    const add = (geo, m, par, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
      const me = new THREE.Mesh(geo, m);
      me.position.set(x, y, z); me.scale.set(sx, sy, sz); me.rotation.set(rx, ry, rz);
      par.add(me); return me;
    };

    if (t === 'flame') {
      const fm = new THREE.MeshBasicMaterial({ color: 0xff5a1f });
      const ym = new THREE.MeshBasicMaterial({ color: 0xffd23f });
      for (let i = 0; i < 5; i++) add(G.cone, i % 2 ? ym : fm, p.head, (i - 2) * 0.11, 0.4 + (i === 2 ? 0.1 : 0), 0, 0.11, 0.34, 0.11);
      add(PG.cape, mat('#ff3b1f', { side: THREE.DoubleSide }), p.b, 0, 0.36, -0.26, 1.05, 1.05, 1, -0.2);
      const aura = add(new THREE.TorusGeometry(0.75, 0.06, 8, 24), ym, sg, 0, 0.18, 0, 1, 1, 1, Math.PI / 2);
      aura.name = 'h3Spin';
      const lt = new THREE.PointLight(0xff7722, 2.8, 18); lt.position.set(0, 1.5, 0.4); sg.add(lt);
    } else if (t === 'magnet') {
      const rm = mat('#e8384f'), bm = mat('#3d9bff'), sm = mat('#dfe6e9', { metalness: 0.7, roughness: 0.2 });
      add(G.cyl, sm, p.head, 0, 0.05, 0, 0.68, 0.12, 0.68);
      add(G.box, rm, p.head, -0.16, 0.48, 0, 0.09, 0.26, 0.09);
      add(G.box, bm, p.head, 0.16, 0.48, 0, 0.09, 0.26, 0.09);
      add(G.box, sm, p.head, 0, 0.36, 0, 0.41, 0.08, 0.09);
      const aura = add(new THREE.TorusGeometry(0.78, 0.045, 8, 24), new THREE.MeshBasicMaterial({ color: 0x3d9bff }), sg, 0, 0.9, 0, 1, 1, 1, Math.PI / 2, 0.3);
      aura.name = 'h3Spin';
    } else if (t === 'rainbow') {
      const cols = [0xff595e, 0xff924c, 0xffca3a, 0x8ac926, 0x1982c4, 0x9b5de5];
      cols.forEach((c, i) => add(G.ball, new THREE.MeshBasicMaterial({ color: c }), p.head, (i - 2.5) * 0.11, 0.42 + Math.cos((i - 2.5) * 0.5) * 0.06, 0, 0.12, 0.12, 0.12));
      add(PG.cape, mat('#ff8fc8', { side: THREE.DoubleSide }), p.b, 0, 0.36, -0.26, 1.08, 1.08, 1, -0.2);
      const aura = add(new THREE.TorusGeometry(0.8, 0.05, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffd23f }), sg, 0, 0.2, 0, 1, 1, 1, Math.PI / 2);
      aura.name = 'h3Spin';
    } else if (t === 'dino') {
      const gm = mat('#2ec44d'), ym = mat('#ffd23f');
      for (let i = 0; i < 5; i++) add(G.cone, ym, p.head, 0, 0.4 - i * 0.07, -0.14 - i * 0.08, 0.13, 0.26, 0.13, -0.5 - i * 0.18);
      add(G.cone, gm, p.b, 0, -0.34, -0.52, 0.26, 0.9, 0.26, -1.15);
      for (const a of [p.armL, p.armR]) add(G.cone, ym, a, 0, -0.58, 0.06, 0.07, 0.18, 0.07, Math.PI);
    } else if (t === 'time') {
      const cm = new THREE.MeshBasicMaterial({ color: 0x5be7ff }), gm = mat('#ffd23f', { metalness: 0.7, roughness: 0.2 });
      const halo = add(new THREE.TorusGeometry(0.42, 0.04, 8, 24), gm, p.head, 0, 0.45, 0, 1, 1, 1, Math.PI / 2);
      halo.name = 'h3Spin';
      add(G.box, cm, p.head, 0, 0.05, 0.33, 0.46, 0.14, 0.05);
      add(PG.cape, mat('#1d2d50', { side: THREE.DoubleSide }), p.b, 0, 0.36, -0.26, 1, 1, 1, -0.2);
    } else if (t === 'alien') {
      const am = new THREE.MeshBasicMaterial({ color: 0x7dff9a });
      for (const s of [-1, 1]) {
        add(G.cyl, mat('#00d4aa'), p.head, s * 0.14, 0.42, 0, 0.03, 0.26, 0.03, 0, 0, -s * 0.3);
        add(G.ball, am, p.head, s * 0.22, 0.56, 0, 0.11, 0.11, 0.11);
      }
      const ufo = add(new THREE.TorusGeometry(0.75, 0.06, 8, 24), am, sg, 0, 0.85, 0, 1, 1, 1, Math.PI / 2);
      ufo.name = 'h3Spin';
    } else if (t === 'candy') {
      add(G.ball, mat('#ff6fae'), p.head, 0, 0.48, 0, 0.28, 0.28, 0.12);
      add(G.ball, mat('#72efdd'), p.head, 0, 0.48, 0.05, 0.14, 0.14, 0.08);
      add(G.cyl, mat('#ffffff'), p.head, 0, 0.34, 0, 0.04, 0.18, 0.04);
      add(PG.cape, mat('#72efdd', { side: THREE.DoubleSide }), p.b, 0, 0.36, -0.26, 1, 1, 1, -0.2);
    }
    p.g.add(sg);
  }

  if (typeof setSuit === 'function') {
    const _ss = setSuit;
    setSuit = function (on) {
      _ss(on);
      if (P && P.person) addHero3Suit(P.person, typeof heroType === 'function' ? heroType() : '');
    };
  }

  // ---------- 3. 화려한 3D 스킬 이펙트 헬퍼 (충격파 링, 기둥, 돔) ----------
  const fxObjs = [];
  function spawnShockRing(x, y, z, col, maxR = 14, dur = 0.75) {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.12, 8, 28),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 })
    );
    m.rotation.x = Math.PI / 2;
    m.position.set(x, y, z);
    scene.add(m);
    fxObjs.push({ m, t: 0, dur, maxR, kind: 'ring' });
  }
  function spawnBeamDome(x, y, z, col, r = 6, h = 14, dur = 1.6) {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(r * 0.7, r, h, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })
    );
    m.position.set(x, y + h / 2, z);
    scene.add(m);
    fxObjs.push({ m, t: 0, dur, kind: 'beam' });
  }

  const bridges = [];
  const jellies = [];
  let timeSlowT = 0;
  let flameDashT = 0;

  function spawnRainbowBridge() {
    const xw = SPACE.mode && XW[SPACE.mode];
    if (INT.active || (SPACE.mode && !xw)) { say(P, '여기는 다리가 안 만들어져요 🌈', 1.4); return; }
    const here = xw || world;
    const fx = Math.sin(P.heading), fz = Math.cos(P.heading);
    const cols = [0xff595e, 0xff924c, 0xffca3a, 0x8ac926, 0x1982c4, 0x9b5de5];
    const x = P.pos.x + fx * 2.5, z = P.pos.z + fz * 2.5, top = P.pos.y + 0.15;
    const grp = new THREE.Group();
    cols.forEach((c, idx) => {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.3, 2.8),
        new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.92 })
      );
      strip.position.x = (idx - 2.5) * 0.46;
      grp.add(strip);
    });
    grp.position.set(x, top - 0.15, z);
    grp.rotation.y = P.heading;
    scene.add(grp);
    const roof = xw ? { x, z, top, r: 1.7, cloud: true } : { x0: x - 1.45, x1: x + 1.45, z0: z - 1.45, z1: z + 1.45, roofY: top, cloud: true };
    const list = xw ? (xw.plats || (xw.plats = [])) : world.roofs;
    list.push(roof);
    bridges.push({ m: grp, roof, list, life: 38, w: here });
    if (bridges.length > 20) { const o = bridges.shift(); scene.remove(o.m); const idx = o.list.indexOf(o.roof); if (idx >= 0) o.list.splice(idx, 1); }
    Snd.pop();
    spawnShockRing(x, top + 0.1, z, 0xffd23f, 4, 0.45);
    PS.burst(x, top + 0.3, z, 28, ['#ff595e', '#ffca3a', '#1982c4', '#ffffff'], 4);
    say(P, '무지개 다리 완성! 🌈', 1.2);
  }

  function spawnCandyJelly() {
    if (INT.active) { say(P, '집 밖에서 써 봐요! 🍭', 1.3); return; }
    const x = P.pos.x + Math.sin(P.heading) * 1.9, z = P.pos.z + Math.cos(P.heading) * 1.9;
    const y = groundAt(x, z, P.pos.y + 1);
    const col = pick([0xff6fae, 0x5be7ff, 0xffd23f, 0x7dff9a]);
    const grp = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.7, 1.9, 0.55, 20),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.2, emissive: col, emissiveIntensity: 0.3 })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.14, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.25;
    grp.add(base, ring);
    grp.position.set(x, y + 0.28, z);
    scene.add(grp);
    jellies.push({ m: grp, x, y, z, life: 40, cd: 0 });
    if (jellies.length > 8) scene.remove(jellies.shift().m);
    Snd.boing();
    spawnShockRing(x, y + 0.3, z, col, 6, 0.55);
    PS.burst(x, y + 0.6, z, 36, ['#ff6fae', '#ffd23f', '#72efdd', '#ffffff'], 5);
    say(P, '통통 젤리 트램펄린! 🍭', 1.3);
  }

  // ---------- 4. heroPower 확장 ----------
  if (typeof heroPower === 'function') {
    const _hp = heroPower;
    heroPower = function () {
      const t = typeof heroType === 'function' ? heroType() : '';
      if (!P.hero || !HEROES[t] || !HEROES[t].pow || blocked()) return;
      if (t === 'flame') {
        if (P.mode !== 'walk') return;
        const fx = Math.sin(P.heading), fz = Math.cos(P.heading);
        P.vel.x = fx * 26; P.vel.z = fz * 26; P.vel.y = Math.max(P.vel.y, 6); P.onGround = false;
        flameDashT = 0.9;
        Snd.hero();
        if (window.__camShake) window.__camShake(0.28, 0.22);
        spawnShockRing(P.pos.x, P.pos.y + 0.4, P.pos.z, 0xff5a1f, 9, 0.6);
        spawnShockRing(P.pos.x, P.pos.y + 1.0, P.pos.z, 0xffd23f, 6, 0.5);
        PS.burst(P.pos.x, P.pos.y + 0.9, P.pos.z, 65, ['#ff3b1f', '#ffd23f', '#ff9f43', '#ffffff'], 8);
        say(P, '초강력 불꽃 대시!! 🔥', 1.3);
      } else if (t === 'magnet') {
        Snd.ding();
        spawnShockRing(P.pos.x, P.pos.y + 0.5, P.pos.z, 0x3d9bff, 18, 0.75);
        spawnShockRing(P.pos.x, P.pos.y + 1.0, P.pos.z, 0xe8384f, 12, 0.6);
        PS.burst(P.pos.x, P.pos.y + 1.1, P.pos.z, 55, ['#ff4f6d', '#3d9bff', '#ffd23f', '#ffffff'], 7);
        let got = 0;
        if (typeof KO !== 'undefined' && Array.isArray(KO.cards)) {
          for (const c of KO.cards) {
            if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 24) { c.x = P.pos.x; c.z = P.pos.z; got++; }
          }
        }
        save.stars = (save.stars | 0) + 1; store();
        if (typeof renderMission === 'function') renderMission();
        say(P, got ? `자석 빔으로 카드 ${got}개 & ⭐+1!` : '슈웅~ 자석 파동! ⭐+1 🧲', 1.5);
      } else if (t === 'rainbow') {
        spawnRainbowBridge();
      } else if (t === 'dino') {
        Snd.moo(); Snd.bump();
        if (window.__camShake) window.__camShake(0.55, 0.4);
        spawnShockRing(P.pos.x, P.pos.y + 0.3, P.pos.z, 0x34c759, 18, 0.8);
        spawnShockRing(P.pos.x, P.pos.y + 1.2, P.pos.z, 0xffd23f, 12, 0.65);
        PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 70, ['#34c759', '#ffd23f', '#ffffff'], 10);
        say(P, '크아아아앙!! 🦖', 1.5);
        if (world && !SPACE.mode && !INT.active) {
          for (const ped of world.peds) if (ped.pos.distanceTo(P.pos) < 24) say(ped, pick(['으악 공룡이다! 🦖', '땅이 울려요!! 😲']), 1.8);
        }
      } else if (t === 'time') {
        timeSlowT = 5.0;
        Snd.tone(880, 0.45, 'sine', 0.16, 280);
        spawnBeamDome(P.pos.x, P.pos.y, P.pos.z, 0x5be7ff, 7, 10, 1.4);
        spawnShockRing(P.pos.x, P.pos.y + 0.5, P.pos.z, 0xffd23f, 16, 0.85);
        PS.burst(P.pos.x, P.pos.y + 1.2, P.pos.z, 55, ['#5be7ff', '#ffd23f', '#ffffff'], 7);
        say(P, '시간 슬로우 모션 발동! ⏱️', 1.6);
      } else if (t === 'alien') {
        Snd.tone(420, 0.6, 'sine', 0.16, 1100);
        spawnBeamDome(P.pos.x, P.pos.y, P.pos.z, 0x7dff9a, 5.5, 22, 1.6);
        spawnShockRing(P.pos.x, P.pos.y + 0.6, P.pos.z, 0x00f5d4, 14, 0.75);
        PS.burst(P.pos.x, P.pos.y + 1.5, P.pos.z, 60, ['#7dff9a', '#00f5d4', '#ffffff'], 8);
        P.vel.y = 16; P.onGround = false;
        if (world && !SPACE.mode && !INT.active) {
          for (const ped of world.peds) if (ped.pos.distanceTo(P.pos) < 18) say(ped, '우와 공중에 떴어요! 🛸', 1.8);
        }
        say(P, 'UFO 반중력 광선!! 🛸', 1.4);
      } else if (t === 'candy') {
        spawnCandyJelly();
      } else {
        _hp();
      }
    };
  }

  // ---------- 5. 매 프레임 업데이트 ----------
  if (typeof heroTick === 'function') {
    const _ht3 = heroTick;
    heroTick = function (dt) {
      _ht3(dt);
      const t = P.hero && typeof heroType === 'function' ? heroType() : '';
      // 회전 오라 링 애니메이션
      if (P.person && P.person.g) {
        const sp = P.person.g.getObjectByName('h3Spin');
        if (sp) sp.rotation.z += dt * 3.5;
      }
      if (flameDashT > 0) {
        flameDashT -= dt;
        for (let k = 0; k < 3; k++) PS.emit(P.pos.x + rand(-0.4, 0.4), P.pos.y + rand(0.2, 1.4), P.pos.z + rand(-0.4, 0.4), rand(-2, 2), rand(2, 5), rand(-2, 2), 0.7, pick(['#ff3b1f', '#ffd23f', '#ffffff']));
      }
      if (t === 'flame' && P.moving > 0.2 && Math.random() < dt * 16) {
        PS.emit(P.pos.x, P.pos.y + 0.25, P.pos.z, 0, 1.8, 0, 0.5, pick(['#ff4f2b', '#ffd23f']));
      }
      if (t === 'rainbow' && P.moving > 0.2 && Math.random() < dt * 18) {
        PS.emit(P.pos.x, P.pos.y + 0.35, P.pos.z, 0, 1.2, 0, 0.55, pick(['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#9b5de5']));
      }
      if (t === 'alien' && P.mode === 'walk' && !P.onGround && P.vel.y < -2.4) P.vel.y = -2.4;
      if (timeSlowT > 0) {
        timeSlowT = Math.max(0, timeSlowT - dt);
        if (world && Array.isArray(world.cars)) for (const c of world.cars) if (c.v) c.v *= 0.92;
      }
      // 3D 충격파/빔 애니메이션
      for (let i = fxObjs.length - 1; i >= 0; i--) {
        const f = fxObjs[i]; f.t += dt;
        const k = Math.min(1, f.t / f.dur);
        if (f.kind === 'ring') {
          f.m.scale.setScalar(1 + k * f.maxR);
          f.m.material.opacity = (1 - k) * 0.95;
        } else {
          f.m.rotation.y += dt * 3.5;
          f.m.material.opacity = (1 - k) * 0.45;
        }
        if (f.t >= f.dur) { scene.remove(f.m); f.m.geometry.dispose(); f.m.material.dispose(); fxObjs.splice(i, 1); }
      }
      // 무지개 다리 & 젤리 트램펄린
      const curW = (typeof SPACE !== 'undefined' && SPACE.mode && XW[SPACE.mode]) || world;
      for (let i = bridges.length - 1; i >= 0; i--) {
        const b = bridges[i]; b.life -= dt;
        if (b.w !== curW || b.life <= 0) { scene.remove(b.m); const idx = b.list.indexOf(b.roof); if (idx >= 0) b.list.splice(idx, 1); bridges.splice(i, 1); }
      }
      for (let i = jellies.length - 1; i >= 0; i--) {
        const j = jellies[i]; j.life -= dt; if (j.cd > 0) j.cd -= dt;
        j.m.scale.y = 1 + Math.sin(performance.now() * 0.008 + i) * 0.1;
        if (j.life <= 0) { scene.remove(j.m); jellies.splice(i, 1); continue; }
        if (j.cd <= 0 && typeof P !== 'undefined' && Math.hypot(P.pos.x - j.x, P.pos.z - j.z) < 1.9 && Math.abs(P.pos.y - j.y) < 1.5) {
          j.cd = 0.45; P.vel.y = 24; P.onGround = false; Snd.boing();
          spawnShockRing(j.x, j.y + 0.4, j.z, 0xffd23f, 6, 0.5);
          PS.burst(j.x, j.y + 0.6, j.z, 30, ['#ff6fae', '#ffd23f', '#ffffff'], 5);
        }
      }
    };
  }
})();

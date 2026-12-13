'use strict';
// ===== 추가 히어로 7종: 풀바디 슈트 변신 + 화려한 3D 스킬 이펙트 =====
(() => {
  if (typeof HEROES === 'undefined') return;

  Object.assign(HEROES, {
    flame:   { icon: '🔥', name: '불꽃맨',   power: '불꽃 대시로 10~20m를 슝 날아가요',     pow: ['🔥', '불꽃 대시'] },
    magnet:  { icon: '🧲', name: '자석맨',   power: '앞에 있는 사람과 자동차를 쭉 끌어당겨요', pow: ['🧲', '자석 빔'] },
    rainbow: { icon: '🌈', name: '무지개맨', power: '거대하고 둥근 무지개 다리를 만들어요',     pow: ['🌈', '무지개 다리'] },
    dino:    { icon: '🦖', name: '공룡맨',   power: '크아앙! 포효하면 사람들이 도망가요',     pow: ['🦖', '공룡 포효'] },
    time:    { icon: '⏱️', name: '시간맨',   power: '세상을 느리게 만들고 나만 빨라져요',     pow: ['⏱️', '시간 정지'] },
    alien:   { icon: '🛸', name: '외계인맨', power: 'UFO를 타고 하늘을 날아다녀요',          pow: ['🛸', '반중력 빔'] },
    candy:   { icon: '🍭', name: '사탕맨',   power: '밟으면 하늘 높이 튀어 오르는 젤리!',     pow: ['🍭', '젤리 점프'] },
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
    flame:   { outfit: 'sporty',  shirt: '#ff3b1f', shirt2: '#ffd23f', pattern: 'stripe', print: 'star',    bottom: 'pants', pants: '#c81d25', shoeType: 'boots',   shoes: '#ffd23f', acc: 'none', glasses: 'none' },
    magnet:  { outfit: 'sporty',  shirt: '#e8384f', shirt2: '#3d9bff', pattern: 'stripe', print: 'star',    bottom: 'pants', pants: '#2c3e50', shoeType: 'boots',   shoes: '#3d9bff', acc: 'none', glasses: 'none' },
    rainbow: { outfit: 'longtee', shirt: '#ffffff', shirt2: '#ff6fae', pattern: 'stripe', print: 'rainbow', bottom: 'pants', pants: '#72efdd', shoeType: 'sneaker', shoes: '#ffd23f', acc: 'none', glasses: 'none' },
    dino:    { outfit: 'hoodie',  shirt: '#2ec44d', shirt2: '#ffd23f', pattern: 'camo',   print: 'dino',    bottom: 'pants', pants: '#239b3c', shoeType: 'boots',   shoes: '#ffd23f', acc: 'none', glasses: 'none' },
    time:    { outfit: 'jacket',  shirt: '#1d2d50', shirt2: '#ffd23f', pattern: 'star',   print: 'star',    bottom: 'pants', pants: '#133b5c', shoeType: 'boots',   shoes: '#ffd23f', acc: 'none', glasses: 'none' },
    alien:   { outfit: 'sporty',  shirt: '#00d4aa', shirt2: '#7b2cbf', pattern: 'dots',   print: 'rocket',  bottom: 'pants', pants: '#5a189a', shoeType: 'boots',   shoes: '#7dff9a', acc: 'none', glasses: 'none', skin: '#7dff9a', eyeColor: '#111111', eyes: 'big' },
    candy:   { outfit: 'sweater', shirt: '#ff6fae', shirt2: '#72efdd', pattern: 'dots',   print: 'heart',   bottom: 'pants', pants: '#ff9ebb', shoeType: 'sneaker', shoes: '#ffffff', acc: 'none', glasses: 'none' },
  };

  if (typeof heroLookFor === 'function') {
    const _hlf = heroLookFor;
    heroLookFor = function (type, a) {
      if (HERO3_LOOKS[type]) return Object.assign({}, a, HERO3_LOOKS[type]);
      return _hlf(type, a);
    };
  }

  // ---------- 2. 입체 슈트 파츠 + UFO 우주선 ----------
  function addHero3Suit(p, t, force) {
    if (!p || !p.b) return;
    const old = p.g.getObjectByName('hero3Suit');
    if (old) old.parent.remove(old);
    if ((!force && !P.hero) || !HERO3_LOOKS[t]) return;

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
      // 실제 3D UFO 비행접시 장착!
      const ufoG = new THREE.Group();
      ufoG.name = 'h3Ufo';
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.85, 0.38, 24), new THREE.MeshStandardMaterial({ color: 0x9aa7ba, metalness: 0.75, roughness: 0.25 }));
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.09, 8, 28), new THREE.MeshBasicMaterial({ color: 0x00f5d4 }));
      rim.rotation.x = Math.PI / 2;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), new THREE.MeshStandardMaterial({ color: 0x7dff9a, transparent: true, opacity: 0.32, roughness: 0.1 }));
      dome.position.y = 0.18;
      const underGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 0.14, 18), am);
      underGlow.position.y = -0.22;
      ufoG.add(disc, rim, dome, underGlow);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? 0x7dff9a : 0xff6fae }));
        bulb.position.set(Math.cos(a) * 1.68, 0.05, Math.sin(a) * 1.68);
        ufoG.add(bulb);
      }
      ufoG.position.y = 0.45;
      sg.add(ufoG);
    } else if (t === 'candy') {
      add(G.ball, mat('#ff6fae'), p.head, 0, 0.48, 0, 0.28, 0.28, 0.12);
      add(G.ball, mat('#72efdd'), p.head, 0, 0.48, 0.05, 0.14, 0.14, 0.08);
      add(G.cyl, mat('#ffffff'), p.head, 0, 0.34, 0, 0.04, 0.18, 0.04);
      add(PG.cape, mat('#72efdd', { side: THREE.DoubleSide }), p.b, 0, 0.36, -0.26, 1, 1, 1, -0.2);
    }
    p.g.add(sg);
  }
  window.__addHero3Suit = addHero3Suit;

  if (typeof setSuit === 'function') {
    const _ss = setSuit;
    setSuit = function (on) {
      _ss(on);
      if (P && P.person) addHero3Suit(P.person, typeof heroType === 'function' ? heroType() : '');
    };
  }

  // ---------- 3. 스킬 상태 & 이펙트 헬퍼 ----------
  const fxObjs = [];
  function spawnShockRing(x, y, z, col, maxR = 14, dur = 0.75) {
    const m = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.12, 8, 28),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.95 })
    );
    m.rotation.x = Math.PI / 2; m.position.set(x, y, z);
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
  function spawnForwardBeam(x, y, z, heading, col, len = 22) {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 1.05, len, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })
    );
    m.rotation.x = Math.PI / 2;
    const grp = new THREE.Group();
    m.position.z = len / 2 + 0.8;
    grp.add(m);
    grp.position.set(x, y, z);
    grp.rotation.y = heading;
    scene.add(grp);
    fxObjs.push({ m: grp, mat: m.material, t: 0, dur: 0.55, kind: 'fbeam' });
  }

  const bridges = [];
  const jellies = [];
  const pulls = [];
  const panics = [];
  let timeSlowT = 0;
  let flameDash = null;

  // 3번: 무지개맨 - 10배 긴(약 28m) 둥글고 거대한 무지개 아치 다리!
  function spawnRainbowAt(baseX, baseY, baseZ, heading, silent) {
    const xw = SPACE.mode && XW[SPACE.mode];
    if (INT.active || (SPACE.mode && !xw)) { if (!silent) say(P, '여기는 다리가 안 만들어져요 🌈', 1.4); return false; }
    const here = xw || world;
    const fx = Math.sin(heading), fz = Math.cos(heading);
    const cols = [0xff595e, 0xff924c, 0xffca3a, 0x8ac926, 0x1982c4, 0x9b5de5];
    const segs = 14, totalLen = 28, segLen = totalLen / segs, archH = 6.5;
    const grp = new THREE.Group();
    const roofs = [];

    for (let s = 0; s < segs; s++) {
      const t0 = s / segs, t1 = (s + 1) / segs, tm = (t0 + t1) / 2;
      const dist = 1.6 + tm * totalLen;
      const yOff = Math.sin(tm * Math.PI) * archH;
      const slope = Math.atan2(Math.cos(tm * Math.PI) * archH * Math.PI / totalLen, 1);
      const sx = baseX + fx * dist, sz = baseZ + fz * dist, sy = baseY + yOff;

      const segG = new THREE.Group();
      cols.forEach((c, idx) => {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.35, segLen * 1.15),
          new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.92 })
        );
        strip.position.x = (idx - 2.5) * 0.55;
        segG.add(strip);
      });
      segG.position.set(sx, sy - 0.16, sz);
      segG.rotation.order = 'YXZ';
      segG.rotation.y = heading;
      segG.rotation.x = -slope;
      grp.add(segG);

      const roof = xw
        ? { x: sx, z: sz, top: sy, r: 2.0, cloud: true }
        : { x0: sx - 1.8, x1: sx + 1.8, z0: sz - 1.8, z1: sz + 1.8, roofY: sy, cloud: true };
      const list = xw ? (xw.plats || (xw.plats = [])) : world.roofs;
      list.push(roof);
      roofs.push({ roof, list });
    }

    scene.add(grp);
    bridges.push({ m: grp, roofs, life: 45, w: here });
    if (bridges.length > 6) {
      const o = bridges.shift();
      scene.remove(o.m);
      for (const r of o.roofs) { const idx = r.list.indexOf(r.roof); if (idx >= 0) r.list.splice(idx, 1); }
    }
    Snd.pop(); Snd.ding();
    spawnShockRing(baseX + fx * 3, baseY + 0.3, baseZ + fz * 3, 0xffd23f, 8, 0.6);
    PS.burst(baseX + fx * 6, baseY + 2, baseZ + fz * 6, 45, ['#ff595e', '#ffca3a', '#1982c4', '#ffffff'], 6);
    if (!silent) say(P, '거대한 둥근 무지개 다리 완성! 🌈', 1.5);
    return true;
  }
  function spawnGiantRainbow() {
    if (spawnRainbowAt(P.pos.x, P.pos.y, P.pos.z, P.heading, false) && typeof netSend === 'function' && typeof myPlace === 'function') {
      netSend({ t: 'hfx', k: 'rainbow', x: P.pos.x, y: P.pos.y, z: P.pos.z, h: P.heading, w: myPlace() });
    }
  }

  // 6번: 사탕맨 - 밟으면 정말 높이(약 50m) 튀어 오르는 젤리 트램펄린!
  function spawnCandyAt(x, y, z, col, silent) {
    const grp = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.9, 2.2, 0.65, 22),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.18, emissive: col, emissiveIntensity: 0.35 })
    );
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.85, 0.16, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.28;
    grp.add(base, ring);
    grp.position.set(x, y + 0.32, z);
    scene.add(grp);
    jellies.push({ m: grp, x, y, z, life: 45, cd: 0 });
    if (jellies.length > 8) scene.remove(jellies.shift().m);
    Snd.boing();
    spawnShockRing(x, y + 0.35, z, col, 7, 0.55);
    PS.burst(x, y + 0.6, z, 40, ['#ff6fae', '#ffd23f', '#72efdd', '#ffffff'], 6);
    if (!silent) say(P, '초강력 젤리 트램펄린! 밟아 봐요! 🍭', 1.4);
  }
  function spawnCandyJelly() {
    if (INT.active) { say(P, '집 밖에서 써 봐요! 🍭', 1.3); return; }
    const x = P.pos.x + Math.sin(P.heading) * 2.0, z = P.pos.z + Math.cos(P.heading) * 2.0;
    const y = groundAt(x, z, P.pos.y + 1);
    const col = pick([0xff6fae, 0x5be7ff, 0xffd23f, 0x7dff9a]);
    spawnCandyAt(x, y, z, col, false);
    if (typeof netSend === 'function' && typeof myPlace === 'function') {
      netSend({ t: 'hfx', k: 'candy', x, y, z, col, w: myPlace() });
    }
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
        // 1번: 10~20m(약 16.5m) 앞으로 쭉 튀어나감!
        flameDash = { t: 0.38, vx: fx * 44, vz: fz * 44 };
        P.vel.y = Math.max(P.vel.y, 4); P.onGround = false;
        Snd.hero();
        if (window.__camShake) window.__camShake(0.32, 0.24);
        spawnShockRing(P.pos.x, P.pos.y + 0.4, P.pos.z, 0xff5a1f, 10, 0.6);
        spawnShockRing(P.pos.x, P.pos.y + 1.0, P.pos.z, 0xffd23f, 7, 0.5);
        PS.burst(P.pos.x, P.pos.y + 0.9, P.pos.z, 65, ['#ff3b1f', '#ffd23f', '#ff9f43', '#ffffff'], 8);
        say(P, '초강력 불꽃 대시!! 🔥', 1.3);
      } else if (t === 'magnet') {
        // 2번: 앞으로 22m 자석 빔을 쭉 쏴서 조준한 사람/자동차 끌어오기!
        const fx = Math.sin(P.heading), fz = Math.cos(P.heading);
        Snd.ding();
        spawnForwardBeam(P.pos.x, P.pos.y + 1.1, P.pos.z, P.heading, 0x3d9bff, 22);
        spawnForwardBeam(P.pos.x, P.pos.y + 1.1, P.pos.z, P.heading, 0xe8384f, 14);
        let cnt = 0;
        const tx = P.pos.x + fx * 3.0, tz = P.pos.z + fz * 3.0;
        if (world && !SPACE.mode && !INT.active) {
          for (const ped of world.peds) {
            const dx = ped.pos.x - P.pos.x, dz = ped.pos.z - P.pos.z, d = Math.hypot(dx, dz);
            if (d > 2 && d < 24 && (dx * fx + dz * fz) / d > 0.72) {
              pulls.push({ obj: ped, isCar: false, tx, tz, t: 0.55 });
              say(ped, '으악 자석에 끌려간다! 🧲', 1.6);
              cnt++;
            }
          }
          for (const car of world.cars) {
            const dx = car.pos.x - P.pos.x, dz = car.pos.z - P.pos.z, d = Math.hypot(dx, dz);
            if (d > 2.5 && d < 24 && (dx * fx + dz * fz) / d > 0.72) {
              pulls.push({ obj: car, isCar: true, tx: tx + fx * 2, tz: tz + fz * 2, t: 0.6 });
              cnt++;
            }
          }
        }
        if (typeof KO !== 'undefined' && Array.isArray(KO.cards)) {
          for (const c of KO.cards) {
            const dx = c.x - P.pos.x, dz = c.z - P.pos.z, d = Math.hypot(dx, dz);
            if (d < 24 && (d < 2 || (dx * fx + dz * fz) / d > 0.7)) { c.x = P.pos.x; c.z = P.pos.z; cnt++; }
          }
        }
        say(P, cnt ? `자석 빔 명중! ${cnt}개 끌어왔어요 🧲` : '자석 빔 발사! 앞의 사람·차를 겨눠요 🧲', 1.5);
      } else if (t === 'rainbow') {
        spawnGiantRainbow();
      } else if (t === 'dino') {
        // 4번: 공룡 포효 시 주변 사람들이 놀라 도망감!
        Snd.moo(); Snd.bump();
        if (window.__camShake) window.__camShake(0.6, 0.45);
        spawnShockRing(P.pos.x, P.pos.y + 0.3, P.pos.z, 0x34c759, 20, 0.85);
        spawnShockRing(P.pos.x, P.pos.y + 1.2, P.pos.z, 0xffd23f, 14, 0.7);
        PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 75, ['#34c759', '#ffd23f', '#ffffff'], 10);
        say(P, '크아아아앙!! 🦖', 1.5);
        if (world && !SPACE.mode && !INT.active) {
          for (const ped of world.peds) {
            const dx = ped.pos.x - P.pos.x, dz = ped.pos.z - P.pos.z, d = Math.hypot(dx, dz);
            if (d < 28 && d > 0.1) {
              panics.push({ ped, vx: (dx / d) * 9.5, vz: (dz / d) * 9.5, t: 2.6 });
              say(ped, pick(['으악 공룡이다! 도망쳐!! 🦖', '살려줘요!! 🏃', '깜짝이야!! 😲']), 2.0);
            }
          }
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
        spawnBeamDome(P.pos.x, Math.max(0, P.pos.y - 10), P.pos.z, 0x7dff9a, 5.5, 16, 1.6);
        spawnShockRing(P.pos.x, P.pos.y + 0.4, P.pos.z, 0x00f5d4, 14, 0.75);
        PS.burst(P.pos.x, P.pos.y + 1.0, P.pos.z, 60, ['#7dff9a', '#00f5d4', '#ffffff'], 8);
        if (world && !SPACE.mode && !INT.active) {
          for (const ped of world.peds) if (ped.pos.distanceTo(P.pos) < 18) say(ped, '우와 UFO다!! 🛸', 1.8);
        }
        say(P, 'UFO 반중력 광선!! 🛸', 1.4);
      } else if (t === 'candy') {
        spawnCandyJelly();
      } else {
        _hp();
      }
      if (t !== 'rainbow' && t !== 'candy' && typeof netSend === 'function' && typeof myPlace === 'function') {
        netSend({ t: 'hfx', k: t, x: P.pos.x, y: P.pos.y, z: P.pos.z, h: P.heading, w: myPlace() });
      }
    };
  }

  // 상대방 히어로 스킬 & 이펙트 동기화 수신
  window.__onRemoteHeroFx = function (d) {
    if (!d) return;
    if (d.k === 'rainbow') spawnRainbowAt(d.x, d.y, d.z, d.h || 0, true);
    else if (d.k === 'candy') spawnCandyAt(d.x, d.y, d.z, d.col || 0xff6fae, true);
    else if (d.k === 'flame') {
      spawnShockRing(d.x, d.y + 0.4, d.z, 0xff5a1f, 10, 0.6);
      PS.burst(d.x, d.y + 0.9, d.z, 45, ['#ff3b1f', '#ffd23f', '#ffffff'], 7);
    } else if (d.k === 'magnet') {
      spawnForwardBeam(d.x, d.y + 1.1, d.z, d.h || 0, 0x3d9bff, 22);
      spawnForwardBeam(d.x, d.y + 1.1, d.z, d.h || 0, 0xe8384f, 14);
    } else if (d.k === 'dino') {
      spawnShockRing(d.x, d.y + 0.3, d.z, 0x34c759, 20, 0.85);
      PS.burst(d.x, d.y + 1, d.z, 50, ['#34c759', '#ffd23f', '#ffffff'], 8);
    } else if (d.k === 'time') {
      spawnBeamDome(d.x, d.y, d.z, 0x5be7ff, 7, 10, 1.4);
      spawnShockRing(d.x, d.y + 0.5, d.z, 0xffd23f, 16, 0.85);
    } else if (d.k === 'alien') {
      spawnBeamDome(d.x, Math.max(0, d.y - 10), d.z, 0x7dff9a, 5.5, 16, 1.6);
      spawnShockRing(d.x, d.y + 0.4, d.z, 0x00f5d4, 14, 0.75);
    } else {
      PS.burst(d.x, d.y + 1.2, d.z, 45, ['#ffd23f', '#5be7ff', '#ff6fae', '#ffffff'], 7);
    }
  };

  // ---------- 5. 매 프레임 업데이트 ----------
  if (typeof heroTick === 'function') {
    const _ht3 = heroTick;
    heroTick = function (dt) {
      _ht3(dt);
      const t = P.hero && typeof heroType === 'function' ? heroType() : '';

      // 회전 오라 & UFO 비행 자세 보정
      if (P.person && P.person.g) {
        const sp = P.person.g.getObjectByName('h3Spin');
        if (sp) sp.rotation.z += dt * 3.5;
        const ufo = P.person.g.getObjectByName('h3Ufo');
        if (ufo) {
          ufo.rotation.y += dt * 2.5;
          if (P.mode === 'fly' && t === 'alien') { P.person.b.rotation.x = 0; pose(P.person, 'sit'); }
        }
      }

      // 1번: 불꽃맨 실제 전진 대시 (10~20m)
      if (flameDash && flameDash.t > 0) {
        flameDash.t -= dt;
        P.pos.x += flameDash.vx * dt;
        P.pos.z += flameDash.vz * dt;
        if (typeof pushOutBuildings === 'function') pushOutBuildings(P.pos, 0.4, P.pos.y);
        for (let k = 0; k < 4; k++) PS.emit(P.pos.x + rand(-0.4, 0.4), P.pos.y + rand(0.2, 1.4), P.pos.z + rand(-0.4, 0.4), rand(-2, 2), rand(2, 5), rand(-2, 2), 0.7, pick(['#ff3b1f', '#ffd23f', '#ffffff']));
        if (flameDash.t <= 0) flameDash = null;
      }

      if (t === 'flame' && P.moving > 0.2 && Math.random() < dt * 16) {
        PS.emit(P.pos.x, P.pos.y + 0.25, P.pos.z, 0, 1.8, 0, 0.5, pick(['#ff4f2b', '#ffd23f']));
      }
      if (t === 'rainbow' && P.moving > 0.2 && Math.random() < dt * 18) {
        PS.emit(P.pos.x, P.pos.y + 0.35, P.pos.z, 0, 1.2, 0, 0.55, pick(['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#9b5de5']));
      }
      if (timeSlowT > 0) {
        timeSlowT = Math.max(0, timeSlowT - dt);
        if (world && Array.isArray(world.cars)) for (const c of world.cars) if (c.v) c.v *= 0.92;
      }

      // 2번: 자석맨 끌어당기기 처리
      for (let i = pulls.length - 1; i >= 0; i--) {
        const p = pulls[i]; p.t -= dt;
        p.obj.pos.x = damp(p.obj.pos.x, p.tx, 7, dt);
        p.obj.pos.z = damp(p.obj.pos.z, p.tz, 7, dt);
        if (p.isCar) p.obj.v = 0;
        PS.emit(p.obj.pos.x, p.obj.pos.y + 1, p.obj.pos.z, 0, 1, 0, 0.4, pick(['#3d9bff', '#e8384f']));
        if (p.t <= 0) pulls.splice(i, 1);
      }

      // 4번: 공룡맨 포효에 놀라 도망가는 사람들
      for (let i = panics.length - 1; i >= 0; i--) {
        const pn = panics[i]; pn.t -= dt;
        pn.ped.pos.x += pn.vx * dt;
        pn.ped.pos.z += pn.vz * dt;
        pn.ped.heading = Math.atan2(pn.vx, pn.vz);
        if (typeof pushOutBuildings === 'function') pushOutBuildings(pn.ped.pos, 0.35, pn.ped.pos.y);
        if (pn.ped.person) pose(pn.ped.person, 'run', 1, performance.now() / 1000);
        if (pn.t <= 0) panics.splice(i, 1);
      }

      // 3D 충격파/빔 애니메이션
      for (let i = fxObjs.length - 1; i >= 0; i--) {
        const f = fxObjs[i]; f.t += dt;
        const k = Math.min(1, f.t / f.dur);
        if (f.kind === 'ring') {
          f.m.scale.setScalar(1 + k * f.maxR);
          f.m.material.opacity = (1 - k) * 0.95;
        } else if (f.kind === 'fbeam') {
          if (f.mat) f.mat.opacity = (1 - k) * 0.55;
        } else {
          f.m.rotation.y += dt * 3.5;
          f.m.material.opacity = (1 - k) * 0.45;
        }
        if (f.t >= f.dur) {
          scene.remove(f.m);
          if (f.m.geometry) f.m.geometry.dispose();
          if (f.m.material) f.m.material.dispose();
          fxObjs.splice(i, 1);
        }
      }

      // 무지개 다리 수명 & 사탕맨 초고점프(48m/s!)
      const curW = (typeof SPACE !== 'undefined' && SPACE.mode && XW[SPACE.mode]) || world;
      for (let i = bridges.length - 1; i >= 0; i--) {
        const b = bridges[i]; b.life -= dt;
        if (b.w !== curW || b.life <= 0) {
          scene.remove(b.m);
          for (const r of b.roofs) { const idx = r.list.indexOf(r.roof); if (idx >= 0) r.list.splice(idx, 1); }
          bridges.splice(i, 1);
        }
      }
      for (let i = jellies.length - 1; i >= 0; i--) {
        const j = jellies[i]; j.life -= dt; if (j.cd > 0) j.cd -= dt;
        j.m.scale.y = 1 + Math.sin(performance.now() * 0.008 + i) * 0.1;
        if (j.life <= 0) { scene.remove(j.m); jellies.splice(i, 1); continue; }
        if (j.cd <= 0 && typeof P !== 'undefined' && Math.hypot(P.pos.x - j.x, P.pos.z - j.z) < 2.1 && Math.abs(P.pos.y - j.y) < 1.6) {
          j.cd = 0.5; P.vel.y = 48; P.onGround = false; Snd.boing(); Snd.hero();
          spawnShockRing(j.x, j.y + 0.4, j.z, 0xffd23f, 9, 0.6);
          PS.burst(j.x, j.y + 0.6, j.z, 45, ['#ff6fae', '#ffd23f', '#72efdd', '#ffffff'], 7);
        }
      }
    };
  }
})();

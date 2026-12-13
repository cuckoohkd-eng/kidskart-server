'use strict';
// ===== 추가 히어로 7종: 🔥 불꽃맨 · 🧲 자석맨 · 🌈 무지개맨 · 🦖 공룡맨 · ⏱️ 시간맨 · 🛸 외계인맨 · 🍭 사탕맨 =====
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

  // 기존 save.heroOf 복원 재적용 (새 히어로 키도 기억하도록)
  if (typeof allAvatars === 'function' && save && save.heroOf) {
    const a = allAvatars();
    for (const k in save.heroOf) {
      const av = a[k | 0];
      if (av && HEROES[save.heroOf[k]]) av.hero = save.heroOf[k];
    }
  }

  // ---------- 히어로 슈트(외형) 꾸미기 ----------
  function addHero3Suit(p, t) {
    if (!p || !p.b) return;
    const old = p.g.getObjectByName('hero3Suit');
    if (old) old.parent.remove(old);
    if (!P.hero || !['flame', 'magnet', 'rainbow', 'dino', 'time', 'alien', 'candy'].includes(t)) return;

    const sg = new THREE.Group();
    sg.name = 'hero3Suit';
    const add = (geo, m, par, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => {
      const me = new THREE.Mesh(geo, m);
      me.position.set(x, y, z); me.scale.set(sx, sy, sz); me.rotation.set(rx, ry, rz);
      par.add(me); return me;
    };

    if (t === 'flame') {
      const fm = new THREE.MeshBasicMaterial({ color: 0xff6b2b });
      const ym = new THREE.MeshBasicMaterial({ color: 0xffd23f });
      for (let i = 0; i < 5; i++) add(G.cone, i % 2 ? ym : fm, p.head, (i - 2) * 0.1, 0.38 + (i === 2 ? 0.08 : 0), 0, 0.1, 0.28, 0.1);
      add(PG.cape, mat('#ff4f2b', { side: THREE.DoubleSide }), p.b, 0, 0.36, -0.26, 1, 1, 1, -0.2);
      const lt = new THREE.PointLight(0xff8833, 2.2, 16); lt.position.set(0, 1.4, 0.3); sg.add(lt);
    } else if (t === 'magnet') {
      const rm = mat('#e8384f'), bm = mat('#3d9bff');
      add(G.box, rm, p.head, -0.14, 0.44, 0, 0.08, 0.22, 0.08);
      add(G.box, bm, p.head, 0.14, 0.44, 0, 0.08, 0.22, 0.08);
      add(G.box, mat('#dfe6e9'), p.head, 0, 0.34, 0, 0.36, 0.07, 0.08);
    } else if (t === 'rainbow') {
      const cols = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x9b5de5];
      cols.forEach((c, i) => add(G.ball, new THREE.MeshBasicMaterial({ color: c }), p.head, (i - 2) * 0.12, 0.38 + Math.sin(i * 0.8) * 0.05, 0, 0.11, 0.11, 0.11));
      add(PG.cape, mat('#ff8fc8', { side: THREE.DoubleSide }), p.b, 0, 0.36, -0.26, 1, 1, 1, -0.2);
    } else if (t === 'dino') {
      const gm = mat('#34c759'), ym = mat('#ffd23f');
      for (let i = 0; i < 4; i++) add(G.cone, ym, p.head, 0, 0.38 - i * 0.06, -0.18 - i * 0.08, 0.12, 0.22, 0.12, -0.6 - i * 0.2);
      add(G.cone, gm, p.b, 0, -0.35, -0.45, 0.22, 0.75, 0.22, -1.1);
    } else if (t === 'time') {
      const cm = new THREE.MeshBasicMaterial({ color: 0x5be7ff });
      add(new THREE.TorusGeometry(0.36, 0.035, 8, 24), mat('#ffd23f', { metalness: 0.6 }), p.head, 0, 0.42, 0, 1, 1, 1, Math.PI / 2);
      add(G.box, cm, p.head, 0, 0.05, 0.33, 0.42, 0.12, 0.04);
    } else if (t === 'alien') {
      const am = new THREE.MeshBasicMaterial({ color: 0x7dff9a });
      for (const s of [-1, 1]) {
        add(G.cyl, mat('#2ec4b6'), p.head, s * 0.14, 0.4, 0, 0.03, 0.22, 0.03, 0, 0, -s * 0.3);
        add(G.ball, am, p.head, s * 0.2, 0.52, 0, 0.1, 0.1, 0.1);
      }
      add(new THREE.TorusGeometry(0.65, 0.05, 8, 24), am, sg, 0, 0.85, 0, 1, 1, 1, Math.PI / 2);
    } else if (t === 'candy') {
      add(G.ball, mat('#ff6fae'), p.head, 0, 0.46, 0, 0.24, 0.24, 0.12);
      add(G.cyl, mat('#ffffff'), p.head, 0, 0.32, 0, 0.04, 0.16, 0.04);
      add(PG.cape, mat('#a8edea', { side: THREE.DoubleSide }), p.b, 0, 0.36, -0.26, 1, 1, 1, -0.2);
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

  // ---------- 특수 오브젝트 (무지개 다리, 젤리 트램펄린, 시간 슬로우) ----------
  const bridges = [];
  const jellies = [];
  let timeSlowT = 0;

  function clearExtras() {
    for (const b of bridges) { scene.remove(b.m); const i = b.list.indexOf(b.roof); if (i >= 0) b.list.splice(i, 1); }
    bridges.length = 0;
    for (const j of jellies) scene.remove(j.m);
    jellies.length = 0;
  }

  function spawnRainbowBridge() {
    const xw = SPACE.mode && XW[SPACE.mode];
    if (INT.active || (SPACE.mode && !xw)) { say(P, '여기선 다리가 안 만들어져요 🌈', 1.4); return; }
    const here = xw || world;
    const fx = Math.sin(P.heading), fz = Math.cos(P.heading);
    const cols = [0xff595e, 0xff924c, 0xffca3a, 0x8ac926, 0x1982c4, 0x9b5de5];
    const x = P.pos.x + fx * 2.4, z = P.pos.z + fz * 2.4, top = P.pos.y + 0.15;
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.32, 2.6),
      new THREE.MeshBasicMaterial({ color: cols[bridges.length % cols.length], transparent: true, opacity: 0.9 })
    );
    m.position.set(x, top - 0.16, z);
    m.rotation.y = P.heading;
    scene.add(m);
    const roof = xw ? { x, z, top, r: 1.6, cloud: true } : { x0: x - 1.35, x1: x + 1.35, z0: z - 1.35, z1: z + 1.35, roofY: top, cloud: true };
    const list = xw ? (xw.plats || (xw.plats = [])) : world.roofs;
    list.push(roof);
    bridges.push({ m, roof, list, life: 35, w: here });
    if (bridges.length > 18) { const o = bridges.shift(); scene.remove(o.m); const idx = o.list.indexOf(o.roof); if (idx >= 0) o.list.splice(idx, 1); }
    Snd.pop();
    PS.burst(x, top, z, 22, ['#ff595e', '#ffca3a', '#1982c4', '#ffffff'], 3);
    say(P, '무지개 다리 완성! 🌈', 1.2);
  }

  function spawnCandyJelly() {
    if (INT.active) { say(P, '집 밖에서 써 봐요! 🍭', 1.3); return; }
    const x = P.pos.x + Math.sin(P.heading) * 1.8, z = P.pos.z + Math.cos(P.heading) * 1.8;
    const y = groundAt(x, z, P.pos.y + 1);
    const col = pick([0xff6fae, 0x5be7ff, 0xffd23f, 0x7dff9a]);
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.7, 0.55, 18),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.25, emissive: col, emissiveIntensity: 0.25 })
    );
    m.position.set(x, y + 0.28, z);
    scene.add(m);
    jellies.push({ m, x, y, z, life: 40, cd: 0 });
    if (jellies.length > 8) scene.remove(jellies.shift().m);
    Snd.boing();
    PS.burst(x, y + 0.5, z, 26, ['#ff6fae', '#ffd23f', '#ffffff'], 4);
    say(P, '통통 젤리 트램펄린! 🍭', 1.3);
  }

  // ---------- heroPower 확장 ----------
  if (typeof heroPower === 'function') {
    const _hp = heroPower;
    heroPower = function () {
      const t = typeof heroType === 'function' ? heroType() : '';
      if (!P.hero || !HEROES[t] || !HEROES[t].pow || blocked()) return;
      if (t === 'flame') {
        if (P.mode !== 'walk') return;
        const fx = Math.sin(P.heading), fz = Math.cos(P.heading);
        P.vel.x = fx * 24; P.vel.z = fz * 24; P.vel.y = Math.max(P.vel.y, 5); P.onGround = false;
        Snd.hero(); PS.burst(P.pos.x, P.pos.y + 0.8, P.pos.z, 45, ['#ff4f2b', '#ffd23f', '#ff9f43'], 6);
        say(P, '불꽃 대시!! 🔥', 1.2);
      } else if (t === 'magnet') {
        Snd.ding();
        PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 40, ['#ff4f6d', '#3d9bff', '#ffd23f'], 6);
        let got = 0;
        if (typeof KO !== 'undefined' && Array.isArray(KO.cards)) {
          for (const c of KO.cards) {
            if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 22) { c.x = P.pos.x; c.z = P.pos.z; got++; }
          }
        }
        save.stars = (save.stars | 0) + 1; store();
        if (typeof renderMission === 'function') renderMission();
        say(P, got ? `자석 빔으로 카드 ${got}개 & ⭐+1!` : '슈웅~ 자석 빔! ⭐+1 🧲', 1.5);
      } else if (t === 'rainbow') {
        spawnRainbowBridge();
      } else if (t === 'dino') {
        Snd.moo(); Snd.bump();
        if (window.__camShake) window.__camShake(0.45, 0.35);
        PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 55, ['#34c759', '#ffd23f', '#ffffff'], 8);
        say(P, '크아아앙!! 🦖', 1.5);
        if (world && !SPACE.mode && !INT.active) {
          for (const ped of world.peds) if (ped.pos.distanceTo(P.pos) < 22) say(ped, pick(['으악 공룡이다! 🦖', '깜짝이야!! 😲']), 1.8);
        }
      } else if (t === 'time') {
        timeSlowT = 5.0;
        Snd.tone(880, 0.35, 'sine', 0.14, 330);
        PS.burst(P.pos.x, P.pos.y + 1.2, P.pos.z, 40, ['#5be7ff', '#ffd23f', '#ffffff'], 5);
        say(P, '시간 슬로우 모션! ⏱️', 1.6);
      } else if (t === 'alien') {
        Snd.tone(420, 0.5, 'sine', 0.14, 960);
        PS.burst(P.pos.x, P.pos.y + 1.5, P.pos.z, 45, ['#7dff9a', '#00f5d4', '#ffffff'], 6);
        P.vel.y = 14; P.onGround = false;
        if (world && !SPACE.mode && !INT.active) {
          for (const ped of world.peds) if (ped.pos.distanceTo(P.pos) < 16) say(ped, '우와 몸이 둥실 떠요! 🛸', 1.8);
        }
        say(P, '반중력 UFO 빔!! 🛸', 1.4);
      } else if (t === 'candy') {
        spawnCandyJelly();
      } else {
        _hp();
      }
    };
  }

  // ---------- 매 프레임 업데이트 ----------
  if (typeof heroTick === 'function') {
    const _ht3 = heroTick;
    heroTick = function (dt) {
      _ht3(dt);
      const t = P.hero && typeof heroType === 'function' ? heroType() : '';
      if (t === 'flame' && P.moving > 0.2 && Math.random() < dt * 16) {
        PS.emit(P.pos.x, P.pos.y + 0.25, P.pos.z, 0, 1.5, 0, 0.5, pick(['#ff4f2b', '#ffd23f']));
      }
      if (t === 'alien' && P.mode === 'walk' && !P.onGround && P.vel.y < -2.4) P.vel.y = -2.4;
      if (timeSlowT > 0) {
        timeSlowT = Math.max(0, timeSlowT - dt);
        if (world && Array.isArray(world.cars)) for (const c of world.cars) if (c.v) c.v *= 0.92;
      }
      // 다리 수명 & 젤리 트램펄린 점프
      const curW = (typeof SPACE !== 'undefined' && SPACE.mode && XW[SPACE.mode]) || world;
      for (let i = bridges.length - 1; i >= 0; i--) {
        const b = bridges[i]; b.life -= dt;
        if (b.w !== curW || b.life <= 0) { scene.remove(b.m); const idx = b.list.indexOf(b.roof); if (idx >= 0) b.list.splice(idx, 1); bridges.splice(i, 1); }
      }
      for (let i = jellies.length - 1; i >= 0; i--) {
        const j = jellies[i]; j.life -= dt; if (j.cd > 0) j.cd -= dt;
        j.m.scale.y = 1 + Math.sin(performance.now() * 0.008 + i) * 0.1;
        if (j.life <= 0) { scene.remove(j.m); jellies.splice(i, 1); continue; }
        if (j.cd <= 0 && typeof P !== 'undefined' && Math.hypot(P.pos.x - j.x, P.pos.z - j.z) < 1.8 && Math.abs(P.pos.y - j.y) < 1.5) {
          j.cd = 0.45; P.vel.y = 23; P.onGround = false; Snd.boing();
          PS.burst(j.x, j.y + 0.6, j.z, 25, ['#ff6fae', '#ffd23f', '#ffffff'], 4);
        }
      }
    };
  }
})();

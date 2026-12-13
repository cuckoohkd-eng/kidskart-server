'use strict';
// ===== 하늘 도시(반짝 도시 위 공중 부양) & 지하 도시(수정 동굴) =====
(() => {
  const SKY_Y = 72;
  const SKY_HALF = 58;

  function buildFloatingSkyCity(W) {
    const cx = W.size / 2, cz = W.size / 2;
    const x0 = cx - SKY_HALF, x1 = cx + SKY_HALF;
    const z0 = cz - SKY_HALF, z1 = cz + SKY_HALF;
    W.skyIsland = { x0, x1, z0, z1, y: SKY_Y, cx, cz };

    // 1. 공중 섬 상판 + 바닥 착지 판정 (world.roofs 등록 -> 위에서 떨어지면 아래 반짝 도시로 바로 추락!)
    const topMat = new THREE.MeshStandardMaterial({ color: 0xeef8ff, map: typeof TEX !== 'undefined' ? TEX.tile : null, roughness: 0.85 });
    const slab = new THREE.Mesh(ownGeo(new THREE.BoxGeometry(SKY_HALF * 2, 3.2, SKY_HALF * 2)), topMat);
    slab.position.set(cx, SKY_Y - 1.6, cz); slab.receiveShadow = true;
    W.group.add(slab);
    W.roofs.push({ x0, x1, z0, z1, roofY: SKY_Y });

    // 섬 아래 역삼각 암반/구름 받침
    const underM = new THREE.MeshStandardMaterial({ color: 0xbadbff, roughness: 0.9 });
    const cone = new THREE.Mesh(ownGeo(new THREE.CylinderGeometry(SKY_HALF * 1.18, 12, 16, 8)), underM);
    cone.position.set(cx, SKY_Y - 11.2, cz); cone.rotation.y = Math.PI / 8;
    W.group.add(cone);

    // 외곽 경계 발광 띠 (끝에서 떨어지면 반짝 도시로!)
    const edgeM = new THREE.MeshBasicMaterial({ color: 0x5be7ff, transparent: true, opacity: 0.7 });
    const addRim = (w, d, x, z) => {
      const m = new THREE.Mesh(ownGeo(new THREE.BoxGeometry(w, 0.45, d)), edgeM);
      m.position.set(x, SKY_Y + 0.22, z); W.group.add(m);
    };
    addRim(SKY_HALF * 2, 0.8, cx, z0 + 0.4);
    addRim(SKY_HALF * 2, 0.8, cx, z1 - 0.4);
    addRim(0.8, SKY_HALF * 2, x0 + 0.4, cz);
    addRim(0.8, SKY_HALF * 2, x1 - 0.4, cz);

    // 2. 하늘 도시 건물들 (각 건물에 y0~h 충돌 + 옥상 착지 등록)
    const bCols = [0xff8fab, 0x8ecae6, 0xbde0fe, 0xffd166, 0xc77dff, 0x80ed99, 0xffafcc, 0xa0c4ff];
    const bPos = [
      [-36, -36, 14, 18, 14], [36, -36, 14, 22, 14],
      [-36,  36, 14, 16, 14], [36,  36, 14, 20, 14],
      [-38,   0, 12, 14, 18], [38,   0, 12, 15, 18],
      [  0, -38, 18, 17, 12], [ 0,  38, 18, 13, 12],
    ];
    bPos.forEach(([ox, oz, bw, bh, bd], idx) => {
      const bx = cx + ox, bz = cz + oz;
      const bm = new THREE.MeshStandardMaterial({
        color: bCols[idx % bCols.length],
        map: typeof TEX !== 'undefined' ? TEX.facade : null,
        roughness: 0.65,
      });
      const bld = new THREE.Mesh(ownGeo(new THREE.BoxGeometry(bw, bh, bd)), bm);
      bld.position.set(bx, SKY_Y + bh / 2, bz); bld.castShadow = true; bld.receiveShadow = true;
      W.group.add(bld);
      W.cols.push({ x0: bx - bw / 2, x1: bx + bw / 2, z0: bz - bd / 2, z1: bz + bd / 2, y0: SKY_Y, h: SKY_Y + bh });
      W.roofs.push({ x0: bx - bw / 2, x1: bx + bw / 2, z0: bz - bd / 2, z1: bz + bd / 2, roofY: SKY_Y + bh });
    });

    // 중앙 하늘 광장 분수대
    const fRing = new THREE.Mesh(ownGeo(new THREE.TorusGeometry(5.5, 0.6, 8, 24)), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }));
    fRing.rotation.x = Math.PI / 2; fRing.position.set(cx, SKY_Y + 0.4, cz);
    const fWat = new THREE.Mesh(ownGeo(new THREE.CylinderGeometry(5.2, 5.2, 0.4, 24)), new THREE.MeshBasicMaterial({ color: 0x4cc9f0, transparent: true, opacity: 0.78 }));
    fWat.position.set(cx, SKY_Y + 0.25, cz);
    W.group.add(fRing, fWat);

    // 3. 주변 뭉게구름 띠
    const clM = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xdff2ff, emissiveIntensity: 0.35 });
    const clGeo = ownGeo(new THREE.SphereGeometry(1, 10, 8));
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const dist = SKY_HALF + 12 + (i % 3) * 14;
      const y = SKY_Y - 6 + Math.sin(i * 1.7) * 8;
      const cg = new THREE.Group();
      cg.position.set(cx + Math.cos(a) * dist, y, cz + Math.sin(a) * dist);
      for (let k = 0; k < 3; k++) {
        const p = new THREE.Mesh(clGeo, clM);
        p.position.set((k - 1) * 4, (k % 2) * 1.4, (k % 2 - 0.5) * 2);
        p.scale.set(5, 3.2, 4.2);
        cg.add(p);
      }
      W.group.add(cg);
    }

    // 4. 무지개 아치
    const rbCols = [0xff595e, 0xff924c, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93];
    rbCols.forEach((col, i) => {
      const arc = new THREE.Mesh(
        ownGeo(new THREE.TorusGeometry(SKY_HALF * 0.8 - i * 1.3, 0.75, 8, 40, Math.PI)),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 })
      );
      arc.position.set(cx, SKY_Y + 1, cz - 8);
      W.group.add(arc);
    });

    // 5. 둥실둥실 열기구 4개
    const balloons = [];
    const balCols = [0xff6fae, 0xffd23f, 0x4cc9f0, 0x80ed99];
    for (let i = 0; i < 4; i++) {
      const bg = new THREE.Group();
      const env = new THREE.Mesh(ownGeo(new THREE.SphereGeometry(3.8, 12, 10)), new THREE.MeshStandardMaterial({ color: balCols[i], roughness: 0.5 }));
      env.scale.y = 1.25; env.position.y = 5.5;
      const bsk = new THREE.Mesh(ownGeo(new THREE.BoxGeometry(2, 1.6, 2)), new THREE.MeshStandardMaterial({ color: 0x9c6644, roughness: 0.85 }));
      bg.add(env, bsk);
      const ang = (i / 4) * Math.PI * 2 + 0.4, rr = SKY_HALF * 0.75;
      const baseY = SKY_Y + 18 + (i % 2) * 6;
      bg.position.set(cx + Math.cos(ang) * rr, baseY, cz + Math.sin(ang) * rr);
      W.group.add(bg);
      balloons.push({ bg, baseY, ph: i * 1.5 });
    }

    // 6. 하늘 도시 도로 루프 + 달리는 자동차(운전자 포함) + 걸어 다니는 주민들
    const rMat = new THREE.MeshStandardMaterial({ color: 0x4f545e, map: typeof TEX !== 'undefined' ? TEX.asphalt : null, roughness: 0.9 });
    const rdR = 23, rdW = 8.5;
    const addRd = (w, d, x, z) => {
      const m = new THREE.Mesh(ownGeo(new THREE.BoxGeometry(w, 0.08, d)), rMat);
      m.position.set(x, SKY_Y + 0.04, z); m.receiveShadow = true; W.group.add(m);
    };
    addRd(rdR * 2 + rdW, rdW, cx, cz - rdR);
    addRd(rdR * 2 + rdW, rdW, cx, cz + rdR);
    addRd(rdW, rdR * 2 - rdW, cx - rdR, cz);
    addRd(rdW, rdR * 2 - rdW, cx + rdR, cz);

    const skyCars = [];
    const carCols = ['#ff595e', '#3d9bff', '#ffd23f', '#34c759'];
    const carTypes = ['sedan', 'sports', 'taxi', 'minicar'];
    if (typeof makeVehicle === 'function') {
      for (let i = 0; i < 4; i++) {
        const v = makeVehicle(carTypes[i], carCols[i]);
        if (typeof makePerson === 'function' && v.vt && v.vt.seats && v.vt.seats[0]) {
          const drv = makePerson(typeof randomPersonOpts === 'function' ? randomPersonOpts() : {});
          v.tilt.add(drv.g); drv.g.position.set(...v.vt.seats[0]); drv.g.scale.setScalar(0.72);
          if (typeof pose === 'function') { pose(drv, 'sit'); drv.armL.rotation.x = drv.armR.rotation.x = -1.1; }
        }
        W.group.add(v.g);
        skyCars.push({ v, s: i * 44, spd: 8 + i * 0.8 });
      }
    }

    const skyPeds = [];
    const sNames = typeof NPC_NAMES !== 'undefined' ? NPC_NAMES : ['서희', '선호', '광득', '유진', '민준', '서연', '하준', '지우', '도윤', '수빈', '예준', '하은'];
    if (typeof makePerson === 'function') {
      for (let i = 0; i < 16; i++) {
        const p = makePerson(typeof randomPersonOpts === 'function' ? randomPersonOpts() : {});
        W.group.add(p.g);
        const ang = (i / 16) * Math.PI * 2, rad = i % 2 ? 12 + (i % 3) * 3 : 33 + (i % 3) * 4;
        skyPeds.push({
          person: p, name: sNames[i % sNames.length],
          ang, rad, dir: i % 2 ? 1 : -1, spd: 0.08 + (i % 4) * 0.02,
          pos: new THREE.Vector3(cx + Math.cos(ang) * rad, SKY_Y, cz + Math.sin(ang) * rad),
        });
      }
    }
    W.skyPeds = skyPeds;

    // 7. 반짝 도시 공원 → 하늘 도시로 올라가는 하늘빛 엘리베이터 빔 (걸어서도 올라갈 수 있게!)
    const liftX = cx - 10, liftZ = cz - 10;
    const liftM = new THREE.MeshBasicMaterial({ color: 0x5be7ff, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
    const liftBeam = new THREE.Mesh(ownGeo(new THREE.CylinderGeometry(2.4, 3.2, SKY_Y + 4, 16, 1, true)), liftM);
    liftBeam.position.set(liftX, (SKY_Y + 4) / 2, liftZ);
    const liftPad = new THREE.Mesh(ownGeo(new THREE.CylinderGeometry(2.8, 3.0, 0.3, 18)), new THREE.MeshBasicMaterial({ color: 0x5be7ff }));
    liftPad.position.set(liftX, 0.22, liftZ);
    W.group.add(liftBeam, liftPad);
    W.skyLift = { x: liftX, z: liftZ };

    const loopLen = rdR * 8;
    const loopPos = (s) => {
      s = ((s % loopLen) + loopLen) % loopLen;
      const side = rdR * 2;
      if (s < side) return [cx - rdR + s, cz - rdR, Math.PI / 2];
      s -= side;
      if (s < side) return [cx + rdR, cz - rdR + s, 0];
      s -= side;
      if (s < side) return [cx + rdR - s, cz + rdR, -Math.PI / 2];
      s -= side;
      return [cx - rdR, cz + rdR - s, Math.PI];
    };

    W.anim.push(dt => {
      const t = performance.now() / 1000;
      for (const b of balloons) b.bg.position.y = b.baseY + Math.sin(t * 1.1 + b.ph) * 2.4;
      edgeM.opacity = 0.5 + Math.sin(t * 3.5) * 0.22;
      liftM.opacity = 0.22 + Math.sin(t * 3.0) * 0.1;
      liftBeam.rotation.y = t * 0.8;
      for (const sc of skyCars) {
        sc.s = (sc.s + sc.spd * dt) % loopLen;
        const [x, z, hd] = loopPos(sc.s);
        sc.v.g.position.set(x, SKY_Y + 0.08, z);
        sc.v.g.rotation.y = hd;
      }
      for (const sp of skyPeds) {
        sp.ang += sp.dir * sp.spd * dt;
        const nx = cx + Math.cos(sp.ang) * sp.rad, nz = cz + Math.sin(sp.ang) * sp.rad;
        const hd = Math.atan2(nx - sp.pos.x, nz - sp.pos.z);
        sp.pos.set(nx, SKY_Y, nz);
        sp.person.g.position.copy(sp.pos);
        sp.person.g.rotation.y = hd;
        sp.person.phase = (sp.person.phase || 0) + dt * 5.5;
        if (typeof pose === 'function') pose(sp.person, 'walk', 1, t);
      }
    });
  }

  function buildUnderCityExtras(W) {
    const cx = W.size / 2, cz = W.size / 2;
    const span = W.max - W.min, half = span / 2;

    const rockM = new THREE.MeshStandardMaterial({ color: 0x2a1e47, roughness: 0.95, side: THREE.DoubleSide });
    const ceil = new THREE.Mesh(ownGeo(new THREE.CylinderGeometry(half * 0.84, half * 0.96, 10, 12, 1, true)), rockM);
    ceil.position.set(cx, 54, cz);
    const cap = new THREE.Mesh(ownGeo(new THREE.CircleGeometry(half * 0.84, 12)), rockM);
    cap.rotation.x = Math.PI / 2; cap.position.set(cx, 59, cz);
    W.group.add(ceil, cap);

    const cryCols = [0x9d4edd, 0x00f5d4, 0xf15bb5, 0x00bbf9];
    const cryGeo = ownGeo(new THREE.ConeGeometry(1, 1, 6));
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const dist = half - 2 + (i % 2) * 5;
      const col = cryCols[i % cryCols.length];
      const cm = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.55, roughness: 0.22, metalness: 0.2 });
      const h = 8 + (i % 5) * 3.5;
      const c = new THREE.Mesh(cryGeo, cm);
      c.scale.set(2.2 + (i % 3) * 0.8, h, 2.2 + (i % 3) * 0.8);
      c.position.set(cx + Math.cos(a) * dist, h / 2 - 0.5, cz + Math.sin(a) * dist);
      c.rotation.z = (Math.random() - 0.5) * 0.25;
      W.group.add(c);
      if (i % 2 === 0) {
        const st = new THREE.Mesh(cryGeo, rockM);
        st.scale.set(2.6, 11 + (i % 4) * 3, 2.6);
        st.rotation.x = Math.PI;
        st.position.set(cx + Math.cos(a + 0.2) * (half * 0.55), 54, cz + Math.sin(a + 0.2) * (half * 0.55));
        W.group.add(st);
      }
    }

    const beamM = new THREE.MeshBasicMaterial({ color: 0x72efdd, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false });
    const beams = [];
    const corners = [
      [W.min + 2, W.min + 2], [W.max - 2, W.min + 2],
      [W.min + 2, W.max - 2], [W.max - 2, W.max - 2],
      [cx, W.min + 1.5], [cx, W.max - 1.5], [W.min + 1.5, cz], [W.max - 1.5, cz],
    ];
    for (const [bx, bz] of corners) {
      const bm = new THREE.Mesh(ownGeo(new THREE.CylinderGeometry(3.2, 4.6, 68, 12, 1, true)), beamM);
      bm.position.set(bx, 34, bz);
      W.group.add(bm);
      beams.push(bm);
    }

    W.anim.push(() => {
      const t = performance.now() / 1000;
      beamM.opacity = 0.22 + Math.sin(t * 3.2) * 0.12;
      for (let i = 0; i < beams.length; i++) beams[i].rotation.y = t * 0.7 + i;
    });
  }

  // buildWorld 후킹: 반짝 도시('city')와 하늘 도시('skycity') 위에 실제 3D 하늘 도시 생성
  if (typeof buildWorld === 'function') {
    const _bw = buildWorld;
    buildWorld = function (key) {
      _bw(key);
      if (!world) return;
      if (key === 'city' || key === 'skycity') {
        buildFloatingSkyCity(world);
        if (key === 'skycity' && typeof P !== 'undefined' && P.pos) {
          P.pos.set(world.size / 2, SKY_Y + 0.5, world.size / 2);
          P.vel.set(0, 0, 0);
        }
      } else if (key === 'under') {
        buildUnderCityExtras(world);
      }
    };
  }

  // 시작할 때도 skycity면 하늘 도시 위에서 시작
  if (typeof startPlay === 'function') {
    const _sp = startPlay;
    startPlay = function () {
      _sp();
      if (world && world.key === 'skycity' && typeof P !== 'undefined' && P.pos) {
        P.pos.set(world.size / 2, SKY_Y + 0.5, world.size / 2);
        P.vel.set(0, 0, 0);
        if (typeof cam !== 'undefined') cam.target.copy(P.pos);
      }
    };
  }

  // 지하 도시 외곽 상승 전환 + 반짝 도시 하늘 승강기 / 하늘 도시 추락 알림
  let edgeBusy = false, wasInSky = false, liftCd = 0;
  function triggerUnderToCity() {
    if (edgeBusy) return;
    edgeBusy = true;
    if (typeof P !== 'undefined' && P.mode === 'drive' && typeof exitVehicle === 'function') exitVehicle();
    if (typeof Snd !== 'undefined') Snd.hero();
    if (typeof fade === 'function') fade(true, '💎 지하 도시 밖으로 솟아올라 반짝 도시로 갑니다! 🏙️');
    setTimeout(() => {
      try {
        save.map = 'city';
        if (typeof store === 'function') store();
        if (typeof buildWorldSeeded === 'function') buildWorldSeeded('city');
        if (typeof renderMaps === 'function') renderMaps();
        if (typeof P !== 'undefined' && world) {
          P.pos.set(world.size / 2, 5, world.size / 2);
          P.vel.set(0, 12, 0);
          if (typeof cam !== 'undefined') cam.target.copy(P.pos);
        }
        if (typeof Snd !== 'undefined') Snd.pop();
        if (typeof toast === 'function') toast('💎 땅 위로 나와 반짝 도시에 도착했어요!');
      } finally {
        if (typeof fade === 'function') fade(false);
        setTimeout(() => { edgeBusy = false; }, 1200);
      }
    }, 650);
  }

  if (typeof updateCamera === 'function') {
    const _ucEdge = updateCamera;
    window.updateCamera = function (dt) {
      _ucEdge(dt);
      if (typeof playing === 'undefined' || !playing || typeof world === 'undefined' || !world) return;
      if ((typeof INT !== 'undefined' && INT.active) || (typeof SPACE !== 'undefined' && SPACE.mode)) return;
      if (window.__duel && window.__duel.active) return;

      // 1. 반짝 도시 <-> 하늘 도시 실시간 공중 이동 (화면 전환 없이!)
      if (world.skyIsland && typeof P !== 'undefined' && P.pos) {
        if (liftCd > 0) liftCd -= dt;
        // 공원 하늘빛 기둥을 밟으면 하늘 도시로 슝 올라감
        if (world.skyLift && P.mode === 'walk' && P.pos.y < SKY_Y - 2 && liftCd <= 0) {
          const d = Math.hypot(P.pos.x - world.skyLift.x, P.pos.z - world.skyLift.z);
          if (d < 2.8) {
            P.vel.y = 60; P.onGround = false; liftCd = 2.8;
            if (typeof Snd !== 'undefined') Snd.hero();
            if (typeof PS !== 'undefined') PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 35, ['#5be7ff', '#ffffff'], 5);
            if (typeof toast === 'function') toast('☁️ 하늘 도시로 올라가요!');
          }
        }
        // 상승 기둥 타고 올라갈 때 중력 잠시 줄여 부드럽게 SKY_Y까지 도달
        if (liftCd > 0 && P.pos.y < SKY_Y + 1 && P.vel.y > 0) {
          P.pos.x = damp(P.pos.x, world.skyIsland.cx, 3, dt);
          P.pos.z = damp(P.pos.z, world.skyIsland.cz, 3, dt);
        }
        // 하늘 도시 도달 / 추락 토스트
        const onSkyNow = P.pos.y >= SKY_Y - 1.5 && P.pos.x >= world.skyIsland.x0 && P.pos.x <= world.skyIsland.x1 && P.pos.z >= world.skyIsland.z0 && P.pos.z <= world.skyIsland.z1;
        if (onSkyNow && !wasInSky) {
          wasInSky = true;
          if (typeof toast === 'function') toast('☁️ 하늘 도시에 도착했어요! 끝에서 떨어지면 아래 반짝 도시로 내려가요!');
        } else if (wasInSky && P.pos.y < 8 && P.onGround) {
          wasInSky = false;
          if (typeof Snd !== 'undefined') Snd.land();
          if (typeof toast === 'function') toast('🏙️ 반짝 도시에 착지했어요!');
        }
      }

      // 2. 지하 도시 외곽 -> 반짝 도시 전환
      if (!edgeBusy && world.key === 'under') {
        const pp = (P.mode === 'drive' && P.vehicle) ? P.vehicle.pos : P.pos;
        if (pp && (pp.x <= world.min + 1.2 || pp.x >= world.max - 1.2 || pp.z <= world.min + 1.2 || pp.z >= world.max - 1.2)) {
          triggerUnderToCity();
        }
      }
    };
  }
})();

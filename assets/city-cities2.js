'use strict';
// ===== 하늘 도시(구름 위) & 지하 도시(수정 동굴) + 외곽 이동 =====
(() => {
  function buildSkyCityExtras(W) {
    const cx = W.size / 2, cz = W.size / 2;
    const span = W.max - W.min, half = span / 2;

    // 1. 떠 있는 섬 아래쪽 암반 테두리 & 구름 바다
    const underM = new THREE.MeshStandardMaterial({ color: 0xb5d6f5, roughness: 0.9 });
    const rim = new THREE.Mesh(ownGeo(new THREE.CylinderGeometry(half * 1.15, half * 0.45, 22, 8)), underM);
    rim.position.set(cx, -16, cz); rim.rotation.y = Math.PI / 8;
    W.group.add(rim);

    // 외곽 경계 발광 띠 (끝에서 떨어지면 반짝 도시로!)
    const edgeM = new THREE.MeshBasicMaterial({ color: 0x5be7ff, transparent: true, opacity: 0.65 });
    const makeBar = (w, d, x, z) => {
      const b = new THREE.Mesh(ownGeo(new THREE.BoxGeometry(w, 0.35, d)), edgeM);
      b.position.set(x, 0.25, z); W.group.add(b);
    };
    makeBar(span, 0.7, cx, W.min + 0.5);
    makeBar(span, 0.7, cx, W.max - 0.5);
    makeBar(0.7, span, W.min + 0.5, cz);
    makeBar(0.7, span, W.max - 0.5, cz);

    // 2. 주변과 아래를 감싸는 뭉게구름
    const clM = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xdff2ff, emissiveIntensity: 0.35 });
    const clGeo = ownGeo(new THREE.SphereGeometry(1, 10, 8));
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      const dist = half + 14 + (i % 4) * 20;
      const y = -10 + Math.sin(i * 1.7) * 14;
      const cg = new THREE.Group();
      cg.position.set(cx + Math.cos(a) * dist, y, cz + Math.sin(a) * dist);
      for (let k = 0; k < 4; k++) {
        const p = new THREE.Mesh(clGeo, clM);
        p.position.set((k - 1.5) * 4.2, (k % 2) * 1.6, ((k * 3) % 3 - 1) * 2.4);
        p.scale.set(5 + (k % 2) * 2, 3.4, 4.5);
        cg.add(p);
      }
      W.group.add(cg);
    }

    // 3. 거대한 무지개 아치
    const rbCols = [0xff595e, 0xff924c, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93];
    rbCols.forEach((col, i) => {
      const arc = new THREE.Mesh(
        ownGeo(new THREE.TorusGeometry(half * 0.72 - i * 1.6, 0.85, 8, 44, Math.PI)),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 })
      );
      arc.position.set(cx, 2, cz - 12);
      W.group.add(arc);
    });

    // 4. 둥실둥실 열기구 4개
    const balloons = [];
    const balCols = [0xff6fae, 0xffd23f, 0x4cc9f0, 0x80ed99];
    for (let i = 0; i < 4; i++) {
      const bg = new THREE.Group();
      const env = new THREE.Mesh(ownGeo(new THREE.SphereGeometry(4.2, 14, 12)), new THREE.MeshStandardMaterial({ color: balCols[i], roughness: 0.5 }));
      env.scale.y = 1.25; env.position.y = 6;
      const bsk = new THREE.Mesh(ownGeo(new THREE.BoxGeometry(2.2, 1.8, 2.2)), new THREE.MeshStandardMaterial({ color: 0x9c6644, roughness: 0.85 }));
      bsk.position.y = 0;
      bg.add(env, bsk);
      const ang = (i / 4) * Math.PI * 2 + 0.4, rr = half * 0.65;
      const baseY = 26 + (i % 2) * 8;
      bg.position.set(cx + Math.cos(ang) * rr, baseY, cz + Math.sin(ang) * rr);
      W.group.add(bg);
      balloons.push({ bg, baseY, ph: i * 1.5 });
    }

    // 5. 구름 아래 멀리 보이는 반짝 도시 미니어처
    const miniCity = new THREE.Group();
    miniCity.position.set(cx, -82, cz);
    const pad = new THREE.Mesh(ownGeo(new THREE.BoxGeometry(260, 4, 260)), new THREE.MeshBasicMaterial({ color: 0x66b064 }));
    miniCity.add(pad);
    const mbGeo = ownGeo(new THREE.BoxGeometry(1, 1, 1));
    const mbM = new THREE.MeshBasicMaterial({ color: 0xffe484 });
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(mbGeo, mbM);
      const h = 8 + (i * 7) % 24;
      m.scale.set(9, h, 9);
      m.position.set(((i % 6) - 2.5) * 32, h / 2, (((i / 6) | 0) - 2.5) * 32);
      miniCity.add(m);
    }
    W.group.add(miniCity);

    W.anim.push(dt => {
      const t = performance.now() / 1000;
      for (const b of balloons) b.bg.position.y = b.baseY + Math.sin(t * 1.1 + b.ph) * 2.8;
      edgeM.opacity = 0.48 + Math.sin(t * 3.5) * 0.22;
    });
  }

  function buildUnderCityExtras(W) {
    const cx = W.size / 2, cz = W.size / 2;
    const span = W.max - W.min, half = span / 2;

    // 1. 동굴 천장 (외곽 가장자리는 뚫려 있어 위로 올라가는 출구 느낌!)
    const rockM = new THREE.MeshStandardMaterial({ color: 0x2a1e47, roughness: 0.95, side: THREE.DoubleSide });
    const ceil = new THREE.Mesh(ownGeo(new THREE.CylinderGeometry(half * 0.84, half * 0.96, 10, 12, 1, true)), rockM);
    ceil.position.set(cx, 54, cz);
    W.group.add(ceil);
    const cap = new THREE.Mesh(ownGeo(new THREE.CircleGeometry(half * 0.84, 12)), rockM);
    cap.rotation.x = Math.PI / 2; cap.position.set(cx, 59, cz);
    W.group.add(cap);

    // 2. 천장 종유석 & 거대 빛나는 수정 기둥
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

      // 천장 종유석
      if (i % 2 === 0) {
        const st = new THREE.Mesh(cryGeo, rockM);
        st.scale.set(2.6, 11 + (i % 4) * 3, 2.6);
        st.rotation.x = Math.PI;
        st.position.set(cx + Math.cos(a + 0.2) * (half * 0.55), 54, cz + Math.sin(a + 0.2) * (half * 0.55));
        W.group.add(st);
      }
    }

    // 3. 외곽 상승 출구 빛기둥 (밖으로 올라가면 반짝 도시로!)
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

  // buildWorld 후킹하여 하늘 도시 / 지하 도시 추가 오브젝트 생성
  if (typeof buildWorld === 'function') {
    const _bw = buildWorld;
    buildWorld = function (key) {
      _bw(key);
      if (world && key === 'skycity') buildSkyCityExtras(world);
      else if (world && key === 'under') buildUnderCityExtras(world);
    };
  }

  // 외곽 끝 이동 감지 → 반짝 도시로 낙하/상승 전환
  let edgeBusy = false;
  function triggerReturnToCity(fromKey) {
    if (edgeBusy) return;
    edgeBusy = true;
    const isSky = fromKey === 'skycity';
    if (typeof P !== 'undefined' && P.mode === 'drive' && typeof exitVehicle === 'function') exitVehicle();
    if (typeof Snd !== 'undefined') { isSky ? Snd.boing() : Snd.hero(); }
    const msg = isSky
      ? '☁️ 하늘 도시 끝에서 구름 아래 반짝 도시로 떨어집니다! 🏙️'
      : '💎 지하 도시 밖으로 솟아올라 반짝 도시로 갑니다! 🏙️';
    if (typeof fade === 'function') fade(true, msg);
    setTimeout(() => {
      try {
        save.map = 'city';
        if (typeof store === 'function') store();
        if (typeof buildWorldSeeded === 'function') buildWorldSeeded('city');
        if (typeof renderMaps === 'function') renderMaps();
        if (typeof P !== 'undefined' && world) {
          P.pos.set(world.size / 2, isSky ? 26 : 5, world.size / 2);
          P.vel.set(0, isSky ? -10 : 12, 0);
          if (typeof cam !== 'undefined') cam.target.copy(P.pos);
        }
        if (typeof Snd !== 'undefined') { isSky ? Snd.land() : Snd.pop(); }
        if (typeof toast === 'function') toast(isSky ? '☁️ 구름을 뚫고 반짝 도시에 착지했어요!' : '💎 땅 위로 나와 반짝 도시에 도착했어요!');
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
      if (edgeBusy || typeof playing === 'undefined' || !playing || typeof world === 'undefined' || !world) return;
      if ((typeof INT !== 'undefined' && INT.active) || (typeof SPACE !== 'undefined' && SPACE.mode)) return;
      if (window.__duel && window.__duel.active) return;
      if (world.key !== 'skycity' && world.key !== 'under') return;
      const pp = (P.mode === 'drive' && P.vehicle) ? P.vehicle.pos : P.pos;
      if (!pp) return;
      if (pp.x <= world.min + 1.2 || pp.x >= world.max - 1.2 || pp.z <= world.min + 1.2 || pp.z >= world.max - 1.2) {
        triggerReturnToCity(world.key);
      }
    };
  }
})();

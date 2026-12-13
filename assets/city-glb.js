'use strict';
// ===== 3D 휴머노이드 (.glb) 캐릭터 로더 & 애니메이션 =====
(function () {
  if (!THREE.GLTFLoader || !THREE.SkeletonUtils) return;
  const GLB_MODELS = {
    Michelle: { name: '미셸(3D)', emoji: '👧', file: 'glb/Michelle.glb', rotY: 0 },
    Soldier:  { name: '솔저(3D)', emoji: '🧑', file: 'glb/Soldier.glb',  rotY: Math.PI },
    Xbot:     { name: '엑스봇(3D)', emoji: '🤖', file: 'glb/Xbot.glb',   rotY: 0 },
  };
  const GLB_CACHE = {};
  const GLB_WAIT = {};
  const GLB_ACTIVE = new Set();
  const loader = new THREE.GLTFLoader();

  function b64ToBuf(b64) {
    const bin = atob(b64), len = bin.length, u8 = new Uint8Array(len);
    for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
    return u8.buffer;
  }

  function loadB64Script(key, ok, fail) {
    if (window.__GLB_B64 && window.__GLB_B64[key]) { ok(window.__GLB_B64[key]); return; }
    const s = document.createElement('script');
    s.src = `glb/${key}.b64.js`;
    s.onload = () => {
      if (window.__GLB_B64 && window.__GLB_B64[key]) ok(window.__GLB_B64[key]);
      else fail();
    };
    s.onerror = fail;
    document.head.appendChild(s);
  }

  function loadGlb(key, cb) {
    const cfg = GLB_MODELS[key];
    if (!cfg) return;
    if (GLB_CACHE[key]) { cb(GLB_CACHE[key]); return; }
    if (GLB_WAIT[key]) { GLB_WAIT[key].push(cb); return; }
    GLB_WAIT[key] = [cb];
    const finish = gltf => {
      const root = gltf.scene;
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root);
      const h = Math.max(0.1, box.max.y - box.min.y);
      const sc = 1.72 / h;
      root.scale.setScalar(sc);
      root.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(root);
      root.position.y -= box2.min.y;
      root.rotation.y = cfg.rotY || 0;
      root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      const entry = { scene: root, clips: gltf.animations || [] };
      GLB_CACHE[key] = entry;
      const q = GLB_WAIT[key]; delete GLB_WAIT[key];
      q.forEach(fn => fn(entry));
    };
    const fail = () => { const q = GLB_WAIT[key]; delete GLB_WAIT[key]; };
    loadB64Script(key, b64 => {
      try { loader.parse(b64ToBuf(b64), '', finish, fail); } catch (_) { fail(); }
    }, () => {
      loader.load(cfg.file, finish, undefined, fail);
    });
  }

  function pickClip(clips, names) {
    for (const nm of names) {
      const c = clips.find(x => x.name.toLowerCase() === nm);
      if (c) return c;
    }
    for (const nm of names) {
      const c = clips.find(x => x.name.toLowerCase().includes(nm));
      if (c) return c;
    }
    return clips[0] || null;
  }

  // 카툰 셰이딩용 4단계 그라데이션 텍스처
  const TOON_GRAD = (() => {
    const data = new Uint8Array([92, 92, 92, 255, 162, 162, 162, 255, 224, 224, 224, 255, 255, 255, 255, 255]);
    const t = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
    t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
    return t;
  })();

  function findBone(root, names) {
    let found = null;
    root.traverse(o => {
      if (found || !o.isBone) return;
      const n = o.name.toLowerCase();
      if (n.includes('end') || n.includes('nub')) return;
      for (const k of names) if (n.includes(k)) { found = o; break; }
    });
    return found;
  }

  // .glb 휴머노이드 뼈대에 모자·안경·왕관·날개·가방 등 모듈형 파츠 장착
  function attachGlbParts(model, look, key) {
    if (!look) return;
    const headBone = findBone(model, ['head']);
    const spineBone = findBone(model, ['spine2', 'spine1', 'spine']);
    // 본 스케일 보정 (Mixamo 모델은 cm/m 스케일이 달라 월드 기준 0.01~1.0으로 정규화)
    const ws = new THREE.Vector3();
    if (headBone) {
      headBone.updateWorldMatrix(true, false);
      headBone.getWorldScale(ws);
      const hs = 1 / Math.max(0.001, ws.y);
      const hMount = new THREE.Group();
      // 모델별 머리 중심/앞쪽 오프셋 미세 조정
      const isSol = key === 'Soldier', isX = key === 'Xbot';
      hMount.position.set(0, 0.09 * hs, (isSol ? 0.02 : 0.01) * hs);
      hMount.scale.setScalar(0.32 * hs);
      if (isSol) hMount.rotation.y = Math.PI; // Soldier는 rotY=PI로 뒤집혀 있으므로 앞방향 맞춤
      headBone.add(hMount);

      // 안경 장착
      if (look.glasses && look.glasses !== 'none' && typeof buildGlasses === 'function') {
        const gg = new THREE.Group();
        gg.position.set(0, 0.02, 0.06);
        gg.scale.setScalar(0.95);
        buildGlasses(gg, look.glasses);
        hMount.add(gg);
      }
      // 머리 장식 장착
      if (look.acc === 'crown') {
        const m = new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.6, roughness: 0.25 });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 20), m);
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.42; hMount.add(ring);
        for (let i = 0; i < 5; i++) {
          const a = i / 5 * Math.PI * 2;
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.18, 5), m);
          sp.position.set(Math.cos(a) * 0.22, 0.52, Math.sin(a) * 0.22); hMount.add(sp);
        }
      } else if (look.acc === 'headphones') {
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: 0x2d3436, roughness: 0.4 }));
        band.position.y = 0.08; hMount.add(band);
        const padM = new THREE.MeshStandardMaterial({ color: 0xff6fae, roughness: 0.35 });
        for (const s of [-1, 1]) {
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 14), padM);
          pad.rotation.z = Math.PI / 2; pad.position.set(s * 0.34, 0.04, 0); hMount.add(pad);
        }
      } else if (look.acc === 'bow') {
        const bm = new THREE.MeshStandardMaterial({ color: 0xff6fae, roughness: 0.45 });
        for (const s of [-1, 1]) {
          const c = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.22, 8), bm);
          c.rotation.z = s * Math.PI / 2; c.position.set(s * 0.12, 0.38, -0.08); hMount.add(c);
        }
        const mid = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), bm);
        mid.position.set(0, 0.38, -0.08); hMount.add(mid);
      } else if (look.acc === 'flower') {
        const ym = new THREE.MeshStandardMaterial({ color: 0xffd23f }), pm = new THREE.MeshStandardMaterial({ color: 0xff8fc8 });
        const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), ym); ctr.position.set(0.28, 0.24, 0.08); hMount.add(ctr);
        for (let i = 0; i < 5; i++) {
          const a = i / 5 * Math.PI * 2;
          const pt = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), pm);
          pt.position.set(0.28 + Math.cos(a) * 0.08, 0.24 + Math.sin(a) * 0.08, 0.09); hMount.add(pt);
        }
      } else if (look.acc === 'beanie') {
        const capM = new THREE.MeshStandardMaterial({ color: look.shirt2 && look.shirt2 !== '#ffffff' ? look.shirt2 : '#e8384f', roughness: 0.7 });
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), capM);
        dome.position.set(0, 0.16, -0.02); hMount.add(dome);
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), new THREE.MeshStandardMaterial({ color: 0xffffff }));
        pom.position.set(0, 0.5, -0.02); hMount.add(pom);
      }
    }
    if (spineBone) {
      spineBone.updateWorldMatrix(true, false);
      spineBone.getWorldScale(ws);
      const ss = 1 / Math.max(0.001, ws.y);
      const sMount = new THREE.Group();
      sMount.scale.setScalar(0.36 * ss);
      if (key === 'Soldier') sMount.rotation.y = Math.PI;
      spineBone.add(sMount);
      if (look.acc === 'wings') {
        const wm = new THREE.MeshStandardMaterial({ color: 0xffd6f2, transparent: true, opacity: 0.82, emissive: 0xff9ad5, emissiveIntensity: 0.25, side: THREE.DoubleSide });
        for (const s of [-1, 1]) {
          const w = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), wm);
          w.scale.set(0.95, 1.35, 0.1);
          w.position.set(s * 0.45, 0.18, -0.35);
          w.rotation.set(0.15, s * 0.45, s * 0.45);
          sMount.add(w);
        }
      } else if (look.acc === 'backpack') {
        const pm = new THREE.MeshStandardMaterial({ color: 0xff8a3d, roughness: 0.65 });
        const pk = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.34), pm);
        pk.position.set(0, 0.05, -0.45); sMount.add(pk);
      } else if (look.acc === 'scarf') {
        const sm = new THREE.MeshStandardMaterial({ color: 0xe8384f, roughness: 0.7 });
        const sc = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 16), sm);
        sc.rotation.x = Math.PI / 2; sc.position.set(0, 0.45, 0); sMount.add(sc);
      }
    }
  }

  function applyGlbToonAndColors(model, look, key) {
    model.traverse(o => {
      if (!o.isMesh || !o.material) return;
      const old = o.material;
      const col = old.color ? old.color.clone() : new THREE.Color(0xffffff);
      // Xbot은 메쉬 부위별로 사용자 옷 색상을 은은하게 반영
      if (key === 'Xbot' && look && look.shirt) {
        if ((o.name || '').toLowerCase().includes('surface')) col.lerp(new THREE.Color(look.shirt), 0.55);
      }
      o.material = new THREE.MeshToonMaterial({
        color: col,
        map: old.map || null,
        gradientMap: TOON_GRAD,
        skinning: !!o.isSkinnedMesh,
      });
      o.castShadow = true; o.receiveShadow = true;
    });
  }

  const _mp = makePerson;
  makePerson = function (look) {
    const p = _mp(look);
    const key = look && look.glb;
    if (!key || !GLB_MODELS[key]) return p;
    const holder = new THREE.Group();
    p.g.add(holder);
    p.glb = { key, holder, mixer: null, actions: {}, cur: null, act: 'idle', lastT: performance.now() };
    GLB_ACTIVE.add(p.glb);
    loadGlb(key, entry => {
      if (!p.g) return;
      p.b.visible = false;
      const model = THREE.SkeletonUtils.clone(entry.scene);
      holder.add(model);
      applyGlbToonAndColors(model, look, key);
      attachGlbParts(model, look, key);
      const mixer = new THREE.AnimationMixer(model);
      const cIdle = pickClip(entry.clips, ['idle', 'agree', 'survey']);
      const cWalk = pickClip(entry.clips, ['walk', 'sneak']);
      const cRun  = pickClip(entry.clips, ['run', 'sprint']);
      if (cIdle) p.glb.actions.idle = mixer.clipAction(cIdle);
      if (cWalk) p.glb.actions.walk = mixer.clipAction(cWalk);
      if (cRun)  p.glb.actions.run  = mixer.clipAction(cRun);
      const first = p.glb.actions.idle || p.glb.actions.walk || p.glb.actions.run;
      if (first) { first.play(); p.glb.cur = first; }
      p.glb.mixer = mixer;
    });
    return p;
  };

  const _pose = pose;
  pose = function (p, act, spd = 1, t = 0) {
    _pose(p, act, spd, t);
    if (!p || !p.glb || !p.glb.mixer) return;
    const g = p.glb;
    const now = performance.now();
    const dt = Math.min(0.05, (now - g.lastT) / 1000);
    g.lastT = now;
    let target = g.actions.idle;
    if (act === 'run' || act === 'dance' || act === 'cheer') target = g.actions.run || g.actions.walk || g.actions.idle;
    else if (act === 'walk' || act === 'swim') target = g.actions.walk || g.actions.run || g.actions.idle;
    if (target && target !== g.cur) {
      if (g.cur) g.cur.fadeOut(0.18);
      target.reset().fadeIn(0.18).play();
      g.cur = target;
    }
    if (g.cur) g.cur.timeScale = act === 'walk' ? Math.max(0.6, spd) : act === 'run' ? 1.15 : (act === 'dance' || act === 'cheer') ? 1.35 : 1;
    g.mixer.update(dt);
    // 비행/앉기/이모트 자세 보정
    g.holder.rotation.x = (act === 'fly' || act === 'dive') ? 0.65 : 0;
    g.holder.rotation.y = act === 'dance' ? Math.sin(t * 7) * 0.65 : 0;
    g.holder.position.y = act === 'sit' ? -0.42 : (act === 'dance' || act === 'cheer') ? Math.abs(Math.sin(t * 8)) * 0.16 : 0;
    g.holder.scale.setScalar(act === 'sit' ? 0.78 : 1);
  };

  // 기본 아바타 목록 뒤에 3D 휴머노이드 캐릭터 3종 추가
  if (Array.isArray(DEFAULT_AVATARS)) {
    DEFAULT_AVATARS.push(
      { name: '미셸(3D)', hero: 'super', emoji: '👧', glb: 'Michelle', skin: '#f5c9a3', hair: 'long', shirt: '#ff6fae', pants: '#3d9bff', shoes: '#ffffff' },
      { name: '솔저(3D)', hero: 'iron',  emoji: '🧑', glb: 'Soldier',  skin: '#e0b090', hair: 'short', shirt: '#34c759', pants: '#2d3436', shoes: '#2d3436' },
      { name: '엑스봇(3D)', hero: 'speed', emoji: '🤖', glb: 'Xbot',   skin: '#cfd6e6', hair: 'bald', shirt: '#3d9bff', pants: '#2d3436', shoes: '#ffffff' },
    );
  }

  // 캐릭터 만들기(😊 얼굴 탭)에도 3D 휴머노이드 모델 선택 추가
  if (typeof renderCreatorUI === 'function') {
    const _rc = renderCreatorUI;
    renderCreatorUI = function () {
      _rc();
      if (CR.tab !== 'face') return;
      const box = $('copts'); if (!box) return;
      const grp = document.createElement('div'); grp.className = 'cgroup';
      const p = document.createElement('p'); p.textContent = '✨ 3D 휴머노이드 모델 (제페토/실사 비율)'; grp.appendChild(p);
      const row = document.createElement('div'); row.className = 'crow';
      [['', '🧸 기본 귀여운 캐릭터'], ['Michelle', '👧 미셸 (3D)'], ['Soldier', '🧑 솔저 (3D)'], ['Xbot', '🤖 엑스봇 (3D)']].forEach(([k, lb]) => {
        const b = document.createElement('button');
        b.className = 'cchip' + ((CR.look.glb || '') === k ? ' on' : '');
        b.textContent = lb;
        b.addEventListener('click', () => {
          Snd.click();
          if (k) CR.look.glb = k; else delete CR.look.glb;
          renderCreatorUI(); rebuildPreview();
        });
        row.appendChild(b);
      });
      grp.appendChild(row);
      box.insertBefore(grp, box.firstChild);
    };
  }

  // 미리보기에서도 GLB 애니메이션이 돌도록 renderCreator 확장
  if (typeof renderCreator === 'function') {
    const _rendC = renderCreator;
    renderCreator = function (dt) {
      if (CR.person && CR.person.glb && CR.person.glb.mixer) CR.person.glb.mixer.update(dt);
      _rendC(dt);
    };
  }
  if (typeof renderAvatars === 'function') renderAvatars();
  if (typeof buildPlayer === 'function') buildPlayer();
})();

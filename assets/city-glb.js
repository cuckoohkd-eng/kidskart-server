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
    if (act === 'run') target = g.actions.run || g.actions.walk || g.actions.idle;
    else if (act === 'walk' || act === 'swim') target = g.actions.walk || g.actions.run || g.actions.idle;
    if (target && target !== g.cur) {
      if (g.cur) g.cur.fadeOut(0.18);
      target.reset().fadeIn(0.18).play();
      g.cur = target;
    }
    if (g.cur) g.cur.timeScale = act === 'walk' ? Math.max(0.6, spd) : act === 'run' ? 1.15 : 1;
    g.mixer.update(dt);
    // 비행/앉기 자세 보정
    g.holder.rotation.x = (act === 'fly' || act === 'dive') ? 0.65 : 0;
    g.holder.position.y = act === 'sit' ? -0.42 : 0;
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

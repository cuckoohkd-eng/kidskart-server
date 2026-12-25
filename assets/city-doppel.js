'use strict';
// ===== 👯 도플갱어 (나랑 똑같은 분신: 따라쟁이 쌍둥이 + 분신술 3명 + 장난꾸러기 술래잡기) =====
(() => {
  const DP = {
    clones: [], // { person, pos, heading, mode, tag, builtKey, slot, tagT, vx, vz, sayT }
    playMode: 'follow', // 'follow' | 'chase'
    worldRef: null,
  };

  function curBuildKey() {
    const av = typeof curAvatar === 'function' ? curAvatar() : {};
    const ht = typeof heroType === 'function' ? heroType() : 'super';
    return JSON.stringify(av) + '|' + (typeof P !== 'undefined' && P.hero ? ht : '');
  }

  function buildCloneMesh(c) {
    if (c.person && c.person.g && c.person.g.parent) c.person.g.parent.remove(c.person.g);
    const av = Object.assign({}, typeof curAvatar === 'function' ? curAvatar() : {});
    const isHero = typeof P !== 'undefined' && P.hero;
    const ht = typeof heroType === 'function' ? heroType() : 'super';
    const look = isHero && typeof heroLookFor === 'function' ? heroLookFor(ht, av) : av;
    const p = makePerson(look);
    if (isHero) {
      if (typeof heroExtras === 'function') heroExtras(p, ht);
      if (window.__addHero3Suit) window.__addHero3Suit(p, ht, true);
    }
    scene.add(p.g);
    c.person = p;
    c.builtKey = curBuildKey();
  }

  function clearClones(silent) {
    for (const c of DP.clones) {
      if (c.person && c.person.g && c.person.g.parent) c.person.g.parent.remove(c.person.g);
      if (c.tag && c.tag.parentNode) c.tag.parentNode.removeChild(c.tag);
      if (!silent && typeof PS !== 'undefined') PS.burst(c.pos.x, c.pos.y + 1, c.pos.z, 25, ['#ffffff', '#ffd23f', '#a29bfe'], 4);
    }
    DP.clones = [];
    if (!silent && typeof Snd !== 'undefined') Snd.pop();
  }

  function spawnClones(count, mode) {
    clearClones(true);
    DP.playMode = mode || 'follow';
    DP.worldRef = typeof world !== 'undefined' ? world : null;
    const base = typeof P !== 'undefined' && P.pos ? P.pos : new THREE.Vector3();
    const hd = typeof P !== 'undefined' ? P.heading : 0;

    for (let i = 0; i < count; i++) {
      const ang = hd + Math.PI + (i - (count - 1) / 2) * 0.65;
      const dist = 2.6 + (i > 0 ? 0.6 : 0);
      const pos = new THREE.Vector3(base.x + Math.sin(ang) * dist, base.y, base.z + Math.cos(ang) * dist);
      const tag = document.createElement('div');
      tag.className = 'tag';
      tag.style.background = mode === 'chase' ? 'rgba(255,95,126,0.85)' : 'rgba(124,92,255,0.85)';
      tag.textContent = mode === 'chase' ? '😜 나 잡아봐라!' : (count > 1 ? `👯 분신 ${i + 1}` : '👯 내 분신');
      if ($('bubbles')) $('bubbles').appendChild(tag);

      const c = {
        person: null, pos, heading: hd, tag, builtKey: '', slot: i, count,
        vx: (Math.random() - 0.5) * 10, vz: (Math.random() - 0.5) * 10,
        sayT: 1.5 + i * 2.2, chaseT: 0,
      };
      buildCloneMesh(c);
      DP.clones.push(c);
      if (typeof PS !== 'undefined') PS.burst(pos.x, pos.y + 1, pos.z, 35, ['#ffffff', '#ffd23f', '#5be7ff'], 5);
    }
    if (typeof Snd !== 'undefined') Snd.pop();
    if (typeof toast === 'function') {
      toast(mode === 'chase'
        ? '😜 장난꾸러기 분신이 도망갔어요! 잡으면 ⭐+2!'
        : count > 1 ? '✨ 분신술! 똑같은 내가 3명 나타났어요!' : '👯 나랑 똑같은 도플갱어가 나타났어요!');
    }
  }

  function openDoppelMenu() {
    const has = DP.clones.length > 0;
    const opts = [
      { icon: '👯', label: '따라쟁이 쌍둥이 부르기', sub: '나랑 똑같이 걷고 뛰고 춤추고 변신해요', fn: () => spawnClones(1, 'follow') },
      { icon: '✨', label: '분신술! 3명 부르기', sub: '똑같은 분신 3명이 줄지어 따라와요', fn: () => spawnClones(3, 'follow') },
      { icon: '😜', label: '장난꾸러기 술래잡기!', sub: '도망치는 내 분신을 잡으면 ⭐+2', fn: () => spawnClones(1, 'chase') },
    ];
    if (has) opts.push({ icon: '💨', label: '분신 돌려보내기', sub: '펑! 하고 사라져요', fn: () => { clearClones(false); toast('👋 분신이 돌아갔어요!'); } });
    sheet('👯 나만의 도플갱어', opts);
  }

  // HUD 왼쪽 상단에 👯 도플갱어 버튼 추가
  const tl = document.querySelector('#hud .tl');
  if (tl && !$('doppelBtn')) {
    const db = document.createElement('button');
    db.id = 'doppelBtn';
    db.className = 'ib glass';
    db.title = '내 분신(도플갱어)';
    db.textContent = '👯';
    db.addEventListener('click', () => { if (typeof Snd !== 'undefined') Snd.click(); openDoppelMenu(); });
    tl.appendChild(db);
  }

  const FOLLOW_LINES = ['내가 진짜야! 😜', '우리 쌍둥이 같다! 👯', '나도 같이 갈래~', '우와 멋지다! ✨', '따라하기 대장! 😎'];
  const CHASE_LINES  = ['메롱~ 나 잡아봐라! 😜', '여기로 왔지롱! 🏃', '너무 느려~ ⭐', '잡힐락 말락~ 💨'];

  if (typeof updateCamera === 'function') {
    const _ucDop = updateCamera;
    window.updateCamera = function (dt) {
      _ucDop(dt);
      if (!DP.clones.length) return;
      if (typeof playing === 'undefined' || !playing || typeof world === 'undefined' || DP.worldRef !== world) {
        clearClones(true);
        return;
      }
      if ((typeof INT !== 'undefined' && INT.active) || (typeof SPACE !== 'undefined' && SPACE.mode)) {
        for (const c of DP.clones) { if (c.person) c.person.g.visible = false; if (c.tag) c.tag.style.display = 'none'; }
        return;
      }

      const key = curBuildKey();
      const tNow = performance.now() / 1000;
      const pRef = (P.mode === 'drive' && P.vehicle) ? P.vehicle.pos : P.pos;

      for (let i = DP.clones.length - 1; i >= 0; i--) {
        const c = DP.clones[i];
        if (c.builtKey !== key) buildCloneMesh(c);
        c.person.g.visible = true;

        if (DP.playMode === 'chase') {
          // 술래잡기: 플레이어 반대 방향으로 도망 + 가끔 방향 꺾기
          c.chaseT -= dt;
          const dx = c.pos.x - pRef.x, dz = c.pos.z - pRef.z, d = Math.hypot(dx, dz);
          if (c.chaseT <= 0 || d < 12) {
            c.chaseT = 1.1;
            const ang = Math.atan2(dx, dz) + (Math.random() - 0.5) * 1.1;
            const sp = 8.4;
            c.vx = Math.sin(ang) * sp; c.vz = Math.cos(ang) * sp;
          }
          c.pos.x += c.vx * dt; c.pos.z += c.vz * dt;
          if (typeof pushOutBuildings === 'function') pushOutBuildings(c.pos, 0.4, c.pos.y);
          if (typeof groundAt === 'function') c.pos.y = damp(c.pos.y, groundAt(c.pos.x, c.pos.z, c.pos.y + 1), 12, dt);
          c.heading = angDamp(c.heading, Math.atan2(c.vx, c.vz), 10, dt);
          c.person.phase = (c.person.phase || 0) + dt * 11;
          pose(c.person, 'run', 1, tNow);

          // 잡았을 때!
          if (d < 2.1 && Math.abs(c.pos.y - pRef.y) < 2.4) {
            if (typeof Snd !== 'undefined') Snd.fanfare();
            if (typeof PS !== 'undefined') PS.burst(c.pos.x, c.pos.y + 1.2, c.pos.z, 50, ['#ffd23f', '#ff6fae', '#5be7ff', '#ffffff'], 7);
            save.stars = (save.stars | 0) + 2;
            if (typeof store === 'function') store();
            if (typeof renderMission === 'function') renderMission();
            if (typeof toast === 'function') toast('🎉 장난꾸러기 분신을 잡았어요! ⭐ +2');
            clearClones(true);
            return;
          }
        } else {
          // 따라쟁이 쌍둥이 모드: V자 대형으로 뒤를 따라다니며 포즈 복사
          const spread = (c.slot - (c.count - 1) / 2) * 1.5;
          const back = 2.5 + Math.abs(c.slot - (c.count - 1) / 2) * 0.7;
          const fx = Math.sin(P.heading), fz = Math.cos(P.heading);
          const rx = fz, rz = -fx;
          const tx = pRef.x - fx * back + rx * spread;
          const tz = pRef.z - fz * back + rz * spread;
          const ty = P.mode === 'fly' ? pRef.y - 0.3 : (typeof groundAt === 'function' ? groundAt(tx, tz, pRef.y + 1) : pRef.y);

          const beforeX = c.pos.x, beforeZ = c.pos.z;
          c.pos.x = damp(c.pos.x, tx, 6.5, dt);
          c.pos.z = damp(c.pos.z, tz, 6.5, dt);
          c.pos.y = damp(c.pos.y, ty, 8.5, dt);
          const spd = Math.hypot(c.pos.x - beforeX, c.pos.z - beforeZ) / Math.max(dt, 1e-3);
          c.heading = angDamp(c.heading, spd > 0.6 ? Math.atan2(c.pos.x - beforeX, c.pos.z - beforeZ) : P.heading, 10, dt);

          c.person.phase = (c.person.phase || 0) + dt * (3 + Math.min(spd, 10));
          if (P.mode === 'fly') pose(c.person, 'fly', 1, tNow);
          else if (spd > 5.5) pose(c.person, 'run', 1, tNow);
          else if (spd > 0.5) pose(c.person, 'walk', Math.min(1, spd / 4), tNow);
          else pose(c.person, 'idle', 1, tNow);
        }

        c.person.g.position.copy(c.pos);
        c.person.g.rotation.y = c.heading;
        const sc = P.scale || 1;
        c.person.g.scale.setScalar(sc);

        if (c.tag && typeof placeOver === 'function') {
          placeOver(c.tag, c.pos.x, c.pos.y + 2.25 * sc, c.pos.z, 0.9);
        }
        c.sayT -= dt;
        if (c.sayT <= 0) {
          c.sayT = rand(6, 12);
          if (typeof say === 'function') say(c, pick(DP.playMode === 'chase' ? CHASE_LINES : FOLLOW_LINES), 2.0);
        }
      }
    };
  }

  // 원격 친구의 도플갱어(분신) 동기화
  window.__myDoppelState = () => DP.clones.length ? [DP.clones.length, DP.playMode] : null;
  window.__syncPeerDoppel = (pr, dt, show) => {
    const info = show && Array.isArray(pr.dop) ? pr.dop : null;
    const n = info ? Math.min(3, info[0] | 0) : 0;
    const mode = info ? info[1] : 'follow';
    if (!pr._dops) pr._dops = [];
    if (n === 0 || pr._dopKey !== (pr.builtHero + '|' + n + '|' + mode)) {
      for (const d of pr._dops) { if (d.person && d.person.g && d.person.g.parent) d.person.g.parent.remove(d.person.g); }
      pr._dops = [];
      pr._dopKey = pr.builtHero + '|' + n + '|' + mode;
      for (let i = 0; i < n; i++) {
        const look = Object.assign({}, LOOK_DEFAULT, pr.look, { scale: 1 });
        const ht = HEROES[pr.ht] ? pr.ht : 'super';
        const p = makePerson(pr.hero ? heroLookFor(ht, look) : look);
        if (pr.hero) {
          if (typeof heroExtras === 'function') heroExtras(p, ht);
          if (window.__addHero3Suit) window.__addHero3Suit(p, ht, true);
        }
        scene.add(p.g);
        pr._dops.push({ person: p, pos: pr.pos.clone(), heading: pr.heading, slot: i });
      }
    }
    const tNow = performance.now() / 1000;
    for (let i = 0; i < pr._dops.length; i++) {
      const d = pr._dops[i];
      d.person.g.visible = show;
      if (!show) continue;
      const spread = (i - (n - 1) / 2) * 1.5;
      const back = mode === 'chase' ? -3.2 : (2.5 + Math.abs(i - (n - 1) / 2) * 0.7);
      const fx = Math.sin(pr.heading), fz = Math.cos(pr.heading);
      const tx = pr.pos.x - fx * back + fz * spread;
      const tz = pr.pos.z - fz * back - fx * spread;
      const bx = d.pos.x, bz = d.pos.z;
      d.pos.x = damp(d.pos.x, tx, 6.5, dt);
      d.pos.z = damp(d.pos.z, tz, 6.5, dt);
      d.pos.y = damp(d.pos.y, pr.pos.y, 8.5, dt);
      const spd = Math.hypot(d.pos.x - bx, d.pos.z - bz) / Math.max(dt, 1e-3);
      d.heading = angDamp(d.heading, spd > 0.6 ? Math.atan2(d.pos.x - bx, d.pos.z - bz) : pr.heading, 10, dt);
      d.person.g.position.copy(d.pos);
      d.person.g.rotation.y = d.heading;
      d.person.g.scale.setScalar(pr.sc || 1);
      d.person.phase = (d.person.phase || 0) + dt * (3 + Math.min(spd, 10));
      if (pr.mode === 'fly') pose(d.person, 'fly', 1, tNow);
      else if (spd > 5.5) pose(d.person, 'run', 1, tNow);
      else if (spd > 0.5) pose(d.person, 'walk', Math.min(1, spd / 4), tNow);
      else pose(d.person, 'idle', 1, tNow);
    }
  };
})();

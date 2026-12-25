'use strict';
// ===== 꼬마 시티 탐험: 그래픽 · 사운드 · 타격감(Game Juice) 업그레이드 =====
(() => {
  const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  // 1. 고해상도 텍스처 업그레이드 (기존 TEX 객체를 in-place로 교체해 모든 건물·도로·바닥에 즉시 반영)
  function upgradeTex(tex, size, draw) {
    if (!tex) return;
    if (IS_IOS && size > 256) size = 256;
    const c = document.createElement('canvas');
    c.width = size; c.height = size;
    draw(c.getContext('2d'), size);
    tex.image = c;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true;
  }

  if (typeof TEX !== 'undefined') {
    upgradeTex(TEX.asphalt, 512, (g, s) => {
      g.fillStyle = '#3f444e'; g.fillRect(0, 0, s, s);
      // 미세한 아스팔트 골재 질감
      for (let i = 0; i < 9000; i++) {
        g.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.14)';
        g.fillRect(Math.random() * s, Math.random() * s, 2, 2);
      }
      // 타이어 주행 흔적(미세한 어두운 띠)
      g.fillStyle = 'rgba(0,0,0,0.10)';
      g.fillRect(0, 84, s, 44); g.fillRect(0, s - 128, s, 44);
      // 선명한 가장자리 흰선 & 중앙 황색 점선
      g.fillStyle = '#f4f6f8'; g.fillRect(0, 16, s, 10); g.fillRect(0, s - 26, s, 10);
      g.fillStyle = '#ffd23f'; g.fillRect(0, s / 2 - 7, s * 0.52, 14);
    });

    upgradeTex(TEX.ground, 512, (g, s) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 6500; i++) {
        g.fillStyle = i % 2 ? 'rgba(0,45,0,0.065)' : 'rgba(255,255,255,0.45)';
        g.fillRect(Math.random() * s, Math.random() * s, 3, 3);
      }
      // 부드러운 잔디결
      g.strokeStyle = 'rgba(20,90,20,0.08)'; g.lineWidth = 2;
      for (let i = 0; i < 180; i++) {
        const x = Math.random() * s, y = Math.random() * s;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 3, y - 7); g.stroke();
      }
    });

    upgradeTex(TEX.tile, 256, (g, s) => {
      g.fillStyle = '#e0dcd2'; g.fillRect(0, 0, s, s);
      const cols = ['#e6e2d8', '#d9d5cb', '#e2ded4', '#dcd8ce'];
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        g.fillStyle = cols[(x * 3 + y) % cols.length];
        g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
      }
      g.fillStyle = '#b9b4a8';
      for (let i = 0; i < s; i += 64) { g.fillRect(0, i, s, 2); g.fillRect(i, 0, 2, s); }
    });

    upgradeTex(TEX.water, 512, (g, s) => {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 42; i++) {
        const x = Math.random() * s, y = Math.random() * s, w = 40 + Math.random() * 50;
        g.strokeStyle = i % 2 ? 'rgba(130,215,255,0.55)' : 'rgba(255,255,255,0.5)';
        g.lineWidth = 3;
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w * 0.5, y - 10, x + w, y); g.stroke();
      }
    });

    upgradeTex(TEX.facade, 256, (g, s) => {
      g.fillStyle = '#f6f7fa'; g.fillRect(0, 0, s, s);
      for (let i = 0; i < 320; i++) {
        g.fillStyle = i % 2 ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.4)';
        g.fillRect(Math.random() * s, Math.random() * s, 3, 3);
      }
      g.fillStyle = '#d5dbe6'; g.fillRect(34, 36, 188, 178);
      const gr = g.createLinearGradient(0, 48, 0, 204);
      gr.addColorStop(0, '#8ec2ff'); gr.addColorStop(0.55, '#4b79b8'); gr.addColorStop(1, '#263f6b');
      g.fillStyle = gr; g.fillRect(46, 48, 164, 154);
      g.fillStyle = 'rgba(255,255,255,0.32)';
      g.beginPath(); g.moveTo(46, 138); g.lineTo(136, 48); g.lineTo(170, 48); g.lineTo(46, 172); g.fill();
      g.fillStyle = '#d5dbe6'; g.fillRect(125, 48, 6, 154); g.fillRect(46, 122, 164, 5);
      g.fillStyle = '#bec5d1'; g.fillRect(28, 206, 200, 12);
    });
  }

  // 2. 금속·유리·자동차 반사용 경량 PMREM 환경맵 (1회 생성, iOS는 VRAM 절약을 위해 생략)
  try {
    if (!IS_IOS && THREE.PMREMGenerator && typeof renderer !== 'undefined' && typeof scene !== 'undefined') {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new THREE.Scene();
      const envGeo = new THREE.SphereGeometry(20, 16, 10);
      const pos = envGeo.attributes.position;
      const cols = new Float32Array(pos.count * 3);
      const topC = new THREE.Color(0x6ec6ff), midC = new THREE.Color(0xeef7ff), botC = new THREE.Color(0x7ca668), tmp = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const ny = pos.getY(i) / 20;
        if (ny >= 0) tmp.copy(midC).lerp(topC, Math.pow(ny, 0.7));
        else tmp.copy(midC).lerp(botC, Math.pow(-ny, 0.7));
        cols[i * 3] = tmp.r; cols[i * 3 + 1] = tmp.g; cols[i * 3 + 2] = tmp.b;
      }
      envGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      envScene.add(new THREE.Mesh(envGeo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
      scene.environment = pmrem.fromScene(envScene, 0.04).texture;
      envGeo.dispose(); pmrem.dispose();
    }
  } catch (e) {}

  // 3. 게임 오디오 · 다이나믹 BGM · 타격음 업그레이드
  if (typeof Snd !== 'undefined') {
    const origInit = Snd.init.bind(Snd);
    Snd.init = function () {
      const first = !this.ac;
      origInit();
      if (first && this.ac && this.master) {
        try {
          // 컴프레서 연결로 겹치는 효과음/BGM 찢어짐 방지 & 펀치감 향상
          const comp = this.ac.createDynamicsCompressor();
          comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 4;
          comp.attack.value = 0.005; comp.release.value = 0.15;
          this.master.disconnect();
          this.master.connect(comp);
          comp.connect(this.ac.destination);
          // 노이즈 버퍼(충돌음·드럼용)
          const nb = this.ac.createBuffer(1, this.ac.sampleRate * 0.4, this.ac.sampleRate);
          const nd = nb.getChannelData(0);
          for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
          this._noiseBuf = nb;
        } catch (e) {}
      }
    };

    Snd.noise = function (dur = 0.14, freq = 900, vol = 0.16, q = 1.2) {
      if (!this.ac || !this._noiseBuf) return;
      const t = this.ac.currentTime;
      const src = this.ac.createBufferSource(); src.buffer = this._noiseBuf;
      const f = this.ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
      const g = this.ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t); src.stop(t + dur + 0.02);
    };

    // 대결/탐험 상황에 맞춘 3트랙 신디사이저 BGM (리드 + 베이스/코드 + 퍼커션)
    const MEL_CHILL = [67, 0, 72, 76, 74, 72, 69, 0, 71, 72, 74, 0, 72, 0, 67, 0, 65, 0, 69, 72, 71, 69, 67, 0, 69, 71, 72, 74, 72, 0, 0, 0];
    const MEL_DUEL  = [72, 0, 75, 72, 79, 0, 77, 75, 72, 0, 74, 75, 77, 75, 74, 0, 72, 75, 79, 0, 82, 0, 79, 77, 75, 74, 72, 0, 79, 0, 72, 0];
    Snd.tick = function () {
      if (!this.ac || !this.music || this.ac.state !== 'running') return;
      const now = this.ac.currentTime;
      if (this.nextT < now) this.nextT = now + 0.05;
      const inDuel = !!(window.__duel && window.__duel.active);
      const mel = inDuel ? MEL_DUEL : MEL_CHILL;
      const stepDur = inDuel ? 0.165 : 0.22;
      while (this.nextT < now + 0.2) {
        const i = this.step % mel.length, d = this.nextT - now;
        if (mel[i]) {
          const fq = 440 * Math.pow(2, (mel[i] - 69) / 12);
          this.tone(fq, stepDur * 1.35, inDuel ? 'triangle' : 'sine', inDuel ? 0.18 : 0.20, 0, d, this.mus);
          this.tone(fq * 2, stepDur * 0.7, 'sine', 0.05, 0, d, this.mus);
        }
        // 베이스 & 킥/하이햇
        if (i % 4 === 0) {
          const bassNote = (inDuel ? [48, 51, 53, 55] : [48, 53, 55, 48])[(i / 8 | 0) % 4];
          this.tone(440 * Math.pow(2, (bassNote - 69) / 12), stepDur * 1.8, 'triangle', 0.14, 0, d, this.mus);
          // 킥
          this.tone(125, 0.09, 'sine', inDuel ? 0.22 : 0.12, 42, d, this.mus);
        } else if (i % 2 === 1 && inDuel) {
          // 대결 중 경쾌한 하이햇
          this.tone(4200, 0.03, 'square', 0.025, 2200, d, this.mus);
        }
        this.step++;
        this.nextT += stepDur;
      }
    };

    const origBump = Snd.bump.bind(Snd);
    Snd.bump = function () {
      origBump();
      this.tone(95, 0.18, 'triangle', 0.28, 36);
      this.noise(0.14, 700, 0.16, 1.0);
      if (window.__camShake) window.__camShake(0.32, 0.24);
    };

    const origLand = Snd.land.bind(Snd);
    Snd.land = function () {
      origLand();
      this.noise(0.12, 420, 0.12, 0.9);
      if (window.__camShake) window.__camShake(0.22, 0.2);
    };

    const origJump = Snd.jump.bind(Snd);
    Snd.jump = function () {
      origJump();
      this.tone(440, 0.14, 'sine', 0.08, 880, 0.03);
    };
  }

  // 4. 카메라 쉐이크 & 주행 먼지/스파크 이펙트
  let shakeMag = 0, shakeDur = 0, shakeLeft = 0;
  window.__camShake = (mag = 0.25, dur = 0.2) => {
    shakeMag = Math.max(shakeMag, mag);
    shakeDur = Math.max(shakeDur, dur);
    shakeLeft = Math.max(shakeLeft, dur);
  };

  if (typeof updateCamera === 'function') {
    const origUpdateCam = updateCamera;
    let lastT = performance.now();
    window.updateCamera = function (dt) {
      origUpdateCam(dt);
      if (shakeLeft > 0 && typeof camera !== 'undefined') {
        shakeLeft = Math.max(0, shakeLeft - dt);
        const k = shakeDur > 0 ? (shakeLeft / shakeDur) : 0;
        const amp = shakeMag * k * k;
        camera.position.x += (Math.random() - 0.5) * 2 * amp;
        camera.position.y += (Math.random() - 0.5) * 1.4 * amp;
        camera.position.z += (Math.random() - 0.5) * 2 * amp;
        if (shakeLeft === 0) { shakeMag = 0; shakeDur = 0; }
      }
      // 주행 중 고속 먼지/배기 스파크
      const now = performance.now();
      if (typeof playing !== 'undefined' && playing && typeof P !== 'undefined' && typeof PS !== 'undefined' && now - lastT > 75) {
        if (P.mode === 'drive' && P.vehicle && Math.abs(P.vehicle.v) > 9) {
          lastT = now;
          const v = P.vehicle, hx = Math.sin(v.heading), hz = Math.cos(v.heading);
          PS.emit(v.pos.x - hx * 1.4, v.y + 0.2, v.pos.z - hz * 1.4, 1, 0xdde3ec, 1.2, 0.32, 0.28);
        } else if (window.__duel && window.__duel.active && window.__duel.kind === 'bumper' && P.pos) {
          lastT = now;
          PS.emit(P.pos.x, P.pos.y + 0.18, P.pos.z, 1, 0x62d9ff, 1.6, 0.28, 0.22);
        }
      }
    };
  }

  // 5. 기본 아바타 카툰 셰이딩 + 외곽선 + 눈 깜빡임 + 자연스러운 대기/이모트 모션
  const AV_TOON = (() => {
    const data = new Uint8Array([98, 98, 98, 255, 168, 168, 168, 255, 228, 228, 228, 255, 255, 255, 255, 255]);
    const t = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
    t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
    return t;
  })();
  const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x202438, side: THREE.BackSide });
  const toonMatCache = new WeakMap();
  function toToonMat(m) {
    if (!m || m.isMeshToonMaterial || m.transparent || m.metalness > 0.35) return m;
    if (toonMatCache.has(m)) return toonMatCache.get(m);
    const tm = new THREE.MeshToonMaterial({
      color: m.color ? m.color.clone() : 0xffffff,
      map: m.map || null,
      gradientMap: AV_TOON,
      side: m.side,
    });
    toonMatCache.set(m, tm);
    return tm;
  }

  if (typeof makePerson === 'function') {
    const _mpUpg = makePerson;
    makePerson = function (look) {
      const p = _mpUpg(look);
      if (!p || !p.b) return p;
      // 카툰 셰이딩 적용 (투명/금속 장식 제외)
      p.b.traverse(o => {
        if (o.isMesh && o.material && !o.userData._noToon) o.material = toToonMat(o.material);
      });
      // 머리 & 몸통에 깔끔한 카툰 외곽선 추가
      if (p.head && p.head.geometry) {
        const ho = new THREE.Mesh(p.head.geometry, OUTLINE_MAT);
        ho.scale.setScalar(1.045); ho.userData._noToon = true; p.head.add(ho);
        // 눈 깜빡임용 피부색 눈꺼풀
        const lidM = new THREE.MeshBasicMaterial({ color: (p.o && p.o.skin) || '#f5c9a3' });
        const lidGeo = new THREE.PlaneGeometry(0.11, 0.085);
        const lL = new THREE.Mesh(lidGeo, lidM); lL.position.set(0.095, 0.035, 0.295); lL.scale.y = 0.01; lL.visible = false;
        const lR = new THREE.Mesh(lidGeo, lidM); lR.position.set(-0.095, 0.035, 0.295); lR.scale.y = 0.01; lR.visible = false;
        p.head.add(lL, lR);
        p._blink = [lL, lR];
      }
      if (p.torso && p.torso.geometry) {
        const to = new THREE.Mesh(p.torso.geometry, OUTLINE_MAT);
        to.scale.set(1.055, 1.03, 1.07); to.userData._noToon = true; p.torso.add(to);
      }
      return p;
    };
  }

  // 이모트 상태 및 HUD/생성기 버튼
  let emoteKind = '', emoteUntil = 0;
  window.__myEmote = () => emoteUntil > performance.now() ? emoteKind : '';
  const EMOTES = ['dance', 'cheer', 'wave'];
  let emoteIdx = 0;

  if (typeof pose === 'function') {
    const _poseUpg = pose;
    pose = function (p, kind, amt = 1, t = 0) {
      // 플레이어 본인이 서 있을 때 이모트 중이면 이모트 포즈로 덮어씀
      if (typeof P !== 'undefined' && p === P.mesh && kind === 'idle' && emoteUntil > performance.now()) {
        kind = emoteKind;
      }
      _poseUpg(p, kind, amt, t);
      if (!p) return;
      // 자연스러운 대기 두리번거림
      if (kind === 'idle' && p.head) {
        p.head.rotation.y = Math.sin(t * 1.15 + (p.phase || 0)) * 0.14;
      } else if (kind === 'dance' && p.b) {
        p.b.rotation.y = Math.sin(t * 7) * 0.35;
        p.b.position.y = 1.0 + Math.abs(Math.sin(t * 8)) * 0.12;
        if (p.armL && p.armR) {
          p.armL.rotation.z = 1.6 + Math.sin(t * 10) * 0.7;
          p.armR.rotation.z = -1.6 + Math.sin(t * 10) * 0.7;
        }
        if (p.legL && p.legR) {
          p.legL.rotation.x = Math.sin(t * 8) * 0.45;
          p.legR.rotation.x = -Math.sin(t * 8) * 0.45;
        }
      } else if (p.b && kind !== 'fly' && kind !== 'swim') {
        p.b.rotation.y = 0;
        if (p.head && kind !== 'idle') p.head.rotation.y = 0;
      }
      // 눈 깜빡임 (3.4초마다 130ms)
      if (p._blink) {
        const cyc = ((t + (p.phase || 0)) % 3.4);
        const shut = cyc < 0.13;
        p._blink[0].visible = p._blink[1].visible = shut;
        if (shut) { p._blink[0].scale.y = p._blink[1].scale.y = 1; }
      }
    };
  }

  // HUD에 빠른 이모트(춤/인사/만세) 버튼 추가
  const tl = document.querySelector('#hud .tl');
  if (tl && !$('emoteBtn')) {
    const eb = document.createElement('button');
    eb.id = 'emoteBtn';
    eb.className = 'ib glass';
    eb.title = '이모트 (춤/인사)';
    eb.textContent = '💃';
    eb.addEventListener('click', () => {
      if (typeof Snd !== 'undefined') Snd.pop();
      emoteKind = EMOTES[emoteIdx++ % EMOTES.length];
      emoteUntil = performance.now() + 2600;
      if (typeof P !== 'undefined' && typeof PS !== 'undefined' && P.pos) {
        PS.emit(P.pos.x, P.pos.y + 1.5, P.pos.z, 10, 0xffd23f, 2.5, 0.6, 0.25);
      }
    });
    tl.appendChild(eb);
  }

  // 캐릭터 만들기 미리보기에서도 춤/달리기/만세 모션 미리보기 지원
  let crPose = 'idle';
  if (typeof renderCreator === 'function') {
    const _rcUpg = renderCreator;
    renderCreator = function (dt) {
      _rcUpg(dt);
      if (typeof CR !== 'undefined' && CR.open && CR.person) {
        CR.person.phase = (CR.person.phase || 0) + dt * (crPose === 'run' ? 9 : 4);
        pose(CR.person, crPose, 1, performance.now() / 1000);
      }
    };
  }
  const cleft = document.querySelector('#creator .cleft');
  if (cleft && !$('crPoseBar')) {
    const bar = document.createElement('div');
    bar.id = 'crPoseBar';
    bar.style.cssText = 'display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;justify-content:center';
    [['idle', '🧍 대기'], ['run', '🏃 달리기'], ['dance', '💃 춤'], ['cheer', '🎉 만세']].forEach(([k, lb]) => {
      const b = document.createElement('button');
      b.className = 'pill';
      b.style.cssText = 'padding:4px 10px;font-size:12px';
      b.textContent = lb;
      b.addEventListener('click', () => { if (typeof Snd !== 'undefined') Snd.click(); crPose = k; });
      bar.appendChild(b);
    });
    cleft.appendChild(bar);
  }
})();

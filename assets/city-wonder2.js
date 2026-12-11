'use strict';
// ===== 꼬마 시티 탐험 (신기한 마을 2): 기차 · 앵무새 · 주민 부탁과 자라는 마을 · 아기 동물 구조대 · 축제 =====

// ---------- 🚂 꼬마 기관사 ----------
const TR = { path: [], len: 0, st: [], s: 0, v: 0, cars: [], wait: 0, chugD: 0, riders: 0, tunnel: null, told: false };
const ST_NAMES = ['해님역', '달님역', '별님역', '구름역'];
function trainAt(s) {
  const n = TR.path.length, f = ((s % TR.len) + TR.len) % TR.len / TR.len * n, i = Math.floor(f) % n, a = TR.path[i], b = TR.path[(i + 1) % n], t = f - Math.floor(f);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])];
}
function trainBuild() {
  const d = 30, lo = -world.RW / 2 - d, hi = world.size + world.RW / 2 + d, R = 14, pts = [];
  const line = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 2); for (let i = 0; i < n; i++) pts.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n]); };
  const arc = (cx, cz, a0) => { for (let i = 0; i < 11; i++) { const a = a0 + i / 11 * Math.PI / 2; pts.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); } };
  line(lo + R, lo, hi - R, lo); arc(hi - R, lo + R, -Math.PI / 2);
  line(hi, lo + R, hi, hi - R); arc(hi - R, hi - R, 0);
  line(hi - R, hi, lo + R, hi); arc(lo + R, hi - R, Math.PI / 2);
  line(lo, hi - R, lo, lo + R); arc(lo + R, lo + R, Math.PI);
  TR.path = pts; TR.len = 0;
  const cum = [0];
  for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; TR.len += Math.hypot(b[0] - a[0], b[1] - a[1]); cum.push(TR.len); }
  // 길이가 고르게 나오도록 다시 나눠요
  const even = [], n = Math.round(TR.len / 2);
  for (let k = 0, i = 0; k < n; k++) { const t = k / n * TR.len; while (cum[i + 1] < t) i++; const a = pts[i], b = pts[(i + 1) % pts.length], f = (t - cum[i]) / ((cum[i + 1] - cum[i]) || 1); even.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  TR.path = even;
  const b = new Batch(), gl = new Batch(), step = TR.len / n;
  for (let k = 0; k < n; k++) {
    const [x, z, h] = trainAt((k + 0.5) * step);
    b.add(G.box, M(x, 0.03, z, 3.0, 0.06, step + 0.05, h), C(k % 2 ? '#b9b2a6' : '#aaa397'));
    b.add(G.box, M(x, 0.1, z, 2.3, 0.1, 0.34, h), C('#7a5230'));
    for (const s of [-0.72, 0.72]) b.add(G.box, M(x + Math.cos(h) * s, 0.2, z - Math.sin(h) * s, 0.12, 0.12, step + 0.06, h), C('#5b6474'));
  }
  // 기차역 4곳 (마을 쪽에 승강장)
  const mid = (lo + hi) / 2;
  TR.st = [[mid, lo, 0, 1], [hi, mid, -1, 0], [mid, hi, 0, -1], [lo, mid, 1, 0]].map(([x, z, ix, iz], i) => {
    let best = 0, bd = 1e9; for (let k = 0; k < n; k++) { const p = TR.path[k], q = Math.hypot(p[0] - x, p[1] - z); if (q < bd) { bd = q; best = k; } }
    const px = x + ix * 3.6, pz = z + iz * 3.6, ry = Math.atan2(ix, iz), along = ix === 0;
    b.add(G.box, M(px, 0.08, pz, along ? 12 : 3.6, 0.16, along ? 3.6 : 12), C('#e9e2d4'));
    b.add(G.box, M(px - ix * 1.6, 0.18, pz - iz * 1.6, along ? 12 : 0.35, 0.05, along ? 0.35 : 12), C('#ffd23f'));
    for (const e of [-5, 5]) b.add(G.cyl, M(px + (along ? e : ix * 1.2), 2.0, pz + (along ? iz * 1.2 : e), 0.22, 2.8, 0.22), C('#ffffff'));
    b.add(G.box, M(px + ix * 0.6, 3.5, pz + iz * 0.6, along ? 12.6 : 4.4, 0.25, along ? 4.4 : 12.6), C(['#ff6fae', '#3d9bff', '#ffb020', '#34c759'][i]));
    b.add(G.box, M(px + ix * 1.3, 1.0, pz + iz * 1.3, along ? 3 : 0.6, 0.12, along ? 0.6 : 3), C('#c0834a'));
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.54), signMat(`🚉 ${ST_NAMES[i]}`, '#2f5bea', '#ffffff')); sg.position.set(px + ix * 0.3, 2.7, pz + iz * 0.3); sg.rotation.y = ry; WON.g.add(sg);
    const sg2 = sg.clone(); sg2.rotation.y = ry + Math.PI; WON.g.add(sg2);
    return { i, x: px, z: pz, s: best * step, name: ST_NAMES[i], pass: 2 + (i % 3), t: 0, out: [x - ix * 0, z - iz * 0], ix, iz };
  });
  // 터널 (북쪽 길 가운데와 역 사이)
  const ts = TR.st[0].s + TR.len * 0.11, [tx, tz, th] = trainAt(ts);
  for (let k = -4; k <= 4; k++) {
    const [x, z, h] = trainAt(ts + k * 2.2);
    for (const s of [-1.9, 1.9]) b.add(G.box, M(x + Math.cos(h) * s, 1.7, z - Math.sin(h) * s, 0.5, 3.4, 2.3, h), C('#8a8f9c'));
    b.add(G.box, M(x, 3.6, z, 4.4, 0.5, 2.3, h), C('#8a8f9c'));
    b.add(G.sph, M(x, 3.6, z, 7.5, 4.2 + Math.sin(k) * 0.8, 3.4, h), C(k % 2 ? '#6cc644' : '#5cb53a'));
  }
  TR.tunnel = { s: ts, x: tx, z: tz };
  wonMesh(b);
  // 기관차와 객차
  TR.cars = [];
  const loco = new Batch(), lg = new Batch();
  loco.add(G.box, M(0, 0.75, 0, 1.9, 0.5, 4.2), C('#c62f3f'));
  loco.add(G.cyl, M(0, 1.5, 0.5, 1.5, 2.6, 1.5, 0, Math.PI / 2), C('#2d3440'));
  loco.add(G.cyl, M(0, 2.5, 1.4, 0.5, 0.9, 0.5), C('#2d3440')); loco.add(G.cyl, M(0, 3.0, 1.4, 0.75, 0.25, 0.75), C('#c62f3f'));
  loco.add(G.ball, M(0, 2.35, 0.3, 0.6, 0.5, 0.6), C('#ffd23f'));
  loco.add(G.box, M(0, 1.9, -1.35, 1.9, 1.9, 1.5), C('#c62f3f')); loco.add(G.box, M(0, 2.95, -1.35, 2.2, 0.2, 1.9), C('#ffd23f'));
  for (const s of [-1, 1]) { lg.add(G.box, M(s * 0.96, 2.1, -1.35, 0.05, 0.8, 0.9), C('#bfe8ff')); for (const z of [-1.4, 0, 1.3]) loco.add(G.cyl, M(s * 0.95, 0.55, z, 1.05, 0.2, 1.05, 0, 0, Math.PI / 2), C('#2d3440')); }
  loco.add(G.cyl, M(0, 1.5, 1.82, 1.3, 0.08, 1.3, 0, Math.PI / 2), C('#f4f6fb'));
  for (const s of [-0.3, 0.3]) loco.add(G.ball, M(s, 1.7, 1.9, 0.26, 0.3, 0.1), C('#1b1f2a'));
  loco.add(G.ball, M(0, 1.3, 1.9, 0.5, 0.2, 0.08), C('#ff6fae'));
  loco.add(G.box, M(0, 0.45, 2.3, 1.7, 0.5, 0.5), C('#ffd23f'));
  const mk = (bt, glb) => { const g = new THREE.Group(); const m = new THREE.Mesh(ownGeo(bt.build()), solidMat); m.castShadow = true; g.add(m); if (glb && !glb.empty) g.add(new THREE.Mesh(ownGeo(glb.build()), glowMat)); WON.g.add(g); TR.cars.push(g); };
  mk(loco, lg);
  for (const col of ['#3d9bff', '#34c759', '#ffb020']) {
    const c = new Batch(), cg = new Batch();
    c.add(G.box, M(0, 0.75, 0, 1.9, 0.4, 3.8), C('#5b6474')); c.add(G.box, M(0, 1.75, 0, 1.9, 1.7, 3.6), C(col)); c.add(G.box, M(0, 2.7, 0, 2.1, 0.2, 3.9), C('#ffffff'));
    for (const s of [-1, 1]) { for (const z of [-1.1, 0, 1.1]) cg.add(G.box, M(s * 0.96, 2.0, z, 0.05, 0.7, 0.8), C('#bfe8ff')); for (const z of [-1.2, 1.2]) c.add(G.cyl, M(s * 0.95, 0.5, z, 0.9, 0.2, 0.9, 0, 0, Math.PI / 2), C('#2d3440')); }
    mk(c, cg);
  }
  TR.s = TR.st[0].s; TR.v = 0; TR.wait = 3; TR.riders = 0;
}
function trainWhistle() { Snd.tone(880, 0.5, 'square', 0.07); Snd.tone(1108, 0.5, 'square', 0.06); Snd.tone(880, 0.35, 'square', 0.07, 0, 0.6); Snd.tone(1108, 0.35, 'square', 0.06, 0, 0.6); }
function trainBoard(st) {
  TR.s = st.s; TR.v = 0; TR.wait = 0; P.mode = 'train'; P.vel.set(0, 0, 0); P.run = false; uiKey = '';
  wonAnimal(null);
  trainWhistle(); cam.tDist = 16;
  toast('🚂 내가 기관사! 조이스틱을 위로 밀면 출발~ 칙칙폭폭!');
  TR.lastSt = st;
  setTimeout(() => { if (P.mode === 'train') trainStation(st); }, 600);
}
function trainLeave() {
  const [x, z, h] = trainAt(TR.s), cx = world.size / 2, cz = world.size / 2, dl = Math.hypot(cx - x, cz - z) || 1;
  P.mode = 'walk'; P.pos.set(x + (cx - x) / dl * 3.4, 0, z + (cz - z) / dl * 3.4); P.pos.y = groundAt(P.pos.x, P.pos.z); P.vel.set(0, 0, 0); P.onGround = true;
  P.person.g.rotation.set(0, P.heading, 0); TR.v = 0; TR.wait = 4; cam.tDist = 8; uiKey = '';
  toast('🚉 기차에서 내렸어요');
}
function trainStation(st) {
  let msg = '', star = false;
  if (TR.riders > 0) { msg += `손님 ${TR.riders}명이 내렸어요! `; TR.riders = 0; SW.rides++; save.stars = (save.stars | 0) + 1; star = true; }
  if (st.pass > 0) { TR.riders = st.pass; msg += `새 손님 ${st.pass}명이 탔어요!`; st.pass = 0; st.t = 40; }
  if (!msg) return;
  Snd.bell(); P.cheerT = 1; store(); if (typeof renderMission === 'function') renderMission();
  toast(`🚉 ${st.name} · ${msg}${star ? ' ⭐ +1' : ''}`);
  PS.burst(st.x, 1.6, st.z, 30, ['#ffd23f', '#ffffff', '#7fe8ff'], 4);
}
function trainTick(dt) {
  if (!TR.path.length) return;
  const driving = P.mode === 'train';
  for (const st of TR.st) if (st.pass === 0 && (st.t -= dt) <= 0) st.pass = 2 + Math.floor(Math.random() * 3);
  if (driving) {
    const inp = moveInput();
    const want = inp.y < -0.15 ? 18 * Math.min(1, -inp.y * 1.3) : inp.y > 0.3 ? 0 : Math.max(0, TR.v - dt * 1.2);
    TR.v = damp(TR.v, want, inp.y > 0.3 ? 2.5 : 0.9, dt);
    for (const st of TR.st) { const ds = Math.abs(((TR.s - st.s + TR.len * 1.5) % TR.len) - TR.len / 2); if (ds < 5 && TR.v < 1.2 && (st.pass > 0 || TR.riders > 0) && st !== TR.lastSt) { TR.lastSt = st; trainStation(st); } else if (ds > 12 && TR.lastSt === st) TR.lastSt = null; }
  } else {
    // 친구가 기차를 몰면 그 기차를 따라가요
    const rp = remoteTrain();
    if (rp) { let ds = ((rp.tr[0] - TR.s) % TR.len + TR.len * 1.5) % TR.len - TR.len / 2; TR.s += Math.abs(ds) > 30 ? ds : ds * Math.min(1, dt * 6); TR.v = rp.tr[1]; TR.wait = 2; }
    // 아무도 안 탈 때는 혼자 천천히 돌아요
    else if (TR.wait > 0) { TR.wait -= dt; TR.v = damp(TR.v, 0, 3, dt); }
    else {
      TR.v = damp(TR.v, 7, 0.8, dt);
      for (const st of TR.st) { const ds = ((st.s - TR.s) % TR.len + TR.len) % TR.len; if (ds < 0.6) { TR.wait = 4; TR.s = st.s + 0.7; } }
    }
  }
  TR.s = (TR.s + TR.v * dt + TR.len) % TR.len;
  TR.cars.forEach((g, i) => { const [x, z, h] = trainAt(TR.s - i * 4.7); g.position.set(x, 0.12, z); g.rotation.y = h; });
  const [lx, lz, lh] = trainAt(TR.s), near = Math.hypot(lx - P.pos.x, lz - P.pos.z) < 60;
  if (TR.v > 0.8 && near) {
    TR.chugD += TR.v * dt;
    if (TR.chugD > 2.6) { TR.chugD = 0; Snd.tone(110, 0.09, 'sawtooth', driving ? 0.09 : 0.03, 70); PS.emit(lx + Math.sin(lh) * 1.4, 3.4, lz + Math.cos(lh) * 1.4, rand(-0.3, 0.3), 2.5, rand(-0.3, 0.3), 1.2, '#e6e8ee'); }
  }
  if (driving) {
    const p = P.person;
    P.pos.set(lx - Math.sin(lh) * 1.35, 1.75, lz - Math.cos(lh) * 1.35); P.heading = lh; P.onGround = true;
    p.g.position.copy(P.pos); p.g.rotation.set(0, lh, 0); pose(p, 'sit', 1, time);
    p.armL.rotation.z = 0.5; p.armR.rotation.z = -0.5; p.armL.rotation.x = p.armR.rotation.x = -1.1;
    cam.yaw = angDamp(cam.yaw, lh + Math.PI, 2.5, dt);
    $('speed').classList.remove('hidden'); $('speed').innerHTML = `🚂 ${Math.round(TR.v * 4)} <small>km/h</small>${TR.riders ? ` · 🙋 ${TR.riders}` : ''}`;
    const dt2 = Math.abs(((TR.s - TR.tunnel.s + TR.len * 1.5) % TR.len) - TR.len / 2);
    if (dt2 < 9 && !TR.inTun) { TR.inTun = true; trainWhistle(); say(P, '터널이다! 뿌뿌~ 🚇', 1.6); } else if (dt2 > 14) TR.inTun = false;
  }
}

// ---------- 🦜 말 따라 하는 앵무새 ----------
const PR = { g: null, pos: null, home: null, wings: [], head: null, t: 0, talk: 0, dance: 0, shoulder: false, buf: null, rec: false, voice: 'chip' };
function parrotBuild(spot) {
  const [x, y, z] = spot, b = new Batch();
  b.add(G.cyl, M(x, y + 0.9, z, 0.12, 1.8, 0.12), C('#8a5a1a')); b.add(G.cyl, M(x, y + 1.8, z, 0.1, 1.5, 0.1, 0, 0, Math.PI / 2), C('#8a5a1a')); b.add(G.cyl, M(x, y + 0.06, z, 1.0, 0.12, 1.0), C('#c0834a'));
  wonMesh(b);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), signMat('🦜 말하는 앵무새', '#e8384f', '#ffffff')); sg.position.set(x, y + 0.55, z + 0.6); WON.g.add(sg);
  const g = new THREE.Group(), pb = new Batch(), Rd = C('#e8384f');
  pb.add(G.ball, M(0, 0.32, 0, 0.42, 0.56, 0.44), Rd); pb.add(G.ball, M(0, 0.3, 0.1, 0.3, 0.4, 0.3), C('#ffd23f'));
  for (let k = -1; k <= 1; k++) pb.add(G.box, M(k * 0.08, 0.0, -0.3, 0.07, 0.03, 0.6, 0, -0.5), C(['#3d9bff', '#e8384f', '#34c759'][k + 1]));
  for (const s of [-1, 1]) pb.add(G.cyl, M(s * 0.1, 0.03, 0.05, 0.04, 0.1, 0.04), C('#6b7280'));
  g.add(new THREE.Mesh(ownGeo(pb.build()), solidMat));
  const head = new THREE.Group(), hb = new Batch(); head.position.set(0, 0.68, 0.06);
  hb.add(G.ball, M(0, 0, 0, 0.36, 0.34, 0.36), Rd); hb.add(G.cone, M(0, -0.04, 0.22, 0.14, 0.22, 0.14, 0, Math.PI / 2 + 0.5), C('#ffb020'));
  for (const s of [-1, 1]) { hb.add(G.ball, M(s * 0.13, 0.04, 0.12, 0.13, 0.13, 0.06), C('#ffffff')); hb.add(G.ball, M(s * 0.15, 0.04, 0.15, 0.05, 0.06, 0.03), C('#1b1f2a')); }
  for (let k = 0; k < 3; k++) hb.add(G.cone, M(0, 0.2, -0.05 - k * 0.07, 0.06, 0.2, 0.06, 0, -0.5 - k * 0.3), C('#ffd23f'));
  head.add(new THREE.Mesh(ownGeo(hb.build()), solidMat)); g.add(head);
  const wb = new Batch(); wb.add(G.ball, M(0.02, -0.16, 0, 0.1, 0.42, 0.32), C('#3d9bff')); wb.add(G.ball, M(0.03, -0.3, 0, 0.08, 0.22, 0.26), C('#34c759'));
  const wgeo = ownGeo(wb.build());
  PR.wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * 0.2, 0.5, 0); const m = new THREE.Mesh(wgeo, solidMat); m.scale.x = s; w.add(m); g.add(w); return w; });
  g.scale.setScalar(1.25); g.position.set(x, y + 1.86, z); WON.g.add(g);
  Object.assign(PR, { g, head, pos: g.position, home: [x, y + 1.86, z], shoulder: false, talk: 0, dance: 0 });
}
function parrotSquawk(n = 3) { for (let i = 0; i < n; i++) Snd.tone(rand(900, 1500), 0.12, 'sawtooth', 0.06, rand(1200, 2200), i * 0.16); }
function parrotFallback(why) {
  PR.rec = false;
  const line = pick([`${myName()} 최고! 최고!`, '안녕! 안녕! 반가워!', '과자 줘! 과자 줘! 🍪', '사랑해! 사랑해! 💗', '칙칙폭폭! 뿌뿌~']);
  parrotSquawk(4); PR.talk = 1.6; say(PR, `🦜 ${line}`, 2.6);
  if (why) toast(why);
}
async function parrotRecord() {
  Snd.init();
  if (PR.rec) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !Snd.ac) { parrotFallback('🎤 마이크를 쓸 수 없어서 앵무새가 대신 말해요'); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { parrotFallback('🎤 마이크 허락을 누르면 내 말을 따라 해요!'); return; }
  const ac = Snd.ac, src = ac.createMediaStreamSource(stream), proc = ac.createScriptProcessor(4096, 1, 1), mute = ac.createGain(), chunks = [];
  let n = 0; const max = Math.floor(ac.sampleRate * 3);
  mute.gain.value = 0;
  proc.onaudioprocess = e => { if (n < max) { const d = e.inputBuffer.getChannelData(0); chunks.push(new Float32Array(d)); n += d.length; } };
  src.connect(proc); proc.connect(mute); mute.connect(ac.destination);
  const wasMuted = Snd.muted; PR.rec = true; Snd.setMuted(true);
  toast('🎤 지금 말해 봐요! (3초)'); say(PR, '듣고 있어! 👂', 3);
  setTimeout(() => {
    try { src.disconnect(); proc.disconnect(); mute.disconnect(); } catch (e) {}
    stream.getTracks().forEach(t => t.stop());
    Snd.setMuted(wasMuted);
    PR.rec = false;
    const len = Math.min(n, max); if (len < 2000) { parrotFallback(); return; }
    const data = new Float32Array(len); let o = 0, peak = 0;
    for (const c of chunks) { for (let i = 0; i < c.length && o < len; i++, o++) { data[o] = c[i]; const a = Math.abs(c[i]); if (a > peak) peak = a; } }
    if (peak < 0.02) { parrotFallback('🦜 잘 안 들렸어요. 더 크게 말해 봐요!'); return; }
    // 조용한 앞뒤는 잘라 내고 소리를 키워요
    let a = 0, b = len - 1; const th = peak * 0.12;
    while (a < b && Math.abs(data[a]) < th) a++; while (b > a && Math.abs(data[b]) < th) b--;
    a = Math.max(0, a - 2000); b = Math.min(len - 1, b + 3000);
    const buf = ac.createBuffer(1, b - a + 1, ac.sampleRate), ch = buf.getChannelData(0), gain = Math.min(8, 0.9 / peak);
    for (let i = a; i <= b; i++) ch[i - a] = data[i] * gain;
    PR.buf = buf; parrotPlay('chip');
    if (!SW.wx.parrot) { SW.wx.parrot = 1; wonStars(2, '🦜 앵무새가 내 말을 따라 했어요! ⭐ +2'); }
  }, 3150);
}
function parrotPlay(voice) {
  if (!PR.buf || !Snd.ac) { parrotFallback(); return; }
  PR.voice = voice;
  const ac = Snd.ac, s = ac.createBufferSource(), rate = { chip: 1.65, baby: 1.3, giant: 0.62, robot: 1 }[voice] || 1.5;
  s.buffer = PR.buf; s.playbackRate.value = rate;
  const out = ac.createGain(); out.gain.value = Snd.muted ? 0 : 1.4; out.connect(ac.destination);
  if (voice === 'robot') {
    const g = ac.createGain(), osc = ac.createOscillator(); g.gain.value = 0; osc.type = 'square'; osc.frequency.value = 62;
    osc.connect(g.gain); s.connect(g); g.connect(out); osc.start(); osc.stop(ac.currentTime + PR.buf.duration + 0.2);
  } else s.connect(out);
  s.start();
  PR.talk = PR.buf.duration / rate + 0.2;
  say(PR, { chip: '🦜 (따라 하는 중) ♪', baby: '👶 응애 목소리~', giant: '👹 쿵쿵 거인 목소리', robot: '🤖 삐리삐리 로봇 목소리' }[voice], PR.talk + 0.4);
}
function parrotSing() {
  const mel = [523, 587, 659, 523, 659, 698, 784, 0, 784, 880, 784, 698, 659, 523, 587, 523];
  mel.forEach((f, i) => { if (f) Snd.tone(f * 2, 0.2, 'square', 0.05, 0, i * 0.24); });
  PR.dance = mel.length * 0.24 + 0.5; PR.talk = PR.dance; say(PR, '🎵 랄랄라~ 같이 춤춰요!', 3); P.cheerT = PR.dance;
}
function parrotMenu() {
  const opts = [
    { icon: '🎤', label: '내 말 따라 해', sub: '3초 동안 말하면 따라 해요', fn: parrotRecord },
    { icon: '🎵', label: '노래해 줘', sub: '앵무새랑 신나게 춤춰요', fn: parrotSing },
    { icon: PR.shoulder ? '🪵' : '🧡', label: PR.shoulder ? '횃대에 내려놓기' : '어깨에 태우기', sub: PR.shoulder ? '집으로 돌아가요' : '어디든 같이 가요', fn: () => { PR.shoulder = !PR.shoulder; parrotSquawk(2); toast(PR.shoulder ? '🦜 앵무새가 어깨에 앉았어요!' : '🦜 앵무새가 횃대로 돌아갔어요'); if (!PR.shoulder) PR.pos.set(...PR.home); } },
  ];
  if (PR.buf) for (const [v, icon, label] of [['chip', '🐿️', '다람쥐 목소리'], ['baby', '👶', '아기 목소리'], ['giant', '👹', '거인 목소리'], ['robot', '🤖', '로봇 목소리']]) opts.push({ icon, label, sub: '방금 한 말을 다시 들어요', fn: () => parrotPlay(v) });
  sheet('🦜 앵무새랑 무엇을 할까요?', opts);
}
function parrotTick(dt) {
  if (!PR.g) return;
  PR.t += dt;
  if (PR.shoulder) {
    if (!inTown() || P.mode === 'drive' || P.mode === 'train') PR.g.visible = P.mode === 'train' && inTown();
    else PR.g.visible = true;
    const sc = WON.animal ? ANIMALS[WON.animal].sc * 0.5 : 1;
    PR.pos.set(P.pos.x + Math.cos(P.heading) * 0.42, P.pos.y + (WON.animal ? 1.0 * sc : 1.42) + (P.mode === 'train' ? 0.2 : 0), P.pos.z - Math.sin(P.heading) * 0.42);
    PR.g.rotation.y = P.heading;
    if (PR.buf && PR.talk <= 0 && Math.random() < dt * 0.03 && inTown()) parrotPlay(PR.voice);
  } else { PR.g.visible = true; PR.g.rotation.y = Math.atan2(P.pos.x - PR.pos.x, P.pos.z - PR.pos.z); }
  const talking = PR.talk > 0; if (talking) PR.talk -= dt;
  PR.head.rotation.x = talking ? Math.sin(PR.t * 22) * 0.25 : Math.sin(PR.t * 1.3) * 0.08; PR.head.rotation.z = Math.sin(PR.t * 0.9) * 0.15;
  const fl = PR.dance > 0 ? Math.sin(PR.t * 18) * 0.9 + 0.9 : talking ? Math.abs(Math.sin(PR.t * 14)) * 0.5 : 0.04;
  PR.wings[0].rotation.z = -fl; PR.wings[1].rotation.z = fl;
  if (PR.dance > 0) {
    PR.dance -= dt; if (!PR.shoulder) PR.g.position.y = PR.home[1] + Math.abs(Math.sin(PR.t * 9)) * 0.2;
    for (const ped of world.peds) if (ped.person.g.visible && ped.mode === 'path' && ped.pos.distanceTo(P.pos) < 14) { pose(ped.person, 'cheer', 1, time); ped.t = 0.5; }
    if (Math.random() < dt * 8) PS.emit(PR.pos.x + rand(-1, 1), PR.pos.y + 0.6, PR.pos.z + rand(-1, 1), 0, 1.5, 0, 0.9, pick(['#ff6fae', '#ffd23f', '#7fe8ff']));
  }
}

// ---------- 🏘️ 주민 부탁과 자라나는 마을 ----------
const TOWN_LV = [[0, '🌱', '새싹 마을'], [1, '🌷', '꽃 마을'], [3, '⛲', '분수 마을'], [6, '🗿', '고마운 마을'], [10, '🎈', '축제 마을'], [15, '🏰', '꿈의 마을']];
const townLevel = () => { let l = 0; TOWN_LV.forEach((t, i) => { if (SW.help >= t[0]) l = i; }); return l; };
const RQ = { cur: null, t: 12, cat: null, balloon: null, built: -1, fountain: null };
function townBuild() {
  const lv = townLevel(), [sx, , sz] = spawnPoint(), r = srand(31);
  const spots = []; for (let i = 0; i < 5; i++) { let s = null; for (let k = 0; k < 40 && !s; k++) { const q = wonSpot(r, 'ground', [sx, sz], 16 + k); if (q && Math.hypot(q[0] - sx, q[2] - sz) > 3.5 && spots.every(o => Math.hypot(o[0] - q[0], o[2] - q[2]) > 4.5)) s = q; } spots.push(s || [sx + 5 + i * 2, baseGround(sx, sz), sz]); }
  WON.townSpots = spots;
  for (let l = RQ.built + 1; l <= lv; l++) {
    const b = new Batch(), gl = new Batch();
    if (l === 1) { const [x, y, z] = spots[0]; b.add(G.cyl, M(x, y + 0.08, z, 3.4, 0.16, 3.4), C('#8a5a2a')); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, rr = k % 2 ? 1.2 : 0.6, fx = x + Math.cos(a) * rr, fz = z + Math.sin(a) * rr; b.add(G.cyl, M(fx, y + 0.35, fz, 0.05, 0.5, 0.05), C('#3f9b4a')); b.add(G.ball, M(fx, y + 0.65, fz, 0.32, 0.22, 0.32), C(['#ff6fae', '#ffd23f', '#ff4f6d', '#b98cff'][k % 4])); } }
    if (l === 2) { const [x, y, z] = spots[1]; b.add(G.cyl, M(x, y + 0.25, z, 3.6, 0.5, 3.6), C('#d9dde6')); gl.add(G.cyl, M(x, y + 0.5, z, 3.2, 0.06, 3.2), C('#7fd4ff')); b.add(G.cyl, M(x, y + 0.9, z, 0.5, 1.4, 0.5), C('#d9dde6')); b.add(G.cyl, M(x, y + 1.6, z, 1.4, 0.2, 1.4), C('#d9dde6')); RQ.fountain = [x, y + 1.8, z]; }
    if (l === 3) { const [x, y, z] = spots[2], Gd = C('#ffcf33'); b.add(G.box, M(x, y + 0.5, z, 1.6, 1.0, 1.6), C('#c9ccd6')); b.add(G.cyl, M(x, y + 1.7, z, 0.6, 1.2, 0.5), Gd); b.add(G.ball, M(x, y + 2.6, z, 0.7, 0.7, 0.7), Gd); for (const s of [-1, 1]) { b.add(G.cyl, M(x + s * 0.5, y + 2.4, z, 0.16, 0.9, 0.16, 0, 0, s * -0.7), Gd); b.add(G.cyl, M(x + s * 0.18, y + 1.15, z, 0.2, 0.5, 0.2), Gd); }
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.52), signMat(`${myName()} 고마워요!`, '#3b2a20', '#ffe9a8')); sg.position.set(x, y + 0.55, z + 0.81); WON.g.add(sg); }
    if (l === 4) { const [x, y, z] = spots[3]; for (let k = 0; k <= 12; k++) { const a = k / 12 * Math.PI; b.add(G.ball, M(x + Math.cos(a) * 3, y + 0.4 + Math.sin(a) * 3.6, z, 0.8, 0.9, 0.8), C(['#ff4f6d', '#ffd23f', '#5fc3ff', '#a66bff', '#7dff9a', '#ff8fc8'][k % 6])); } }
    if (l === 5) { const [x, y, z] = spots[4]; b.add(G.box, M(x, y + 1.5, z, 3, 3, 3), C('#ffd9e6')); for (const [ox, oz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) { b.add(G.cyl, M(x + ox, y + 2.2, z + oz, 1.0, 4.4, 1.0), C('#fff1c9')); b.add(G.cone, M(x + ox, y + 5.1, z + oz, 1.5, 1.6, 1.5), C('#ff6fae')); } b.add(G.cone, M(x, y + 3.8, z, 3.2, 1.8, 3.2), C('#b98cff')); gl.add(G.box, M(x, y + 0.9, z + 1.52, 0.9, 1.6, 0.05), C('#ffe9a8'));
      for (let i = 0; i < 6; i++) addPed(world, randomPersonOpts(), pick(world.blocks), rand(0, 400)); }
    if (!b.empty) wonMesh(b);
    if (!gl.empty) wonMesh(gl, glowMat);
  }
  RQ.built = lv;
}
function reqNew() {
  const cands = world.peds.filter(p => p.mode === 'path' && p.person.g.visible && !P.comps.includes(p)).map(p => [p, p.pos.distanceTo(P.pos)]).filter(q => q[1] > 6 && q[1] < 60).sort((a, b) => a[1] - b[1]);
  if (!cands.length) return;
  const ped = cands[Math.min(cands.length - 1, Math.floor(Math.random() * 3))][0];
  const doors = world.doors.filter(d => (d.place || d.shop) && d.kind !== 'roof' && Math.hypot(d.x - ped.pos.x, d.z - ped.pos.z) > 15);
  let kind = pick(['cat', 'balloon', 'letter', 'shop']);
  if (!doors.length && (kind === 'letter' || kind === 'shop')) kind = 'cat';
  const q = { ped, kind, stage: 0, askT: 0 };
  if (kind === 'letter' || kind === 'shop') { q.door = pick(doors); q.where = q.door.shop ? SHOPS[q.door.shop].name : q.door.place.name; }
  q.line = { cat: '우리 고양이 나비가 없어졌어요! 찾아 주세요 🐱', balloon: '내 풍선이 날아가 버렸어요! 잡아 주세요 🎈', letter: `이 편지를 ${q.where}에 전해 주세요 💌`, shop: `${q.where}에서 물건을 받아다 주세요 🧺` }[kind];
  q.deed = { cat: '잃어버린 고양이를 찾아 줬어요', balloon: '날아간 풍선을 잡아 줬어요', letter: `${q.where}에 편지를 배달했어요`, shop: `${q.where} 심부름을 해 줬어요` }[kind];
  RQ.cur = q;
}
function reqAccept() {
  const q = RQ.cur; q.stage = 1; Snd.pop();
  say(q.ped, q.line, 3.5);
  const sp = wonSpot(Math.random, 'ground', [q.ped.pos.x, q.ped.pos.z], 45) || [q.ped.pos.x + 12, q.ped.pos.y, q.ped.pos.z + 12];
  if (q.kind === 'cat') { const c = makePet('cat', '나비'); c.pos.set(sp[0], sp[1], sp[2]); c.g.visible = true; c.g.scale.setScalar(1); RQ.cat = c; q.tgt = { x: sp[0], y: sp[1] + 2.2, z: sp[2] }; }
  else if (q.kind === 'balloon') {
    const b = new Batch(); b.add(G.ball, M(0, 0, 0, 1.0, 1.2, 1.0), C('#ff4f6d')); b.add(G.cone, M(0, -0.65, 0, 0.2, 0.2, 0.2), C('#ff4f6d')); b.add(G.cyl, M(0, -1.7, 0, 0.03, 2.0, 0.03), C('#ffffff'));
    const m = wonMesh(b); m.position.set(sp[0], sp[1] + 3.4, sp[2]); RQ.balloon = m; q.tgt = { x: sp[0], y: sp[1] + 4.6, z: sp[2] };
  } else q.tgt = { x: q.door.x, y: q.door.y + 3, z: q.door.z };
  toast(`🙋 ${q.line}`);
}
function reqDone() {
  const q = RQ.cur; RQ.cur = null; RQ.t = 35;
  if (RQ.cat) { scene.remove(RQ.cat.g); RQ.cat = null; }
  if (RQ.balloon) { WON.g.remove(RQ.balloon); RQ.balloon = null; }
  const lv0 = townLevel(); SW.help++; SW.news = q.deed; const lv = townLevel();
  Snd.fanfare(); P.cheerT = 2; q.ped.mode = 'greet'; q.ped.t = 2.5;
  say(q.ped, pick(['정말 고마워요! 💗', '최고예요! 고마워요 😊', '덕분에 살았어요! 🎉']), 3);
  PS.burst(q.ped.pos.x, q.ped.pos.y + 1.5, q.ped.pos.z, 60, ['#ff6fae', '#ffd23f', '#ffffff'], 5);
  if (lv > lv0) { wonStars(5, `${TOWN_LV[lv][1]} 마을이 자랐어요! "${TOWN_LV[lv][2]}"이 됐어요 ⭐ +5`); townBuild(); flash(); }
  else wonStars(2, `🙋 부탁 성공! 📰 신문에 실렸어요 ⭐ +2 (도움 ${SW.help}번)`);
}
function reqTick(dt) {
  if (RQ.fountain && Math.hypot(RQ.fountain[0] - P.pos.x, RQ.fountain[2] - P.pos.z) < 50) for (let i = 0; i < 2; i++) PS.emit(RQ.fountain[0], RQ.fountain[1], RQ.fountain[2], rand(-1.2, 1.2), rand(3, 4.5), rand(-1.2, 1.2), 0.9, pick(['#bfe8ff', '#ffffff']));
  const q = RQ.cur;
  if (!q) { if ((RQ.t -= dt) <= 0) { RQ.t = 20; if (P.mode === 'walk' && !GAME.on && !JOB.on) reqNew(); } return; }
  const ped = q.ped;
  if (ped.mode === 'follow') { RQ.cur = null; return; }
  if (ped.mode === 'path') ped.t = 1.5;
  const dp = ped.pos.distanceTo(P.pos);
  if (dp > 140) { if (RQ.cat) { scene.remove(RQ.cat.g); RQ.cat = null; } if (RQ.balloon) { WON.g.remove(RQ.balloon); RQ.balloon = null; } RQ.cur = null; RQ.t = 15; return; }
  if (q.stage === 0) { if ((q.askT -= dt) <= 0) { q.askT = 3.2; say(ped, pick(['도와주세요! 🙋', '저기요~ 부탁이 있어요! ❗', '❗ 도와줄 친구 없나요?']), 2.4); } return; }
  if (q.stage === 1) {
    if (q.kind === 'cat') {
      const c = RQ.cat; c.t += dt; c.body.position.y = Math.abs(Math.sin(c.t * 2)) * 0.04; c.g.rotation.y += dt * 0.6; if (c.tail) c.tail.rotation.y = Math.sin(c.t * 6) * 0.6;
      if (Math.random() < dt * 0.4 && c.pos.distanceTo(P.pos) < 25) { say(c, '야옹~ 🐱', 1.4); Snd.tone(900, 0.15, 'triangle', 0.06, 1200); }
      if (c.pos.distanceTo(P.pos) < 2.2) { q.stage = 2; Snd.pop(); say(c, '야옹! 💗', 1.6); toast('🐱 나비를 찾았어요! 주인에게 데려다줘요'); }
    } else if (q.kind === 'balloon') {
      const m = RQ.balloon; m.position.y = q.tgt.y - 1.2 + Math.sin(time * 1.5) * 0.4; m.rotation.y += dt;
      if (Math.hypot(m.position.x - P.pos.x, m.position.z - P.pos.z) < 1.8 && m.position.y - P.pos.y < 6) { q.stage = 2; Snd.pop(); toast('🎈 풍선을 잡았어요! 친구에게 돌려줘요'); }
    } else if (Math.hypot(q.door.x - P.pos.x, q.door.z - P.pos.z) < 3.2 && !INT.active) {
      Snd.bell();
      if (q.kind === 'letter') { reqDone(); return; }
      q.stage = 2; toast(`🧺 ${q.where}에서 물건을 받았어요! 돌아가요`);
    }
    return;
  }
  // 돌아가는 길
  if (RQ.cat) petFollow(RQ.cat, P.pos, P.heading, P.mode, '', 1, dt);
  if (RQ.balloon) RQ.balloon.position.set(P.pos.x + 0.5, P.pos.y + 3.2 + Math.sin(time * 2) * 0.15, P.pos.z);
  if (dp < 3 && P.mode === 'walk') reqDone();
}
function reqTarget() {
  const q = RQ.cur; if (!q || q.stage === 0) return null;
  return q.stage === 1 ? q.tgt : { x: q.ped.pos.x, y: q.ped.pos.y + 3, z: q.ped.pos.z };
}
function newsMenu() {
  const lv = townLevel(), nx = TOWN_LV[lv + 1], bones = SW.bones.length;
  sheet(`📰 꼬마 신문 · ${TOWN_LV[lv][1]} ${TOWN_LV[lv][2]}`, [
    { icon: '🗞️', label: '오늘의 소식', sub: SW.news ? `${myName()} 어린이가 ${SW.news}!` : '도움이 필요한 이웃(❗)을 찾아 도와줘요' },
    { icon: TOWN_LV[lv][1], label: `마을 ${lv + 1}단계`, sub: nx ? `${nx[0] - SW.help}번 더 도우면 "${nx[2]}"` : '제일 멋진 마을이 됐어요!' },
    { icon: '🙋', label: `도와준 일 ${SW.help}번`, sub: '부탁을 들어주면 마을이 자라요' },
    { icon: '🌰', label: `도토리 ${treTotal()}개`, sub: `모두 ${MAP_KEYS.length * TRE_N}개가 숨어 있어요` },
    { icon: '🦴', label: `화석 ${bones} / 12`, sub: SW.dinos.length ? `살아난 공룡 ${SW.dinos.length}마리` : '반짝이는 땅을 파 봐요' },
    { icon: '🐣', label: `구한 동물 ${SW.resc}마리`, sub: SW.kept.length ? `우리 마을 식구 ${SW.kept.length}마리` : '🆘 아기 동물을 구해 줘요' },
    { icon: '🚂', label: `기차 손님 ${SW.rides}번`, sub: '역에서 손님을 태워 줘요' },
  ]);
}

// ---------- 🐣 아기 동물 구조대 ----------
const RS = { cur: null, t: 25, kept: [], care: null };
const RS_KIND = { dog: ['🐶', '아기 강아지', '낑낑… 추워요', [700, 520]], cat: ['🐱', '아기 고양이', '야옹… 무서워요', [900, 1200]], chick: ['🐧', '아기 펭귄', '엄마를 잃어버렸어요', [1100, 1300]], bunny: ['🐰', '아기 토끼', '다리가 아파요', [1300, 1500]] };
const hospitalDoor = () => world.doors.find(d => d.place && d.place.id === 'hospital' && d.kind !== 'roof');
function rescNew() {
  const s = wonSpot(Math.random, 'ground', [P.pos.x, P.pos.z], 55); if (!s || Math.hypot(s[0] - P.pos.x, s[2] - P.pos.z) < 14) return;
  const kind = pick(Object.keys(RS_KIND)), a = makePet(kind, RS_KIND[kind][1]);
  a.pos.set(s[0], s[1], s[2]); a.g.visible = true; a.g.scale.setScalar(0.7);
  RS.cur = { a, kind, stage: 0, cryT: 0, steps: {} };
  toast('🆘 어디선가 아기 동물이 울고 있어요! 화살표를 따라가요');
  Snd.tone(RS_KIND[kind][3][1], 0.3, 'sine', 0.1, RS_KIND[kind][3][0]);
}
function rescPick() {
  const r = RS.cur; r.stage = 1; Snd.pop(); P.cheerT = 1;
  say(r.a, '💗', 1.6);
  toast(hospitalDoor() ? `${RS_KIND[r.kind][0]} ${RS_KIND[r.kind][1]}를 구했어요! 🏥 병원으로 데려가요` : `${RS_KIND[r.kind][0]} 구했어요! 여기서 바로 돌봐 줘요`);
  if (!hospitalDoor()) r.stage = 2;
}
function rescCare() {
  const r = RS.cur; if (!r) return;
  const K = RS_KIND[r.kind], a = r.a;
  const step = (k, msg, act) => () => {
    r.steps[k] = 1; a.act = act; a.actT = 1.6; Snd.tone(K[3][0], 0.14, 'triangle', 0.1); Snd.tone(K[3][1], 0.14, 'triangle', 0.1, 0, 0.16);
    PS.burst(a.pos.x, a.pos.y + 0.6, a.pos.z, 24, k === 'bath' ? ['#bfe8ff', '#ffffff'] : ['#ff6fae', '#ffd23f'], 3); say(a, msg, 1.8);
    setTimeout(() => { if (RS.cur === r) rescCare(); }, 1300);
  };
  if (r.steps.band && r.steps.milk && r.steps.bath) {
    Snd.fanfare(); P.cheerT = 2; a.act = 'spin'; a.actT = 2;
    sheet(`${K[0]} ${K[1]}가 다 나았어요! 🎉`, [
      { icon: '🏡', label: '우리 마을에서 키우기', sub: '마을 식구가 돼요', fn: () => rescEnd(true) },
      { icon: '🌳', label: '자연으로 보내 주기', sub: '엄마 품으로 돌아가요', fn: () => rescEnd(false) },
    ]);
    return;
  }
  sheet(`${K[0]} ${K[1]} 돌봐 주기`, [
    { icon: '🩹', label: '붕대 감아 주기', sub: '아픈 곳을 호~', done: !!r.steps.band, fn: r.steps.band ? null : step('band', '이제 안 아파! 🩹', 'happy') },
    { icon: '🍼', label: '우유 먹이기', sub: '꿀꺽꿀꺽 맛있게', done: !!r.steps.milk, fn: r.steps.milk ? null : step('milk', '냠냠~ 배불러 🍼', 'eat') },
    { icon: '🛁', label: '목욕시키기', sub: '뽀득뽀득 깨끗이', done: !!r.steps.bath, fn: r.steps.bath ? null : step('bath', '뽀송뽀송! 🫧', 'spin') },
  ]);
}
function rescEnd(keep) {
  const r = RS.cur; if (!r) return; RS.cur = null; RS.t = 60; SW.resc++;
  PS.burst(r.a.pos.x, r.a.pos.y + 1, r.a.pos.z, 70, ['#ff6fae', '#ffd23f', '#7dff9a', '#ffffff'], 6);
  if (keep) { if (SW.kept.length >= 6) { const old = RS.kept.shift(); if (old) scene.remove(old.g); SW.kept.shift(); } SW.kept.push(r.kind); RS.kept.push(Object.assign(r.a, { tx: r.a.pos.x, tz: r.a.pos.z, wait: 1 })); wonStars(3, `${RS_KIND[r.kind][0]} 마을 식구가 됐어요! 광장에서 만나요 ⭐ +3`); }
  else { r.a.run = 3; RS.away = r.a; say(r.a, '고마워! 안녕~ 👋', 2.4); wonStars(3, `${RS_KIND[r.kind][0]} 엄마 품으로 돌아갔어요! 잘 가~ ⭐ +3`); }
  store();
}
function rescKeptBuild() {
  RS.kept.forEach(k => scene.remove(k.g)); RS.kept = [];
  const home = WON.townSpots && WON.townSpots[0] || spawnPoint();
  for (const kind of SW.kept.slice(-6)) {
    if (!RS_KIND[kind]) continue;
    const a = makePet(kind, RS_KIND[kind][1]), s = wonSpot(Math.random, 'ground', [home[0], home[2]], 9) || home;
    a.pos.set(s[0], s[1], s[2]); a.g.scale.setScalar(0.8); a.tx = s[0]; a.tz = s[2]; a.wait = rand(0, 3);
    RS.kept.push(a);
  }
}
function rescTick(dt) {
  // 마을 식구가 된 동물들은 광장에서 놀아요
  const town = inTown();
  for (const a of RS.kept) {
    a.g.visible = town; if (!town) continue;
    a.t += dt; const dx = a.tx - a.pos.x, dz = a.tz - a.pos.z, d = Math.hypot(dx, dz);
    if (a.actT > 0) { a.actT -= dt; a.body.position.y = Math.abs(Math.sin(a.t * 10)) * 0.3; }
    else if (d < 0.4) { a.body.position.y = 0; if ((a.wait -= dt) <= 0) { const s = wonSpot(Math.random, 'ground', [a.pos.x, a.pos.z], 7); if (s) { a.tx = s[0]; a.tz = s[2]; } a.wait = rand(1.5, 5); } }
    else { a.pos.x += dx / d * 1.6 * dt; a.pos.z += dz / d * 1.6 * dt; a.pos.y = baseGround(a.pos.x, a.pos.z); a.heading = angDamp(a.heading, Math.atan2(dx, dz), 6, dt); a.body.position.y = Math.abs(Math.sin(a.t * 10)) * 0.1; }
    a.g.rotation.y = a.heading; if (a.tail) a.tail.rotation.y = Math.sin(a.t * 8) * 0.6;
  }
  if (RS.away) { const a = RS.away; a.run -= dt; a.pos.x += Math.sin(a.heading) * 5 * dt; a.pos.z += Math.cos(a.heading) * 5 * dt; a.body.position.y = Math.abs(Math.sin(time * 14)) * 0.2; a.g.rotation.y = a.heading; if (a.run <= 0) { scene.remove(a.g); RS.away = null; } }
  const r = RS.cur;
  if (!r) { if (town && (RS.t -= dt) <= 0) { RS.t = 30; if (P.mode === 'walk' && !GAME.on && !JOB.on) rescNew(); } return; }
  const a = r.a; a.g.visible = town; if (!town) return;
  if (a.pos.distanceTo(P.pos) > 160) { scene.remove(a.g); RS.cur = null; RS.t = 20; return; }
  if (r.stage === 0) {
    a.t += dt; a.body.position.y = 0; a.body.rotation.z = Math.sin(a.t * 18) * 0.05; a.g.rotation.y = Math.atan2(P.pos.x - a.pos.x, P.pos.z - a.pos.z);
    if ((r.cryT -= dt) <= 0) { r.cryT = 3.5; say(a, `🆘 ${RS_KIND[r.kind][2]}`, 2.6); if (a.pos.distanceTo(P.pos) < 30) Snd.tone(RS_KIND[r.kind][3][1], 0.25, 'sine', 0.07, RS_KIND[r.kind][3][0]); }
    return;
  }
  petFollow(a, P.pos, P.heading, P.mode, '', 0.7, dt);
  const h = hospitalDoor();
  if (r.stage === 1 && h && Math.hypot(h.x - P.pos.x, h.z - P.pos.z) < 4.5) { r.stage = 2; Snd.bell(); toast('🏥 병원에 도착! 아기 동물을 돌봐 줘요'); }
}
function rescTarget() {
  const r = RS.cur; if (!r) return null;
  if (r.stage === 0) return { x: r.a.pos.x, y: r.a.pos.y + 2, z: r.a.pos.z };
  const h = hospitalDoor();
  return r.stage === 1 && h ? { x: h.x, y: h.y + 3.4, z: h.z } : null;
}

// ---------- 🎉 계절 축제와 생일 파티 ----------
const FE = { kind: null, g: null, items: [], balls: [], piles: [], bfly: [], cart: null, parade: [], trail: [], paradeT: 0, cake: false, got: 0 };
const FESTS = [
  ['spring', '🌸', '봄 벚꽃 축제', '꽃잎이 날리고 나비를 잡아요'],
  ['summer', '🏖️', '여름 물놀이', '물뿌리개와 비치볼!'],
  ['autumn', '🍂', '가을 낙엽 축제', '낙엽 더미에 풍덩!'],
  ['halloween', '🎃', '핼러윈', '호박 등불과 선물'],
  ['xmas', '🎄', '크리스마스', '눈과 트리, 선물 상자'],
  ['newyear', '🎆', '새해 불꽃놀이', '펑펑 터지는 불꽃'],
  ['bday', '🎂', '내 생일 파티', '촛불 끄고 퍼레이드!'],
];
function festClear() {
  if (FE.g) { FE.g.parent && FE.g.parent.remove(FE.g); FE.g = null; }
  FE.items = []; FE.balls = []; FE.piles = []; FE.bfly = []; FE.cart = null; FE.cake = false; FE.got = 0;
  paradeEnd();
}
function festSet(kind, quiet) {
  festClear();
  FE.kind = kind;
  const old = ['halloween', 'xmas', 'newyear', 'bday', 'kids'].includes(kind);
  SKY.force.special = old ? kind : (kind ? 'none' : undefined);
  if (SKY.force.special === 'none') { SKY.force.special = undefined; if (SKY.deco) { SKY.deco.parent && SKY.deco.parent.remove(SKY.deco); SKY.deco = null; } SKY.special = null; SKY.gift = null; }
  else specialSetup();
  if (!kind || old) { if (kind === 'bday') FE.cake = true; return; }
  const g = FE.g = new THREE.Group(); world.group.add(g);
  const [sx, , sz] = spawnPoint(), r = srand(17), b = new Batch();
  const spot = rad => wonSpot(r, 'ground', [sx, sz], rad) || [sx + 4, baseGround(sx, sz), sz + 4];
  if (kind === 'spring') {
    for (let i = 0; i < 7; i++) { const [x, y, z] = spot(26); treeRound(b, x, y, z, 1.3 + r() * 0.5, i % 2 ? '#ffb7d5' : '#ffd0e4'); }
    const wg = new THREE.PlaneGeometry(0.5, 0.6); world.geos.push(wg);
    for (let i = 0; i < 6; i++) {
      const [x, y, z] = spot(30), f = new THREE.Group(), mt = new THREE.MeshBasicMaterial({ color: pick(['#ff8fc8', '#ffd23f', '#7fd4ff', '#b98cff']), side: THREE.DoubleSide });
      const w = [-1, 1].map(s => { const pv = new THREE.Group(), m = new THREE.Mesh(wg, mt); m.position.x = s * 0.25; pv.add(m); f.add(pv); return pv; });
      f.position.set(x, y + 1.4, z); g.add(f); FE.bfly.push({ f, w, hx: x, hz: z, y: y + 1.4, ph: r() * 6, got: false });
    }
  } else if (kind === 'summer') {
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = spot(14), m = new THREE.Mesh(G.ball, mat(['#ff4f6d', '#ffd23f', '#3d9bff'][i])); m.scale.setScalar(1.1); m.position.set(x, y + 0.55, z); m.castShadow = true; g.add(m);
      FE.balls.push({ m, v: new THREE.Vector3(), g: y });
    }
    for (let i = 0; i < 2; i++) { const [x, y, z] = spot(18); b.add(G.cyl, M(x, y + 0.4, z, 0.16, 0.8, 0.16), C('#3d9bff')); b.add(G.ball, M(x, y + 0.85, z, 0.4, 0.3, 0.4), C('#ffd23f')); FE.items.push({ kind: 'spr', x, y: y + 1, z }); }
    const [cx, cy, cz] = spot(10);
    b.add(G.box, M(cx, cy + 0.7, cz, 1.8, 1.0, 1.1), C('#ffffff')); b.add(G.box, M(cx, cy + 2.2, cz, 2.2, 0.15, 1.5), C('#ff6fae')); for (const s of [-0.9, 0.9]) b.add(G.cyl, M(cx + s, cy + 1.6, cz, 0.06, 1.2, 0.06), C('#ffffff'));
    for (const s of [-0.6, 0.6]) b.add(G.cyl, M(cx + s, cy + 0.25, cz + 0.5, 0.5, 0.12, 0.5, 0, Math.PI / 2), C('#2d3440')); b.add(G.cone, M(cx, cy + 2.75, cz, 0.5, 0.8, 0.5, 0, Math.PI), C('#f2c98a')); b.add(G.ball, M(cx, cy + 3.25, cz, 0.6, 0.6, 0.6), C('#ffb7d5'));
    FE.cart = { x: cx, y: cy, z: cz };
  } else if (kind === 'autumn') {
    for (let i = 0; i < 6; i++) { const [x, y, z] = spot(24); treeRound(b, x, y, z, 1.2 + r() * 0.5, ['#ff9f43', '#e8632b', '#ffd23f'][i % 3]); }
    for (let i = 0; i < 6; i++) {
      const [x, y, z] = spot(22), pb = new Batch();
      for (let k = 0; k < 9; k++) pb.add(G.ball, M(rand(-0.7, 0.7), 0.15 + rand(0, 0.35), rand(-0.7, 0.7), 0.7, 0.3, 0.7), C(pick(['#ff9f43', '#e8632b', '#ffd23f', '#c0562b'])));
      const m = new THREE.Mesh(pb.build(), solidMat); world.geos.push(m.geometry); m.position.set(x, y, z); g.add(m);
      FE.piles.push({ m, x, y, z, t: 0 });
    }
  }
  if (!b.empty) { const m = new THREE.Mesh(b.build(), solidMat); world.geos.push(m.geometry); m.castShadow = true; g.add(m); }
  if (!quiet) { const f = FESTS.find(q => q[0] === kind); Snd.fanfare(); toast(`${f[1]} ${f[2]} 시작! ${f[3]}`); }
}
function festMenu() {
  const opts = FESTS.map(([k, icon, label, sub]) => ({ icon, label, sub, on: FE.kind === k, fn: () => { festSet(k); if (['halloween', 'xmas', 'newyear', 'bday'].includes(k)) toast(`${icon} ${label} 시작! ${sub}`); } }));
  opts.push({ icon: '📅', label: '오늘 날짜대로', sub: '진짜 계절에 맞춰요', fn: () => { SKY.force.special = undefined; festAuto(); toast('📅 오늘 날짜에 맞는 마을로 돌아왔어요'); } });
  sheet('🎉 어떤 축제를 열까요?', opts);
}
function festAuto() {
  specialSetup();
  const m = new Date().getMonth() + 1;
  const k = SKY.special ? SKY.special : m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : null;
  festClear(); FE.kind = k; if (SKY.special === 'bday') FE.cake = true;
  if (k && !SKY.special) festSet(k, true);
}
function paradeStart() {
  const list = world.peds.filter(p => p.mode === 'path' && p.person.g.visible && p !== (RQ.cur && RQ.cur.ped)).sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos)).slice(0, 7);
  list.forEach(p => { p.mode = 'parade'; });
  FE.parade = list; FE.trail = [P.pos.clone()]; FE.paradeT = 75;
}
function paradeEnd() {
  for (const p of FE.parade) if (p.mode === 'parade') { p.s = closestS(p.bl, p.pos.x, p.pos.z); p.target = perimeterAt(p.bl, p.s); p.mode = 'free'; }
  FE.parade = [];
}
function cakeBlow() {
  FE.cake = false; P.cheerT = 3; flash();
  [523, 523, 587, 523, 698, 659, 0, 523, 523, 587, 523, 784, 698].forEach((f, i) => { if (f) Snd.tone(f, 0.3, 'triangle', 0.12, 0, i * 0.32); });
  WON.fireShow = 10;
  const [x0, , z0] = spawnPoint(); PS.burst(x0 - 3, 2.4, z0 + 3, 120, ['#ff4f6d', '#ffd23f', '#5fc3ff', '#7dff9a', '#ffffff'], 7);
  say(P, '후~~! 🎂 소원을 빌었어요!', 3);
  paradeStart();
  wonStars(3, `🎂 ${myName()} 생일 축하해요! 친구들이 퍼레이드를 따라와요 ⭐ +3`);
}
function festTick(dt) {
  const k = FE.kind, near = d => d < 60;
  if (k === 'spring' && Math.random() < dt * 14) PS.emit(P.pos.x + rand(-14, 14), P.pos.y + rand(5, 10), P.pos.z + rand(-14, 14), rand(-0.8, 0.8), -1.2, rand(-0.8, 0.8), 3, pick(['#ffb7d5', '#ffd0e4', '#ffffff']));
  if (k === 'autumn' && Math.random() < dt * 10) PS.emit(P.pos.x + rand(-14, 14), P.pos.y + rand(5, 10), P.pos.z + rand(-14, 14), rand(-1, 1), -1.4, rand(-1, 1), 3, pick(['#ff9f43', '#e8632b', '#ffd23f']));
  for (const f of FE.bfly) {
    if (f.got) continue;
    const a = time * 0.7 + f.ph; f.f.position.set(f.hx + Math.cos(a) * 3 + Math.sin(a * 2.3) * 1.2, f.y + Math.sin(time * 2 + f.ph) * 0.5, f.hz + Math.sin(a) * 3);
    f.f.rotation.y = -a; const fl = Math.sin(time * 20 + f.ph) * 1.0; f.w[0].rotation.z = fl; f.w[1].rotation.z = -fl;
    if (Math.hypot(f.f.position.x - P.pos.x, f.f.position.z - P.pos.z) < 1.3 && Math.abs(f.f.position.y - P.pos.y - 1) < 2.5) {
      f.got = true; f.f.visible = false; FE.got++; Snd.harvest(); PS.burst(f.f.position.x, f.f.position.y, f.f.position.z, 30, ['#ffb7d5', '#ffffff', '#ffd23f'], 3);
      if (FE.got >= FE.bfly.length) { Snd.fanfare(); wonStars(5, '🦋 나비를 모두 만났어요! 봄 축제 대성공 ⭐ +5'); } else wonStars(1, `🦋 나비 잡았다! (${FE.got}/${FE.bfly.length}) ⭐ +1`);
    }
  }
  for (const bl of FE.balls) {
    const m = bl.m, d = Math.hypot(m.position.x - P.pos.x, m.position.z - P.pos.z);
    if (d < 1.1 && Math.abs(m.position.y - P.pos.y - 0.6) < 1.6 && P.mode === 'walk') { const dx = (m.position.x - P.pos.x) / (d || 1), dz = (m.position.z - P.pos.z) / (d || 1); bl.v.set(dx * (6 + Math.hypot(P.vel.x, P.vel.z)), 6.5, dz * (6 + Math.hypot(P.vel.x, P.vel.z))); Snd.boing(); }
    bl.v.y -= 16 * dt; m.position.addScaledVector(bl.v, dt);
    const gy = baseGround(m.position.x, m.position.z) + 0.55;
    if (m.position.y < gy) { m.position.y = gy; if (bl.v.y < -2) { bl.v.y *= -0.55; Snd.tone(300, 0.08, 'sine', 0.06, 500); } else bl.v.y = 0; bl.v.x *= 0.9; bl.v.z *= 0.9; }
    if (inBuilding(m.position.x, m.position.y, m.position.z)) { bl.v.x *= -0.7; bl.v.z *= -0.7; m.position.addScaledVector(bl.v, dt * 2); }
    m.rotation.x += bl.v.z * dt; m.rotation.z -= bl.v.x * dt;
  }
  for (const it of FE.items) if (it.kind === 'spr') {
    const d = Math.hypot(it.x - P.pos.x, it.z - P.pos.z);
    if (near(d)) for (let i = 0; i < 3; i++) { const a = time * 2 + i * 2.1; PS.emit(it.x, it.y, it.z, Math.cos(a) * 3, 5, Math.sin(a) * 3, 1, pick(['#bfe8ff', '#ffffff', '#7fd4ff'])); }
    if (d < 3 && P.mode === 'walk' && time - (it.t || 0) > 4) { it.t = time; Snd.water(); say(P, pick(['앗 차가워! 💦', '시원하다~ 😆', '꺄르르~ 물벼락!']), 1.6); }
  }
  for (const pl of FE.piles) {
    if (pl.t > 0) { pl.t -= dt; pl.m.scale.setScalar(Math.max(0.05, 1 - pl.t / 15)); continue; }
    if (Math.hypot(pl.x - P.pos.x, pl.z - P.pos.z) < 1.2 && P.mode === 'walk' && Math.abs(P.pos.y - pl.y) < 1.5) {
      pl.t = 15; Snd.tone(900, 0.25, 'sawtooth', 0.05, 300); PS.burst(pl.x, pl.y + 0.5, pl.z, 60, ['#ff9f43', '#e8632b', '#ffd23f'], 5); say(P, pick(['바스락바스락! 🍂', '낙엽 속으로 풍덩!', '와~ 낙엽 눈이다!']), 1.6);
      FE.got++; if (FE.got === 6) wonStars(3, '🍂 낙엽 놀이 대장! ⭐ +3');
    }
  }
  // 생일 퍼레이드: 친구들이 줄지어 따라와요
  if (FE.parade.length) {
    FE.paradeT -= dt;
    const last = FE.trail[FE.trail.length - 1];
    if (last.distanceTo(P.pos) > 0.7) { FE.trail.push(P.pos.clone()); if (FE.trail.length > 80) FE.trail.shift(); }
    FE.parade.forEach((ped, i) => {
      if (ped.mode !== 'parade') return;
      const tp = FE.trail[Math.max(0, FE.trail.length - 3 - i * 2)], dx = tp.x - ped.pos.x, dz = tp.z - ped.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.3) { const sp = Math.min(d * 3, 9); ped.pos.x += dx / d * sp * dt; ped.pos.z += dz / d * sp * dt; ped.heading = angDamp(ped.heading, Math.atan2(dx, dz), 8, dt); ped.person.phase += dt * 8; pose(ped.person, 'walk', 1, time); }
      else pose(ped.person, 'cheer', 1, time + i);
      ped.person.g.position.copy(ped.pos); ped.person.g.rotation.y = ped.heading;
      if (Math.random() < dt * 0.15) say(ped, pick(['생일 축하해! 🎉', '🎵 랄랄라~', '축하해 축하해! 🎂']), 1.6);
    });
    if (Math.random() < dt * 6) PS.emit(P.pos.x + rand(-3, 3), P.pos.y + rand(2.5, 4), P.pos.z + rand(-3, 3), 0, -0.6, 0, 1.5, pick(['#ff4f6d', '#ffd23f', '#5fc3ff', '#7dff9a']));
    if (FE.paradeT <= 0 || !inTown()) paradeEnd();
  }
}

// ---------- 모으기: 마을마다 준비, 매 프레임, 버튼, 메뉴 ----------
function wonSetup() {
  WON.world = world;
  WON.g = new THREE.Group(); world.group.add(WON.g);
  WON.flowers = []; WON.snowmen = []; WON.dinos = []; WON.mole = null; WON.digging = null; WON.hint = null; WON.guide = null; WON.caveSign = null;
  if (RQ.cat) scene.remove(RQ.cat.g);
  RQ.cur = null; RQ.cat = null; RQ.balloon = null; RQ.built = -1; RQ.fountain = null; RQ.t = 14;
  if (RS.cur) { scene.remove(RS.cur.a.g); RS.cur = null; } RS.t = 28;
  FE.g = null; FE.parade = [];
  treBuild(); digBuild(); trainBuild(); townBuild();
  const [sx, , sz] = spawnPoint(), r = srand(9);
  let ps = null; for (let k = 0; k < 60 && !ps; k++) { const q = wonSpot(r, 'ground', [sx, sz], 8 + k); if (q && Math.hypot(q[0] - sx, q[2] - sz) > 3 && WON.townSpots.every(o => Math.hypot(o[0] - q[0], o[2] - q[2]) > 3.5)) ps = q; }
  parrotBuild(ps || [sx + 3, baseGround(sx + 3, sz - 3), sz - 3]);
  rescKeptBuild();
  SW.dinos.forEach((k, i) => { const s = wonSpot(srand(50 + i), 'ground', [sx, sz], 30); if (s) dinoSpawn(k, s[0], s[2], true); });
  festAuto();
}
function wonTick(dt) {
  if (!world) return;
  if (WON.world !== world) wonSetup();
  if (!playing) return;
  if (WON.hintT > 0 && (WON.hintT -= dt) <= 0) WON.hint = null;
  if (WON.guideT > 0 && (WON.guideT -= dt) <= 0) WON.guide = null;
  trainTick(dt);
  if (P.mode !== 'train' && $('speed').textContent.startsWith('🚂')) $('speed').innerHTML = '0 <small>km/h</small>';
  parrotTick(dt); rescTick(dt); wonAnimalTick(dt);
  if (INT.active && INT.anims) for (const f of INT.anims) f(dt);
  if (!inTown()) { if (WON.animalG && !WON.animal) WON.animalG.visible = false; return; }
  treTick(dt); digTick(dt); dinoTick(dt); wxTick(dt); reqTick(dt); festTick(dt);
}
function wonUrgent() {
  if (P.mode === 'train') return { type: 'xw', icon: '🚉', label: '기차 내리기', fn: trainLeave };
  if (!inTown() || P.mode !== 'walk' || WON.digging) return null;
  const near = (x, z, r) => Math.hypot(x - P.pos.x, z - P.pos.z) < r, q = RQ.cur, r = RS.cur;
  if (r && r.stage === 2) return { type: 'xw', icon: '💗', label: '돌봐 주기', fn: rescCare };
  if (r && r.stage === 0 && near(r.a.pos.x, r.a.pos.z, 2.6) && Math.abs(r.a.pos.y - P.pos.y) < 3) return { type: 'xw', icon: '🩹', label: '구해 주기', fn: rescPick };
  if (q && q.stage === 0 && near(q.ped.pos.x, q.ped.pos.z, 3)) return { type: 'xw', icon: '🙋', label: '부탁 들어주기', fn: reqAccept };
  return null;
}
function wonInteract() {
  if (!inTown() || P.mode !== 'walk' || WON.digging) return null;
  const px = P.pos.x, pz = P.pos.z, near = (x, z, r) => Math.hypot(x - px, z - pz) < r;
  const q = RQ.cur;
  if (q && q.stage === 0 && near(q.ped.pos.x, q.ped.pos.z, 3)) return { type: 'xw', icon: '🙋', label: '부탁 들어주기', fn: reqAccept };
  const r = RS.cur;
  if (r && r.stage === 0 && near(r.a.pos.x, r.a.pos.z, 2.6) && Math.abs(r.a.pos.y - P.pos.y) < 3) return { type: 'xw', icon: '🩹', label: '구해 주기', fn: rescPick };
  for (const d of WON.dig) if (!d.done && near(d.x, d.z, 1.9)) return { type: 'xw', icon: '⛏️', label: '반짝이는 땅 파기', fn: () => digStart(d) };
  if (WON.caveDoor && near(WON.caveDoor.x, WON.caveDoor.z, 2.2)) return { type: 'xw', icon: '🕳️', label: '동굴 들어가기', fn: () => enterDoor(WON.caveDoor) };
  for (const st of TR.st) if (near(st.x, st.z, 5.5)) return { type: 'xw', icon: '🚂', label: '기차 운전하기', fn: () => trainBoard(st) };
  if (PR.g && !PR.shoulder && near(PR.home[0], PR.home[2], 2.6)) return { type: 'xw', icon: '🦜', label: '앵무새랑 놀기', fn: parrotMenu };
  if (FE.cake) { const [x0, , z0] = spawnPoint(); if (near(x0 - 3, z0 + 3, 2.6)) return { type: 'xw', icon: '🎂', label: '촛불 끄기', fn: cakeBlow }; }
  if (FE.cart && near(FE.cart.x, FE.cart.z, 2.4)) return { type: 'xw', icon: '🍦', label: '아이스크림 받기', fn: () => { takeItem('cone'); Snd.bell(); say(P, '시원한 아이스크림! 🍦', 2); } };
  return null;
}
// 다른 할 일이 없을 때만 나오는 버튼
function wonLow() {
  const dg = typeof dragonTownInteract === 'function' && inTown() ? dragonTownInteract() : null;
  if (dg) return dg;
  if (!inTown() || P.mode !== 'walk' || WON.digging || !P.onGround) return null;
  const near = (x, z, r) => Math.hypot(x - P.pos.x, z - P.pos.z) < r;
  if (PR.g && PR.shoulder && near(PR.home[0], PR.home[2], 3)) return { type: 'xw', icon: '🦜', label: '앵무새랑 놀기', fn: parrotMenu };
  for (const d of WON.dinos) if (near(d.pos.x, d.pos.z, 4)) return { type: 'xw', icon: '🦖', label: '쓰다듬기', fn: () => { d.happy = 1.6; Snd.tone(220, 0.4, 'sawtooth', 0.08, 140); say(d, pick(['크르릉~ 좋아! 💗', '크앙! 또 해 줘!']), 2); PS.burst(d.pos.x, d.pos.y + 3, d.pos.z, 20, ['#ff6fae', '#ffd23f'], 3); } };
  for (const a of RS.kept) if (near(a.pos.x, a.pos.z, 1.8)) return { type: 'xw', icon: '🤚', label: '쓰다듬기', fn: () => { a.actT = 1.4; Snd.tone(PET_TYPES[a.kind].sound[1], 0.2, 'sine', 0.1); say(a, pick(['헤헤 💗', '♪~', '좋아 좋아!']), 1.6); PS.burst(a.pos.x, a.pos.y + 0.8, a.pos.z, 12, ['#ff6fae', '#ff4f6d'], 2); } };
  if (SKY.force.snow && SKY.rain > 0.5 && blockAt(P.pos.x, P.pos.z)) return { type: 'xw', icon: '⛄', label: '눈사람 만들기', fn: wxSnowman };
  return null;
}
function wonTarget() {
  if (!inTown()) return null;
  if (WON.guide) return WON.guide;
  const t = reqTarget() || rescTarget();
  if (t) return t;
  if (WON.hint && !WON.hint.got) return { x: WON.hint.x, y: WON.hint.y + 1.4, z: WON.hint.z };
  return null;
}
function findMenu() {
  const go = (x, y, z, msg) => () => { WON.guide = { x, y, z }; WON.guideT = 90; toast(msg); };
  const st = TR.st.slice().sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z))[0];
  const dg = WON.dig.filter(d => !d.done).sort((a, b) => Math.hypot(a.x - P.pos.x, a.z - P.pos.z) - Math.hypot(b.x - P.pos.x, b.z - P.pos.z))[0];
  const opts = [];
  if (st) opts.push({ icon: '🚂', label: '기차역', sub: `${st.name}에서 기차를 몰아요`, fn: go(st.x, 5, st.z, `🚂 화살표를 따라 ${st.name}으로 가요!`) });
  if (PR.g) opts.push({ icon: '🦜', label: '앵무새', sub: '내 말을 따라 해요', fn: go(PR.home[0], PR.home[1] + 2, PR.home[2], '🦜 화살표를 따라 앵무새를 만나러 가요!') });
  if (dg) opts.push({ icon: '✨', label: '반짝이는 땅', sub: '파면 보물이 나와요', fn: go(dg.x, dg.y + 2.4, dg.z, '⛏️ 화살표가 가리키는 땅을 파 봐요!') });
  if (WON.caveDoor) opts.push({ icon: '🕳️', label: '지하 동굴', sub: '두더지 마을과 수정', fn: go(WON.caveDoor.x, 3.4, WON.caveDoor.z, '🕳️ 화살표를 따라 동굴로 가요!') });
  if (RQ.cur && RQ.cur.stage === 0) opts.push({ icon: '🙋', label: '도움이 필요한 이웃', sub: '부탁을 들어줘요', fn: go(RQ.cur.ped.pos.x, 3, RQ.cur.ped.pos.z, '🙋 화살표를 따라 이웃을 도와주러 가요!') });
  if (RS.cur && RS.cur.stage === 0) opts.push({ icon: '🆘', label: '아기 동물', sub: '울고 있는 동물을 구해요', fn: go(RS.cur.a.pos.x, 2.4, RS.cur.a.pos.z, '🆘 화살표를 따라 아기 동물을 구하러 가요!') });
  sheet('🧭 어디로 갈까요?', opts);
}
function wonMenu() {
  if (!inTown() || (P.mode !== 'walk' && P.mode !== 'fly')) return [];
  const walk = P.mode === 'walk';
  const o = [{ icon: '🪄', label: '날씨 요술봉', sub: '비·눈·무지개·밤', fn: wxMenu }];
  if (walk) o.push({ icon: '🐾', label: '동물 변신', sub: WON.animal ? `지금: ${ANIMALS[WON.animal].name}` : '고양이·새·공룡', on: !!WON.animal, fn: animalMenu });
  if (walk) o.push({ icon: '⛏️', label: '땅 파기', sub: '화석과 보물 찾기', fn: () => digStart(null) });
  o.push({ icon: '🌰', label: '보물 도감', sub: `도토리 ${treTotal()}/${MAP_KEYS.length * TRE_N}`, fn: treMenu });
  o.push({ icon: '🎉', label: '축제', sub: FE.kind ? FESTS.find(f => f[0] === FE.kind)[2] : '벚꽃·물놀이·생일', fn: festMenu });
  o.push({ icon: '📰', label: '마을 신문', sub: `${TOWN_LV[townLevel()][2]} · ${SW.help}번`, fn: newsMenu });
  o.push({ icon: '🧭', label: '찾아가기', sub: '기차역·앵무새·동굴', fn: findMenu });
  return o;
}
function wonStart() {
  WON.digging = null; WON.fireShow = 0; SKY.force = SKY.force.special ? { special: SKY.force.special } : {};
  if (WON.world === world) { festAuto(); RQ.t = 14; RS.t = 28; }
  setTimeout(() => { if (playing && inTown()) toast('🎒 메뉴에서 🪄 날씨 요술봉 · 🐾 동물 변신 · ⛏️ 땅 파기를 해 봐요!'); }, 9000);
}
function wonReset() {
  wonAnimal(null);
  if (P.mode === 'train') { P.mode = 'walk'; TR.v = 0; }
  if (P.mode === 'lsurf' || P.mode === 'hslide') { P.mode = 'walk'; if (HV.surf) { HV.surf.coins.forEach(c => XW.fire.group.remove(c.m)); HV.surf = null; } if (HV.board) HV.board.visible = false; HV.slide = null; }
  WON.digging = null; WON.fireShow = 0; SKY.force = SKY.force.special ? { special: SKY.force.special } : {}; PR.shoulder = false; if (PR.g) PR.pos.set(...PR.home);
  paradeEnd();
}

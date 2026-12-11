'use strict';
// ===== 꼬마 시티 탐험: 🌀 미로 찾기 (테마 4개 · 매번 새 미로 · 출구 랜덤 · 시간 기록 1/2/3등 · 친구랑 같이) + 🐾 펫 보내기/부르기 =====

// ================= 🌀 미로 찾기 =================
XW.maze = { name: '미로 찾기', icon: '🌀', O: new THREE.Vector3(0, 140000, 0), built: false, group: null };
XH.maze = () => 0;
const MZ_TH = {
  forest: { icon: '🌳', name: '숲속 미로', n: 9, wall: '#3e9b4a', top: '#7fd06a', floor: '#a6e07a', sky: ['#4fb4ff', '#e6f7ff'], fog: '#dff3e0', deco: ['🌸', '🍄'], decoCol: ['#ff6fae', '#e8384f', '#ffd23f'] },
  candy: { icon: '🍭', name: '사탕 미로', n: 11, wall: '#ff8fc8', top: '#ffffff', floor: '#fff0f6', sky: ['#ff9ad5', '#fff0fa'], fog: '#ffe6f4', deco: ['🍬', '🍭'], decoCol: ['#7fe8ff', '#ffd23f', '#9be88a'] },
  ice: { icon: '🧊', name: '얼음 미로', n: 13, wall: '#a8dcff', top: '#ffffff', floor: '#eef8ff', sky: ['#7cc4ff', '#f2fbff'], fog: '#e6f4ff', deco: ['❄️', '⛄'], decoCol: ['#ffffff', '#cfefff'] },
  space: { icon: '🚀', name: '우주 미로', n: 15, wall: '#4a3a9a', top: '#7fe8ff', floor: '#2a2350', sky: ['#05061a', '#2a1a5a'], fog: '#1a1440', deco: ['⭐', '🪐'], decoCol: ['#ffd23f', '#ff6fae', '#7fe8ff'] },
};
const MZ_S = 4, MZ_H = 2.4, MZ_T = 0.6;   // 벽은 내 키보다 조금 높게: 위에서 내려다보는 카메라가 벽에 안 걸려요
save.maze = save.maze && typeof save.maze === 'object' ? save.maze : {};
save.maze.best = save.maze.best || {};
const MZ = { th: 'forest', seed: 0, n: 9, walls: null, cols: [], meshes: [], exit: null, start: null, state: 'off', t: 0, cd: 0, race: [], deco: [], seen: null };
const mzFmt = t => t < 60 ? `${t.toFixed(1)}초` : `${Math.floor(t / 60)}분 ${String(Math.floor(t % 60)).padStart(2, '0')}초`;
const MEDAL = ['🥇', '🥈', '🥉'];

// 미로 만들기: 길을 파 나가는 방법 (seed가 같으면 친구와 똑같은 미로)
function mzGen(n, seed) {
  const r = srand(seed);
  // 벽: h[r][c] = 칸 (r,c)의 위쪽 벽, v[r][c] = 칸 (r,c)의 왼쪽 벽 (r,c는 0..n)
  const h = [], v = [];
  for (let i = 0; i <= n; i++) { h.push(new Array(n + 1).fill(true)); v.push(new Array(n + 1).fill(true)); }
  const seen = Array.from({ length: n }, () => new Array(n).fill(false));
  const st = [[Math.floor(n / 2), Math.floor(n / 2)]]; seen[st[0][0]][st[0][1]] = true;
  while (st.length) {
    const [cr, cc] = st[st.length - 1];
    const nb = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([dr, dc]) => [cr + dr, cc + dc, dr, dc]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen[a][b]);
    if (!nb.length) { st.pop(); continue; }
    const [a, b, dr, dc] = nb[Math.floor(r() * nb.length)];
    if (dr === -1) h[cr][cc] = false; else if (dr === 1) h[cr + 1][cc] = false; else if (dc === -1) v[cr][cc] = false; else v[cr][cc + 1] = false;
    seen[a][b] = true; st.push([a, b]);
  }
  // 막다른 길을 조금 뚫어서 길이 여러 갈래가 되게 (너무 어렵지 않게)
  for (let k = 0; k < n * n * 0.08; k++) {
    const a = 1 + Math.floor(r() * (n - 1)), b = Math.floor(r() * n);
    if (r() < 0.5) h[a][b] = false; else v[b][a] = false;
  }
  // 출구: 가운데(출발)에서 먼 가장자리 칸 중에서 랜덤
  const dist = Array.from({ length: n }, () => new Array(n).fill(-1)), q = [[Math.floor(n / 2), Math.floor(n / 2)]];
  dist[q[0][0]][q[0][1]] = 0;
  while (q.length) {
    const [cr, cc] = q.shift(), d = dist[cr][cc];
    const go = (a, b, open) => { if (open && a >= 0 && b >= 0 && a < n && b < n && dist[a][b] < 0) { dist[a][b] = d + 1; q.push([a, b]); } };
    go(cr - 1, cc, !h[cr][cc]); go(cr + 1, cc, !h[cr + 1][cc]); go(cr, cc - 1, !v[cr][cc]); go(cr, cc + 1, !v[cr][cc + 1]);
  }
  const edge = [];
  for (let i = 0; i < n; i++) edge.push([0, i, 'N'], [n - 1, i, 'S'], [i, 0, 'W'], [i, n - 1, 'E']);
  const far = Math.max(...edge.map(([a, b]) => dist[a][b]));
  const good = edge.filter(([a, b]) => dist[a][b] >= far * 0.6);
  const ex = good[Math.floor(r() * good.length)];
  if (ex[2] === 'N') h[0][ex[1]] = false; else if (ex[2] === 'S') h[n][ex[1]] = false; else if (ex[2] === 'W') v[ex[0]][0] = false; else v[ex[0]][n] = false;
  return { h, v, exit: ex, n };
}
const mzCell = (r, c, n) => [(c - n / 2 + 0.5) * MZ_S, (r - n / 2 + 0.5) * MZ_S];
function mzClear() {
  const W = XW.maze;
  for (const m of MZ.meshes) { W.group.remove(m); if (m.geometry && m.geometry !== G.ball) m.geometry.dispose(); }
  MZ.meshes = [];
  for (const c of MZ.cols) { const i = SPACE.cols.indexOf(c); if (i >= 0) SPACE.cols.splice(i, 1); }
  MZ.cols = [];
}
function mzBuild(th, seed) {
  const W = XW.maze, O = W.O, T = MZ_TH[th], n = T.n;
  if (!W.group) { W.group = new THREE.Group(); W.group.position.copy(O); W.group.visible = false; scene.add(W.group); }
  mzClear();
  MZ.th = th; MZ.seed = seed; MZ.n = n;
  const g = mzGen(n, seed); MZ.walls = g;
  const b = new Batch(), top = new Batch(), half = n * MZ_S / 2;
  const addWall = (x0, z0, x1, z1) => {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sx = Math.abs(x1 - x0) + MZ_T, sz = Math.abs(z1 - z0) + MZ_T;
    b.add(G.box, M(cx, MZ_H / 2, cz, sx, MZ_H, sz), C(T.wall));
    top.add(G.box, M(cx, MZ_H + 0.08, cz, sx + 0.06, 0.16, sz + 0.06), C(T.top));
    if (th === 'candy') for (let y = 0.5; y < MZ_H; y += 1.2) top.add(G.box, M(cx, y, cz, sx + 0.04, 0.3, sz + 0.04), C('#ffffff'));
    if (th === 'space') top.add(G.box, M(cx, 1.6, cz, sx + 0.04, 0.12, sz + 0.04), C('#7fe8ff'));
    const c = { x0: O.x + cx - sx / 2, x1: O.x + cx + sx / 2, z0: O.z + cz - sz / 2, z1: O.z + cz + sz / 2, h: O.y + MZ_H + 0.3, mz: true };
    SPACE.cols.push(c); MZ.cols.push(c);
  };
  // 가로 벽 (이어진 벽은 하나로 합쳐요)
  for (let rr = 0; rr <= n; rr++) { let s = -1; for (let cc = 0; cc <= n; cc++) { const w = cc < n && g.h[rr][cc]; if (w && s < 0) s = cc; if (!w && s >= 0) { addWall(s * MZ_S - half, rr * MZ_S - half, cc * MZ_S - half, rr * MZ_S - half); s = -1; } } }
  for (let cc = 0; cc <= n; cc++) { let s = -1; for (let rr = 0; rr <= n; rr++) { const w = rr < n && g.v[rr][cc]; if (w && s < 0) s = rr; if (!w && s >= 0) { addWall(cc * MZ_S - half, s * MZ_S - half, cc * MZ_S - half, rr * MZ_S - half); s = -1; } } }
  // 바닥
  const fl = new Batch(), big = half + 30;
  fl.add(G.box, M(0, -0.05, 0, big * 2, 0.1, big * 2), C(shadeHex(T.floor, 0.85)));
  for (let rr = 0; rr < n; rr++) for (let cc = 0; cc < n; cc++) { const [x, z] = mzCell(rr, cc, n); fl.add(G.box, M(x, 0.005, z, MZ_S - 0.1, 0.01, MZ_S - 0.1), C((rr + cc) % 2 ? T.floor : shadeHex(T.floor, 0.94))); }
  // 꾸미기 (부딪히지 않아요)
  const r = srand(seed + 5), dc = new Batch();
  for (let k = 0; k < n * n * 0.25; k++) {
    const rr = Math.floor(r() * n), cc = Math.floor(r() * n), [x, z] = mzCell(rr, cc, n), ox = (r() - 0.5) * 2.2, oz = (r() - 0.5) * 2.2, col = T.decoCol[Math.floor(r() * T.decoCol.length)];
    if (th === 'forest') { dc.add(G.cyl, M(x + ox, 0.2, z + oz, 0.06, 0.4, 0.06), C('#2f7a3a')); dc.add(G.ball, M(x + ox, 0.45, z + oz, 0.3, 0.22, 0.3), C(col)); }
    else if (th === 'candy') { dc.add(G.cyl, M(x + ox, 0.4, z + oz, 0.05, 0.8, 0.05), C('#ffffff')); dc.add(G.cyl, M(x + ox, 0.9, z + oz, 0.5, 0.12, 0.5, 0, Math.PI / 2), C(col)); }
    else if (th === 'ice') dc.add(G.cone, M(x + ox, 0.3, z + oz, 0.25, 0.6, 0.25), C(col));
    else dc.add(G.ball, M(x + ox, 0.25, z + oz, 0.18, 0.18, 0.18), C(col));
  }
  // 출발 표시
  const sc = mzCell(Math.floor(n / 2), Math.floor(n / 2), n);
  dc.add(G.cyl, M(sc[0], 0.03, sc[1], 3, 0.04, 3), C('#ffd23f'));
  MZ.start = new THREE.Vector3(O.x + sc[0], O.y, O.z + sc[1]);
  // 출구 문 (빛기둥이 멀리서도 보여요)
  const [er, ec, side] = g.exit, [ex0, ez0] = mzCell(er, ec, n);
  const out = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] }[side];
  const gx = ex0 + out[0] * MZ_S * 0.75, gz = ez0 + out[1] * MZ_S * 0.75, ry = side === 'N' || side === 'S' ? 0 : Math.PI / 2;
  const gate = new Batch(), glow = new Batch();
  for (const s of [-1, 1]) { const px = gx + (ry ? 0 : s * 1.9), pz = gz + (ry ? s * 1.9 : 0); gate.add(G.box, M(px, 2.2, pz, 0.5, 4.4, 0.5), C('#ffd23f')); }
  gate.add(G.box, M(gx, 4.5, gz, ry ? 0.5 : 4.3, 0.5, ry ? 4.3 : 0.5), C('#ffd23f'));
  glow.add(G.cyl, M(gx, 20, gz, 1.4, 40, 1.4), C('#fff27a'));
  glow.add(G.cyl, M(gx, 0.04, gz, 3.2, 0.06, 3.2), C('#7dff9a'));
  MZ.exit = new THREE.Vector3(O.x + gx, O.y, O.z + gz); MZ.exitOut = out;
  const add = (bt, m) => { if (!bt.p.length) return; const me = new THREE.Mesh(bt.build(), m); me.receiveShadow = true; me.castShadow = m === solidMat; W.group.add(me); MZ.meshes.push(me); return me; };
  add(fl, solidMat); add(b, solidMat); add(top, solidMat); add(dc, solidMat); add(gate, solidMat);
  const gm = add(glow, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.35, depthWrite: false })); MZ.beam = gm;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1), signMat('🚪 출구!', '#34c759', '#ffffff')); sign.position.set(gx, 5.4, gz); sign.rotation.y = ry; W.group.add(sign); MZ.meshes.push(sign);
  const sign2 = sign.clone(); sign2.rotation.y = ry + Math.PI; W.group.add(sign2); MZ.meshes.push(sign2);
  MZ.seen = Array.from({ length: n }, () => new Array(n).fill(false));
}
function shadeHex(hex, f) { return '#' + new THREE.Color(hex).multiplyScalar(f).getHexString(); }

// ---------- 화면 (시간 · 순위 · 숫자 세기) ----------
(() => {
  const st = document.createElement('style');
  st.textContent = `
#mzHud{position:fixed;left:50%;transform:translateX(-50%);top:max(15vh,56px);z-index:15;display:flex;gap:6px;align-items:center;pointer-events:none}
#mzHud .tm{background:rgba(255,255,255,.92);border:3px solid #fff;border-radius:999px;padding:.4vh 2.4vw;font-weight:900;font-size:min(5vh,20px);color:#6c3fd1;box-shadow:0 4px 12px rgba(40,20,90,.3);font-variant-numeric:tabular-nums;white-space:nowrap}
#mzHud .rk{background:rgba(255,255,255,.85);border-radius:14px;padding:.3vh 1.2vw;font-weight:900;font-size:min(3vh,12px);color:#3b2f6b;line-height:1.35;white-space:nowrap}
#mzHud button{pointer-events:auto;white-space:nowrap;border:3px solid #fff;border-radius:999px;padding:.4vh 1.8vw;font-weight:900;font-size:min(3.4vh,13px);color:#fff;background:linear-gradient(145deg,#ff8a7a,#e8384f);box-shadow:0 3px 0 #9b2238}
#mzCount{position:fixed;inset:0;z-index:30;display:none;align-items:center;justify-content:center;pointer-events:none;font-weight:900;font-size:min(40vh,180px);color:#fff;text-shadow:0 6px 0 #6c3fd1,0 10px 30px rgba(40,20,90,.5)}
#mzCount.on{display:flex;animation:mzPop .9s ease-out}
@keyframes mzPop{from{transform:scale(1.6);opacity:0}30%{opacity:1}to{transform:scale(1)}}
`;
  document.head.appendChild(st);
  const hud = document.createElement('div'); hud.id = 'mzHud'; hud.className = 'hidden';
  hud.innerHTML = '<div class="tm">⏱️ 0.0초</div><div class="rk hidden"></div><button>🏳️ 나가기</button>';
  document.body.appendChild(hud);
  hud.querySelector('button').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Snd.click(); mzQuitAsk(); });
  const cd = document.createElement('div'); cd.id = 'mzCount'; document.body.appendChild(cd);
})();
let mzCountT = 0;
function mzCountShow(txt) { const c = $('mzCount'); c.classList.remove('on'); void c.offsetWidth; c.textContent = txt; c.classList.add('on'); clearTimeout(mzCountT); mzCountT = setTimeout(() => c.classList.remove('on'), 900); }
function mzRankHtml() {
  const rk = $('mzHud').querySelector('.rk');
  if (!MZ.race.length) { rk.classList.add('hidden'); return; }
  rk.classList.remove('hidden');
  rk.textContent = MZ.race.slice(0, 3).map((x, i) => `${MEDAL[i]} ${x.name} ${mzFmt(x.t)}`).join('  ');
}

// ---------- 시작 / 끝 ----------
function mazeMenu() {
  const opts = Object.entries(MZ_TH).map(([k, T]) => {
    const b = (save.maze.best[k] || [])[0];
    return { icon: T.icon, label: T.name, sub: `${T.n}×${T.n} 칸 · ${b ? '🥇 ' + mzFmt(b.t) : '기록 없음'}`, fn: () => mzGo(k) };
  });
  opts.push({ icon: '🏆', label: '시간 기록 보기', sub: '1등·2등·3등', fn: () => setTimeout(mzRecords, 60) });
  sheet('🌀 미로 찾기! 어떤 미로로 갈까요?', opts);
}
function mzRecords() {
  sheet('🏆 미로 탈출 기록 (빠른 순서)', Object.entries(MZ_TH).map(([k, T]) => {
    const L = save.maze.best[k] || [];
    return { icon: T.icon, label: T.name, sub: L.length ? L.slice(0, 3).map((x, i) => `${MEDAL[i]} ${x.name} ${mzFmt(x.t)}`).join(' · ') : '아직 기록이 없어요', fn: () => {} };
  }));
}
// 새 미로로 들어가요 (seed를 주면 친구와 같은 미로)
function mzGo(th, seed, fromFriend) {
  if (!MZ_TH[th]) return;
  if (SPACE.busy) return;
  seed = seed || (1 + Math.floor(Math.random() * 1e9));
  if (P.hero) { if (P.mode === 'fly') P.mode = 'walk'; setSuit(false); heroReset(); }
  if (typeof wonAnimal === 'function') wonAnimal(null);
  if (P.mode === 'drive' && P.vehicle) { P.vehicle.v = 0; exitVehicle(); }
  if (!fromFriend && typeof netSend === 'function' && NET.role && NET.peers.size) netSend({ t: 'mz', id: NET.myId, op: 'start', th, seed, name: myName() });
  travel(`${MZ_TH[th].icon} ${MZ_TH[th].name}로 슝~!`, () => {
    if (INT.active) { clearInterior(); INT.spaceMode = null; }
    xwEnter('maze');
    mzBuild(th, seed); xwEnv('maze');
    MZ.race = []; mzRankHtml();
    P.pos.copy(MZ.start); P.pos.y = XW.maze.O.y; P.vel.set(0, 0, 0); P.onGround = true; P.heading = Math.PI;
    // 출구 쪽을 몰래 알려 주지 않도록 카메라는 정해진 방향
    cam.yaw = 0; cam.pitch = 0.95; cam.tDist = 11; cam.dist = 11; cam.cd = 11; cam.lastDrag = time;
    MZ.state = 'count'; MZ.cd = 3.2; MZ.t = 0; P.mode = 'elev';
    $('mzHud').classList.remove('hidden'); $('mzHud').querySelector('.tm').textContent = '⏱️ 0.0초';
    toast(fromFriend ? '👫 친구랑 같은 미로예요! 누가 먼저 나갈까요?' : `${MZ_TH[th].icon} 반짝이는 🚪 출구를 찾아 탈출해요!`);
  });
}
function mzFinish() {
  MZ.state = 'done'; const t = MZ.t, th = MZ.th;
  Snd.fanfare(); P.cheerT = 3; PS.burst(P.pos.x, P.pos.y + 2, P.pos.z, 90, ['#ffd23f', '#ff8fc8', '#7fe8ff', '#7dff9a', '#ffffff'], 8);
  // 내 기록 저장 (빠른 순서로 5개)
  const L = save.maze.best[th] = save.maze.best[th] || [];
  L.push({ t: Math.round(t * 10) / 10, name: myName(), d: Date.now() }); L.sort((a, b) => a.t - b.t); L.splice(5);
  const myRank = L.findIndex(x => x.t === Math.round(t * 10) / 10 && x.name === myName());
  save.stars = (save.stars | 0) + (myRank === 0 ? 3 : 1); store(); if (typeof renderMission === 'function') renderMission();
  // 친구랑 같이 하는 판의 순위
  MZ.race.push({ name: myName(), t, me: true }); MZ.race.sort((a, b) => a.t - b.t); mzRankHtml();
  if (typeof netSend === 'function' && NET.role) netSend({ t: 'mz', id: NET.myId, op: 'fin', seed: MZ.seed, th, name: myName(), tm: t });
  const raceRank = MZ.race.findIndex(x => x.me);
  setTimeout(() => {
    const rows = [];
    if (MZ.race.length > 1) rows.push({ icon: MEDAL[raceRank] || '🏅', label: `이번 판 ${raceRank + 1}등!`, sub: MZ.race.slice(0, 3).map((x, i) => `${MEDAL[i]} ${x.name} ${mzFmt(x.t)}`).join(' · '), fn: () => {} });
    rows.push({ icon: myRank >= 0 && myRank < 3 ? MEDAL[myRank] : '⏱️', label: myRank >= 0 && myRank < 3 ? `${MZ_TH[th].name} 기록 ${myRank + 1}등!` : '탈출 성공!', sub: L.slice(0, 3).map((x, i) => `${MEDAL[i]} ${x.name} ${mzFmt(x.t)}`).join(' · '), fn: () => {} });
    rows.push({ icon: '🔁', label: '새 미로 또 하기', sub: '출구가 또 바뀌어요!', fn: () => mzGo(th) });
    rows.push({ icon: '🌀', label: '다른 미로 고르기', sub: '숲·사탕·얼음·우주', fn: () => setTimeout(mazeMenu, 60) });
    rows.push({ icon: '🏙️', label: '마을로 돌아가기', sub: '미로에서 나가요', fn: mzLeave });
    sheet(`🎉 탈출 성공! ${mzFmt(t)}${myRank === 0 ? ' · 🥇 최고 기록!' : ''}`, rows);
  }, 1400);
  say(P, `탈출! ${mzFmt(t)} 🎉`, 2.4);
}
function mzQuitAsk() {
  sheet('🏳️ 미로에서 나갈까요?', [
    { icon: '🏙️', label: '마을로 나가기', sub: '기록은 안 남아요', fn: mzLeave },
    { icon: '🔁', label: '새 미로로 다시', sub: '처음부터 다시 해요', fn: () => mzGo(MZ.th) },
    { icon: '💪', label: '계속 찾을래요', sub: '조금만 더!', fn: () => {} },
  ]);
}
function mzLeave() { MZ.state = 'off'; $('mzHud').classList.add('hidden'); landBack('town'); }

// ---------- 매 프레임 ----------
function mzTick(dt) {
  const here = SPACE.mode === 'maze' && !INT.active;
  if (!here) { if (MZ.state !== 'off' && SPACE.mode !== 'maze') { MZ.state = 'off'; $('mzHud').classList.add('hidden'); } return; }
  const W = XW.maze;
  $('mzHud').classList.toggle('hidden', blocked() || MZ.state === 'off');
  if (MZ.state === 'count') {
    const before = Math.ceil(MZ.cd); MZ.cd -= dt; const now = Math.ceil(MZ.cd);
    if (now !== before && now >= 1 && now <= 3) { mzCountShow(String(now)); Snd.tone(600, 0.15, 'square', 0.08); if (typeof koSpeak === 'function') koSpeak(['', '하나', '둘', '셋'][now], true); }
    if (MZ.cd <= 0) { MZ.state = 'run'; P.mode = 'walk'; mzCountShow('출발!'); Snd.tone(1000, 0.3, 'square', 0.1); uiKey = ''; }
    return;
  }
  if (MZ.state === 'run') {
    MZ.t += dt; $('mzHud').querySelector('.tm').textContent = '⏱️ ' + mzFmt(MZ.t);
    if (Math.hypot(P.pos.x - MZ.exit.x, P.pos.z - MZ.exit.z) < 2.2) mzFinish();
    // 지나간 칸 기억 (미니맵)
    const n = MZ.n, half = n * MZ_S / 2, cc = Math.floor((P.pos.x - W.O.x + half) / MZ_S), rr = Math.floor((P.pos.z - W.O.z + half) / MZ_S);
    if (rr >= 0 && cc >= 0 && rr < n && cc < n) MZ.seen[rr][cc] = true;
    // 오래 헤매면 도와줘요
    if (MZ.t > 90 && !MZ.helped) { MZ.helped = true; toast('🧭 힘내요! 하늘로 솟은 노란 빛기둥 쪽이 출구예요'); }
  }
  // 미로를 넘어가거나 밖으로 나가지 않게
  const half = MZ.n * MZ_S / 2 + 6, lx = P.pos.x - W.O.x, lz = P.pos.z - W.O.z;
  if (P.mode === 'walk' && (Math.abs(lx) > half || Math.abs(lz) > half)) { P.pos.x = W.O.x + clamp(lx, -half, half); P.pos.z = W.O.z + clamp(lz, -half, half); }
  if (P.pos.y > W.O.y + MZ_H - 0.5 && P.mode === 'walk' && MZ.state === 'run') { P.pos.y = W.O.y; P.vel.y = Math.min(P.vel.y, 0); }
  // 미로에서는 늘 위에서 내려다봐요 (벽 너머로 화면이 확대되지 않게)
  if (cam.pitch < 0.85) cam.pitch = damp(cam.pitch, 0.85, 6, dt);
  if (MZ.beam) MZ.beam.material.opacity = 0.25 + Math.sin(time * 3) * 0.1;
  if (MZ_TH[MZ.th] && MZ.th === 'ice' && Math.random() < dt * 25) PS.emit(P.pos.x + rand(-15, 15), P.pos.y + rand(6, 12), P.pos.z + rand(-15, 15), rand(-0.5, 0.5), -1.2, rand(-0.5, 0.5), 6, '#ffffff');
}
function mzEnv() {
  const T = MZ_TH[MZ.th];
  sky.visible = true; scene.background = null; camera.far = ENV.far; camera.updateProjectionMatrix();
  setSky(T.sky[0], T.sky[1]); scene.fog.color.set(T.fog); scene.fog.near = 40; scene.fog.far = 220;
  const night = MZ.th === 'space';
  hemi.color.set(night ? '#a8b0ff' : '#ffffff'); hemi.groundColor.set(night ? '#2a1a5a' : '#8fbf7a'); hemi.intensity = night ? 1.1 : 1.5;
  SPACE.stars.visible = night; SPACE.stars.material.opacity = 1;
  if (typeof sun !== 'undefined') { sun.intensity = night ? 0.8 : 2.4; sun.color.set(night ? '#b0b8ff' : '#fff0dc'); }
}
function mzInteract() {
  if (P.mode !== 'walk') return null;
  if (MZ.state === 'done') return { type: 'xw', icon: '🔁', label: '새 미로 또 하기', fn: () => mzGo(MZ.th) };
  if (MZ.start && P.pos.distanceTo(MZ.start) < 2 && MZ.state === 'run' && MZ.t > 3) return { type: 'xw', icon: '🏳️', label: '미로 나가기', fn: mzQuitAsk };
  return null;
}
function mzMini(ctx) {
  const W = XW.maze, O = W.O, n = MZ.n, half = n * MZ_S / 2, sc = 2.6;
  const X = x => 150 + (x - P.pos.x) * sc, Z = z => 150 + (z - P.pos.z) * sc;
  ctx.fillStyle = MZ.th === 'space' ? '#1a1440' : '#cfe8c0'; ctx.fillRect(0, 0, 300, 300);
  if (!MZ.walls) return;
  // 지나간 칸만 보여요 (미로 전체는 비밀!)
  ctx.fillStyle = MZ.th === 'space' ? '#3a2f7a' : '#fff7d6';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (MZ.seen[r][c]) ctx.fillRect(X(O.x + c * MZ_S - half), Z(O.z + r * MZ_S - half), MZ_S * sc + 0.5, MZ_S * sc + 0.5);
  ctx.strokeStyle = MZ_TH[MZ.th].wall; ctx.lineWidth = 3; ctx.beginPath();
  const g = MZ.walls, near = (r, c) => MZ.seen[clamp(r, 0, n - 1)][clamp(c, 0, n - 1)];
  for (let r = 0; r <= n; r++) for (let c = 0; c < n; c++) if (g.h[r][c] && (near(r - 1, c) || near(r, c))) { ctx.moveTo(X(O.x + c * MZ_S - half), Z(O.z + r * MZ_S - half)); ctx.lineTo(X(O.x + (c + 1) * MZ_S - half), Z(O.z + r * MZ_S - half)); }
  for (let r = 0; r < n; r++) for (let c = 0; c <= n; c++) if (g.v[r][c] && (near(r, c - 1) || near(r, c))) { ctx.moveTo(X(O.x + c * MZ_S - half), Z(O.z + r * MZ_S - half)); ctx.lineTo(X(O.x + c * MZ_S - half), Z(O.z + (r + 1) * MZ_S - half)); }
  ctx.stroke();
  ctx.font = '18px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('🏁', X(MZ.start.x), Z(MZ.start.z));
  if (MZ.state === 'done' || MZ.t > 90) ctx.fillText('🚪', X(MZ.exit.x), Z(MZ.exit.z));
}

// ---------- 👫 친구랑 같이 ----------
function mzNet(d, from) {
  if (NET.role === 'host') { d.id = from; NET.b.sendExcept(from, JSON.stringify(d)); }
  const pr = NET.peers.get(d.id), who = String(d.name || (pr && pr.name) || '친구').slice(0, 12);
  if (d.op === 'start') {
    if (!MZ_TH[d.th]) return;
    if (SPACE.mode === 'maze' && MZ.state === 'run') { toast(`🌀 ${who}(이)가 새 미로를 시작했어요!`); return; }
    if (!playing || blocked()) return;
    Snd.bell();
    sheet(`🌀 ${who}(이)가 ${MZ_TH[d.th].icon} ${MZ_TH[d.th].name} 게임에 불렀어요!`, [
      { icon: '🏃', label: '같이 하기!', sub: '누가 먼저 탈출할까요?', fn: () => mzGo(d.th, d.seed | 0, true) },
      { icon: '🙅', label: '다음에 할래요', sub: '지금 하던 거 계속', fn: () => {} },
    ]);
  } else if (d.op === 'fin') {
    if (SPACE.mode !== 'maze' || (d.seed | 0) !== MZ.seed) return;
    MZ.race.push({ name: who, t: +d.tm || 0 }); MZ.race.sort((a, b) => a.t - b.t); mzRankHtml();
    const i = MZ.race.findIndex(x => x.name === who && x.t === (+d.tm || 0));
    toast(`${MEDAL[i] || '🏅'} ${who}(이)가 ${mzFmt(+d.tm || 0)}만에 탈출했어요!${MZ.state === 'run' ? ' 나도 서둘러요!' : ''}`);
  }
}

// ================= 🐾 펫 보내기 / 부르기 =================
const petAway = () => !!save.petAway;
{
  const _ps = petSync;
  petSync = function () {
    if (save.petAway) { if (PET.me) { scene.remove(PET.me.g); PET.me = null; } PET.key = 'away'; return; }
    if (PET.key === 'away') PET.key = '';
    _ps();
  };
  const _pm = petMenu;
  petMenu = function () {
    const p = PET.me; if (!p) return;
    const _sheet = sheet;
    sheet = function (title, opts) { sheet = _sheet; return _sheet(title, opts.concat([{ icon: '🏠', label: '집에 보내기', sub: `${p.name}이(가) 잠깐 쉬러 가요`, fn: petSendAway }])); };
    _pm();
  };
}
function petSendAway() {
  const p = PET.me; if (!p) return;
  const T = PET_TYPES[p.kind];
  say(p, '안녕~ 이따 또 놀자! 👋', 1.6); Snd.tone(T.sound[1], 0.2, 'sine', 0.1); Snd.tone(T.sound[0], 0.25, 'sine', 0.08, 0, 0.2);
  p.act = 'happy'; p.actT = 1;
  setTimeout(() => {
    if (!PET.me) return;
    PS.burst(PET.me.pos.x, PET.me.pos.y + 0.6, PET.me.pos.z, 40, ['#ffffff', '#ffd23f', '#ff8fc8'], 4); Snd.pop();
    save.petAway = true; store(); petSync(); uiKey = '';
    toast(`${T.icon} ${p.name}이(가) 집으로 쉬러 갔어요. 메뉴의 🐾 펫 부르기로 다시 불러요`);
  }, 1100);
}
function petCallBack() {
  save.petAway = false; store(); petSync();
  const p = PET.me; if (!p) { toast('🐾 펫이 없어요. 캐릭터 만들기에서 펫을 골라요'); return; }
  p.pos.set(P.pos.x - Math.sin(P.heading) * 2, P.pos.y, P.pos.z - Math.cos(P.heading) * 2);
  PS.burst(p.pos.x, p.pos.y + 0.6, p.pos.z, 40, ['#ffffff', '#ffd23f', '#ff8fc8'], 4); Snd.fanfare();
  say(p, '왔어요! 보고 싶었어요 💗', 2); uiKey = '';
  toast(`${PET_TYPES[p.kind].icon} ${p.name}이(가) 달려왔어요!`);
}
// 화면에서 펫을 톡! 누르면 펫 메뉴
(() => {
  const touch = $('touch'), ray = new THREE.Raycaster(); let down = null;
  touch.addEventListener('pointerdown', e => { down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  touch.addEventListener('pointerup', e => {
    const d = down; down = null;
    if (!d || d.id !== e.pointerId || !playing || blocked() || !PET.me || !PET.me.g.visible) return;
    if (performance.now() - d.t > 450 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
    if (typeof ISL !== 'undefined' && ISL.build && ISL.tool) return;
    ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
    const hit = ray.intersectObject(PET.me.g, true).length || ray.ray.distanceToPoint(PET.me.g.position.clone().add(new THREE.Vector3(0, 0.5, 0))) < 0.7;
    if (hit) { Snd.click(); petMenu(); }
  }, true);
})();

// ---------- 이어 붙이기 ----------
{
  const _xe = xwEnter, _xenv = xwEnv, _xi = xwInteract, _xm = xwMini, _xt = xwTick;
  xwEnter = function (mode) {
    if (mode !== 'maze') return _xe(mode);
    if (!SPACE.built) buildSpace();
    XW.maze.built = true;
    if (!XW.maze.group) { XW.maze.group = new THREE.Group(); XW.maze.group.position.copy(XW.maze.O); XW.maze.group.visible = false; scene.add(XW.maze.group); }
    setSpaceEnv('maze'); moveCompsHere(scene);
  };
  xwEnv = function (mode) { if (mode === 'maze') mzEnv(); else _xenv(mode); };
  xwInteract = function () { return SPACE.mode === 'maze' ? mzInteract() : _xi(); };
  xwMini = function (ctx) { if (SPACE.mode === 'maze') mzMini(ctx); else _xm(ctx); };
  xwTick = function (dt) { _xt(dt); mzTick(dt); };
  // 미로에서는 변신하면 벽을 넘어가니까 안 돼요
  // toggleHero는 city-play.js(맨 마지막)에 있어서 다 읽힌 뒤에 이어 붙여요
  window.addEventListener('DOMContentLoaded', () => {
    const _th = toggleHero;
    toggleHero = function () { if (SPACE.mode === 'maze') { toast('🌀 미로에서는 변신할 수 없어요! 걸어서 찾아요'); return; } _th(); };
  });
  const _wa = typeof wonAnimal === 'function' ? wonAnimal : null;
  if (_wa) wonAnimal = function (k) { if (k && SPACE.mode === 'maze') { toast('🌀 미로에서는 동물 변신을 할 수 없어요'); return; } return _wa(k); };
  // 친구와 같은 미로에 있을 때만 서로 보여요
  const _mp = myPlace;
  myPlace = function () { return SPACE.mode === 'maze' && !INT.active ? 'maze:' + MZ.seed : _mp(); };
  const _om = onNetMsg;
  onNetMsg = function (d, from, raw) { if (d && d.t === 'mz') { mzNet(d, from); return; } _om(d, from, raw); };
  const _wm = wonMenu;
  wonMenu = function () {
    const o = _wm(); if (!o.length) return o;
    o.splice(2, 0, { icon: '🌀', label: '미로 찾기', sub: '숲·사탕·얼음·우주', fn: mazeMenu });
    if (petAway()) o.splice(3, 0, { icon: '🐾', label: '펫 부르기', sub: '쉬러 간 펫을 불러요', fn: petCallBack });
    return o;
  };
}

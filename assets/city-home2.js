'use strict';
// ===== 꼬마 시티 탐험 (우리 집 v2): 첨부한 평면도대로 지은 우리 집 + 엄마·아빠 + 🏠 바로 집으로 버튼 =====
// 평면도 (위가 북쪽):
//  [책방][옷방]   [ 부엌 (ㄷ자 조리대) ][다용도실]
//  [창고][화장실] [  식탁              ][놀이방][  현관  ]
//  [ 엄마 아빠 방 ][ 거실 ────── 복도 ─────────────][화장실]
//  [   (침대)    ][ 소파·TV  ][ 공부방 ][  내 방   ]
//  [  베란다     ]
const HP_X = { a: -11.2, b: -8.2, d: -5.3, e: 1.0, e2: 1.9, f: 4.0, g: 6.6, h: 8.5, i: 11.2 };
const HP_Z = { A: -7.2, B: -4.8, C: -3.8, D: -2.5, E: -0.6, E2: -0.4, F2: 1.5, G: 5.1, H: 7.3 };
const HOME_S = 3.2; // 3.2 x 3.2 = 약 10.2배 넓이 대저택!
const HPH = 4.6;
// [아이디, 이름, 바닥, x0, x1, z0, z1]
const HP_ROOMS = (() => {
  const { a, b, d, e, e2, f, g, h, i } = HP_X, { A, B, C, D, E, E2, F2, G, H } = HP_Z;
  return [
    ['book', '📚 책방', 'deco', a, b, A, D], ['closet', '👗 옷방', 'deco', b, d, A, B], ['bath1', '🛁 엄마 아빠 화장실', 'tile', b, d, B, E],
    ['nook', '📦 창고', 'deco', a, b, D, E], ['master', '🛏️ 엄마 아빠 방', 'deco', a, d, E, G], ['balc', '🌿 베란다', 'tile', a, d, G, H],
    ['living', '🛋️ 거실과 부엌', 'deco', d, e, A, H], ['living', '🛋️ 거실', 'deco', e, e2, E2, H], ['living', '🚪 복도', 'deco', e, h, E2, F2],
    ['util', '🧺 다용도실', 'tile', e, f, A, C], ['play', '🎹 놀이방', 'deco', e, f, C, E2], ['entry', '👟 현관', 'hex', f, h, C, E2],
    ['bath2', '🚽 화장실', 'tile', h, i, -2.0, F2], ['study', '✏️ 공부방', 'deco', e2, g, F2, H], ['mine', '⭐ 내 방', 'deco', g, i, F2, H],
  ];
})();
// 문: [x, z, 너비, 'v' 세로 벽 | 'h' 가로 벽]
const HP_DOORS = (() => {
  const { b, d, e, h } = HP_X, { D, E, E2, F2, G } = HP_Z;
  return [[-9.7, D, 1.3, 'h'], [b, -6.0, 1.2, 'v'], [b, -1.5, 1.2, 'v'], [-9.6, E, 1.4, 'h'], [d, 0.6, 1.5, 'v'], [-8.2, G, 1.6, 'h'],
    [e, -5.6, 1.3, 'v'], [2.5, E2, 1.3, 'h'], [5.2, E2, 1.3, 'h'], [6.4, E2, 1.3, 'h'], [7.5, E2, 1.3, 'h'], [h, 0.5, 1.3, 'v'], [3.0, F2, 1.4, 'h'], [7.6, F2, 1.4, 'h']];
})();
const HOME2 = { rect: -1, room: '', tv: null, mom: null, dad: null, cookDay: 0 };
function hpRectAt(lx, lz) { for (let k = 0; k < HP_ROOMS.length; k++) { const r = HP_ROOMS[k]; if (lx >= r[3] && lx <= r[4] && lz >= r[5] && lz <= r[6]) return k; } return -1; }
function hpWalls(R, col) {
  const res = 0.1, X0 = HP_X.a, Z0 = HP_Z.A, nx = Math.round((HP_X.i - X0) / res), nz = Math.round((HP_Z.H - Z0) / res);
  const lab = new Int16Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = hpRectAt(X0 + (i + 0.5) * res, Z0 + (j + 0.5) * res); lab[j * nx + i] = k < 0 ? -1 : HP_ROOMS.findIndex(r => r[0] === HP_ROOMS[k][0]); }
  const at = (i, j) => i < 0 || j < 0 || i >= nx || j >= nz ? -1 : lab[j * nx + i];
  const T = 0.2;
  const nearDoor = (x, z, ax) => HP_DOORS.some(([dx, dz, w, a]) => a === ax && Math.abs((a === 'v' ? x - dx : z - dz)) < 0.16 && Math.abs((a === 'v' ? z - dz : x - dx)) < w / 2);
  const put = (x0, x1, z0, z1) => {
    const sx0 = x0 * HOME_S, sx1 = x1 * HOME_S, sz0 = z0 * HOME_S, sz1 = z1 * HOME_S;
    const w = sx1 - sx0, d = sz1 - sz0;
    R.wall.add(G.box, M(IO.x + (sx0 + sx1) / 2, HPH / 2, IO.z + (sz0 + sz1) / 2, w, HPH, d), col, wallUV(w, HPH, d));
    iCol(IO.x + sx0, IO.x + sx1, IO.z + sz0, IO.z + sz1, 0, HPH);
  };
  // 세로 벽
  for (let i = 0; i <= nx; i++) {
    let s = -1;
    for (let j = 0; j <= nz; j++) {
      const x = X0 + i * res, z = Z0 + (j + 0.5) * res;
      const wall = j < nz && at(i - 1, j) !== at(i, j) && !nearDoor(x, z, 'v');
      if (wall && s < 0) s = j;
      if (!wall && s >= 0) { put(x - T / 2, x + T / 2, Z0 + s * res - T / 2, Z0 + j * res + T / 2); s = -1; }
    }
  }
  // 가로 벽
  for (let j = 0; j <= nz; j++) {
    let s = -1;
    for (let i = 0; i <= nx; i++) {
      const z = Z0 + j * res, x = X0 + (i + 0.5) * res;
      const wall = i < nx && at(i, j - 1) !== at(i, j) && !nearDoor(x, z, 'h');
      if (wall && s < 0) s = i;
      if (!wall && s >= 0) { put(X0 + s * res - T / 2, X0 + i * res + T / 2, z - T / 2, z + T / 2); s = -1; }
    }
  }
  // 문 위쪽 벽 (문틀)
  for (const [dx, dz, w, a] of HP_DOORS) {
    const sw = w * HOME_S;
    if (a === 'v') R.wall.add(G.box, M(IO.x + dx * HOME_S, 2.55 + (HPH - 2.55) / 2, IO.z + dz * HOME_S, T, HPH - 2.55, sw), col, wallUV(T, HPH - 2.55, sw));
    else R.wall.add(G.box, M(IO.x + dx * HOME_S, 2.55 + (HPH - 2.55) / 2, IO.z + dz * HOME_S, sw, HPH - 2.55, T), col, wallUV(sw, HPH - 2.55, T));
  }
}
function hpFloor(R, kind, deco, x0, x1, z0, z1) {
  x0 *= HOME_S; x1 *= HOME_S; z0 *= HOME_S; z1 *= HOME_S;
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const tiles = (c1, c2, s) => { s *= 2.2; for (let x = x0; x < x1 - 0.01; x += s) for (let z = z0; z < z1 - 0.01; z += s) { const ww = Math.min(s, x1 - x), dd = Math.min(s, z1 - z); R.solid.add(G.box, M(IO.x + x + ww / 2, -0.1, IO.z + z + dd / 2, ww, 0.2, dd), C((Math.round((x - x0) / s) + Math.round((z - z0) / s)) % 2 ? c1 : c2)); } };
  if (kind === 'tile') tiles('#c9ccd6', '#e4e6ee', 0.8);
  else if (kind === 'hex') tiles('#e9e9ee', '#d8d9e0', 0.6);
  else if (deco === 'pink') tiles('#ffb3d1', '#ffffff', 1);
  else if (deco === 'play') tiles('#ffd1e8', '#d6ecff', 1.2);
  else floorBatch(R, TEX[deco] ? deco : 'wood').add(G.box, M(IO.x + cx, -0.1, IO.z + cz, w, 0.2, d), C('#ffffff'), topUV(w, d, 2.5));
}
const WIN = (R, x, z, ax, len) => { if (ax === 'x') { FG(R, x, 1.7, z, len, 1.1, 0.05, '#d6f2ff'); F(R, x, 1.05, z, len + 0.2, 0.08, 0.16, '#ffffff'); } else { FG(R, x, 1.7, z, 0.05, 1.1, len, '#d6f2ff'); F(R, x, 1.05, z, 0.16, 0.08, len + 0.2, '#ffffff'); } };
function hpBed(R, bx, bz, h, y) {
  if (h.bed === 'car') {
    F(R, bx, y, bz, 2.0, 0.6, 2.8, '#e8384f', true); F(R, bx, y + 0.6, bz, 1.7, 0.2, 2.4, '#ffffff'); F(R, bx, y + 0.6, bz - 1.3, 2.0, 0.5, 0.25, '#e8384f');
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) R.solid.add(G.cyl, M(IO.x + bx + sx * 1.0, y + 0.3, IO.z + bz + sz * 0.9, 0.6, 0.25, 0.6, 0, 0, Math.PI / 2), C('#2d3436'));
  } else if (h.bed === 'rocket') {
    F(R, bx, y, bz, 1.9, 0.5, 2.6, '#d9dde6', true); F(R, bx, y + 0.5, bz, 1.7, 0.2, 2.4, '#3d9bff');
    R.solid.add(G.cone, M(IO.x + bx, y + 0.5, IO.z + bz + 1.6, 1.8, 1.0, 1.0, 0, Math.PI / 2), C('#e8384f'));
  } else {
    F(R, bx, y, bz, 1.8, 0.4, 2.4, h.bed === 'princess' ? '#ffffff' : '#c0834a', true);
    F(R, bx, y + 0.4, bz, 1.7, 0.22, 2.3, '#ffffff'); F(R, bx, y + 0.62, bz + 0.3, 1.72, 0.1, 1.5, h.bed === 'princess' ? '#ff9ad5' : '#5bc0eb');
    F(R, bx, y + 0.62, bz - 0.75, 1.0, 0.16, 0.5, '#ffffff');
    if (h.bed === 'princess') { for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) FC(R, bx + sx * 0.85, y, bz + sz * 1.15, 0.05, 2.6, '#ffd23f'); F(R, bx, y + 2.6, bz, 1.9, 0.12, 2.5, '#ff9ad5'); }
  }
}
function hpToy(R, tx, tz, h, y) {
  if (h.toy === 'teddy') { FB(R, tx, y + 0.6, tz, 1.2, '#b07a4a'); FB(R, tx, y + 1.45, tz, 0.85, '#b07a4a'); FB(R, tx - 0.32, y + 1.85, tz, 0.3, '#b07a4a'); FB(R, tx + 0.32, y + 1.85, tz, 0.3, '#b07a4a'); FB(R, tx, y + 1.38, tz + 0.38, 0.3, '#f2d29b'); iCol(IO.x + tx - 0.6, IO.x + tx + 0.6, IO.z + tz - 0.6, IO.z + tz + 0.6, y, y + 2); addItem(tx, tz + 1.2, y, '🧸', '곰인형 안아 주기', () => { P.cheerT = 1.4; say(P, '곰돌아 사랑해! 💗', 1.8); Snd.pop(); }); }
  else if (h.toy === 'slide') { F(R, tx, y, tz - 0.8, 0.9, 1.6, 0.9, '#3d9bff', true); R.solid.add(G.box, M(IO.x + tx, y + 0.85, IO.z + tz + 0.9, 0.8, 0.1, 3.0, 0, 0.5), C('#ffd23f')); addItem(tx - 1.0, tz - 0.8, y, '🛝', '미끄럼틀 타기', () => scriptMove([IO.x + tx, y + 1.65, IO.z + tz - 0.6], [IO.x + tx, y, IO.z + tz + 2.4], 0.9, 'sit', 0)); }
  else if (h.toy === 'train') { for (let k = 0; k < 4; k++) { F(R, tx + k * 0.75 - 1.2, y, tz, 0.65, 0.5, 0.5, ['#e8384f', '#3d9bff', '#ffd23f', '#34c759'][k], true); } addItem(tx, tz + 1.1, y, '🚂', '기차 놀이', () => { Snd.tone(660, 0.3, 'square', 0.08); Snd.tone(520, 0.4, 'square', 0.08, 0, 0.3); say(P, '칙칙폭폭~ 🚂', 1.8); }); }
  else if (h.toy === 'blocks') { for (let k = 0; k < 14; k++) F(R, tx - 0.8 + (k % 4) * 0.42, y + Math.floor(k / 4) * 0.4, tz, 0.4, 0.38, 0.4, pick(['#e8384f', '#3d9bff', '#ffd23f', '#34c759', '#a66bff']), k < 4); addItem(tx, tz + 1.1, y, '🧱', '블록 쌓기', () => { Snd.pop(); say(P, '높이높이 성을 쌓아요! 🏰', 1.8); }); }
  else { R.solid.add(G.cone, M(IO.x + tx, y + 1.0, IO.z + tz, 2.0, 2.0, 2.0, 0.4), C('#fff1d6')); R.solid.add(G.cone, M(IO.x + tx, y + 2.1, IO.z + tz, 0.5, 0.5, 0.5), C('#e8384f')); iCol(IO.x + tx - 0.7, IO.x + tx + 0.7, IO.z + tz - 0.7, IO.z + tz + 0.7, y, y + 2); addItem(tx, tz + 1.3, y, '⛺', '텐트 놀이', () => { P.cheerT = 1.2; say(P, '비밀 기지다! ⛺', 1.8); Snd.pop(); }); }
}
const MOM_LOOK = { name: '엄마', skin: '#ffe3cc', hair: 'long', hairColor: '#4a2c1c', shirt: '#ff8fc8', shirt2: '#ffffff', pattern: 'flower', bottom: 'skirt', pants: '#6c5ce7', shoes: '#ffffff', shoeType: 'formal', eyes: 'lash', lips: 'pink', deco: 'blush', scale: 1.22 };
const DAD_LOOK = { name: '아빠', skin: '#f5c9a3', hair: 'short', hairColor: '#1c1c1c', shirt: '#3d9bff', shirt2: '#ffffff', pattern: 'check', outfit: 'shirt', pants: '#2d3436', shoes: '#5b3a29', shoeType: 'formal', glasses: 'round', brows: 'thick', scale: 1.28 };

// ---------- 👩👨 엄마·아빠 손잡고 외출 / 달 구출 / TV ----------
const PARENTS = {
  mom: { key: 'mom', name: '엄마', icon: '👩', look: MOM_LOOK, loc: 'home', pos: new THREE.Vector3(), heading: Math.PI, ped: null, voice: 'F1' },
  dad: { key: 'dad', name: '아빠', icon: '👨', look: DAD_LOOK, loc: 'home', pos: new THREE.Vector3(), heading: -Math.PI / 2, ped: null, voice: 'M1' },
};
function ensureParentPed(k) {
  const pr = PARENTS[k];
  if (!pr.ped) {
    const person = makePerson(Object.assign({}, LOOK_DEFAULT, pr.look));
    pr.ped = { person, pos: person.g.position, heading: pr.heading, mode: 'free', seated: false, name: pr.name, parentKey: k };
  }
  return pr.ped;
}
function holdParent(k) {
  if (P.scale !== 1) { toast('원래 크기로 돌아와야 손을 잡을 수 있어요 🤝'); return; }
  const pr = PARENTS[k];
  const ped = ensureParentPed(k);
  if (P.comps.includes(ped)) return;
  if (INT.active && INT.kind === 'home' && INT.door === myHomeDoor()) {
    const st = HOME2[k];
    if (st) {
      ped.pos.copy(st.pos);
      ped.heading = st.heading;
      if (st.person && st.person.g && st.person.g.parent) st.person.g.parent.remove(st.person.g);
      const idx = INT.npcs.indexOf(st); if (idx >= 0) INT.npcs.splice(idx, 1);
      HOME2[k] = null;
      const itIdx = INT.items.findIndex(it => it.parentKey === k);
      if (itIdx >= 0) INT.items.splice(itIdx, 1);
    } else {
      ped.pos.copy(P.pos);
    }
    INT.group.add(ped.person.g);
  } else {
    ped.pos.copy(pr.pos);
    ped.heading = pr.heading;
    (SPACE.mode ? scene : world.group).add(ped.person.g);
  }
  pr.loc = 'holding';
  ped.mode = 'follow';
  ped.seated = false;
  ped.person.g.visible = true;
  ped.person.g.scale.setScalar(ped.person.o.scale || 1);
  P.comps.push(ped);
  Snd.pop();
  say(ped, `${myCall()}, 손잡고 같이 가자! 🤝`, 2.6);
  if (typeof koSpeak === 'function') koSpeak(`${myCall()}, 손잡고 같이 가자!`, true, { style: pr.voice });
  PS.burst(ped.pos.x, ped.pos.y + 1.5, ped.pos.z, 20, ['#ff6fae', '#ffd23f', '#ffffff'], 3);
  uiKey = '';
}
function releaseParentPed(ped, msg = true) {
  const pr = PARENTS[ped.parentKey];
  if (!pr) return;
  const loc = SPACE.mode || 'town';
  pr.loc = loc;
  pr.pos.copy(ped.pos);
  if (SPACE.mode !== 'space') pr.pos.y = groundAt(pr.pos.x, pr.pos.z, pr.pos.y + 2);
  ped.pos.copy(pr.pos);
  pr.heading = ped.heading;
  ped.mode = 'free';
  const targetParent = SPACE.mode ? scene : world.group;
  if (ped.person.g.parent !== targetParent) targetParent.add(ped.person.g);
  ped.person.g.visible = !INT.active && ((SPACE.mode || 'town') === pr.loc);
  if (loc === 'moon') {
    if (msg) {
      say(ped, '어머! 달에 남았네? 다시 손잡고 집에 데려가 줘~ 🌙', 3.2);
      if (typeof koSpeak === 'function') koSpeak('어머! 달에 남았네? 다시 손잡고 집에 데려가 줘', true, { style: pr.voice });
    }
  } else if (msg) {
    say(ped, '여기서 잠깐 기다릴게! 다시 손잡아 줘 😊', 2.4);
  }
}
function nearStrandedParent() {
  const here = SPACE.mode || 'town';
  let best = null, bd = 3.2;
  for (const k of ['mom', 'dad']) {
    const pr = PARENTS[k];
    if (pr.loc !== here || !pr.ped) continue;
    const d = pr.ped.pos.distanceTo(P.pos);
    if (d < bd) { bd = d; best = pr; }
  }
  return best;
}
function resetParents() {
  for (const k of ['mom', 'dad']) {
    const pr = PARENTS[k];
    pr.loc = 'home';
    if (pr.ped && pr.ped.person && pr.ped.person.g && pr.ped.person.g.parent) pr.ped.person.g.parent.remove(pr.ped.person.g);
  }
}
function missingParents() {
  return ['mom', 'dad'].map(k => PARENTS[k]).filter(pr => pr.loc !== 'home' && pr.loc !== 'holding');
}
function parentsTick() {
  const hb = $('bHome');
  if (hb) hb.textContent = (INT.active && INT.kind === 'home' && (INT.sharedHome || INT.door === myHomeDoor())) ? '🚪 밖으로' : '🏠 집으로';
  const here = INT.active ? 'inside' : (SPACE.mode || 'town');
  for (const k of ['mom', 'dad']) {
    const pr = PARENTS[k];
    if (pr.loc === 'home' || pr.loc === 'holding' || !pr.ped) continue;
    const ped = pr.ped, show = here === pr.loc;
    ped.person.g.visible = show;
    if (!show) continue;
    const targetParent = SPACE.mode ? scene : world.group;
    if (ped.person.g.parent !== targetParent) targetParent.add(ped.person.g);
    if (SPACE.mode !== 'space') pr.pos.y = groundAt(pr.pos.x, pr.pos.z, pr.pos.y + 2);
    ped.pos.copy(pr.pos);
    const dist = ped.pos.distanceTo(P.pos);
    if (dist < 45) {
      ped.heading = Math.atan2(P.pos.x - ped.pos.x, P.pos.z - ped.pos.z);
      pose(ped.person, 'wave', 1, time);
      if (!pr.callT || time - pr.callT > 5) {
        pr.callT = time;
        say(ped, pr.loc === 'moon' ? '여기 있어! 손잡아 줘~ 🌙' : '여기 있어! 🤝', 2.6);
      }
    } else {
      pose(ped.person, 'idle', 1, time);
    }
    ped.person.g.position.copy(ped.pos);
    ped.person.g.rotation.y = ped.heading;
  }
}
if (typeof homeTick === 'function') {
  const _ht = homeTick;
  homeTick = function (dt) { _ht(dt); parentsTick(); };
}
function openParentTv(list) {
  let ov = $('tvRescue');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'tvRescue';
    ov.innerHTML = `<div class="tvbox"><div class="tvtop"><span>📺 우리 집 TV 긴급 소식</span><button id="tvClose" aria-label="닫기">✖</button></div><div class="tvscreen"><canvas id="tvCanvas" width="480" height="270"></canvas><div class="tvbub" id="tvBub"></div></div><div class="tvfoot"><button id="tvGo">🚀 구하러 가기!</button></div></div>`;
    document.body.appendChild(ov);
    const st = document.createElement('style');
    st.textContent = '#tvRescue{position:fixed;inset:0;z-index:20;display:none;align-items:center;justify-content:center;background:rgba(8,10,28,.72);backdrop-filter:blur(6px)}#tvRescue.show{display:flex}.tvbox{background:linear-gradient(160deg,#30385a,#1b2038);border:4px solid #8a95c4;border-radius:28px;padding:16px 18px;max-width:92vw;width:min(540px,92vw);box-shadow:0 20px 50px rgba(0,0,0,.6);color:#fff;text-align:center}.tvtop{display:flex;align-items:center;justify-content:space-between;font-weight:900;font-size:min(4.6vh,20px);margin-bottom:10px}#tvClose{width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.18);color:#fff;font-size:18px}.tvscreen{position:relative;border-radius:18px;overflow:hidden;border:4px solid #121526;background:#050718}#tvCanvas{display:block;width:100%;height:auto}.tvbub{position:absolute;left:50%;top:14px;transform:translateX(-50%);background:#fff;color:#222;padding:8px 16px;border-radius:18px;font-weight:900;font-size:min(4.2vh,18px);white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,.35)}.tvfoot{margin-top:12px}#tvGo{background:linear-gradient(145deg,#ff6fae,#ff9f1c);color:#fff;font-weight:900;font-size:min(4.4vh,19px);padding:10px 26px;border-radius:999px;box-shadow:0 4px 14px rgba(255,111,174,.5)}';
    document.head.appendChild(st);
    const closeTv = () => { ov.classList.remove('show'); if (ov._raf) cancelAnimationFrame(ov._raf); ov._raf = 0; };
    $('tvClose').addEventListener('click', () => { Snd.click(); closeTv(); });
    $('tvGo').addEventListener('click', () => {
      Snd.click();
      closeTv();
      if (INT.active) {
        clearInterior(); INT.pal = null; INT.king = null; INT.spaceMode = null;
        restoreEarthEnv();
        if (world) world.group.visible = true;
        sky.visible = true;
        applyQuality();
        const pad = world && world.pad;
        if (pad) {
          P.pos.set(pad.x + 2.6, groundAt(pad.x + 2.6, pad.z + 2.8), pad.z + 2.8);
          P.heading = Math.atan2(pad.x - P.pos.x, pad.z - P.pos.z);
        } else if (myHomeDoor()) {
          const d = myHomeDoor();
          P.pos.set(d.x, baseGround(d.x, d.z), d.z);
        }
        P.mode = 'walk'; P.vel.set(0, 0, 0); P.onGround = true;
        P.comps.forEach((c, i) => {
          if (world) world.group.add(c.person.g);
          c.pos.set(P.pos.x + (i + 1) * 0.9, P.pos.y, P.pos.z + 0.4);
        });
        cam.yaw = P.heading + Math.PI; cam.pitch = 0.42; cam.tDist = cam.dist = 8;
        cam.target.set(P.pos.x, P.pos.y + 1.4, P.pos.z);
        uiKey = '';
        toast('🚀 우주선 발사대에 도착했어요! 우주선을 타고 구하러 가요!');
      }
    });
  }
  const first = list[0];
  const onMoon = list.some(p => p.loc === 'moon');
  const locNames = { moon: '달', mars: '화성', snow: '눈꽃별', sea: '바닷속 마을', dream: '꿈나라', dino: '공룡 시대', future: '미래 도시', space: '우주', town: '마을' };
  const whoTxt = list.map(p => p.name).join('·');
  const line = onMoon ? '나 달에 있어! 구해줘!' : `나 ${locNames[first.loc] || '멀리'}에 있어! 구해줘!`;
  $('tvBub').textContent = `${first.icon} ${whoTxt}: "${line}"`;
  ov.classList.add('show');
  if (typeof koSpeak === 'function') koSpeak(line, true, { style: first.voice });

  const cv = $('tvCanvas'), ctx = cv.getContext('2d');
  let t0 = performance.now();
  function drawTv(now) {
    if (!ov.classList.contains('show')) return;
    const t = (now - t0) / 1000;
    ctx.clearRect(0, 0, 480, 270);
    ctx.fillStyle = onMoon ? '#06091c' : '#1b2b5e';
    ctx.fillRect(0, 0, 480, 270);
    for (let i = 0; i < 45; i++) {
      const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
      ctx.fillStyle = `rgba(255,255,255,${a})`;
      ctx.fillRect((i * 83 + 17) % 480, (i * 47 + 11) % 175, 2.5, 2.5);
    }
    ctx.fillStyle = '#2a86e8'; ctx.beginPath(); ctx.arc(390, 62, 26, 0, 7); ctx.fill();
    ctx.fillStyle = '#5cbf4a'; ctx.beginPath(); ctx.arc(384, 58, 10, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(399, 68, 7, 0, 7); ctx.fill();
    ctx.fillStyle = onMoon ? '#a5a7b4' : '#7b8aa8';
    ctx.beginPath(); ctx.ellipse(240, 285, 310, 105, 0, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(70,72,82,0.35)';
    ctx.beginPath(); ctx.ellipse(135, 222, 34, 12, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(345, 232, 42, 14, 0, 0, 7); ctx.fill();
    list.forEach((p, idx) => {
      const cx = list.length === 1 ? 240 : 195 + idx * 90;
      const cy = 195;
      const wave = Math.sin(t * 8 + idx) * 0.45;
      ctx.fillStyle = p.key === 'mom' ? '#ff7eb3' : '#3d9bff';
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx - 16, cy - 34, 32, 38, 10) : ctx.rect(cx - 16, cy - 34, 32, 38); ctx.fill();
      ctx.fillStyle = p.look.skin;
      ctx.beginPath(); ctx.arc(cx, cy - 52, 18, 0, 7); ctx.fill();
      ctx.fillStyle = p.look.hairColor;
      ctx.beginPath(); ctx.arc(cx, cy - 58, 18, Math.PI, Math.PI * 2); ctx.fill();
      if (p.key === 'mom') { ctx.fillRect(cx - 19, cy - 56, 7, 24); ctx.fillRect(cx + 12, cy - 56, 7, 24); }
      ctx.fillStyle = '#222';
      ctx.beginPath(); ctx.arc(cx - 6, cy - 52, 2.5, 0, 7); ctx.arc(cx + 6, cy - 52, 2.5, 0, 7); ctx.fill();
      ctx.strokeStyle = p.look.skin; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + 14, cy - 28); ctx.lineTo(cx + 34, cy - 48 + wave * 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 14, cy - 28); ctx.lineTo(cx - 32, cy - 42 - wave * 14); ctx.stroke();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let y = 0; y < 270; y += 6) ctx.fillRect(0, y, 480, 2);
    ov._raf = requestAnimationFrame(drawTv);
  }
  ov._raf = requestAnimationFrame(drawTv);
}
function homePlan(R, door, deco, owner, mine) {
  const y = 0, h = Object.assign({}, HOME_DEFAULT, deco || {}), { a, d, g, i } = HP_X, { A, C: Cz, F2, H } = HP_Z;
  const mF = (RR, x, yy, z, w, hh, dd, col, colOn) => F(RR, x * HOME_S, yy, z * HOME_S, w * 1.4, hh * 1.1, dd * 1.4, col, colOn);
  const mFG = (RR, x, yy, z, w, hh, dd, col) => FG(RR, x * HOME_S, yy, z * HOME_S, w * 1.4, hh * 1.1, dd * 1.4, col);
  const mFC = (RR, x, yy, z, r, hh, col) => FC(RR, x * HOME_S, yy, z * HOME_S, r * 1.4, hh * 1.1, col);
  const mFB = (RR, x, yy, z, r, col) => FB(RR, x * HOME_S, yy, z * HOME_S, r * 1.4, col);
  const mWIN = (RR, x, z, ax, len) => WIN(RR, x * HOME_S, z * HOME_S, ax, len * HOME_S);
  const mItem = (x, z, yy, ic, lb, fn, r) => addItem(x * HOME_S, z * HOME_S, yy, ic, lb, fn, (r || 1.3) * 1.4);
  const mNpc = (x, z, yy, hd, lk, line, poseK) => addNpc(x * HOME_S, z * HOME_S, yy, hd, lk, line, poseK);
  const mPot = (RR, x, yy, z, sc) => plantPot(RR, x * HOME_S, yy, z * HOME_S, sc * 1.3);
  const mBed = (RR, bx, bz, hh, yy) => hpBed(RR, bx * HOME_S, bz * HOME_S, hh, yy);
  const mToy = (RR, tx, tz, hh, yy) => hpToy(RR, tx * HOME_S, tz * HOME_S, hh, yy);
  const mRest = (k, wx, yy, wz, hd) => restAt(k, IO.x + (wx - IO.x) * HOME_S, yy, IO.z + (wz - IO.z) * HOME_S, hd);
  for (const r of HP_ROOMS) hpFloor(R, r[2], h.floor, r[3], r[4], r[5], r[6]);
  hpWalls(R, C(h.wall));
  // 천장 없이 위에서 내려다보는 인형의 집처럼 (평면도처럼 보여요)
  const house = { x0: IO.x + a * HOME_S - 6, x1: IO.x + i * HOME_S + 6, z0: IO.z + A * HOME_S - 6, z1: IO.z + H * HOME_S + 6, y, h: 32 };
  INT.rooms = HP_ROOMS.map(() => house);
  HOME2.cam = false;
  // 창문
  for (const [x, z, ax, len] of [[-9.7, A + 0.12, 'x', 1.6], [-6.75, A + 0.12, 'x', 1.6], [-3.4, A + 0.12, 'x', 2], [-0.6, A + 0.12, 'x', 1.6], [2.5, A + 0.12, 'x', 1.4], [-9.4, H - 0.12, 'x', 1.8], [-6.9, H - 0.12, 'x', 1.6], [-3.2, H - 0.12, 'x', 2.2], [-0.4, H - 0.12, 'x', 2.2], [4.2, H - 0.12, 'x', 2], [8.9, H - 0.12, 'x', 2], [a + 0.12, 2.2, 'z', 1.8], [i - 0.12, 4.4, 'z', 1.8]]) mWIN(R, x, z, ax, len);
  // 현관 (나가는 문)
  mF(R, 6.4, y, Cz + 0.12, 1.3, 2.4, 0.08, '#8a5a3b'); mFG(R, 6.85, y + 1.2, Cz + 0.18, 0.1, 0.1, 0.05, '#ffd23f');
  mF(R, 7.9, y, -2.1, 0.5, 2.0, 1.4, '#c9a27a', true);
  mItem(6.4, Cz + 0.9, y, '🚪', '나가기', () => exitInterior(false), 1.3);
  const ns = iMesh(new THREE.PlaneGeometry(3.4, 1.2), signMat(`⭐ ${owner}네 대저택`, '#ff6fae', '#ffffff')); ns.position.set(IO.x + 6.4 * HOME_S, y + 3.2, IO.z + Cz * HOME_S + 0.16);
  // 🍳 부엌: ㄷ자 조리대
  const counter = (x, z, w, dd) => { mF(R, x, y, z, w, 0.88, dd, '#f4f6fb', true); mF(R, x, y + 0.88, z, w + 0.06, 0.06, dd + 0.06, '#9aa0ad'); };
  counter(-2.0, -6.75, 5.7, 0.8); counter(-4.4, -4.85, 0.9, 3.0); counter(-2.65, -3.4, 1.9, 0.8);
  mF(R, -2.4, y + 0.9, -6.75, 1.0, 0.04, 0.55, '#7f8796'); mFC(R, -2.4, y + 0.95, -7.0, 0.04, 0.4, '#c9ccd6');
  for (const [sx, sz] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) R.solid.add(G.cyl, M(IO.x - 4.4 + sx, y + 0.95, IO.z - 5.3 + sz, 0.3, 0.02, 0.3), C('#2d3436'));
  mF(R, 0.45, y, -6.75, 0.9, 2.1, 0.8, '#e6ecf5', true); mF(R, 0.45, y + 1.3, -6.33, 0.85, 0.02, 0.02, '#9aa0ad');
  // 🍽️ 식탁과 의자 4개
  mF(R, 0.0, y, -1.4, 1.6, 0.75, 1.0, '#8a5a3b', true);
  for (const [cx, cz, r] of [[-0.4, -2.2, 0], [0.4, -2.2, 0], [-0.4, -0.6, Math.PI], [0.4, -0.6, Math.PI]]) { mF(R, cx, y, cz, 0.45, 0.45, 0.45, '#f4f6fb'); mF(R, cx, y + 0.45, cz + (r ? 0.2 : -0.2), 0.45, 0.5, 0.06, '#f4f6fb'); }
  // 🛋️ 거실: 소파, 탁자, TV
  const sofa = h.sofa === 'none' ? '#b8c0d0' : h.sofa;
  mF(R, 0.9, y, 3.9, 1.0, 0.45, 3.0, sofa, true); mF(R, 1.35, y + 0.45, 3.9, 0.22, 0.6, 3.0, sofa); mF(R, 0.9, y + 0.45, 2.45, 1.0, 0.25, 0.2, sofa); mF(R, 0.9, y + 0.45, 5.35, 1.0, 0.25, 0.2, sofa);
  R.solid.add(G.cyl, M(IO.x - 1.6, y + 0.01, IO.z + 3.9, 4.2, 0.02, 3.4), C(h.rug));
  mF(R, -0.5, y, 3.9, 0.7, 0.42, 1.8, '#8a5a3b', true);
  mF(R, d + 0.35, y, 3.9, 0.5, 0.5, 2.6, '#5b3a29', true); mF(R, d + 0.2, y + 1.0, 3.9, 0.08, 1.45, 2.5, '#1b1f2a');
  const tv = iMesh(new THREE.PlaneGeometry(3.2, 1.8), new THREE.MeshBasicMaterial({ color: '#2a2f45' })); tv.position.set(IO.x + (d + 0.26) * HOME_S, y + 2.0, IO.z + 3.9 * HOME_S); tv.rotation.y = Math.PI / 2;
  INT.tv = { mesh: tv, on: false }; HOME2.tv = INT.tv;
  const tvToggle = () => {
    const miss = mine ? missingParents() : [];
    if (miss.length) {
      INT.tv.on = true;
      Snd.click();
      openParentTv(miss);
      return;
    }
    INT.tv.on = !INT.tv.on; if (!INT.tv.on) tv.material.color.set('#2a2f45'); Snd.click(); say(P, INT.tv.on ? pick(['📺 만화 시작! 😆', '📺 우와 재밌다!']) : '📺 TV 끝! 눈이 쉬어요', 1.6);
  };
  mItem(-3.6, 3.9, y, '📺', mine && missingParents().length ? 'TV로 엄마·아빠 찾기' : 'TV 켜기/끄기', tvToggle, 1.3);
  mPot(R, d + 0.5, y, 6.6, 0.8);
  // 🛏️ 엄마 아빠 방: 큰 침대
  mF(R, -9.4, y, 2.2, 3.0, 0.45, 2.6, '#c0834a', true); mF(R, -9.4, y + 0.45, 2.2, 2.9, 0.22, 2.5, '#ffffff'); mF(R, -8.9, y + 0.67, 2.2, 1.9, 0.1, 2.52, '#b7a6e8');
  for (const pz of [1.6, 2.8]) mF(R, -10.4, y + 0.67, pz, 0.5, 0.16, 0.9, '#ffffff');
  mF(R, a + 0.15, y, 2.2, 0.14, 1.4, 2.8, '#8a5a3b');
  mF(R, -6.0, y, 4.5, 1.2, 1.9, 0.6, '#d9b38c', true);
  mItem(-7.4, 2.2, y, '😴', '엄마 아빠 침대에서 뒹굴기', () => mRest('sleep', IO.x - 9.2, y + 0.05, IO.z + 2.2, Math.PI / 2), 1.4);
  // 🛁 엄마 아빠 화장실
  R.glass.add(G.box, M(IO.x - 7.2, y + 1.1, IO.z - 3.8, 1.4, 2.2, 1.4), C('#d6f2ff')); mFC(R, -7.2, y + 2.1, -3.8, 0.15, 0.06, '#c9ccd6');
  mF(R, -5.75, y, -1.3, 0.55, 0.45, 0.7, '#ffffff', true); mF(R, -5.6, y + 0.45, -1.3, 0.25, 0.5, 0.6, '#ffffff');
  mF(R, -6.6, y, -1.0, 0.8, 0.85, 0.45, '#ffffff', true);
  // 🛁 화장실 (욕조)
  mF(R, 9.7, y, -1.2, 2.4, 0.6, 1.1, '#ffffff', true); mFG(R, 9.7, y + 0.55, -1.2, 2.1, 0.04, 0.85, '#9ad8ff');
  mF(R, 10.6, y, 0.85, 0.7, 0.45, 0.55, '#ffffff', true); mF(R, 10.95, y + 0.45, 0.85, 0.2, 0.5, 0.55, '#ffffff');
  mItem(9.7, 0.1, y, '🛁', '목욕하기', () => { Snd.water(); P.cheerT = 1.4; say(P, pick(['뽀득뽀득~ 🫧', '첨벙첨벙 목욕 시간! 🛁']), 1.8); for (let k = 0; k < 30; k++) PS.emit(IO.x + 9.7 + rand(-1, 1), y + 0.8, IO.z - 1.2 + rand(-0.4, 0.4), rand(-0.5, 0.5), rand(0.5, 1.5), rand(-0.5, 0.5), 1.2, pick(['#ffffff', '#d6f2ff'])); }, 1.3);
  // 🧺 다용도실
  for (const [wx, c] of [[1.6, '#ffffff'], [2.7, '#f0f2f7']]) { mF(R, wx, y, -6.7, 0.95, 1.0, 0.8, c, true); R.solid.add(G.cyl, M(IO.x + wx, y + 0.55, IO.z - 6.29, 0.6, 0.04, 0.6, 0, Math.PI / 2), C('#9ad8ff')); }
  mItem(2.1, -5.4, y, '🧺', '빨래 돌리기', () => { Snd.tone(220, 1.2, 'sine', 0.05, 260); say(P, '윙윙~ 빨래가 빙글빙글 🧺', 1.8); }, 1.2);
  // 🎹 놀이방: 피아노와 이젤
  mF(R, 2.4, y, -3.4, 1.7, 1.0, 0.55, '#2d3436', true); mF(R, 2.4, y + 0.75, -3.08, 1.6, 0.05, 0.22, '#ffffff');
  for (let k = 0; k < 8; k++) mF(R, 1.7 + k * 0.2, y + 0.79, -3.12, 0.08, 0.02, 0.12, '#1b1f2a');
  mItem(2.4, -2.3, y, '🎹', '피아노 치기', () => { [523, 523, 784, 784, 880, 880, 784, 0, 698, 698, 659, 659, 587, 587, 523].forEach((fq, k) => { if (fq) Snd.tone(fq, 0.3, 'triangle', 0.12, 0, k * 0.3); }); P.cheerT = 3; say(P, '🎵 반짝반짝 작은 별~', 3); }, 1.2);
  mF(R, 3.5, y, -1.2, 0.08, 1.4, 0.08, '#8a5a3b'); mF(R, 3.5, y + 1.1, -1.1, 0.7, 0.9, 0.05, '#ffffff');
  // ✏️ 공부방
  mF(R, 2.3, y, 4.6, 0.8, 0.75, 1.8, '#d9b38c', true); mF(R, 3.0, y, 4.6, 0.45, 0.45, 0.45, '#2d3436'); mF(R, 2.05, y + 0.75, 4.2, 0.3, 0.45, 0.4, '#ffd23f');
  mF(R, 5.0, y, 7.0, 2.4, 2.0, 0.4, '#c0834a', true);
  for (let k = 0; k < 9; k++) mF(R, 4.0 + k * 0.25, y + 1.3, 6.85, 0.16, 0.42, 0.25, pick(['#e8384f', '#3d9bff', '#ffd23f', '#34c759', '#a66bff']));
  mItem(3.6, 4.6, y, '✏️', '공부하기', () => { P.cheerT = 1.6; Snd.bell(); say(P, pick(['숙제 끝! ✏️ 참 잘했어요', '한글 공부 완료! 가나다 📝', '수학 문제 척척! 1+1=2 ✨']), 2.2); }, 1.2);
  // 📚 책방
  mF(R, a + 0.3, y, -5.0, 0.5, 2.2, 3.8, '#a86a3a', true);
  for (let s = 0; s < 4; s++) for (let k = 0; k < 10; k++) mF(R, a + 0.35, y + 0.25 + s * 0.52, -6.6 + k * 0.33, 0.3, 0.38, 0.22, pick(['#e8384f', '#3d9bff', '#ffd23f', '#34c759', '#a66bff', '#ff8fc8']));
  mFB(R, -9.2, y + 0.35, -4.0, 1.0, '#ff8fc8');
  mItem(-9.2, -4.9, y, '📖', '동화책 읽기', () => { const st = pick([['옛날 옛날에 착한 토끼가 살았어요 🐰', '토끼는 친구들과 당근을 나눠 먹었대요 🥕'], ['아기 별님이 하늘에서 떨어졌어요 ⭐', '친구들이 힘을 모아 하늘로 돌려보냈대요 🌙'], ['꼬마 공룡이 길을 잃었어요 🦖', '엄마 공룡이 꼬옥 안아 주었대요 💗']]); say(P, st[0], 2.6); setTimeout(() => say(P, st[1] + ' 끝!', 2.6), 2800); Snd.pop(); }, 1.3);
  // 👗 옷방
  mF(R, -6.75, y, A + 0.4, 2.6, 2.2, 0.6, '#ffffff', true);
  for (let k = 0; k < 7; k++) mF(R, -7.8 + k * 0.35, y + 1.1, A + 0.75, 0.25, 0.9, 0.08, pick(['#ff8fc8', '#3d9bff', '#ffd23f', '#34c759', '#ffffff', '#a66bff']));
  mF(R, -5.5, y + 1.2, -5.6, 0.05, 1.6, 0.7, '#d6f2ff');
  mItem(-6.6, -5.6, y, '👗', '거울 보기', () => { P.cheerT = 1.4; say(P, pick(['오늘도 멋져! ✨', '거울아 거울아~ 🪞', '옷이 딱 맞네! 😊']), 1.8); Snd.bell(); }, 1.2);
  // 📦 창고
  for (let k = 0; k < 3; k++) mF(R, -10.6 + k * 0.6, y, -1.6, 0.5, 0.5 + (k % 2) * 0.3, 0.5, '#c0834a', true);
  // 🌿 베란다
  for (let k = 0; k < 4; k++) mPot(R, -10.4 + k * 1.3, y, 6.7, 0.7);
  mF(R, -6.0, y, 6.4, 0.95, 1.0, 0.8, '#ffffff', true);
  mItem(-8.3, 6.0, y, '🪴', '화분에 물 주기', () => { Snd.water(); P.cheerT = 1.2; say(P, '쑥쑥 자라라~ 🌱', 1.8); for (let k = 0; k < 20; k++) PS.emit(IO.x - 8.3 + rand(-2, 2), y + 1.2, IO.z + 6.7, 0, rand(0.5, 1.5), 0, 1, pick(['#9ad8ff', '#7dff9a'])); }, 1.3);
  // ⭐ 내 방
  mBed(R, 10.2, 5.4, h, y);
  mItem(8.9, 5.4, y, '😴', '내 침대에서 자기', () => mRest('sleep', IO.x + 10.2, y + (h.bed === 'car' ? 0.2 : -0.02), IO.z + 5.4, 0), 1.2);
  mToy(R, 7.6, 4.6, h, y);
  R.solid.add(G.cyl, M(IO.x + 8.9, y + 0.012, IO.z + 3.4, 2.4, 0.02, 1.8), C(h.rug));
  mF(R, 10.6, y, 2.1, 1.0, 2.2, 0.6, '#ffffff', true);
  mF(R, i - 0.3, y, 4.0, 0.45, 2.1, 2.2, '#a86a3a', true);
  for (let sh = 0; sh < 3; sh++) mF(R, i - 0.35, y + 0.5 + sh * 0.6, 4.0, 0.36, 0.04, 2.0, '#d9a066');
  const got = Object.keys(mine ? (save.got || {}) : (deco && deco.got) || {}).filter(k => ITEMS[k]);
  got.slice(0, 12).forEach((k, n) => { const m = makeItemMesh(k); m.position.set(IO.x + i - 0.35, y + 0.72 + Math.floor(n / 4) * 0.6, IO.z + 3.25 + (n % 4) * 0.5); m.rotation.y = -Math.PI / 2; m.scale.setScalar(1.1); INT.group.add(m); INT.geos.push(m.geometry); });
  mItem(i - 1.3, 4.0, y, '🏆', '보물 장식장 보기', () => { say(P, got.length ? `보물이 ${got.length}개나 있어요! ✨` : '아직 비어 있어요. 선물을 받아 와요! 🎁', 2.2); Snd.bell(); }, 1.1);
  mF(R, 9.6, y + 1.9, F2 + 0.12, 1.9, 0.9, 0.04, '#c0834a');
  const pic = iMesh(new THREE.PlaneGeometry(2.2, 0.8), signMat(h.pic, '#ffffff', '#000000')); pic.position.set(IO.x + 9.6 * HOME_S, y + 2.6, IO.z + F2 * HOME_S + 0.18);
  if (mine) mItem(8.9, 2.8, y, '🛠️', '내 방 꾸미기', homeMenu, 1.1);
  // 조명
  for (const r of HP_ROOMS) { if (r[4] - r[3] < 1.5 || r[6] - r[5] < 1.5) continue; mFG(R, (r[3] + r[4]) / 2, y + HPH - 0.06, (r[5] + r[6]) / 2, 0.7, 0.08, 0.7, '#fff6d6'); }
  if (h.light === 'star') for (let k = 0; k < 24; k++) mFG(R, rand(g + 0.3, i - 0.3), y + HPH - 0.03, rand(F2 + 0.3, H - 0.3), 0.08, 0.03, 0.08, '#fff6c4');
  else if (h.light === 'rainbow') ['#ff4f4f', '#ff9f43', '#ffe066', '#5fd36b', '#4fa8ff', '#a66bff'].forEach((c, k) => mFG(R, (g + i) / 2, y + HPH - 0.04, F2 + 0.5 + k * 0.9, i - g - 0.4, 0.03, 0.22, c));
  // 👩 엄마와 👨 아빠 (우리 집에만, 집에 있을 때만)
  HOME2.mom = HOME2.dad = null;
  if (mine) {
    if (PARENTS.mom.loc === 'home') {
      HOME2.mom = mNpc(-2.6, -2.45, y, Math.PI, Object.assign({}, LOOK_DEFAULT, MOM_LOOK), `${myName()} 왔구나! 손 씻고 간식 먹자 💗`);
      const mIt = mItem(-2.6, -1.55, y, '👩', '엄마랑 놀기 / 손잡기', momMenu, 1.4); mIt.parentKey = 'mom';
    }
    if (PARENTS.dad.loc === 'home') {
      HOME2.dad = mNpc(0.85, 3.9, y - 0.12, -Math.PI / 2, Object.assign({}, LOOK_DEFAULT, DAD_LOOK), `우리 ${myName()}! 아빠랑 놀까? 😄`, 'sit');
      const dIt = mItem(-0.3, 2.5, y, '👨', '아빠랑 놀기 / 손잡기', dadMenu, 1.3); dIt.parentKey = 'dad';
    }
    const miss = missingParents();
    if (miss.length) {
      const who = miss.map(p => p.name).join('·');
      setTimeout(() => { if (INT.active && INT.kind === 'home') toast(`🏠 ${who}가 집에 안 계세요! 📺 TV로 어디 있는지 확인해 봐요!`); }, 700);
    }
  }
  HOME2.rect = -1; HOME2.room = '';
  INT.anims.push(homePlanTick);
  const ent = HP_ROOMS.findIndex(r => r[0] === 'entry');
  return { x: IO.x + 6.4 * HOME_S, y, z: IO.z + Cz * HOME_S + 2.2, h: 0, f: ent };
}
function hug(n, line) {
  n.waveT = 1.6; P.cheerT = 1.6; say(n, line, 2.4); Snd.tone(660, 0.2, 'sine', 0.1); Snd.tone(880, 0.3, 'sine', 0.1, 0, 0.2);
  for (let k = 0; k < 24; k++) PS.emit(n.pos.x + rand(-0.5, 0.5), n.pos.y + 1.8, n.pos.z + rand(-0.5, 0.5), rand(-0.6, 0.6), rand(1, 2), rand(-0.6, 0.6), 1.3, pick(['#ff6fae', '#ff4f6d', '#ffd1ec']));
}
function momMenu() {
  const m = HOME2.mom; if (!m) return;
  sheet('👩 엄마랑 무엇을 할까요?', [
    { icon: '🤝', label: '손잡고 밖에 나가기', sub: '우주·달에도 함께 가요!', fn: () => holdParent('mom') },
    { icon: '🤗', label: '엄마 안아 주기', sub: '꼬옥~', fn: () => hug(m, `사랑해 우리 ${myName()}! 💗`) },
    { icon: '🍪', label: '간식 주세요', sub: '맛있는 간식', fn: () => { const k = pick(['cookie', 'juice', 'bread', 'cone']); say(m, '자, 맛있게 먹어~ 😊', 2); setTimeout(() => takeItem(k), 500); } },
    { icon: '🍳', label: '요리 도와 드리기', sub: '같이 볶음밥 만들기', fn: () => {
      m.waveT = 2.4; say(m, '우리 같이 볶음밥 만들자! 🍳', 2); Snd.tone(200, 1.2, 'sawtooth', 0.04, 120);
      for (let k = 0; k < 40; k++) PS.emit(IO.x - 2.6 + rand(-0.6, 0.6), 1.2, IO.z - 3.4 + rand(-0.3, 0.3), 0, rand(0.5, 2), 0, 1, pick(['#ffd23f', '#ff8a3d', '#ffffff']));
      setTimeout(() => { Snd.fanfare(); P.cheerT = 2; say(m, '우와 맛있다! 우리 아기 요리사 최고! 👍', 2.6);
        const day = Math.floor(Date.now() / 86400000); if (HOME2.cookDay !== day && save.cookDay !== day) { save.cookDay = day; HOME2.cookDay = day; save.stars = (save.stars | 0) + 2; store(); if (typeof renderMission === 'function') renderMission(); toast('🍳 엄마랑 볶음밥 완성! ⭐ +2'); } else toast('🍳 엄마랑 볶음밥 완성!'); }, 2200);
    } },
    { icon: '💬', label: '오늘 이야기하기', sub: '엄마한테 말해요', fn: () => { say(m, pick(['오늘 뭐 하고 놀았어? 😊', '친구랑 사이좋게 놀았니?', '밥 잘 먹어서 키가 쑥쑥 크겠네! 🌱', '오늘도 씩씩했구나! 💪']), 2.6); } },
  ]);
}
function dadMenu() {
  const d = HOME2.dad; if (!d) return;
  sheet('👨 아빠랑 무엇을 할까요?', [
    { icon: '🤝', label: '손잡고 밖에 나가기', sub: '우주·달에도 함께 가요!', fn: () => holdParent('dad') },
    { icon: '✈️', label: '비행기 태워 주세요', sub: '슝~ 하늘 높이', fn: () => { say(d, '자, 비행기 출발~! ✈️', 1.6); setTimeout(() => { P.vel.y = 9; P.onGround = false; P.cheerT = 1.8; Snd.tone(300, 0.8, 'sine', 0.1, 1200); say(P, '꺄르르~ 슝! ✈️', 1.6); }, 400); } },
    { icon: '📖', label: '책 읽어 주세요', sub: '아빠 목소리로', fn: () => { const st = pick([['옛날에 용감한 꼬마 기사가 살았어요 🛡️', '용을 만나 친구가 되었답니다 🐉'], ['달나라 토끼가 떡방아를 찧었어요 🌕', '맛있는 떡을 친구들과 나눠 먹었대요 🍡']]); say(d, st[0], 2.8); setTimeout(() => say(d, st[1] + ' 끝~', 2.8), 3000); } },
    { icon: '📺', label: '같이 TV 보기', sub: '소파에 나란히', fn: () => { if (!INT.tv.on) { INT.tv.on = true; } say(d, '만화 시작한다~ 📺', 1.8); restAt('sit', IO.x + 0.85, -0.12, IO.z + 3.0, -Math.PI / 2); } },
    { icon: '🤗', label: '아빠 안아 주기', sub: '꼬옥~', fn: () => hug(d, `아빠도 ${myName()} 사랑해! 💙`) },
  ]);
}
function homePlanTick() {
  if (INT.kind !== 'home') return;
  if (!HOME2.cam) { HOME2.cam = true; cam.pitch = 0.92; cam.tDist = cam.dist = 14; if (HOME2.rect === HP_ROOMS.findIndex(r => r[0] === 'entry') || HOME2.rect < 0) cam.yaw = 0.5; }
  if (cam.pitch < 0.6) cam.pitch = 0.6;
  cam.tDist = clamp(cam.tDist, 5, 32);
  const lx = (P.pos.x - IO.x) / HOME_S, lz = (P.pos.z - IO.z) / HOME_S, k = hpRectAt(lx, lz);
  if (k >= 0 && k !== HOME2.rect) {
    HOME2.rect = k; INT.floor = k;
    const r = HP_ROOMS[k];
    if (r[0] !== HOME2.room) { const first = !HOME2.room; HOME2.room = r[0]; if (!first) toast(r[1]); }
  }
}
// 원래 집 대신 평면도 집을 지어요 (친구네 집도 같은 모양)
buildMyHome = homePlan;

// ---------- 🏠 바로 집으로 ----------
function goHomeNow() {
  if (!playing || SPACE.busy || P.mode === 'elev' || P.mode === 'transform') return;
  if (blocked()) closeSheet();
  if (INT.active && INT.kind === 'home' && INT.sharedHome) { exitInterior(false); return; }
  if (P.mode === 'rocket' || (typeof RK !== 'undefined' && RK.phase)) { toast('🚀 우주선이 움직이는 중이에요! 도착하면 눌러요'); return; }
  Snd.init(); Snd.click();
  if (P.mode === 'drive' && P.vehicle) { P.vehicle.v = 0; exitVehicle(); }
  if (typeof wonReset === 'function') wonReset();
  if (P.mode === 'rest') standUp();
  if (['coaster', 'cloud', 'dinoride', 'sled', 'ride', 'script', 'zip'].includes(P.mode)) { if (typeof CO !== 'undefined') CO.ride = null; P.sled = null; P.script = null; P.mode = 'walk'; P.person.g.rotation.set(0, 0, 0); }
  if (P.hero || P.mode === 'fly' || P.mode === 'fall' || P.mode === 'dive') { P.mode = 'walk'; setSuit(false); heroReset(); }
  if (typeof gameEnd === 'function') gameEnd(false);
  if (typeof jobEnd === 'function') jobEnd(false);
  if (typeof paintEnd === 'function') paintEnd(false);
  P.comps.forEach(c => {
    if (c.parentKey) {
      PARENTS[c.parentKey].loc = 'home';
      if (c.person && c.person.g && c.person.g.parent) c.person.g.parent.remove(c.person.g);
    } else releasePed(c, false);
  });
  P.comps = [];
  P.mode = 'elev';
  fade(true, '🏠 모두 모이는 대저택으로 슝~');
  setTimeout(() => {
    if (INT.active) {
      const sv = INT.saved;
      clearInterior(); INT.pal = null; INT.king = null;
      if (sv) { scene.fog.near = sv.near; scene.fog.far = sv.far; scene.background = sv.bg; }
    }
    INT.spaceMode = null;
    if (SPACE.mode) restoreEarthEnv();
    if (!world || world.key !== 'city') {
      save.map = 'city';
      if (typeof store === 'function') store();
      if (typeof buildWorldSeeded === 'function') buildWorldSeeded('city');
      if (typeof renderMaps === 'function') renderMaps();
    }
    const d = (world && world.doors && world.doors.find(x => !x.shop && !x.place && x.kind !== 'building')) || myHomeDoor();
    if (!d) { P.mode = 'walk'; fade(false); toast('🏠 집을 찾을 수 없어요'); return; }
    if (world) world.group.visible = true; sky.visible = true; applyQuality();
    P.pos.set(d.x, d.y, d.z); P.vel.set(0, 0, 0); P.onGround = true; P.swim = false;
    buildInterior(d, 0, false);
    INT.sharedHome = true;
    P.mode = 'walk'; uiKey = '';
    fade(false);
    const miss = missingParents();
    const online = typeof NET !== 'undefined' && NET.peers && NET.peers.size > 0;
    toast(miss.length ? `🏠 대저택에 왔어요! 앗, ${miss.map(p => p.name).join('·')}가 없어요! 📺 TV로 찾아볼까요?` : online ? '🏠 대저택에 왔어요! 집으로 온 친구들이 모두 여기에 모여요!' : '🏠 10배 넓어진 대저택에 왔어요! 엄마 아빠가 기다리고 있어요');
    if (typeof missionEvent === 'function') missionEvent('enter', d);
  }, 420);
}
(() => {
  const mini = $('mini'), col = document.createElement('div'); col.className = 'mcol';
  mini.parentNode.insertBefore(col, mini); col.appendChild(mini);
  const b = document.createElement('button'); b.id = 'bHome'; b.className = 'glass homeb'; b.textContent = '🏠 집으로';
  b.addEventListener('click', e => { e.stopPropagation(); goHomeNow(); });
  col.appendChild(b);
  const st = document.createElement('style');
  st.textContent = '.mcol{display:flex;flex-direction:column;gap:.6vh;align-items:stretch}.homeb{height:min(8.5vh,30px);border-radius:999px;font-size:min(3.3vh,13px);font-weight:900;color:#fff;background:linear-gradient(145deg,#ffb020,#ff6fae)!important;border:2px solid #fff!important;box-shadow:0 3px 0 #c9456f;white-space:nowrap;padding:0 4px;pointer-events:auto;display:flex;align-items:center;justify-content:center}.homeb:active{transform:translateY(2px);box-shadow:0 1px 0 #c9456f}';
  document.head.appendChild(st);
  if (typeof wonMenu === 'function') {
    const _wmH = wonMenu;
    wonMenu = function () {
      const a = _wmH();
      if (Array.isArray(a)) a.unshift({ icon: '🏠', label: '대저택 집으로 가기', sub: '접속한 친구들과 함께 모이는 10배 큰 집!', fn: goHomeNow });
      return a;
    };
  }
})();

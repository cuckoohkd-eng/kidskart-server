'use strict';
// ===== 꼬마 시티 탐험 (신나는 놀이 3): 🙈 엄마 아빠랑 숨바꼭질 · 🛸 외계인 친구에게 한글 가르치기 · 🫧 거대 비눗방울 =====
const funDay = () => Math.floor(Date.now() / 86400000);
const funStar = (n, msg) => { save.stars = (save.stars | 0) + n; store(); if (typeof renderMission === 'function') renderMission(); if (msg) toast(msg); };

// ---------- 🙈 엄마 아빠랑 숨바꼭질 ----------
const HS_SPOTS = [['closet', -7.6, -6.1], ['book', -10.6, -3.1], ['master', -10.7, 4.6], ['balc', -6.7, 6.9], ['bath2', 9.7, -1.2, 0.2], ['study', 2.3, 5.4], ['mine', 10.6, 2.9], ['util', 3.3, -6.0], ['play', 3.4, -0.9], ['nook', -10.7, -1.2], ['living', -4.4, -2.6]];
const FAM = { mode: null, count: 0, hid: [], visit: [], t: 0, said: 0 };
const roomIdAt = (lx, lz) => { const k = hpRectAt(lx, lz); return k < 0 ? null : HP_ROOMS[k][0]; };
function famRoomCenter(id) { const rs = HP_ROOMS.filter(r => r[0] === id); const r = rs.reduce((a, b) => (b[4] - b[3]) * (b[6] - b[5]) > (a[4] - a[3]) * (a[6] - a[5]) ? b : a); return [(r[3] + r[4]) / 2, (r[5] + r[6]) / 2]; }
// 방과 방 사이의 문을 따라 걸어가는 길
let famGraph = null;
function famPath(fromL, toL) {
  if (!famGraph) {
    famGraph = {};
    for (const [x, z, w, ax] of HP_DOORS) {
      const a = ax === 'v' ? roomIdAt(x - 0.4, z) : roomIdAt(x, z - 0.4), b = ax === 'v' ? roomIdAt(x + 0.4, z) : roomIdAt(x, z + 0.4);
      if (!a || !b || a === b) continue;
      (famGraph[a] = famGraph[a] || []).push([b, x, z]); (famGraph[b] = famGraph[b] || []).push([a, x, z]);
    }
  }
  const s = roomIdAt(fromL[0], fromL[1]), t = roomIdAt(toL[0], toL[1]), pts = [];
  if (s && t && s !== t) {
    const prev = { [s]: null }, q = [s];
    while (q.length) { const u = q.shift(); if (u === t) break; for (const [v, x, z] of famGraph[u] || []) if (!(v in prev)) { prev[v] = [u, x, z]; q.push(v); } }
    const doors = []; let c = t; while (c && prev[c]) { doors.unshift([prev[c][1], prev[c][2]]); c = prev[c][0]; }
    pts.push(...doors);
  }
  pts.push(toL);
  // 거실은 ㄱ자라서 모퉁이를 돌아가요
  const out = []; let cur = fromL;
  for (const p of pts) { if (roomIdAt(cur[0], cur[1]) === 'living' && roomIdAt(p[0], p[1]) === 'living' && (cur[0] > 1.0) !== (p[0] > 1.0) && Math.min(cur[1], p[1]) < -0.4) out.push([0.4, 0.5]); out.push(p); cur = p; }
  return out;
}
function famParents() { return [HOME2.mom, HOME2.dad].filter(Boolean); }
function famLocal(n) { return [n.pos.x - IO.x, n.pos.z - IO.z]; }
function famHome() {
  const [m, d] = [HOME2.mom, HOME2.dad];
  if (m) { m.pos.set(IO.x - 2.6, 0, IO.z - 2.45); m.person.g.rotation.y = m.heading = Math.PI; m.act = 'idle'; m.hidden = false; m.route = null; }
  if (d) { d.pos.set(IO.x + 0.85, -0.12, IO.z + 3.9); d.person.g.rotation.y = d.heading = -Math.PI / 2; d.act = 'sit'; d.hidden = false; d.route = null; }
  FAM.mode = null;
}
function famMenu() {
  sheet('🙈 숨바꼭질 할까요?', [
    { icon: '🙈', label: '엄마 아빠 숨어라!', sub: '내가 찾을게요', fn: () => setTimeout(famSeekStart, 60) },
    { icon: '🫣', label: '내가 숨을게요', sub: '엄마 아빠가 찾아요', fn: () => setTimeout(famHideStart, 60) },
  ]);
}
const NUMS = ['하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
function famSeekStart() {
  if (!HOME2.mom) return;
  const spots = HS_SPOTS.slice().sort(() => Math.random() - 0.5).filter(s => roomIdAt(P.pos.x - IO.x, P.pos.z - IO.z) !== s[0]).slice(0, 2);
  FAM.mode = 'seek'; FAM.hid = []; FAM.t = 0;
  koShow(p => { p.appendChild(el('div', 'kt', '🙈 눈 감고 열까지 세요!')); p.appendChild(el('div', 'kbig', '🙈')).classList.add('em'); });
  let i = 0;
  const step = () => {
    if (FAM.mode !== 'seek') return;
    if (i < 10) { const b = kp().querySelector('.kbig'); b.classList.remove('em'); b.textContent = NUMS[i]; koSpeak(NUMS[i], true); Snd.tone(500 + i * 40, 0.15, 'triangle', 0.08); i++; setTimeout(step, 700); return; }
    famParents().forEach((n, k) => { const s = spots[k]; n.pos.set(IO.x + s[1], s[3] || 0, IO.z + s[2]); n.act = 'sit'; n.hidden = true; n.found = false; n.giggle = 0; n.said = true; n.waveT = 0; n.person.g.rotation.y = n.heading = rand(0, 6); FAM.hid.push(n); });
    koClose(); koSpeak('찾는다! 엄마 아빠 어디 있지?', true);
    toast('🔍 엄마 아빠를 찾아요! 가까이 가면 키득키득 소리가 나요');
  };
  setTimeout(step, 600);
}
function famHideStart() {
  if (!HOME2.mom) return;
  FAM.mode = 'hide'; FAM.t = 0; FAM.count = 0;
  const rooms = [...new Set(HP_ROOMS.map(r => r[0]))].filter(r => r !== 'entry');
  FAM.visit = rooms.sort(() => Math.random() - 0.5).slice(0, 5);
  famParents().forEach(n => { n.act = 'idle'; n.pos.y = 0; n.person.g.rotation.y = n.heading = Math.PI; });
  toast('🫣 엄마 아빠가 열까지 세는 동안 얼른 숨어요!');
  koSpeak('엄마 아빠가 열까지 셀게. 얼른 숨어!', true);
}
function famTick(dt) {
  if (!FAM.mode) return;
  if (!INT.active || INT.kind !== 'home' || !HOME2.mom || INT.door !== myHomeDoor()) { FAM.mode = null; return; }
  FAM.t += dt;
  const me = [P.pos.x - IO.x, P.pos.z - IO.z];
  if (FAM.mode === 'seek') {
    for (const n of FAM.hid) {
      if (n.found) continue;
      pose(n.person, 'sit', 1, time); n.person.g.position.copy(n.pos);
      const d = Math.hypot(n.pos.x - P.pos.x, n.pos.z - P.pos.z);
      if (d < 4.2 && (n.giggle -= dt) <= 0) { n.giggle = 3.2; say(n, pick(['키득키득 🤭', '쉿… 🤫', '히히히 😆']), 1.6); Snd.tone(1100, 0.08, 'sine', 0.05, 1400); Snd.tone(1200, 0.08, 'sine', 0.05, 1500, 0.12); }
      if (d < 1.6) {
        n.found = true; n.act = 'idle'; n.pos.y = 0; n.waveT = 2; P.cheerT = 2; Snd.fanfare();
        const who = n === HOME2.mom ? '엄마' : '아빠';
        say(n, `들켰다! 우리 ${myName()} 최고! 💗`, 2.4); koSpeak(`찾았다! ${who}!`, true);
        for (let k = 0; k < 30; k++) PS.emit(n.pos.x + rand(-0.5, 0.5), n.pos.y + 1.8, n.pos.z + rand(-0.5, 0.5), rand(-0.6, 0.6), rand(1, 2), rand(-0.6, 0.6), 1.3, pick(['#ff6fae', '#ffd23f', '#ffffff']));
        if (FAM.hid.every(q => q.found)) setTimeout(() => { famHome(); if (FAM_DAY() !== funDay()) { save.famDay = funDay(); funStar(2, '🙈 엄마 아빠를 다 찾았어요! 숨바꼭질 대장 ⭐ +2'); } else toast('🙈 엄마 아빠를 다 찾았어요!'); }, 2200);
        else toast(`🎉 ${who}를 찾았어요! 한 명 더!`);
      }
    }
    if (FAM.t > 50 && !FAM.helped) { FAM.helped = true; for (const n of FAM.hid) if (!n.found) say(n, '여기야~ 여기! 👋', 2.4); }
    return;
  }
  // 엄마 아빠가 찾아요
  if (FAM.t < 10) { const k = Math.floor(FAM.t); if (k !== FAM.count && k < 10) { FAM.count = k; say(HOME2.mom, `${NUMS[k]}…`, 0.9); if (k % 2 === 0) koSpeak(NUMS[k], true); } return; }
  if (!FAM.started) { FAM.started = true; koSpeak('다 숨었니? 찾는다~!', true); say(HOME2.dad, `우리 ${myName()} 어디 있지~?`, 2); }
  for (const n of famParents()) {
    if (!n.route || !n.route.length) {
      if (n.look > 0) { n.look -= dt; pose(n.person, 'idle', 1, time); n.person.g.rotation.y += dt * 2.5; n.heading = n.person.g.rotation.y;
        if (n.look <= 0 && n.room && roomIdAt(me[0], me[1]) === n.room && !FAM.caught) { FAM.caught = true; famCaught(n); return; } continue; }
      const room = FAM.visit.shift();
      if (!room) { if (!FAM.caught && !FAM.won && famParents().every(q => !q.route || !q.route.length)) { FAM.won = true; famWin(); } continue; }
      n.room = room; n.route = famPath(famLocal(n), famRoomCenter(room)); n.look = 0;
    }
    const tgt = n.route[0], dx = IO.x + tgt[0] - n.pos.x, dz = IO.z + tgt[1] - n.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.2) { n.route.shift(); if (!n.route.length) { n.look = 1.8; say(n, pick(['여기 있나~?', '어디 숨었지~?', '침대 밑인가? 🛏️']), 1.5); } continue; }
    n.pos.x += dx / d * 2.4 * dt; n.pos.z += dz / d * 2.4 * dt; n.pos.y = 0;
    n.person.g.rotation.y = n.heading = Math.atan2(dx, dz); n.person.phase += dt * 8; n.act = 'walk';
    if (Math.hypot(n.pos.x - P.pos.x, n.pos.z - P.pos.z) < 1.4 && !FAM.caught) { FAM.caught = true; famCaught(n); return; }
  }
}
const FAM_DAY = () => save.famDay;
function famCaught(n) {
  const who = n === HOME2.mom ? '엄마' : '아빠';
  Snd.fanfare(); P.cheerT = 2; n.waveT = 2; say(n, `찾았다! 우리 ${myName()}! 😆`, 2.4); koSpeak(`찾았다! ${myName()}!`, true);
  toast(`🫣 ${who}한테 들켰어요! 한 번 더 해 볼까요?`);
  setTimeout(famHome, 2400);
}
function famWin() {
  Snd.fanfare(); P.cheerT = 2; koSpeak('못 찾겠다 꾀꼬리! 어디 숨었니?', true);
  say(HOME2.mom, '못 찾겠다 꾀꼬리~ 🐦', 2.6);
  funStar(2, `🫣 엄마 아빠가 못 찾았어요! ${myName()} 숨기 대장 ⭐ +2`);
  setTimeout(famHome, 2600);
}

// ---------- 🛸 외계인 친구 ----------
const ALN = { t: 100, ufo: null, alien: null, x: 0, z: 0, state: null, lesson: 0, ride: null, wrong: 0 };
function alienBuild(x, z) {
  const g = new THREE.Group(), b = new Batch(), gl = new Batch();
  b.add(G.cyl, M(0, 0, 0, 7, 0.6, 7), C('#c9ccd6')); b.add(G.cyl, M(0, -0.35, 0, 4.4, 0.3, 4.4), C('#9aa0ad'));
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; gl.add(G.ball, M(Math.cos(a) * 3.1, -0.05, Math.sin(a) * 3.1, 0.35, 0.2, 0.35), C(['#ff4f6d', '#ffd23f', '#7dff9a', '#7fe8ff'][k % 4])); }
  for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; b.add(G.cyl, M(Math.cos(a) * 2.2, -1.0, Math.sin(a) * 2.2, 0.12, 1.4, 0.12, 0, 0, Math.cos(a) * 0.3), C('#9aa0ad')); }
  const ufo = new THREE.Group(); ufo.add(new THREE.Mesh(ownGeo(b.build()), solidMat)); ufo.add(new THREE.Mesh(ownGeo(gl.build()), glowMat));
  const dome = new THREE.Mesh(G.ball, new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false })); dome.scale.set(3.4, 2.6, 3.4); dome.position.y = 0.4; ufo.add(dome);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(3, 20, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#fff6a8', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })); beam.position.y = -10; ufo.add(beam);
  ufo.userData.beam = beam; g.add(ufo);
  const ab = new Batch(), Gr = C('#7ddc6a');
  ab.add(G.ball, M(0, 0.55, 0, 0.6, 0.75, 0.5), Gr); ab.add(G.ball, M(0, 1.35, 0, 0.95, 0.85, 0.85), Gr);
  for (const s of [-1, 1]) { ab.add(G.ball, M(s * 0.2, 1.42, 0.36, 0.3, 0.38, 0.12), C('#1b1f2a')); ab.add(G.ball, M(s * 0.17, 1.5, 0.42, 0.08, 0.1, 0.04), C('#ffffff')); ab.add(G.cyl, M(s * 0.25, 1.95, 0, 0.04, 0.5, 0.04, 0, 0, s * -0.3), Gr); ab.add(G.ball, M(s * 0.33, 2.2, 0, 0.16, 0.16, 0.16), C('#ff6fae')); ab.add(G.cyl, M(s * 0.18, 0.15, 0, 0.12, 0.3, 0.12), Gr); ab.add(G.ball, M(s * 0.4, 0.75, 0.1, 0.14, 0.4, 0.14, 0, 0, s * 0.6), Gr); }
  ab.add(G.ball, M(0, 1.15, 0.4, 0.22, 0.08, 0.06), C('#2d3436'));
  const alien = new THREE.Group(); alien.add(new THREE.Mesh(ownGeo(ab.build()), solidMat)); g.add(alien);
  g.position.set(x, 0, z); world.group.add(g);
  return { g, ufo, alien, pos: new THREE.Vector3() };
}
function alienSpawn() {
  const s = wonSpot(Math.random, 'ground', [P.pos.x, P.pos.z], 35);
  if (!s || Math.hypot(s[0] - P.pos.x, s[2] - P.pos.z) < 14) return;
  const A = alienBuild(s[0], s[2]);
  Object.assign(ALN, { ufo: A, x: s[0], z: s[2], state: 'land', st: 0, lesson: 0, ride: null, life: 200 });
  A.ufo.position.y = 40; A.alien.visible = false;
  Snd.tone(300, 1.6, 'sine', 0.06, 1200); toast('🛸 UFO가 내려와요! 누가 탔을까요?');
}
function alienClear() { if (ALN.ufo) world && world.group.remove(ALN.ufo.g); ALN.ufo = null; ALN.state = null; ALN.t = 240; }
const ALIEN_WORDS = () => (typeof WORDS1 !== 'undefined' ? WORDS1.concat(WORDS2) : [['사과', '🍎'], ['공', '⚽'], ['꽃', '🌸']]);
function alienLesson() {
  const pool = ALIEN_WORDS(), w = pick(pool);
  ALN.word = w; ALN.wrong = 0;
  const choices = pick3(pool, w, x => x[0]);
  koShow(p => {
    p.appendChild(el('div', 'kt', `👽 외계인에게 한글을 가르쳐 줘요! (${ALN.lesson + 1}/3)`));
    p.appendChild(el('div', 'kbig em', `👽 ${w[1]} ❓`));
    p.appendChild(el('div', 'kt', '"뾰로롱? 이건 한글로 뭐야?" 알맞은 글자를 골라요'));
    const row = el('div', 'kch');
    for (const c of choices) { const bt = el('button', 'koc word', c[0]); bt.addEventListener('click', () => alienAnswer(bt, c[0])); row.appendChild(bt); }
    p.appendChild(row); p.appendChild(el('div', 'kmsg', ''));
    const bar = el('div', 'kbar'), x = el('button', 'kb g', '다음에 할래요'); x.addEventListener('click', koClose); bar.appendChild(x); p.appendChild(bar);
  });
  koSpeak('뾰로롱? 이건 한글로 뭐야?', true);
}
function alienAnswer(bt, c) {
  const w = ALN.word, box = kp(), msg = box.querySelector('.kmsg');
  if (c !== w[0]) {
    ALN.wrong++; bt.classList.add('no'); setTimeout(() => bt.classList.remove('no'), 450); Snd.bump();
    msg.textContent = '뿌잉? 🤔 그게 아닌 것 같아~'; koSpeak('뿌잉? 그게 아닌 것 같아', true);
    if (ALN.wrong >= 2) { for (const b of box.querySelectorAll('.koc')) if (b.textContent === w[0]) b.classList.add('hint'); koSpeak(`${w[0]}! ${w[0]}를 눌러 봐`, true); }
    return;
  }
  bt.classList.add('yes'); Snd.fanfare(); ALN.lesson++;
  const syl = [...w[0]].join('. ');
  msg.style.color = '#34c759'; msg.textContent = `👽 "${[...w[0]].join('! ')}!" 외계인이 따라 했어요!`;
  koSpeak(`${syl}! 뾰로롱! ${w[0]}!`, true);
  say(ALN.ufo, `${[...w[0]].join('! ')}! 🎶`, 2.5);
  setTimeout(() => {
    koClose();
    if (ALN.lesson >= 3) {
      ALN.state = 'happy'; funStar(3, '👽 외계인 친구가 한글을 배웠어요! 선생님 최고 ⭐ +3');
      setTimeout(() => sheet('🛸 외계인이 고맙대요! UFO 타고 하늘 여행 갈래요?', [
        { icon: '🛸', label: 'UFO 타기!', sub: '마을 위를 한 바퀴', fn: alienRide },
        { icon: '👋', label: '안녕~ 잘 가!', sub: '외계인이 집에 가요', fn: () => { ALN.state = 'leave'; ALN.st = 0; } },
      ]), 1400);
    } else setTimeout(alienLesson, 300);
  }, 2600);
}
function alienRide() {
  ALN.state = 'ride'; ALN.st = 0; P.mode = 'ufo'; P.vel.set(0, 0, 0); uiKey = ''; wonAnimal && wonAnimal(null);
  Snd.hero(); toast('🛸 슝~ UFO 타고 하늘 여행!'); koSpeak('출발! 뾰로롱!', true);
}
function alienTick(dt) {
  if (!playing || !world) return;
  const A = ALN.ufo;
  if (!A) {
    if (!inTown() || P.mode !== 'walk' || KO.open) return;
    if ((ALN.t -= dt) <= 0) { ALN.t = 60; alienSpawn(); }
    return;
  }
  if (!inTown() && ALN.state !== 'ride') { A.g.visible = false; return; }
  A.g.visible = true;
  ALN.st += dt; A.ufo.rotation.y += dt * 1.5;
  A.ufo.userData.beam.material.opacity = 0.15 + Math.sin(time * 6) * 0.07;
  const ap = A.pos.set(ALN.x, 0, ALN.z);
  if (ALN.state === 'land') {
    A.ufo.position.y = Math.max(5, 40 - ALN.st * 14);
    if (A.ufo.position.y <= 5) { ALN.state = 'wait'; A.alien.visible = true; A.alien.position.set(0, 0, 3.2); PS.burst(ALN.x, 1, ALN.z + 3.2, 40, ['#7dff9a', '#ffffff', '#fff6a8'], 4); say({ pos: new THREE.Vector3(ALN.x, 0.4, ALN.z + 3.2) }, '뿌잉 뾰로롱? 👽', 2.5); }
  } else if (ALN.state === 'wait' || ALN.state === 'happy') {
    A.ufo.position.y = 5 + Math.sin(time * 1.5) * 0.3;
    const al = A.alien; al.rotation.y = Math.atan2(P.pos.x - (ALN.x + al.position.x), P.pos.z - (ALN.z + al.position.z));
    al.position.y = Math.abs(Math.sin(time * (ALN.state === 'happy' ? 8 : 3))) * (ALN.state === 'happy' ? 0.5 : 0.1);
    if (Math.random() < dt * 0.25 && Math.hypot(P.pos.x - ALN.x, P.pos.z - ALN.z) < 20) say({ pos: new THREE.Vector3(ALN.x + al.position.x, 0.4, ALN.z + al.position.z) }, pick(['뿌잉? 👽', '뾰로롱~ 🛸', '삐리리? ✨']), 1.6);
    if ((ALN.life -= dt) <= 0 && ALN.state === 'wait') { ALN.state = 'leave'; ALN.st = 0; }
  } else if (ALN.state === 'ride') {
    const T = ALN.st, cx = world.size / 2, cz = world.size / 2, R = world.size * 0.38;
    let x, y, z;
    if (T < 2.5) { const k = T / 2.5; x = ALN.x; z = ALN.z; y = 5 + k * 22; }
    else if (T < 16) { const a = Math.atan2(ALN.z - cz, ALN.x - cx) + (T - 2.5) / 13.5 * Math.PI * 2, k = Math.min(1, (T - 2.5) / 2); x = lerp(ALN.x, cx + Math.cos(a) * R, k); z = lerp(ALN.z, cz + Math.sin(a) * R, k); y = 27 + Math.sin(T) * 2; if (T > 14) { const k2 = (T - 14) / 2; x = lerp(x, ALN.x, k2); z = lerp(z, ALN.z, k2); } }
    else { const k = Math.min(1, (T - 16) / 2.5); x = ALN.x; z = ALN.z; y = 27 - k * 22; }
    A.g.position.set(x, 0, z); A.ufo.position.y = y; A.alien.position.set(0.9, y + 0.1, 0); A.alien.visible = true;
    P.pos.set(x - 0.8, y + 0.15, z); P.heading = A.ufo.rotation.y;
    const p = P.person; p.g.position.copy(P.pos); p.g.rotation.y = P.heading; pose(p, 'cheer', 1, time);
    cam.tDist = 14; cam.pitch = 0.35;
    if (Math.random() < dt * 0.6) say(P, pick(['우와~ 마을이 다 보여! 😍', '높다 높아! 🛸', '야호~!']), 1.4);
    if (T >= 18.6) { ALN.state = 'leave'; ALN.st = 0; A.g.position.set(ALN.x, 0, ALN.z); P.mode = 'walk'; P.pos.set(ALN.x + 4, groundAt(ALN.x + 4, ALN.z + 4), ALN.z + 4); P.vel.set(0, 0, 0); P.onGround = true; cam.tDist = 8; uiKey = ''; A.alien.position.set(0, 0, 3.2); say(P, '정말 재밌었어! 고마워 👽💗', 2); }
  } else if (ALN.state === 'leave') {
    A.alien.visible = ALN.st < 1.2; if (ALN.st < 1.2) A.alien.position.y = ALN.st * 3;
    A.ufo.position.y = 5 + Math.max(0, ALN.st - 1.2) * 18;
    if (ALN.st > 4.5) { PS.burst(ALN.x, A.ufo.position.y, ALN.z, 40, ['#7fe8ff', '#ffffff'], 6); alienClear(); }
  }
}
function alienInteract() {
  const A = ALN.ufo; if (!A || !inTown() || P.mode !== 'walk') return null;
  if (ALN.state !== 'wait' && ALN.state !== 'happy') return null;
  const ax = ALN.x + A.alien.position.x, az = ALN.z + A.alien.position.z;
  if (Math.hypot(P.pos.x - ax, P.pos.z - az) > 3) return null;
  return ALN.state === 'wait' ? { type: 'xw', icon: '👽', label: '한글 가르쳐 주기', fn: alienLesson } : { type: 'xw', icon: '🛸', label: 'UFO 타기', fn: alienRide };
}

// ---------- 🫧 비눗방울 ----------
Object.assign(ITEMS, { wand: { icon: '🫧', name: '비눗방울 막대' } });
{
  const _mim = makeItemMesh;
  makeItemMesh = function (kind) {
    if (kind !== 'wand') return _mim(kind);
    const b = new Batch(); b.add(G.cyl, M(0, -0.1, 0.1, 0.04, 0.5, 0.04), C('#ff6fae'));
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; b.add(G.ball, M(Math.cos(a) * 0.16, 0.3 + Math.sin(a) * 0.16, 0.1, 0.06, 0.06, 0.06), C('#7fd4ff')); }
    const m = new THREE.Mesh(b.build(), solidMat); m.castShadow = true; return m;
  };
}
const BB = { list: [], mat: null, big: null, petT: 0, ray: new THREE.Raycaster(), down: null };
function bbMat() {
  if (BB.mat) return BB.mat;
  return BB.mat = ['#ffd6f2', '#d6f2ff', '#fff6c4', '#e3ffd6', '#ead6ff'].map(c => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, transparent: true, opacity: 0.38, roughness: 0.05, metalness: 0.4, depthWrite: false }));
}
function bbMake(x, y, z, r, vy) {
  if (BB.list.length > 45) bbPop(BB.list[0], true);
  const m = new THREE.Mesh(G.ball, pick(bbMat())); m.scale.setScalar(r * 2); m.position.set(x, y, z); scene.add(m);
  const hl = new THREE.Mesh(G.ball, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 })); hl.scale.setScalar(0.18); hl.position.set(-0.22, 0.22, 0.2); m.add(hl);
  const b = { m, r, vx: rand(-0.6, 0.6), vy: vy !== undefined ? vy : rand(0.6, 1.4), vz: rand(-0.6, 0.6), t: 0, life: rand(6, 11), ph: rand(0, 6) };
  BB.list.push(b); return b;
}
function bbPop(b, quiet) {
  const i = BB.list.indexOf(b); if (i < 0) return;
  BB.list.splice(i, 1); scene.remove(b.m);
  if (!quiet) { Snd.tone(rand(900, 1500), 0.07, 'sine', 0.1, 2200); PS.burst(b.m.position.x, b.m.position.y, b.m.position.z, Math.round(8 + b.r * 10), ['#ff8fc8', '#7fd4ff', '#ffe066', '#9be88a', '#c79cff', '#ffffff'], 2 + b.r); }
  if (b === BB.big) { BB.big = null; if (P.mode === 'bubble') { P.mode = 'fall'; P.vel.set(0, 0, 0); uiKey = ''; say(P, '펑! 🫧 사뿐히~', 1.4); } }
  if (b.pet) { BB.petT = 0; }
}
function bbBlow() {
  const p = P.person; p.armL.rotation.x = -1.6;
  const fx = Math.sin(P.heading), fz = Math.cos(P.heading);
  const n = 3 + Math.floor(Math.random() * 4);
  for (let k = 0; k < n; k++) { const b = bbMake(P.pos.x + fx * 1.0, P.pos.y + 1.5, P.pos.z + fz * 1.0, rand(0.15, 0.55)); b.vx = fx * rand(1.2, 2.6) + rand(-0.6, 0.6); b.vz = fz * rand(1.2, 2.6) + rand(-0.6, 0.6); }
  Snd.tone(300, 0.4, 'sine', 0.04, 500);
  BB.blows = (BB.blows | 0) + 1;
  if (BB.blows % 6 === 0) { const b = bbMake(P.pos.x + fx * 1.6, P.pos.y + 1.2, P.pos.z + fz * 1.6, 1.2, 0.5); b.vx = fx; b.vz = fz; b.life = 10; say(P, '우와~ 엄청 큰 비눗방울! 🫧', 1.6); }
  // 펫이 가까이 있으면 비눗방울에 쏙!
  const pet = typeof PET !== 'undefined' && PET.me;
  if (pet && pet.g.visible && BB.petT <= 0 && Math.random() < 0.35 && pet.pos.distanceTo(P.pos) < 3) { const b = bbMake(pet.pos.x, pet.pos.y + 0.6, pet.pos.z, 1.0, 0.7); b.pet = pet; b.life = 6; BB.petT = 6; say(pet, '둥실둥실~ 🫧', 1.6); }
}
function bbRide() {
  if (P.mode !== 'walk') return;
  const b = bbMake(P.pos.x, P.pos.y + 1.0, P.pos.z, 1.5, 1.2); b.life = 12; b.vx = b.vz = 0; BB.big = b;
  P.mode = 'bubble'; P.vel.set(0, 0, 0); uiKey = ''; Snd.boing();
  toast('🫧 큰 비눗방울 속에 쏙! 조이스틱으로 움직이고 화면을 톡 치면 펑!');
}
function bbShow() {
  for (let k = 0; k < 40; k++) setTimeout(() => { if (playing) { const b = bbMake(P.pos.x + rand(-9, 9), P.pos.y + rand(6, 12), P.pos.z + rand(-9, 9), rand(0.2, 0.7), rand(-0.5, -0.1)); b.life = rand(8, 14); } }, k * 90);
  Snd.fanfare(); P.cheerT = 1.6; toast('🫧 하늘에서 비눗방울 비가 내려요! 톡톡 터뜨려 봐요');
}
function bbMenu() {
  const has = P.person.item && P.person.item.kind === 'wand';
  sheet('🫧 비눗방울 놀이', [
    { icon: '🫧', label: has ? '막대 내려놓기' : '비눗방울 막대 들기', sub: has ? '' : '버튼을 누르면 후~ 불어요', fn: () => { if (has) giveItem(P.person, null); else takeItem('wand'); uiKey = ''; } },
    { icon: '🎈', label: '큰 비눗방울 타기', sub: '둥실둥실 하늘로', fn: () => setTimeout(bbRide, 60) },
    { icon: '🌧️', label: '비눗방울 비', sub: '하늘에서 쏟아져요', fn: bbShow },
  ]);
}
function bbTick(dt) {
  if (BB.petT > 0) BB.petT -= dt;
  for (let i = BB.list.length - 1; i >= 0; i--) {
    const b = BB.list[i]; b.t += dt; b.ph += dt;
    if (b === BB.big) {
      const inp = moveInput(), fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
      b.vx = damp(b.vx, (fx * -inp.y + rx * inp.x) * 3, 2, dt); b.vz = damp(b.vz, (fz * -inp.y + rz * inp.x) * 3, 2, dt);
      b.vy = b.m.position.y < 14 ? 1.2 : 0.1;
    } else { b.vx *= 1 - 0.5 * dt; b.vz *= 1 - 0.5 * dt; b.vy = damp(b.vy, 0.5, 0.6, dt); }
    b.m.position.x += (b.vx + Math.sin(b.ph * 1.3) * 0.3) * dt; b.m.position.y += b.vy * dt; b.m.position.z += (b.vz + Math.cos(b.ph) * 0.3) * dt;
    const s = b.r * 2 * (1 + Math.sin(b.ph * 4) * 0.04); b.m.scale.set(s, s * (1 - Math.sin(b.ph * 4) * 0.04), s);
    if (b.pet) { b.pet.pos.set(b.m.position.x, b.m.position.y - 0.6, b.m.position.z); b.pet.g.position.copy(b.pet.pos); }
    if (b.t > b.life) bbPop(b);
  }
  if (P.mode === 'bubble') {
    const b = BB.big; if (!b) { P.mode = 'fall'; return; }
    P.pos.set(b.m.position.x, b.m.position.y - 1.0, b.m.position.z);
    const p = P.person; p.g.position.copy(P.pos); pose(p, 'hover', 1, time); p.armL.rotation.z = 2.4; p.armR.rotation.z = -2.4;
    if (b.t > b.life - 0.1) bbPop(b);
  }
}
// 화면을 톡 치면 비눗방울이 펑!
(() => {
  const touch = $('touch');
  touch.addEventListener('pointerdown', e => { BB.down = { x: e.clientX, y: e.clientY, t: performance.now() }; }, true);
  touch.addEventListener('pointerup', e => {
    const d = BB.down; BB.down = null;
    if (!d || !playing || !BB.list.length || performance.now() - d.t > 350 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 14) return;
    const ndc = new THREE.Vector2(e.clientX / window.innerWidth * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
    BB.ray.setFromCamera(ndc, camera);
    if (P.mode === 'bubble' && BB.big) { bbPop(BB.big); return; }
    let best = null, bd = 1e9;
    for (const b of BB.list) {
      const dist = BB.ray.ray.distanceToPoint(b.m.position), lim = b.r + 0.35 + b.m.position.distanceTo(camera.position) * 0.02;
      if (dist < lim) { const dc = b.m.position.distanceTo(camera.position); if (dc < bd) { bd = dc; best = b; } }
    }
    if (best) { bbPop(best); BB.popped = (BB.popped | 0) + 1; if (BB.popped === 30 && save.bbDay !== funDay()) { save.bbDay = funDay(); funStar(1, '🫧 비눗방울 30개 펑펑! ⭐ +1'); } }
  }, true);
})();
function bbInteract() {
  if (!inTown() && !INT.active) return null;
  if (P.mode !== 'walk' || !(P.person.item && P.person.item.kind === 'wand')) return null;
  return { type: 'xw', icon: '🫧', label: '비눗방울 불기', fn: bbBlow };
}

// ---------- 이어 붙이기 ----------
function fun2Tick(dt) { famTick(dt); alienTick(dt); bbTick(dt); }
{
  const _wi = wonInteract, _wm = wonMenu, _wr = wonReset;
  wonInteract = function () { return alienInteract() || bbInteract() || _wi(); };
  wonMenu = function () { const o = _wm(); if (!o.length) return o; o.splice(2, 0, { icon: '🫧', label: '비눗방울', sub: '불고·타고·터뜨려요', fn: bbMenu }); return o; };
  wonReset = function () {
    if (P.mode === 'ufo' || P.mode === 'bubble') P.mode = 'walk';
    for (const b of BB.list.slice()) bbPop(b, true); BB.big = null;
    if (ALN.ufo) alienClear();
    FAM.mode = null;
    _wr();
  };
  // 엄마·아빠 메뉴에 숨바꼭질 넣기
  const wrapFam = name => {
    const orig = window[name] || (name === 'momMenu' ? momMenu : dadMenu);
    const f = function () {
      const _sheet = sheet;
      sheet = (t, opts) => { sheet = _sheet; _sheet(t, [{ icon: '🙈', label: '숨바꼭질 하자!', sub: '엄마 아빠랑 꼭꼭 숨어라', fn: () => setTimeout(famMenu, 60) }].concat(opts)); };
      try { orig(); } finally { sheet = _sheet; }
    };
    if (name === 'momMenu') momMenu = f; else dadMenu = f;
  };
  wrapFam('momMenu'); wrapFam('dadMenu');
}

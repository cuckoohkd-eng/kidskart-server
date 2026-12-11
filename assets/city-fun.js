'use strict';
// ===== 꼬마 시티 탐험 (건물 놀이): 🍕 꼬마 식당 · 🧪 마법 과학실 · 🌊 워터파크 · 🏛️ 밤의 박물관 · 🚂 장난감 나라 =====
// + 걸어가면서도 보이는 튀어나온 간판, 지도를 누르면 크게 보이는 큰 지도
const FUN_IDS = ['pizza', 'lab', 'water', 'museum'];
const funPlace = id => PLACES.find(p => p.id === id);

// ---------- 시골·바닷가·눈 마을에도 재미있는 건물을 정해요 (도시는 PLACES로 이미 정해져요) ----------
function funAssign(W) {
  if (W.key === 'city') return;
  const c = W.size / 2;
  const houses = W.doors.filter(d => d.kind === 'house' && !d.shop).sort((a, b) => Math.hypot(a.x - c, a.z - c) - Math.hypot(b.x - c, b.z - c));
  // 집 주인 이름표 대신 장소 간판
  let i = 1;
  for (const id of FUN_IDS) {
    const d = houses[i]; i += 2; if (!d) break;
    d.place = funPlace(id); delete d.owner;
  }
  if (!W.doors.some(d => d.shop === 'toy')) { const d = houses[i]; if (d) { d.shop = 'toy'; delete d.owner; } }
}
// ---------- 튀어나온 간판 (벽에 수직으로 걸려서 길을 걸으면서도 보여요) ----------
const bladeCache = {};
function bladeMat(text, bg, fg) {
  const k = text + bg + fg;
  if (!bladeCache[k]) { const m = signMat(text, bg, fg).clone(); m.side = THREE.DoubleSide; bladeCache[k] = m; }
  return bladeCache[k];
}
function bladeSigns(W) {
  if (W.bladeDone) return; W.bladeDone = true;
  const b = new Batch(), geoBig = new THREE.PlaneGeometry(2.6, 0.91), geoSmall = new THREE.PlaneGeometry(2.0, 0.7);
  for (const d of W.doors) {
    if (d.kind === 'roof') continue;
    let text, bg, fg;
    if (d.place) { text = `${d.place.icon} ${d.place.name}`; bg = d.place.bg; fg = d.place.fg; }
    else if (d.shop) { const s = SHOPS[d.shop]; text = `${s.icon} ${s.name}`; bg = s.bg; fg = s.fg; }
    else if (d.title) { text = `🏢 ${d.title}`; bg = '#ffffff'; fg = '#3d4a66'; }
    else if (d.owner) { text = `🏠 ${d.owner}네 집`; bg = '#fff6e6'; fg = '#6b3e1f'; }
    else continue;
    const big = d.kind === 'building' || d.place || d.shop;
    const s = Math.sin(d.ry), co = Math.cos(d.ry), tx = co, tz = -s; // 벽을 따라가는 방향
    const along = 1.9, out = big ? 1.55 : 1.25, y = d.y + (d.kind === 'building' ? 3.6 : 2.6);
    const x = d.dx + tx * along + s * out, z = d.dz + tz * along + co * out;
    const m = new THREE.Mesh(big ? geoBig : geoSmall, bladeMat(text, bg, fg));
    m.position.set(x, y, z); m.rotation.y = d.ry + Math.PI / 2; W.group.add(m);
    // 벽에서 나온 쇠막대와 고리
    b.add(G.box, M(d.dx + tx * along + s * (out / 2), y + (big ? 0.58 : 0.46), d.dz + tz * along + co * (out / 2), 0.07, 0.07, out + 0.1, d.ry), C('#3a3f4c'));
    b.add(G.box, M(d.dx + tx * along + s * 0.05, y + 0.2, d.dz + tz * along + co * 0.05, 0.3, 0.9, 0.1, d.ry), C('#3a3f4c'));
  }
  if (!b.empty) { const m = new THREE.Mesh(b.build(), solidMat); W.group.add(m); }
}
// ======================= 🍕 꼬마 식당 =======================
const DISHES = {
  pizza: { icon: '🍕', name: '피자', tops: { cheese: ['🧀', '치즈', '#ffd54a'], tomato: ['🍅', '토마토', '#e8384f'], mush: ['🍄', '버섯', '#c9a27a'], sausage: ['🌭', '소시지', '#b5523a'], pine: ['🍍', '파인애플', '#ffe066'], choco: ['🍫', '초콜릿', '#5b3a29', true] } },
  burger: { icon: '🍔', name: '햄버거', tops: { patty: ['🥩', '고기', '#6b3a22'], cheese: ['🧀', '치즈', '#ffc94a'], lettuce: ['🥬', '양상추', '#5fd36b'], tomato: ['🍅', '토마토', '#e8384f'], pickle: ['🥒', '피클', '#7bbf3a'], berry: ['🍓', '딸기', '#ff4f6d', true] } },
  cake: { icon: '🍰', name: '케이크', tops: { berry: ['🍓', '딸기', '#ff4f6d'], choco: ['🍫', '초콜릿', '#5b3a29'], banana: ['🍌', '바나나', '#ffe066'], candle: ['🕯️', '초', '#7fd4ff'], cherry: ['🍒', '체리', '#c8102e'], carrot: ['🥕', '당근', '#ff8a3d', true] } },
};
const REST = { served: 0, dish: null, cooking: null, plate: [], hearts: 0 };
function restOrder(door, k) {
  const r = srand(door.id * 977 + k * 131 + 7), dk = ['pizza', 'burger', 'cake'][(r() * 3) | 0], tops = {};
  const keys = Object.keys(DISHES[dk].tops).filter(t => !DISHES[dk].tops[t][3]);
  const n = 1 + ((r() * 2) | 0);
  for (let i = 0; i < n; i++) { const t = keys[(r() * keys.length) | 0]; tops[t] = (tops[t] || 0) + 1 + ((r() * 2) | 0); }
  return { dish: dk, tops, look: Object.assign(randomPersonOpts(), { scale: r() < 0.5 ? 0.74 : 1 }) };
}
const orderText = o => `${DISHES[o.dish].icon} ${Object.entries(o.tops).map(([t, n]) => DISHES[o.dish].tops[t][0] + (n > 1 ? `×${n}` : '')).join(' ')}`;
function buildRestaurantInt(R, door) {
  const y = 0, W = 16, D = 12, H = 4;
  const x0 = IO.x - W / 2, x1 = IO.x + W / 2, z0 = IO.z - D / 2, z1 = IO.z + D / 2;
  room(R, x0, x1, z0, z1, y, H, '#fff1e0', 'pink', { front: { c: IO.x, w: 2.2, h: 2.7 } });
  INT.rooms = [{ x0, x1, z0, z1, y, h: H }];
  FG(R, 0, y + 1.35, D / 2, 2.2, 2.7, 0.05, '#d6f0ff'); iCol(IO.x - 1.1, IO.x + 1.1, z1 - 0.1, z1 + 0.1, y, y + 2.7);
  addItem(0, D / 2 - 0.9, y, '🚪', '나가기', () => exitInterior(false));
  const sg = iMesh(new THREE.PlaneGeometry(4, 1.4), signMat('🍕 꼬마 식당', '#e07a4f', '#ffffff')); sg.position.set(IO.x, y + 3.2, z0 + 0.17);
  // 주방 (뒤쪽)
  F(R, 0, y, -4.6, 13, 1.0, 1.2, '#ffffff', true); F(R, 0, y + 1.0, -4.6, 13.2, 0.08, 1.3, '#c9cfda');
  F(R, 5.3, y + 1.08, -4.9, 1.8, 1.4, 1.0, '#5b6474'); FG(R, 5.3, y + 1.6, -4.38, 1.2, 0.5, 0.04, '#ff8a2e');
  const ings = ['#ffd54a', '#e8384f', '#5fd36b', '#6b3a22', '#ff4f6d', '#5b3a29'];
  ings.forEach((c, i) => { F(R, -5.6 + i * 1.0, y + 1.08, -4.85, 0.8, 0.3, 0.6, '#d9dde6'); FB(R, -5.6 + i * 1.0, y + 1.3, -4.85, 0.5, c); });
  F(R, 0, y + 1.08, -4.3, 1.4, 0.04, 1.0, '#ffffff');
  // 손님 자리 (앞쪽)
  REST.seats = [[-4.5, 1.5], [0, 2.4], [4.5, 1.5]];
  for (const [sx, sz] of REST.seats) roundTable(R, sx, y, sz, '#fff3c4');
  plantPot(R, -7.2, y, 5.2, 0.8); plantPot(R, 7.2, y, 5.2, 0.8);
  windowGlow(R, -7.84, y + 1.8, 0, 2.4, 1.2, false); windowGlow(R, 7.84, y + 1.8, 0, 2.4, 1.2, false);
  FG(R, 0, y + H - 0.06, 0, 1.2, 0.08, 1.2, '#fff6d6');
  INT.rest = { door, plateG: new THREE.Group(), customers: [], served: REST.served = 0, made: 0 };
  INT.rest.plateG.position.set(IO.x, y + 1.13, IO.z - 4.3); INT.group.add(INT.rest.plateG);
  REST.dish = null; REST.cooking = null; REST.hearts = 0;
  addItem(0, -3.2, y, '👩‍🍳', () => REST.cooking ? '계속 요리하기' : REST.dish ? '음식 들고 있어요' : '요리하기', cookMenu, 1.8);
  REST.seats.forEach((s, i) => addItem(s[0], s[1] - 1.3, y, '🍽️', () => REST.dish ? '가져다주기' : '주문 듣기', () => restServe(i), 1.8));
  restRefill();
  return { x: IO.x, y, z: IO.z + D / 2 - 2.6, h: Math.PI, f: 0 };
}
function restRefill() {
  const R0 = INT.rest; if (!R0) return;
  R0.customers.forEach(c => c && INT.group.remove(c.p.g));
  R0.customers = REST.seats.map((s, i) => {
    const k = R0.served + i, o = restOrder(R0.door, k), p = makePerson(o.look);
    p.g.position.set(IO.x + s[0], 0, IO.z + s[1] + 0.85); p.g.rotation.y = Math.PI; INT.group.add(p.g);
    return { k, o, p, pos: p.g.position, sayT: 1 + i };
  });
}
function cookMenu() {
  if (REST.dish) { toast(`${DISHES[REST.dish.kind].icon} 손님에게 가져다줘요!`); return; }
  if (!REST.cooking) {
    sheet('👩‍🍳 무엇을 만들까요?', Object.entries(DISHES).map(([k, d]) => ({ icon: d.icon, label: d.name, sub: INT.rest.customers.filter(c => c.o.dish === k).map(c => orderText(c.o)).join(' / ') || '', fn: () => { REST.cooking = { kind: k, tops: {} }; restPlate(); setTimeout(cookMenu, 80); } })));
    return;
  }
  const c = REST.cooking, d = DISHES[c.kind];
  const opts = Object.entries(d.tops).map(([t, v]) => ({ icon: v[0], label: v[1], sub: c.tops[t] ? `${c.tops[t]}개 올렸어요` : '', fn: () => { c.tops[t] = (c.tops[t] || 0) + 1; restPlate(); Snd.pop(); setTimeout(cookMenu, 60); } }));
  opts.push({ icon: '🔥', label: '오븐에 굽기!', sub: '다 만들었어요', fn: restBake });
  opts.push({ icon: '🗑️', label: '처음부터', sub: '', fn: () => { REST.cooking = null; restPlate(); } });
  sheet(`${d.icon} ${d.name} 만드는 중`, opts);
}
function restPlate() {
  const g = INT.rest.plateG; while (g.children.length) g.remove(g.children[0]);
  const c = REST.cooking; if (!c) return;
  const add = (geo, col, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(geo, mat(col)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); };
  if (c.kind === 'pizza') { add(G.cyl, '#f2c48a', 0, 0.03, 0, 0.9, 0.06, 0.9); add(G.cyl, '#d94f2a', 0, 0.065, 0, 0.78, 0.02, 0.78); }
  else if (c.kind === 'burger') add(G.ball, '#e0a050', 0, 0.06, 0, 0.6, 0.18, 0.6);
  else add(G.cyl, '#f7e1b5', 0, 0.12, 0, 0.7, 0.24, 0.7);
  let n = 0, h = c.kind === 'burger' ? 0.14 : c.kind === 'cake' ? 0.26 : 0.09;
  const r = srand(3);
  for (const [t, cnt] of Object.entries(c.tops)) {
    const col = DISHES[c.kind].tops[t][2];
    for (let i = 0; i < cnt; i++, n++) {
      if (c.kind === 'burger') { add(G.cyl, col, 0, h, 0, 0.58, 0.06, 0.58); h += 0.07; }
      else { const a = r() * 6.3, rr = r() * 0.28; add(G.ball, col, Math.cos(a) * rr, h, Math.sin(a) * rr, 0.13, 0.07, 0.13); }
    }
  }
  if (c.kind === 'burger' && n) add(G.ball, '#e0a050', 0, h + 0.06, 0, 0.6, 0.24, 0.6);
}
function restBake() {
  const c = REST.cooking; if (!c) return;
  Snd.tone(220, 1.2, 'sawtooth', 0.04, 160); toast('🔥 오븐에서 지글지글…');
  P.cheerT = 1.4;
  setTimeout(() => {
    if (!INT.rest) return;
    REST.dish = { kind: c.kind, tops: c.tops }; REST.cooking = null; restPlate();
    giveItem(P.person, c.kind); Snd.ding(); PS.burst(P.pos.x, P.pos.y + 1.5, P.pos.z, 20, ['#ffd23f', '#ffffff'], 2);
    toast(`${DISHES[c.kind].icon} 완성! 손님 자리에서 🍽️ 가져다주기`); uiKey = '';
  }, 1500);
}
function restServe(i, remote) {
  const R0 = INT.rest; if (!R0) return;
  const cu = R0.customers[i]; if (!cu) return;
  if (!remote && !REST.dish) { say(cu, `${orderText(cu.o)} 주세요! 😋`, 2.6); return; }
  if (!remote) {
    const d = REST.dish, o = cu.o, sameDish = d.kind === o.dish;
    const exact = sameDish && Object.keys(o.tops).every(t => d.tops[t] === o.tops[t]) && Object.keys(d.tops).every(t => o.tops[t]);
    const funny = Object.keys(d.tops).some(t => DISHES[d.kind].tops[t][3]);
    let line, hearts;
    if (funny) { line = pick([`${DISHES[d.kind].tops[Object.keys(d.tops).find(t => DISHES[d.kind].tops[t][3])][1]} ${DISHES[d.kind].name}?! 😆 신기한 맛이에요!`, '우와 이런 맛은 처음이야! 🤪']); hearts = 1; }
    else if (exact) { line = pick(['완벽해요! 최고의 요리사! 💕💕', '바로 이거예요! 냠냠 😍']); hearts = 2; }
    else if (sameDish) { line = pick(['맛있어요! 😋 조금 다르지만 좋아요', '음~ 냠냠! 👍']); hearts = 1; }
    else { line = `어? ${DISHES[d.kind].name}?! 그래도 고마워요 😝`; hearts = 0; }
    say(cu, line, 2.6); REST.hearts += hearts;
    for (let h = 0; h < hearts * 6; h++) PS.emit(cu.pos.x + rand(-0.4, 0.4), cu.pos.y + 1.8, cu.pos.z + rand(-0.4, 0.4), rand(-0.4, 0.4), rand(1, 2), rand(-0.4, 0.4), 1, '#ff6fae');
    REST.dish = null; giveItem(P.person, null); Snd.bell();
    if (typeof netSend === 'function') netSend({ t: 'rs', id: NET.myId, door: R0.door.id, k: R0.served + 1 });
  }
  R0.served++; R0.made++;
  setTimeout(() => { if (INT.rest === R0) restRefill(); }, 1600);
  if (!remote && R0.made === 5) setTimeout(() => { takeItem('chefhat'); toast('👨‍🍳 손님 다섯 명을 대접했어요! 최고의 요리사 모자!'); Snd.fanfare(); }, 1800);
}
function restTick(dt) {
  const R0 = INT.rest; if (!R0) return;
  for (const c of R0.customers) {
    c.p.phase += dt * 2; pose(c.p, 'sit', 1, time);
    c.p.g.position.y = -0.12;
    c.sayT -= dt; if (c.sayT <= 0) { c.sayT = rand(6, 9); say(c, orderText(c.o), 2.4); }
  }
}

// ======================= 🧪 마법 과학실 =======================
const ING = { R: ['🔴', '빨강 물'], B: ['🔵', '파랑 물'], Y: ['🟡', '노랑 가루'], G: ['🟢', '초록 잎'], S: ['⭐', '별가루'], F: ['🫧', '거품액'] };
const POTIONS = {
  BR: ['🌈', '무지개 물약', 'rainbow'], SY: ['🎈', '풍선 물약', 'float'], GR: ['🍄', '작아지는 물약', 'small'], GY: ['🌱', '쑥쑥 물약', 'big'],
  BF: ['🫧', '거품 물약', 'bubbles'], RY: ['🎆', '불꽃 물약', 'fireworks'], BS: ['❄️', '눈 오는 물약', 'snow'], FS: ['✨', '반짝 물약', 'sparkle'], FG: ['🐿️', '다람쥐 목소리 물약', 'squeak'],
};
const potionKey = (a, b) => [a, b].sort().join('');
const LAB = { pick: null, potion: null, fx: {}, };
function buildLabInt(R, door) {
  const y = 0, W = 16, D = 12, H = 4.2;
  const x0 = IO.x - W / 2, x1 = IO.x + W / 2, z0 = IO.z - D / 2, z1 = IO.z + D / 2;
  room(R, x0, x1, z0, z1, y, H, '#e9e4ff', 'marble', { front: { c: IO.x, w: 2.2, h: 2.7 } });
  INT.rooms = [{ x0, x1, z0, z1, y, h: H }];
  FG(R, 0, y + 1.35, D / 2, 2.2, 2.7, 0.05, '#d6f0ff'); iCol(IO.x - 1.1, IO.x + 1.1, z1 - 0.1, z1 + 0.1, y, y + 2.7);
  addItem(0, D / 2 - 0.9, y, '🚪', '나가기', () => exitInterior(false));
  const sg = iMesh(new THREE.PlaneGeometry(4, 1.4), signMat('🧪 마법 과학실', '#6b4bc8', '#fff3b0')); sg.position.set(IO.x, y + 3.3, z0 + 0.17);
  // 실험대와 플라스크
  for (const sx of [-5, 5]) {
    F(R, sx, y, -0.5, 3.2, 0.95, 1.4, '#ffffff', true); F(R, sx, y + 0.95, -0.5, 3.3, 0.06, 1.5, '#3a3f4c');
    for (let k = 0; k < 5; k++) { const c = ['#ff4f6d', '#4fa8ff', '#ffe066', '#5fd36b', '#c06bff'][k]; FC(R, sx - 1.2 + k * 0.6, y + 1.0, -0.5, 0.12, 0.35, '#e6f6ff'); R.glow.add(G.ball, M(IO.x + sx - 1.2 + k * 0.6, y + 1.12, IO.z - 0.5, 0.2, 0.18, 0.2), C(c)); }
  }
  // 뒤쪽 선반
  F(R, 0, y, -5.6, 12, 2.6, 0.6, '#8a5a33', true);
  for (let sh = 0; sh < 3; sh++) for (let k = 0; k < 14; k++) R.glow.add(G.ball, M(IO.x - 5.6 + k * 0.85, y + 0.6 + sh * 0.8, IO.z - 5.45, 0.24, 0.32, 0.24), C(pick(['#ff4f6d', '#4fa8ff', '#ffe066', '#5fd36b', '#c06bff', '#7fe8ff'])));
  // 가운데 커다란 솥
  FC(R, 0, y, 2.0, 1.1, 0.9, '#2d3436', true); R.solid.add(G.cyl, M(IO.x, y + 0.92, IO.z + 2.0, 2.0, 0.12, 2.0), C('#3a3f4c'));
  LAB.liquid = iMesh(new THREE.CylinderGeometry(0.95, 0.95, 0.05, 24), new THREE.MeshBasicMaterial({ color: '#5fd36b' })); LAB.liquid.position.set(IO.x, y + 0.86, IO.z + 2.0);
  windowGlow(R, -7.84, y + 1.8, 2.5, 2, 1.2, false); windowGlow(R, 7.84, y + 1.8, 2.5, 2, 1.2, false);
  FG(R, 0, y + H - 0.06, 0, 1.2, 0.08, 1.2, '#fff6d6');
  // 선생님
  const t = addNpc(4.5, 3.2, y, -2.4, { outfit: 'shirt', shirt: '#ffffff', pants: '#3d5a80', hair: 'curly', hairColor: '#b0b0b8', glasses: 'round', mouth: 'grin' }, '나는 박사님! 솥에 재료 두 개를 넣어 봐요 🧪');
  LAB.teacher = t; LAB.potion = null; LAB.fx = {};
  addItem(0, 0.6, y, '🧪', () => LAB.potion ? '물약 들고 있어요' : '물약 만들기', labMix, 1.9);
  addItem(0, -4.6, y, '📖', '물약 도감', labDex, 1.8);
  addItem(3.2, 3.2, y, '👨‍🔬', () => LAB.potion ? '박사님께 물약 던지기' : '박사님과 이야기', () => LAB.potion ? labThrow('teacher') : say(LAB.teacher, pick(['빨강이랑 파랑을 섞으면…? 🤔', '별가루는 신기한 힘이 있어요 ⭐', '물약 도감을 다 채워 봐요! 📖']), 2.4), 1.6);
  return { x: IO.x, y, z: IO.z + D / 2 - 2.6, h: Math.PI, f: 0 };
}
function labMix() {
  if (LAB.potion) { labUse(); return; }
  const first = LAB.pick;
  sheet(first ? `${ING[first][0]} ${ING[first][1]} + 무엇을 넣을까요?` : '🧪 첫 번째 재료를 골라요', Object.entries(ING).map(([k, v]) => ({ icon: v[0], label: v[1], on: k === first, fn: () => {
    Snd.tone(500 + Math.random() * 300, 0.15, 'sine', 0.1);
    LAB.liquid.material.color.set({ R: '#ff4f6d', B: '#4fa8ff', Y: '#ffe066', G: '#5fd36b', S: '#fff27a', F: '#e6f8ff' }[k]);
    if (!first) { LAB.pick = k; setTimeout(labMix, 80); return; }
    LAB.pick = null;
    const key = potionKey(first, k), pot = POTIONS[key];
    PS.burst(IO.x, 1.2, IO.z + 2, 50, pot ? ['#ffffff', '#c06bff', '#7fe8ff', '#ffe066'] : ['#cfd8e3'], 4); Snd.boing();
    if (!pot) { toast('💧 퐁… 그냥 물이 됐어요. 다른 걸 섞어 봐요!'); return; }
    save.potions = save.potions || {}; const isNew = !save.potions[key]; save.potions[key] = 1; store();
    LAB.potion = { key, e: pot[2] }; giveItem(P.person, 'potion');
    toast(`${pot[0]} ${pot[1]} 완성!${isNew ? ' (새로 발견! 📖)' : ''}`);
    setTimeout(labUse, 400);
  } })));
}
function labUse() {
  const pot = POTIONS[LAB.potion.key];
  const opts = [{ icon: '😋', label: '마시기', sub: `${pot[0]} ${pot[1]}`, fn: () => labDrink() }, { icon: '👨‍🔬', label: '박사님께 던지기', sub: '', fn: () => labThrow('teacher') }];
  const pr = labPeer(); if (pr) opts.splice(1, 0, { icon: '🎯', label: `${pr.name}에게 던지기`, sub: '', fn: () => labThrow(pr) });
  sheet(`${pot[0]} 물약을 어떻게 할까요?`, opts);
}
function labPeer() { if (typeof NET === 'undefined') return null; let best = null, bd = 12; for (const pr of NET.peers.values()) if (pr.has && pr.place === myPlace()) { const d = pr.pos.distanceTo(P.pos); if (d < bd) { bd = d; best = pr; } } return best; }
function labDrink() { const e = LAB.potion.e; LAB.potion = null; giveItem(P.person, null); Snd.tone(600, 0.3, 'sine', 0.1, 900); potionApply('me', e); }
function labThrow(target) {
  const e = LAB.potion.e; LAB.potion = null; giveItem(P.person, null);
  const tp = target === 'teacher' ? LAB.teacher.pos : target.pos;
  const ball = new THREE.Mesh(G.ball, new THREE.MeshBasicMaterial({ color: '#c06bff' })); ball.scale.setScalar(0.25); scene.add(ball);
  const from = P.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), to = tp.clone().add(new THREE.Vector3(0, 1.2, 0)); let t = 0;
  Snd.tone(700, 0.2, 'triangle', 0.08, 300);
  const iv = setInterval(() => { t += 0.05; ball.position.lerpVectors(from, to, t); ball.position.y += Math.sin(t * Math.PI) * 1.2; if (t >= 1) { clearInterval(iv); scene.remove(ball); PS.burst(to.x, to.y, to.z, 30, ['#c06bff', '#ffffff', '#7fe8ff'], 3); Snd.pop();
    if (target === 'teacher') potionApply(LAB.teacher, e);
    else if (typeof netSend === 'function') { netSend({ t: 'pot', id: NET.myId, to: target.id, e }); say(target, pick(['앗! 😲', '무슨 물약이야?! 😆']), 1.6); }
  } }, 25);
}
// 물약 효과 (나, 박사님, 또는 친구가 던진 물약을 맞은 나)
function potionApply(who, e) {
  const me = who === 'me', p = me ? P.person : who.person, pos = me ? P.pos : who.pos;
  const fx = LAB.fx;
  const tint = on => p.g.traverse(o => { if (!o.isMesh || !o.material || !o.material.color) return; if (on) { if (!o.userData.origMat) { o.userData.origMat = o.material; o.material = o.material.clone(); } } else if (o.userData.origMat) { o.material = o.userData.origMat; delete o.userData.origMat; } });
  if (e === 'rainbow') { tint(true); fx.rainbow = { p, t: 15, tint }; say(me ? P : who, '우와! 무지개 몸이 됐어요! 🌈', 2); }
  else if (e === 'float') { if (me) fx.float = 8; else fx.npcFloat = { who, t: 6 }; say(me ? P : who, '둥실둥실~ 🎈', 2); }
  else if (e === 'small') { if (me) { P.scaleT = 0.45; fx.size = 15; } else { who.person.g.scale.setScalar(0.5); setTimeout(() => who.person.g.scale.setScalar(1), 12000); } say(me ? P : who, '작아졌어요! 🍄', 2); }
  else if (e === 'big') { if (me) { P.scaleT = 1.5; fx.size = 15; } else { who.person.g.scale.setScalar(1.5); setTimeout(() => who.person.g.scale.setScalar(1), 12000); } say(me ? P : who, '쑥쑥 커졌어요! 🌱', 2); }
  else if (e === 'bubbles') { fx.bubbles = 10; say(me ? P : who, '보글보글 거품 파티! 🫧', 2); }
  else if (e === 'fireworks') { fx.fire = 6; Snd.fanfare(); say(me ? P : who, '펑펑! 🎆', 2); }
  else if (e === 'snow') { fx.snow = 10; say(me ? P : who, '방 안에 눈이 와요! ❄️', 2); }
  else if (e === 'sparkle') { fx.sparkle = { pos, t: 12 }; say(me ? P : who, '반짝반짝 ✨', 2); }
  else if (e === 'squeak') { fx.squeak = { who: me ? P : who, t: 12 }; say(me ? P : who, '찍찍! 내 목소리가 이상해! 🐿️', 2); }
}
function labDex() {
  const got = save.potions || {};
  sheet(`📖 물약 도감 (${Object.keys(got).filter(k => POTIONS[k]).length}/${Object.keys(POTIONS).length})`, Object.entries(POTIONS).map(([k, p]) => got[k] ? { icon: p[0], label: p[1], sub: `${ING[k[0]][0]} + ${ING[k[1]][0]}`, fn: () => {} } : { icon: '❓', label: '???', sub: '아직 못 찾았어요', fn: () => {} }));
}
function labTick(dt) {
  const fx = LAB.fx;
  if (LAB.liquid) { LAB.liquid.position.y = 0.86 + Math.sin(time * 3) * 0.02; if (Math.random() < dt * 6) PS.emit(IO.x + rand(-0.6, 0.6), 0.95, IO.z + 2 + rand(-0.6, 0.6), 0, 1, 0, 0.8, '#e6f8ff'); }
  if (fx.rainbow) { fx.rainbow.t -= dt; const h = (time * 0.5) % 1; fx.rainbow.p.g.traverse(o => { if (o.isMesh && o.userData.origMat) o.material.color.setHSL((h + o.id * 0.07) % 1, 0.8, 0.6); }); if (fx.rainbow.t <= 0) { fx.rainbow.tint(false); fx.rainbow = null; } }
  if (fx.float > 0) { fx.float -= dt; if (P.mode === 'walk') { P.vel.y = Math.max(P.vel.y, 1.6); P.onGround = false; } }
  if (fx.npcFloat) { fx.npcFloat.t -= dt; fx.npcFloat.who.pos.y = Math.min(2.5, fx.npcFloat.who.pos.y + dt * 0.8); if (fx.npcFloat.t <= 0) { fx.npcFloat.who.pos.y = 0; fx.npcFloat = null; } }
  if (fx.size > 0) { fx.size -= dt; if (fx.size <= 0) P.scaleT = 1; }
  if (fx.bubbles > 0) { fx.bubbles -= dt; for (let i = 0; i < 4; i++) PS.emit(IO.x + rand(-7, 7), rand(0, 1), IO.z + rand(-5, 5), rand(-0.3, 0.3), rand(0.5, 1.2), rand(-0.3, 0.3), 3, pick(['#e6f8ff', '#ffd1ec', '#d6ecff'])); }
  if (fx.fire > 0) { fx.fire -= dt; if (Math.random() < dt * 3) PS.burst(IO.x + rand(-5, 5), rand(2.5, 3.6), IO.z + rand(-4, 4), 50, [pick(['#ff4f6d', '#ffd23f', '#5fc3ff', '#b98cff']), '#ffffff'], 4); }
  if (fx.snow > 0) { fx.snow -= dt; for (let i = 0; i < 4; i++) PS.emit(IO.x + rand(-7.5, 7.5), 4, IO.z + rand(-5.5, 5.5), rand(-0.2, 0.2), -1, rand(-0.2, 0.2), 4, '#ffffff'); }
  if (fx.sparkle) { fx.sparkle.t -= dt; for (let i = 0; i < 2; i++) PS.emit(fx.sparkle.pos.x + rand(-0.4, 0.4), fx.sparkle.pos.y + rand(0.2, 1.8), fx.sparkle.pos.z + rand(-0.4, 0.4), 0, 0.3, 0, 0.8, pick(['#fff27a', '#ffffff', '#ffd1ec'])); if (fx.sparkle.t <= 0) fx.sparkle = null; }
  if (fx.squeak) { fx.squeak.t -= dt; if (Math.random() < dt * 0.6) { say(fx.squeak.who, pick(['찍찍! 🐿️', '쪼르르~', '도토리 주세요! 🌰']), 1.4); Snd.tone(1600, 0.08, 'square', 0.05, 2200); } if (fx.squeak.t <= 0) fx.squeak = null; }
}

// ======================= 🌊 실내 워터파크 =======================
const WP = {};
function buildWaterInt(R, door) {
  const y = 0, W = 40, D = 30, H = 14;
  const x0 = IO.x - W / 2, x1 = IO.x + W / 2, z0 = IO.z - D / 2, z1 = IO.z + D / 2;
  room(R, x0, x1, z0, z1, y, H, '#d6f0ff', 'marble', { front: { c: IO.x, w: 2.6, h: 3 } });
  INT.rooms = [{ x0, x1, z0, z1, y, h: H }];
  FG(R, 0, y + 1.5, D / 2, 2.6, 3, 0.05, '#d6f0ff'); iCol(IO.x - 1.3, IO.x + 1.3, z1 - 0.1, z1 + 0.1, y, y + 3);
  addItem(0, D / 2 - 0.9, y, '🚪', '나가기', () => exitInterior(false));
  const sg = iMesh(new THREE.PlaneGeometry(6, 2.1), signMat('🌊 워터파크', '#3d9bff', '#ffffff')); sg.position.set(IO.x, y + 10, z0 + 0.17);
  for (let i = 0; i < 6; i++) FG(R, -15 + i * 6, y + H - 0.1, 0, 3, 0.1, 22, '#fff6d6');
  const waterM = () => new THREE.MeshStandardMaterial({ color: '#4fc3f7', transparent: true, opacity: 0.7, roughness: 0.1, metalness: 0.2 });
  // 파도 풀
  WP.pools = [{ x0: IO.x - 18, x1: IO.x - 3, z0: IO.z - 13, z1: IO.z + 1 }];
  R.solid.add(G.box, M(IO.x - 10.5, y + 0.25, IO.z - 13.2, 15.4, 0.5, 0.4), C('#ffffff'));
  WP.wave = iMesh(new THREE.PlaneGeometry(15, 14, 30, 28).rotateX(-Math.PI / 2), waterM()); WP.wave.position.set(IO.x - 10.5, y + 0.45, IO.z - 6);
  // 빙글빙글 미끄럼틀 탑
  const tx = 12, tz = -9;
  FC(R, tx, y, tz, 1.6, 9, '#ffd23f', true);
  for (let k = 0; k < 9; k++) F(R, tx + 1.9, y + k, tz + 1.2 - k * 0.0, 1.0, 0.15, 1.0, '#ff8a3d');
  WP.slide = [];
  for (let i = 0; i <= 120; i++) { const t = i / 120, a = t * Math.PI * 4, r = 3.2; WP.slide.push(new THREE.Vector3(IO.x + tx + Math.cos(a) * r, y + 9.2 - t * 8.6, IO.z + tz + Math.sin(a) * r + t * 6)); }
  const curve = new THREE.CatmullRomCurve3(WP.slide);
  const tube = iMesh(new THREE.TubeGeometry(curve, 160, 0.9, 10, false), new THREE.MeshStandardMaterial({ color: '#ff6fae', roughness: 0.3, side: THREE.DoubleSide, transparent: true, opacity: 0.85 }));
  const end = WP.slide[WP.slide.length - 1];
  WP.pools.push({ x0: end.x - 3, x1: end.x + 3, z0: end.z - 1, z1: end.z + 5 });
  const sp = iMesh(new THREE.BoxGeometry(6, 0.05, 6), waterM()); sp.position.set(end.x, 0.45, end.z + 2);
  addItem(tx - 2.2, tz + 2.2, y, '🛝', '빙글빙글 미끄럼틀 타기', () => rideStart(WP.slide, { kind: 'slide', speed: 10, exit: false, onEnd: () => { PS.burst(P.pos.x, 0.6, P.pos.z, 60, ['#ffffff', '#bfe8ff'], 6); Snd.water(); say(P, '첨벙~! 💦 또 탈래!', 1.8); } }), 2.2);
  // 유수풀 (튜브 타고 둥둥)
  const rx = 4, rz = 7, rr = 7;
  const ring = iMesh(new THREE.RingGeometry(rr - 1.4, rr + 1.4, 48).rotateX(-Math.PI / 2), waterM()); ring.position.set(IO.x + rx, 0.42, IO.z + rz);
  FC(R, rx, y, rz, rr - 1.5, 0.6, '#a6e88a', true);
  WP.river = []; for (let i = 0; i <= 96; i++) { const a = i / 96 * Math.PI * 2; WP.river.push(new THREE.Vector3(IO.x + rx + Math.cos(a) * rr, 0.35, IO.z + rz + Math.sin(a) * rr)); }
  WP.riverC = { x: IO.x + rx, z: IO.z + rz, r: rr };
  addItem(rx, rz + rr + 1.6, y, '🛟', '튜브 타고 둥둥', () => { if (!WP.tube) { WP.tube = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.28, 10, 24), mat('#ffd23f')); WP.tube.rotation.x = Math.PI / 2; INT.group.add(WP.tube); } rideStart(WP.river, { kind: 'tube', speed: 3, exit: true, laps: 2, onEnd: () => say(P, '둥둥~ 재밌었다! 🛟', 1.6) }); }, 2.0);
  // 커다란 물바가지
  const bx = -10, bz = 8;
  for (const [ox, oz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) FC(R, bx + ox, y, bz + oz, 0.25, 8, '#3d9bff', true);
  F(R, bx, y + 8, bz, 5, 0.3, 5, '#ff4f6d');
  WP.bucket = new THREE.Group(); WP.bucket.position.set(IO.x + bx, y + 10, IO.z + bz); INT.group.add(WP.bucket);
  const bk = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.0, 1.8, 18, 1, true), mat('#ffd23f', { side: THREE.DoubleSide })); WP.bucket.add(bk);
  WP.bucketT = 4; WP.bxz = [IO.x + bx, IO.z + bz];
  // 같이 노는 아이들
  WP.kids = [];
  for (let i = 0; i < 3; i++) { const n = addNpc(-14 + i * 4, -8 + i * 2, y, i, Object.assign(randomPersonOpts(), { scale: 0.72 }), pick(['같이 놀자! 💦', '물총 싸움 할래? 🔫', '미끄럼틀 최고! 🛝'])); WP.kids.push(n); }
  WP.gunT = 0;
  return { x: IO.x, y, z: IO.z + D / 2 - 2.6, h: Math.PI, f: 0 };
}
const inPool = (x, z) => WP.pools && WP.pools.some(p => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) || (WP.riverC && Math.abs(Math.hypot(x - WP.riverC.x, z - WP.riverC.z) - WP.riverC.r) < 1.4);
function waterGun() {
  if (INT.kind !== 'water' || P.mode !== 'walk') return false;
  const h = cam.yaw + Math.PI; P.heading = h; WP.gunT = 0.6; Snd.water(); P.cheerT = 0.3;
  for (const k of WP.kids) { const dx = k.pos.x - P.pos.x, dz = k.pos.z - P.pos.z, d = Math.hypot(dx, dz); if (d < 9 && (dx * Math.sin(h) + dz * Math.cos(h)) / d > 0.8) { say(k, pick(['으악! 차가워! 😆', '나도 쏜다! 💦', '꺄~!']), 1.4); k.waveT = 1.2; } }
  const pr = labPeer();
  if (pr) { const dx = pr.pos.x - P.pos.x, dz = pr.pos.z - P.pos.z, d = Math.hypot(dx, dz); if (d < 9 && (dx * Math.sin(h) + dz * Math.cos(h)) / d > 0.8) { netSend({ t: 'wg', id: NET.myId, to: pr.id }); say(pr, '으악! 💦', 1.2); } }
  return true;
}
function waterTick(dt) {
  if (WP.wave) { const p = WP.wave.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getZ(i) * 0.6 + time * 2.2) * 0.18); p.needsUpdate = true; }
  // 물에 들어가면 헤엄쳐요
  if (P.mode === 'walk' && inPool(P.pos.x, P.pos.z)) {
    const p = P.person; p.phase += dt * 3; pose(p, 'swim', 1, time); p.g.position.y = P.pos.y - 0.25;
    if (P.moving > 0.2 && Math.random() < dt * 8) PS.emit(P.pos.x + rand(-0.4, 0.4), 0.55, P.pos.z + rand(-0.4, 0.4), rand(-0.5, 0.5), rand(0.5, 1.2), rand(-0.5, 0.5), 0.5, '#ffffff');
    if (!WP.wasIn) { Snd.water(); PS.burst(P.pos.x, 0.5, P.pos.z, 20, ['#ffffff', '#bfe8ff'], 3); } WP.wasIn = true;
  } else WP.wasIn = false;
  // 물바가지가 가득 차면 와르르!
  WP.bucketT -= dt;
  const tip = WP.bucketT < 0 ? Math.min(1, -WP.bucketT * 2) : 0;
  WP.bucket.rotation.z = tip * 2.2;
  if (WP.bucketT < 0 && WP.bucketT > -1.5) for (let i = 0; i < 20; i++) PS.emit(WP.bxz[0] + rand(-1.5, 1.5), 9, WP.bxz[1] + rand(-1.5, 1.5), rand(-1, 1), -6, rand(-1, 1), 1.4, pick(['#bfe8ff', '#ffffff', '#4fc3f7']));
  if (WP.bucketT < -1.5) { WP.bucketT = 12; }
  if (WP.bucketT < -0.3 && WP.bucketT > -0.35 && Math.hypot(P.pos.x - WP.bxz[0], P.pos.z - WP.bxz[1]) < 3.5) { say(P, '으악! 시원해~! 💦😆', 1.8); Snd.water(); }
  if (WP.bucketT > 11.9 && WP.bucketT < 12) toast('🪣 물바가지가 가득 찼어요! 곧 와르르~');
  if (WP.gunT > 0) { WP.gunT -= dt; const h = P.heading; for (let i = 0; i < 5; i++) PS.emit(P.pos.x + Math.sin(h) * 0.6, P.pos.y + 1.2, P.pos.z + Math.cos(h) * 0.6, Math.sin(h) * 12 + rand(-0.6, 0.6), rand(1, 3), Math.cos(h) * 12 + rand(-0.6, 0.6), 0.8, pick(['#bfe8ff', '#ffffff'])); }
  for (const k of WP.kids) if (inPool(k.pos.x, k.pos.z)) { pose(k.person, 'swim', 1, time); k.person.g.position.y = -0.25; }
  if (WP.tube) { WP.tube.visible = P.mode === 'ride' && RIDE.kind === 'tube'; if (WP.tube.visible) WP.tube.position.set(P.pos.x, 0.45, P.pos.z); }
}

// ======================= 🏛️ 밤의 박물관 =======================
const MUS = {};
const MUS_LOST = [['🏺', '도자기', '#4fa8ff'], ['👑', '왕관', '#ffcf33'], ['🗿', '돌 석상', '#9aa3b5'], ['🪐', '행성 모형', '#ff9f43'], ['🦷', '공룡 이빨', '#fff3d6']];
function buildMuseumInt(R, door) {
  const y = 0, W = 26, D = 20, H = 7;
  const x0 = IO.x - W / 2, x1 = IO.x + W / 2, z0 = IO.z - D / 2, z1 = IO.z + D / 2;
  room(R, x0, x1, z0, z1, y, H, '#f3ece0', 'marble', { front: { c: IO.x, w: 2.6, h: 3 } });
  INT.rooms = [{ x0, x1, z0, z1, y, h: H }];
  FG(R, 0, y + 1.5, D / 2, 2.6, 3, 0.05, '#d6f0ff'); iCol(IO.x - 1.3, IO.x + 1.3, z1 - 0.1, z1 + 0.1, y, y + 3);
  addItem(0, D / 2 - 0.9, y, '🚪', '나가기', () => exitInterior(false));
  const sg = iMesh(new THREE.PlaneGeometry(5, 1.75), signMat('🏛️ 꼬마 박물관', '#c9b18a', '#3b2a20')); sg.position.set(IO.x, y + 5.6, z0 + 0.17);
  for (const lx of [-9, -3, 3, 9]) for (const lz of [-4, 4]) FC(R, lx, y, lz, 0.45, H, '#fbf7ef', true);
  FG(R, 0, y + H - 0.06, 0, 2, 0.08, 2, '#fff6d6');
  const ped = (x, z, w = 2.2, d = 2.2) => F(R, x, y, z, w, 0.6, d, '#d9cfbf', true);
  const label = (x, z, t) => { const m = iMesh(new THREE.PlaneGeometry(1.8, 0.63), signMat(t, '#3b2a20', '#fff3d6')); m.position.set(IO.x + x, y + 0.35, IO.z + z + 1.12); };
  // 공룡 뼈 (밤에 꼬리를 흔들어요)
  ped(0, -7, 8, 3); label(0, -7.4, '🦖 티라노 뼈');
  const dino = new THREE.Group(); dino.position.set(IO.x, y + 0.6, IO.z - 7); INT.group.add(dino);
  const bone = mat('#fff3d6');
  const bx = (g, x, yy, z, sx, sy, sz, rx = 0, rz = 0) => { const m = new THREE.Mesh(G.cyl, bone); m.position.set(x, yy, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, 0, rz); g.add(m); return m; };
  for (const s of [-0.5, 0.5]) { bx(dino, s, 1.2, 0, 0.2, 2.4, 0.2); bx(dino, s, 0.1, 0.4, 0.2, 0.2, 0.9, Math.PI / 2); }
  bx(dino, 0, 2.6, 0, 0.3, 3, 0.3, 0, Math.PI / 2);
  for (let k = 0; k < 6; k++) bx(dino, -0.9 + k * 0.4, 2.3, 0, 0.08, 0.9, 0.08, 0, 0.2);
  const head = new THREE.Group(); head.position.set(1.7, 3.4, 0); dino.add(head);
  bx(head, 0.4, 0, 0, 0.6, 1.2, 0.5, 0, Math.PI / 2); bx(head, 0.5, -0.35, 0, 0.3, 1.0, 0.35, 0, Math.PI / 2);
  const tail = new THREE.Group(); tail.position.set(-1.5, 2.5, 0); dino.add(tail);
  for (let k = 0; k < 5; k++) bx(tail, -0.4 - k * 0.5, -k * 0.15, 0, 0.18 - k * 0.02, 0.6, 0.18 - k * 0.02, 0, Math.PI / 2 + 0.2);
  dino.rotation.y = Math.PI / 2;
  MUS.dino = { dino, head, tail };
  // 미라 관, 기사 갑옷, 우주 캡슐
  ped(-9, 0); label(-9, 0, '⚱️ 미라');
  const mum = new THREE.Group(); mum.position.set(IO.x - 9, y + 0.6, IO.z); INT.group.add(mum);
  const mb = new THREE.Mesh(G.box, mat('#d4af37')); mb.scale.set(1.0, 2.2, 0.6); mb.position.y = 1.1; mum.add(mb);
  const mlid = new THREE.Mesh(G.box, mat('#3d5a80')); mlid.scale.set(0.9, 2.0, 0.1); mlid.position.set(0, 1.1, 0.33); mum.add(mlid);
  const mummy = new THREE.Mesh(G.ball, mat('#efe6cf')); mummy.scale.set(0.6, 1.9, 0.4); mummy.position.set(0, 1.1, 0.1); mummy.visible = false; mum.add(mummy);
  MUS.mummy = { mum, mlid, mummy };
  ped(9, 0); label(9, 0, '🛡️ 기사 갑옷');
  const knight = makePerson({ outfit: 'longtee', shirt: '#9aa7ba', shirt2: '#5b6b85', pattern: 'plate', pants: '#8592a6', shoeType: 'boots', shoes: '#5b6474', hair: 'bald', skin: '#9aa7ba', eyes: 'dot', mouth: 'smile' });
  heroExtras(knight, 'iron'); knight.g.position.set(IO.x + 9, y + 0.6, IO.z); knight.g.rotation.y = -Math.PI / 2; INT.group.add(knight.g);
  MUS.knight = { p: knight, home: new THREE.Vector3(IO.x + 9, y + 0.6, IO.z), pos: knight.g.position };
  ped(-6, 6); label(-6, 6, '🚀 우주 캡슐');
  R.solid.add(G.cone, M(IO.x - 6, y + 1.8, IO.z + 6, 1.8, 2.4, 1.8), C('#d9dde6')); R.glow.add(G.cyl, M(IO.x - 6, y + 1.6, IO.z + 6.9, 0.6, 0.05, 0.6, 0, Math.PI / 2), C('#7fe8ff'));
  // 그림 속 사람들 (밤에 표정이 바뀌어요)
  MUS.pics = [];
  [[-8, '🙂'], [0, '😊'], [8, '😐']].forEach(([px, f], i) => { F(R, px, y + 3.4, -D / 2 + 0.12, 2.6, 2.2, 0.06, '#c0834a'); const m = iMesh(new THREE.PlaneGeometry(2.2, 0.77), signMat(f + f, '#fff6e6', '#000')); m.position.set(IO.x + px, y + 4.5, z0 + 0.17); MUS.pics.push({ m, day: f, night: ['😜', '😉', '🤪'][i] }); });
  // 잃어버린 전시물 받침대 다섯 개
  MUS.slots = MUS_LOST.map((L, i) => { const sx = -8 + i * 4, sz = 9; ped(sx, sz - 1.6, 1.4, 1.4); label(sx, sz - 1.6, `${L[0]} ${L[1]}`); return { x: IO.x + sx, z: IO.z + sz - 1.6, y: y + 0.6, done: false, mesh: null }; });
  // 숨겨진 전시물 (들어올 때마다 자리가 바뀌어요)
  const r = srand(door.id * 31 + (Date.now() / 600000 | 0));
  const spots = [[-12, -8], [12, -8], [-12, 8], [12, 8], [-3, 3.2], [3, -3.6], [-9, -4.6], [9, 4.6], [6, -8.6], [-6, -8.6]];
  MUS.lost = MUS_LOST.map((L, i) => {
    const s = spots.splice((r() * spots.length) | 0, 1)[0];
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 1), new THREE.MeshStandardMaterial({ color: L[2], emissive: L[2], emissiveIntensity: 0.5 }));
    m.position.set(IO.x + s[0], y + 0.4, IO.z + s[1]); INT.group.add(m); INT.geos.push(m.geometry);
    return { m, i, state: 'lost' };
  });
  MUS.carry = null; MUS.night = false; MUS.party = 0; MUS.door = door;
  addItem(-2.2, D / 2 - 1.6, y, '🔦', () => MUS.night ? '불 켜기' : '손전등 켜기 (밤 모드)', musNight, 1.6);
  addItem(11.5, -8, y, '🎁', '기증하기', musDonate, 1.8);
  // 기증 진열장
  F(R, 12.2, y, -8, 1.2, 1.2, 3.6, '#a86a3a', true); R.glass.add(G.box, M(IO.x + 12.2, y + 1.8, IO.z - 8, 1.1, 1.2, 3.4), C('#ffffff'));
  const don = (save.donated || []).slice(-5);
  don.forEach((k, i) => { const m = makeItemMesh(k); m.position.set(IO.x + 12.2, y + 1.6, IO.z - 9.4 + i * 0.7); m.scale.setScalar(1.6); INT.group.add(m); INT.geos.push(m.geometry); });
  if (don.length) { const t = iMesh(new THREE.PlaneGeometry(2.4, 0.84), signMat(`🎁 기증: ${myName()}`, '#3b2a20', '#ffe66d')); t.position.set(IO.x + 11.58, y + 2.7, IO.z - 8); t.rotation.y = -Math.PI / 2; }
  // 손전등
  MUS.light = new THREE.SpotLight('#fff2c0', 0, 26, 0.5, 0.5, 1.2); MUS.light.target = new THREE.Object3D(); INT.group.add(MUS.light, MUS.light.target);
  return { x: IO.x, y, z: IO.z + D / 2 - 2.6, h: Math.PI, f: 0 };
}
function musNight() {
  MUS.night = !MUS.night; INT.night = MUS.night;
  Snd.click(); MUS.light.intensity = MUS.night ? 60 : 0;
  MUS.pics.forEach(p => { p.m.material = signMat((MUS.night ? p.night : p.day).repeat(2), '#fff6e6', '#000'); });
  if (MUS.night) { toast('🔦 밤이 됐어요… 전시물들이 살아나요! 잃어버린 전시물 다섯 개를 찾아요'); Snd.tone(200, 1, 'sine', 0.06, 120); }
  else { MUS.mummy.mummy.visible = false; MUS.knight.pos.copy(MUS.knight.home); }
}
function musDonate() {
  const got = Object.keys(save.got || {}).filter(k => ITEMS[k] && !(save.donated || []).includes(k));
  if (!got.length) { toast('🎁 기증할 보물이 없어요. 모험에서 보물을 모아 와요!'); return; }
  sheet('🎁 어떤 보물을 박물관에 기증할까요?', got.map(k => ({ icon: ITEMS[k].icon, label: ITEMS[k].name, sub: '내 이름이 함께 전시돼요', fn: () => { save.donated = (save.donated || []).concat(k); store(); Snd.fanfare(); toast(`🏛️ ${ITEMS[k].icon} ${ITEMS[k].name} 기증 완료! 진열장에 전시됐어요`); homeRebuildAny(); } })));
}
function homeRebuildAny() { const door = INT.door, saved = INT.saved, sm = INT.spaceMode, pos = P.pos.clone(), h = P.heading, yaw = cam.yaw; const night = MUS.night; buildInterior(door, 0, false); INT.saved = saved; INT.spaceMode = sm; P.pos.copy(pos); P.heading = h; cam.yaw = yaw; if (night && INT.kind === 'museum') musNight(); }
function musPick(i, remote) {
  const L = MUS.lost[i]; if (!L || L.state !== 'lost') return;
  if (remote) { L.state = 'home'; musPlace(i); return; }
  L.state = 'carry'; MUS.carry = L; Snd.pop(); toast(`${MUS_LOST[i][0]} ${MUS_LOST[i][1]}을(를) 찾았어요! 받침대에 돌려놓아요`);
}
function musPlace(i, mine) {
  const L = MUS.lost[i], s = MUS.slots[i];
  L.state = 'home'; L.m.position.set(s.x, s.y + 0.6, s.z); s.done = true;
  PS.burst(s.x, s.y + 1, s.z, 30, ['#ffd23f', '#ffffff'], 3); Snd.harvest();
  if (mine && typeof netSend === 'function') netSend({ t: 'mus', id: NET.myId, door: MUS.door.id, i });
  if (MUS.slots.every(q => q.done)) { MUS.party = 8; Snd.fanfare(); toast('🎉 전시물을 다 찾았어요! 박물관 친구들이 춤을 춰요!'); [523, 659, 784, 1047, 784, 659, 523, 659].forEach((f, k) => Snd.tone(f, 0.3, 'triangle', 0.08, 0, k * 0.3)); setTimeout(() => takeItem('medal'), 1500); }
}
function museumTick(dt) {
  const n = MUS.night, party = MUS.party > 0;
  if (party) MUS.party -= dt;
  const live = n || party;
  MUS.dino.tail.rotation.y = live ? Math.sin(time * 3) * 0.5 : 0; MUS.dino.head.rotation.z = live ? Math.sin(time * 2) * 0.25 : 0;
  if (party) MUS.dino.dino.position.y = 0.6 + Math.abs(Math.sin(time * 6)) * 0.3;
  MUS.mummy.mlid.position.x = live ? Math.min(0.9, MUS.mummy.mlid.position.x + dt) : 0; MUS.mummy.mummy.visible = live; MUS.mummy.mummy.rotation.z = Math.sin(time * 3) * 0.15;
  const k = MUS.knight; k.p.phase += dt * 3;
  if (live) { k.pos.x = k.home.x + Math.sin(time * 0.6) * 2.5 - 1.5; k.pos.y = 0; pose(k.p, party ? 'cheer' : 'walk', 1, time); k.p.g.rotation.y = Math.cos(time * 0.6) > 0 ? -Math.PI / 2 : Math.PI / 2; } else pose(k.p, 'idle', 1, time);
  if (n) { MUS.light.position.set(P.pos.x, P.pos.y + 1.6, P.pos.z); MUS.light.target.position.set(P.pos.x + Math.sin(P.heading) * 6, 0.3, P.pos.z + Math.cos(P.heading) * 6); hemi.intensity = 0.25; sun.intensity = 0.15; }
  for (const L of MUS.lost) {
    if (L.state === 'lost') { L.m.rotation.y += dt; L.m.material.emissiveIntensity = n ? 1.2 : 0.4; if (L.m.position.distanceTo(P.pos) < 1.8 && !MUS.carry && P.mode === 'walk') musPick(L.i); }
    else if (L.state === 'carry') { L.m.position.set(P.pos.x, P.pos.y + 2.2 * P.scale, P.pos.z); L.m.rotation.y += dt * 3; const s = MUS.slots[L.i]; if (Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 2) { MUS.carry = null; musPlace(L.i, true); } }
  }
}

// ======================= 🚂 장난감 가게 속 작은 세상 =======================
XW.toy = { name: '장난감 나라', icon: '🚂', O: new THREE.Vector3(0, 90000, 0), built: false, group: null };
XH.toy = () => 0;
const TOY = { route: 0, scale: 20, dio: null, door: null };
// 장난감 가게 안 진열대의 작은 마을 모형
function toyDiorama(R, door) {
  const y = 0, dx = -3.2, dz = 2.4;
  F(R, dx, y, dz, 3.4, 0.9, 2.4, '#a86a3a', true); F(R, dx, y + 0.9, dz, 3.2, 0.04, 2.2, '#8fcf6a');
  for (let k = 0; k < 8; k++) F(R, dx - 1.2 + (k % 4) * 0.6, y + 0.94, dz - 0.6 + (k >> 2) * 1.2, 0.3, 0.2 + (k % 3) * 0.12, 0.3, pick(['#e8384f', '#3d9bff', '#ffd23f', '#34c759']));
  const track = iMesh(new THREE.TorusGeometry(1, 0.02, 4, 40).rotateX(Math.PI / 2), mat('#5b3a29')); track.position.set(IO.x + dx, y + 0.95, IO.z + dz); track.scale.set(1.3, 1, 0.8);
  const train = new THREE.Group(); INT.group.add(train);
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(G.box, mat(['#e8384f', '#3d9bff', '#ffd23f'][k])); m.scale.set(0.16, 0.1, 0.1); train.add(m); }
  TOY.dio = { x: IO.x + dx, y: y + 0.94, z: IO.z + dz, train }; TOY.door = door;
  const sg = iMesh(new THREE.PlaneGeometry(1.6, 0.56), signMat('🔍 작은 마을', '#3d9bff', '#ffffff')); sg.position.set(IO.x + dx, y + 1.6, IO.z + dz - 1.15);
  addItem(dx + 1.2, dz + 1.8, y, '🔍', '작아져서 모형 속으로!', toyEnter, 1.6);
  addItem(dx - 1.2, dz + 1.8, y, '🔀', '기차 길 바꾸기', () => toySwitch(true), 1.4);
}
function toySwitch(mine) {
  TOY.route = 1 - TOY.route; Snd.tone(600, 0.15, 'square', 0.08); toast(TOY.route ? '🔀 기차가 안쪽 길로 달려요!' : '🔀 기차가 바깥 길로 달려요!');
  if (mine && typeof netSend === 'function') netSend({ t: 'toysw', id: NET.myId, r: TOY.route });
}
function toyEnter() {
  TOY.door = INT.door;
  travel('🔍 슈우욱~ 작아져요!', () => {
    clearInterior(); INT.pal = null; INT.king = null; INT.spaceMode = null;
    xwEnter('toy');
    const O = XW.toy.O; P.pos.set(O.x, O.y, O.z + 14); P.vel.set(0, 0, 0); P.mode = 'walk'; P.onGround = true; P.heading = Math.PI;
    cam.yaw = 0; cam.pitch = 0.25; cam.tDist = 10; cam.lastDrag = time;
    toast('🚂 장난감 나라에 왔어요! 기차를 타고, 태엽 자동차도 타 봐요. 저 밖엔 거인이…!');
  });
}
function toyExit() {
  travel('🔍 슈욱~ 원래 크기로!', () => {
    restoreEarthEnv(); moveCompsHere(world.group);
    buildInterior(TOY.door, 0, false);
    P.pos.set(TOY.dio.x + 1.2, 0, TOY.dio.z + 2.2); P.mode = 'walk'; P.vel.set(0, 0, 0); P.onGround = true; cam.tDist = 5;
    toast('🧸 다시 장난감 가게예요!');
  });
}
function toyPath(route) {
  const pts = [], rx = route ? 14 : 24, rz = route ? 8 : 15;
  for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2; pts.push(new THREE.Vector3(XW.toy.O.x + Math.cos(a) * rx, XW.toy.O.y + 0.3, XW.toy.O.z + Math.sin(a) * rz)); }
  return pts;
}
function buildToy() {
  const W = XW.toy, O = W.O, g = W.group = new THREE.Group(); g.position.copy(O); g.visible = false; scene.add(g);
  const wood = TEX.wood.clone(); wood.needsUpdate = true; wood.repeat.set(8, 6);
  const top = new THREE.Mesh(new THREE.BoxGeometry(64, 1, 44), new THREE.MeshStandardMaterial({ map: wood, color: '#c98a4e', roughness: 0.6 })); top.position.y = -0.5; top.receiveShadow = true; g.add(top);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d9c7a8', roughness: 0.9 })); floor.position.y = -18; g.add(floor);
  const b = new Batch();
  for (const s of [-1, 1]) { b.add(G.box, M(s * 30, -9.5, 20, 2, 18, 2), C('#8a5a33')); b.add(G.box, M(s * 30, -9.5, -20, 2, 18, 2), C('#8a5a33')); }
  // 기차 길 두 개
  for (const route of [0, 1]) { const rx = route ? 14 : 24, rz = route ? 8 : 15; for (let i = 0; i < 80; i++) { const a = i / 80 * Math.PI * 2; b.add(G.box, M(Math.cos(a) * rx, 0.05, Math.sin(a) * rz, 2.4, 0.1, 0.4, -a), C('#6b4a2a')); } }
  // 블록 성 (올라갈 수 있어요)
  W.plats = [];
  const block = (x, y, z, s, col) => { b.add(G.box, M(x, y + s / 2, z, s, s, s), C(col)); W.plats.push({ x: O.x + x, z: O.z + z, r: s * 0.62, top: O.y + y + s }); SPACE.cols.push({ x0: O.x + x - s / 2, x1: O.x + x + s / 2, z0: O.z + z - s / 2, z1: O.z + z + s / 2, h: O.y + y + s }); };
  const bc = ['#e8384f', '#3d9bff', '#ffd23f', '#34c759', '#a66bff', '#ff8a3d'];
  for (let i = 0; i < 4; i++) for (let j = 0; j <= i; j++) block(-6 + i * 2.2, j * 2.2, -2, 2.2, bc[(i + j) % 6]);
  for (const [tx, tz] of [[-2, 2], [3, 2]]) for (let j = 0; j < 4; j++) block(tx, j * 2.2, tz, 2.2, bc[(j + 2) % 6]);
  // 인형 집
  b.add(G.box, M(8, 3, -1, 8, 6, 0.4), C('#ffd1e8')); b.add(G.box, M(4.2, 3, 1.5, 0.4, 6, 5), C('#ffd1e8')); b.add(G.box, M(11.8, 3, 1.5, 0.4, 6, 5), C('#ffd1e8'));
  b.add(G.pyr, M(8, 7, 1.5, 9.5, 2.4, 6), C('#e8384f')); b.add(G.box, M(8, 3, 1.5, 7.6, 0.25, 5), C('#fff3c4'));
  b.add(G.box, M(6, 0.6, 1, 1.6, 1.2, 1), C('#3d9bff')); b.add(G.box, M(10, 3.7, 1, 1.6, 0.8, 2), C('#ffffff'));
  W.plats.push({ x: O.x + 8, z: O.z + 1.5, r: 3.4, top: O.y + 3.13 });
  SPACE.cols.push({ x0: O.x + 4, x1: O.x + 12, z0: O.z - 1.2, z1: O.z - 0.8, h: O.y + 6 });
  // 크레용, 오리, 팽이
  for (let i = 0; i < 6; i++) { const c = bc[i]; b.add(G.cyl, M(-20 + i * 1.4, 0.6, 8, 1.2, 1.2, 1.2, 0, 0, Math.PI / 2), C(c)); b.add(G.cone, M(-19.2 + i * 1.4, 0.6, 8, 1.2, 1.0, 1.2, 0, 0, -Math.PI / 2), C(c)); }
  b.add(G.ball, M(18, 1.4, -8, 3, 2.6, 3.6), C('#ffd23f')); b.add(G.ball, M(18, 3.2, -6.8, 2, 2, 2), C('#ffd23f')); b.add(G.cone, M(18, 3.1, -5.6, 0.8, 1.2, 0.5, 0, Math.PI / 2), C('#ff8a3d'));
  for (const s of [-1, 1]) b.add(G.ball, M(s * 0.5 + 18, 3.5, -5.95, 0.3, 0.3, 0.2), C('#1b1f2a'));
  // 보이지 않는 벽 (탁자 밖으로 떨어지지 않게)
  for (const [x0, x1, z0, z1] of [[-32, 32, 21.5, 23], [-32, 32, -23, -21.5], [31.5, 33, -22, 22], [-33, -31.5, -22, 22]]) SPACE.cols.push({ x0: O.x + x0, x1: O.x + x1, z0: O.z + z0, z1: O.z + z1, h: O.y + 8 });
  const m = new THREE.Mesh(b.build(), solidMat); m.castShadow = true; m.receiveShadow = true; g.add(m);
  // 기차
  W.train = new THREE.Group(); g.add(W.train);
  const tcols = ['#e8384f', '#3d9bff', '#ffd23f'];
  W.cars = tcols.map((c, k) => { const cg = new THREE.Group(); const body = new THREE.Mesh(G.box, mat(c)); body.scale.set(1.8, 1.4, 3.2); body.position.y = 1.0; cg.add(body); if (!k) { const ch = new THREE.Mesh(G.cyl, mat('#2d3436')); ch.scale.set(0.5, 1, 0.5); ch.position.set(0, 2.1, 0.9); cg.add(ch); } for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const w = new THREE.Mesh(G.cyl, mat('#2d3436')); w.scale.set(0.8, 0.25, 0.8); w.rotation.z = Math.PI / 2; w.position.set(sx * 0.95, 0.4, sz * 1.1); cg.add(w); } W.train.add(cg); return cg; });
  W.trainT = 0;
  // 태엽 자동차
  W.wind = []; for (let i = 0; i < 3; i++) { const cg = new THREE.Group(); const body = new THREE.Mesh(G.ball, mat(bc[i * 2])); body.scale.set(1.6, 0.9, 2.6); body.position.y = 0.7; cg.add(body); const key = new THREE.Mesh(G.box, mat('#d4af37')); key.scale.set(0.15, 0.8, 0.8); key.position.set(0, 1.5, -0.6); cg.add(key); cg.userData.key = key; g.add(cg); W.wind.push({ g: cg, a: i * 2.1, r: 18 + i * 1.5 }); }
  // 바깥의 거인 손님들
  W.giants = [];
  const gp = [[0, -46, 0], [-40, -30, 0.8], [42, -26, -0.8], [-55, 10, 1.5], [55, 14, -1.5], [10, 50, Math.PI]];
  for (const [x, z, ry] of gp) { const p = makePerson(Object.assign(randomPersonOpts(), { scale: 1 })); p.g.scale.setScalar(22); p.g.position.set(x, -18, z); p.g.rotation.y = ry; g.add(p.g); W.giants.push(p); }
}
function toyInteract() {
  const W = XW.toy, O = W.O;
  if (Math.hypot(P.pos.x - O.x, P.pos.z - O.z - 14) < 3) return { type: 'xw', icon: '🔍', label: '원래 크기로 돌아가기', fn: toyExit };
  const eng = W.cars[0].getWorldPosition(new THREE.Vector3());
  if (eng.distanceTo(P.pos) < 4) return { type: 'xw', icon: '🚂', label: '기차 타기', fn: () => rideStart(null, { kind: 'train', speed: 0, exit: true }) };
  for (const w of W.wind) { const wp = w.g.getWorldPosition(new THREE.Vector3()); if (wp.distanceTo(P.pos) < 3) return { type: 'xw', icon: '🏎️', label: '태엽 자동차 타기', fn: () => rideStart(null, { kind: 'wind', car: w, speed: 0, exit: true }) }; }
  return { type: 'xw', icon: '🔀', label: '기차 길 바꾸기', fn: () => toySwitch(true) };
}
function toyTick(dt) {
  const W = XW.toy, O = W.O;
  W.trainT += dt * 0.05;
  const path = toyPath(TOY.route);
  W.cars.forEach((c, k) => {
    const t = (W.trainT - k * 0.025 + 10) % 1, i = t * 120, a = path[i | 0], b = path[Math.min(120, (i | 0) + 1)];
    c.position.set(a.x - O.x, 0, a.z - O.z); c.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
  });
  for (const w of W.wind) { if (!(RIDE.kind === 'wind' && RIDE.car === w)) w.a += dt * 0.35; w.g.position.set(Math.cos(w.a) * w.r, 0, Math.sin(w.a) * w.r * 0.6); w.g.rotation.y = -w.a + Math.PI; w.g.userData.key.rotation.z += dt * 6; }
  W.giants.forEach((p, i) => { p.phase += dt; pose(p, Math.sin(time * 0.3 + i) > 0.7 ? 'wave' : 'idle', 1, time); p.head.rotation.y = Math.sin(time * 0.4 + i) * 0.5; });
  if (Math.random() < dt * 0.15) { const p = pick(W.giants); say({ pos: p.g.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 30, 0)) }, pick(['어? 모형 속에 누가 있네? 👀', '우와 작다~! 😲', '기차가 칙칙폭폭 🚂']), 2.4); }
}
// 친구가 장난감 가게에 있고 내가 장난감 나라에 있으면 → 친구가 거인으로 보여요. 반대면 → 모형 위의 꼬마로 보여요
function toyPeerView(pr) {
  if (!TOY.dio || !TOY.door) return null;
  const shopPlace = world.key + '|in|d' + TOY.door.id;
  const O = XW.toy.O, S = TOY.scale;
  if (SPACE.mode === 'toy' && pr.place === shopPlace) return { pos: new THREE.Vector3(O.x + (pr.pos.x - TOY.dio.x) * S, O.y - 18, O.z + (pr.pos.z - TOY.dio.z) * S), sc: S * 1.1 };
  if (myPlace() === shopPlace && pr.place === 'toy') return { pos: new THREE.Vector3(TOY.dio.x + (pr.pos.x - O.x) / S, TOY.dio.y + (pr.pos.y - O.y) / S, TOY.dio.z + (pr.pos.z - O.z) / S), sc: 1 / S * 1.2 };
  return null;
}

// ======================= 공통: 길 따라 타기 (미끄럼틀, 튜브, 기차, 태엽 자동차) =======================
const RIDE = { kind: null, pts: null, t: 0, speed: 0, laps: 1, lap: 0, onEnd: null, exit: true, car: null };
function rideStart(pts, o) {
  if (P.mode !== 'walk') return;
  Object.assign(RIDE, { kind: o.kind, pts, t: 0, speed: o.speed, laps: o.laps || 1, lap: 0, onEnd: o.onEnd || null, exit: o.exit, car: o.car || null });
  P.mode = 'ride'; P.vel.set(0, 0, 0); Snd.boing(); uiKey = '';
  if (o.kind === 'train') toast('🚂 칙칙폭폭~ 기차를 탔어요! (내리기를 누르면 내려요)');
  if (o.kind === 'wind') toast('🏎️ 태엽 자동차 출발! 끼릭끼릭~');
}
function rideStop() {
  if (P.mode !== 'ride') return;
  P.mode = 'walk'; P.person.g.rotation.set(0, P.heading, 0); P.vel.set(0, 0, 0);
  if (RIDE.kind === 'train' || RIDE.kind === 'wind') { P.pos.x += 3; P.pos.y = groundAt(P.pos.x, P.pos.z, P.pos.y + 1); }
  const f = RIDE.onEnd; RIDE.kind = null; uiKey = '';
  if (f) f();
}
function rideTick(dt) {
  if (P.mode !== 'ride') return;
  const p = P.person;
  if (RIDE.kind === 'train') { const W = XW.toy; const c = W.cars[0], wp = c.getWorldPosition(new THREE.Vector3()); P.pos.copy(wp).add(new THREE.Vector3(0, 1.8, 0)); P.heading = c.rotation.y; }
  else if (RIDE.kind === 'wind') { const wp = RIDE.car.g.getWorldPosition(new THREE.Vector3()); RIDE.car.a += dt * 0.6; P.pos.copy(wp).add(new THREE.Vector3(0, 1.2, 0)); P.heading = RIDE.car.g.rotation.y; }
  else {
    const n = RIDE.pts.length - 1;
    RIDE.t += RIDE.speed * dt / RIDE.pts[0].distanceTo(RIDE.pts[1]);
    if (RIDE.t >= n) { RIDE.lap++; if (RIDE.lap >= RIDE.laps) { const e = RIDE.pts[n]; P.pos.copy(e); P.pos.y = 0; rideStop(); return; } RIDE.t -= n; }
    const i = RIDE.t | 0, f = RIDE.t - i, a = RIDE.pts[i], b = RIDE.pts[Math.min(n, i + 1)];
    P.pos.lerpVectors(a, b, f); P.heading = Math.atan2(b.x - a.x, b.z - a.z);
    if (RIDE.kind === 'slide' && Math.random() < 0.5) PS.emit(P.pos.x, P.pos.y + 0.2, P.pos.z, rand(-0.5, 0.5), rand(0.5, 1.5), rand(-0.5, 0.5), 0.5, '#bfe8ff');
  }
  pose(p, 'sit', 1, time); p.armL.rotation.z = RIDE.kind === 'slide' ? 2.6 : 0.5; p.armR.rotation.z = RIDE.kind === 'slide' ? -2.6 : -0.5;
  p.g.position.copy(P.pos); p.g.rotation.set(0, P.heading, 0);
  cam.yaw = angDamp(cam.yaw, P.heading + Math.PI, 2, dt);
}
// ---------- 매 프레임 ----------
function funTick(dt) {
  if (world && !world.funDone) { world.funDone = true; bladeSigns(world); }
  rideTick(dt);
  if (!INT.active) return;
  if (INT.kind === 'pizza') restTick(dt);
  else if (INT.kind === 'lab') labTick(dt);
  else if (INT.kind === 'water') waterTick(dt);
  else if (INT.kind === 'museum') museumTick(dt);
  if (TOY.dio && INT.door === TOY.door && INT.kind === 'shop') {
    const t = (time * 0.15) % 1, rx = TOY.route ? 0.75 : 1.3, rz = TOY.route ? 0.45 : 0.8;
    TOY.dio.train.children.forEach((c, k) => { const a = (t - k * 0.03) * Math.PI * 2; c.position.set(TOY.dio.x + Math.cos(a) * rx, TOY.dio.y + 0.06, TOY.dio.z + Math.sin(a) * rz); c.rotation.y = -a; });
  }
}
function funNet(d, pr) {
  if (d.t === 'rs') { if (INT.rest && INT.rest.door.id === d.door && d.k > INT.rest.served) { if (pr) toast(`🍽️ ${pr.name}(이)가 손님에게 음식을 가져다줬어요!`); restServe(0, true); } }
  else if (d.t === 'mus') { if (INT.kind === 'museum' && MUS.door && MUS.door.id === d.door && MUS.lost[d.i] && MUS.lost[d.i].state !== 'home') { if (MUS.carry === MUS.lost[d.i]) MUS.carry = null; musPlace(d.i, false); } }
  else if (d.t === 'pot') { if (d.to === NET.myId) { toast(`🧪 ${pr ? pr.name : '친구'}(이)가 물약을 던졌어요!`); potionApply('me', String(d.e)); } }
  else if (d.t === 'wg') { if (d.to === NET.myId) { flash(); say(P, '으악! 차가워! 💦😆', 1.4); Snd.water(); } }
  else if (d.t === 'toysw') { TOY.route = d.r ? 1 : 0; toast(TOY.route ? '🔀 친구가 기차를 안쪽 길로 바꿨어요!' : '🔀 친구가 기차를 바깥 길로 바꿨어요!'); }
}

const FUN_BUILD = { pizza: buildRestaurantInt, lab: buildLabInt, water: buildWaterInt, museum: buildMuseumInt };

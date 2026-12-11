'use strict';
// ===== 꼬마 시티 탐험 (직업 체험): 소방관·경찰관·택배 기사·의사 =====
// 친구랑 같이 하면 같은 일을 같이 해요 (불은 둘이 같이 꺼야 빨리 꺼져요)
const JOBS = {
  fire: { icon: '🚒', name: '소방관', sub: '불난 집의 불을 꺼요', car: 'firetruck', badge: '🧯' },
  police: { icon: '👮', name: '경찰관', sub: '길 잃은 고양이를 찾아 줘요', car: 'police', badge: '🚓' },
  parcel: { icon: '📦', name: '택배 기사', sub: '상자 세 개를 배달해요', car: 'truck', badge: '📮' },
  doctor: { icon: '🩺', name: '의사', sub: '넘어진 친구를 치료해요', car: 'ambulance', badge: '🏥' },
};
const JOB = { on: false, kind: null, opt: null, id: 0, solo: true, car: null, fire: null, cat: null, owner: null, boxes: [], kid: null, stage: '', t: 0, sprayT: 0 };
const jobHere = () => playing && world && !SPACE.mode && !INT.active;
function jobMenu() {
  if (JOB.on) { sheet(`${JOBS[JOB.kind].icon} ${JOBS[JOB.kind].name} 일하는 중`, [{ icon: '🛑', label: '그만하기', sub: '', fn: () => jobEnd(false) }, { icon: '▶️', label: '계속하기', sub: jobHint(), fn: () => {} }]); return; }
  if (!jobHere()) { toast('👷 직업 체험은 마을 밖에서 할 수 있어요!'); return; }
  save.badges = save.badges || {};
  sheet('👷 어떤 일을 해 볼까요?', Object.entries(JOBS).map(([k, j]) => ({ icon: j.icon, label: j.name, sub: `${j.sub} · ${j.badge} 배지 ${save.badges[k] | 0}개`, fn: () => jobStart(k, null, true) })));
}
// 같은 seed면 어느 휴대폰에서나 불난 집, 고양이 자리가 똑같아요
function jobStart(kind, opt, mine) {
  if (JOB.on) jobEnd(false);
  if (GAME.on) gameEnd(false);
  opt = opt || { seed: (Math.random() * 1e6) | 0, cx: P.pos.x, cz: P.pos.z, id: (Math.random() * 1e9) | 0 };
  Object.assign(JOB, { on: true, kind, opt, id: opt.id, stage: 'go', t: 0, boxes: [], fire: null, cat: null, owner: null, kid: null });
  JOB.solo = !(typeof NET !== 'undefined' && [...NET.peers.values()].some(p => p.has && p.place === myPlace()));
  if (mine && !JOB.solo) netSend({ t: 'job', id: NET.myId, kind, opt });
  const r = srand(opt.seed);
  const far = (lo, hi) => world.doors.filter(d => !d.shop && d.kind !== 'roof' && (() => { const k = Math.hypot(d.x - opt.cx, d.z - opt.cz); return k > lo && k < hi; })());
  // 출동 차가 옆에 와요
  const j = JOBS[kind];
  if (mine || !JOB.solo) {
    const v = makeVehicle(j.car, kind === 'parcel' ? '#ffd23f' : pick(CAR_COLORS));
    const hx = Math.sin(P.heading + 1.4) * 3.5, hz = Math.cos(P.heading + 1.4) * 3.5;
    v.pos.set(P.pos.x + hx, 0, P.pos.z + hz); v.heading = P.heading; v.parked = true; v.jobCar = true;
    if (inBuilding(v.pos.x, 0.5, v.pos.z)) v.pos.set(P.pos.x - hx, 0, P.pos.z - hz);
    world.group.add(v.g); world.vehicles.push(v); JOB.car = v;
  }
  if (kind === 'fire') {
    const c = far(30, 130); const d = c.length ? c[(r() * c.length) | 0] : world.doors[0];
    const big = !JOB.solo;
    JOB.fire = { x: d.x - Math.sin(d.ry) * 3, z: d.z - Math.cos(d.ry) * 3, y: d.y, door: d, hp: big ? 180 : 100, max: big ? 180 : 100 };
    toast(`🔥 불이야! ${d.owner ? d.owner + '네 집' : d.title || '건물'}에 불이 났어요! 🚒 출동!`);
    Snd.siren();
  } else if (kind === 'police') {
    const bl = world.blocks[(r() * world.blocks.length) | 0];
    let [x, z] = perimeterAt(bl, r() * 400);
    if (Math.hypot(x - opt.cx, z - opt.cz) < 25) { const b2 = world.blocks[(r() * world.blocks.length) | 0]; [x, z] = perimeterAt(b2, r() * 400); }
    const cat = makePet('cat', '나비'); cat.pos.set(x, groundAt(x, z), z); cat.g.visible = true;
    JOB.cat = { pet: cat, found: false, meow: 2, hint: [x + (r() - 0.5) * 16, z + (r() - 0.5) * 16] };
    const ow = makePerson(Object.assign(randomPersonOpts(), { scale: 0.72 }));
    const ox = opt.cx + 2.5, oz = opt.cz + 1.5;
    ow.g.position.set(ox, groundAt(ox, oz), oz); world.group.add(ow.g);
    JOB.owner = { p: ow, pos: ow.g.position, name: pick(['서아', '도하', '하린', '유나']) };
    say(JOB.owner, '경찰관님! 우리 고양이 나비가 없어졌어요 😢', 3);
    Snd.siren();
  } else if (kind === 'parcel') {
    const c = far(20, 140);
    for (let i = 0; i < 3 && c.length; i++) { const d = c.splice((r() * c.length) | 0, 1)[0]; JOB.boxes.push({ d, done: false }); }
    giveItem(P.person, 'parcel');
    toast('📦 택배 상자 세 개를 배달해요! 별 표시를 따라가요');
  } else if (kind === 'doctor') {
    const bl = world.blocks[(r() * world.blocks.length) | 0];
    let [x, z] = perimeterAt(bl, r() * 400);
    const kp = makePerson(Object.assign(randomPersonOpts(), { scale: 0.7 }));
    kp.g.position.set(x, groundAt(x, z), z); world.group.add(kp.g);
    JOB.kid = { p: kp, pos: kp.g.position, name: pick(['이안', '지호', '시우', '하윤']), healed: false, cry: 1, follow: false };
    JOB.hospital = world.doors.find(d => d.place && d.place.id === 'hospital') || null;
    toast('🚑 친구가 넘어져서 다쳤어요! 빨리 가서 치료해 줘요');
    Snd.siren();
  }
  uiKey = '';
}
function jobHint() {
  if (!JOB.on) return '';
  if (JOB.kind === 'fire') return `🔥 불 ${Math.ceil(JOB.fire.hp / JOB.fire.max * 100)}% · 가까이 가서 💦 물대포!`;
  if (JOB.kind === 'police') return JOB.cat.found ? '😺 고양이를 주인에게 데려다줘요' : '🐱 야옹 소리가 나는 곳을 찾아요';
  if (JOB.kind === 'parcel') return `📦 배달 ${JOB.boxes.filter(b => b.done).length}/${JOB.boxes.length}`;
  return JOB.kid.healed ? (JOB.hospital ? '🏥 친구를 병원에 데려다줘요' : '') : '🩹 다친 친구를 찾아 치료해요';
}
function jobTarget() {
  if (!JOB.on || !jobHere()) return null;
  if (JOB.kind === 'fire') return { x: JOB.fire.x, y: JOB.fire.y + 7, z: JOB.fire.z };
  if (JOB.kind === 'police') return JOB.cat.found ? { x: JOB.owner.pos.x, y: JOB.owner.pos.y + 2.5, z: JOB.owner.pos.z } : { x: JOB.cat.hint[0], y: 4, z: JOB.cat.hint[1] };
  if (JOB.kind === 'parcel') { let b = null, bd = 1e9; for (const q of JOB.boxes) if (!q.done) { const d = Math.hypot(q.d.x - P.pos.x, q.d.z - P.pos.z); if (d < bd) { bd = d; b = q; } } return b ? { x: b.d.x, y: b.d.y + 3, z: b.d.z } : null; }
  if (JOB.kind === 'doctor') return JOB.kid.healed && JOB.hospital ? { x: JOB.hospital.x, y: JOB.hospital.y + 3, z: JOB.hospital.z } : { x: JOB.kid.pos.x, y: JOB.kid.pos.y + 2.5, z: JOB.kid.pos.z };
  return null;
}
// 💦 물대포 (걸어서도, 소방차에서도)
function jobSpray() {
  if (!JOB.on || JOB.kind !== 'fire') return false;
  if (P.mode !== 'walk' && !(P.mode === 'drive' && P.vehicle === JOB.car)) return false;
  const base = P.mode === 'drive' ? P.vehicle.pos : P.pos, h = P.mode === 'drive' ? P.vehicle.heading : cam.yaw + Math.PI;
  if (P.mode === 'walk') P.heading = h;
  JOB.sprayT = 0.8;
  Snd.water(); P.cheerT = 0.4;
  const f = JOB.fire, dx = f.x - base.x, dz = f.z - base.z, d = Math.hypot(dx, dz);
  const aim = (dx * Math.sin(h) + dz * Math.cos(h)) / (d || 1);
  if (d < 18 && aim > 0.75 && f.hp > 0) jobFireHit(14, true);
  else if (d >= 18) say(P, '더 가까이 가야 해요! 🔥', 1.2);
  return true;
}
function jobFireHit(n, mine) {
  const f = JOB.fire; if (!f || f.hp <= 0) return;
  f.hp = Math.max(0, f.hp - n);
  if (mine && !JOB.solo) netSend({ t: 'jp', id: NET.myId, jid: JOB.id, w: 'fire', n });
  if (f.hp <= 0) { PS.burst(f.x, f.y + 3, f.z, 60, ['#dff6ff', '#ffffff', '#9aa6b5'], 6); jobDone(); }
}
function jobDone() {
  const k = JOB.kind, j = JOBS[k];
  save.badges = save.badges || {}; save.badges[k] = (save.badges[k] | 0) + 1;
  save.stars = (save.stars | 0) + 1; store();
  if (typeof renderMission === 'function') renderMission();
  Snd.fanfare(); P.cheerT = 2.5; flash();
  PS.burst(P.pos.x, P.pos.y + 2, P.pos.z, 70, ['#ffd23f', '#ff6fae', '#5fc3ff', '#ffffff'], 6);
  setTimeout(() => sheet(`🏅 ${j.icon} ${j.name} 일 끝! 정말 잘했어요!`, [{ icon: j.badge, label: `${j.name} 배지`, sub: `모두 ${save.badges[k]}개 · ⭐ +1`, fn: () => {} }, { icon: '🔁', label: '한 번 더 하기', sub: '', fn: () => jobStart(k, null, true) }]), 700);
  jobEnd(true);
}
function jobEnd(finished) {
  if (!JOB.on) return;
  JOB.on = false;
  if (JOB.cat) scene.remove(JOB.cat.pet.g);
  if (JOB.owner) world.group.remove(JOB.owner.p.g);
  if (JOB.kid) world.group.remove(JOB.kid.p.g);
  if (P.person && P.person.item && P.person.item.kind === 'parcel') giveItem(P.person, null);
  // 출동 차는 내가 타고 있지 않으면 사라져요
  const v = JOB.car;
  if (v && P.vehicle !== v) { world.group.remove(v.g); const i = world.vehicles.indexOf(v); if (i >= 0) world.vehicles.splice(i, 1); }
  JOB.car = null; JOB.cat = JOB.owner = JOB.kid = JOB.fire = null; JOB.boxes = [];
  uiKey = '';
}
function jobNet(d, pr) {
  if (d.t === 'job') {
    if (!JOBS[d.kind] || !pr || pr.place !== myPlace() || !jobHere()) return;
    sheet(`${JOBS[d.kind].icon} ${pr.name}(이)가 ${JOBS[d.kind].name} 일을 시작했어요!`, [
      { icon: '🙌', label: '같이 하기!', sub: JOBS[d.kind].sub, fn: () => jobStart(d.kind, d.opt, false) },
      { icon: '🙅', label: '안 할래요', sub: '', fn: () => {} },
    ]);
  } else if (d.t === 'jp' && JOB.on && d.jid === JOB.id) {
    if (d.w === 'fire') jobFireHit(+d.n || 0, false);
    else if (d.w === 'cat' && JOB.cat && !JOB.cat.found) { JOB.cat.found = true; JOB.cat.by = d.id; toast(`😺 ${pr ? pr.name : '친구'}(이)가 고양이를 찾았어요!`); }
    else if (d.w === 'catdone' || d.w === 'kiddone') jobDone();
    else if (d.w === 'box' && JOB.boxes[d.i] && !JOB.boxes[d.i].done) { JOB.boxes[d.i].done = true; toast(`📦 ${pr ? pr.name : '친구'}(이)가 배달했어요! (${JOB.boxes.filter(b => b.done).length}/${JOB.boxes.length})`); if (JOB.boxes.every(b => b.done)) jobDone(); }
    else if (d.w === 'heal' && JOB.kid && !JOB.kid.healed) { JOB.kid.healed = true; toast('🩹 친구가 치료해 줬어요!'); if (!JOB.hospital) jobDone(); }
  }
}
function jobInteract() {
  if (!JOB.on || JOB.kind !== 'doctor' || JOB.kid.healed || P.mode !== 'walk') return null;
  return JOB.kid.pos.distanceTo(P.pos) < 2.6 ? { type: 'heal', icon: '🩹', label: `${JOB.kid.name} 치료하기` } : null;
}
function jobHeal() {
  const k = JOB.kid; if (!k || k.healed) return;
  k.healed = true; Snd.pop(); P.cheerT = 1.2;
  PS.burst(k.pos.x, k.pos.y + 1, k.pos.z, 30, ['#ffffff', '#ff8fa3', '#9be7ad'], 3);
  say(k, JOB.hospital ? '고마워요! 병원에 같이 가 줄래요? 🏥' : '하나도 안 아파요! 고마워요 의사 선생님! 😊', 2.8);
  if (!JOB.solo) netSend({ t: 'jp', id: NET.myId, jid: JOB.id, w: 'heal' });
  if (!JOB.hospital) setTimeout(() => { if (JOB.on) { jobDone(); if (!JOB.solo) netSend({ t: 'jp', id: NET.myId, jid: JOB.id, w: 'kiddone' }); } }, 1500);
}
function jobTick(dt) {
  const chip = $('jobChip');
  if (chip) {
    chip.classList.toggle('hidden', !playing || (!JOB.on && !jobHere()));
    chip.textContent = JOB.on ? `${JOBS[JOB.kind].icon} ${jobHint()}` : '👷 직업';
  }
  if (!JOB.on) return;
  if (!playing) { jobEnd(false); return; }
  JOB.t += dt;
  const k = JOB.kind;
  if (k === 'fire') {
    const f = JOB.fire;
    if (f.hp > 0 && !SPACE.mode && !INT.active) {
      const big = f.hp / f.max;
      for (let i = 0; i < 4 * big + 1; i++) PS.emit(f.x + rand(-2.5, 2.5) * big, f.y + rand(0.5, 5), f.z + rand(-2.5, 2.5) * big, rand(-0.5, 0.5), rand(2, 5), rand(-0.5, 0.5), 0.6, pick(['#ff5a2e', '#ff8a2e', '#ffd23f']));
      if (Math.random() < dt * 8) PS.emit(f.x + rand(-1, 1), f.y + 6, f.z + rand(-1, 1), rand(-0.3, 0.3), 2, rand(-0.3, 0.3), 2.2, '#6b6f78');
      if (Math.random() < dt * 0.4) for (const ped of world.peds) if (ped.pos.distanceTo(P.pos) < 20 && Math.random() < 0.2) say(ped, pick(['불이야! 🔥', '소방관님 힘내요! 💪', '조심하세요! 😨']), 1.8);
    }
    if (JOB.sprayT > 0) {
      JOB.sprayT -= dt;
      const base = P.mode === 'drive' ? P.vehicle.pos : P.pos, h = P.mode === 'drive' ? P.vehicle.heading : P.heading;
      const by = (P.mode === 'drive' ? P.vehicle.y + 2.4 : P.pos.y + 1.3);
      for (let i = 0; i < 6; i++) PS.emit(base.x + Math.sin(h) * 0.8, by, base.z + Math.cos(h) * 0.8, Math.sin(h) * 16 + rand(-1, 1), rand(2, 4.5), Math.cos(h) * 16 + rand(-1, 1), 1.0, pick(['#bfe8ff', '#ffffff', '#7fd4ff']));
    }
  } else if (k === 'police') {
    const c = JOB.cat, pet = c.pet;
    if (!c.found) {
      pet.g.visible = !SPACE.mode && !INT.active;
      pet.t += dt; pet.body.position.y = Math.abs(Math.sin(pet.t * 2)) * 0.03;
      pet.g.rotation.y = angDamp(pet.g.rotation.y, Math.atan2(P.pos.x - pet.pos.x, P.pos.z - pet.pos.z), 2, dt);
      c.meow -= dt;
      if (c.meow <= 0) { c.meow = rand(4, 6); if (pet.pos.distanceTo(P.pos) < 40) { say(pet, '야옹~ 🐱', 1.6); Snd.tone(900, 0.25, 'triangle', 0.08, 1300); } }
      if (pet.pos.distanceTo(P.pos) < 2.4 && P.mode === 'walk') {
        c.found = true; c.by = NET.myId; say(pet, '야옹! 😺', 1.5); Snd.pop(); toast('😺 고양이를 찾았어요! 주인에게 데려다줘요');
        if (!JOB.solo) netSend({ t: 'jp', id: NET.myId, jid: JOB.id, w: 'cat' });
      }
    } else {
      // 찾은 사람을 따라가요 (친구가 찾았으면 친구를 따라가요)
      let owner = { pos: P.pos, heading: P.heading, mode: P.mode, place: myPlace() };
      if (c.by !== undefined && c.by !== null && typeof NET !== 'undefined' && c.by !== NET.myId) { const pr = NET.peers.get(c.by); if (pr) owner = { pos: pr.pos, heading: pr.heading, mode: pr.mode, place: pr.place }; }
      petFollow(pet, owner.pos, owner.heading, owner.mode, owner.place, 1, dt);
      if (pet.pos.distanceTo(JOB.owner.pos) < 3 && !c.home) {
        c.home = true; say(JOB.owner, '나비야! 고마워요 경찰관님! 💕', 2.8); pet.act = 'happy'; pet.actT = 2;
        if (!JOB.solo) netSend({ t: 'jp', id: NET.myId, jid: JOB.id, w: 'catdone' });
        setTimeout(() => { if (JOB.on && JOB.kind === 'police') jobDone(); }, 900);
      }
    }
    if (JOB.owner) { pose(JOB.owner.p, c.found ? 'wave' : 'idle', 1, time); JOB.owner.p.phase += dt * 2; }
  } else if (k === 'parcel') {
    JOB.boxes.forEach((b, i) => {
      if (b.done || P.mode !== 'walk') return;
      if (Math.hypot(b.d.x - P.pos.x, b.d.z - P.pos.z) < 3 && Math.abs(b.d.y - P.pos.y) < 2) {
        b.done = true; Snd.bell(); P.cheerT = 1;
        PS.burst(b.d.x, b.d.y + 1.5, b.d.z, 24, ['#ffd23f', '#c0834a', '#ffffff'], 3);
        toast(`📦 배달 완료! "고마워요!" (${JOB.boxes.filter(q => q.done).length}/${JOB.boxes.length})`);
        if (!JOB.solo) netSend({ t: 'jp', id: NET.myId, jid: JOB.id, w: 'box', i });
        if (JOB.boxes.every(q => q.done)) jobDone();
      }
    });
  } else if (k === 'doctor') {
    const kd = JOB.kid; kd.p.phase += dt * 3;
    if (!kd.healed) {
      pose(kd.p, 'sit', 1, time);
      kd.cry -= dt; if (kd.cry <= 0) { kd.cry = rand(3, 5); if (kd.pos.distanceTo(P.pos) < 40) say(kd, pick(['아야… 😢', '무릎이 아파요 🤕', '도와주세요! 😭']), 1.8); }
    } else if (JOB.hospital) {
      // 병원까지 따라와요
      const dx = P.pos.x - kd.pos.x, dz = P.pos.z - kd.pos.z, d = Math.hypot(dx, dz);
      if (d > 25) { kd.pos.set(P.pos.x - Math.sin(P.heading) * 1.5, P.pos.y, P.pos.z - Math.cos(P.heading) * 1.5); }
      else if (d > 1.6) { const sp = Math.min(d * 2, 7); kd.pos.x += dx / d * sp * dt; kd.pos.z += dz / d * sp * dt; kd.p.g.rotation.y = Math.atan2(dx, dz); pose(kd.p, 'walk', 1); }
      else pose(kd.p, 'idle', 1, time);
      kd.pos.y = groundAt(kd.pos.x, kd.pos.z, kd.pos.y + 0.6);
      kd.p.g.visible = P.mode !== 'drive' || !!P.vehicle;
      const hd = JOB.hospital;
      if (Math.hypot(hd.x - P.pos.x, hd.z - P.pos.z) < 6 && !kd.done) {
        kd.done = true; say(kd, '병원에 왔어요! 고마워요 의사 선생님! 💕', 2.6);
        if (!JOB.solo) netSend({ t: 'jp', id: NET.myId, jid: JOB.id, w: 'kiddone' });
        setTimeout(() => { if (JOB.on && JOB.kind === 'doctor') jobDone(); }, 900);
      }
    }
  }
}

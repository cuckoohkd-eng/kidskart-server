'use strict';
// ===== 꼬마 시티 탐험 (생활 규칙): 🌙 밤이 되면 엄마·아빠 전화 → 안 들어오면 데리러 와요 / 🫸 밀면 🚓 경찰이 와요 → 잡히면 유치장 10문제 =====

// ---------- 화면 ----------
(() => {
  const st = document.createElement('style');
  st.textContent = `
#ruleHud{position:fixed;left:50%;transform:translateX(-50%);top:max(15vh,56px);z-index:6;display:flex;flex-direction:column;gap:5px;align-items:center;pointer-events:none}
#ruleHud div{border:3px solid #fff;border-radius:999px;padding:.4vh 2.2vw;font-weight:900;font-size:min(4vh,16px);color:#fff;box-shadow:0 4px 12px rgba(40,20,90,.35);white-space:nowrap;font-variant-numeric:tabular-nums}
#ruleHud .cop{background:linear-gradient(145deg,#2f5bea,#e8384f);animation:copFlash .5s steps(2) infinite}
#ruleHud .home{background:linear-gradient(145deg,#6c3fd1,#3d9bff)}
@keyframes copFlash{50%{background:linear-gradient(145deg,#e8384f,#2f5bea)}}
#bPush{right:calc(var(--M) + var(--S) * 2 + 36px);bottom:calc(var(--M) + 12px);background:linear-gradient(145deg,#ff8a7a,#ff6a3d)!important;color:#fff}
#ko.jail{background:repeating-linear-gradient(90deg,rgba(40,44,60,.92) 0 16px,rgba(20,20,45,.6) 16px 74px)}
#ko .kphone{font-size:min(22vh,100px);line-height:1;animation:phoneRing .25s ease-in-out infinite alternate;font-family:"Segoe UI Emoji","Noto Color Emoji",sans-serif}
@keyframes phoneRing{from{transform:rotate(-14deg)}to{transform:rotate(14deg)}}
`;
  document.head.appendChild(st);
  const h = document.createElement('div'); h.id = 'ruleHud'; h.innerHTML = '<div class="home hidden"></div><div class="cop hidden"></div>'; document.body.appendChild(h);
})();
window.addEventListener('DOMContentLoaded', () => {
  const b = document.createElement('button'); b.id = 'bPush'; b.className = 'act glass hidden'; b.innerHTML = '<span class="ic">🫸</span><span class="lb">밀기</span>';
  $('actions').appendChild(b);
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Snd.init(); pushPed(); });
});
const atMyHome = () => INT.active && INT.kind === 'home' && INT.door === myHomeDoor();
const rulesBusy = () => !playing || SPACE.busy || P.mode === 'elev' || P.mode === 'rocket' || P.mode === 'transform' || $('fade').classList.contains('on');
function ruleNpc(look) { const p = makePerson(look); world.group.add(p.g); return { person: p, pos: P.pos.clone(), heading: 0 }; }
function ruleNpcRemove(n) { if (n && n.person && n.person.g.parent) n.person.g.parent.remove(n.person.g); }
// 쫓아오기 (건물은 돌아서)
function ruleChase(n, sp, dt) {
  const dx = P.pos.x - n.pos.x, dz = P.pos.z - n.pos.z, d = Math.hypot(dx, dz);
  if (d > 0.01) { n.pos.x += dx / d * Math.min(d, sp * dt); n.pos.z += dz / d * Math.min(d, sp * dt); n.heading = Math.atan2(dx, dz); }
  pushOutBuildings(n.pos, 0.35, n.pos.y + 0.5);
  n.pos.y = baseGround(n.pos.x, n.pos.z);
  const p = n.person; p.phase += dt * 11; pose(p, 'run', 1, time); p.g.position.copy(n.pos); p.g.rotation.y = n.heading; p.g.visible = true;
  return d;
}
function ruleSpawnBehind(dist) {
  const a = P.heading + Math.PI + rand(-0.6, 0.6);
  const x = P.pos.x + Math.sin(a) * dist, z = P.pos.z + Math.cos(a) * dist;
  return new THREE.Vector3(x, baseGround(x, z), z);
}

// ================= 🌙 밤이 되면 집으로 =================
const NG = { state: 'idle', day: -1, t: 0, who: null, npc: null, grace: 0 };
const isNightNow = () => nightOf(dayPhase())[0] > 0.8;
const nightKey = () => Math.floor(skyClock() / DAY_LEN) + (SKY.force.phase !== undefined ? 0.5 : 0);
function ngReset() { ruleNpcRemove(NG.npc); NG.npc = null; NG.state = 'idle'; $('ruleHud').children[0].classList.add('hidden'); }
function ngRing() {
  let who = Math.floor(skyClock() / DAY_LEN) % 2 ? 'dad' : 'mom';
  if (typeof PARENTS !== 'undefined') {
    if (PARENTS[who].loc !== 'home') who = who === 'mom' ? 'dad' : 'mom';
    if (PARENTS[who].loc !== 'home') { NG.state = 'done'; return; }
  }
  NG.state = 'ring'; NG.who = who;
  const nm = NG.who === 'mom' ? '엄마' : '아빠';
  let ringT = setInterval(() => { if (NG.state !== 'ring') { clearInterval(ringT); return; } Snd.tone(880, 0.12, 'square', 0.05); Snd.tone(988, 0.12, 'square', 0.05, 0, 0.16); }, 900);
  koShow(p => {
    p.appendChild(el('div', 'kt', `📞 ${nm}한테 전화가 왔어요!`));
    p.appendChild(el('div', 'kphone', NG.who === 'mom' ? '👩📱' : '👨📱'));
    const bar = el('div', 'kbar'), ok = el('button', 'kb', '📞 전화 받기');
    ok.addEventListener('click', () => { clearInterval(ringT); ngTalk(nm); }); bar.appendChild(ok); p.appendChild(bar);
  });
  if (typeof koSpeak === 'function') koSpeak(`따르릉! ${nm}한테 전화가 왔어요`, true);
}
function ngTalk(nm) {
  NG.state = 'talk';
  const line = `${myCall()}, 밤이 늦었어! 이제 집에 들어오렴. 1분 안에 안 오면 ${nm}가 데리러 갈 거야!`;
  koShow(p => {
    p.appendChild(el('div', 'kt', `📞 ${nm}`));
    p.appendChild(el('div', 'kphone', NG.who === 'mom' ? '👩' : '👨')).style.animation = 'none';
    p.appendChild(el('div', 'kmsg', line)).style.color = '#6c3fd1';
    const bar = el('div', 'kbar');
    const go = el('button', 'kb', '🏠 지금 집에 갈게요'); go.addEventListener('click', () => { koClose(); NG.state = 'wait'; NG.t = 60; goHomeNow(); });
    const no = el('button', 'kb g', '🙈 조금만 더 놀래요'); no.addEventListener('click', () => { koClose(); NG.state = 'wait'; NG.t = 60; toast(`⏱️ 1분 안에 집에 가요! 안 가면 ${nm}가 데리러 와요`); });
    bar.append(go, no); p.appendChild(bar);
  });
  if (typeof koSpeak === 'function') koSpeak(line, true);
}
function ngCaught() {
  NG.state = 'caught'; const nm = NG.who === 'mom' ? '엄마' : '아빠';
  P.vel.set(0, 0, 0);
  if (NG.npc) say(NG.npc, '잡았다! 이제 집에 가자 😤', 2);
  Snd.bump(); toast(`🙋 ${nm}한테 잡혔어요! 집으로 가요`);
  $('ruleHud').children[0].classList.add('hidden');
  setTimeout(() => {
    ruleNpcRemove(NG.npc); NG.npc = null;
    if (P.mode === 'elev') P.mode = 'walk';
    goHomeNow();
    NG.state = 'done';
    setTimeout(() => { toast(`🌙 ${nm}: "늦게까지 밖에 있으면 걱정돼요. 이제 쉬자~"`); }, 1800);
  }, 1500);
}
function ngTick(dt) {
  if (window.__noNightCall || !save.nightCall) { if (NG.state !== 'idle') ngReset(); return; }   // 옵션으로 켰을 때만 밤 전화가 와요
  const hud = $('ruleHud').children[0];
  if (!playing || !world) { hud.classList.add('hidden'); return; }
  const night = isNightNow(), key = nightKey();
  if (!night) { if (NG.state !== 'idle') ngReset(); NG.out = 0; return; }
  if (NG.state === 'idle') { NG.grace = 4; NG.state = 'armed'; }
  // 집에 들어왔다가 밤에 또 나가면 다시 전화가 와요
  if (NG.state === 'done') { if (atMyHome() || rulesBusy()) NG.out = 0; else if ((NG.out = (NG.out || 0) + dt) > 15) { NG.out = 0; NG.state = 'armed'; NG.grace = 0; } return; }
  if (NG.state === 'armed') {
    if (atMyHome() || SPACE.mode === 'dream') { NG.grace = 4; return; }
    if (typeof PARENTS !== 'undefined' && PARENTS.mom.loc !== 'home' && PARENTS.dad.loc !== 'home') return;
    if (SPACE.mode === 'maze' || SPACE.mode === 'island' || rulesBusy() || blocked()) return;
    NG.grace -= dt; if (NG.grace <= 0) ngRing();
    return;
  }
  if (NG.state === 'wait' || NG.state === 'chase') {
    if (atMyHome()) {
      if (NG.state === 'chase' || NG.t < 60) { save.stars = (save.stars | 0) + (NG.state === 'wait' ? 1 : 0); store(); if (typeof renderMission === 'function') renderMission(); toast(NG.state === 'wait' ? '🏠 잘했어요! 시간 안에 집에 왔어요 ⭐ +1' : '🏠 휴~ 집에 왔구나!'); }
      ruleNpcRemove(NG.npc); NG.npc = null; NG.state = 'done'; hud.classList.add('hidden'); return;
    }
    const nm = NG.who === 'mom' ? '엄마' : '아빠';
    if (NG.state === 'wait') {
      NG.t -= dt;
      hud.classList.remove('hidden'); hud.textContent = `🏠 집에 가요! ${nm}가 기다려요 ⏱️ ${Math.max(0, Math.ceil(NG.t))}`;
      if (NG.t <= 0) {
        NG.state = 'chase'; NG.t = 0;
        if (INT.active || SPACE.mode) { toast(`🏃 ${nm}가 데리러 왔어요!`); ngCaught(); return; }
        NG.npc = ruleNpc(NG.who === 'mom' ? MOM_LOOK : DAD_LOOK); NG.npc.pos.copy(ruleSpawnBehind(22));
        say(NG.npc, `${myCall()}~! 집에 가자!`, 2.4); Snd.bell();
        toast(`🏃 ${nm}가 데리러 와요! 잡히면 집으로 가요`);
      }
      return;
    }
    // 쫓아와요 (점점 빨라져요)
    NG.t += dt;
    hud.classList.remove('hidden'); hud.textContent = `🏃 ${nm}가 데리러 와요!`;
    if (INT.active || SPACE.mode || NG.t > 45) { ngCaught(); return; }
    if (!NG.npc) return;
    const d = ruleChase(NG.npc, Math.min(11.5, 7 + NG.t * 0.25), dt);
    if (Math.random() < dt * 0.4) say(NG.npc, pick([`${myCall()}~ 거기 서!`, '밤에는 집에 있어야지! 😤', '같이 집에 가자~']), 1.8);
    if (d < 1.4 && P.mode !== 'fly') ngCaught();
  }
}

// ================= 🫸 밀기 → 🚓 경찰 → 🚔 유치장 =================
const POLICE_LOOK = { name: '경찰관', skin: '#f5c9a3', hair: 'cap', hairColor: '#1b2550', shirt: '#2f4a9a', shirt2: '#ffd23f', pattern: 'plain', outfit: 'shirt', pants: '#1b2550', shoes: '#1b1f2a', shoeType: 'formal', print: 'star' };
const POL = { state: 'off', t: 0, cop: null, falls: [] };
function pushPed() {
  if (P.mode !== 'walk' || !interact || interact.type !== 'hold' || !interact.ped) return;
  const ped = interact.ped;
  if (ped.mode === 'fall') return;
  const dx = ped.pos.x - P.pos.x, dz = ped.pos.z - P.pos.z, d = Math.hypot(dx, dz) || 1;
  P.heading = Math.atan2(dx, dz); P.cheerT = 0;
  const p = P.person; p.armL.rotation.x = p.armR.rotation.x = -1.5;
  ped.mode = 'fall'; ped.fallT = 3; ped.pos.x += dx / d * 1.2; ped.pos.z += dz / d * 1.2; ped.heading = Math.atan2(-dx, -dz);
  POL.falls.push(ped);
  Snd.bump(); Snd.tone(300, 0.3, 'sawtooth', 0.06, 120);
  say(ped, pick(['아야! 😭 왜 밀어!', '으앙~ 넘어졌어! 😢', '아파요! 😭']), 2.2);
  for (const o of world.peds) if (o !== ped && o.pos.distanceTo(P.pos) < 14 && o.mode !== 'follow') say(o, pick(['어머! 경찰 아저씨~! 🚨', '친구를 밀면 안 돼! 😠', '경찰 불러요! 📞']), 2);
  uiKey = '';
  if (POL.state === 'off') setTimeout(policeCome, 1300);
  else { POL.t = Math.max(POL.t, 45); toast('🚓 또 밀었어요! 경찰이 더 오래 쫓아와요'); }
}
function policeCome() {
  if (!inTown() && !INT.active) return;
  POL.state = 'chase'; POL.t = 60;
  POL.cop = ruleNpc(POLICE_LOOK); POL.cop.pos.copy(ruleSpawnBehind(28));
  for (let s = 0; s < 6; s++) Snd.tone(s % 2 ? 650 : 950, 0.3, 'square', 0.05, 0, s * 0.3);
  say(POL.cop, '삐뽀삐뽀! 거기 서요! 🚨', 2.4);
  toast('🚓 경찰이 와요! 1분 동안 잡히지 않게 도망가요!');
}
function policeCaught() {
  POL.state = 'caught'; P.vel.set(0, 0, 0);
  if (POL.cop) say(POL.cop, '잡았다! 친구를 밀면 안 돼요! 👮', 2.2);
  Snd.bump(); for (let s = 0; s < 4; s++) Snd.tone(s % 2 ? 650 : 950, 0.25, 'square', 0.05, 0, s * 0.25);
  $('ruleHud').children[1].classList.add('hidden');
  setTimeout(() => {
    fade(true, '🚔 경찰서로 가요…');
    setTimeout(() => {
      ruleNpcRemove(POL.cop); POL.cop = null;
      if (P.comps.length) letGo();
      if (P.mode === 'drive' && P.vehicle) { P.vehicle.v = 0; exitVehicle(); }
      if (P.hero) { setSuit(false); heroReset(); }
      if (INT.active) { clearInterior(); restoreEarthEnv(); }
      const d = world.doors.find(q => q.place && q.place.id === 'police');
      if (d) { P.pos.set(d.x, baseGround(d.x, d.z), d.z); P.heading = d.ry || 0; }
      P.mode = 'walk'; P.vel.set(0, 0, 0);
      fade(false);
      jailStart();
    }, 700);
  }, 1300);
}
function jailStart() {
  POL.state = 'jail';
  $('ko').classList.add('jail');
  KO.jail = true;
  koQuiz(false); KO.need = 10; koNeedUpdate(false);
  if (typeof koSpeak === 'function') setTimeout(() => koSpeak('유치장에 갇혔어요! 문제 열 개를 다 풀어야 나갈 수 있어요', true), 900);
}
function jailRelease() {
  POL.state = 'off'; KO.jail = false; $('ko').classList.remove('jail');
  save.jail = (save.jail | 0) + 1; store();
  Snd.fanfare(); P.cheerT = 1.5;
  toast('🔓 문제를 다 풀어서 풀려났어요! 이제 친구를 밀지 말고 사이좋게 놀아요 🤝');
}
function policeTick(dt) {
  const hud = $('ruleHud').children[1];
  // 넘어진 사람은 잠깐 누워 있다가 일어나요
  for (let i = POL.falls.length - 1; i >= 0; i--) {
    const ped = POL.falls[i], g = ped.person.g;
    ped.fallT -= dt;
    if (ped.mode !== 'fall') { g.rotation.x = 0; POL.falls.splice(i, 1); continue; }
    if (ped.fallT > 0) { g.rotation.x = -1.35; g.position.y = ped.pos.y + 0.25; }
    else {
      g.rotation.x = 0; POL.falls.splice(i, 1);
      if (ped.mode === 'fall') { ped.s = closestS(ped.bl, ped.pos.x, ped.pos.z); ped.target = perimeterAt(ped.bl, ped.s); ped.mode = 'free'; say(ped, '흑흑… 사이좋게 놀자 😢', 1.8); }
    }
  }
  // 밀기 버튼: 지나가는 사람 옆에 있을 때만
  const pb = $('bPush');
  if (pb) pb.classList.toggle('hidden', !(playing && inTown() && P.mode === 'walk' && interact && interact.type === 'hold' && interact.ped && interact.ped.mode !== 'fall' && !blocked()));
  if (POL.state === 'jail') { if (!KO.open) jailRelease(); return; }
  if (POL.state !== 'chase') { hud.classList.add('hidden'); return; }
  POL.t -= dt;
  hud.classList.remove('hidden'); hud.textContent = `🚓 경찰이 쫓아와요! 도망가요 ⏱️ ${Math.max(0, Math.ceil(POL.t))}`;
  if (POL.t <= 0) {
    POL.state = 'off'; hud.classList.add('hidden');
    if (POL.cop) say(POL.cop, '휴… 놓쳤다! 다음엔 꼭 잡을 거예요 👮', 2.4);
    const c = POL.cop; POL.cop = null; setTimeout(() => ruleNpcRemove(c), 2500);
    toast('🏃 경찰을 따돌렸어요! 그래도 친구를 밀면 안 돼요 🙅'); return;
  }
  // 집 안이나 건물 안에 숨으면 밖에서 기다려요
  if (!POL.cop || INT.active || SPACE.mode || rulesBusy()) return;
  const d = ruleChase(POL.cop, 8.6, dt);
  if (Math.random() < dt * 0.35) say(POL.cop, pick(['거기 서요! 🚨', '삐뽀삐뽀~', '친구를 밀면 안 돼요!']), 1.6);
  if (d < 1.3 && P.mode !== 'fly' && !blocked()) policeCaught();
}

// ---------- 매 프레임 / 처음으로 ----------
{
  const _xt = xwTick;
  xwTick = function (dt) { _xt(dt); ngTick(dt); policeTick(dt); };
}
window.addEventListener('DOMContentLoaded', () => {
  const _tm = toMenu;
  toMenu = function () {
    ngReset(); NG.day = -1;
    if (POL.cop) ruleNpcRemove(POL.cop); POL.cop = null; if (POL.state !== 'jail') POL.state = 'off';
    for (const ped of POL.falls) { ped.person.g.rotation.x = 0; if (ped.mode === 'fall') ped.mode = 'path'; } POL.falls = [];
    $('ruleHud').children[1].classList.add('hidden');
    return _tm.apply(this, arguments);
  };
});

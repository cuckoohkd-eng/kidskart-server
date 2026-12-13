'use strict';
// ===== 꼬마 시티 탐험 (히어로): 캐릭터마다 히어로 능력을 하나씩 골라요 =====
// 슈퍼맨(하늘 날기), 거인맨(엄청 커지기), 개미맨(아주 작아지기), 로봇맨(로켓 슈트 비행), 거미맨(벽 타기·거미줄)
const HEROES = {
  super: { icon: '🦸', name: '슈퍼맨', power: '하늘을 날아요' },
  giant: { icon: '🗿', name: '거인맨', power: '엄청 커져요', pow: ['👣', '쿵쿵!'] },
  ant: { icon: '🐜', name: '개미맨', power: '아주 작아져요', pow: ['🦗', '개미 점프'] },
  iron: { icon: '🤖', name: '로봇맨', power: '로켓 슈트로 날아요', pow: ['🎆', '불꽃놀이'] },
  spider: { icon: '🕸️', name: '거미맨', power: '벽을 타고 거미줄을 쏴요', pow: ['🕸️', '거미줄'] },
  speed: { icon: '⚡', name: '쌩쌩맨', power: '번쩍번쩍 엄청 빨리 달려요', pow: ['🌀', '회오리'] },
  ice: { icon: '❄️', name: '얼음맨', power: '물 위를 얼려서 걸어요', pow: ['⛄', '눈사람 뿅'] },
  ghost: { icon: '👻', name: '투명맨', power: '몸이 투명해져서 안 보여요', pow: ['✨', '짠!'] },
  mole: { icon: '⛏️', name: '두더지맨', power: '땅굴을 파고 쏙 나타나요', pow: ['⛏️', '땅굴'] },
  spring: { icon: '🌀', name: '용수철맨', power: '통통 엄청 높이 뛰어요', pow: ['🌀', '슈퍼 점프'] },
  cloud: { icon: '☁️', name: '구름맨', power: '구름을 타고 구름 계단을 만들어요', pow: ['☁️', '구름 빚기'] },
  water: { icon: '💧', name: '물방울맨', power: '물로 된 몸, 물대포를 쏴요', pow: ['💦', '물대포'] },
  bubble: { icon: '🫧', name: '비눗방울맨', power: '비눗방울을 마음대로 만들어요', pow: ['🫧', '비눗방울'] },
};
const heroType = () => { const h = (typeof P !== 'undefined' && P.tempHero) || curAvatar().hero; return HEROES[h] ? h : 'super'; };
const isFlyHero = t => t === 'super' || t === 'iron' || t === 'alien';
function heroLookFor(type, a) {
  const L = {
    super: { outfit: 'longtee', shirt: '#2f5bea', pattern: 'plain', print: 'hero', bottom: 'pants', pants: '#2f5bea', shoeType: 'boots', shoes: '#e8384f', acc: 'none' },
    giant: { outfit: 'sporty', shirt: '#34c759', shirt2: '#ffd23f', pattern: 'plain', print: 'giant', bottom: 'pants', pants: '#2d3436', shoeType: 'boots', shoes: '#5b3a29', acc: 'none' },
    ant: { outfit: 'longtee', shirt: '#c0661f', pattern: 'plain', print: 'ant', bottom: 'pants', pants: '#2d3436', shoeType: 'boots', shoes: '#2d3436', acc: 'none' },
    iron: { outfit: 'longtee', shirt: '#9aa7ba', shirt2: '#5b6b85', pattern: 'plate', print: 'core', bottom: 'pants', pants: '#8592a6', shoeType: 'boots', shoes: '#3d5a80', acc: 'none', glasses: 'none' },
    speed: { outfit: 'sporty', shirt: '#ffd23f', shirt2: '#3d9bff', pattern: 'plain', print: 'wind', bottom: 'pants', pants: '#3d9bff', shoeType: 'sneaker', shoes: '#ffffff', acc: 'none', glasses: 'sun' },
    ice: { outfit: 'longtee', shirt: '#bfe6ff', shirt2: '#ffffff', pattern: 'star', print: 'snowflake', bottom: 'pants', pants: '#7fb3e0', shoeType: 'boots', shoes: '#ffffff', acc: 'none' },
    ghost: { outfit: 'hoodie', shirt: '#e9e4ff', shirt2: '#b9a8ff', pattern: 'plain', print: 'ghost', bottom: 'pants', pants: '#d6ccff', shoeType: 'sneaker', shoes: '#ffffff', acc: 'none' },
    mole: { outfit: 'sporty', shirt: '#8a5a3c', shirt2: '#ffd23f', pattern: 'plain', print: 'mole', bottom: 'pants', pants: '#5b3a29', shoeType: 'boots', shoes: '#3b2a1f', acc: 'none', glasses: 'none' },
    spring: { outfit: 'longtee', shirt: '#ff8a3d', shirt2: '#ffd23f', pattern: 'stripe', print: 'spring', bottom: 'pants', pants: '#ffd23f', shoeType: 'sneaker', shoes: '#e8384f', acc: 'none' },
    cloud: { outfit: 'hoodie', shirt: '#ffffff', shirt2: '#bfe6ff', pattern: 'plain', print: 'cloud', bottom: 'pants', pants: '#d6ecff', shoeType: 'sneaker', shoes: '#ffffff', acc: 'none' },
    water: { outfit: 'longtee', shirt: '#5fc3ff', shirt2: '#bfefff', pattern: 'plain', print: 'drop', bottom: 'pants', pants: '#3d9bff', shoeType: 'sneaker', shoes: '#bfefff', acc: 'none', glasses: 'none' },
    bubble: { outfit: 'longtee', shirt: '#ffd6f2', shirt2: '#d6f2ff', pattern: 'dots', print: 'bubble', bottom: 'pants', pants: '#c79cff', shoeType: 'sneaker', shoes: '#ffffff', acc: 'none' },
    spider: { outfit: 'longtee', shirt: '#6b2fb3', shirt2: '#1b1f2a', pattern: 'web', print: 'spider', bottom: 'pants', pants: '#2d3436', shoeType: 'sneaker', shoes: '#2d3436', acc: 'none', glasses: 'none' },
  }[type];
  return Object.assign({}, a, L);
}
// 슈트 장식 (머리띠, 헬멧, 더듬이…)
function heroExtras(p, type) {
  const add = (geo, m, parent, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.scale.set(sx, sy, sz); me.rotation.set(rx, ry, rz); parent.add(me); return me; };
  if (type === 'super' || type === 'giant') {
    const belt = add(PG.ring, mat(type === 'super' ? '#ffd23f' : '#ff8a3d'), p.b, 0, -0.3, 0, 1.12, 0.6, 1.12);
    if (type === 'giant') for (const a of [p.armL, p.armR]) add(G.cyl, mat('#ffd23f'), a, 0, -0.42, 0, 0.21, 0.12, 0.21);
    return belt;
  }
  if (type === 'ant') {
    // 동그란 헬멧과 더듬이
    add(G.ball, new THREE.MeshStandardMaterial({ color: '#c9e8ff', transparent: true, opacity: 0.35, roughness: 0.1 }), p.head, 0, 0.02, 0, 0.78, 0.78, 0.78);
    for (const s of [-1, 1]) {
      add(G.cyl, mat('#2d3436'), p.head, s * 0.12, 0.42, 0.05, 0.025, 0.3, 0.025, 0, 0, s * -0.4);
      add(G.ball, mat('#e8384f'), p.head, s * 0.19, 0.56, 0.05, 0.08, 0.08, 0.08);
    }
  } else if (type === 'iron') {
    if (p.hairG) p.hairG.visible = false;
    // 은빛 헬멧, 파랗게 빛나는 눈, 어깨 갑옷
    const metal = mat('#a9b6c8', { metalness: 0.7, roughness: 0.3 });
    add(G.ball, metal, p.head, 0, 0.03, -0.02, 0.7, 0.72, 0.7);
    add(G.box, metal, p.head, 0, -0.15, 0.2, 0.42, 0.22, 0.22);
    for (const s of [-1, 1]) add(G.box, new THREE.MeshBasicMaterial({ color: '#7fe8ff' }), p.head, s * 0.1, 0.04, 0.33, 0.13, 0.05, 0.02);
    for (const a of [p.armL, p.armR]) add(G.ball, metal, a, 0, 0.02, 0, 0.26, 0.2, 0.26);
    for (const l of [p.legL, p.legR]) add(G.cyl, mat('#3d5a80', { metalness: 0.5, roughness: 0.4 }), l, 0, -0.5, 0, 0.26, 0.2, 0.26);
  } else if (type === 'speed') {
    // 번개 모양 귀날개
    for (const s of [-1, 1]) add(G.cone, mat('#ffd23f'), p.head, s * 0.33, 0.12, -0.02, 0.1, 0.34, 0.06, 0, 0, s * -1.1);
  } else if (type === 'ice') {
    // 얼음 왕관과 하얀 망토
    const icem = new THREE.MeshStandardMaterial({ color: '#bfefff', transparent: true, opacity: 0.85, roughness: 0.1, metalness: 0.2 });
    for (let k = 0; k < 5; k++) { const a = (k - 2) * 0.45; add(G.cone, icem, p.head, Math.sin(a) * 0.25, 0.33 + (k === 2 ? 0.05 : 0), Math.cos(a) * 0.12, 0.08, k === 2 ? 0.3 : 0.2, 0.08); }
    const cape = new THREE.Mesh(PG.cape, mat('#e8f7ff', { side: THREE.DoubleSide })); cape.position.set(0, 0.36, -0.26); cape.rotation.x = -0.2; p.b.add(cape);
  } else if (type === 'ghost') {
    add(G.cyl, mat('#9a86ff'), p.head, 0, 0.06, 0, 0.66, 0.1, 0.66);
  } else if (type === 'mole') {
    // 야간 투시 고글과 거대한 드릴 장갑
    add(G.cyl, mat('#3b2a1f'), p.head, 0, 0.05, 0, 0.66, 0.1, 0.66);
    for (const s of [-1, 1]) {
      add(G.cyl, mat('#2d3436'), p.head, s * 0.12, 0.06, 0.3, 0.14, 0.1, 0.14, Math.PI / 2);
      add(G.cyl, new THREE.MeshBasicMaterial({ color: '#7dff9a' }), p.head, s * 0.12, 0.06, 0.36, 0.1, 0.02, 0.1, Math.PI / 2);
    }
    const steel = mat('#c9d3df', { metalness: 0.7, roughness: 0.3 });
    for (const a of [p.armL, p.armR]) {
      add(G.ball, mat('#ffd23f'), a, 0, -0.5, 0, 0.26, 0.22, 0.26);
      add(G.cone, steel, a, 0, -0.78, 0, 0.17, 0.42, 0.17, Math.PI);
    }
  } else if (type === 'spring') {
    // 팔다리에 탱탱한 용수철
    const coil = new THREE.TorusGeometry(0.5, 0.12, 6, 14).rotateX(Math.PI / 2), cm = mat('#c9d3df', { metalness: 0.6, roughness: 0.3 });
    for (const a of [p.armL, p.armR]) for (let k = 0; k < 4; k++) add(coil, cm, a, 0, -0.12 - k * 0.11, 0, 0.2, 0.2, 0.2);
    for (const l of [p.legL, p.legR]) for (let k = 0; k < 5; k++) add(coil, cm, l, 0, -0.1 - k * 0.1, 0, 0.24, 0.24, 0.24);
    add(G.ball, mat('#e8384f'), p.head, 0, 0.42, 0, 0.12, 0.12, 0.12);
    add(G.cyl, mat('#c9d3df'), p.head, 0, 0.33, 0, 0.03, 0.12, 0.03);
  } else if (type === 'cloud') {
    // 발밑 뭉게구름 + 구름 모자
    const cw = mat('#ffffff', { roughness: 1 });
    const cl = new THREE.Group(); cl.name = 'heroCloud';
    for (const [x, y, z, r] of [[0, 0, 0, 0.55], [0.45, 0.02, 0.1, 0.42], [-0.45, 0.02, -0.05, 0.45], [0.1, 0.12, -0.4, 0.4], [-0.1, 0.08, 0.42, 0.4], [0.35, 0.1, -0.3, 0.32]]) add(G.ball, cw, cl, x, y, z, r * 2, r * 1.4, r * 2);
    cl.position.y = -0.25; p.g.add(cl);
    for (const [x, z] of [[0, 0], [0.16, 0.05], [-0.16, 0]]) add(G.ball, cw, p.head, x, 0.36, z, 0.32, 0.22, 0.32);
  } else if (type === 'water') {
    // 물방울 모양 머리
    add(G.cone, mat('#7fd4ff', { transparent: true, opacity: 0.6 }), p.head, 0, 0.42, 0, 0.18, 0.3, 0.18);
  } else if (type === 'bubble') {
    // 무지갯빛 비눗방울 보호막
    const sh = new THREE.Mesh(G.ball, new THREE.MeshStandardMaterial({ color: '#e6f4ff', emissive: '#ffd6f2', emissiveIntensity: 0.25, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.5, depthWrite: false }));
    sh.name = 'heroBubble'; sh.scale.setScalar(2.3); sh.position.y = 0.95; p.g.add(sh);
    for (const [x, y, z] of [[0.3, 0.42, 0.1], [-0.25, 0.48, 0.05]]) add(G.ball, mat('#d6f2ff', { transparent: true, opacity: 0.6 }), p.head, x, y, z, 0.14, 0.14, 0.14);
  } else if (type === 'spider') {
    // 머리띠 고글 (커다란 노란 눈)
    add(G.cyl, mat('#1b1f2a'), p.head, 0, 0.05, 0, 0.66, 0.1, 0.66);
    for (const s of [-1, 1]) {
      add(G.ball, mat('#1b1f2a'), p.head, s * 0.11, 0.05, 0.29, 0.17, 0.15, 0.07);
      add(G.ball, new THREE.MeshBasicMaterial({ color: '#ffe066' }), p.head, s * 0.11, 0.05, 0.31, 0.13, 0.11, 0.06);
    }
  }
  return null;
}

// ---------- 히어로 상태 ----------
const HERO_FX = { web: null };
function heroAltToggle(t) {
  if (P.mode !== 'walk' || P.swim) return;
  if (!P.hero) {
    if (P.comps.length && t !== 'spider') { toast('친구 손을 놓고 변신해요 🤝'); return; }
    setSuit(true); flash(); Snd.hero();
    PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 50, ['#ffd23f', '#ffffff', t === 'giant' ? '#34c759' : t === 'ant' ? '#c0661f' : '#6b2fb3'], 6);
    if (t === 'giant') { P.scaleT = 4.5; toast('🗿 거인맨 변신! 엄청 커졌어요. 👣 쿵쿵 버튼을 눌러 봐요'); }
    else if (t === 'ant') { P.scaleT = 0.16; toast('🐜 개미맨 변신! 세상이 엄청 커 보여요'); }
    else if (t === 'speed') toast('⚡ 쌩쌩맨 변신! 번쩍번쩍 엄청 빨리 달려요');
    else if (t === 'ice') toast('❄️ 얼음맨 변신! 바다 위를 얼려서 걸을 수 있어요');
    else if (t === 'ghost') { toast('👻 투명맨 변신! 쉿~ 아무도 날 못 봐요'); }
    else if (t === 'mole') toast('⛏️ 두더지맨 변신! 땅굴 버튼으로 땅속을 슝~');
    else if (t === 'spring') toast('🌀 용수철맨 변신! 통통~ 엄청 높이 뛰어요');
    else if (t === 'cloud') toast('☁️ 구름맨 변신! 구름 빚기로 하늘 계단을 만들어요');
    else if (t === 'water') toast('💧 물방울맨 변신! 물대포를 쏘고 물속에서 쌩쌩!');
    else if (t === 'bubble') toast('🫧 비눗방울맨 변신! 비눗방울 보호막이 생겼어요');
    else toast('🕸️ 거미맨 변신! 벽으로 걸어가면 벽을 타고, 거미줄로 지붕에 슝!');
    if (t === 'ant') cam.tDist = 1.6; else if (t === 'giant') cam.tDist = 22;
  } else {
    setSuit(false); P.scaleT = 1; Snd.click();
    toast('원래 모습으로 돌아왔어요 ✨');
    cam.tDist = 8;
  }
  uiKey = '';
}
function heroReset() {
  P.scale = P.scaleT = 1; P.climb = 0; P.zip = null;
  if (HERO_FX.web) HERO_FX.web.visible = false;
  if (P.person) P.person.g.scale.setScalar(1);
}
const heroGrow = () => Math.max(0, P.scale - 1) * 0.8;
const heroSpeed = () => P.hero && heroType() === 'speed' ? 2.8 : P.hero && heroType() === 'water' && P.swim ? 2.6 : P.scale > 1.01 ? 1 + (P.scale - 1) * 0.45 : P.scale < 0.99 ? 0.6 : 1;
const heroIce = () => P.hero && heroType() === 'ice';
const heroGhost = () => P.hero && heroType() === 'ghost';
// 투명맨: 내 몸을 반투명하게 (재질은 복사해서 다른 사람에게 영향이 없게)
function ghostify(p, op) {
  p.g.traverse(o => { if (!o.isMesh) return; o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = op; o.material.depthWrite = false; o.castShadow = false; });
}
const ICE = { tiles: [], i: 0, men: [] };
function iceTrail() {
  if (!ICE.tiles.length) {
    const g = new THREE.CircleGeometry(1.1, 14).rotateX(-Math.PI / 2), m = new THREE.MeshStandardMaterial({ color: '#dff6ff', roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 60; i++) { const me = new THREE.Mesh(g, m.clone()); me.visible = false; scene.add(me); ICE.tiles.push({ me, t: 0 }); }
  }
  const last = ICE.tiles[(ICE.i + ICE.tiles.length - 1) % ICE.tiles.length];
  if (last.me.visible && Math.hypot(last.me.position.x - P.pos.x, last.me.position.z - P.pos.z) < 0.9) return;
  const tl = ICE.tiles[ICE.i++ % ICE.tiles.length];
  tl.me.position.set(P.pos.x, P.pos.y + 0.03, P.pos.z); tl.me.visible = true; tl.t = 8; tl.me.material.opacity = 0.9;
}
const heroRadius = () => 0.35 * clamp(P.scale, 0.35, 3);
function heroJumpV() { return P.hero && heroType() === 'spring' ? 12 : P.scale > 1.5 ? 12 : P.scale < 0.5 ? 5.5 : 0; }
function heroWallHit(inp) {
  if (!(P.hero && heroType() === 'spider') || INT.active || inp.m < 0.3) return;
  P.vel.y = Math.max(P.vel.y, 5.2); P.climb = 0.25; P.onGround = false;
}
function heroPower() {
  const t = heroType();
  if (!P.hero || !HEROES[t].pow || blocked()) return;
  if (t === 'giant') {
    if (P.mode !== 'walk') return;
    P.shake = 0.6; Snd.bump(); Snd.tone(70, 0.6, 'sine', 0.3, 40);
    if (typeof advStomp === 'function') advStomp();
    PS.burst(P.pos.x, P.pos.y + 0.2, P.pos.z, 60, ['#d8c7ad', '#ffffff', '#b5a48a'], 9);
    say(P, '쿵! 쿵! 👣', 1.4);
    if (world && !SPACE.mode && !INT.active) for (const ped of world.peds) if (ped.pos.distanceTo(P.pos) < 30) say(ped, pick(['우와! 거인이다! 😲', '땅이 흔들려요! 🫨', '엄청 커요! 🗿']), 2);
  } else if (t === 'ant') {
    if (P.mode !== 'walk' || !P.onGround) return;
    P.vel.y = 9; P.onGround = false; Snd.boing(); say(P, '폴짝~! 🦗', 1.2);
  } else if (t === 'iron') {
    Snd.fanfare(); say(P, '불꽃놀이 쇼! 🎆', 1.6);
    for (let k = 0; k < 5; k++) setTimeout(() => {
      const x = P.pos.x + rand(-10, 10), y = P.pos.y + rand(10, 18), z = P.pos.z + rand(-10, 10);
      PS.burst(x, y, z, 70, [pick(['#ff4f6d', '#ffd23f', '#5fc3ff', '#b98cff', '#7dff9a']), '#ffffff'], 8);
      Snd.tone(rand(600, 1200), 0.3, 'triangle', 0.08, 200);
    }, k * 260);
  } else if (t === 'spider') webShot();
  else if (t === 'speed') {
    if (P.mode !== 'walk') return;
    P.spinT = 1.4; Snd.tone(300, 0.9, 'sawtooth', 0.07, 1200); say(P, '회오리~ 🌀', 1.4);
    if (typeof gameSpin === 'function') gameSpin();
  } else if (t === 'ice') {
    if (P.mode !== 'walk') return;
    const x = P.pos.x + Math.sin(P.heading) * 2.2, z = P.pos.z + Math.cos(P.heading) * 2.2, y = groundAt(x, z, P.pos.y + 1);
    const sb = new Batch(), W = C('#ffffff');
    sb.add(G.ball, M(0, 0.55, 0, 1.2, 1.1, 1.2), W); sb.add(G.ball, M(0, 1.4, 0, 0.85, 0.8, 0.85), W); sb.add(G.ball, M(0, 2.05, 0, 0.6, 0.58, 0.6), W);
    for (const s of [-0.11, 0.11]) sb.add(G.ball, M(s, 2.12, 0.27, 0.07, 0.07, 0.05), C('#1b1f2a'));
    sb.add(G.cone, M(0, 2.02, 0.4, 0.09, 0.32, 0.09, 0, Math.PI / 2), C('#ff8a3d')); sb.add(G.cyl, M(0, 1.75, 0, 0.72, 0.13, 0.72), C(pick(['#e8384f', '#3d9bff', '#34c759'])));
    const sm = new THREE.Mesh(sb.build(), solidMat); sm.position.set(x, y, z); sm.rotation.y = P.heading + Math.PI; sm.scale.setScalar(0.01); scene.add(sm);
    ICE.men.push({ m: sm, t: 0 }); if (ICE.men.length > 6) { const o = ICE.men.shift(); scene.remove(o.m); o.m.geometry.dispose(); }
    Snd.pop(); PS.burst(x, y + 1, z, 30, ['#ffffff', '#bfefff'], 3); say(P, '눈사람 뿅! ⛄', 1.4);
  } else if (t === 'mole') moleDig();
  else if (t === 'spring') {
    if (P.mode !== 'walk' || !P.onGround) return;
    P.vel.y = 22; P.onGround = false; Snd.boing(); Snd.tone(180, 0.5, 'triangle', 0.1, 900);
    PS.burst(P.pos.x, P.pos.y + 0.1, P.pos.z, 30, ['#ffd23f', '#ff8a3d', '#ffffff'], 4); say(P, '띠요오옹~! 🌀', 1.4);
  } else if (t === 'cloud') cloudMake();
  else if (t === 'water') waterBlast();
  else if (t === 'bubble') {
    if (P.mode !== 'walk' || typeof bbMake !== 'function') return;
    HERO_FX.bb = (HERO_FX.bb | 0) + 1;
    if (HERO_FX.bb % 4 === 0 && P.onGround && !INT.active) { bbRide(); return; }
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, b = bbMake(P.pos.x + Math.cos(a) * 1.2, P.pos.y + rand(0.6, 2), P.pos.z + Math.sin(a) * 1.2, rand(0.18, 0.6)); b.vx = Math.cos(a) * rand(1, 2.4); b.vz = Math.sin(a) * rand(1, 2.4); }
    Snd.tone(320, 0.5, 'sine', 0.05, 640); P.cheerT = 0.8; say(P, HERO_FX.bb % 4 === 3 ? '한 번 더 누르면 큰 방울 타기! 🫧' : '보글보글~ 🫧', 1.4);
  } else if (t === 'ghost') {
    P.popT = 1.2; Snd.pop(); PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 40, ['#ffffff', '#d6ccff', '#ffd23f'], 4); say(P, '짠! 여기 있지롱 ✨', 1.6);
    if (world && !SPACE.mode && !INT.active) for (const ped of world.peds) if (ped.pos.distanceTo(P.pos) < 10) say(ped, pick(['깜짝이야! 😲', '어디서 나타났지? 👀', '유령이다~ 👻']), 2);
  }
}
// 거미줄: 앞에 있는 건물 지붕으로 슝 날아가요. 없으면 하늘로 높이 점프!
function webShot() {
  if (P.mode !== 'walk' || INT.active) return;
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
  let best = null, bd = 1e9;
  for (const c of curCols()) {
    if (c.off || c.h < P.pos.y + 2.5 || c.h > P.pos.y + 60) continue;
    const qx = clamp(P.pos.x, c.x0, c.x1), qz = clamp(P.pos.z, c.z0, c.z1), dx = qx - P.pos.x, dz = qz - P.pos.z, d = Math.hypot(dx, dz);
    if (d > 38 || d < 0.3) continue;
    if ((dx * fx + dz * fz) / d < 0.55) continue;
    if (d < bd) { bd = d; best = { c, qx, qz }; }
  }
  if (!HERO_FX.web) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    HERO_FX.web = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#ffffff' })); HERO_FX.web.frustumCulled = false; scene.add(HERO_FX.web);
  }
  Snd.tone(1400, 0.25, 'sawtooth', 0.06, 300);
  if (best) {
    const { c } = best, cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2;
    // 지붕 가장자리에서 조금 안쪽에 내려요
    const tx = best.qx + clamp(cx - best.qx, -1.2, 1.2), tz = best.qz + clamp(cz - best.qz, -1.2, 1.2);
    const to = new THREE.Vector3(tx, c.h, tz), d = to.distanceTo(P.pos);
    P.zip = { from: P.pos.clone(), to, t: 0, dur: clamp(d / 24, 0.4, 1.6), anchor: new THREE.Vector3(best.qx, c.h + 0.3, best.qz) };
    P.mode = 'zip'; P.heading = Math.atan2(to.x - P.pos.x, to.z - P.pos.z);
    say(P, '거미줄 발사! 🕸️', 1.2);
  } else {
    P.vel.y = 13; P.vel.x += fx * 6; P.vel.z += fz * 6; P.onGround = false; P.climb = 0;
    P.zip = { sky: 0.6, anchor: new THREE.Vector3(P.pos.x + fx * 6, P.pos.y + 25, P.pos.z + fz * 6) };
    say(P, '슝~ 🕸️', 1);
  }
  uiKey = '';
}
const _hand = new THREE.Vector3();
function heroTick(dt) {
  // 크기가 부드럽게 바뀌어요
  if (Math.abs(P.scale - P.scaleT) > 0.001) { P.scale = damp(P.scale, P.scaleT, 4.5, dt); if (Math.abs(P.scale - P.scaleT) < 0.003) P.scale = P.scaleT; }
  if (P.person) P.person.g.scale.setScalar(P.scale);
  const near = P.scale < 0.5 ? 0.02 : 0.15;
  if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
  // 거인이 땅에 닿으면 쿵!
  if (P.mode === 'walk' && P.onGround && !P.wasGround && P.scale > 2) { P.shake = 0.35; Snd.bump(); PS.burst(P.pos.x, P.pos.y + 0.2, P.pos.z, 30, ['#d8c7ad', '#ffffff'], 6); }
  P.wasGround = P.onGround;
  P.shake = Math.max(0, P.shake - dt);
  // 벽 타기
  if (P.climb > 0) {
    P.climb -= dt;
    const p = P.person, s = Math.sin(time * 10);
    p.armL.rotation.set(-2.6 + s * 0.4, 0, 0.2); p.armR.rotation.set(-2.6 - s * 0.4, 0, -0.2);
    p.legL.rotation.x = -0.6 + s * 0.4; p.legR.rotation.x = -0.6 - s * 0.4;
  }
  // 거미줄 타고 날아가기
  const web = HERO_FX.web;
  if (P.zip && P.mode === 'zip') {
    const z = P.zip; z.t += dt;
    const k = Math.min(1, z.t / z.dur), e = k * k * (3 - 2 * k);
    P.pos.lerpVectors(z.from, z.to, e); P.pos.y += Math.sin(k * Math.PI) * 2.5;
    pose(P.person, 'fly', 1, time); P.person.armR.rotation.set(-2.9, 0, 0);
    P.person.g.position.copy(P.pos); P.person.g.rotation.y = P.heading;
    if (k >= 1) { P.mode = 'walk'; P.zip = null; P.vel.set(0, 0, 0); P.onGround = true; Snd.land(); say(P, '도착! 🕷️', 1.2); uiKey = ''; }
  } else if (P.zip && P.zip.sky !== undefined) {
    P.zip.sky -= dt; if (P.zip.sky <= 0) P.zip = null;
  }
  if (web) {
    web.visible = !!P.zip;
    if (P.zip) {
      P.person.handR.getWorldPosition(_hand);
      const a = web.geometry.attributes.position;
      a.setXYZ(0, _hand.x, _hand.y, _hand.z); a.setXYZ(1, P.zip.anchor.x, P.zip.anchor.y, P.zip.anchor.z); a.needsUpdate = true;
    }
  }
  // 쌩쌩맨: 번개 꼬리 / 회오리
  if (P.hero && heroType() === 'speed' && P.mode === 'walk' && P.moving > 0.4 && Math.random() < 0.9) PS.emit(P.pos.x + rand(-0.3, 0.3), P.pos.y + rand(0.3, 1.4), P.pos.z + rand(-0.3, 0.3), 0, 0, 0, 0.35, pick(['#ffd23f', '#fff3b0', '#7fd4ff']));
  if (P.spinT > 0) { P.spinT -= dt; P.person.g.rotation.y = P.heading + (1.4 - P.spinT) * 25; for (let i = 0; i < 4; i++) { const a = Math.random() * 6.3, r = 1 + Math.random() * 2; PS.emit(P.pos.x + Math.cos(a) * r, P.pos.y + Math.random() * 3, P.pos.z + Math.sin(a) * r, -Math.sin(a) * 6, 2, Math.cos(a) * 6, 0.5, pick(['#dff6ff', '#ffffff', '#ffd23f'])); } }
  // 얼음맨: 발밑 얼음길, 만든 눈사람이 쑥 커져요
  if (heroIce() && P.mode === 'walk' && P.onGround && P.moving > 0.1) iceTrail();
  for (const tl of ICE.tiles) if (tl.me.visible) { tl.t -= dt; if (tl.t < 1.5) tl.me.material.opacity = Math.max(0, tl.t / 1.5 * 0.9); if (tl.t <= 0) tl.me.visible = false; }
  for (const s of ICE.men) if (s.t < 1) { s.t = Math.min(1, s.t + dt * 2.5); s.m.scale.setScalar(Math.sin(s.t * Math.PI / 2) * (1 + Math.sin(s.t * Math.PI) * 0.15)); }
  if (P.popT > 0) { P.popT -= dt; if (P.person) P.person.g.traverse(o => { if (o.isMesh && o.material.transparent) o.material.opacity = P.popT > 0 ? 1 : 0.22; }); }
  // 로봇맨이 날 때 발에서 불꽃
  if (P.mode === 'fly' && P.hero && heroType() === 'iron' && P.person) {
    for (const l of [P.person.legL, P.person.legR]) {
      l.getWorldPosition(_hand); _hand.y -= 0.5 * P.scale;
      if (Math.random() < 0.8) PS.emit(_hand.x, _hand.y, _hand.z, rand(-0.3, 0.3), rand(-3, -1.5), rand(-0.3, 0.3), 0.3, pick(['#ff8a2e', '#ffd23f', '#7fe8ff']));
    }
  }
}
function heroCamFx() {
  if (P.shake > 0) camera.position.add(new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(P.shake * 0.5));
}

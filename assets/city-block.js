'use strict';
// ===== 꼬마 시티 탐험 (블록 짓기): 색깔 블록을 쌓아 집, 성, 다리, 미로를 만들어요 =====
// 블록은 1m 크기. 지도마다 저장돼요. 친구랑 연결되면 같이 쌓은 블록이 서로 보여요.
const BLK_COLORS = ['#e8384f', '#ff8a3d', '#ffd23f', '#34c759', '#3d9bff', '#a66bff', '#ff8fc8', '#ffffff', '#8a5a33', '#2d3436'];
const BLK = { on: false, color: 4, cols: new Map(), mesh: null, ghost: null, worldRef: null, dirty: false, saveT: 0, max: 3000, tgt: null };
const bkKey = (x, z) => x + '|' + z;
function blkLoad() {
  BLK.worldRef = world; BLK.cols = new Map();
  save.blocks = save.blocks || {};
  for (const c of save.blocks[world.key] || []) if (Array.isArray(c) && c.length === 4) BLK.cols.set(bkKey(c[0], c[1]), { x: c[0], z: c[1], base: c[2], list: c[3].slice(0, 16) });
  blkRebuild(false);
}
function blkSaveSoon() { BLK.dirty = true; BLK.saveT = 1; }
function blkSave() {
  if (!world) return;
  save.blocks = save.blocks || {};
  save.blocks[world.key] = [...BLK.cols.values()].filter(c => c.list.length).map(c => [c.x, c.z, c.base, c.list]);
  store(); BLK.dirty = false;
}
function blkRebuild(save_) {
  if (!world) return;
  if (!BLK.mesh || BLK.mesh.parent !== world.group) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const m = new THREE.MeshStandardMaterial({ roughness: 0.6 });
    BLK.mesh = new THREE.InstancedMesh(geo, m, BLK.max); BLK.mesh.castShadow = true; BLK.mesh.receiveShadow = true;
    BLK.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BLK.max * 3), 3);
    world.group.add(BLK.mesh);
  }
  // 부딪히기·올라서기용 상자도 다시 만들어요
  world.cols = world.cols.filter(c => !c.blk); world.roofs = world.roofs.filter(c => !c.blk);
  const mtx = new THREE.Matrix4(), col = new THREE.Color();
  let n = 0;
  for (const c of BLK.cols.values()) {
    c.list.forEach((ci, k) => {
      if (n >= BLK.max) return;
      mtx.makeTranslation(c.x + 0.5, c.base + k + 0.5, c.z + 0.5); BLK.mesh.setMatrixAt(n, mtx);
      BLK.mesh.setColorAt(n, col.set(BLK_COLORS[ci] || '#ffffff')); n++;
    });
    if (c.list.length) {
      const top = c.base + c.list.length;
      world.cols.push({ x0: c.x, x1: c.x + 1, z0: c.z, z1: c.z + 1, h: top, blk: true });
      world.roofs.push({ x0: c.x - 0.02, x1: c.x + 1.02, z0: c.z - 0.02, z1: c.z + 1.02, roofY: top, blk: true });
    }
  }
  BLK.mesh.count = n; BLK.mesh.instanceMatrix.needsUpdate = true; BLK.mesh.instanceColor.needsUpdate = true;
  BLK.mesh.computeBoundingSphere && (BLK.mesh.boundingSphere = null);
  if (save_) blkSaveSoon();
}
const blkHere = () => playing && world && !SPACE.mode && !INT.active;
function blkToggle() {
  if (!BLK.on && !blkHere()) { toast('🧱 블록 짓기는 마을 밖에서 할 수 있어요!'); return; }
  BLK.on = !BLK.on;
  $('buildBar').classList.toggle('hidden', !BLK.on);
  if (BLK.on) { toast('🧱 만들기 시작! 앞에 보이는 칸에 ➕ 쌓기, ➖ 빼기. 점프로 올라갈 수 있어요'); if (P.hero && !isFlyHero(heroType())) heroAltToggle(heroType()); }
  else { if (BLK.dirty) blkSave(); }
  Snd.click(); uiKey = '';
}
// 내 앞 칸 (블록 위에 있으면 그 위에 쌓아요)
function blkTarget() {
  const h = cam.yaw + Math.PI;
  const fx = P.pos.x + Math.sin(h) * 1.6, fz = P.pos.z + Math.cos(h) * 1.6;
  const x = Math.floor(fx), z = Math.floor(fz), c = BLK.cols.get(bkKey(x, z));
  let base;
  if (c && c.list.length) base = c.base;
  else {
    base = world.blocks && blockAt(x + 0.5, z + 0.5) ? blockAt(x + 0.5, z + 0.5).top : 0;
    if (world.seaZ !== undefined && z + 0.5 > world.seaZ) base = SWIM_Y + 0.35;
  }
  const n = c ? c.list.length : 0, y = base + n;
  let ok = n < 16 && !world.cols.some(c => !c.blk && !c.off && x + 0.5 > c.x0 && x + 0.5 < c.x1 && z + 0.5 > c.z0 && z + 0.5 < c.z1 && base + 0.3 < c.h && base + 0.3 > (c.y0 === undefined ? -1e9 : c.y0));
  // 내 몸이 들어가는 칸에는 못 쌓아요
  if (Math.abs(P.pos.x - (x + 0.5)) < 0.8 && Math.abs(P.pos.z - (z + 0.5)) < 0.8 && P.pos.y < y + 1 && P.pos.y + 1.6 > y) ok = false;
  for (const v of world.vehicles) if (distToVehicle(x + 0.5, z + 0.5, v) < 0.6) ok = false;
  return { x, z, base, n, y, ok, c };
}
function blkAdd(remote) {
  const t = remote || blkTarget();
  if (!remote && !t.ok) { Snd.bump(); say(P, '여기는 못 쌓아요 🙅', 1); return; }
  let c = BLK.cols.get(bkKey(t.x, t.z));
  if (!c) { c = { x: t.x, z: t.z, base: t.base, list: [] }; BLK.cols.set(bkKey(t.x, t.z), c); }
  if (c.list.length >= 16) return;
  const ci = remote ? remote.c : BLK.color;
  c.list.push(ci);
  blkRebuild(true);
  if (!remote) {
    Snd.tone(400 + c.list.length * 40, 0.08, 'square', 0.08);
    PS.burst(t.x + 0.5, c.base + c.list.length, t.z + 0.5, 6, [BLK_COLORS[ci], '#ffffff'], 1.5);
    if (typeof netSend === 'function') netSend({ t: 'bk', id: NET.myId, key: world.key, op: 'add', x: t.x, z: t.z, base: c.base, c: ci });
  }
}
function blkDel(remote) {
  const t = remote || blkTarget(), c = BLK.cols.get(bkKey(t.x, t.z));
  if (!c || !c.list.length) { if (!remote) { Snd.bump(); say(P, '여기엔 블록이 없어요', 1); } return; }
  const ci = c.list.pop();
  if (!c.list.length) BLK.cols.delete(bkKey(t.x, t.z));
  blkRebuild(true);
  if (!remote) {
    Snd.tone(300, 0.1, 'triangle', 0.08, 150);
    PS.burst(t.x + 0.5, c.base + c.list.length + 0.5, t.z + 0.5, 10, [BLK_COLORS[ci]], 2);
    if (typeof netSend === 'function') netSend({ t: 'bk', id: NET.myId, key: world.key, op: 'del', x: t.x, z: t.z });
  }
}
function blkNet(d) {
  if (!world || d.key !== world.key) return;
  if (d.t === 'bk') { if (d.op === 'add') blkAdd({ x: d.x | 0, z: d.z | 0, base: +d.base || 0, c: clamp(d.c | 0, 0, BLK_COLORS.length - 1) }); else blkDel({ x: d.x | 0, z: d.z | 0 }); }
  else if (d.t === 'bkall' && Array.isArray(d.cols)) {
    // 친구가 만든 것과 합쳐요 (내 칸에 없는 것만)
    let added = 0;
    for (const c of d.cols.slice(0, 1500)) if (Array.isArray(c) && c.length === 4 && !BLK.cols.has(bkKey(c[0], c[1]))) { BLK.cols.set(bkKey(c[0] | 0, c[1] | 0), { x: c[0] | 0, z: c[1] | 0, base: +c[2] || 0, list: (c[3] || []).slice(0, 16).map(v => clamp(v | 0, 0, BLK_COLORS.length - 1)) }); added++; }
    if (added) { blkRebuild(true); toast(`🧱 친구가 만든 블록 ${added}줄이 보여요!`); }
  }
}
function blkSendAll() { if (typeof netSend === 'function' && world && BLK.cols.size) netSend({ t: 'bkall', id: NET.myId, key: world.key, cols: [...BLK.cols.values()].map(c => [c.x, c.z, c.base, c.list]) }); }
function blkTick(dt) {
  if (!world) return;
  if (BLK.worldRef !== world) blkLoad();
  if (BLK.dirty) { BLK.saveT -= dt; if (BLK.saveT <= 0) blkSave(); }
  if (BLK.on && !blkHere()) { BLK.on = false; $('buildBar').classList.add('hidden'); }
  const chip = $('buildChip');
  if (chip) { chip.classList.toggle('hidden', !playing || !blkHere()); chip.textContent = BLK.on ? '🧱 만들기 끝' : '🧱 만들기'; chip.classList.toggle('lit', BLK.on); }
  // 놓일 자리 미리 보기
  if (!BLK.ghost) {
    BLK.ghost = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.02, 1.02), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, depthWrite: false }));
    const edge = new THREE.LineSegments(new THREE.EdgesGeometry(BLK.ghost.geometry), new THREE.LineBasicMaterial({ color: '#ffffff' })); BLK.ghost.add(edge);
    scene.add(BLK.ghost);
  }
  BLK.ghost.visible = BLK.on && P.mode === 'walk';
  if (BLK.ghost.visible) {
    const t = BLK.tgt = blkTarget();
    BLK.ghost.position.set(t.x + 0.5, t.y + 0.5, t.z + 0.5);
    BLK.ghost.material.color.set(t.ok ? BLK_COLORS[BLK.color] : '#ff3030');
    BLK.ghost.material.opacity = 0.35 + Math.sin(time * 6) * 0.12;
  }
}
// 만들기 막대 (색깔, 쌓기, 빼기)
(() => {
  const bar = document.createElement('div'); bar.id = 'buildBar'; bar.className = 'hidden';
  bar.style.cssText = 'position:fixed;left:50%;bottom:8px;transform:translateX(-50%);display:flex;gap:6px;align-items:center;padding:6px 10px;border-radius:999px;background:rgba(20,20,40,.55);backdrop-filter:blur(6px);z-index:30;pointer-events:auto';
  BLK_COLORS.forEach((c, i) => {
    const b = document.createElement('button'); b.style.cssText = `width:min(7vh,30px);height:min(7vh,30px);border-radius:50%;border:3px solid ${i === BLK.color ? '#fff' : 'transparent'};background:${c};padding:0`;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); BLK.color = i; [...bar.querySelectorAll('.bc')].forEach((q, k) => { q.style.borderColor = k === i ? '#fff' : 'transparent'; }); Snd.click(); });
    b.className = 'bc'; bar.appendChild(b);
  });
  for (const [lb, fn] of [['➕ 쌓기', () => blkAdd()], ['➖ 빼기', () => blkDel()]]) {
    const b = document.createElement('button'); b.textContent = lb;
    b.style.cssText = 'white-space:nowrap;height:min(10vh,44px);padding:0 14px;border-radius:999px;border:2px solid #fff;background:linear-gradient(145deg,#7c5cff,#ff6fae);color:#fff;font-weight:900;font-size:min(4.2vh,18px)';
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Snd.init(); fn(); });
    bar.appendChild(b);
  }
  document.body.appendChild(bar);
})();

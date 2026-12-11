'use strict';
// ===== 꼬마 시티 탐험 (롤러코스터): 레일을 이어 붙여 나만의 롤러코스터를 만들고 타요 =====
const CO_PIECES = {
  S: { icon: '➡️', name: '쭉 직진' }, L: { icon: '↩️', name: '왼쪽으로' }, R: { icon: '↪️', name: '오른쪽으로' },
  U: { icon: '⬆️', name: '오르막' }, D: { icon: '⬇️', name: '내리막' }, O: { icon: '🔄', name: '빙글 고리' }, W: { icon: '💦', name: '물 첨벙' },
};
const CO = { world: null, st: null, pieces: '', path: [], mesh: null, cart: null, ride: null, sign: null };
function coStation() {
  if (!world) return null;
  // 마을 북쪽 바깥 풀밭에 놀이공원 자리를 만들어요
  const x = world.size * 0.5 - 12, z = -world.RW / 2 - 22;
  return { x, z, y: 3, h: 0 };
}
function coLoad() {
  CO.world = world; CO.st = coStation();
  save.coaster = save.coaster || {};
  CO.pieces = String(save.coaster[world.key] || 'SSUDLSRDOW').replace(/[^SLRUDOW]/g, '').slice(0, 30);
  const b = new Batch(), st = CO.st;
  b.add(G.box, M(st.x - 4, 1.5, st.z, 10, 3, 5), C('#ffd1e8'));
  for (let k = 0; k < 4; k++) b.add(G.box, M(st.x - 8.5 + k * 0.8, 0.4 + k * 0.7, st.z + 3.4, 0.8, 0.8 + k * 1.4, 1.6), C('#c9cfda'));
  for (const s of [-1, 1]) b.add(G.cyl, M(st.x - 4 + s * 4.5, 4.5, st.z - 2.2, 0.2, 3, 0.2), C('#e8384f'));
  b.add(G.pyr, M(st.x - 4, 6.5, st.z, 11, 1.6, 6), C('#e8384f'));
  const m = new THREE.Mesh(b.build(), solidMat); m.castShadow = true; m.receiveShadow = true; world.group.add(m);
  world.cols.push({ x0: st.x - 9, x1: st.x + 1, z0: st.z - 2.5, z1: st.z + 2.5, h: 3 });
  world.roofs.push({ x0: st.x - 9, x1: st.x + 1, z0: st.z - 2.5, z1: st.z + 2.5, roofY: 3 });
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.6), signMat('🎢 롤러코스터', '#ff6fae', '#ffffff')); sg.position.set(st.x - 4, 5.2, st.z + 2.6); world.group.add(sg);
  coBuild();
}
// 조각을 이어 길을 만들어요 (0.25m마다 위치, 앞 방향, 위 방향)
function coPath(pieces) {
  const pts = [], st = CO.st;
  let pos = new THREE.Vector3(st.x, st.y + 0.3, st.z), h = Math.PI / 2;
  const fwd = () => new THREE.Vector3(Math.sin(h), 0, Math.cos(h));
  const push = (p, up) => pts.push({ p: p.clone(), up: up ? up.clone() : new THREE.Vector3(0, 1, 0) });
  push(pos);
  for (const c of pieces) {
    const f = fwd(), side = new THREE.Vector3(f.z, 0, -f.x);
    if (c === 'S' || c === 'U' || c === 'D' || c === 'W') {
      const L = c === 'W' ? 10 : 8, y0 = pos.y;
      const dy = c === 'U' ? 4 : c === 'D' ? -Math.min(4, y0 - 1) : c === 'W' ? 0.7 - y0 : 0;
      for (let i = 1; i <= L * 4; i++) { const t = i / (L * 4), e = c === 'S' ? 0 : (1 - Math.cos(t * Math.PI)) / 2; const p = pos.clone().addScaledVector(f, t * L); p.y = y0 + dy * (c === 'W' ? Math.min(1, t * 2.2) : e); push(p); if (c === 'W') pts[pts.length - 1].water = t > 0.45; }
      pos = pts[pts.length - 1].p.clone();
    } else if (c === 'L' || c === 'R') {
      const s = c === 'L' ? 1 : -1, R = 6, center = pos.clone().addScaledVector(side, -s * -R);
      const c0 = pos.clone().sub(center);
      for (let i = 1; i <= 24; i++) { const a = s * (i / 24) * Math.PI / 2; const p = center.clone().add(c0.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), a)); push(p); }
      h += s * Math.PI / 2; pos = pts[pts.length - 1].p.clone();
    } else if (c === 'O') {
      const R = 4, base = pos.clone();
      for (let i = 1; i <= 64; i++) {
        const a = i / 64 * Math.PI * 2;
        const p = base.clone().addScaledVector(f, Math.sin(a) * R + i / 64 * 3).addScaledVector(side, i / 64 * 1.6); p.y = base.y + R - Math.cos(a) * R;
        const up = new THREE.Vector3(0, Math.cos(a), 0).addScaledVector(f, -Math.sin(a));
        push(p, up);
      }
      pos = pts[pts.length - 1].p.clone();
    }
  }
  return pts;
}
function coBuild() {
  if (CO.mesh) { world.group.remove(CO.mesh); CO.mesh.geometry.dispose(); }
  CO.path = coPath(CO.pieces);
  const b = new Batch(), rail = C('#e8384f'), tie = C('#5b3a29'), post = C('#ffffff');
  const P0 = CO.path;
  for (let i = 1; i < P0.length; i++) {
    const a = P0[i - 1], c = P0[i], d = c.p.clone().sub(a.p), len = d.length(); if (len < 1e-4) continue;
    const mid = a.p.clone().add(c.p).multiplyScalar(0.5), f = d.normalize(), side = new THREE.Vector3().crossVectors(f, c.up).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), f);
    const upL = new THREE.Vector3(0, 1, 0).applyQuaternion(q), roll = Math.atan2(side.dot(upL), c.up.dot(upL));
    const rq = q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -roll));
    for (const s of [-0.5, 0.5]) { const m4 = new THREE.Matrix4().compose(mid.clone().addScaledVector(side, s), rq, new THREE.Vector3(0.12, 0.12, len + 0.02)); b.add(G.box, m4, rail); }
    if (i % 4 === 0) { const m4 = new THREE.Matrix4().compose(mid.clone().addScaledVector(c.up, -0.08), rq, new THREE.Vector3(1.3, 0.08, 0.2)); b.add(G.box, m4, tie); }
    if (i % 16 === 0 && c.up.y > 0.5) { const gy = groundAt(mid.x, mid.z); if (mid.y - gy > 1) b.add(G.cyl, M(mid.x, (mid.y + gy) / 2 - 0.1, mid.z, 0.22, mid.y - gy - 0.2, 0.22), post); }
    if (c.water && i % 6 === 0) b.add(G.cyl, M(mid.x, 0.05, mid.z, 4, 0.1, 4), C('#4fc3f7'));
  }
  const end = P0[P0.length - 1].p; b.add(G.box, M(end.x, end.y - 0.3, end.z, 2, 0.3, 2), C('#ffd23f'));
  CO.mesh = new THREE.Mesh(b.build(), solidMat); CO.mesh.castShadow = true; world.group.add(CO.mesh);
  if (!CO.cart) {
    const cb = new Batch();
    cb.add(G.box, M(0, 0.35, 0, 1.3, 0.5, 2.0), C('#3d9bff')); cb.add(G.box, M(0, 0.75, -0.9, 1.3, 0.5, 0.2), C('#3d9bff'));
    cb.add(G.box, M(0, 0.62, 0.95, 1.3, 0.25, 0.1), C('#ffd23f'));
    for (const [x, z] of [[0.55, 0.7], [-0.55, 0.7], [0.55, -0.7], [-0.55, -0.7]]) cb.add(G.cyl, M(x, 0.08, z, 0.3, 0.12, 0.3, 0, 0, Math.PI / 2), C('#2d3436'));
    CO.cart = new THREE.Mesh(cb.build(), solidMat); CO.cart.castShadow = true;
  }
  world.group.add(CO.cart); coPlaceCart(0);
}
function coPlaceCart(i) {
  const P0 = CO.path, a = P0[Math.min(i | 0, P0.length - 1)], b = P0[Math.min((i | 0) + 1, P0.length - 1)];
  const f = b.p.clone().sub(a.p); if (f.lengthSq() < 1e-6) f.set(1, 0, 0); f.normalize();
  CO.cart.position.copy(a.p);
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), f, a.up); m.multiply(new THREE.Matrix4().makeRotationY(Math.PI));
  CO.cart.quaternion.setFromRotationMatrix(m);
}
function coMenu() {
  const n = CO.pieces.length;
  sheet(`🎢 나만의 롤러코스터 (조각 ${n}/30)`, [
    { icon: '🎢', label: '타기!', sub: '꽉 잡아요~', fn: () => coRide(true) },
    { icon: '➕', label: '조각 붙이기', sub: '직진, 커브, 오르막, 고리…', fn: () => setTimeout(coAddMenu, 60) },
    { icon: '↩️', label: '마지막 조각 빼기', sub: '', fn: () => coSet(CO.pieces.slice(0, -1), true) },
    { icon: '🗑️', label: '처음부터 다시 만들기', sub: '', fn: () => coSet('S', true) },
  ]);
}
function coAddMenu() {
  if (CO.pieces.length >= 30) { toast('레일이 너무 길어요! 30개까지예요'); return; }
  sheet('➕ 어떤 조각을 붙일까요?', Object.entries(CO_PIECES).map(([k, p]) => ({ icon: p.icon, label: p.name, sub: '', fn: () => { coSet(CO.pieces + k, true); Snd.pop(); setTimeout(coAddMenu, 250); } })));
}
function coSet(pieces, mine) {
  CO.pieces = String(pieces).replace(/[^SLRUDOW]/g, '').slice(0, 30) || 'S';
  save.coaster = save.coaster || {}; save.coaster[world.key] = CO.pieces; store();
  coBuild();
  if (mine && typeof netSend === 'function') netSend({ t: 'cs', id: NET.myId, key: world.key, pieces: CO.pieces });
}
function coRide(mine) {
  if (CO.ride || P.mode !== 'walk') return;
  if (P.hero) { setSuit(false); heroReset(); }
  CO.ride = { i: 0, v: 5, back: P.pos.clone(), scream: 0 };
  P.mode = 'coaster'; cam.tDist = 6; cam.pitch = 0.25; cam.lastDrag = -99;
  Snd.tone(440, 0.2, 'square', 0.08); Snd.tone(660, 0.2, 'square', 0.08, 0, 0.25); toast('🎢 출발~! 꽉 잡아요!');
  if (mine && typeof netSend === 'function') netSend({ t: 'cr', id: NET.myId, key: world.key });
  uiKey = '';
}
function coNet(d, pr) {
  if (!world || d.key !== world.key) return;
  if (d.t === 'cs') { coSet(d.pieces, false); if (pr) toast(`🎢 ${pr.name}(이)가 롤러코스터를 바꿨어요!`); }
  else if (d.t === 'cr' && pr && P.mode === 'walk' && CO.st && Math.hypot(P.pos.x - CO.st.x + 4, P.pos.z - CO.st.z) < 25)
    sheet(`🎢 ${pr.name}(이)가 롤러코스터를 타요! 같이 탈까요?`, [{ icon: '🎢', label: '같이 타기!', sub: '', fn: () => coRide(false) }, { icon: '🙅', label: '안 탈래요', sub: '', fn: () => {} }]);
}
function coInteract() {
  if (!CO.st || P.mode !== 'walk' || SPACE.mode || INT.active) return null;
  return Math.hypot(P.pos.x - (CO.st.x - 4), P.pos.z - CO.st.z) < 6.5 ? { type: 'coaster', icon: '🎢', label: '롤러코스터 만들기·타기' } : null;
}
function coTick(dt) {
  if (!world) return;
  if (CO.world !== world) coLoad();
  const R = CO.ride;
  if (!R) return;
  if (P.mode !== 'coaster') { CO.ride = null; coPlaceCart(0); return; }
  const P0 = CO.path, i0 = R.i | 0, a = P0[Math.min(i0, P0.length - 1)], b = P0[Math.min(i0 + 1, P0.length - 1)];
  // 높은 곳에서 내려가면 빨라지고, 올라가면 느려져요 (그래도 멈추지는 않아요)
  const dy = b.p.y - a.p.y;
  R.v = clamp(Math.sqrt(Math.max(9, R.v * R.v - 2 * 9.8 * dy)), 3, 22);
  R.i += R.v * dt / 0.25;
  if (R.i >= P0.length - 1) {
    P.mode = 'walk'; CO.ride = null; coPlaceCart(0); P.person.g.rotation.set(0, 0, 0);
    const e = P0[P0.length - 1].p; P.pos.set(e.x + 1.5, groundAt(e.x + 1.5, e.z), e.z); P.vel.set(0, 0, 0); P.onGround = true;
    Snd.fanfare(); say(P, pick(['또 탈래! 🎢', '우와 재밌다! 😆', '심장이 쿵쾅쿵쾅! 💓']), 2); cam.tDist = 8; uiKey = '';
    return;
  }
  coPlaceCart(R.i);
  const up = a.up, p = P.person;
  P.pos.copy(CO.cart.position).addScaledVector(up, 0.35);
  p.g.position.copy(P.pos); p.g.quaternion.copy(CO.cart.quaternion);
  pose(p, 'sit', 1, time);
  const fast = R.v > 11; p.armL.rotation.z = fast ? 2.6 : 0.6; p.armR.rotation.z = fast ? -2.6 : -0.6;
  const f = b.p.clone().sub(a.p); P.heading = Math.atan2(f.x, f.z);
  cam.yaw = angDamp(cam.yaw, P.heading + Math.PI, 3, dt);
  R.scream -= dt;
  if (fast && R.scream <= 0) { R.scream = 2.5; say(P, pick(['꺄아~! 😆', '우와아아~!', '슝~~!']), 1.2); Snd.tone(900, 0.3, 'triangle', 0.06, 1400); }
  if (a.water && Math.random() < 0.6) PS.burst(P.pos.x, 0.5, P.pos.z, 6, ['#bfe8ff', '#ffffff'], 4);
  if (a.water && !R.splashed) { R.splashed = true; Snd.water(); say(P, '첨벙~! 💦', 1.2); }
  Snd.windLevel(clamp(R.v / 22, 0, 0.8));
}

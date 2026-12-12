'use strict';
// ===== 꼬마 시티 탐험 (큰 지도): 작은 지도를 누르면 크게! 손가락으로 끌어서 움직이고 ➕➖로 확대 =====
const BM = { cx: 0, cz: 0, span: 150, drag: null, open: false };
(() => {
  const box = document.createElement('div'); box.id = 'bigmap';
  box.style.cssText = 'position:fixed;inset:0;z-index:55;display:none;align-items:center;justify-content:center;gap:2vw;background:rgba(10,10,40,.6)';
  const cv = document.createElement('canvas'); cv.width = 900; cv.height = 900;
  cv.style.cssText = 'height:min(94vh,80vw);aspect-ratio:1;border-radius:24px;border:4px solid #fff;box-shadow:0 10px 40px rgba(0,0,0,.4);touch-action:none';
  const side = document.createElement('div'); side.style.cssText = 'display:flex;flex-direction:column;gap:1.4vh';
  const mk = (t, fn) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'white-space:nowrap;min-width:min(16vh,70px);padding:1.4vh 12px;border-radius:999px;border:2px solid #fff;background:rgba(255,255,255,.2);color:#fff;font-weight:900;font-size:min(4.6vh,19px)'; b.addEventListener('click', e => { e.stopPropagation(); Snd.click(); fn(); }); return b; };
  side.append(
    mk('➕ 크게', () => { BM.span = Math.max(50, BM.span / 1.5); bigMapDraw(); }),
    mk('➖ 작게', () => { BM.span = Math.min(world ? (world.max - world.min) * 1.1 : 400, BM.span * 1.5); if (world && BM.span >= world.size * 0.9) { BM.cx = world.size / 2; BM.cz = world.size / 2; } bigMapDraw(); }),
    mk('📍 나', () => { BM.cx = P.pos.x; BM.cz = P.pos.z; bigMapDraw(); }),
    mk('✖ 닫기', bigMapClose));
  box.append(cv, side); document.body.appendChild(box);
  box.addEventListener('click', e => { if (e.target === box) bigMapClose(); });
  cv.addEventListener('pointerdown', e => { BM.drag = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
  cv.addEventListener('pointermove', e => { if (!BM.drag) return; const k = BM.span / cv.clientWidth; BM.cx -= (e.clientX - BM.drag.x) * k; BM.cz -= (e.clientY - BM.drag.y) * k; BM.drag = { x: e.clientX, y: e.clientY }; bigMapDraw(); });
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { BM.drag = null; }));
  cv.addEventListener('wheel', e => { e.preventDefault(); BM.span = clamp(BM.span * (e.deltaY > 0 ? 1.2 : 1 / 1.2), 50, 500); bigMapDraw(); }, { passive: false });
})();
function bigMapClose() { BM.open = false; $('bigmap').style.display = 'none'; }
function bigMapOpen() {
  if (!playing || !world || SPACE.mode || INT.active) { toast('🗺️ 큰 지도는 마을에서 볼 수 있어요'); return; }
  BM.cx = P.pos.x; BM.cz = P.pos.z; BM.span = 150; BM.open = true;
  $('bigmap').style.display = 'flex'; Snd.pop();
  requestAnimationFrame(bigMapDraw);
}
function bigMapDraw() {
  if (!BM.open || !world) return;
  const W = world, cv = document.querySelector('#bigmap canvas'), g = cv.getContext('2d');
  const s = 900 / BM.span, k = 900 / Math.max(100, cv.clientWidth);
  const X = x => 450 + (x - BM.cx) * s, Z = z => 450 + (z - BM.cz) * s;
  g.fillStyle = W.T.ground; g.fillRect(0, 0, 900, 900);
  if (W.seaZ !== undefined) {
    g.fillStyle = W.T.sea === 'harbor' ? '#d3d7de' : '#f7e3ae'; g.fillRect(0, Z(W.seaZ - 44), 900, 44 * s);
    g.fillStyle = '#29a8f0'; g.fillRect(0, Z(W.seaZ), 900, 900);
    g.fillStyle = '#c8a070'; for (const p of W.piers) g.fillRect(X(p.x0), Z(p.z0), (p.x1 - p.x0) * s, (p.z1 - p.z0) * s);
    if (W.island) { g.fillStyle = '#f2dc9b'; g.beginPath(); g.arc(X(W.island.x), Z(W.island.z), W.island.r * s, 0, 7); g.fill(); }
  }
  g.fillStyle = W.T.road === 'dirt' ? '#c29a63' : '#5a606c';
  for (let i = 0; i <= W.N; i++) {
    g.fillRect(X(i * W.cell - W.RW / 2), Z(-W.RW / 2), W.RW * s, (W.size + W.RW) * s);
    g.fillRect(X(-W.RW / 2), Z(i * W.cell - W.RW / 2), (W.size + W.RW) * s, W.RW * s);
  }
  if (W.T.road !== 'dirt') {
    g.strokeStyle = 'rgba(255,230,120,.8)'; g.lineWidth = Math.max(1, 0.25 * s); g.setLineDash([2 * s, 2 * s]);
    for (let i = 0; i <= W.N; i++) { g.beginPath(); g.moveTo(X(i * W.cell), Z(-W.RW / 2)); g.lineTo(X(i * W.cell), Z(W.size + W.RW / 2)); g.moveTo(X(-W.RW / 2), Z(i * W.cell)); g.lineTo(X(W.size + W.RW / 2), Z(i * W.cell)); g.stroke(); }
    g.setLineDash([]);
  }
  for (const bl of W.blocks) { g.fillStyle = W.T.top === 'tile' ? '#e4e0d6' : W.T.top === 'snow' ? '#ffffff' : '#9ddc78'; g.fillRect(X(bl.x0), Z(bl.z0), W.BS * s, W.BS * s); }
  for (const c of W.cols) {
    if (c.y0 || c.blk) continue;
    const w = (c.x1 - c.x0) * s, h = (c.z1 - c.z0) * s;
    g.fillStyle = w < 3 && h < 3 ? 'rgba(60,140,60,.6)' : 'rgba(120,130,170,.85)';
    g.fillRect(X(c.x0), Z(c.z0), w, h);
  }
  // 이름표: 중요한 것부터 그리고, 앞의 것과 겹치면 건너뛰어요
  const boxes = [];
  const pill = (txt, x, y, bg, fg, css) => {
    if (x < -50 || x > 950 || y < -30 || y > 930) return;
    const fs = css * k; g.font = `900 ${fs}px "Jua","Malgun Gothic",sans-serif`;
    const w = g.measureText(txt).width + fs * 0.8, h = fs * 1.45, r = { x0: x - w / 2, x1: x + w / 2, y0: y - h / 2, y1: y + h / 2 };
    if (boxes.some(b => r.x0 < b.x1 && r.x1 > b.x0 && r.y0 < b.y1 && r.y1 > b.y0)) return;
    boxes.push(r);
    g.fillStyle = bg; g.beginPath(); if (g.roundRect) g.roundRect(r.x0, r.y0, w, h, h / 2); else g.rect(r.x0, r.y0, w, h); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + fs * 0.05);
  };
  const pp = P.mode === 'drive' ? P.vehicle.pos : P.pos, px = X(pp.x), py = Z(pp.z);
  pill(`📍 ${myName()}`, px, py - 22 * k, '#7c5cff', '#ffffff', 13);
  if (typeof NET !== 'undefined') for (const pr of NET.peers.values()) if (pr.has && pr.place === myPlace()) pill(`🙂 ${pr.name}`, X(pr.pos.x), Z(pr.pos.z) - 14 * k, '#3d9bff', '#fff', 12);
  if (HOME.door) pill('⭐ 우리 집', X(HOME.door.x), Z(HOME.door.z), '#ff6fae', '#ffffff', 13);
  for (const d of W.doors) if (d.homeOf) pill(`⭐ ${d.homeOf.name}네`, X(d.x), Z(d.z), '#3d9bff', '#ffffff', 12);
  for (const d of W.doors) if (d.place && d.kind !== 'roof' && FUN_IDS.includes(d.place.id)) pill(`${d.place.icon} ${d.place.name}`, X(d.x), Z(d.z), d.place.bg, d.place.fg, 13);
  for (const d of W.doors) if (d.shop && d.kind !== 'roof') { const sh = SHOPS[d.shop]; pill(`${sh.icon} ${sh.name}`, X(d.x), Z(d.z), sh.bg, sh.fg, 12); }
  const spots = [];
  if (W.pad) spots.push([W.pad.x, W.pad.z, '🚀 우주 발사대']);
  if (TM.town) spots.push([TM.town.x, TM.town.z, '⏳ 타임머신']);
  if (CO.st) spots.push([CO.st.x - 4, CO.st.z, '🎢 롤러코스터']);
  if (W.landmark) spots.push([W.landmark.x, W.landmark.z, `🌟 ${W.landmark.name || '광장'}`]);
  if (W.garden) spots.push([W.garden.x, W.garden.z, '🌱 텃밭']);
  if (W.dock) spots.push([W.dock.x, W.seaZ + 6, '⚓ 선착장']);
  if (W.island) spots.push([W.island.x, W.island.z, '💎 보물섬']);
  for (const [sx, sz, t] of spots) pill(t, X(sx), Z(sz), '#2b1d55', '#ffe66d', 12);
  for (const d of W.doors) if (d.place && d.kind !== 'roof' && !FUN_IDS.includes(d.place.id)) pill(`${d.place.icon} ${d.place.name}`, X(d.x), Z(d.z), d.place.bg, d.place.fg, 11);
  for (const d of W.doors) if (d.title && !d.place && d !== HOME.door && d.kind !== 'roof') pill(d.title, X(d.x), Z(d.z), 'rgba(255,255,255,.92)', '#3d4a66', 10);
  for (const d of W.doors) if (d.owner && !d.place && !d.shop && d !== HOME.door && !d.homeOf) pill(`${d.owner}네`, X(d.x), Z(d.z), 'rgba(255,246,230,.92)', '#6b3e1f', 10);
  // 나 (화살표)
  g.save(); g.translate(px, py); g.rotate(-(P.mode === 'drive' ? P.vehicle.heading : P.heading));
  g.fillStyle = '#7c5cff'; g.strokeStyle = '#fff'; g.lineWidth = 1.5 * k;
  const a = 9 * k; g.beginPath(); g.moveTo(0, a * 1.3); g.lineTo(a, -a); g.lineTo(0, -a * 0.4); g.lineTo(-a, -a); g.closePath(); g.fill(); g.stroke(); g.restore();
}
setInterval(() => { if (BM.open) bigMapDraw(); }, 500);

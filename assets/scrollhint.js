'use strict';
// ===== 모든 화면 공통: 메뉴에 더 있는 내용을 알려 주고 쉽게 넘겨요 =====
// 1) 아래(옆)에 더 있으면 "▼ 더 있어요" 버튼이 통통! 누르면 내려가요
// 2) 내려가면 "▲ 이전으로" 버튼이 생겨요. 누르면 다시 올라가요 (옆으로 넘기는 줄은 "◀ 이전")
// 3) 손가락으로 끌 수 있는 큼직한 스크롤 막대 (막대를 누르면 그 자리로 바로 가요)
(() => {
  const SEL = '#sheet .panel, .avatars, #copts, #mapsel, #ko .kp, #islCards, .panel, #roomList, #maps, #gitems, .sh-scroll';
  const st = document.createElement('style');
  st.textContent = `
#sheet .panel, .avatars, #copts, #mapsel, #ko .kp, .panel, #roomList, #maps, #gitems, .sh-scroll, #islCards{scrollbar-width:none}
#sheet .panel::-webkit-scrollbar, .avatars::-webkit-scrollbar, #copts::-webkit-scrollbar, #mapsel::-webkit-scrollbar, #ko .kp::-webkit-scrollbar,
.panel::-webkit-scrollbar, #roomList::-webkit-scrollbar, #maps::-webkit-scrollbar, #gitems::-webkit-scrollbar, .sh-scroll::-webkit-scrollbar, #islCards::-webkit-scrollbar{display:none}
.shm{position:fixed;z-index:99999;display:none;align-items:center;gap:3px;border:2px solid #fff;border-radius:999px;padding:3px 12px;font:900 min(3.2vh,13px)/1.3 system-ui,"Malgun Gothic",sans-serif;color:#fff;
  background:linear-gradient(145deg,#ff6fae,#8f6bff);box-shadow:0 3px 0 #8a3fd1,0 4px 10px rgba(40,20,90,.35);white-space:nowrap;cursor:pointer;transform:translate(-50%,0);user-select:none;-webkit-user-select:none;touch-action:none}
.shm.on{display:flex}
.shm.dn{animation:shmBob 1s ease-in-out infinite}
.shm.up{background:linear-gradient(145deg,#3d9bff,#8f6bff);box-shadow:0 3px 0 #3a3fb3,0 4px 10px rgba(40,20,90,.35)}
.shm.sd,.shm.sl{padding:8px 6px;transform:translate(0,-50%);flex-direction:column;line-height:1.05;font-size:min(2.8vh,11px)}
.shm.sd{animation:shmSide 1s ease-in-out infinite}
.shm.sl{background:linear-gradient(145deg,#3d9bff,#8f6bff);box-shadow:0 3px 0 #3a3fb3}
@keyframes shmBob{50%{transform:translate(-50%,4px)}}
@keyframes shmSide{50%{transform:translate(3px,-50%)}}
.shr{position:fixed;z-index:99998;display:none;border-radius:12px;background:rgba(143,107,255,.22);border:2px solid rgba(255,255,255,.75);box-shadow:0 2px 8px rgba(40,20,90,.25);touch-action:none}
.shr.on{display:block}
.shr i{position:absolute;border-radius:10px;background:linear-gradient(145deg,#ff8fc8,#8f6bff);border:2px solid #fff;box-shadow:0 2px 0 #8a3fd1}
.shr.v{width:16px}.shr.v i{left:-1px;right:-1px;min-height:34px}
.shr.h{height:14px}.shr.h i{top:-1px;bottom:-1px;min-width:40px}
.shr.drag i{background:linear-gradient(145deg,#ff6fae,#6c3fd1)}
`;
  (document.head || document.documentElement).appendChild(st);
  const hints = new Map();
  const mk = (cls, txt, fn) => {
    const b = document.createElement('div'); b.className = 'shm ' + cls; b.textContent = txt;
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
    b.addEventListener('click', e => e.stopPropagation());
    document.body.appendChild(b); return b;
  };
  // 끌 수 있는 막대
  const mkRail = (el, vert) => {
    const r = document.createElement('div'); r.className = 'shr ' + (vert ? 'v' : 'h'); const th = document.createElement('i'); r.appendChild(th);
    const go = e => {
      const b = r.getBoundingClientRect();
      if (vert) { const tH = th.offsetHeight, f = Math.min(1, Math.max(0, (e.clientY - b.top - tH / 2) / Math.max(1, b.height - tH))); el.scrollTop = f * (el.scrollHeight - el.clientHeight); }
      else { const tW = th.offsetWidth, f = Math.min(1, Math.max(0, (e.clientX - b.left - tW / 2) / Math.max(1, b.width - tW))); el.scrollLeft = f * (el.scrollWidth - el.clientWidth); }
      update();
    };
    r.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); r.classList.add('drag'); try { r.setPointerCapture(e.pointerId); } catch (_) {} go(e); });
    r.addEventListener('pointermove', e => { if (r.classList.contains('drag')) { e.preventDefault(); go(e); } });
    const end = () => r.classList.remove('drag');
    r.addEventListener('pointerup', end); r.addEventListener('pointercancel', end); r.addEventListener('lostpointercapture', end);
    r.addEventListener('click', e => e.stopPropagation());
    document.body.appendChild(r); return { r, th };
  };
  const visible = el => { if (!el.isConnected || !el.getClientRects().length) return false; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || +cs.opacity === 0) return false; const r = el.getBoundingClientRect(); return r.width > 20 && r.height > 20 && r.bottom > 0 && r.top < innerHeight; };
  const canY = el => { const o = getComputedStyle(el).overflowY; return (o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight + 6; };
  const canX = el => { const o = getComputedStyle(el).overflowX; return (o === 'auto' || o === 'scroll') && el.scrollWidth > el.clientWidth + 6; };
  const smooth = (el, o) => el.scrollBy(Object.assign({ behavior: 'smooth' }, o));
  function drop(el, h) { for (const k of ['dn', 'up', 'sd', 'sl']) h[k].remove(); h.v.r.remove(); h.hz.r.remove(); hints.delete(el); }
  function update() {
    if (!document.body) return;
    const els = new Set(document.querySelectorAll(SEL));
    for (const [el, h] of hints) if (!els.has(el) || !el.isConnected) drop(el, h);
    for (const el of els) {
      let h = hints.get(el);
      const show = visible(el), y = show && canY(el), x = show && !y && canX(el);
      if (!h) {
        if (!y && !x) continue;
        h = {
          dn: mk('dn', '▼ 더 있어요', () => smooth(el, { top: el.clientHeight * 0.7 })),
          up: mk('up', '▲ 이전으로', () => smooth(el, { top: -el.clientHeight * 0.7 })),
          sd: mk('sd', '▶\n더', () => smooth(el, { left: el.clientWidth * 0.7 })),
          sl: mk('sl', '◀\n이전', () => smooth(el, { left: -el.clientWidth * 0.7 })),
          v: mkRail(el, true), hz: mkRail(el, false),
        };
        h.sd.style.whiteSpace = h.sl.style.whiteSpace = 'pre';
        hints.set(el, h);
      }
      const r = el.getBoundingClientRect();
      const moreDown = y && el.scrollTop + el.clientHeight < el.scrollHeight - 6, moreUp = y && el.scrollTop > 6;
      const moreRight = x && el.scrollLeft + el.clientWidth < el.scrollWidth - 6, moreLeft = x && el.scrollLeft > 6;
      h.dn.classList.toggle('on', moreDown);
      if (moreDown) { h.dn.style.left = (r.left + r.width / 2) + 'px'; h.dn.style.top = Math.min(innerHeight - 30, r.bottom - 32) + 'px'; }
      h.up.classList.toggle('on', moreUp);
      if (moreUp) { h.up.style.left = (r.left + r.width / 2) + 'px'; h.up.style.top = Math.max(2, r.top + 6) + 'px'; }
      h.sd.classList.toggle('on', moreRight);
      if (moreRight) { h.sd.style.left = (r.right - 26) + 'px'; h.sd.style.top = (r.top + r.height / 2 - 6) + 'px'; }
      h.sl.classList.toggle('on', moreLeft);
      if (moreLeft) { h.sl.style.left = (r.left + 2) + 'px'; h.sl.style.top = (r.top + r.height / 2 - 6) + 'px'; }
      // 세로 막대: 패널 오른쪽 바깥에 (자리가 없으면 안쪽에)
      h.v.r.classList.toggle('on', !!y);
      if (y) {
        const left = r.right + 22 < innerWidth ? r.right + 4 : r.right - 20, top = r.top + 10, hgt = Math.max(40, r.height - 20);
        Object.assign(h.v.r.style, { left: left + 'px', top: top + 'px', height: hgt + 'px' });
        const tH = Math.max(34, hgt * el.clientHeight / el.scrollHeight), f = el.scrollTop / Math.max(1, el.scrollHeight - el.clientHeight);
        Object.assign(h.v.th.style, { height: tH + 'px', top: (f * (hgt - tH) - 2) + 'px' });
      }
      // 가로 막대: 목록 아래쪽에
      h.hz.r.classList.toggle('on', !!x);
      if (x) {
        const left = r.left + 8, wid = Math.max(60, r.width - 16), top = r.bottom - 15;
        Object.assign(h.hz.r.style, { left: left + 'px', top: top + 'px', width: wid + 'px' });
        const tW = Math.max(40, wid * el.clientWidth / el.scrollWidth), f = el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth);
        Object.assign(h.hz.th.style, { width: tW + 'px', left: (f * (wid - tW) - 2) + 'px' });
      }
    }
  }
  setInterval(update, 150);
  window.addEventListener('scroll', update, true);
  window.addEventListener('resize', update);
  window.shUpdate = update;
})();

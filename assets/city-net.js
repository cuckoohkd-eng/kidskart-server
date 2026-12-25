'use strict';
// ===== 꼬마 시티 탐험 (친구랑 같이): 같은 와이파이에 있으면 자동으로 연결돼요 =====
// 먼저 들어온 친구가 방장이 되고(TCP 서버 + "여기 있어요" 방송), 나중 친구는 그 방에 들어가요.
// 서로의 위치·모습을 주고받아서 같은 곳(같은 마을, 같은 별, 같은 집 안)에 있으면 서로 보여요.
const DEFAULT_SERVER_URL = 'https://kidskart-server.onrender.com';
function wsResolveUrl() {
  const raw = typeof save !== 'undefined' && save.serverUrl ? String(save.serverUrl).trim() : '';
  if (raw === 'wifi' || raw === 'local') return '';
  if (raw) {
    let u = raw;
    if (/^https?:\/\//i.test(u)) u = u.replace(/^http/i, 'ws');
    else if (!/^wss?:\/\//i.test(u)) u = 'ws://' + u;
    if (!/\/ws(\?|$)/i.test(u.replace(/^wss?:\/\/[^/]+/, ''))) u = u.replace(/\/+$/, '') + '/ws';
    return u;
  }
  if (location.protocol === 'http:' || location.protocol === 'https:') {
    return (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
  }
  return DEFAULT_SERVER_URL.replace(/^http/i, 'ws') + '/ws';
}
function createWsBridge() {
  let ws = null;
  const bridge = {
    isWs: true,
    myIp: () => '',
    scan: () => {},
    stopScan: () => {},
    host: () => {},
    setBeacon: () => {},
    sendAll: s => { if (ws && ws.readyState === 1) ws.send(s); },
    sendExcept: (_, s) => { if (ws && ws.readyState === 1) ws.send(s); },
    sendTo: (_, s) => { if (ws && ws.readyState === 1) ws.send(s); },
    send: s => { if (ws && ws.readyState === 1) ws.send(s); },
    stop: () => { if (ws) { const old = ws; ws = null; try { old.close(); } catch (_) {} } },
    join: url => {
      bridge.stop();
      if (!url) return;
      try { ws = new WebSocket(url); } catch (_) { NET.retryAt = netNow() + 3000; return; }
      const cur = ws;
      cur.onopen = () => { if (ws === cur && NET.active) { NET.lastRx = netNow(); NET.pingT = 0; window.onNet(JSON.stringify({ t: 'connected' })); } };
      cur.onmessage = e => { if (ws === cur && NET.active) { NET.lastRx = netNow(); window.onNet(JSON.stringify({ t: 'msg', from: 0, data: e.data })); } };
      cur.onclose = () => { if (ws === cur) { ws = null; if (NET.active) window.onNet(JSON.stringify({ t: 'closed' })); } };
      cur.onerror = () => { if (ws === cur) { try { cur.close(); } catch (_) {} } };
    },
  };
  return bridge;
}
function pickNetBackend() {
  const wsUrl = wsResolveUrl();
  if (wsUrl) return createWsBridge();
  return window.AndroidNet || null;
}
const NET = { b: null, role: null, myId: null, myIp: '', peers: new Map(), rooms: new Map(), active: false,
  decideAt: 0, sendT: 0, retryAt: 0, lastLook: '' };
NET.b = pickNetBackend();
const netNow = () => Date.now();
const netSend = obj => {
  if (!NET.b || !NET.role) return;
  const s = JSON.stringify(obj);
  if (NET.role === 'host') NET.b.sendAll(s); else NET.b.send(s);
};
function myPlace() {
  if (INT.active) {
    if (INT.kind === 'home' && INT.sharedHome) return 'shared|in|home';
    const d = INT.door, k = d.palace ? 'palace' : d.friend ? d.friend : 'd' + d.id;
    return (INT.spaceMode ? INT.spaceMode : world.key) + '|in|' + k;
  }
  return SPACE.mode ? SPACE.mode : world.key;
}
function myLook() {
  const a = Object.assign({}, curAvatar()); delete a.scale;
  return a;
}
function netStart() {
  NET.b = pickNetBackend();
  if (!NET.b || NET.active) return;
  NET.active = true; NET.role = null; NET.myId = null; NET.rooms.clear();
  if (NET.b.isWs) {
    NET.role = 'client';
    NET.b.join(wsResolveUrl());
    NET.decideAt = Infinity;
    return;
  }
  try { NET.myIp = NET.b.myIp() || ''; } catch (e) { NET.myIp = ''; }
  NET.b.stop(); NET.b.scan();
  NET.decideAt = netNow() + 1800;
}
function netStop() {
  if (!NET.b || !NET.active) return;
  NET.active = false;
  NET.b.stop(); NET.b.stopScan();
  NET.role = null; NET.myId = null;
  for (const id of [...NET.peers.keys()]) dropPeer(id);
  netChip();
}
const ipNum = ip => String(ip).split('.').reduce((a, b) => a * 256 + (+b || 0), 0);
function liveRooms() {
  const now = netNow(), out = [];
  for (const [ip, r] of NET.rooms) { if (now - r.seen > 3500) NET.rooms.delete(ip); else if (ip !== NET.myIp) out.push(r); }
  return out.sort((a, b) => ipNum(a.ip) - ipNum(b.ip));
}
const beacon = () => JSON.stringify({ g: 'city', n: myName(), c: NET.peers.size + 1 });
function netHost() {
  NET.role = 'host'; NET.myId = 0;
  NET.b.host(beacon());
}
function netJoin(ip) {
  NET.role = 'client'; NET.myId = null;
  NET.b.stopScan();
  NET.b.join(ip);
}
// ---------- 다른 친구 모습 ----------
function makePeer(id, name, look) {
  const pr = { id, name: String(name || '친구').slice(0, 12), look: look || {}, person: null, pos: new THREE.Vector3(), tgt: new THREE.Vector3(), heading: 0, tHeading: 0,
    place: '', mode: 'walk', hero: false, ht: 'super', sc: 1, seen: netNow(), has: false, tag: null, speed: 0 };
  const el = document.createElement('div'); el.className = 'tag'; el.style.background = 'linear-gradient(135deg,#ff8a3d,#ff6fae)'; $('bubbles').appendChild(el); pr.tag = el;
  buildPeerPerson(pr);
  NET.peers.set(id, pr);
  setTimeout(netChip, 0);
  return pr;
}
function buildPeerPerson(pr) {
  if (pr.person) scene.remove(pr.person.g);
  const look = Object.assign({}, LOOK_DEFAULT, pr.look, { scale: 1 });
  const ht = HEROES[pr.ht] ? pr.ht : 'super';
  const p = makePerson(pr.hero ? heroLookFor(ht, look) : look);
  const cape = new THREE.Mesh(PG.cape, mat('#e8384f', { side: THREE.DoubleSide }));
  cape.position.set(0, 0.36, -0.26); cape.visible = pr.hero && ht === 'super'; p.b.add(cape); p.cape = cape;
  if (pr.hero) {
    heroExtras(p, ht);
    if (window.__addHero3Suit) window.__addHero3Suit(p, ht, true);
  }
  p.g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  if (pr.hero && ht === 'ghost') ghostify(p, 0.18);
  p.g.visible = false; scene.add(p.g);
  pr.person = p; pr.builtHero = pr.hero + pr.ht;
}
function dropPeer(id) {
  const pr = NET.peers.get(id); if (!pr) return;
  if (pr._dops) { for (const d of pr._dops) if (d.person && d.person.g && d.person.g.parent) d.person.g.parent.remove(d.person.g); pr._dops = []; }
  if (pr.pet) scene.remove(pr.pet.g);
  if (pr.homeDoor) { delete pr.homeDoor.homeOf; }
  if (pr.homeSign) { pr.homeSign.parent && pr.homeSign.parent.remove(pr.homeSign); }
  peerRideRelease(pr);
  if (pr.person) scene.remove(pr.person.g);
  if (pr.tag) pr.tag.remove();
  NET.peers.delete(id);
}
function netChip() {
  const el = $('netChip'); if (!el) return;
  el.style.pointerEvents = 'auto'; el.style.cursor = 'pointer';
  if (!el._bound) { el._bound = true; el.addEventListener('click', () => { if (typeof Snd !== 'undefined') Snd.click(); openPeerList(); }); }
  const n = NET.peers.size;
  el.classList.toggle('hidden', !NET.role || !playing);
  el.textContent = n ? `📶 친구 ${n}명` : (NET.b && NET.b.isWs && NET.myId !== null) ? '📶 온라인 (대기 중)' : NET.role === 'host' ? '📶 친구 기다리는 중' : '📶 연결 중…';
}
function placeLabel(pl) {
  if (!pl) return '탐험 중';
  const [b, inf] = String(pl).split('|');
  const m = (typeof MAPS !== 'undefined' && MAPS[b]) ? `${MAPS[b].icon} ${MAPS[b].name}` : (typeof DESTS !== 'undefined' && DESTS[b]) ? `${DESTS[b].icon} ${DESTS[b].name}` : b;
  return inf === 'in' ? `${m} (실내)` : m;
}
function goToPeer(pr) {
  if (!pr) return;
  if (pr.place === 'shared|in|home' && myPlace() !== 'shared|in|home' && typeof goHomeNow === 'function') {
    goHomeNow();
    setTimeout(() => {
      const tp = (pr.has ? pr.tgt : pr.pos);
      if (tp) { P.pos.set(tp.x + 1.8, tp.y, tp.z + 1.8); if (typeof cam !== 'undefined' && cam.target) cam.target.copy(P.pos); }
    }, 520);
    return;
  }
  if (P.mode === 'drive' && typeof exitVehicle === 'function') exitVehicle();
  if (P.mode === 'rest') P.mode = 'walk';
  const cur = myPlace(), tgtPlace = pr.place || (world ? world.key : 'city');
  const [basePlace, inFlag, doorKey] = tgtPlace.split('|');
  const tp = (pr.has ? pr.tgt : pr.pos) || new THREE.Vector3(world ? world.size / 2 : 0, 0, world ? world.size / 2 : 0);

  if (cur !== tgtPlace) {
    if (typeof INT !== 'undefined' && INT.active && typeof exitInterior === 'function') exitInterior();
    if (typeof MAPS !== 'undefined' && MAPS[basePlace]) {
      if (typeof SPACE !== 'undefined' && SPACE.mode) SPACE.mode = '';
      if (!world || world.key !== basePlace) {
        save.map = basePlace;
        if (typeof store === 'function') store();
        if (typeof buildWorldSeeded === 'function') buildWorldSeeded(basePlace);
        if (typeof renderMaps === 'function') renderMaps();
      }
      if (inFlag === 'in' && doorKey && doorKey.startsWith('d') && world && world.doors) {
        const d = world.doors[doorKey.slice(1) | 0];
        if (d && typeof enterDoor === 'function') enterDoor(d);
      }
    } else if (typeof rocketGo === 'function' && typeof DESTS !== 'undefined' && DESTS[basePlace]) {
      rocketGo(basePlace);
      toast(`🚀 ${pr.name}님이 있는 ${DESTS[basePlace].name}(으)로 출발해요!`);
      return;
    }
  }
  P.pos.set(tp.x + 1.8, tp.y, tp.z + 1.8);
  P.vel.set(0, 0, 0);
  if (typeof cam !== 'undefined' && cam.target) cam.target.copy(P.pos);
  if (typeof Snd !== 'undefined') Snd.pop();
  if (typeof PS !== 'undefined') PS.burst(P.pos.x, P.pos.y + 1, P.pos.z, 35, ['#5be7ff', '#ffd23f', '#ffffff'], 5);
  toast(`🚀 ${pr.name}님이 있는 곳으로 이동했어요!`);
}
function openPeerList() {
  const list = [...NET.peers.values()];
  if (!list.length) {
    toast('아직 접속한 친구가 없어요! 친구가 들어오면 여기에서 바로 갈 수 있어요 📶');
    return;
  }
  sheet(`📶 접속 친구 (${list.length}명)`, list.map(pr => ({
    icon: '🧑',
    label: pr.name || '친구',
    sub: placeLabel(pr.place),
    fn: () => {
      setTimeout(() => {
        sheet(`🤝 ${pr.name || '친구'}`, [
          { icon: '🚀', label: '친구한테 가기', sub: `${placeLabel(pr.place)} 위치로 바로 이동!`, fn: () => goToPeer(pr) },
          { icon: '👋', label: '인사·대결 메뉴', sub: '가까이 있을 때 인사하거나 대결하기', fn: () => { if (typeof netWave === 'function') netWave(pr); } },
        ]);
      }, 40);
    },
  })));
}
// ---------- 받은 메시지 ----------
window.onNet = s => {
  let ev; try { ev = JSON.parse(s); } catch (e) { return; }
  switch (ev.t) {
    case 'room': {
      let info; try { info = JSON.parse(ev.info); } catch (e) { return; }
      if (!info || info.g !== 'city') return;
      NET.rooms.set(ev.ip, { ip: ev.ip, n: String(info.n || ''), c: info.c | 0, seen: netNow() });
      // 방장인데 아직 아무도 없고, 다른 방(주소가 더 작은)이 보이면 그 방으로 합쳐요
      if (NET.role === 'host' && NET.peers.size === 0 && NET.myIp && ipNum(ev.ip) < ipNum(NET.myIp) && ev.ip !== NET.myIp) { NET.b.stop(); netJoin(ev.ip); }
      break;
    }
    case 'hosted': if (!ev.ok) { NET.role = null; NET.retryAt = netNow() + 3000; } else if (ev.ip) NET.myIp = ev.ip; netChip(); break;
    case 'connected': netSend({ t: 'hi', name: myName(), look: myLook() }); break;
    case 'leave': if (NET.role === 'host') { const pr = NET.peers.get(ev.id); if (pr) toast(`👋 ${pr.name}(이)가 나갔어요`); dropPeer(ev.id); NET.b.sendAll(JSON.stringify({ t: 'bye', id: ev.id })); NET.b.setBeacon(beacon()); netChip(); } break;
    case 'closed': case 'error':
      if (NET.role !== 'client') return;
      for (const id of [...NET.peers.keys()]) dropPeer(id);
      if (NET.b && NET.b.isWs) {
        NET.myId = null;
        NET.retryAt = netNow() + 3000;
        setTimeout(() => { if (NET.active && NET.b && NET.b.isWs) NET.b.join(wsResolveUrl()); }, 3000);
        netChip();
        break;
      }
      if (ev.t === 'closed') toast('📶 친구 방이 닫혔어요. 다시 찾아볼게요');
      NET.role = null; NET.myId = null; NET.rooms.clear();
      NET.b.scan(); NET.decideAt = netNow() + 2500;
      netChip();
      break;
    case 'msg': {
      let d; try { d = JSON.parse(ev.data); } catch (e) { return; }
      if (d && typeof d === 'object') onNetMsg(d, ev.from, ev.data);
      break;
    }
  }
};
function onNetMsg(d, from, raw) {
  const host = NET.role === 'host';
  // 방장은 친구가 보낸 걸 다른 친구들에게 전해 줘요 (보낸 사람 번호를 붙여서)
  if (host) { d.id = from; if (['st', 'trip', 'wave', 'say', 'look', 'needhi', 'duel', 'hfx', 'home', 'homelike', 'game', 'gs', 'gb', 'gh', 'gf', 'gend', 'job', 'jp', 'bk', 'bkall', 'adv', 'dd', 'paint', 'pb', 'pt', 'pthief', 'cs', 'cr', 'rs', 'mus', 'pot', 'wg', 'toysw', 'xg'].includes(d.t)) NET.b.sendExcept(from, JSON.stringify(d)); }
  switch (d.t) {
    case 'hi': {
      if (!host) {
        if (d.id !== NET.myId) {
          const ex = NET.peers.get(d.id);
          if (ex) {
            ex.name = String(d.name || ex.name).slice(0, 12);
            if (d.look && JSON.stringify(d.look) !== JSON.stringify(ex.look)) { ex.look = d.look; buildPeerPerson(ex); }
          } else {
            const np = makePeer(d.id, d.name, d.look);
            toast(`📶 ${np.name}(이)가 같이 놀러 왔어요! 👋`); Snd.bell();
          }
        }
        break;
      }
      let pr = NET.peers.get(from);
      if (!pr) { pr = makePeer(from, d.name, d.look); toast(`📶 ${pr.name}(이)가 같이 놀러 왔어요! 👋`); Snd.bell(); }
      setTimeout(netHome, 300); setTimeout(blkSendAll, 600);
      NET.b.sendTo(from, JSON.stringify({ t: 'welcome', id: from }));
      NET.b.sendTo(from, JSON.stringify({ t: 'hi', id: 0, name: myName(), look: myLook() }));
      for (const q of NET.peers.values()) if (q.id !== from) NET.b.sendTo(from, JSON.stringify({ t: 'hi', id: q.id, name: q.name, look: q.look }));
      NET.b.sendExcept(from, JSON.stringify({ t: 'hi', id: from, name: pr.name, look: pr.look }));
      NET.b.setBeacon(beacon());
      netChip();
      break;
    }
    case 'job': case 'jp': if (d.id !== NET.myId) jobNet(d, NET.peers.get(d.id)); break;
    case 'bk': case 'bkall': if (d.id !== NET.myId) blkNet(d); break;
    case 'adv': if (d.id !== NET.myId) advNet(d, NET.peers.get(d.id)); break;
    case 'dd': if (d.id !== NET.myId) sketchNet(d, NET.peers.get(d.id)); break;
    case 'paint': case 'pb': case 'pt': case 'pthief': if (d.id !== NET.myId) paintNet(d, NET.peers.get(d.id)); break;
    case 'cs': case 'cr': if (d.id !== NET.myId) coNet(d, NET.peers.get(d.id)); break;
    case 'rs': case 'mus': case 'pot': case 'wg': case 'toysw': if (d.id !== NET.myId) funNet(d, NET.peers.get(d.id)); break;
    case 'game': case 'gs': case 'gb': case 'gh': case 'gf': case 'gend': if (d.id !== NET.myId) gameNet(d, NET.peers.get(d.id)); break;
    case 'xg': if (d.id !== NET.myId) giftNet(d); break;
    case 'home': { const pr = NET.peers.get(d.id); if (pr && d.id !== NET.myId) { pr.home = d; netApplyHomes(); } break; }
    case 'hfx': { if (d.id !== NET.myId && d.w === myPlace() && window.__onRemoteHeroFx) window.__onRemoteHeroFx(d); break; }
    case 'say': { const pr = NET.peers.get(d.id); if (pr && d.id !== NET.myId && d.w === myPlace() && typeof say === 'function') say(pr, String(d.txt || ''), 2.2, true); break; }
    case 'welcome': {
      NET.myId = d.id; NET.lastRx = netNow();
      setTimeout(netHome, 300); setTimeout(blkSendAll, 600);
      if (!NET._welcomed) { NET._welcomed = true; toast('🌐 온라인 서버에 연결됐어요! 친구가 오면 알려드릴게요'); }
      netChip(); break;
    }
    case 'look': { const pr = NET.peers.get(d.id); if (pr) { pr.look = d.look || {}; pr.name = String(d.name || pr.name).slice(0, 12); buildPeerPerson(pr); } break; }
    case 'bye': { const pr = NET.peers.get(d.id); if (pr) toast(`👋 ${pr.name}(이)가 나갔어요`); dropPeer(d.id); netChip(); break; }
    case 'pong': NET.lastRx = netNow(); break;
    case 'needhi': {
      if (!d.to || d.to === NET.myId) netSend({ t: 'hi', id: NET.myId, name: myName(), look: myLook() });
      break;
    }
    case 'st': {
      if (d.id === NET.myId) break;
      let pr = NET.peers.get(d.id);
      if (!pr) {
        pr = makePeer(d.id, d.name || '친구', d.look || {});
        netSend({ t: 'needhi', to: d.id });
      }
      const p = Array.isArray(d.p) ? d.p : null; if (!p || p.length !== 3 || !p.every(Number.isFinite)) break;
      pr.tgt.set(p[0], p[1], p[2]);
      if (!pr.has || pr.place !== d.w) pr.pos.copy(pr.tgt);
      pr.has = true; pr.tHeading = +d.h || 0; pr.place = String(d.w || ''); pr.mode = String(d.m || 'walk');
      pr.sc = clamp(+d.sc || 1, 0.1, 5); pr.seen = netNow();
      pr.veh = Array.isArray(d.v) && typeof d.v[0] === 'string' ? d.v : null;
      pr.tr = Array.isArray(d.tr) && d.tr.every(Number.isFinite) ? d.tr : null;
      const pk = Array.isArray(d.pet) ? d.pet[0] + '|' + d.pet[1] : '';
      if (pk !== pr.petKey) { pr.petKey = pk; if (pr.pet) scene.remove(pr.pet.g); pr.pet = PET_TYPES[d.pet && d.pet[0]] ? makePet(d.pet[0], String(d.pet[1]).slice(0, 10)) : null; }
      const hero = !!d.hero, ht = String(d.ht || 'super');
      if (hero + ht !== pr.builtHero) { pr.hero = hero; pr.ht = ht; buildPeerPerson(pr); }
      pr.emo = typeof d.emo === 'string' ? d.emo : '';
      pr.dop = Array.isArray(d.dop) ? d.dop : null;
      break;
    }
    case 'trip': {
      if (d.id === NET.myId) break;
      const pr = NET.peers.get(d.id);
      if (pr && typeof d.dest === 'string' && d.dest.startsWith('tm:')) {
        const dest = d.dest.slice(3);
        if (pr.place === myPlace() && pr.pos.distanceTo(P.pos) < 30 && P.mode === 'walk' && !INT.active) sheet(`⏳ ${pr.name}(이)가 타임머신을 타요! 같이 갈까요?`, [{ icon: '⏳', label: '같이 가기!', sub: '', fn: () => timeGo(dest) }, { icon: '🙅', label: '여기 있을래요', sub: '', fn: () => {} }]);
        break;
      }
      if (!pr || !DESTS[d.dest]) break;
      // 같은 곳에 가까이 있으면 같이 갈지 물어봐요
      if (pr.place === myPlace() && pr.pos.distanceTo(P.pos) < 30 && P.mode === 'walk' && !RK.phase && curPad()) {
        sheet(`🚀 ${pr.name}(이)가 ${DESTS[d.dest].icon} ${DESTS[d.dest].name}(으)로 가요! 같이 갈까요?`, [
          { icon: '🚀', label: '같이 가기!', sub: '우주선에 같이 타요', fn: () => { const pad = curPad(); if (pad) { P.pos.set(pad.x + 2.6, P.pos.y, pad.z + 2.8); rocketGo(d.dest); } } },
          { icon: '🙅', label: '여기 있을래요', sub: '', fn: () => {} },
        ]);
      }
      break;
    }
    case 'wave': {
      const pr = NET.peers.get(d.id); if (!pr) break;
      if (d.to === NET.myId) { say(pr, `${myName()}, 안녕! 👋`, 2.4); P.cheerT = 1.2; Snd.pop(); }
      break;
    }
  }
}
// 내가 우주선을 타면 친구에게 알려요
function netTrip(dest) { netSend({ t: 'trip', id: NET.myId, dest }); }
function netWave(pr) { netSend({ t: 'wave', id: NET.myId, to: pr.id }); say(P, `${pr.name}, 안녕! 👋`, 2); pr.waveT = 1.6; Snd.pop(); }
function nearPeer() {
  const pl = myPlace(); let best = null, bd = 3.2;
  for (const pr of NET.peers.values()) { if (!pr.has || pr.place !== pl) continue; const d = pr.pos.distanceTo(P.pos); if (d < bd) { bd = d; best = pr; } }
  return best;
}
// ---------- 매 프레임 ----------
function netTick(dt) {
  if (!NET.b) return;
  if (!playing) { if (NET.active) netStop(); return; }
  if (!NET.active) { netStart(); netChip(); }
  const now = netNow();
  if (!NET.role && now >= NET.decideAt && now >= NET.retryAt) {
    const rooms = liveRooms();
    if (rooms.length) netJoin(rooms[0].ip); else netHost();
    netChip();
  }
  // 내 모습이 바뀌면 다시 알려요
  const lk = JSON.stringify(myLook());
  if (lk !== NET.lastLook && NET.role && (NET.role === 'host' || NET.myId !== null)) { NET.lastLook = lk; netSend({ t: 'look', id: NET.myId, name: myName(), look: myLook() }); }
  if (NET.b && NET.b.isWs && NET.active) {
    NET.pingT = (NET.pingT || 0) + dt;
    if (NET.pingT >= 10) {
      NET.pingT = 0;
      netSend({ t: 'ping' });
      if (NET.peers.size === 0 && NET.myId !== null) netSend({ t: 'hi', id: NET.myId, name: myName(), look: myLook() });
    }
    if (NET.lastRx && now - NET.lastRx > 28000) {
      NET.lastRx = now;
      NET.myId = null;
      NET.b.join(wsResolveUrl());
      netChip();
    }
  }
  NET.sendT -= dt;
  if (NET.role && NET.sendT <= 0 && (NET.role === 'host' || NET.myId !== null)) {
    NET.sendT = 0.12;
    let p;
    if (P.mode === 'drive' && P.vehicle) p = [P.vehicle.pos.x, P.vehicle.y, P.vehicle.pos.z];
    else if (['ride', 'swing', 'seesaw', 'coaster', 'dinoride', 'drawride', 'hslide'].includes(P.mode) && P.person && P.person.g) {
      const wp = new THREE.Vector3(); P.person.g.getWorldPosition(wp);
      p = [wp.x, wp.y, wp.z];
    } else p = [P.pos.x, P.pos.y, P.pos.z];
    netSend({ t: 'st', id: NET.myId, p: p.map(v => Math.round(v * 100) / 100), h: Math.round(P.heading * 100) / 100, m: P.mode, w: myPlace(), hero: P.hero, ht: heroType(), sc: Math.round(P.scale * 100) / 100, pet: PET.me ? [PET.me.kind, PET.me.name] : null,
      emo: window.__myEmote ? window.__myEmote() : '',
      dop: window.__myDoppelState ? window.__myDoppelState() : null,
      v: P.mode === 'drive' && P.vehicle ? [P.vehicle.type, P.vehicle.col || null, Math.round(P.vehicle.heading * 100) / 100, Math.round(P.vehicle.v * 10) / 10] : null,
      tr: P.mode === 'train' ? [Math.round(TR.s * 10) / 10, Math.round(TR.v * 10) / 10] : null });
  }
  const pl = myPlace();
  for (const pr of NET.peers.values()) {
    const tv = pr.has ? toyPeerView(pr) : null;
    const g = pr.person.g, show = pr.has && (pr.place === pl || !!tv) && now - pr.seen < 12000;
    g.visible = show;
    sketchPeerTick(pr, dt, show);
    if (pr.pet) { if (show) petFollow(pr.pet, pr.pos, pr.heading, pr.mode, pr.place, pr.sc, dt); else pr.pet.g.visible = false; }
    if (window.__syncPeerDoppel) window.__syncPeerDoppel(pr, dt, show);
    if (!show) { pr.tag.style.display = 'none'; peerRide(pr, dt, false); continue; }
    // 숨바꼭질 술래에게는 숨은 친구가 더 흐릿하게
    const before = pr.pos.clone();
    pr.pos.lerp(pr.tgt, 1 - Math.exp(-10 * dt));
    pr.speed = damp(pr.speed, before.distanceTo(pr.pos) / Math.max(dt, 1e-3), 8, dt);
    pr.heading = angDamp(pr.heading, pr.tHeading, 10, dt);
    g.position.copy(pr.pos); g.rotation.y = pr.heading; g.scale.setScalar(pr.sc);
    if (tv) { g.position.copy(tv.pos); g.scale.setScalar(tv.sc); }
    const p = pr.person; p.phase += dt * (3 + Math.min(pr.speed, 10));
    if (peerRide(pr, dt, true)) { /* 탈것에 앉아 있어요 */ }
    else if (pr.emo) { pose(p, pr.emo, 1, time); }
    else if (pr.waveT > 0) { pr.waveT -= dt; pose(p, 'wave', 1, time); }
    else if (pr.mode === 'fly' || pr.mode === 'zip') {
      if (pr.hero && pr.ht === 'alien') { p.b.rotation.x = 0; pose(p, 'sit', 1, time); }
      else pose(p, pr.speed > 3 ? 'fly' : 'hover', 1, time);
    }
    else if (pr.mode === 'dive') { pose(p, 'swim', 1, time); p.b.position.y = 0.6; }
    else if (['rest', 'drive', 'sled', 'cloud', 'coaster', 'dinoride', 'train', 'hslide', 'swing', 'seesaw', 'ride', 'drawride'].includes(pr.mode)) pose(p, 'sit', 1, time);
    else if (pr.mode === 'lsurf') { pose(p, 'walk', 0.2, time); p.armL.rotation.z = 1.2; p.armR.rotation.z = -1.2; }
    else if (pr.mode === 'rocket') g.visible = false;
    else if (pr.speed > 0.4) pose(p, pr.speed > 6 ? 'run' : 'walk', Math.min(1, pr.speed / 4));
    else pose(p, 'idle', 1, time);
    if (p.g) {
      const sp = p.g.getObjectByName('h3Spin'); if (sp) sp.rotation.z += dt * 3.5;
      const ufo = p.g.getObjectByName('h3Ufo'); if (ufo) ufo.rotation.y += dt * 2.5;
    }
    if (pr.hero && pr.speed > 0.4 && typeof PS !== 'undefined' && Math.random() < dt * 14) {
      if (pr.ht === 'flame') PS.emit(pr.pos.x, pr.pos.y + 0.25, pr.pos.z, 0, 1.6, 0, 0.5, pick(['#ff4f2b', '#ffd23f']));
      else if (pr.ht === 'rainbow') PS.emit(pr.pos.x, pr.pos.y + 0.35, pr.pos.z, 0, 1.2, 0, 0.5, pick(['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#9b5de5']));
    }
    pr.tag.textContent = pr.name;
    placeOver(pr.tag, pr.pos.x, pr.pos.y + 2.25 * pr.sc, pr.pos.z);
    if (bubbles.some(b => b.target === pr)) pr.tag.style.display = 'none';
  }
}
window.addEventListener('pagehide', () => { try { netStop(); } catch (e) {} });

// ---------- 친구네 집 ----------
function netHome() {
  if (!NET.role || !world) return;
  const d = myHomeDoor(); if (!d) return;
  netSend({ t: 'home', id: NET.myId, key: world.key, door: world.doors.indexOf(d), name: myName(), deco: myHome(), got: save.got || {} });
}
function netApplyHomes() {
  if (!world) return;
  const mine = HOME.door;
  for (const pr of NET.peers.values()) {
    const h = pr.home;
    if (pr.homeDoor) { delete pr.homeDoor.homeOf; pr.homeDoor = null; }
    if (pr.homeSign) { pr.homeSign.parent && pr.homeSign.parent.remove(pr.homeSign); pr.homeSign = null; }
    if (!h || h.key !== world.key) continue;
    const d = world.doors[h.door];
    if (!d || d === mine) continue;
    d.homeOf = { name: String(h.name || pr.name).slice(0, 12), deco: Object.assign({}, h.deco || {}, { got: h.got || {} }) };
    pr.homeDoor = d;
    pr.homeSign = homeSign(d, `⭐ ${d.homeOf.name}네 집`, '#3d9bff');
  }
}

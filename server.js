'use strict';
// 꼬마 놀이터 - 멀티플레이어(WebSocket) + 웹 서버 (외부 패키지 불필요)
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const PORT = Number(process.env.PORT || 8765);
const ASSETS_DIR = path.join(__dirname, 'assets');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const clients = new Map(); // id -> { id, sock, name, look }
let nextId = 1;

function wsFrame(str) {
  const payload = Buffer.from(str, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.from([0x81, len]);
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x81; header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x81; header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function sendTo(c, obj) {
  if (!c || c.sock.destroyed) return;
  try { c.sock.write(wsFrame(JSON.stringify(obj))); } catch (_) {}
}

function broadcastExcept(skipId, obj) {
  const frame = wsFrame(JSON.stringify(obj));
  for (const [id, c] of clients) {
    if (id !== skipId && !c.sock.destroyed) {
      try { c.sock.write(frame); } catch (_) {}
    }
  }
}

function handleMessage(sender, raw) {
  let d;
  try { d = JSON.parse(raw); } catch (_) { return; }
  if (!d || typeof d !== 'object') return;
  if (d.t === 'ping') { sendTo(sender, { t: 'pong' }); return; }
  if (d.t === 'hi') {
    sender.name = String(d.name || '친구').slice(0, 12);
    sender.look = d.look || {};
    sendTo(sender, { t: 'welcome', id: sender.id });
    for (const [id, other] of clients) {
      if (id !== sender.id && other.name !== null) {
        sendTo(sender, { t: 'hi', id: other.id, name: other.name, look: other.look });
      }
    }
    broadcastExcept(sender.id, { t: 'hi', id: sender.id, name: sender.name, look: sender.look });
    console.log(`[+] #${sender.id} ${sender.name} 입장 (접속자 ${clients.size}명)`);
    return;
  }
  d.id = sender.id;
  broadcastExcept(sender.id, d);
}

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent(req.url.split('?')[0]);
  if (urlPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, players: clients.size }));
    return;
  }
  let fp = path.join(ASSETS_DIR, urlPath === '/' ? 'index.html' : urlPath);
  if (!fp.startsWith(ASSETS_DIR)) { res.writeHead(403); res.end('Forbidden'); return; }
  fs.readFile(fp, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not Found'); return; }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream',
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    });
    res.end(data);
  });
});

server.on('upgrade', (req, sock) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) { sock.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );
  const id = nextId++;
  const client = { id, sock, name: null, look: {} };
  clients.set(id, client);

  let buf = Buffer.alloc(0);
  let fragChunks = [], fragOpcode = 0;
  sock.on('data', chunk => {
    buf = Buffer.concat([buf, chunk]);
    while (buf.length >= 2) {
      const b0 = buf[0], b1 = buf[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f, off = 2;
      if (len === 126) { if (buf.length < 4) break; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) break; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      const maskLen = masked ? 4 : 0;
      if (buf.length < off + maskLen + len) break;
      let payload = buf.subarray(off + maskLen, off + maskLen + len);
      if (masked) {
        const mask = buf.subarray(off, off + 4);
        const out = Buffer.allocUnsafe(len);
        for (let i = 0; i < len; i++) out[i] = payload[i] ^ mask[i % 4];
        payload = out;
      }
      buf = buf.subarray(off + maskLen + len);
      if (opcode === 0x8) { sock.end(); return; }
      if (opcode === 0x9) { try { sock.write(Buffer.from([0x8a, 0])); } catch (_) {} continue; }
      if (opcode === 0xa) continue;
      if (opcode === 0x1 || opcode === 0x2) {
        if (fin) {
          if (opcode === 0x1) handleMessage(client, payload.toString('utf8'));
        } else {
          fragOpcode = opcode;
          fragChunks = [payload];
        }
      } else if (opcode === 0x0 && fragChunks.length) {
        fragChunks.push(payload);
        if (fin) {
          const full = Buffer.concat(fragChunks);
          fragChunks = [];
          if (fragOpcode === 0x1) handleMessage(client, full.toString('utf8'));
        }
      }
    }
  });

  const pingTimer = setInterval(() => {
    if (!sock.destroyed) try { sock.write(Buffer.from([0x89, 0])); } catch (_) {}
  }, 20000);
  const cleanup = () => {
    clearInterval(pingTimer);
    if (!clients.has(id)) return;
    clients.delete(id);
    if (client.name !== null) {
      broadcastExcept(id, { t: 'bye', id });
      console.log(`[-] #${id} ${client.name} 퇴장 (접속자 ${clients.size}명)`);
    }
  };
  sock.on('close', cleanup);
  sock.on('error', cleanup);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`꼬마 놀이터 멀티플레이어 서버 실행 중: http://localhost:${PORT}/city.html`);
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const ni of nets[name]) {
      if (ni.family === 'IPv4' && !ni.internal) {
        console.log(`같은 와이파이/네트워크 접속 주소: http://${ni.address}:${PORT}/city.html`);
      }
    }
  }
});

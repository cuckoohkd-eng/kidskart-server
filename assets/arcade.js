'use strict';
// ===== 옛날 오락실 게임 4가지 (8비트 느낌, 따로 동작해요) =====
const Arcade = (() => {
  const GAMES = {
    brick:  { name: '벽돌깨기', icon: '🧱', color: '#e8384f', help: '◀ ▶ 로 받침대 움직이기 · Ⓐ 공 발사' },
    space:  { name: '우주 대작전', icon: '🚀', color: '#3d6bff', help: '◀ ▶ 로 움직이기 · Ⓐ 쏘기' },
    blocks: { name: '블록 쌓기', icon: '🟦', color: '#34c759', help: '◀ ▶ 이동 · Ⓐ 돌리기 · ▼ 빨리 · Ⓑ 쿵!' },
    snake:  { name: '꼬물꼬물 뱀', icon: '🐍', color: '#ff8a3d', help: '◀ ▶ ▲ ▼ 로 방향 바꾸기 · 사과를 먹어요' },
  };
  const W = 256, H = 224;
  let root = null, cv, g, id = null, opts = null, raf = 0, last = 0, mode = 'title', score = 0, best = 0, hi = 0, game = null, ac = null, t = 0;
  // tap: 아주 짧게 눌러도 다음 화면에서 꼭 한 번은 '눌렸다'고 알아채요
  const btn = { left: 0, right: 0, up: 0, down: 0, a: 0, b: 0 }, tap = { left: 0, right: 0, up: 0, down: 0, a: 0, b: 0 };
  const pressed = k => tap[k];
  const down = k => { if (!btn[k]) tap[k] = 1; btn[k] = 1; };
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ---------- 소리 ----------
  function beep(f, d = 0.08, type = 'square', vol = 0.06, slide = 0) {
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      const o = ac.createOscillator(), gg = ac.createGain(), tt = ac.currentTime;
      o.type = type; o.frequency.setValueAtTime(f, tt); if (slide) o.frequency.exponentialRampToValueAtTime(slide, tt + d);
      gg.gain.setValueAtTime(vol, tt); gg.gain.exponentialRampToValueAtTime(0.0001, tt + d);
      o.connect(gg); gg.connect(ac.destination); o.start(tt); o.stop(tt + d + 0.02);
    } catch (e) {}
  }
  const jingle = (notes, sp = 0.09) => notes.forEach((f, i) => setTimeout(() => beep(f, sp * 1.4), i * sp * 1000));

  // ---------- 글씨 & 그림 ----------
  function txt(s, x, y, color = '#fff', size = 10, align = 'left') {
    g.font = `bold ${size}px "Malgun Gothic","Apple SD Gothic Neo",monospace`;
    g.textAlign = align; g.textBaseline = 'top';
    g.fillStyle = '#000'; g.fillText(s, x + 1, y + 1);
    g.fillStyle = color; g.fillText(s, x, y);
  }
  const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  function sprite(rows, x, y, palette, s = 1) {
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][i];
      if (ch !== '.') rect(x + i * s, y + j * s, s, s, palette[ch]);
    }
  }

  // ---------- 1. 벽돌깨기 ----------
  const ROWC = ['#ff4d6d', '#ff9f1c', '#ffd23f', '#34c759', '#3d9bff', '#a66bff'];
  const brick = {
    init() { this.px = 110; this.pw = 40; this.lives = 3; this.level = 1; this.build(); this.stick(); },
    build() { this.bricks = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 12; c++) this.bricks.push({ x: 20 + c * 18, y: 34 + r * 9, r, on: true }); },
    stick() { this.ball = { x: this.px + this.pw / 2, y: 196, vx: 0, vy: 0, stuck: true }; },
    update(dt) {
      if (btn.left) this.px -= 170 * dt;
      if (btn.right) this.px += 170 * dt;
      this.px = Math.max(8, Math.min(248 - this.pw, this.px));
      const b = this.ball, sp = 1 + (this.level - 1) * 0.12;
      if (b.stuck) {
        b.x = this.px + this.pw / 2; b.y = 196;
        if (pressed('a') || pressed('up')) { b.stuck = false; b.vx = rnd(-60, 60); b.vy = -130 * sp; beep(660); }
        return;
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < 10) { b.x = 10; b.vx = Math.abs(b.vx); beep(330, 0.03); }
      if (b.x > 246) { b.x = 246; b.vx = -Math.abs(b.vx); beep(330, 0.03); }
      if (b.y < 24) { b.y = 24; b.vy = Math.abs(b.vy); beep(330, 0.03); }
      if (b.vy > 0 && b.y >= 199 && b.y <= 206 && b.x >= this.px - 3 && b.x <= this.px + this.pw + 3) {
        const k = (b.x - (this.px + this.pw / 2)) / (this.pw / 2);
        const s = Math.hypot(b.vx, b.vy) * 1.01;
        b.vx = k * s * 0.8; b.vy = -Math.sqrt(Math.max(1, s * s - b.vx * b.vx));
        beep(440, 0.05);
      }
      for (const br of this.bricks) {
        if (!br.on || b.x < br.x - 2 || b.x > br.x + 18 || b.y < br.y - 2 || b.y > br.y + 9) continue;
        br.on = false; b.vy = -b.vy; score += (6 - br.r) * 10; beep(880 - br.r * 60, 0.05);
        break;
      }
      if (this.bricks.every(q => !q.on)) { this.level++; jingle([523, 659, 784, 1047]); this.build(); this.stick(); }
      if (b.y > 224) {
        this.lives--; beep(160, 0.4, 'sawtooth', 0.06, 60);
        if (this.lives <= 0) return over();
        this.stick();
      }
    },
    draw() {
      rect(0, 0, W, H, '#0b0b1e'); rect(0, 20, W, 2, '#666'); rect(4, 20, 2, 204, '#666'); rect(250, 20, 2, 204, '#666');
      for (const br of this.bricks) if (br.on) { rect(br.x, br.y, 17, 8, ROWC[br.r]); rect(br.x, br.y, 17, 2, 'rgba(255,255,255,0.45)'); }
      rect(this.px, 202, this.pw, 6, '#e0e0ff'); rect(this.px, 202, this.pw, 2, '#ffffff');
      rect(this.ball.x - 3, this.ball.y - 3, 6, 6, '#ffffff');
      txt(`점수 ${score}`, 8, 4); txt(`판 ${this.level}`, 128, 4, '#ffd23f', 10, 'center'); txt('♥'.repeat(this.lives), 248, 4, '#ff4d6d', 10, 'right');
      if (this.ball.stuck) txt('Ⓐ 를 눌러 공을 쏴요!', 128, 160, '#9be7ff', 11, 'center');
    },
  };

  // ---------- 2. 우주 대작전 ----------
  const ALIEN = [['..a..a..', '...aa...', '..aaaa..', '.aabbaa.', 'aaaaaaaa', 'a.aaaa.a', 'a.a..a.a', '..a..a..'],
    ['...aa...', '..aaaa..', '.aaaaaa.', 'aa.aa.aa', 'aaaaaaaa', '..a..a..', '.a.aa.a.', 'a.a..a.a']];
  const SHIP = ['....w....', '...www...', '...wbw...', '..wwwww..', '.wwrwrww.', 'wwwwwwwww', 'ww.w.w.ww'];
  const space = {
    init() {
      this.x = 124; this.lives = 3; this.wave = 1; this.cool = 0; this.inv = 0;
      this.stars = Array.from({ length: 50 }, () => [Math.random() * W, Math.random() * H, rnd(10, 40)]);
      this.newWave();
    },
    newWave() {
      this.en = []; this.shots = []; this.eshots = [];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) this.en.push({ x: 30 + c * 24, y: 36 + r * 16, r, on: true });
      this.dir = 1; this.sp = 16 + this.wave * 5;
    },
    update(dt) {
      for (const s of this.stars) { s[1] += s[2] * dt; if (s[1] > H) { s[1] = 0; s[0] = Math.random() * W; } }
      if (btn.left) this.x -= 120 * dt;
      if (btn.right) this.x += 120 * dt;
      this.x = Math.max(8, Math.min(240, this.x));
      this.cool -= dt; this.inv -= dt;
      if ((btn.a || btn.up) && this.cool <= 0 && this.shots.length < 3) { this.shots.push({ x: this.x + 4, y: 196 }); this.cool = 0.3; beep(990, 0.06, 'square', 0.04, 600); }
      for (const s of this.shots) s.y -= 220 * dt;
      this.shots = this.shots.filter(s => s.y > 16);
      let edge = false;
      const alive = this.en.filter(e => e.on);
      for (const e of alive) { e.x += this.dir * this.sp * dt; if (e.x < 6 || e.x > 242) edge = true; }
      if (edge) { this.dir *= -1; for (const e of alive) { e.y += 6; e.x += this.dir * 2; } }
      if (Math.random() < dt * (0.9 + this.wave * 0.25) && alive.length) { const e = alive[Math.random() * alive.length | 0]; this.eshots.push({ x: e.x + 4, y: e.y + 8 }); }
      for (const s of this.eshots) s.y += (70 + this.wave * 8) * dt;
      this.eshots = this.eshots.filter(s => s.y < H);
      for (const s of this.shots) for (const e of alive) {
        if (e.on && s.x > e.x - 1 && s.x < e.x + 9 && s.y > e.y && s.y < e.y + 8) { e.on = false; s.y = -99; score += (4 - e.r) * 10; beep(220, 0.12, 'sawtooth', 0.05, 80); }
      }
      if (this.inv <= 0) for (const s of this.eshots) {
        if (s.x > this.x - 1 && s.x < this.x + 10 && s.y > 196 && s.y < 206) { s.y = 999; this.hit(); break; }
      }
      if (alive.some(e => e.on && e.y > 186)) { this.hit(); this.newWave(); }
      if (!this.en.some(e => e.on)) { this.wave++; jingle([523, 659, 784, 1047]); this.newWave(); }
    },
    hit() { this.lives--; this.inv = 1.5; beep(140, 0.5, 'sawtooth', 0.07, 50); if (this.lives <= 0) over(); },
    draw() {
      rect(0, 0, W, H, '#05051a');
      for (const s of this.stars) rect(s[0], s[1], 1, 1, s[2] > 30 ? '#ffffff' : '#7777aa');
      const pal = [{ a: '#ff4d6d', b: '#ffffff' }, { a: '#ffd23f', b: '#000' }, { a: '#34c759', b: '#fff' }, { a: '#9be7ff', b: '#000' }];
      for (const e of this.en) if (e.on) sprite(ALIEN[(e.r + (t * 2 | 0)) % 2], e.x, e.y, pal[e.r]);
      if (this.inv <= 0 || (t * 10 | 0) % 2) sprite(SHIP, this.x, 198, { w: '#e0e0ff', b: '#3d9bff', r: '#ff4d6d' });
      for (const s of this.shots) rect(s.x, s.y, 2, 6, '#ffe66d');
      for (const s of this.eshots) rect(s.x, s.y, 2, 5, '#ff6fae');
      txt(`점수 ${score}`, 8, 4); txt(`${this.wave}번째 공격`, 128, 4, '#9be7ff', 10, 'center'); txt('🚀'.repeat(0) + '♥'.repeat(this.lives), 248, 4, '#ff4d6d', 10, 'right');
    },
  };

  // ---------- 3. 블록 쌓기 ----------
  const SHAPES = [
    [[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]], [[0, 1, 1], [1, 1, 0]], [[1, 1, 0], [0, 1, 1]], [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]],
  ];
  const BCOL = ['#3dd6ff', '#ffd23f', '#a66bff', '#34c759', '#ff4d6d', '#3d6bff', '#ff8a3d'];
  const CS = 9, BX = 83, BY = 26;
  const blocks = {
    init() { this.grid = Array.from({ length: 20 }, () => Array(10).fill(-1)); this.lines = 0; this.level = 1; this.next = Math.random() * 7 | 0; this.spawn(); this.fall = 0; this.rep = 0; },
    spawn() {
      this.k = this.next; this.next = Math.random() * 7 | 0;
      this.m = SHAPES[this.k].map(r => r.slice()); this.x = 5 - Math.ceil(this.m[0].length / 2); this.y = 0;
      if (this.hits(this.m, this.x, this.y)) over();
    },
    hits(m, x, y) {
      for (let j = 0; j < m.length; j++) for (let i = 0; i < m[j].length; i++) {
        if (!m[j][i]) continue;
        const gx = x + i, gy = y + j;
        if (gx < 0 || gx >= 10 || gy >= 20 || (gy >= 0 && this.grid[gy][gx] >= 0)) return true;
      }
      return false;
    },
    lock() {
      this.m.forEach((r, j) => r.forEach((v, i) => { if (v && this.y + j >= 0) this.grid[this.y + j][this.x + i] = this.k; }));
      let n = 0;
      for (let j = 19; j >= 0; j--) if (this.grid[j].every(v => v >= 0)) { this.grid.splice(j, 1); this.grid.unshift(Array(10).fill(-1)); n++; j++; }
      if (n) { score += [0, 100, 300, 500, 800][n] * this.level; this.lines += n; this.level = 1 + (this.lines / 8 | 0); jingle([660, 880, 1320].slice(0, n + 1), 0.06); }
      else beep(180, 0.06);
      this.spawn();
    },
    update(dt) {
      const mv = d => { if (!this.hits(this.m, this.x + d, this.y)) { this.x += d; beep(300, 0.02, 'square', 0.03); } };
      if (pressed('left')) { mv(-1); this.rep = 0.18; } else if (pressed('right')) { mv(1); this.rep = 0.18; }
      else if (btn.left || btn.right) { this.rep -= dt; if (this.rep <= 0) { mv(btn.left ? -1 : 1); this.rep = 0.06; } }
      if (pressed('a') || pressed('up')) {
        const r = this.m[0].map((_, i) => this.m.map(row => row[i]).reverse());
        for (const k of [0, -1, 1, -2, 2]) if (!this.hits(r, this.x + k, this.y)) { this.m = r; this.x += k; beep(520, 0.03); break; }
      }
      if (pressed('b')) { while (!this.hits(this.m, this.x, this.y + 1)) { this.y++; score += 2; } beep(120, 0.1); this.lock(); return; }
      this.fall += dt * (btn.down ? 12 : 1);
      const iv = Math.max(0.08, 0.75 - this.level * 0.07);
      if (this.fall >= iv) {
        this.fall = 0;
        if (this.hits(this.m, this.x, this.y + 1)) this.lock(); else { this.y++; if (btn.down) score++; }
      }
    },
    cell(x, y, c) { rect(x, y, CS - 1, CS - 1, c); rect(x, y, CS - 1, 2, 'rgba(255,255,255,0.4)'); rect(x, y + CS - 3, CS - 1, 2, 'rgba(0,0,0,0.25)'); },
    draw() {
      rect(0, 0, W, H, '#101030');
      rect(BX - 3, BY - 3, 10 * CS + 6, 20 * CS + 6, '#8a92a3'); rect(BX, BY, 10 * CS, 20 * CS, '#000010');
      for (let j = 0; j < 20; j++) for (let i = 0; i < 10; i++) if (this.grid[j][i] >= 0) this.cell(BX + i * CS, BY + j * CS, BCOL[this.grid[j][i]]);
      let gy = this.y; while (!this.hits(this.m, this.x, gy + 1)) gy++;
      this.m.forEach((r, j) => r.forEach((v, i) => { if (v) { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.strokeRect(BX + (this.x + i) * CS + 0.5, BY + (gy + j) * CS + 0.5, CS - 2, CS - 2); } }));
      this.m.forEach((r, j) => r.forEach((v, i) => { if (v && this.y + j >= 0) this.cell(BX + (this.x + i) * CS, BY + (this.y + j) * CS, BCOL[this.k]); }));
      txt('다음', 206, 30, '#9be7ff', 10, 'center');
      SHAPES[this.next].forEach((r, j) => r.forEach((v, i) => { if (v) this.cell(190 + i * CS, 46 + j * CS, BCOL[this.next]); }));
      txt('점수', 40, 30, '#9be7ff', 10, 'center'); txt(String(score), 40, 44, '#fff', 11, 'center');
      txt('줄', 40, 74, '#9be7ff', 10, 'center'); txt(String(this.lines), 40, 88, '#fff', 11, 'center');
      txt('단계', 40, 118, '#9be7ff', 10, 'center'); txt(String(this.level), 40, 132, '#ffd23f', 11, 'center');
    },
  };

  // ---------- 4. 꼬물꼬물 뱀 ----------
  const SC = 14, SX = 16, SY = 30, NX = 16, NY = 13;
  const snake = {
    init() { this.body = [[5, 6], [4, 6], [3, 6]]; this.dir = [1, 0]; this.want = [1, 0]; this.step = 0; this.iv = 0.16; this.food(); },
    food() { do { this.f = [Math.random() * NX | 0, Math.random() * NY | 0]; } while (this.body.some(([x, y]) => x === this.f[0] && y === this.f[1])); },
    update(dt) {
      const d = this.dir;
      if (btn.left && d[0] !== 1) this.want = [-1, 0];
      else if (btn.right && d[0] !== -1) this.want = [1, 0];
      else if (btn.up && d[1] !== 1) this.want = [0, -1];
      else if (btn.down && d[1] !== -1) this.want = [0, 1];
      this.step += dt;
      if (this.step < this.iv) return;
      this.step = 0; this.dir = this.want;
      const h = this.body[0], n = [(h[0] + this.dir[0] + NX) % NX, (h[1] + this.dir[1] + NY) % NY];
      if (this.body.slice(0, -1).some(([x, y]) => x === n[0] && y === n[1])) { beep(140, 0.5, 'sawtooth', 0.07, 50); return over(); }
      this.body.unshift(n);
      if (n[0] === this.f[0] && n[1] === this.f[1]) { score += 10; this.iv = Math.max(0.07, this.iv - 0.004); beep(880, 0.06); beep(1320, 0.06); this.food(); }
      else this.body.pop();
    },
    draw() {
      rect(0, 0, W, H, '#1d3b1d');
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) rect(SX + i * SC, SY + j * SC, SC, SC, (i + j) % 2 ? '#7fd16a' : '#6cc65a');
      const [fx, fy] = this.f;
      rect(SX + fx * SC + 2, SY + fy * SC + 3, SC - 4, SC - 5, '#ff3b3b'); rect(SX + fx * SC + 6, SY + fy * SC, 3, 4, '#2f8a2f');
      this.body.forEach(([x, y], k) => rect(SX + x * SC + 1, SY + y * SC + 1, SC - 2, SC - 2, k === 0 ? '#2e86de' : k % 2 ? '#54a0ff' : '#48dbfb'));
      const [hx, hy] = this.body[0];
      rect(SX + hx * SC + 3, SY + hy * SC + 3, 3, 3, '#fff'); rect(SX + hx * SC + 8, SY + hy * SC + 3, 3, 3, '#fff');
      txt(`점수 ${score}`, 8, 8); txt(`길이 ${this.body.length}`, 248, 8, '#ffd23f', 10, 'right');
    },
  };
  const IMPL = { brick, space, blocks, snake };

  // ---------- 화면 흐름 ----------
  function over() {
    mode = 'over';
    best = Math.max(best, score);
    if (score > hi) { hi = score; try { localStorage.setItem('arc.hi.' + id, String(hi)); } catch (e) {} }
    jingle([523, 392, 330, 262], 0.14);
  }
  function startGame() { score = 0; game = IMPL[id]; game.init(); mode = 'play'; jingle([523, 659, 784]); }
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    if (mode === 'title') {
      const info = GAMES[id];
      rect(0, 0, W, H, '#0b0b1e');
      for (let i = 0; i < 30; i++) rect((i * 53 + t * 20) % W, (i * 37) % H, 2, 2, '#334');
      txt(info.icon, 128, 36, '#fff', 34, 'center');
      txt(info.name, 128, 86, info.color, 22, 'center');
      txt(info.help, 128, 126, '#cfd6ff', 9, 'center');
      if ((t * 2 | 0) % 2) txt('Ⓐ 버튼을 누르면 시작!', 128, 156, '#ffe66d', 13, 'center');
      txt(`최고 점수 ${hi}`, 128, 192, '#9be7ff', 10, 'center');
      if (pressed('a')) startGame();
    } else if (mode === 'play') {
      game.update(dt);
      if (mode === 'play') game.draw(); else game.draw();
    } else {
      game.draw();
      rect(28, 70, 200, 90, 'rgba(0,0,30,0.85)');
      txt('게임 끝!', 128, 80, '#ff6fae', 18, 'center');
      txt(`점수 ${score}   최고 ${hi}`, 128, 108, '#fff', 11, 'center');
      if ((t * 2 | 0) % 2) txt('Ⓐ 다시 하기 · ✖ 나가기', 128, 134, '#ffe66d', 11, 'center');
      if (pressed('a')) startGame();
    }
    for (const k in tap) tap[k] = 0;
    raf = requestAnimationFrame(frame);
  }

  // ---------- 오락기 화면 ----------
  function build() {
    const st = document.createElement('style');
    st.textContent = `
#arc{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;gap:2vw;padding:2vh 2vw;background:radial-gradient(circle at 50% 40%,#3a2a7a,#120c2c);touch-action:none;user-select:none;-webkit-user-select:none}
#arc.show{display:flex}
#arc .tv{position:relative;height:min(86vh,600px);aspect-ratio:256/224;border-radius:28px;padding:2.4vh;background:linear-gradient(145deg,#4a4e69,#22223b);box-shadow:0 0 0 4px #9a8c98 inset,0 20px 50px rgba(0,0,0,.6)}
#arc canvas{width:100%;height:100%;display:block;border-radius:14px;image-rendering:pixelated;image-rendering:crisp-edges;box-shadow:0 0 30px rgba(120,160,255,.35)}
#arc .pad{display:grid;grid-template-columns:repeat(3,min(14vh,62px));grid-template-rows:repeat(3,min(14vh,62px));gap:4px}
#arc button{border:none;color:#fff;font-family:inherit;font-weight:900;touch-action:none;-webkit-tap-highlight-color:transparent}
#arc .d{background:#2b2d42;border-radius:12px;font-size:min(6vh,26px);box-shadow:0 5px 0 #11121c}
#arc .d.on,#arc .ab.on{transform:translateY(4px);box-shadow:0 1px 0 #11121c}
#arc .abs{display:flex;flex-direction:column;gap:3vh;align-items:center}
#arc .ab{width:min(22vh,92px);height:min(22vh,92px);border-radius:50%;font-size:min(7vh,30px);box-shadow:0 6px 0 #6b0f1a}
#arc .ab.a{background:#e63946}#arc .ab.b{background:#3d6bff;box-shadow:0 6px 0 #1c2f80;width:min(17vh,72px);height:min(17vh,72px)}
#arc .x{position:absolute;right:2vw;top:2vh;padding:1vh 2vw;border-radius:999px;background:rgba(255,255,255,.18);font-size:min(4.6vh,20px)}`;
    document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'arc';
    root.innerHTML = `<div class="pad">
      <span></span><button class="d" data-k="up">▲</button><span></span>
      <button class="d" data-k="left">◀</button><span></span><button class="d" data-k="right">▶</button>
      <span></span><button class="d" data-k="down">▼</button><span></span></div>
      <div class="tv"><canvas width="${W}" height="${H}"></canvas></div>
      <div class="abs"><button class="ab a" data-k="a">A</button><button class="ab b" data-k="b">B</button></div>
      <button class="x">✖ 나가기</button>`;
    document.body.appendChild(root);
    cv = root.querySelector('canvas'); g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    root.querySelectorAll('[data-k]').forEach(el => {
      const k = el.dataset.k;
      el.addEventListener('pointerdown', e => { e.preventDefault(); down(k); el.classList.add('on'); try { el.setPointerCapture(e.pointerId); } catch (_) {} });
      const up = () => { btn[k] = 0; el.classList.remove('on'); };
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(tp => el.addEventListener(tp, up));
    });
    root.querySelector('.x').addEventListener('click', close);
    const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyZ: 'a', Space: 'a', KeyX: 'b' };
    window.addEventListener('keydown', e => { if (!isOpen()) return; if (KEYS[e.code]) { down(KEYS[e.code]); e.preventDefault(); } if (e.code === 'Escape') close(); }, true);
    window.addEventListener('keyup', e => { if (KEYS[e.code]) btn[KEYS[e.code]] = 0; }, true);
  }
  function open(gameId, o) {
    if (!root) build();
    id = GAMES[gameId] ? gameId : 'brick'; opts = o || {};
    try { hi = parseInt(localStorage.getItem('arc.hi.' + id) || '0', 10) || 0; } catch (e) { hi = 0; }
    mode = 'title'; score = 0; best = 0; t = 0;
    for (const k in btn) btn[k] = tap[k] = 0;
    root.classList.add('show');
    last = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
    beep(660, 0.1); setTimeout(() => beep(990, 0.12), 100);
  }
  function close() {
    if (!isOpen()) return;
    root.classList.remove('show'); cancelAnimationFrame(raf);
    const played = best > 0 || mode !== 'title';
    if (opts && opts.onExit) opts.onExit({ id, best: Math.max(best, score), played });
  }
  const isOpen = () => !!root && root.classList.contains('show');
  return { GAMES, open, close, isOpen };
})();

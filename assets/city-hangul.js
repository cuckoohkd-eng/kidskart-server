'use strict';
// ===== 꼬마 시티 탐험 (한글 공부): 🔊 읽어 주기 · 🍎 자음·모음 카드 · ✍️ 따라 쓰기 · ❓ 글자 퀴즈 (맞혀야 계속 놀아요) =====
save.ko = save.ko && typeof save.ko === 'object' ? save.ko : {};
const KS = save.ko;
if (!Array.isArray(KS.cards)) KS.cards = [];
if (KS.every === undefined) KS.every = 5;          // 퀴즈 간격(분), 0이면 끄기
if (KS.read === undefined) KS.read = true;          // 읽어 주기
if (!KS.mode) KS.mode = 'auto';                     // auto | jamo | easy | hard
KS.lv = KS.lv | 0; KS.right = KS.right | 0; KS.written = KS.written | 0;

// ---------- 🔊 읽어 주기 ----------
const KO = { open: false, acc: 0, q: null, wrong: 0, streak: 0, cardsW: null, cards: [], wr: null, popT: 0 };
const koClean = t => String(t || '').replace(/[\p{Extended_Pictographic}‍️⭐⬆⬇⤴⤵]/gu, ' ').replace(/\(([^)]*)\)/g, ' $1 ').replace(/[·•…~]/g, ' ').replace(/\s+/g, ' ').trim();
let koLast = '', koLastT = 0;
// 기계가 잘못 읽는 글자를 고쳐요: ㄱ → 기역, ㅏ → 아, 3/24 → 24개 중 3개
const KO_JNAME = { 'ㄲ': '쌍기역', 'ㄸ': '쌍디귿', 'ㅃ': '쌍비읍', 'ㅆ': '쌍시옷', 'ㅉ': '쌍지읒' };
function koReadable(t) {
  return t.replace(/(\d+)\s*\/\s*(\d+)/g, '$2개 중에 $1개').replace(/[ㄱ-ㅎㅏ-ㅣ]/g, ch => {
    const j = typeof JAMO !== 'undefined' && JAMO.find(x => x[0] === ch); return ' ' + (j ? j[1] : KO_JNAME[ch] || ch) + ' ';
  }).replace(/[!?]+/g, m => m[0] + ' ').replace(/\s+/g, ' ').trim();
}
let koVoice = null;
function koPickVoice() {
  if (koVoice || !window.speechSynthesis) return koVoice;
  const vs = speechSynthesis.getVoices().filter(v => /^ko/i.test(v.lang));
  koVoice = vs.find(v => /google/i.test(v.name)) || vs.find(v => /online|natural/i.test(v.name)) || vs.find(v => v.localService) || vs[0] || null;
  return koVoice;
}
// 목소리가 나오는 동안 배경 음악을 작게 해서 또렷하게 들려요
let koDuckT = 0;
function koDuck(sec) {
  try {
    if (!Snd.ac || !Snd.mus) return;
    Snd.mus.gain.setTargetAtTime(0.04, Snd.ac.currentTime, 0.08);
    clearTimeout(koDuckT); koDuckT = setTimeout(function back() {
      if ((window.SupertonicTTS && SupertonicTTS.isSpeaking()) || (window.AndroidTTS && AndroidTTS.isSpeaking && AndroidTTS.isSpeaking())) { koDuckT = setTimeout(back, 400); return; }
      Snd.mus.gain.setTargetAtTime(0.22, Snd.ac.currentTime, 0.3);
    }, sec * 1000);
  } catch (e) {}
}
// 여러 말을 이어서 읽어요: [['ko', '정답!'], ['en', 'apple']]
function koSpeakSeq(parts, force, opt) {
  if (!KS.read && !force) return;
  const ps = parts.map(([lg, t]) => [lg, lg === 'en' ? String(t) : koReadable(koClean(t))]).filter(p => p[1]);
  if (!ps.length) return;
  koLast = ps.map(p => p[1]).join('|'); koLastT = Date.now();
  koDuck(0.8 + ps.reduce((n, p) => n + p[1].length, 0) * 0.2);
  try {
    if (window.SupertonicTTS && SupertonicTTS.isReady() && SupertonicTTS.speakSeq(ps, opt)) return;
    if (window.AndroidTTS && AndroidTTS.isReady()) {
      if (AndroidTTS.speakLang) ps.forEach((p, i) => AndroidTTS.speakLang(p[1], p[0] === 'en' ? 0.8 : 0.9, p[0], i > 0));
      else AndroidTTS.speak(ps.map(p => p[1]).join('. '), 0.9);
      return;
    }
    if (window.speechSynthesis) {
      speechSynthesis.cancel();
      for (const [lg, t] of ps) {
        const u = new SpeechSynthesisUtterance(t); u.lang = lg === 'en' ? 'en-US' : 'ko-KR'; u.rate = lg === 'en' ? 0.8 : 0.9; u.pitch = 1;
        const v = lg === 'en' ? speechSynthesis.getVoices().find(v => /^en[-_]US/i.test(v.lang)) : koPickVoice(); if (v) u.voice = v;
        speechSynthesis.speak(u);
      }
    }
  } catch (e) {}
}
function koSpeak(text, force, opt) {
  if (!KS.read && !force) return;
  const t = koReadable(koClean(text)); if (!t) return;
  const now = Date.now(); if (t === koLast && now - koLastT < 1200) return; koLast = t; koLastT = now;
  koDuck(0.6 + t.length * 0.2);
  try {
    if (window.SupertonicTTS && SupertonicTTS.isReady() && SupertonicTTS.speak(t, opt)) return;
    if (window.AndroidTTS && AndroidTTS.isReady()) { AndroidTTS.speak(t, 0.9); return; }
    if (window.speechSynthesis) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR'; const v = koPickVoice(); if (v) u.voice = v; u.rate = 0.9; u.pitch = 1.0; speechSynthesis.speak(u); }
  } catch (e) {}
}
if (window.speechSynthesis) try { speechSynthesis.onvoiceschanged = () => { koVoice = null; koPickVoice(); }; } catch (e) {}
// 글자를 한 자씩 반짝반짝 (읽는 순서대로)
function koHighlight(el, perChar = 0.24) {
  const txt = el.textContent; el.textContent = '';
  const spans = [];
  for (const ch of txt) { const s = document.createElement('span'); s.textContent = ch; el.appendChild(s); if (/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(ch)) spans.push(s); }
  spans.forEach((s, i) => { setTimeout(() => s.classList.add('kohl'), 120 + i * perChar * 1000); });
}
// toast·sheet는 city-play.js(맨 마지막에 읽혀요)에 있어서, 모든 글이 읽힌 뒤에 이어 붙여요
window.addEventListener('DOMContentLoaded', () => {
  const _toast = toast;
  toast = function (t) { _toast(t); const el = $('toast'); if (KS.read) { koSpeak(t); koHighlight(el); } };
  const _sheet = sheet;
  sheet = function (title, opts) { _sheet(title, opts); if (KS.read && !KO.open) koSpeak(title); };
});
// 버튼을 누르면 글자를 읽어 줘요
document.addEventListener('pointerdown', e => {
  if (!KS.read) return;
  const el = e.target.closest && e.target.closest('.act, .opt, #menuChip, .pill, .cta, #bHome, .koc, .kocard');
  if (!el || el.closest('#ko') || ['qBtn', 'callBtn', 'srvBtn', 'bJump', 'bRun', 'bUp', 'bDown', 'bHorn', 'bPow'].includes(el.id)) return;
  const lb = el.querySelector('.lb, .ol'); koSpeak(lb ? lb.textContent : el.textContent);
}, true);

// ---------- 글자와 낱말 ----------
// [글자, 이름, 낱말, 그림]
const JAMO = [
  ['ㄱ', '기역', '기차', '🚂'], ['ㄴ', '니은', '나비', '🦋'], ['ㄷ', '디귿', '다람쥐', '🐿️'], ['ㄹ', '리을', '라면', '🍜'], ['ㅁ', '미음', '모자', '🧢'],
  ['ㅂ', '비읍', '바나나', '🍌'], ['ㅅ', '시옷', '사과', '🍎'], ['ㅇ', '이응', '오리', '🦆'], ['ㅈ', '지읒', '자동차', '🚗'], ['ㅊ', '치읓', '치즈', '🧀'],
  ['ㅋ', '키읔', '코끼리', '🐘'], ['ㅌ', '티읕', '토끼', '🐰'], ['ㅍ', '피읖', '포도', '🍇'], ['ㅎ', '히읗', '하마', '🦛'],
  ['ㅏ', '아', '아기', '👶'], ['ㅑ', '야', '야구', '⚾'], ['ㅓ', '어', '어항', '🐠'], ['ㅕ', '여', '여우', '🦊'], ['ㅗ', '오', '오이', '🥒'],
  ['ㅛ', '요', '요요', '🪀'], ['ㅜ', '우', '우유', '🥛'], ['ㅠ', '유', '유령', '👻'], ['ㅡ', '으', '그네', '🎠'], ['ㅣ', '이', '이빨', '🦷'],
];
const WORDS1 = [['공', '⚽'], ['꽃', '🌸'], ['새', '🐦'], ['배', '🍐'], ['눈', '⛄'], ['별', '⭐'], ['달', '🌙'], ['해', '☀️'], ['개', '🐶'], ['소', '🐮'], ['곰', '🐻'], ['귤', '🍊'], ['빵', '🍞'], ['집', '🏠'], ['차', '🚗'], ['게', '🦀']];
const WORDS2 = [['사과', '🍎'], ['포도', '🍇'], ['우유', '🥛'], ['기차', '🚂'], ['나비', '🦋'], ['오리', '🦆'], ['토끼', '🐰'], ['모자', '🧢'], ['하마', '🦛'], ['여우', '🦊'], ['나무', '🌳'], ['아기', '👶'], ['시계', '⏰'], ['치즈', '🧀'], ['버스', '🚌'], ['우산', '☂️'], ['풍선', '🎈'], ['사자', '🦁']];
const WORDS3 = [['바나나', '🍌'], ['강아지', '🐶'], ['고양이', '🐱'], ['자동차', '🚗'], ['코끼리', '🐘'], ['다람쥐', '🐿️'], ['비행기', '✈️'], ['병아리', '🐥'], ['딸기', '🍓'], ['수박', '🍉'], ['기린', '🦒'], ['거북이', '🐢']];
const pick3 = (arr, ans, key = x => x) => { const o = arr.filter(x => key(x) !== key(ans)).sort(() => Math.random() - 0.5).slice(0, 2); return [ans, ...o].sort(() => Math.random() - 0.5); };
const KO_ITEM = { '빵': 'bread', '곰': 'teddy', '풍선': 'balloon', '우유': 'juice' };

// ---------- 화면 ----------
(() => {
  const st = document.createElement('style');
  st.textContent = `
#ko{position:fixed;inset:0;z-index:45;display:none;align-items:center;justify-content:center;background:rgba(40,20,90,.55);padding:2vh 2vw}
#ko.show{display:flex}
#ko .kp{background:linear-gradient(170deg,#fff,#f4efff);border:4px solid #fff;border-radius:28px;box-shadow:0 16px 50px rgba(20,10,60,.5);padding:2vh 2.6vw;max-width:96vw;max-height:96vh;text-align:center;color:#3b2f6b;display:flex;flex-direction:column;align-items:center;gap:1.2vh;overflow:auto}
#ko .kt{font-size:min(5vh,22px);font-weight:900;color:#6c3fd1}
#ko .kbig{font-size:min(24vh,120px);font-weight:900;line-height:1.05;letter-spacing:.06em;color:#2b2f4a}
#ko .kbig.em{font-family:"Segoe UI Emoji","Noto Color Emoji",sans-serif}
#ko .kch{display:flex;gap:2vw;justify-content:center;flex-wrap:wrap}
#ko .koc{min-width:min(30vh,140px);min-height:min(26vh,120px);border-radius:24px;background:#fff;border:4px solid #e3dbff;box-shadow:0 6px 0 #d0c4ff;font-size:min(14vh,64px);font-weight:900;color:#3b2f6b;display:flex;align-items:center;justify-content:center;padding:1vh 1.6vw}
#ko .koc.word{font-size:min(10vh,46px)}
#ko .koc.em{font-family:"Segoe UI Emoji","Noto Color Emoji",sans-serif}
#ko .koc:active{transform:translateY(4px);box-shadow:0 2px 0 #d0c4ff}
#ko .koc.no{animation:koShake .4s;border-color:#ff8fa3}
#ko .koc.yes{background:#d9ffe0;border-color:#34c759}
#ko .koc.hint{animation:koGlow .8s ease-in-out infinite alternate}
#ko .kbar{display:flex;gap:1.4vw;justify-content:center;flex-wrap:wrap}
#ko .kb{border:3px solid #fff;border-radius:999px;padding:1vh 2.4vw;font-size:min(4.4vh,19px);font-weight:900;color:#fff;background:linear-gradient(145deg,#8f6bff,#ff6fae);box-shadow:0 4px 0 #8a3fd1}
#ko .kb.g{background:#eef3ff;color:#556;border-color:#dfe5f3;box-shadow:0 4px 0 #c9d6ef}
#ko .kneed{font-size:min(4vh,17px);font-weight:900;color:#6c3fd1;background:#efe8ff;border-radius:999px;padding:.3vh 1.6vw;display:flex;gap:.5vw;align-items:center}
#ko .kneed i{display:inline-block;width:min(3.2vh,14px);height:min(3.2vh,14px);border-radius:50%;background:#ff6fae;box-shadow:inset 0 -2px 0 rgba(0,0,0,.15)}
#ko .kneed.up{animation:koShake .4s}
#ko .kmsg{font-size:min(4.2vh,18px);font-weight:900;color:#ff4f6d;min-height:1.3em}
#ko canvas{width:min(150vh,90vw);height:auto;max-height:52vh;aspect-ratio:5/2;background:#fffdf6;border-radius:20px;border:4px solid #ffe9a8;touch-action:none}
@keyframes koShake{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
@keyframes koGlow{from{box-shadow:0 6px 0 #34c759,0 0 0 0 rgba(52,199,89,.6)}to{box-shadow:0 6px 0 #34c759,0 0 0 12px rgba(52,199,89,.2)}}
.kohl{color:#ffe066;display:inline-block;transform:scale(1.18);transition:all .15s}
#ko .kbig span{transition:all .15s;display:inline-block}
#ko .kbig .kohl{color:#ff6fae}
.kocard{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%) scale(.6);z-index:42;background:#fff;border:5px solid #ffd23f;border-radius:26px;padding:2vh 4vw;text-align:center;box-shadow:0 14px 40px rgba(0,0,0,.35);opacity:0;transition:all .3s;pointer-events:none;color:#3b2f6b}
.kocard.show{opacity:1;transform:translate(-50%,-50%) scale(1)}
.kocard b{display:block;font-size:min(26vh,120px);line-height:1;color:#e8384f}
.kocard span{display:block;font-size:min(7vh,32px);font-weight:900;margin-top:1vh}
`;
  document.head.appendChild(st);
  const ko = document.createElement('div'); ko.id = 'ko'; ko.innerHTML = '<div class="kp"></div>'; document.body.appendChild(ko);
  const cd = document.createElement('div'); cd.className = 'kocard'; cd.id = 'kocard'; document.body.appendChild(cd);
})();
const kp = () => $('ko').querySelector('.kp');
function koShow(build) { KO.open = true; const p = kp(); p.textContent = ''; build(p); $('ko').classList.add('show'); joyIdle(); }
function koClose() { KO.open = false; $('ko').classList.remove('show'); KO.q = null; KO.wr = null; uiKey = ''; }
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

// ---------- ❓ 글자 퀴즈 ----------
function koLevel() { return KS.mode === 'jamo' ? 0 : KS.mode === 'easy' ? 1 : KS.mode === 'mid' ? 2 : KS.mode === 'hard' ? 3 : clamp(KS.lv, 0, 3); }
function koMakeQ() {
  const lv = koLevel(), r = Math.random();
  if (lv >= 2 && r < 0.22) { const pool = lv >= 3 ? WORDS2.concat(WORDS3) : WORDS1.concat(WORDS2); const w = pick(pool); return { kind: 'write', word: w[0], em: w[1] }; }
  if (lv === 0 || (lv === 1 && r < 0.3)) { const j = pick(JAMO); return { kind: 'jamo', ans: j[0], say: `${j[1]}을 찾아요!`, help: `${j[1]}. ${j[2]}의 ${j[1]}`, choices: pick3(JAMO, j, x => x[0]).map(x => x[0]), show: j[3] }; }
  if (lv === 1) { const w = pick(WORDS1.concat(WORDS2.slice(0, 8))); return { kind: 'pic2word', ans: w[0], show: w[1], say: '이 그림의 글자를 찾아요!', help: w[0], choices: pick3(WORDS1.concat(WORDS2), w, x => x[0]).map(x => x[0]) }; }
  const pool = lv >= 3 ? WORDS2.concat(WORDS3) : WORDS1.concat(WORDS2);
  const w = pick(pool);
  return r < 0.55 ? { kind: 'word2pic', ans: w[1], show: w[0], word: w[0], say: '이 글자는 뭘까요? 그림을 골라요!', help: w[0], choices: pick3(pool, w, x => x[1]).map(x => x[1]) }
                  : { kind: 'pic2word', ans: w[0], show: w[1], say: '이 그림의 글자를 찾아요!', help: w[0], choices: pick3(pool, w, x => x[0]).map(x => x[0]) };
}
// 틀리면 문제가 하나씩 늘어나요 (최대 5문제). 다 맞혀야 다시 놀 수 있어요
const KO_MAX = 5;
function koNeedEl(p) {
  const d = el('div', 'kneed'); d.appendChild(el('span', '', '남은 문제'));
  for (let i = 0; i < KO.need; i++) d.appendChild(el('i'));
  p.appendChild(d); return d;
}
function koNeedUpdate(up) {
  const old = kp().querySelector('.kneed'); if (!old) return;
  const d = koNeedEl(kp()); old.replaceWith(d); if (up) d.classList.add('up');
}
function koQuiz(manual, cont) {
  if (!cont) { KO.need = 1; KO.manual = !!manual; }
  manual = KO.manual;
  const q = KO.q = koMakeQ(); KO.wrong = 0; KO.wr = null;
  if (q.kind === 'write') { koWrite(q.word, q.em, true); return; }
  koShow(p => {
    const sj = q.subj || '🔤 한글';
    p.appendChild(el('div', 'kt', KO.jail ? `🚔 유치장! 문제를 다 풀면 풀려나요 (${sj})` : manual ? `❓ ${sj} 퀴즈!` : `⏸️ 잠깐! ${sj} 문제를 맞혀야 다시 놀 수 있어요`));
    koNeedEl(p);
    const big = el('div', q.bigCls || ('kbig' + (q.kind === 'pic2word' ? ' em' : '')), q.kind === 'jamo' || q.listen ? '🔊' : q.show); if (q.kind === 'jamo' || q.listen) big.classList.add('em'); p.appendChild(big);
    const ch = el('div', 'kch');
    for (const c of q.choices) {
      const b = el('button', q.chCls || ('koc' + (q.kind === 'word2pic' ? ' em' : q.kind === 'pic2word' ? ' word' : '')), c);
      b.addEventListener('click', () => koAnswer(b, c));
      ch.appendChild(b);
    }
    p.appendChild(ch);
    p.appendChild(el('div', 'kmsg', ''));
    const bar = el('div', 'kbar');
    const again = el('button', 'kb g', '🔊 다시 듣기'); again.addEventListener('click', () => koSayQ(q)); bar.appendChild(again);
    if (manual) { const x = el('button', 'kb g', '그만할래요'); x.addEventListener('click', () => { koClose(); }); bar.appendChild(x); }
    p.appendChild(bar);
  });
  setTimeout(() => koSayQ(q), 250);
  Snd.bell();
}
// 문제 읽어 주기 (영어 낱말은 영어 목소리로)
function koSayQ(q) { if (q.sayParts) koSpeakSeq(q.sayParts, true); else koSpeak(q.say, true); }
function koAnswer(btn, c) {
  const q = KO.q; if (!q) return;
  const box = kp(), msg = box.querySelector('.kmsg');
  if (c === q.ans) {
    btn.classList.add('yes'); Snd.fanfare();
    const first = KO.wrong === 0;
    if (first) { KO.streak++; KS.right++; if (KS.mode === 'auto' && KO.streak >= 4 && KS.lv < 3) { KS.lv++; KO.streak = 0; setTimeout(() => toast('🎉 실력이 쑥! 다음 단계로 올라가요'), 1500); } }
    store();
    const word = q.kind === 'jamo' ? q.help : q.help;
    msg.style.color = '#34c759'; msg.textContent = `정답! ${q.okText !== undefined ? q.okText : q.kind === 'jamo' ? q.ans : q.help} 👏`;
    if (q.kind === 'word2pic') { const big = box.querySelector('.kbig'); koHighlight(big, 0.45); }
    save.stars = (save.stars | 0) + 1; store(); if (typeof renderMission === 'function') renderMission();
    KO.q = null; KO.need = Math.max(0, KO.need - 1);
    if (KO.need > 0) {
      if (q.en) koSpeakSeq([['ko', '정답!'], ['en', q.en], ['ko', `이제 ${KO.need}문제 남았어요`]], true); else koSpeak(`정답! ${word}. 이제 ${KO.need}문제 남았어요`, true);
      msg.textContent += ` 이제 ${KO.need}문제 남았어요`;
      koNeedUpdate(false);
      setTimeout(() => { if (KO.open) koQuiz(KO.manual, true); }, 2300);
    } else {
      if (q.en) koSpeakSeq([['ko', '정답!'], ['en', q.en]], true); else koSpeak(`정답! ${word}`, true);
      setTimeout(() => { koClose(); KO.acc = 0; toast('⭐ 공부 박사! 계속 놀아요 😊'); }, 1900);
    }
    return;
  }
  KO.wrong++; KO.streak = 0; btn.classList.add('no'); setTimeout(() => btn.classList.remove('no'), 450); Snd.bump();
  if (KS.mode === 'auto' && KO.wrong >= 3 && KS.lv > 0 && !q.down) { q.down = 1; KS.lv--; store(); }
  const grew = KO.need < KO_MAX; if (grew) KO.need++;
  koNeedUpdate(true);
  msg.style.color = '#ff4f6d';
  msg.textContent = (grew ? `땡! 문제가 하나 늘었어요 (${KO.need}문제). ` : '땡! ') + (KO.wrong >= 2 ? '반짝이는 답을 잘 보고 눌러요 ✨' : '천천히 잘 보고 골라요 😊');
  if (KO.wrong >= 2) {
    for (const b of box.querySelectorAll('.koc')) if (b.textContent === q.ans) b.classList.add('hint');
    const big = box.querySelector('.kbig'); if (q.kind === 'word2pic') koHighlight(big, 0.45);
    if (q.hintParts) koSpeakSeq(q.hintParts, true); else koSpeak(q.hintSay || (q.kind === 'jamo' ? q.help : `${q.help}. ${q.help}를 찾아요`), true);
  } else koSpeak(grew ? `땡! 문제가 하나 늘었어요. 이제 ${KO.need}문제 풀어야 해요. 천천히 잘 보고 골라요` : '땡! 천천히 잘 보고 골라요', true);
}

// ---------- ✍️ 따라 쓰기 ----------
function koWrite(word, em, gate) {
  if (gate && !(KO.need > 0)) KO.need = 1;
  KO.wr = { word, em, gate, strokes: 0 };
  koShow(p => {
    p.appendChild(el('div', 'kt', gate ? `⏸️ 잠깐! "${word}"를 따라 써야 다시 놀 수 있어요 ✍️` : `✍️ "${word}" 따라 쓰기`));
    if (gate) koNeedEl(p);
    const cv = el('canvas'); cv.width = 1000; cv.height = 400; p.appendChild(cv);
    p.appendChild(el('div', 'kmsg', ''));
    const bar = el('div', 'kbar');
    const b1 = el('button', 'kb g', '🔊 듣기'); b1.addEventListener('click', () => koSpeak(word, true));
    const b2 = el('button', 'kb g', '🧽 지우기'); b2.addEventListener('click', () => koDrawGuide(cv));
    const b3 = el('button', 'kb', '✨ 다 썼어요!'); b3.addEventListener('click', () => koCheck(cv));
    bar.append(b1, b2, b3);
    if (!gate) { const b4 = el('button', 'kb g', '그만할래요'); b4.addEventListener('click', koClose); bar.appendChild(b4); }
    p.appendChild(bar);
    koDrawGuide(cv); koPen(cv);
  });
  setTimeout(() => koSpeak(`${word}. 점선을 따라 ${word}를 써 봐요!`, true), 250);
}
function koGuideFont(n) { return `900 ${n <= 1 ? 300 : n === 2 ? 270 : 220}px "Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif`; }
function koDrawGuide(cv) {
  const g = cv.getContext('2d'), w = KO.wr.word;
  g.clearRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, cv.width, cv.height);
  g.strokeStyle = '#ffe9a8'; g.lineWidth = 3; g.setLineDash([]); g.beginPath(); g.moveTo(0, 200); g.lineTo(1000, 200); g.stroke();
  g.font = koGuideFont([...w].length); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#ece6ff'; g.fillText(w, 500, 215);
  g.setLineDash([10, 10]); g.lineWidth = 4; g.strokeStyle = '#b8a8ff'; g.strokeText(w, 500, 215); g.setLineDash([]);
  g.font = '64px "Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'left'; g.fillText(KO.wr.em, 20, 60);
  KO.wr.ink = document.createElement('canvas'); KO.wr.ink.width = 1000; KO.wr.ink.height = 400;
}
function koPen(cv) {
  let down = false, last = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1000, (e.clientY - r.top) / r.height * 400]; };
  const line = (a, b) => { for (const c of [cv.getContext('2d'), KO.wr.ink.getContext('2d')]) { c.strokeStyle = c.canvas === cv ? '#ff6fae' : '#000'; c.lineWidth = 34; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); down = true; last = pos(e); line(last, [last[0] + 0.1, last[1]]); KO.wr.strokes++; try { cv.setPointerCapture(e.pointerId); } catch (_) {} Snd.tone(600, 0.04, 'triangle', 0.04); });
  cv.addEventListener('pointermove', e => { if (!down) return; const p = pos(e); line(last, p); last = p; });
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, () => { down = false; }));
}
function koCoverage() {
  const w = KO.wr.word, m = document.createElement('canvas'); m.width = 1000; m.height = 400;
  const g = m.getContext('2d'); g.font = koGuideFont([...w].length); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#000'; g.fillText(w, 500, 215);
  const t = g.getImageData(0, 0, 1000, 400).data, d = KO.wr.ink.getContext('2d').getImageData(0, 0, 1000, 400).data;
  let tgt = 0, hit = 0, ink = 0;
  for (let i = 3; i < t.length; i += 16) { const a = t[i] > 100, b = d[i] > 100; if (a) tgt++; if (b) ink++; if (a && b) hit++; }
  return { cover: tgt ? hit / tgt : 0, prec: ink ? hit / ink : 0 };
}
function koCheck(cv) {
  const W = KO.wr, msg = kp().querySelector('.kmsg'), c = koCoverage();
  if (c.cover >= 0.5 && c.prec >= 0.3) {
    Snd.fanfare(); msg.style.color = '#34c759'; msg.textContent = `참 잘 썼어요! ${W.word} ${W.em}`;
    koSpeak(`참 잘 썼어요! ${W.word}!`, true);
    KS.written++; save.stars = (save.stars | 0) + 1; store(); if (typeof renderMission === 'function') renderMission();
    if (W.gate) {
      KO.need = Math.max(0, KO.need - 1);
      if (KO.need > 0) { koNeedUpdate(false); msg.textContent += ` 이제 ${KO.need}문제 남았어요`; setTimeout(() => { if (KO.open) koQuiz(KO.manual, true); }, 2000); return; }
    }
    setTimeout(() => {
      koClose(); KO.acc = 0;
      // 쓴 글자가 진짜로 나타나요!
      const k = KO_ITEM[W.word];
      if (k && ITEMS[k]) takeItem(k);
      if (typeof PK !== 'undefined') PK.fishShow = { e: W.em, t: 2 };
      PS.burst(P.pos.x, P.pos.y + 2, P.pos.z, 60, ['#ffd23f', '#ff8fc8', '#7fe8ff', '#ffffff'], 5); P.cheerT = 1.6;
      toast(`✍️ "${W.word}"를 썼더니 ${W.em}가 나타났어요! ⭐ +1`);
    }, 1500);
  } else {
    Snd.bump(); msg.style.color = '#ff4f6d';
    msg.textContent = c.cover < 0.5 ? '조금 더 점선을 따라 꼼꼼히 써 볼까요? ✍️' : '점선 밖으로 너무 많이 나갔어요! 천천히~';
    koSpeak(msg.textContent, true);
    if (W.gate && W.strokes > 0 && KO.need < KO_MAX) { KO.need++; koNeedUpdate(true); msg.textContent = `문제가 하나 늘었어요 (${KO.need}문제). ` + msg.textContent; }
    W.strokes = 0;
  }
}

// ---------- 🍎 자음·모음 카드 (마을에 숨어 있어요) ----------
const cardTex = {};
function cardMat(ch) {
  if (cardTex[ch]) return cardTex[ch];
  const t = canvasTex(128, 160, g => {
    g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect ? g.roundRect(4, 4, 120, 152, 18) : g.rect(4, 4, 120, 152); g.fill();
    g.lineWidth = 6; g.strokeStyle = '#ffd23f'; g.stroke();
    g.fillStyle = /[ㅏ-ㅣ]/.test(ch) ? '#3d9bff' : '#e8384f'; g.font = '900 96px "Malgun Gothic","Noto Sans KR",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 64, 84);
  });
  return cardTex[ch] = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide });
}
function koCardsBuild() {
  KO.cardsW = world;
  for (const c of KO.cards) if (c.m.parent) c.m.parent.remove(c.m);
  KO.cards = [];
  const r = srand(777 + wonHash(world.key)), geo = new THREE.PlaneGeometry(0.9, 1.12);
  JAMO.forEach(([ch], i) => {
    if (KS.cards.includes(ch)) return;
    const s = wonSpot(r, 'ground'); if (!s) return;
    const m = new THREE.Mesh(geo, cardMat(ch)); m.position.set(s[0], s[1] + 1.1, s[2]); world.group.add(m);
    KO.cards.push({ ch, m, x: s[0], y: s[1] + 1.1, z: s[2], i });
  });
}
function koCardPop(j) {
  const cd = $('kocard'); cd.innerHTML = '';
  const b = document.createElement('b'); b.textContent = j[0]; cd.appendChild(b);
  const sp = document.createElement('span'); sp.textContent = `${j[1]}! ${j[3]} ${j[2]}의 ${j[0]}`; cd.appendChild(sp);
  cd.classList.add('show'); KO.popT = 2.6;
  koSpeak(`${j[1]}! ${j[2]}의 ${j[1]}!`, true);
}
function koCardsTick(dt) {
  if (!inTown()) return;
  for (let k = KO.cards.length - 1; k >= 0; k--) {
    const c = KO.cards[k];
    c.m.rotation.y += dt * 1.8; c.m.position.y = c.y + Math.sin(time * 2 + c.i) * 0.15;
    if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 1.6 && Math.abs(c.y - 1.1 - P.pos.y) < 2.5 && P.mode !== 'drive') {
      c.m.parent.remove(c.m); KO.cards.splice(k, 1);
      if (!KS.cards.includes(c.ch)) KS.cards.push(c.ch);
      save.stars = (save.stars | 0) + 1; store(); if (typeof renderMission === 'function') renderMission();
      Snd.harvest(); P.cheerT = 1.4; PS.burst(c.x, c.y, c.z, 50, ['#ffd23f', '#ff8fc8', '#ffffff'], 5);
      koCardPop(JAMO.find(j => j[0] === c.ch));
      if (KS.cards.length === JAMO.length) setTimeout(() => { Snd.fanfare(); save.stars = (save.stars | 0) + 15; store(); toast('🏆 자음·모음 카드 24장을 다 모았어요! 한글 박사 ⭐ +15'); }, 2800);
    } else if (Math.random() < dt * 3 && Math.hypot(c.x - P.pos.x, c.z - P.pos.z) < 30) PS.emit(c.x + rand(-0.4, 0.4), c.y + rand(-0.4, 0.5), c.z + rand(-0.4, 0.4), 0, 0.6, 0, 0.7, '#fff2a8');
  }
}
function koAlbum() {
  koShow(p => {
    p.appendChild(el('div', 'kt', `🔤 한글 카드 (${KS.cards.length} / ${JAMO.length}) · 누르면 읽어 줘요`));
    const grid = el('div', 'kch'); grid.style.maxWidth = '92vw';
    for (const j of JAMO) {
      const got = KS.cards.includes(j[0]), b = el('button', 'koc', got ? j[0] : '❓');
      b.style.minWidth = b.style.minHeight = 'min(13vh,60px)'; b.style.fontSize = 'min(8vh,36px)';
      b.addEventListener('click', () => { if (got) { koSpeak(`${j[1]}. ${j[2]}의 ${j[1]}`, true); b.textContent = j[3]; setTimeout(() => { b.textContent = j[0]; }, 1200); } else koSpeak('아직 못 찾은 카드예요. 마을에서 찾아봐요!', true); });
      grid.appendChild(b);
    }
    p.appendChild(grid);
    const bar = el('div', 'kbar'), x = el('button', 'kb', '닫기'); x.addEventListener('click', koClose); bar.appendChild(x); p.appendChild(bar);
  });
}

// ---------- ⚙️ 설정 (어른 확인) ----------
function koGate(then) {
  const a = 6 + Math.floor(Math.random() * 4), b = 5 + Math.floor(Math.random() * 5), ans = a + b;
  const ch = [ans, ans + 2, ans - 3].sort(() => Math.random() - 0.5);
  koShow(p => {
    p.appendChild(el('div', 'kt', '👨‍👩‍👧 엄마 아빠 확인'));
    p.appendChild(el('div', 'kbig', `${a} + ${b} = ?`)).style.fontSize = 'min(14vh,64px)';
    const row = el('div', 'kch');
    for (const n of ch) { const bt = el('button', 'koc', String(n)); bt.addEventListener('click', () => { if (n === ans) { koClose(); then(); } else { Snd.bump(); bt.classList.add('no'); setTimeout(() => koClose(), 500); } }); row.appendChild(bt); }
    p.appendChild(row);
    const bar = el('div', 'kbar'), x = el('button', 'kb g', '닫기'); x.addEventListener('click', koClose); bar.appendChild(x); p.appendChild(bar);
  });
}
function koSettings() {
  const ev = KS.every, md = KS.mode;
  sheet('⚙️ 한글 공부 설정', [
    { icon: '⏰', label: '글자 퀴즈 간격', sub: ev ? `${ev}분마다 퀴즈를 맞혀야 계속 놀아요` : '꺼져 있어요 (OFF)', fn: () => setTimeout(() => sheet('⏰ 몇 분마다 퀴즈를 할까요?', [0, 1, 3, 5, 10, 15].map(m => ({ icon: m ? '⏰' : '🚫', label: m ? `${m}분마다` : 'OFF (끄기)', sub: m ? '맞혀야 다시 놀아요' : '퀴즈 없이 놀아요', on: m === KS.every, fn: () => { KS.every = m; KO.acc = 0; store(); toast(m ? `⏰ ${m}분마다 글자 퀴즈가 나와요` : '🚫 글자 퀴즈를 껐어요'); } }))), 60) },
    { icon: '📈', label: '난이도', sub: { auto: '자동 (잘하면 올라가요)', jamo: '1단계 아주 쉬움', easy: '2단계 쉬움', mid: '3단계 보통', hard: '4단계 어려움' }[md] || '자동', fn: () => setTimeout(() => sheet('📈 난이도', [['auto', '🤖', '자동', '잘하면 한 단계씩 올라가요'], ['jamo', '1️⃣', '1단계 아주 쉬움', '자음·모음 / 1~5 세기 / 알파벳'], ['easy', '2️⃣', '2단계 쉬움', '글자 합치기 / 10까지 / 색깔·숫자'], ['mid', '3️⃣', '3단계 보통', '빠진 글자 / 더하기·빼기 / 낱말'], ['hard', '4️⃣', '4단계 어려움', '긴 낱말 / 20까지 / 영어 읽기']].map(([k, ic, lb, sub]) => ({ icon: ic, label: lb, sub, on: k === KS.mode, fn: () => { KS.mode = k; store(); toast(`📈 난이도: ${lb}`); } }))), 60) },
    { icon: KS.read ? '🔊' : '🔇', label: '글자 읽어 주기', sub: KS.read ? '켜짐: 버튼과 글을 읽어 줘요' : '꺼짐', on: KS.read, fn: () => { KS.read = !KS.read; store(); toast(KS.read ? '🔊 글자를 읽어 줘요' : '🔇 읽어 주기를 껐어요'); } },
  ]);
}
function koMenu() {
  const ev = KS.every;
  sheet('🔤 한글 공부', [
    { icon: '🔤', label: '한글 카드 도감', sub: `${KS.cards.length} / ${JAMO.length}장 모았어요`, fn: () => setTimeout(koAlbum, 60) },
    { icon: '✍️', label: '글자 따라 쓰기', sub: '쓰면 진짜로 나타나요!', fn: () => setTimeout(() => { const pool = koLevel() >= 2 ? WORDS2 : WORDS1.concat(WORDS2.slice(0, 6)); const w = pick(pool); koWrite(w[0], w[1], false); }, 60) },
    { icon: '❓', label: '글자 퀴즈 풀기', sub: '맞히면 ⭐ +1', fn: () => setTimeout(() => koQuiz(true), 60) },
    { icon: '🧭', label: '가까운 카드 찾기', sub: KO.cards.length ? '화살표가 알려 줘요' : '이 마을 카드는 다 찾았어요', fn: () => { let b = null, bd = 1e9; for (const c of KO.cards) { const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z); if (d < bd) { bd = d; b = c; } } if (b) { WON.guide = { x: b.x, y: b.y + 1.2, z: b.z }; WON.guideT = 90; toast('🧭 화살표를 따라가면 한글 카드가 있어요!'); } else toast('🏆 이 마을 카드는 다 찾았어요! 다른 마을로 가 봐요'); } },
    { icon: '⚙️', label: '설정 (어른)', sub: ev ? `퀴즈 ${ev}분마다` : '퀴즈 OFF', fn: () => setTimeout(() => koGate(koSettings), 60) },
  ]);
}

// ---------- 매 프레임 ----------
function koTick(dt) {
  if (KO.popT > 0 && (KO.popT -= dt) <= 0) $('kocard').classList.remove('show');
  if (!world) return;
  if (KO.cardsW !== world) koCardsBuild();
  if (!playing) return;
  koCardsTick(dt);
  if (KO.open || !KS.every) return;
  const busy = blocked() || SPACE.busy || P.mode === 'elev' || P.mode === 'rocket' || P.mode === 'transform' || $('fade').classList.contains('on') || (typeof Arcade !== 'undefined' && Arcade.isOpen && Arcade.isOpen());
  if (busy) return;
  KO.acc += dt;
  if (KO.acc >= KS.every * 60) { KO.acc = 0; koQuiz(false); }
}
// 이어 붙이기
{
  const _wm = wonMenu;
  wonMenu = function () { const o = _wm(); if (!o.length) return o; o.unshift({ icon: '🔤', label: '한글 공부', sub: `카드 ${KS.cards.length}/${JAMO.length} · 퀴즈`, fn: koMenu }); return o; };
}
// 첫 화면에 "한글 공부" 버튼
window.addEventListener('DOMContentLoaded', () => {
  const foot = document.querySelector('.mfoot'); if (!foot) return;
  const b = document.createElement('button'); b.className = 'pill'; b.id = 'koBtn'; b.textContent = '🔤 한글 공부';
  b.addEventListener('click', () => { Snd.init(); Snd.click(); koGate(koSettings); });
  foot.insertBefore(b, foot.firstChild);
});

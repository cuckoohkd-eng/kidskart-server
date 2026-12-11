'use strict';
// ===== 꼬마 시티 탐험 (공부하기): 🔤 한글 · 🔢 수학 · 🔠 영어 =====
// 설정(어른 확인)에서 공부할 과목을 골라요. 여러 개를 고르면 번갈아 문제가 나와요.
if (!Array.isArray(KS.subj) || !KS.subj.length) KS.subj = ['ko'];
const SUBJ = { ko: ['🔤', '한글'], math: ['🔢', '수학'], en: ['🔠', '영어'] };
const subjLabel = k => SUBJ[k][0] + ' ' + SUBJ[k][1];
KO.si = 0;

// ---------- 🔢 수학 ----------
const MATH_THINGS = [['🍎', '사과'], ['🍓', '딸기'], ['🐟', '물고기'], ['⭐', '별'], ['🎈', '풍선'], ['🐥', '병아리'], ['🍪', '쿠키'], ['🚗', '자동차'], ['🌸', '꽃'], ['🍌', '바나나']];
const KNUM = ['영', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
const numChoices = (ans, lo, hi) => {
  const set = new Set([ans]);
  for (let t = 0; set.size < 3 && t < 50; t++) { const d = ans + pick([-2, -1, 1, 2, 3]); if (d >= lo && d <= hi) set.add(d); }
  for (let d = lo; set.size < 3; d++) set.add(d);
  return [...set].sort(() => Math.random() - 0.5).map(String);
};
function mathQ(lv) {
  const [em, nm] = pick(MATH_THINGS), base = { subj: subjLabel('math'), chCls: 'koc word', okText: '', math: true };
  // 0단계: 세기 (1~5) / 1단계: 세기 (1~10)·그림 더하기 / 2단계: 10까지 더하기·빼기 / 3단계: 20까지
  const r = Math.random();
  if (lv === 0 || (lv === 1 && r < 0.5)) {
    const n = 1 + Math.floor(Math.random() * (lv === 0 ? 5 : 10));
    return Object.assign(base, { kind: 'count', ans: String(n), show: em.repeat(n), bigCls: 'kbig em kcount', say: `${nm}가 몇 개일까요? 하나씩 세어 봐요!`, okText: `${n}개`, help: `${n}개`, hintSay: `하나, 둘, 셋… 모두 ${KNUM[n]}! ${n}을 눌러요`, choices: numChoices(n, 1, 10) });
  }
  if (lv === 1) {
    const a = 1 + Math.floor(Math.random() * 4), b = 1 + Math.floor(Math.random() * (5 - a)), n = a + b;
    return Object.assign(base, { kind: 'addpic', ans: String(n), show: `${em.repeat(a)} ➕ ${em.repeat(b)}`, bigCls: 'kbig em kcount', say: `${nm} ${KNUM[a]} 개와 ${KNUM[b]} 개를 더하면 몇 개일까요?`, okText: `${a} 더하기 ${b}는 ${n}`, help: String(n), hintSay: `모두 세어 봐요. ${KNUM[n]}! ${n}을 눌러요`, choices: numChoices(n, 1, 10) });
  }
  const max = lv >= 3 ? 20 : 10, sub = Math.random() < 0.4;
  let a, b, n;
  if (sub) { a = 2 + Math.floor(Math.random() * (max - 1)); b = 1 + Math.floor(Math.random() * Math.min(a - 1, lv >= 3 ? 9 : 5)); n = a - b; }
  else { a = 1 + Math.floor(Math.random() * (max - 2)); b = 1 + Math.floor(Math.random() * Math.min(max - a, lv >= 3 ? 9 : 5)); n = a + b; }
  const op = sub ? '빼기' : '더하기';
  return Object.assign(base, { kind: 'calc', ans: String(n), show: `${a} ${sub ? '−' : '+'} ${b} = ?`, bigCls: 'kbig kcalc', say: `${a} ${op} ${b}는 얼마일까요?`, okText: `${a} ${op} ${b}는 ${n}`, help: String(n), hintSay: `${a} ${op} ${b}는 ${n}이에요. ${n}을 눌러요`, choices: numChoices(n, 0, max) });
}

// ---------- 🔠 영어 ----------
const EN_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const EN_LNAME = ['에이', '비', '씨', '디', '이', '에프', '쥐', '에이치', '아이', '제이', '케이', '엘', '엠', '엔', '오', '피', '큐', '알', '에스', '티', '유', '브이', '더블유', '엑스', '와이', '지'];
const EN_WORDS = [['apple', '🍎', '사과'], ['cat', '🐱', '고양이'], ['dog', '🐶', '강아지'], ['car', '🚗', '자동차'], ['sun', '☀️', '해'], ['star', '⭐', '별'], ['fish', '🐟', '물고기'], ['ball', '⚽', '공'],
  ['bus', '🚌', '버스'], ['bird', '🐦', '새'], ['milk', '🥛', '우유'], ['egg', '🥚', '달걀'], ['tree', '🌳', '나무'], ['moon', '🌙', '달'], ['bear', '🐻', '곰'], ['duck', '🦆', '오리'],
  ['cake', '🍰', '케이크'], ['book', '📖', '책'], ['pig', '🐷', '돼지'], ['cow', '🐮', '소'], ['banana', '🍌', '바나나'], ['rabbit', '🐰', '토끼'], ['flower', '🌸', '꽃'], ['house', '🏠', '집']];
function enQ(lv) {
  const base = { subj: subjLabel('en') }, r = Math.random();
  if (lv === 0 || (lv === 1 && r < 0.35)) {
    const i = Math.floor(Math.random() * (lv === 0 ? 10 : 26)), L = EN_LETTERS[i];
    const pool = EN_LETTERS.slice(0, lv === 0 ? 10 : 26);
    const ch = [L, ...pool.filter(x => x !== L).sort(() => Math.random() - 0.5).slice(0, 2)].sort(() => Math.random() - 0.5);
    return Object.assign(base, { kind: 'enletter', listen: true, ans: L, chCls: 'koc', choices: ch, okText: `${L} (${EN_LNAME[i]})`, help: L, en: L,
      sayParts: [['ko', `알파벳 ${EN_LNAME[i]}를 찾아요!`], ['en', L]], hintParts: [['ko', `${EN_LNAME[i]}! 반짝이는 글자를 눌러요`], ['en', L]] });
  }
  const pool = lv >= 2 ? EN_WORDS : EN_WORDS.slice(0, 16), w = pick(pool);
  if (lv === 1 || r < 0.5) {
    return Object.assign(base, { kind: 'enpic', ans: w[0], show: w[1], bigCls: 'kbig em', chCls: 'koc word', choices: pick3(pool, w, x => x[0]).map(x => x[0]), okText: `${w[1]} ${w[0]} (${w[2]})`, help: w[0], en: w[0],
      sayParts: [['ko', `${w[2]}는 영어로 뭘까요?`]], hintParts: [['ko', `${w[2]}는 영어로`], ['en', w[0]], ['ko', '반짝이는 글자를 눌러요']] });
  }
  return Object.assign(base, { kind: 'enword', ans: w[1], show: w[0], bigCls: 'kbig kenword', chCls: 'koc em', choices: pick3(pool, w, x => x[1]).map(x => x[1]), okText: `${w[0]} = ${w[1]} ${w[2]}`, help: w[0], en: w[0],
    sayParts: [['en', w[0]], ['ko', '어떤 그림일까요?']], hintParts: [['en', w[0]], ['ko', `${w[2]}예요! 반짝이는 그림을 눌러요`]] });
}

// ---------- 🆕 더 다양한 문제 (누리과정: 세기·비교·모양·규칙 / 한글: 글자 합치기·첫소리·빠진 글자 / 영어: 색깔·숫자) ----------
const shuf = a => a.slice().sort(() => Math.random() - 0.5);
const three = (ans, pool) => shuf([ans, ...shuf([...new Set(pool)].filter(x => x !== ans)).slice(0, 2)]);
// 한글 글자 합치기: 자음 + 모음 → 글자
const KO_L = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', KO_V = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const koSyl = (l, v) => String.fromCharCode(0xAC00 + (KO_L.indexOf(l) * 21 + KO_V.indexOf(v)) * 28);
const KO_C = 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'.split(''), KO_VV = 'ㅏㅓㅗㅜㅡㅣ'.split('');
const jName = ch => { const j = JAMO.find(x => x[0] === ch); return j ? j[1] : ch; };
const KO_X = [
  { lv: [1, 3], make: () => {
    const l = pick(KO_C), v = pick(KO_VV), ans = koSyl(l, v);
    const ch = three(ans, [koSyl(pick(KO_C.filter(x => x !== l)), v), koSyl(l, pick(KO_VV.filter(x => x !== v))), koSyl(pick(KO_C), pick(KO_VV))]);
    return { kind: 'combine', subj: '🔤 한글', ans, show: `${l} + ${v} = ?`, bigCls: 'kbig kcalc', chCls: 'koc word', choices: ch, okText: `${l} + ${v} = ${ans}`, help: ans,
      say: `${jName(l)}에 ${jName(v)}를 더하면 어떤 글자일까요?`, hintSay: `${jName(l)}, ${jName(v)}, ${ans}! ${ans}를 눌러요` };
  } },
  { lv: [0, 2], make: () => {
    // 첫소리 찾기: 그림 낱말이 어떤 자음으로 시작해요?
    const j = pick(JAMO.slice(0, 14));
    return { kind: 'first', subj: '🔤 한글', ans: j[0], show: j[3], bigCls: 'kbig em', chCls: 'koc', choices: three(j[0], KO_C), okText: `${j[2]}는 ${j[0]}(${j[1]})로 시작해요`, help: j[0],
      say: `${j[2]}! ${j[2]}는 어떤 글자로 시작할까요?`, hintSay: `${j[2]}의 첫소리는 ${j[1]}! 반짝이는 글자를 눌러요` };
  } },
  { lv: [2, 3], make: lv => {
    // 빠진 글자 찾기
    const pool = lv >= 3 ? WORDS2.concat(WORDS3) : WORDS2, w = pick(pool), cs = [...w[0]], i = Math.floor(Math.random() * cs.length), ans = cs[i];
    const others = [...new Set(pool.flatMap(x => [...x[0]]))].filter(c => c !== ans);
    const show = cs.map((c, k) => k === i ? '□' : c).join('');
    return { kind: 'blank', subj: '🔤 한글', ans, show: `${w[1]} ${show}`, bigCls: 'kbig kcalc', chCls: 'koc word', choices: three(ans, others), okText: `${w[0]} ${w[1]}`, help: w[0],
      say: `${w[0]}! 빈칸에 들어갈 글자를 찾아요`, hintSay: `${w[0]}. ${ans}가 빠졌어요! 반짝이는 글자를 눌러요` };
  } },
];
const SHAPES = [['🔺', '세모'], ['🟥', '네모'], ['🔵', '동그라미'], ['⭐', '별'], ['❤️', '하트']];
const MATH_X = [
  { lv: [0, 1], make: () => {
    // 어느 쪽이 더 많아요?
    const [a, b] = shuf(MATH_THINGS).slice(0, 2); let na = 1 + Math.floor(Math.random() * 6), nb = 1 + Math.floor(Math.random() * 6); if (na === nb) nb = na === 6 ? 5 : na + 1;
    const ans = na > nb ? a[0] : b[0];
    return { kind: 'more', subj: '🔢 수학', ans, show: `${a[0].repeat(na)}\n${b[0].repeat(nb)}`, bigCls: 'kbig em kcount kpre', chCls: 'koc em', choices: shuf([a[0], b[0]]), okText: `${na > nb ? a[1] : b[1]}가 더 많아요`, help: ans,
      say: `${a[1]}와 ${b[1]} 중에 어느 쪽이 더 많을까요?`, hintSay: `하나씩 세어 봐요. ${na > nb ? a[1] : b[1]}가 더 많아요!` };
  } },
  { lv: [0, 1], make: () => {
    const s = pick(SHAPES);
    return { kind: 'shape', subj: '🔢 수학', ans: s[1], show: s[0], bigCls: 'kbig em', chCls: 'koc word', choices: three(s[1], SHAPES.map(x => x[1])), okText: `${s[0]} ${s[1]}`, help: s[1],
      say: '이 모양의 이름은 뭘까요?', hintSay: `${s[1]}예요! 반짝이는 이름을 눌러요` };
  } },
  { lv: [1, 3], make: lv => {
    // 규칙 찾기: 🔴🔵🔴🔵 다음은?
    const set = shuf(['🔴', '🔵', '🟡', '🟢', '🍎', '🍌', '⭐', '🌙']).slice(0, lv >= 2 ? 3 : 2);
    const pat = lv >= 3 && Math.random() < 0.5 ? [set[0], set[0], set[1]] : set, seq = [];
    for (let k = 0; k < (pat.length === 2 ? 5 : 5); k++) seq.push(pat[k % pat.length]);
    const ans = pat[seq.length % pat.length];
    return { kind: 'pattern', subj: '🔢 수학', ans, show: seq.join('') + '❓', bigCls: 'kbig em kcount', chCls: 'koc em', choices: shuf([ans, ...shuf(set.filter(x => x !== ans)).concat(shuf(['🔴', '🔵', '🟡', '🟢', '🍎', '🍌', '⭐', '🌙'].filter(x => !set.includes(x)))).slice(0, 2)]), okText: `다음은 ${ans}`, help: ans,
      say: '규칙을 찾아요! 물음표에는 무엇이 올까요?', hintSay: '소리 내어 따라 해 봐요. 반짝이는 그림을 눌러요' };
  } },
  { lv: [1, 3], make: lv => {
    // 다음 수 (3단계부터 2씩, 5씩, 10씩)
    const step = lv >= 3 ? pick([2, 5, 10]) : lv === 2 ? pick([1, 2]) : 1, a = step === 10 ? 10 * (1 + Math.floor(Math.random() * 4)) : 1 + Math.floor(Math.random() * 10), seq = [a, a + step, a + 2 * step], ans = a + 3 * step;
    return { kind: 'next', subj: '🔢 수학', ans: String(ans), show: `${seq.join(', ')}, ❓`, bigCls: 'kbig kcalc', chCls: 'koc word', choices: three(String(ans), [ans - step, ans + step, ans + 1, ans - 1].filter(x => x >= 0).map(String)), okText: `${seq.join(', ')}, ${ans}`, help: String(ans),
      say: `${seq.join(', ')}, 그다음 수는 뭘까요?`, hintSay: `${step}씩 커져요. ${ans}를 눌러요` };
  } },
  { lv: [1, 3], make: lv => {
    // 가장 큰 수 / 가장 작은 수
    const max = lv >= 3 ? 50 : lv === 2 ? 20 : 10, ns = new Set(); while (ns.size < 3) ns.add(1 + Math.floor(Math.random() * max));
    const arr = shuf([...ns]), big = Math.random() < 0.6, ans = String(big ? Math.max(...arr) : Math.min(...arr));
    return { kind: 'compare', subj: '🔢 수학', ans, show: big ? '가장 큰 수는?' : '가장 작은 수는?', bigCls: 'kbig kenword', chCls: 'koc word', choices: arr.map(String), okText: ans, help: ans,
      say: big ? '세 수 중에 가장 큰 수를 골라요!' : '세 수 중에 가장 작은 수를 골라요!', hintSay: `${ans}! 반짝이는 수를 눌러요` };
  } },
  { lv: [2, 3], make: lv => {
    // 가르기: 10은 3과 몇?
    const tot = lv >= 3 ? 10 + Math.floor(Math.random() * 11) : 5 + Math.floor(Math.random() * 6), a = 1 + Math.floor(Math.random() * (tot - 1)), ans = tot - a;
    return { kind: 'split', subj: '🔢 수학', ans: String(ans), show: `${tot} = ${a} + ❓`, bigCls: 'kbig kcalc', chCls: 'koc word', choices: three(String(ans), [ans - 1, ans + 1, ans + 2, ans - 2].filter(x => x >= 0).map(String)), okText: `${tot}은 ${a}와 ${ans}`, help: String(ans),
      say: `${tot}은 ${a}와 몇으로 나눌 수 있을까요?`, hintSay: `${a}에 ${ans}를 더하면 ${tot}! ${ans}를 눌러요` };
  } },
];
const EN_COLORS = [['red', '🔴', '빨강'], ['blue', '🔵', '파랑'], ['yellow', '🟡', '노랑'], ['green', '🟢', '초록'], ['orange', '🟠', '주황'], ['purple', '🟣', '보라'], ['black', '⚫', '검정'], ['white', '⚪', '하양']];
const EN_NUMS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const EN_X = [
  { lv: [0, 2], make: () => {
    const c = pick(EN_COLORS);
    return { kind: 'encolor', subj: '🔠 영어', ans: c[0], show: c[1], bigCls: 'kbig em', chCls: 'koc word', choices: three(c[0], EN_COLORS.map(x => x[0])), okText: `${c[1]} ${c[0]} (${c[2]})`, help: c[0], en: c[0],
      sayParts: [['ko', `${c[2]}색은 영어로 뭘까요?`]], hintParts: [['ko', `${c[2]}은`], ['en', c[0]], ['ko', '반짝이는 글자를 눌러요']] };
  } },
  { lv: [1, 3], make: lv => {
    const n = 1 + Math.floor(Math.random() * 10), toWord = lv >= 2 && Math.random() < 0.5;
    if (toWord) return { kind: 'ennum', subj: '🔠 영어', ans: String(n), show: EN_NUMS[n], bigCls: 'kbig kenword', chCls: 'koc word', choices: three(String(n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(String)), okText: `${EN_NUMS[n]} = ${n}`, help: String(n), en: EN_NUMS[n],
      sayParts: [['en', EN_NUMS[n]], ['ko', '어떤 숫자일까요?']], hintParts: [['en', EN_NUMS[n]], ['ko', `${n}이에요! 반짝이는 숫자를 눌러요`]] };
    return { kind: 'ennum', subj: '🔠 영어', ans: EN_NUMS[n], show: '⭐'.repeat(n), bigCls: 'kbig em kcount', chCls: 'koc word', choices: three(EN_NUMS[n], EN_NUMS.slice(1)), okText: `${n} = ${EN_NUMS[n]}`, help: EN_NUMS[n], en: EN_NUMS[n],
      sayParts: [['ko', '별이 몇 개일까요? 영어로 골라요!']], hintParts: [['ko', `${n}개! 영어로`], ['en', EN_NUMS[n]]] };
  } },
  { lv: [2, 3], make: () => {
    // 대문자 ↔ 소문자
    const L = pick(EN_LETTERS), ans = L.toLowerCase();
    return { kind: 'enlower', subj: '🔠 영어', ans, show: L, bigCls: 'kbig kenword', chCls: 'koc word', choices: three(ans, EN_LETTERS.map(x => x.toLowerCase())), okText: `${L} ${ans}`, help: ans, en: L,
      sayParts: [['en', L], ['ko', '작은 글자는 어떤 거예요?']], hintParts: [['en', L], ['ko', '반짝이는 작은 글자를 눌러요']] };
  } },
];

// ---------- 과목 고르기 ----------
{
  const _mk = koMakeQ;
  koMakeQ = function () {
    const list = KS.subj.filter(k => SUBJ[k]); if (!list.length) list.push('ko');
    const k = list[KO.si++ % list.length], lv = koLevel();
    // 새 문제 유형을 섞어요 (단계에 맞는 것만)
    const extra = k === 'math' ? MATH_X : k === 'en' ? EN_X : KO_X;
    const fit = extra.filter(x => lv >= x.lv[0] && lv <= x.lv[1]);
    if (fit.length && Math.random() < 0.5) { const q = pick(fit).make(lv); if (q) return q; }
    if (k === 'math') return mathQ(lv);
    if (k === 'en') return enQ(lv);
    return _mk();
  };
}
(() => {
  const st = document.createElement('style');
  st.textContent = `#ko .kbig.kcount{font-size:min(10vh,44px);max-width:86vw;line-height:1.15;letter-spacing:0;word-break:break-all}
#ko .kbig.kcalc{font-size:min(15vh,70px);color:#3d5adf;line-height:1.3;padding-top:.4vh}
#ko .kbig.kenword{font-size:min(17vh,80px);color:#e8384f;letter-spacing:.04em;font-family:system-ui,"Segoe UI",sans-serif}
#ko .koc.word{font-family:system-ui,"Segoe UI","Malgun Gothic",sans-serif}
#ko .kbig.kpre{white-space:pre-line;font-size:min(8vh,36px)}`;
  document.head.appendChild(st);
})();
function studySubjMenu() {
  const opts = Object.keys(SUBJ).map(k => ({ icon: SUBJ[k][0], label: SUBJ[k][1], sub: KS.subj.includes(k) ? '✅ 공부해요 (누르면 빼요)' : '누르면 넣어요', on: KS.subj.includes(k), fn: () => {
    if (KS.subj.includes(k)) { if (KS.subj.length === 1) { toast('한 과목은 꼭 골라야 해요 😊'); setTimeout(studySubjMenu, 60); return; } KS.subj = KS.subj.filter(x => x !== k); }
    else KS.subj.push(k);
    store(); toast(`📚 공부 과목: ${KS.subj.map(subjLabel).join(' · ')}`); setTimeout(studySubjMenu, 60);
  } }));
  opts.push({ icon: '✅', label: '다 골랐어요', sub: KS.subj.map(k => SUBJ[k][1]).join(' · '), fn: () => {} });
  sheet('📚 어떤 공부를 할까요? (여러 개 골라도 돼요)', opts);
}
// 설정 맨 위에 과목 고르기
{
  const _set = koSettings;
  koSettings = function () {
    const _sheet = sheet;
    // 같은 시트를 과목 줄을 넣어서 다시 그려요
    sheet = function (title, opts) { sheet = _sheet; return _sheet(title, [{ icon: '📚', label: '공부 과목', sub: KS.subj.map(subjLabel).join(' · '), fn: () => setTimeout(studySubjMenu, 60) }].concat(opts)); };
    _set();
  };
}
// 공부 메뉴에 수학·영어 퀴즈
function studyQuiz(k) { const keep = KS.subj; KS.subj = [k]; KO.si = 0; koQuiz(true); KS.subj = keep; }
{
  const _km = koMenu;
  koMenu = function () {
    const _sheet = sheet;
    sheet = function (title, opts) {
      sheet = _sheet;
      const add = [{ icon: '🔢', label: '수학 퀴즈 풀기', sub: '세기·더하기·빼기', fn: () => setTimeout(() => studyQuiz('math'), 60) }, { icon: '🔠', label: '영어 퀴즈 풀기', sub: '알파벳·낱말', fn: () => setTimeout(() => studyQuiz('en'), 60) }];
      opts.splice(3, 0, ...add);
      return _sheet('📚 공부하기', opts);
    };
    _km();
  };
  const _wm = wonMenu;
  wonMenu = function () { const o = _wm(); const h = o.find(x => x.label === '한글 공부'); if (h) { h.label = '공부하기'; h.icon = '📚'; h.sub = KS.subj.map(k => SUBJ[k][1]).join('·'); } return o; };
}
window.addEventListener('DOMContentLoaded', () => { const b = $('koBtn'); if (b) b.textContent = '📚 공부 설정'; });

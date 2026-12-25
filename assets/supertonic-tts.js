'use strict';
// ===== Supertonic-2 무료 온디바이스 한국어/영어 TTS (Web Worker 백그라운드 추론 + 로컬 캐시) =====
(function () {
  const ORT_CDN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
  const HF_BASE = 'https://huggingface.co/Supertone/supertonic-2/resolve/main';
  const STEPS = 3; // 3스텝 고속 추론

  const ST = {
    state: 'idle', // idle | loading | ready | error
    worker: null,
    useWorker: false,
    sampleRate: 24000,
    reqId: 0,
    pending: new Map(),
    tts: null,
    styles: {},
    ac: null,
    src: null,
    gen: 0,
    cache: new Map(),
    queue: Promise.resolve(),
  };

  function getAC() {
    if (window.Snd && Snd.ac) {
      if (Snd.ac.state === 'suspended') Snd.ac.resume().catch(() => {});
      return Snd.ac;
    }
    if (!ST.ac) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) ST.ac = new Ctx();
    }
    if (ST.ac && ST.ac.state === 'suspended') ST.ac.resume().catch(() => {});
    return ST.ac;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (window.ort) { resolve(); return; }
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('ort load failed'));
      document.head.appendChild(s);
    });
  }

  async function cachedFetch(url, type) {
    let cache = null;
    try { if (window.caches) cache = await caches.open('supertonic-v1'); } catch (e) {}
    if (cache) {
      try {
        const hit = await cache.match(url);
        if (hit) return type === 'json' ? hit.json() : hit.arrayBuffer();
      } catch (e) {}
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error('fetch failed');
    if (cache) { try { await cache.put(url, res.clone()); } catch (e) {} }
    return type === 'json' ? res.json() : res.arrayBuffer();
  }

  class UnicodeProcessor {
    constructor(indexer) { this.indexer = indexer; }
    preprocessText(text, lang) {
      text = String(text || '').normalize('NFKD');
      text = text.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F700}-\u{1F77F}\u{1F780}-\u{1F7FF}\u{1F800}-\u{1F8FF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F1E6}-\u{1F1FF}]+/gu, '');
      const rep = { '–': '-', '‑': '-', '—': '-', '_': ' ', '\u201C': '"', '\u201D': '"', '\u2018': "'", '\u2019': "'", '´': "'", '`': "'", '[': ' ', ']': ' ', '|': ' ', '/': ' ', '#': ' ', '→': ' ', '←': ' ' };
      for (const [k, v] of Object.entries(rep)) text = text.replaceAll(k, v);
      text = text.replace(/[♥☆♡©\\]/g, '').replace(/@/g, ' at ');
      text = text.replace(/\s+/g, ' ').trim();
      if (!text) return '';
      if (!/[.!?;:,'\"')\]}…。」』】〉》›»]$/.test(text)) text += '.';
      return `<${lang}>${text}</${lang}>`;
    }
    lengthToMask(lengths, maxLen) {
      const m = maxLen || Math.max(...lengths);
      return lengths.map(len => {
        const row = new Array(m).fill(0.0);
        for (let j = 0; j < Math.min(len, m); j++) row[j] = 1.0;
        return [row];
      });
    }
    call(textList, langList) {
      const proc = textList.map((t, i) => this.preprocessText(t, langList[i] || 'ko'));
      const lens = proc.map(t => t.length);
      const maxLen = Math.max(1, ...lens);
      const textIds = proc.map(t => {
        const row = new Array(maxLen).fill(0);
        for (let j = 0; j < t.length; j++) {
          const cp = t.codePointAt(j);
          row[j] = (cp < this.indexer.length) ? this.indexer[cp] : -1;
        }
        return row;
      });
      return { textIds, textMask: this.lengthToMask(lens, maxLen) };
    }
  }

  class SupertonicEngine {
    constructor(cfgs, proc, dp, enc, est, voc) {
      this.cfgs = cfgs; this.proc = proc;
      this.dp = dp; this.enc = enc; this.est = est; this.voc = voc;
      this.sampleRate = cfgs.ae.sample_rate;
    }
    sampleNoisyLatent(duration) {
      const sr = this.sampleRate, baseChunk = this.cfgs.ae.base_chunk_size, comp = this.cfgs.ttl.chunk_compress_factor, ldim = this.cfgs.ttl.latent_dim;
      const maxDur = Math.max(0.1, ...duration);
      const wavLenMax = Math.floor(maxDur * sr);
      const wavLens = duration.map(d => Math.floor(d * sr));
      const chunkSize = baseChunk * comp;
      const latentLen = Math.max(1, Math.floor((wavLenMax + chunkSize - 1) / chunkSize));
      const latentDimVal = ldim * comp;
      const latentLens = wavLens.map(l => Math.max(1, Math.floor((l + chunkSize - 1) / chunkSize)));
      const latentMask = this.proc.lengthToMask(latentLens, latentLen);
      const xt = new Float32Array(latentDimVal * latentLen);
      for (let d = 0; d < latentDimVal; d++) {
        for (let t = 0; t < latentLen; t++) {
          const u1 = Math.max(0.0001, Math.random()), u2 = Math.random();
          xt[d * latentLen + t] = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2) * latentMask[0][0][t];
        }
      }
      return { xt, latentMask, latentDimVal, latentLen };
    }
    async synthesize(text, lang, style, speed = 1.05) {
      const yieldFrame = () => new Promise(r => setTimeout(r, 0));
      const { textIds, textMask } = this.proc.call([text], [lang]);
      const tLen = textIds[0].length;
      const textIdsTensor = new ort.Tensor('int64', new BigInt64Array(textIds[0].map(x => BigInt(x))), [1, tLen]);
      const textMaskTensor = new ort.Tensor('float32', new Float32Array(textMask.flat(2)), [1, 1, tLen]);
      const dpOut = await this.dp.run({ text_ids: textIdsTensor, style_dp: style.dp, text_mask: textMaskTensor });
      const duration = Array.from(dpOut.duration.data).map(d => d / speed);
      await yieldFrame();
      const encOut = await this.enc.run({ text_ids: textIdsTensor, style_ttl: style.ttl, text_mask: textMaskTensor });
      const textEmb = encOut.text_emb;
      await yieldFrame();
      let { xt, latentMask, latentDimVal, latentLen } = this.sampleNoisyLatent(duration);
      const latentMaskTensor = new ort.Tensor('float32', new Float32Array(latentMask.flat(2)), [1, 1, latentLen]);
      const totalStepTensor = new ort.Tensor('float32', new Float32Array([STEPS]), [1]);
      for (let step = 0; step < STEPS; step++) {
        const curStepTensor = new ort.Tensor('float32', new Float32Array([step]), [1]);
        const xtTensor = new ort.Tensor('float32', xt, [1, latentDimVal, latentLen]);
        const estOut = await this.est.run({
          noisy_latent: xtTensor, text_emb: textEmb, style_ttl: style.ttl,
          latent_mask: latentMaskTensor, text_mask: textMaskTensor,
          current_step: curStepTensor, total_step: totalStepTensor,
        });
        xt = new Float32Array(estOut.denoised_latent.data);
        await yieldFrame();
      }
      const finalXt = new ort.Tensor('float32', xt, [1, latentDimVal, latentLen]);
      const vocOut = await this.voc.run({ latent: finalXt });
      return new Float32Array(vocOut.wav_tts.data);
    }
  }

  async function loadStyle(name) {
    if (ST.styles[name]) return ST.styles[name];
    const js = await cachedFetch(`${HF_BASE}/voice_styles/${name}.json`, 'json');
    const ttlDims = js.style_ttl.dims, dpDims = js.style_dp.dims;
    const ttl = new ort.Tensor('float32', new Float32Array(js.style_ttl.data.flat(Infinity)), [1, ttlDims[1], ttlDims[2]]);
    const dp = new ort.Tensor('float32', new Float32Array(js.style_dp.data.flat(Infinity)), [1, dpDims[1], dpDims[2]]);
    ST.styles[name] = { ttl, dp };
    return ST.styles[name];
  }

  function initWorker() {
    return new Promise((resolve, reject) => {
      if (typeof Worker === 'undefined') { reject(new Error('no Worker')); return; }
      let w;
      try { w = new Worker('supertonic-worker.js'); } catch (e) { reject(e); return; }
      let settled = false;
      w.onmessage = (e) => {
        const m = e.data;
        if (m.type === 'ready') {
          settled = true;
          ST.worker = w; ST.useWorker = true; ST.sampleRate = m.sampleRate || 24000;
          ST.state = 'ready';
          resolve(true);
        } else if (m.type === 'init_error') {
          if (!settled) { settled = true; try { w.terminate(); } catch (_) {} reject(new Error(m.message)); }
        } else if (m.type === 'synth_ok') {
          const p = ST.pending.get(m.id);
          if (p) { ST.pending.delete(m.id); p.resolve({ pcm: m.pcm, sampleRate: m.sampleRate }); }
        } else if (m.type === 'synth_err') {
          const p = ST.pending.get(m.id);
          if (p) { ST.pending.delete(m.id); p.reject(new Error(m.message)); }
        }
      };
      w.onerror = (err) => {
        if (!settled) { settled = true; try { w.terminate(); } catch (_) {} reject(err); }
      };
      w.postMessage({ type: 'init' });
    });
  }

  async function initMain() {
    await loadScript(ORT_CDN + 'ort.min.js');
    ort.env.wasm.wasmPaths = ORT_CDN;
    const [cfgs, indexer] = await Promise.all([
      cachedFetch(`${HF_BASE}/onnx/tts.json`, 'json'),
      cachedFetch(`${HF_BASE}/onnx/unicode_indexer.json`, 'json'),
    ]);
    const opts = { executionProviders: ['wasm'] };
    const createSess = async url => ort.InferenceSession.create(await cachedFetch(url, 'buf'), opts);
    const [dp, enc, est, voc] = await Promise.all([
      createSess(`${HF_BASE}/onnx/duration_predictor.onnx`),
      createSess(`${HF_BASE}/onnx/text_encoder.onnx`),
      createSess(`${HF_BASE}/onnx/vector_estimator.onnx`),
      createSess(`${HF_BASE}/onnx/vocoder.onnx`),
    ]);
    await loadStyle('F1');
    ST.tts = new SupertonicEngine(cfgs, new UnicodeProcessor(indexer), dp, enc, est, voc);
    ST.sampleRate = ST.tts.sampleRate;
    ST.useWorker = false;
    ST.state = 'ready';
    return true;
  }

  const IS_IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  async function init() {
    if (IS_IOS) { ST.state = 'error'; return false; } // iOS Safari 메모리 제한(탭 튕김) 방지: 내장 한국어 음성 사용
    if (ST.state === 'ready' || ST.state === 'loading') return ST.state === 'ready';
    ST.state = 'loading';
    try {
      await initWorker();
      return true;
    } catch (_) {
      try {
        await initMain();
        return true;
      } catch (e) {
        ST.state = 'error';
        return false;
      }
    }
  }

  function stopAudio() {
    if (ST.src) {
      try { ST.src.stop(); } catch (e) {}
      ST.src = null;
    }
  }

  function synthWorker(text, lang, styleName, speed) {
    return new Promise((resolve, reject) => {
      const id = ++ST.reqId;
      ST.pending.set(id, { resolve, reject });
      ST.worker.postMessage({ type: 'synth', id, text, lang, style: styleName, speed });
    });
  }

  async function synthBuffer(text, lang, styleName, speed) {
    const key = `${styleName}|${lang}|${speed}|${text}`;
    const ac = getAC();
    if (!ac) return null;
    if (ST.cache.has(key)) return ST.cache.get(key);
    let pcm, sr;
    if (ST.useWorker && ST.worker) {
      const res = await synthWorker(text, lang, styleName, speed);
      pcm = res.pcm; sr = res.sampleRate || ST.sampleRate;
    } else {
      const style = await loadStyle(styleName).catch(() => loadStyle('F1'));
      pcm = await ST.tts.synthesize(text, lang, style, speed);
      sr = ST.tts.sampleRate;
    }
    const buf = ac.createBuffer(1, pcm.length, sr);
    buf.getChannelData(0).set(pcm);
    if (ST.cache.size >= 64) ST.cache.delete(ST.cache.keys().next().value);
    ST.cache.set(key, buf);
    return buf;
  }

  function playBuf(buf, gen) {
    return new Promise(resolve => {
      const ac = getAC();
      if (!ac || !buf || gen !== ST.gen) { resolve(); return; }
      stopAudio();
      const s = ac.createBufferSource();
      s.buffer = buf;
      s.connect(ac.destination);
      s.onended = () => { if (ST.src === s) ST.src = null; resolve(); };
      ST.src = s;
      s.start();
    });
  }

  function speakSeq(parts, opt = {}) {
    if (ST.state !== 'ready' || (!ST.useWorker && !ST.tts)) return false;
    const styleName = opt.style || 'F1';
    const speed = opt.speed || 1.05;
    const gen = ++ST.gen;
    stopAudio();
    if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) {}
    ST.queue = ST.queue.then(async () => {
      if (gen !== ST.gen) return;
      for (const [lg, txt] of parts) {
        if (gen !== ST.gen) return;
        const buf = await synthBuffer(txt, lg === 'en' ? 'en' : 'ko', styleName, speed).catch(() => null);
        if (buf && gen === ST.gen) await playBuf(buf, gen);
      }
    });
    return true;
  }

  window.SupertonicTTS = {
    init,
    isReady: () => ST.state === 'ready',
    isLoading: () => ST.state === 'loading',
    isSpeaking: () => !!ST.src,
    stop: () => { ST.gen++; stopAudio(); },
    speak: (text, opt = {}) => speakSeq([[opt.lang || 'ko', text]], opt),
    speakSeq,
  };

  // 첫 터치/클릭 시 백그라운드에서 Supertonic-2 모델을 미리 불러와요
  const warm = () => { init(); };
  window.addEventListener('pointerdown', warm, { once: true, capture: true });
})();

'use strict';
// ===== Supertonic-2 Web Worker (백그라운드 스레드 TTS 추론 — 3D 게임 프레임 보호) =====
const ORT_CDN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';
const HF_BASE = 'https://huggingface.co/Supertone/supertonic-2/resolve/main';
const STEPS = 3; // 3스텝 고속 추론

const W = { tts: null, styles: {} };

async function cachedFetch(url, type) {
  let cache = null;
  try { if (self.caches) cache = await caches.open('supertonic-v1'); } catch (e) {}
  if (cache) {
    try {
      const hit = await cache.match(url);
      if (hit) return type === 'json' ? hit.json() : hit.arrayBuffer();
    } catch (e) {}
  }
  const res = await fetch(url);
  if (!res.ok) throw new Error('fetch failed: ' + url);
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
    const { textIds, textMask } = this.proc.call([text], [lang]);
    const tLen = textIds[0].length;
    const textIdsTensor = new ort.Tensor('int64', new BigInt64Array(textIds[0].map(x => BigInt(x))), [1, tLen]);
    const textMaskTensor = new ort.Tensor('float32', new Float32Array(textMask.flat(2)), [1, 1, tLen]);
    const dpOut = await this.dp.run({ text_ids: textIdsTensor, style_dp: style.dp, text_mask: textMaskTensor });
    const duration = Array.from(dpOut.duration.data).map(d => d / speed);
    const encOut = await this.enc.run({ text_ids: textIdsTensor, style_ttl: style.ttl, text_mask: textMaskTensor });
    const textEmb = encOut.text_emb;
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
    }
    const finalXt = new ort.Tensor('float32', xt, [1, latentDimVal, latentLen]);
    const vocOut = await this.voc.run({ latent: finalXt });
    return new Float32Array(vocOut.wav_tts.data);
  }
}

async function loadStyle(name) {
  if (W.styles[name]) return W.styles[name];
  const js = await cachedFetch(`${HF_BASE}/voice_styles/${name}.json`, 'json');
  const ttlDims = js.style_ttl.dims, dpDims = js.style_dp.dims;
  const ttl = new ort.Tensor('float32', new Float32Array(js.style_ttl.data.flat(Infinity)), [1, ttlDims[1], ttlDims[2]]);
  const dp = new ort.Tensor('float32', new Float32Array(js.style_dp.data.flat(Infinity)), [1, dpDims[1], dpDims[2]]);
  W.styles[name] = { ttl, dp };
  return W.styles[name];
}

async function createSession(url, opts) {
  const buf = await cachedFetch(url, 'buf');
  return ort.InferenceSession.create(buf, opts);
}

self.onmessage = async (e) => {
  const msg = e.data;
  if (msg.type === 'init') {
    try {
      importScripts(ORT_CDN + 'ort.min.js');
      ort.env.wasm.wasmPaths = ORT_CDN;
      const [cfgs, indexer] = await Promise.all([
        cachedFetch(`${HF_BASE}/onnx/tts.json`, 'json'),
        cachedFetch(`${HF_BASE}/onnx/unicode_indexer.json`, 'json'),
      ]);
      const opts = { executionProviders: ['wasm'] };
      const [dp, enc, est, voc] = await Promise.all([
        createSession(`${HF_BASE}/onnx/duration_predictor.onnx`, opts),
        createSession(`${HF_BASE}/onnx/text_encoder.onnx`, opts),
        createSession(`${HF_BASE}/onnx/vector_estimator.onnx`, opts),
        createSession(`${HF_BASE}/onnx/vocoder.onnx`, opts),
      ]);
      await loadStyle('F1');
      W.tts = new SupertonicEngine(cfgs, new UnicodeProcessor(indexer), dp, enc, est, voc);
      self.postMessage({ type: 'ready', sampleRate: W.tts.sampleRate });
    } catch (err) {
      self.postMessage({ type: 'init_error', message: String(err) });
    }
  } else if (msg.type === 'synth') {
    try {
      if (!W.tts) throw new Error('not ready');
      const style = await loadStyle(msg.style || 'F1').catch(() => loadStyle('F1'));
      const pcm = await W.tts.synthesize(msg.text, msg.lang || 'ko', style, msg.speed || 1.05);
      self.postMessage({ type: 'synth_ok', id: msg.id, pcm, sampleRate: W.tts.sampleRate }, [pcm.buffer]);
    } catch (err) {
      self.postMessage({ type: 'synth_err', id: msg.id, message: String(err) });
    }
  }
};

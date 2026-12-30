'use strict';
/* Métricas de jugadores de un clip: pantallas, análisis en el dispositivo y dibujo sobre el vídeo. Los cálculos están en metrics-core.js. */
const Metrics = (() => {
  const doc = document, num = (v, d = 0) => v.toLocaleString('es', { minimumFractionDigits: d, maximumFractionDigits: d }), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hex = c => { const L = c[0] / .6, a = c[1] / .9, b = c[2] / .7, g = L - a / 2 + b / 3; return '#' + [g + a, g, g + a / 2 - b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join(''); };
  const SHOW = { ring: true, name: true, speed: true, path: false, named: false };

  /* ---------- Datos de un clip ---------- */
  const cache = new WeakMap(), fields = {};
  const fieldOf = m => fields[[m.kind, m.L, m.W]] ||= MX.field(m.kind, m.L, m.W);
  const times = m => m.ts;
  // Personas: los recorridos con el mismo nombre en el mismo equipo son el mismo jugador
  function people(m) {
    if (!m?.tr) return []; const key = m.rev || 0, c = cache.get(m); if (c?.key === key) return c.P;
    const g = new Map(); m.tr.forEach((t, i) => { const k = t.name ? t.team + '|' + t.name.toLowerCase() : t.id; if (!g.has(k)) g.set(k, { key: k, id: t.id, name: t.name, team: t.team, n: i + 1, tr: [] }); g.get(k).tr.push(t); });
    const P = [...g.values()].map(p => { const seen = new Set(), obs = [...p.tr].sort((a, b) => b.o.length - a.o.length).flatMap(t => t.o).filter(o => !seen.has(o[0]) && seen.add(o[0])).sort((a, b) => a[0] - b[0]); p.obs = obs; p.parts = MX.path(obs, times(m)); p.st = MX.stats(p.parts); p.label = p.name || (p.team === 'x' ? 'Otro ' : 'Jugador ') + p.n; return p; });
    // Distancia media al rival más cercano, solo cuando se ve a alguno
    const at = m.ts.map(() => []); P.forEach(p => p.obs.forEach(o => at[o[0]].push([p.team, o[1], o[2]])));
    P.forEach(p => { let s = 0, n = 0; if (p.team !== 'x') for (const o of p.obs) { let b = Infinity; for (const q of at[o[0]]) if (q[0] !== p.team && q[0] !== 'x') b = Math.min(b, Math.hypot(q[1] - o[1], q[2] - o[2])); if (b < Infinity) { s += b; n++; } } p.riv = n ? s / n : null; });
    const team = {}; for (const k of ['a', 'b']) { let w = 0, d = 0, n = 0; at.forEach(a => { const q = a.filter(z => z[0] === k); if (q.length < 5) return; const xs = q.map(z => z[1]), ys = q.map(z => z[2]); d += Math.max(...xs) - Math.min(...xs); w += Math.max(...ys) - Math.min(...ys); n++; }); team[k] = n ? { w: w / n, d: d / n } : null; }
    P.teams = team; cache.set(m, { key, P }); return P;
  }
  const touch = m => { m.rev = (m.rev || 0) + 1; };
  const colorOf = (m, k) => k === 'x' ? '#c9cec9' : m.teams[k].c;

  /* ---------- Dibujo sobre la imagen (vista previa y exportación) ---------- */
  // f: {x,y,w,h} de la imagen completa del vídeo, ya con el aumento aplicado
  function overlay(ctx, m, t, f) {
    if (!m?.tr || !m.on) return; const s = { ...SHOW, ...m.show }, u = Math.max(9, f.h * .024), T = m.ts; if (t < T[0] - .3 || t > T[T.length - 1] + .3) return;
    const F = fieldOf(m); ctx.save(); ctx.lineJoin = ctx.lineCap = 'round'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const p of people(m)) {
      if (p.team === 'x' && !p.name || s.named && !p.name) continue; let i = p.obs.findIndex(o => T[o[0]] > t); if (i < 0) i = p.obs.length; const a = p.obs[i - 1], b = p.obs[i], ta = a ? T[a[0]] : -9, tb = b ? T[b[0]] : 1e9;
      let q; if (a && b && tb - ta < .9) { const k = (t - ta) / (tb - ta); q = a.map((v, j) => v + (b[j] - v) * k); } else if (a && t - ta < .12) q = a; else if (b && tb - t < .12) q = b; else continue;
      const c = colorOf(m, p.team), x = f.x + (q[3] + q[5] / 2) * f.w, y = f.y + (q[4] + q[6]) * f.h, r = Math.max(u * .8, q[6] * f.h * .36);
      if (s.path) { const H = at(m, t); if (H) { ctx.strokeStyle = c; ctx.lineWidth = u * .22; ctx.beginPath(); let on = 0; for (const part of p.parts) for (const z of part) if (z[0] <= t && z[0] > t - 3) { const [X, Y] = MX.ap(H, z[1], z[2]); on++ ? ctx.lineTo(f.x + X * f.w, f.y + Y * f.h) : ctx.moveTo(f.x + X * f.w, f.y + Y * f.h); } ctx.stroke(); } }
      if (s.ring) { ctx.lineWidth = u * .34; ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * .36, 0, 0, 7); ctx.stroke(); ctx.lineWidth = u * .2; ctx.strokeStyle = c; ctx.stroke(); }
      const L = []; if (s.name) L.push(p.name || String(p.n)); if (s.speed && p.name) { const v = speedAt(p, t); if (v != null) L.push(num(v) + ' km/h'); }
      if (L.length) { const txt = L.join('  '); ctx.font = `700 ${u}px "Barlow Condensed",sans-serif`; const w = ctx.measureText(txt).width + u * .8, ly = f.y + q[4] * f.h - u * 1.1; ctx.fillStyle = 'rgba(10,14,11,.78)'; ctx.fillRect(x - w / 2, ly - u * .68, w, u * 1.36); ctx.fillStyle = c; ctx.fillRect(x - w / 2, ly + u * .68, w, u * .16); ctx.fillStyle = '#fff'; ctx.fillText(txt, x, ly + u * .05); }
    }
    ctx.restore();
  }
  const speedAt = (p, t) => { for (const a of p.parts) if (t >= a[0][0] - .15 && t <= a[a.length - 1][0] + .15) { let b = a[0]; for (const z of a) if (Math.abs(z[0] - t) < Math.abs(b[0] - t)) b = z; return b[3]; } return null; };
  // Campo -> imagen (0..1) en un instante
  function at(m, t) { if (!m.H) return null; const T = m.ts; let i = 0; while (i < T.length - 1 && T[i + 1] <= t) i++; const a = m.H[i], b = m.H[i + 1]; if (!a) return null; if (!b || T[i + 1] - T[i] > .5) return a; const k = clamp((t - T[i]) / (T[i + 1] - T[i]), 0, 1); return a.map((v, j) => v + (b[j] - v) * k); }
  function lines(ctx, F, H, f, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); const s = Math.sign(H[8]) || 1; for (const g of F.segs) { let on = false; for (const [x, y] of g) { const d = (H[6] * x + H[7] * y + H[8]) * s, [X, Y] = MX.ap(H, x, y); if (d <= 1e-6 || Math.abs(X) > 3 || Math.abs(Y) > 3) { on = false; continue; } on ? ctx.lineTo(f.x + X * f.w, f.y + Y * f.h) : ctx.moveTo(f.x + X * f.w, f.y + Y * f.h); on = true; } } ctx.stroke(); }

  /* ---------- Detector: en un proceso aparte, con la tarjeta gráfica si se puede ---------- */
  const DW = 960, DH = 544;
  function detector() { // se ejecuta dentro del worker (o en la página si no hay workers)
    let ort, ses, buf;
    return {
      async init({ js, wasm, model, gpu }) {
        ort = await import(js); ort.env.wasm.wasmBinary = wasm; ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false; ort.env.logLevel = 'error';
        const go = async ep => { ses = await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: [ep], graphOptimizationLevel: 'all' }); buf = new Float32Array(3 * 960 * 544); await this.run({ data: new Uint8ClampedArray(960 * 540 * 4), w: 960, h: 540 }); return ep; };
        if (gpu && navigator.gpu) try { const a = await navigator.gpu.requestAdapter(); if (a && !a.isFallbackAdapter && !a.info?.isFallbackAdapter) return await go('webgpu'); } catch {}
        return go('wasm');
      },
      async run({ data, w, h }) {
        const N = 960 * 544; buf.fill(114 / 255); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, o = y * 960 + x; buf[o] = data[i] / 255; buf[o + N] = data[i + 1] / 255; buf[o + 2 * N] = data[i + 2] / 255; }
        const r = await ses.run({ images: new ort.Tensor('float32', buf, [1, 3, 544, 960]) }), t = r.output0, d = t.data || await t.getData(), n = t.dims[2], keep = []; for (let i = 0; i < n; i++) if (Math.max(d[4 * n + i], d[5 * n + i], d[6 * n + i], d[7 * n + i]) > .15) keep.push(i);
        const o = new Float32Array(8 * keep.length); keep.forEach((k, j) => { for (let c = 0; c < 8; c++) o[c * keep.length + j] = d[c * n + k]; }); return { o, n: keep.length };
      }
    };
  }
  async function bytes(name, prog) {
    let s; if (window.IA) s = (await fetch('data:application/octet-stream;base64,' + window.IA[name])).body; else { const r = await fetch('ia/' + name); if (!r.ok) throw new Error('No se pudo descargar el modelo.'); s = r.body; }
    let n = 0; const count = new TransformStream({ transform(c, k) { n += c.length; prog?.(c.length); k.enqueue(c); } }); return new Response(s.pipeThrough(count).pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  let pool = null;
  function engine(prog) {
    return pool ||= (async () => {
      let got = 0; const tot = 16.36e6, p = n => { got += n; prog(Math.min(1, got / tot)); };
      const [js, wasm, model] = await Promise.all([window.IA ? window.IA['ort.mjs'] : fetch('ia/ort.mjs').then(r => { if (!r.ok) throw new Error('No se pudo descargar el modelo.'); return r.text(); }), bytes('ort.wasm.gz.bin', p), bytes('jugadores.onnx.gz.bin', p)]);
      const u = URL.createObjectURL(new Blob([js], { type: 'text/javascript' })), code = `const D=(${detector})();onmessage=async e=>{const{id,f,a}=e.data;try{postMessage({id,r:await D[f](a)})}catch(x){postMessage({id,e:String(x&&x.message||x)})}}`, wu = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      const spawn = () => { const w = new Worker(wu, { type: 'module' }), wait = new Map(); let id = 0; const die = e => { wait.forEach(q => q[1](new Error(e.message || 'worker'))); wait.clear(); }; w.onmessage = e => { const q = wait.get(e.data.id); wait.delete(e.data.id); e.data.e ? q[1](new Error(e.data.e)) : q[0](e.data.r); }; w.onerror = die; return (f, a, tr = []) => new Promise((ok, ko) => { wait.set(++id, [ok, ko]); w.postMessage({ id, f, a }, tr); }); };
      let one, ep; try { one = spawn(); ep = await one('init', { js: u, wasm, model, gpu: true }); } catch (e) { const D = detector(); ep = await D.init({ js: u, wasm, model, gpu: true }); return { ep, w: [(f, a) => D[f](a)] }; }
      const w = [one]; if (ep === 'wasm') { const phone = /Android|iPhone|iPad/i.test(navigator.userAgent), n = Math.min(phone ? 2 : 4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1)); for (let i = 1; i < n; i++) try { const x = spawn(); await x('init', { js: u, wasm, model, gpu: false }); w.push(x); } catch { break; } }
      return { ep, w };
    })().catch(e => { pool = null; throw e; });
  }

  /* ---------- Análisis de un clip ---------- */
  const gray = (d, n) => { const g = new Uint8Array(n); for (let i = 0; i < n; i++) g[i] = (d[i * 4] * 77 + d[i * 4 + 1] * 150 + d[i * 4 + 2] * 29) >> 8; return g; };
  function shirt(d, W, H, b) { // color de la camiseta, sin contar el césped
    let R = 0, G = 0, B = 0, n = 0; const x0 = Math.max(0, Math.round((b.x + b.w * .25) * W)), x1 = Math.min(W - 1, (b.x + b.w * .75) * W), y1 = Math.min(H - 1, (b.y + b.h * .5) * H);
    for (let y = Math.max(0, Math.round((b.y + b.h * .15) * H)); y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = (y * W + x) * 4, r = d[i], g = d[i + 1], l = d[i + 2]; if (g > r * 1.12 && g > l * 1.12) continue; R += r; G += g; B += l; n++; }
    if (!n) return [60, 0, 0]; R /= n; G /= n; B /= n; return [(R + G + B) / 3 * .6, (R - G) * .9, ((R + G) / 2 - B) * .7];
  }
  const ctxOf = (w, h) => { const c = doc.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true }); };
  let run = null; // fotogramas del último clip analizado, para poder corregir sin repetirlo todo
  async function analyse(c, blob, m, signal, prog) {
    const E = await engine(p => prog(p * .1, 'Preparando el modelo (solo la primera vez)')); if (signal.aborted) return false; await Film.load('lib/mediabunny.min.js', 'Mediabunny'); const MB = Mediabunny, input = new MB.Input({ source: new MB.BlobSource(blob), formats: MB.ALL_FORMATS });
    try {
      const vt = await input.getPrimaryVideoTrack(); if (!vt || !await vt.canDecode()) throw new Error('Este dispositivo no puede leer el formato de este vídeo. Conviértelo a MP4 (H.264).');
      const iw = await vt.getDisplayWidth(), ih = await vt.getDisplayHeight(), k = Math.min(DW / iw, DH / ih), w = Math.round(iw * k), h = Math.round(ih * k), gh = Math.round(MX.GW * ih / iw), dur = c.out - c.in, fps = Math.min(10, 600 / dur), n = Math.floor(dur * fps), every = E.ep === 'wasm' ? 2 : 1;
      const ts = [...Array.from({ length: n + 1 }, (_, i) => c.in + i / fps).filter(t => !m.cals.some(q => Math.abs(q.t - t) < .4 / fps)), ...m.cals.map(q => q.t).filter(t => t >= c.in - .01 && t <= c.out)].sort((a, b) => a - b).map(t => +t.toFixed(4)), frames = [], big = ctxOf(w, h), sm = ctxOf(MX.GW, gh);
      const busy = E.w.map(() => null); let i = 0, prev, start = performance.now(), fin = 0;
      for await (const f of new MB.CanvasSink(vt, { poolSize: 2 }).canvasesAtTimestamps(ts)) {
        if (signal.aborted) return false; const t = ts[i]; if (!f && !frames.length) { i++; ts.splice(--i, 1); continue; }
        if (f) { big.drawImage(f.canvas, 0, 0, w, h); sm.drawImage(f.canvas, 0, 0, MX.GW, gh); } const im = big.getImageData(0, 0, w, h), P = MX.pyramid(gray(sm.getImageData(0, 0, MX.GW, gh).data, MX.GW * gh), MX.GW, gh), fr = { t, d: [], P }; frames.push(fr);
        if (i % every === 0 || m.cals.some(q => q.t === t)) {
          let s = busy.indexOf(null); if (s < 0) s = await Promise.race(busy.filter(Boolean)); const data = new Uint8ClampedArray(im.data);
          busy[s] = E.w[s]('run', { data, w, h }, E.w.length && E.ep ? [data.buffer] : []).then(r => { fr.d = MX.boxes(r.o, r.n, w, h); fr.det = true; fr.d.forEach(b => { b.c = shirt(im.data, w, h, b); }); busy[s] = null; fin++; return s; });
        } else fr.det = false;
        i++; const el = (performance.now() - start) / 1000, left = el / i * (ts.length - i); prog(.1 + .75 * i / ts.length, i > 8 ? `Buscando jugadores · quedan ${left > 90 ? Math.round(left / 60) + ' min' : Math.max(1, Math.round(left)) + ' s'}` : 'Buscando jugadores');
      }
      await Promise.all(busy.filter(Boolean)); if (frames.length < 5) throw new Error('El clip es demasiado corto para sacar métricas.');
      // Movimiento de la cámara entre fotogramas
      let bx = []; for (let j = 0; j < frames.length; j++) { const f = frames[j]; if (f.det) bx = f.d.filter(b => b.k !== 3).map(b => [b.x * MX.GW, b.y * gh, (b.x + b.w) * MX.GW, (b.y + b.h) * gh]); f.bx = bx; f.im = f.P[0]; f.M = prev ? MX.motion(prev.P, f.P, prev.bx) : null; if (prev) prev.P = null; prev = f; if (j % 12 === 0) { prog(.85 + .1 * j / frames.length, 'Siguiendo el movimiento de la cámara'); await new Promise(r => setTimeout(r)); if (signal.aborted) return false; } }
      run = { c, frames, asp: ih / iw, cin: c.in, cout: c.out }; m.ts = frames.map(f => f.t); prog(.96, 'Calculando recorridos'); await new Promise(r => setTimeout(r)); solve(m); await thumbs(vt, m); m.cut = frames.filter((f, j) => j && !f.M).length; return true;
    } finally { input.dispose(); }
  }
  const near = (T, t) => { let b = 0; T.forEach((x, i) => { if (Math.abs(x - t) < Math.abs(T[b] - t)) b = i; }); return b; };
  const toW = (H, gh) => MX.mul([MX.GW, 0, 0, 0, gh, 0, 0, 0, 1], H), to1 = (H, gh) => { const q = MX.mul([1 / MX.GW, 0, 0, 0, 1 / gh, 0, 0, 0, 1], H); return q.map(v => +(v / q[8]).toPrecision(8)); };
  function solve(m) {
    const { frames, asp } = run, F = fieldOf(m), gh = frames[0].im.h, Hs = MX.chain(frames, F, m.cals.filter(q => q.H).map(q => ({ i: near(m.ts, q.t), H: toW(q.H, gh) })).filter(q => Math.abs(m.ts[q.i] - m.cals.find(z => near(m.ts, z.t) === q.i).t) < .3)), old = m.tr || [], H0 = m.H;
    m.H = Hs.map(H => H && to1(H, gh)); const ql = Hs.map((H, i) => H ? MX.match(H, F, frames[i].im) : 1), av = ql.map((_, i) => { const w = ql.slice(Math.max(0, i - 3), i + 4); return w.reduce((a, b) => a + b) / w.length; }), lo = av.indexOf(Math.min(...av)); m.weak = av[lo] < .4 ? m.ts[lo] : null; 
    // Al corregir el campo se conservan recorridos, nombres y equipos; solo se vuelve a seguir si el campo cambia mucho
    const inv = m.H.map(H => H && MX.inv(H)); let mv = 0, n = 0; for (const t of old) for (const o of t.o) if (inv[o[0]]) { const [X, Y] = MX.ap(inv[o[0]], o[3] + o[5] / 2, o[4] + o[6]); mv += Math.min(20, Math.hypot(X - o[1], Y - o[2])); n++; }
    if (n && H0 && H0.length === m.H.length && H0.every((h, i) => !h === !m.H[i]) && mv / n < 3) { for (const t of old) for (const o of t.o) if (inv[o[0]]) [o[1], o[2]] = MX.ap(inv[o[0]], o[3] + o[5] / 2, o[4] + o[6]).map(v => +v.toFixed(2)); touch(m); return; }
    m.tr = MX.track(frames, Hs, F, gh / MX.GW); const pair = [];
    for (const t of m.tr) { const a = new Map(t.o.map(o => [o[0], o])); let b = null, bn = 3; for (const q of old) { let k = 0; for (const o of q.o) { const z = a.get(o[0]); if (z && Math.abs(z[3] - o[3]) + Math.abs(z[4] - o[4]) < .004) k++; } if (k > 3 && q.name) k += 1e4; if (k > bn) { bn = k; b = q; } } if (b) { t.name = b.name; t.th = b.th; pair.push([t, b]); } }
    const same = pair.filter(q => q[0].team === q[1].team).length, flip = pair.filter(q => q[0].team !== q[1].team && q[0].team !== 'x' && q[1].team !== 'x').length; if (flip > same) m.tr.forEach(t => { t.team = { a: 'b', b: 'a', x: 'x' }[t.team]; }); pair.forEach(([t, b]) => { t.team = b.team; });
    const keep = [m.teams?.a.c, m.teams?.b.c], cols = k => { const T = m.tr.filter(t => t.team === k), s = [0, 0, 0]; let n = 0; T.forEach(t => { t.c.forEach((v, i) => s[i] += v * t.o.length); n += t.o.length; }); return n ? hex(s.map(v => v / n)) : k === 'a' ? '#e6303c' : '#2456d6'; }; m.teams = { a: { name: m.teams?.a.name || 'Equipo 1', c: vivid(cols('a')) }, b: { name: m.teams?.b.name || 'Equipo 2', c: vivid(cols('b')) } }; const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), [A, B] = [m.teams.a.c, m.teams.b.c].map(rgb); if (old.length) Object.assign(m.teams.a, { c: keep[0] }), Object.assign(m.teams.b, { c: keep[1] }); else if (Math.hypot(...A.map((v, i) => v - B[i])) < 150) { m.teams.a.c = '#ff4b3e'; m.teams.b.c = '#2f9bff'; }
    m.tr.sort((a, b) => a.team.localeCompare(b.team) || b.o.length - a.o.length); m.on = m.on ?? true; touch(m);
  }
  // Los colores medios de una camiseta salen apagados: se avivan para que se lean sobre el césped
  function vivid(h) { let [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), md = (r + g + b) / 3; if (mx - mn < 28 || md > 140 && (mx - mn) / mx < .3) { const v = md > 95 ? 255 : 40; return v === 255 ? '#ffffff' : '#282c2a'; } const q = [r, g, b].map(v => (v - mn) / (mx - mn)); return '#' + q.map(v => Math.round(55 + v * 200).toString(16).padStart(2, '0')).join(''); }
  async function thumbs(vt, m) {
    const j = m.tr.filter(t => !t.th).map(t => { const o = [...t.o].sort((a, b) => b[6] - a[6])[Math.floor(t.o.length * .25)]; return { t, o, at: m.ts[o[0]] }; }).sort((a, b) => a.at - b.at), x = ctxOf(44, 66); let i = 0; if (!j.length) return;
    for await (const f of new Mediabunny.CanvasSink(vt, { poolSize: 2 }).canvasesAtTimestamps(j.map(q => q.at))) { const { t, o } = j[i++]; if (!f) continue; const W = f.canvas.width, H = f.canvas.height, hh = o[6] * H * 1.15, ww = hh * 44 / 66; x.fillStyle = '#000'; x.fillRect(0, 0, 44, 66); x.drawImage(f.canvas, (o[3] + o[5] / 2) * W - ww / 2, (o[4] - o[6] * .06) * H, ww, hh, 0, 0, 44, 66); t.th = x.canvas.toDataURL('image/jpeg', .7); }
  }

  /* ---------- Pantallas ---------- */
  function ui(A) {
    const { $, h, put, fld, ck, modal, confirmBox, toast, fmt, fsafe, vid } = A, cv = $('mxv'), P = $('pMx'); let c = null, tab = 'campo', pickP = null, sel = null, chk = false, busy = null, drag = null, rTeam = 'a', rSel = null, key = '';
    const M = () => c?.mx, dirty = () => { key = ''; A.save(); };
    const frame = () => { const a = A.adj(), W = cv.width, H = cv.height, z = a?.zoom || 1; return { x: (W - W * z) / 2 + (a?.px || 0) * (z - 1) / 2 * W, y: (H - H * z) / 2 + (a?.py || 0) * (z - 1) / 2 * H, w: W * z, h: H * z }; };
    const calHere = make => { const m = M(), t = vid.currentTime; let q = m.cals.find(q => Math.abs(q.t - t) < .045); if (!q && make) { q = { t: +t.toFixed(4), pts: {} }; m.cals.push(q); m.cals.sort((a, b) => a.t - b.t); } return q; };
    function open(clip, quiet) { A.stop(); c = clip; c.mx ||= { kind: 'f11', L: 105, W: 68, cals: [], show: { ...SHOW } }; tab = M().tr ? 'res' : 'campo'; pickP = sel = rSel = null; (innerWidth <= 860 ? $('left').append(P) : $('side').prepend(P)); doc.body.classList.add('mxon'); P.hidden = false; view(); if (innerWidth <= 860 && !quiet) $('left').scrollIntoView({ block: 'start' }); }
    function close() { if (!c) return; busy?.abort(); if (c.mx && !c.mx.tr && !c.mx.cals.length) delete c.mx; c = null; doc.body.classList.remove('mxon'); P.hidden = true; P.replaceChildren(); cv.className = 'off'; key = ''; A.save(); }

    /* Campo */
    function mini(w, draw, F = fieldOf(M())) { const d = Math.min(2, devicePixelRatio || 1), pad = 12, k = (w - pad * 2) / F.L, H = F.W * k + pad * 2, e = h('canvas', { width: w * d, height: H * d, style: { width: '100%', 'aspect-ratio': `${w}/${H}` } }), x = e.getContext('2d'); x.scale(d, d); x.fillStyle = '#1c3328'; x.fillRect(0, 0, w, H); const T = p => [pad + p[0] * k, pad + p[1] * k]; e.k = k; e.pad = pad; e.T = T; const L = () => { x.strokeStyle = 'rgba(255,255,255,.62)'; x.lineWidth = 1.4; F.segs.forEach(s => { x.beginPath(); s.forEach(p => x.lineTo(...T(p))); x.stroke(); }); }; draw(x, T, L, k); return e; }
    function fitCal(q) {
      const m = M(), F = fieldOf(m), ids = Object.keys(q.pts); delete q.H; q.msg = ''; if (ids.length < 4) return; const gh = Math.round(MX.GW * vid.videoHeight / vid.videoWidth), p = ids.map(i => { const f = F.pts.find(z => z.id === i); return [f.x, f.y, q.pts[i][0] * MX.GW, q.pts[i][1] * gh]; });
      for (let i = 0; i < p.length; i++) { const r = p.filter((_, j) => j !== i); let flat = true; const [a] = r, b = r.reduce((s, z) => Math.hypot(z[0] - a[0], z[1] - a[1]) > Math.hypot(s[0] - a[0], s[1] - a[1]) ? z : s, a), L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const z of r) if (Math.abs((b[0] - a[0]) * (z[1] - a[1]) - (b[1] - a[1]) * (z[0] - a[0])) / L > 1) flat = false; if (flat) { q.msg = 'Casi todos los puntos están en la misma línea. Marca otro que quede lejos de ella.'; return; } }
      let H = MX.fit(p); if (!H) { q.msg = 'Esos puntos no cuadran. Revisa que cada uno esté en su sitio.'; return; }
      const er = p.map((z, i) => { const [u, v] = MX.ap(H, z[0], z[1]); return [Math.hypot(u - z[2], v - z[3]), ids[i]]; }).sort((a, b) => b[0] - a[0]), sd = p.map(z => Math.sign(H[6] * z[0] + H[7] * z[1] + H[8])); if (er[0][0] > 22 || new Set(sd).size > 1) { q.msg = `Los puntos no cuadran entre sí. Revisa «${F.pts.find(z => z.id === er[0][1]).n}».`; return; }
      const x = ctxOf(MX.GW, gh); x.drawImage(vid, 0, 0, MX.GW, gh); const s = MX.lock(H, F, { g: gray(x.getImageData(0, 0, MX.GW, gh).data, MX.GW * gh), w: MX.GW, h: gh }); q.snap = s.q > .68; q.H = to1(s.H, gh);
    }
    function campo() {
      const m = M(), F = fieldOf(m), q = calHere(), done = q ? Object.keys(q.pts) : [], good = m.cals.filter(z => z.H).length;
      const kind = h('select', { onchange: async () => { if (m.cals.length && !await confirmBox('Cambiar de campo', 'Se borrarán los puntos marcados y las métricas de este clip.', 'Cambiar')) return view(); const K = MX.KIND[kind.value]; Object.assign(m, { kind: kind.value, L: K.L, W: K.W, cals: [] }); delete m.tr; delete m.H; pickP = null; dirty(); view(); } }, Object.entries(MX.KIND).map(([k, v]) => h('option', { value: k }, v.name))); kind.value = m.kind;
      const dim = k => { const i = h('input', { type: 'number', min: 15, max: 130, step: .5, value: m[k], onchange: () => { m[k] = clamp(+i.value || MX.KIND[m.kind][k], 15, 130); m.cals.forEach(z => { if (Math.abs(z.t - vid.currentTime) < .045) fitCal(z); }); dirty(); view(); } }); return i; };
      const map = mini(340, (x, T, L) => { L(); for (const p of F.pts) { const [X, Y] = T([p.x, p.y]), on = done.includes(p.id), s = p.id === pickP; x.beginPath(); x.arc(X, Y, s ? 8 : on ? 6 : 4.5, 0, 7); x.fillStyle = s ? '#ffd23f' : on ? '#30d158' : '#fff'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#1c3328'; x.stroke(); } });
      map.onclick = e => { const b = map.getBoundingClientRect(), k = 340 / b.width, X = (e.clientX - b.left) * k, Y = (e.clientY - b.top) * k; let best = null, d = 24; for (const p of F.pts) { const [u, v] = map.T([p.x, p.y]), z = Math.hypot(u - X, v - Y); if (z < d) { d = z; best = p.id; } } if (best) { pickP = best; view(); } }; map.style.cursor = 'pointer';
      const list = h('select', { 'aria-label': 'Punto del campo', onchange: () => { pickP = list.value || null; view(); } }, h('option', { value: '' }, 'Elige un punto'), F.pts.map(p => h('option', { value: p.id }, (done.includes(p.id) ? '✓ ' : '') + p.n))); list.value = pickP || '';
      const st = q?.H ? ['ok', q.snap ? 'El campo encaja con las líneas del vídeo.' : 'Campo colocado. Si las líneas amarillas no coinciden con las del vídeo, arrastra los puntos o marca alguno más.'] : q?.msg ? ['bad', q.msg] : done.length ? ['', `${done.length} de 4 puntos marcados.`] : ['', good ? 'Este instante no está marcado, pero ya hay otro que sí.' : '']; 
      return [h('p', {}, m.tr ? 'Si en algún momento las líneas amarillas se separan del campo, para ahí el vídeo y marca otra vez 4 puntos. Se corrige todo el clip.' : 'Para el vídeo donde se vean bien las líneas y marca 4 puntos o más. La cámara puede moverse: solo hace falta marcarlo una vez.'),
        h('div', { className: 'cols3' }, fld('Campo', kind), fld('Largo (m)', dim('L')), fld('Ancho (m)', dim('W'))),
        h('div', { className: 'fld' }, 'Elige un punto y tócalo en el vídeo. La banda de abajo es la más cercana a la cámara.', map), list,
        pickP && !done.includes(pickP) && h('p', { className: 'say' }, `Ahora toca en el vídeo: ${F.pts.find(p => p.id === pickP).n.toLowerCase()}.`), st[1] && h('p', { className: 'say ' + st[0] }, st[1]),
        done.length > 0 && h('div', { className: 'row' }, pickP && done.includes(pickP) && h('button', { onclick: () => { delete q.pts[pickP]; fitCal(q); if (!Object.keys(q.pts).length) m.cals = m.cals.filter(z => z !== q); dirty(); view(); } }, 'Quitar este punto'), h('button', { onclick: () => { m.cals = m.cals.filter(z => z !== q); pickP = null; dirty(); view(); } }, 'Borrar los puntos de aquí')),
        m.cals.length > (q ? 1 : 0) && h('div', { className: 'row' }, h('span', { className: 'hint' }, 'Marcado en:'), m.cals.map(z => h('button', { 'aria-pressed': String(z === q), onclick: () => { A.seek(z.t); setTimeout(view, 250); } }, fmt(z.t - c.in, 1)))),
        m.tr && run?.c === c ? h('button', { className: 'p', disabled: !good, onclick: () => { try { solve(m); dirty(); tab = 'res'; sel = rSel = null; toast('Métricas corregidas.'); view(); } catch (e) { toast('No se pudo corregir: ' + e.message); } } }, 'Aplicar la corrección') : h('button', { className: 'p', disabled: !good, onclick: start }, m.tr ? 'Analizar otra vez' : 'Analizar el clip'), h('p', { className: 'hint' }, 'El análisis se hace en tu dispositivo. Detector: matchvision (YOLO11), licencia AGPL-3.0.')];
    }
    async function start() {
      const m = M(), clip = c, dur = c.out - c.in; if (dur > 120) return toast('El clip dura más de 2 minutos. Recórtalo para sacar las métricas.', null, 7000);
      A.pause(); busy = new AbortController(); const sg = busy.signal, bar = h('progress', { max: 1, value: 0 }), msg = h('p', {}, 'Empezando'); let lock; try { lock = await navigator.wakeLock?.request('screen'); } catch {}
      view([h('p', {}, 'El vídeo se analiza en tu dispositivo. No cierres la app ni cambies de pestaña.'), bar, msg, h('button', { onclick: () => busy?.abort() }, 'Cancelar')]);
      try { const ok = await analyse(clip, A.blob(clip), m, sg, (p, t) => { bar.value = p; msg.textContent = t; }); if (ok) { tab = 'jug'; const n = m.H.filter(Boolean).length; if (!m.tr.length) { tab = 'campo'; toast('No se ha encontrado ningún jugador dentro del campo. Revisa los puntos marcados.', null, 8000); } else if (n < m.H.length * .9) toast(`Hay un cambio de plano: solo se ha medido ${num(n / m.H.length * 100)} % del clip. Marca el campo también en la otra parte.`, null, 9000); else toast('Análisis terminado. Pon nombre a los jugadores que te interesen.'); } }
      catch (e) { console.error(e); toast(/fetch|descargar|network/i.test(e.message) ? 'La primera vez hace falta internet para descargar el modelo. Conéctate e inténtalo otra vez.' : 'No se pudo analizar: ' + e.message, null, 9000); }
      lock?.release?.(); busy = null; A.save(); if (c === clip) { dirty(); view(); }
    }

    /* Jugadores */
    const names = () => [...new Set(A.clips().flatMap(k => k.mx?.tr?.map(t => t.name) || []).filter(Boolean))].sort();
    const thumbEl = t => h('img', { src: t.th || 'data:,', width: 32, height: 48, alt: '', loading: 'lazy' });
    function jug() {
      const m = M(), i = m.tr.findIndex(t => t.id === sel), s = m.tr[i], lab = (t, j) => t.name || (t.team === 'x' ? 'Otro ' : 'Jugador ') + (j + 1);
      const col = k => { const e = h('input', { type: 'color', value: m.teams[k].c, 'aria-label': 'Color de ' + m.teams[k].name, onchange: () => { m.teams[k].c = e.value; touch(m); dirty(); view(); } }), n = h('input', { type: 'text', value: m.teams[k].name, maxLength: 24, 'aria-label': 'Nombre del equipo', onchange: () => { m.teams[k].name = n.value.trim() || 'Equipo'; dirty(); view(); } }); return h('div', { className: 'row nw' }, e, n); };
      let card; if (s) {
        const nm = h('input', { type: 'text', value: s.name, maxLength: 24, list: 'mxNames', placeholder: 'Nombre o dorsal', autocomplete: 'off', onchange: () => { s.name = nm.value.trim(); touch(m); dirty(); view(); } }), tm = h('select', { onchange: () => { s.team = tm.value; touch(m); dirty(); view(); } }, h('option', { value: 'a' }, m.teams.a.name), h('option', { value: 'b' }, m.teams.b.name), h('option', { value: 'x' }, 'Árbitro u otro')); tm.value = s.team;
        card = h('div', { className: 'mxcard' }, h('div', { className: 'row nw' }, thumbEl(s), h('div', { style: { flex: 1 } }, h('b', {}, lab(s, i)), h('div', { className: 'hint' }, `Visible ${seen(s, m)} s`))), h('datalist', { id: 'mxNames' }, names().map(n => h('option', { value: n }))), h('div', { className: 'cols' }, fld('Nombre', nm), fld('Equipo', tm)),
          h('div', { className: 'row' }, h('button', { title: 'Úsalo si el seguimiento salta de un jugador a otro', onclick: () => split(s) }, 'Desde aquí es otro'), h('button', { i: 'trash', onclick: () => { const bk = m.tr; m.tr = m.tr.filter(t => t !== s); sel = null; touch(m); dirty(); view(); toast('Recorrido quitado', ['Deshacer', () => { m.tr = bk; touch(m); dirty(); view(); }]); } }, 'Quitar')));
      }
      const row = (t, j) => h('button', { className: 'mxr', 'aria-pressed': String(t === s), onclick: () => { sel = t.id; const T = vid.currentTime, o = t.o.reduce((a, b) => Math.abs(m.ts[b[0]] - T) < Math.abs(m.ts[a[0]] - T) ? b : a); A.seek(m.ts[o[0]] + .001); dirty(); view(); } }, thumbEl(t), h('span', {}, lab(t, j)), h('small', {}, seen(t, m) + ' s'));
      return [h('p', {}, 'Toca un jugador en el vídeo o en la lista y ponle nombre. Si aparece varias veces, usa el mismo nombre y se suman sus datos.'), card, ...['a', 'b', 'x'].map(k => { const L = m.tr.map((t, j) => [t, j]).filter(z => z[0].team === k); return (k !== 'x' || L.length) && h('div', { className: 'mxt' }, k === 'x' ? h('h3', {}, 'Árbitros y otros') : col(k), L.map(z => row(...z))); }), h('button', { className: 'p', onclick: () => go('res') }, 'Ver resultados')];
    }
    const seen = (t, m) => num(t.o.length > 1 ? m.ts[t.o[t.o.length - 1][0]] - m.ts[t.o[0][0]] : 0);
    function split(s) { const m = M(), T = vid.currentTime, a = s.o.filter(o => m.ts[o[0]] < T - .01), b = s.o.filter(o => m.ts[o[0]] >= T - .01); if (a.length < 2 || b.length < 2) return toast('Mueve el vídeo al momento en que cambia de jugador y pulsa otra vez.'); const n = { ...s, id: 'j' + Math.random().toString(36).slice(2, 8), name: '', o: b }; s.o = a; m.tr.splice(m.tr.indexOf(s) + 1, 0, n); sel = n.id; touch(m); dirty(); view(); toast('Separado en dos. Pon nombre al segundo.'); }

    /* Resultados */
    const go = t => { tab = t; pickP = null; view(); };
    function heat(p) {
      return mini(340, (x, T, L, k) => { const F = fieldOf(M()), nx = 52, ny = Math.round(nx * F.W / F.L), g = new Float32Array(nx * ny), sg = 1.7; for (const a of p.parts) for (const q of a) { const cx = q[1] / F.L * nx, cy = q[2] / F.W * ny; for (let j = Math.max(0, Math.floor(cy - 5)); j < Math.min(ny, cy + 5); j++) for (let i = Math.max(0, Math.floor(cx - 5)); i < Math.min(nx, cx + 5); i++) g[j * nx + i] += Math.exp(-((i + .5 - cx) ** 2 + (j + .5 - cy) ** 2) / 2 / sg / sg); } const mx = Math.max(1e-6, ...g);
        const o = ctxOf(nx, ny), im = o.createImageData(nx, ny); g.forEach((v, i) => { const z = v / mx; im.data.set([255, 150 + 90 * z, 40 + 120 * z * z, 235 * Math.min(1, z * 1.3)], i * 4); }); o.putImageData(im, 0, 0); x.imageSmoothingEnabled = true; const [X, Y] = T([0, 0]); x.drawImage(o.canvas, X, Y, F.L * k, F.W * k); L();
        x.strokeStyle = '#fff'; x.lineWidth = 2; for (const a of p.parts) { x.beginPath(); a.forEach(q => x.lineTo(...T([q[1], q[2]]))); x.stroke(); } const l = p.parts[p.parts.length - 1], e = l?.[l.length - 1]; if (e) { x.beginPath(); x.arc(...T([e[1], e[2]]), 5, 0, 7); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#1c3328'; x.stroke(); } });
    }
    const ZC = ['#fff1c9', '#ffd98a', '#ffb84d', '#f58a1f', '#d95b00'];
    function detail(p) {
      const s = p.st, tile = (v, u, t) => h('div', { className: 'tile' }, h('b', {}, v, u && h('small', {}, ' ' + u)), h('span', {}, t)), tot = Math.max(.1, s.dist);
      return h('div', { className: 'mxcard' }, h('div', { className: 'hd2' }, h('h3', {}, p.label), h('button', { onclick: () => { rSel = null; view(); } }, 'Cerrar')),
        h('div', { className: 'tiles' }, tile(num(s.dist), 'm', 'Distancia'), tile(num(s.max, 1), 'km/h', 'Velocidad máxima'), tile(num(s.avg, 1), 'km/h', 'Velocidad media'), tile(num(s.sprints), '', 'Sprints'), tile(num(s.hi), 'm', 'A más de 20 km/h'), p.riv != null && tile(num(p.riv, 1), 'm', 'Al rival más cercano')),
        h('div', { className: 'fld' }, 'Metros a cada velocidad', h('div', { className: 'zs' }, MX.ZONES.map(([n, a, b], i) => h('div', {}, h('span', {}, `${n} (${b > 90 ? 'más de ' + a : a + '–' + b} km/h)`), h('i', {}, h('u', { style: { width: s.zones[i] / tot * 100 + '%', background: ZC[i] } })), h('b', {}, num(s.zones[i]) + ' m'))))), h('div', { className: 'fld' }, `Mapa de calor y recorrido. Visto ${num(s.time, 1)} s de ${num(c.out - c.in, 1)} s.`, heat(p)));
    }
    function res() {
      const m = M(), all = people(m), L = all.filter(p => p.team === rTeam).sort((a, b) => b.st.dist - a.st.dist), tm = all.teams[rTeam], s = { ...SHOW, ...m.show }, d = all.find(p => p.key === rSel), sh = (k, t) => ck(t, s[k], v => { m.show = { ...SHOW, ...m.show, [k]: v }; dirty(); });
      return [h('div', { className: 'seg', role: 'radiogroup', 'aria-label': 'Equipo' }, ['a', 'b'].map(k => h('button', { role: 'radio', 'aria-checked': String(k === rTeam), onclick: () => { rTeam = k; rSel = null; view(); } }, h('i', { className: 'dotc', style: { background: m.teams[k].c } }), m.teams[k].name))),
        m.weak != null && h('div', { className: 'say bad' }, 'En algún momento el campo no encaja bien y las medidas pueden fallar. ', h('button', { style: { 'margin-top': '6px' }, onclick: () => { A.seek(m.weak); go('campo'); } }, 'Revisar ese momento')), tm && h('p', { className: 'hint' }, `Los jugadores visibles ocupan de media ${num(tm.w)} m de ancho y ${num(tm.d)} m de largo.`), d && detail(d),
        L.length ? h('table', { className: 'mxtab' }, h('thead', {}, h('tr', {}, ['Jugador', 'Metros', 'Máx. km/h', 'Sprints'].map(t => h('th', {}, t)))), h('tbody', {}, L.map(p => h('tr', { className: p.key === rSel ? 'on' : '', onclick: () => { rSel = p.key; view(); P.querySelector('.mxcard')?.scrollIntoView({ block: 'nearest' }); } }, h('td', {}, h('button', {}, p.label)), h('td', {}, num(p.st.dist)), h('td', {}, num(p.st.max, 1)), h('td', {}, num(p.st.sprints)))))) : h('p', { className: 'none' }, 'No hay jugadores en este equipo.'),
        h('div', { className: 'mxt' }, h('h3', {}, 'Mostrar en el vídeo y al exportar'), ck('Mostrar los datos sobre el vídeo', !!m.on, v => { m.on = v; dirty(); view(); }), m.on && h('div', { className: 'cols' }, sh('ring', 'Círculo en los pies'), sh('name', 'Nombre o número'), sh('speed', 'Velocidad (con nombre)'), sh('path', 'Recorrido'), sh('named', 'Solo con nombre'))),
        h('div', { className: 'row' }, h('button', { i: 'board', onclick: toBoard }, 'Posiciones medias a la pizarra'), h('button', { i: 'install', onclick: () => A.saveFile(csv([c]), fsafe('Métricas ' + c.name) + '.csv') }, 'Tabla para Excel'), A.clips().filter(k => k.mx?.tr).length > 1 && h('button', { onclick: summary }, 'Resumen de todos los clips')),
        h('p', { className: 'hint' }, 'Son medidas aproximadas hechas con el vídeo, no con GPS. Solo cuentan los segundos en que se ve al jugador.')];
    }
    const cell = v => /[;"\n]/.test(v = String(v)) || /^[=+\-@]/.test(v) && isNaN(v.replace(',', '.')) ? `"${(/^[=+\-@]/.test(v) ? "'" : '') + v.replace(/"/g, '""')}"` : v, n1 = (v, d = 1) => v == null ? '' : v.toFixed(d).replace('.', ',');
    const csv = cs => new Blob(['\ufeff' + [['Clip', 'Equipo', 'Jugador', 'Segundos visto', 'Distancia (m)', 'Metros por minuto', 'Velocidad media (km/h)', 'Velocidad máxima (km/h)', 'Sprints', 'Metros a más de 20 km/h', ...MX.ZONES.map(z => z[0] + ' (m)'), 'Rival más cercano (m)', 'Posición media, largo (m)', 'Posición media, ancho (m)'], ...cs.flatMap(k => people(k.mx).filter(p => p.team !== 'x').map(p => [k.name, k.mx.teams[p.team].name, p.label, n1(p.st.time), n1(p.st.dist), n1(p.st.time ? p.st.dist / p.st.time * 60 : 0), n1(p.st.avg), n1(p.st.max), p.st.sprints, n1(p.st.hi), ...p.st.zones.map(z => n1(z)), n1(p.riv), n1(p.st.x), n1(p.st.y)]))].map(r => r.map(cell).join(';')).join('\r\n')], { type: 'text/csv' });
    function summary() {
      const cs = A.clips().filter(k => k.mx?.tr), g = new Map(); cs.forEach(k => people(k.mx).filter(p => p.name).forEach(p => { const z = g.get(p.name.toLowerCase()) || { name: p.name, n: 0, dist: 0, max: 0, sp: 0, time: 0 }; z.n++; z.dist += p.st.dist; z.max = Math.max(z.max, p.st.max); z.sp += p.st.sprints; z.time += p.st.time; g.set(p.name.toLowerCase(), z); })); const L = [...g.values()].sort((a, b) => b.dist - a.dist);
      modal('Resumen de todos los clips', L.length ? h('table', { className: 'mxtab' }, h('thead', {}, h('tr', {}, ['Jugador', 'Clips', 'Metros', 'Máx. km/h', 'Sprints'].map(t => h('th', {}, t)))), h('tbody', {}, L.map(z => h('tr', {}, h('td', {}, z.name), h('td', {}, z.n), h('td', {}, num(z.dist)), h('td', {}, num(z.max, 1)), h('td', {}, num(z.sp)))))) : h('p', {}, 'Pon nombre a los jugadores en cada clip para sumar sus datos.'), [{ t: 'Cerrar' }, { t: 'Tabla para Excel', main: true, v: () => true }]).then(r => r && A.saveFile(csv(cs), 'Métricas de todos los clips.csv'));
    }
    function toBoard() {
      const m = M(), H = Draw.PITCH[m.kind].h, F = fieldOf(m), P2 = people(m).filter(p => p.team !== 'x' && p.st.time > 1), long = {}; for (const k of ['a', 'b']) long[k] = P2.filter(p => p.team === k).sort((a, b) => b.st.time - a.st.time).slice(0, 11);
      const shapes = ['a', 'b'].flatMap(k => long[k].map(p => ({ k: 'token', team: k, x: clamp(30 + p.st.x / F.L * 940, 20, 980), y: clamp(24 + p.st.y / F.W * (H - 48), 20, H - 20), c: m.teams[k].c, n: /^\d{1,3}$/.test(p.name) ? p.name : String(p.n), name: /^\d{1,3}$/.test(p.name) ? '' : p.name })));
      A.addBoard({ name: 'Posiciones medias · ' + c.name, pitch: m.kind, a: { c: m.teams.a.c, g: '#ffd23f', f: '' }, b: { c: m.teams.b.c, g: '#30c26a', f: '' }, shapes });
    }
    function view(body) {
      if (!c) return; const m = M(), T = [['campo', '1. Campo'], ['jug', '2. Jugadores'], ['res', '3. Resultados']]; key = ''; const y = P.parentNode.scrollTop;
      put(P, h('div', { className: 'hd2' }, h('h2', {}, 'Métricas de jugadores'), h('button', { i: 'close', onclick: close }, 'Cerrar')), h('div', { className: 'seg', role: 'radiogroup', 'aria-label': 'Paso' }, T.map(([k, t]) => h('button', { role: 'radio', disabled: !!busy || k !== 'campo' && !m.tr, 'aria-checked': String(tab === k), onclick: () => go(k) }, t))), ...body || (tab === 'campo' ? campo() : tab === 'jug' ? jug() : res())); P.parentNode.scrollTop = y;
      cv.className = busy || tab === 'res' ? 'off' : '';
    }

    /* Capa sobre el vídeo */
    let last = -1;
    function paint(clip) {
      const m = clip?.mx, t = vid.currentTime; if (c && clip !== c) close(); const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = Math.round(b.width * d), H = Math.round(b.height * d), a = A.adj(), k = [clip?.id, t, W, H, a?.zoom, a?.px, a?.py, tab, !!c, sel, pickP, m?.rev, drag?.n, clip && m?.cals.length].join(); if (k === key || !W) return; key = k;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } const x = cv.getContext('2d'), f = frame(); x.clearRect(0, 0, W, H); if (!m) return;
      if (c && !busy && Math.abs(t - last) > .04 && vid.paused && tab === 'campo') { last = t; view(); key = k; }
      if (c && tab === 'campo') {
        const F = fieldOf(m), q = calHere(), Hh = q?.H || at(m, t); if (Hh && (q || m.H)) { lines(x, F, Hh, f, 'rgba(0,0,0,.45)', 4 * d); lines(x, F, Hh, f, '#ffd23f', 1.8 * d); }
        if (q) for (const i in q.pts) { const X = f.x + q.pts[i][0] * f.w, Y = f.y + q.pts[i][1] * f.h; x.lineWidth = 2 * d; x.strokeStyle = '#000'; x.fillStyle = i === pickP ? '#ffd23f' : '#30d158'; x.beginPath(); x.arc(X, Y, 6 * d, 0, 7); x.fill(); x.stroke(); }
        if (drag) { const r = Math.min(W, H) * .2, left = drag.p[0] > .5, cx = left ? r + 8 * d : W - r - 8 * d, cy = r + 8 * d, z = 3.2, vw = vid.videoWidth, vh = vid.videoHeight, sw = 2 * r / f.w * vw / z, shh = 2 * r / f.h * vh / z; x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = '#000'; x.fill(); x.clip(); x.drawImage(vid, drag.p[0] * vw - sw / 2, drag.p[1] * vh - shh / 2, sw, shh, cx - r, cy - r, 2 * r, 2 * r); x.strokeStyle = '#ffd23f'; x.lineWidth = 1.5 * d; x.beginPath(); x.moveTo(cx - r, cy); x.lineTo(cx + r, cy); x.moveTo(cx, cy - r); x.lineTo(cx, cy + r); x.stroke(); x.restore(); x.lineWidth = 3 * d; x.strokeStyle = '#ffd23f'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); }
        return;
      }
      if (c && tab === 'jug') { x.lineWidth = 2 * d; x.font = `700 ${13 * d}px "Barlow Condensed",sans-serif`; x.textAlign = 'center'; for (const [n, r] of boxesAt(m, t)) { const s = n.id === sel, X = f.x + r[3] * f.w, Y = f.y + r[4] * f.h, w = r[5] * f.w, hh = r[6] * f.h; x.strokeStyle = colorOf(m, n.team); x.lineWidth = (s ? 4 : 2) * d; x.strokeRect(X, Y, w, hh); const l = n.name || String(m.tr.indexOf(n) + 1), tw = x.measureText(l).width + 8 * d; x.fillStyle = s ? '#ffd23f' : 'rgba(10,14,11,.8)'; x.fillRect(X + w / 2 - tw / 2, Y - 17 * d, tw, 16 * d); x.fillStyle = s ? '#111' : '#fff'; x.fillText(l, X + w / 2, Y - 5 * d); } return; }
      overlay(x, m, t, f);
    }
    const boxesAt = (m, t) => m.tr.flatMap(n => { let b = null; for (const o of n.o) if (!b || Math.abs(m.ts[o[0]] - t) < Math.abs(m.ts[b[0]] - t)) b = o; return b && Math.abs(m.ts[b[0]] - t) < .25 ? [[n, b]] : []; });
    const pos = e => { const b = cv.getBoundingClientRect(), f = frame(), k = cv.width / b.width; return [((e.clientX - b.left) * k - f.x) / f.w, ((e.clientY - b.top) * k - f.y) / f.h, f.w / k, f.h / k]; };
    cv.onclick = e => e.stopPropagation();
    cv.onpointerdown = e => {
      e.stopPropagation(); e.preventDefault(); if (!c || busy) return; A.pause(); const m = M(), [x, y, w, hh] = pos(e);
      if (tab === 'jug') { let b = null, d = 40; for (const [n, r] of boxesAt(m, vid.currentTime)) { const z = Math.hypot((x - r[3] - r[5] / 2) * w, (y - r[4] - r[6] / 2) * hh); if (z < d) { d = z; b = n; } } if (b) { sel = b.id; view(); } return; }
      const q = calHere(); let id = null, d = 20; if (q) for (const i in q.pts) { const z = Math.hypot((x - q.pts[i][0]) * w, (y - q.pts[i][1]) * hh); if (z < d) { d = z; id = i; } } if (!id || pickP && !q?.pts[pickP]) id = pickP; if (!id) return toast('Primero elige un punto en el dibujo del campo.');
      pickP = id; drag = { id, p: [clamp(x, 0, 1), clamp(y, 0, 1)], n: 1 }; calHere(true).pts[id] = drag.p; cv.setPointerCapture(e.pointerId);
    };
    cv.onpointermove = e => { if (!drag) return; const [x, y] = pos(e); drag.p = [clamp(x, 0, 1), clamp(y, 0, 1)]; drag.n++; const q = calHere(true); q.pts[drag.id] = drag.p; delete q.H; };
    cv.onpointerup = cv.onpointercancel = () => { if (!drag) return; drag = null; fitCal(calHere(true)); dirty(); view(); };
    return { open, close, paint, get on() { return !!c; }, refresh: () => view() };
  }
  return { ui, overlay, people, analyse, fieldOf };
})();

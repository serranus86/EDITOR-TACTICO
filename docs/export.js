'use strict';
/* Montaje y exportación: genera MP4 (o WebM si el navegador no sabe H.264), ZIP y PowerPoint. Todo en el dispositivo. */
const Film = (() => {
  const FPS = 30, SR = 48000, SPF = SR / FPS;
  const load = (src, name) => window[name] ? Promise.resolve(window[name]) : new Promise((ok, ko) => {
    const s = document.createElement('script'); s.src = src;
    s.onload = () => ok(window[name]); s.onerror = () => ko(new Error('No se pudo cargar ' + src)); document.head.append(s);
  });
  const lib = () => load('lib/mediabunny.min.js', 'Mediabunny');
  const even = n => Math.max(2, Math.round(n / 2) * 2);
  class Cancelled extends Error {}

  // Cambia la velocidad del sonido sin cambiar el tono (WSOLA)
  function stretch(ch, speed, len) {
    if (Math.abs(speed - 1) < .001) return ch.map(c => { const o = new Float32Array(len); o.set(c.subarray(0, len)); return o; });
    const N = 2048, H = N / 2, S = 480, A = ch[0], out = ch.map(() => new Float32Array(len + N));
    const win = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
    let prev = -1;
    for (let o = 0; o < len; o += H) {
      let p = Math.round(o * speed);
      if (prev >= 0) {
        const ref = prev + H; let best = -Infinity, bp = p;
        for (let d = -S; d <= S; d += 8) {
          const q = p + d; if (q < 0 || q + H >= A.length || ref + H >= A.length) continue;
          let c = 0; for (let i = 0; i < H; i += 8) c += A[q + i] * A[ref + i];
          if (c > best) { best = c; bp = q; }
        }
        p = bp;
      }
      ch.forEach((c, k) => { for (let i = 0; i < N; i++) { const q = p + i; if (q >= c.length) break; out[k][o + i] += c[q] * (prev < 0 && i < H ? 1 : win[i]); } });
      prev = p;
    }
    return out.map(o => o.subarray(0, len));
  }

  async function readAudio(track, t0, t1, vol) {
    const MB = Mediabunny, need = Math.ceil((t1 - t0) * SR); let buf = null, sr = 0;
    for await (const { buffer: b, timestamp } of new MB.AudioBufferSink(track).buffers(t0, t1)) {
      if (!buf) { sr = b.sampleRate; buf = [0, 1].map(() => new Float32Array(Math.ceil((t1 - t0) * sr) + 1)); }
      let at = Math.round((timestamp - t0) * sr), skip = Math.max(0, -at); at = Math.max(0, at);
      const n = Math.min(b.length - skip, buf[0].length - at); if (n <= 0) continue;
      for (let c = 0; c < 2; c++) buf[c].set(b.getChannelData(Math.min(c, b.numberOfChannels - 1)).subarray(skip, skip + n), at);
    }
    if (!buf) return null;
    const oc = new OfflineAudioContext(2, need, SR), ab = oc.createBuffer(2, buf[0].length, sr), src = oc.createBufferSource(), g = oc.createGain();
    buf.forEach((d, c) => ab.copyToChannel(d, c)); src.buffer = ab; g.gain.value = vol; src.connect(g).connect(oc.destination); src.start();
    const r = await oc.startRendering(); return [r.getChannelData(0), r.getChannelData(1)];
  }

  // Imagen del vídeo con aumento, posición y brillo. Igual que la vista previa.
  function paint(ctx, img, iw, ih, W, H, adj) {
    const s = Math.min(W / iw, H / ih), w = iw * s, h = ih * s, x = (W - w) / 2, y = (H - h) / 2, z = adj.zoom || 1;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const dw = w * z, dh = h * z, dx = x + (w - dw) / 2 + (adj.px || 0) * (z - 1) / 2 * w, dy = y + (h - dh) / 2 + (adj.py || 0) * (z - 1) / 2 * h, b = adj.bright ?? 1;
    ctx.drawImage(img, dx, dy, dw, dh);
    if (b > 1) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, b - 1); ctx.drawImage(img, dx, dy, dw, dh); }
    if (b < 1) { ctx.fillStyle = '#000'; ctx.globalAlpha = 1 - b; ctx.fillRect(x, y, w, h); }
    ctx.restore(); return { x, y, w, h, im: { x: dx, y: dy, w: dw, h: dh } };
  }

  const fit = (ctx, text, px, max, weight = 700) => { do { ctx.font = `${weight} ${px}px "Barlow Condensed",sans-serif`; px *= .94; } while (ctx.measureText(text).width > max && px > 8); };
  function crestAt(ctx, img, x, y, size) { if (!img) return; const r = Math.min(size / img.width, size / img.height); ctx.drawImage(img, x + (size - img.width * r) / 2, y + (size - img.height * r) / 2, img.width * r, img.height * r); }
  // Portada y rótulos de categoría
  function card(ctx, W, H, o) {
    const u = H / 100, fg = Draw.ink(o.bg);
    ctx.fillStyle = o.bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = o.accent; ctx.beginPath(); ctx.moveTo(W * .74, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(W * .6, H); ctx.fill();
    crestAt(ctx, o.crest, W * .72, H * .5 - 21 * u, 42 * u);
    ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    fit(ctx, o.title, 17 * u, W * .53); ctx.fillText(o.title, W * .07, H * .53);
    if (o.sub) { ctx.globalAlpha = .8; fit(ctx, o.sub, 6.5 * u, W * .5, 600); ctx.fillText(o.sub, W * .07, H * .65); ctx.globalAlpha = 1; }
  }
  function label(ctx, box, cat, name) {
    const f = box.h * .042, p = f * .55, y = box.y + box.h - f * 3.1; let x = box.x + f * 1.1;
    ctx.save(); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.font = `700 ${f}px "Barlow Condensed",sans-serif`;
    const same = name.toLowerCase().startsWith(cat.name.toLowerCase());
    for (const [t, bg, fg] of same ? [[name, cat.color, Draw.ink(cat.color)]] : [[cat.name, cat.color, Draw.ink(cat.color)], [name, 'rgba(10,14,11,.82)', '#fff']]) {
      if (!t) continue; const w = Math.min(ctx.measureText(t).width, box.w * .6);
      ctx.fillStyle = bg; ctx.fillRect(x, y, w + p * 2, f * 1.7); ctx.fillStyle = fg; ctx.fillText(t, x + p, y + f * .9, w); x += w + p * 2;
    }
    ctx.restore();
  }

  class Maker {
    constructor(w, h, o = {}) { this.W = even(w); this.H = even(h); this.o = o; this.n = 0; this.pend = []; this.cv = document.createElement('canvas'); this.cv.width = this.W; this.cv.height = this.H; this.ctx = this.cv.getContext('2d', { alpha: false }); }
    async start() {
      const MB = await lib(), { W, H } = this;
      if (typeof VideoEncoder === 'undefined') throw new Error('Este navegador no puede crear vídeos. Abre la app con Chrome, Edge o Safari actualizados.');
      const bitrate = Math.round(W * H * FPS * (this.o.q || .16));
      let codec = await MB.getFirstEncodableVideoCodec(['avc'], { width: W, height: H, bitrate });
      let ac = await MB.getFirstEncodableAudioCodec(['aac'], { numberOfChannels: 2, sampleRate: SR, bitrate: 160000 });
      const mp4 = !!codec;
      if (!codec) codec = await MB.getFirstEncodableVideoCodec(['vp9', 'vp8', 'av1'], { width: W, height: H, bitrate });
      if (!codec) throw new Error('Este dispositivo no puede codificar vídeo a esta resolución. Prueba con 720p.');
      if (!ac || !mp4) ac = await MB.getFirstEncodableAudioCodec(['opus'], { numberOfChannels: 2, sampleRate: SR, bitrate: 128000 });
      this.ext = mp4 ? 'mp4' : 'webm'; this.mime = 'video/' + this.ext;
      this.out = new MB.Output({ format: mp4 ? new MB.Mp4OutputFormat({ fastStart: 'in-memory' }) : new MB.WebMOutputFormat(), target: new MB.BufferTarget() });
      this.vs = new MB.CanvasSource(this.cv, { codec, bitrate, keyFrameInterval: 1 }); this.out.addVideoTrack(this.vs, { frameRate: FPS });
      if (ac) { this.as = new MB.AudioBufferSource({ codec: ac, bitrate: ac === 'aac' ? 160000 : 128000 }); this.out.addAudioTrack(this.as); }
      await this.out.start(); return this;
    }
    // Un fotograma + su trozo de sonido (null = silencio)
    async frame(L, R, at) {
      if (this.o.signal?.aborted) throw new Cancelled();
      await this.vs.add(this.n / FPS, 1 / FPS); this.n++;
      this.pend.push(L ? [L, R, at] : null);
      if (this.pend.length >= FPS) await this.flush();
      this.o.tick?.();
    }
    async flush() {
      const p = this.pend; this.pend = []; if (!p.length || !this.as) return;
      const ab = new AudioBuffer({ length: p.length * SPF, numberOfChannels: 2, sampleRate: SR });
      for (let c = 0; c < 2; c++) { const d = ab.getChannelData(c); p.forEach((q, i) => q && d.set(q[c].subarray(q[2], q[2] + SPF), i * SPF)); }
      await this.as.add(ab);
    }
    async still(draw, secs) { draw(this.ctx, this.W, this.H); this.cover ||= this.shot(); for (let i = 0, n = Math.round(secs * FPS); i < n; i++) await this.frame(); }
    shot() { return this.cv.toDataURL('image/jpeg', .85); }
    async clip(c, blob, o) {
      const MB = Mediabunny, input = new MB.Input({ source: new MB.BlobSource(blob), formats: MB.ALL_FORMATS });
      try {
        const vt = await input.getPrimaryVideoTrack(); if (!vt) throw new Error('El vídeo no tiene imagen.');
        if (!await vt.canDecode()) throw new Error('Este dispositivo no puede leer el formato de este vídeo. Conviértelo a MP4 (H.264).');
        const iw = await vt.getDisplayWidth(), ih = await vt.getDisplayHeight();
        const plan = framesOf(c), live = plan.filter(f => !f.fz).length;
        const at = c.adj.vol > 0 ? await input.getPrimaryAudioTrack() : null; let au = null;
        if (at && await at.canDecode()) { const raw = await readAudio(at, c.in, c.out, c.adj.vol); if (raw) au = stretch(raw, c.adj.speed, live * SPF); }
        let i = 0, k = 0, last = null;
        const sink = new MB.CanvasSink(vt, { poolSize: 3 });
        for await (const f of sink.canvasesAtTimestamps(plan.map(p => p.t))) {
          const p = plan[i++]; if (f) last = f.canvas;
          this.ctx.fillStyle = '#000'; this.ctx.fillRect(0, 0, this.W, this.H);
          const box = last ? paint(this.ctx, last, iw, ih, this.W, this.H, c.adj) : { x: 0, y: 0, w: this.W, h: this.H };
          const v = Draw.view(box.w / Draw.W, false, box.x, box.y);
          if (o.over && last) { this.ctx.save(); this.ctx.beginPath(); this.ctx.rect(box.x, box.y, box.w, box.h); this.ctx.clip(); o.over(this.ctx, c, p.t, box.im); this.ctx.restore(); }
          p.sc.forEach(s => Draw.all(this.ctx, s.shapes, v));
          if (o.label) label(this.ctx, box, o.cat, c.name);
          if (o.crest) { const z = box.h * .11; this.ctx.globalAlpha = .92; crestAt(this.ctx, o.crest, box.x + box.w - z * 1.25, box.y + z * .25, z); this.ctx.globalAlpha = 1; }
          this.cover ||= this.shot();
          if (p.fz) await this.frame(); else { au ? await this.frame(au[0], au[1], k * SPF) : await this.frame(); k++; }
        }
      } finally { input.dispose(); }
    }
    async finish() { await this.flush(); await this.out.finalize(); return new Blob([this.out.target.buffer], { type: this.mime }); }
    async abort() { try { await this.out?.cancel(); } catch {} }
  }
  // Qué fotograma del original y qué dibujos tocan en cada fotograma de salida
  function framesOf(c) {
    const sp = c.adj.speed || 1, sc = [...(c.scenes || [])].filter(s => s.shapes.length && s.t >= c.in - .01 && s.t <= c.out + .01).sort((a, b) => a.t - b.t);
    const fz = sc.filter(s => s.freeze), ov = sc.filter(s => !s.freeze), out = [];
    const active = t => ov.filter(s => t >= s.t - .001 && t < s.t + s.dur * sp);
    const push = s => { for (let i = 0, n = Math.round(s.dur * FPS); i < n; i++) out.push({ t: s.t, fz: true, sc: [...active(s.t), s] }); };
    for (let i = 0; ; i++) {
      const t = c.in + i * sp / FPS; while (fz.length && fz[0].t <= t) push(fz.shift());
      if (t >= c.out - .0005) break; out.push({ t, sc: active(t) });
    }
    fz.forEach(push); return out;
  }

  /* ZIP sin compresión (el vídeo ya va comprimido) */
  const T = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
  async function zip(files) {
    const parts = [], dir = []; let off = 0;
    for (const { name, blob } of files) {
      const b = new Uint8Array(await blob.arrayBuffer()), nm = new TextEncoder().encode(name); let c = ~0;
      for (let i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ c >>> 8; c = ~c >>> 0;
      const d = new Date(), tm = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, dt = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true);
      const common = (v, o) => { [20, 0x800, 0, tm, dt].forEach((x, i) => v.setUint16(o + i * 2, x, true)); v.setUint32(o + 10, c, true); v.setUint32(o + 14, b.length, true); v.setUint32(o + 18, b.length, true); v.setUint16(o + 22, nm.length, true); };
      common(h, 4); parts.push(h, nm, blob);
      const e = new DataView(new ArrayBuffer(46)); e.setUint32(0, 0x02014b50, true); e.setUint16(4, 20, true); common(e, 6); e.setUint32(42, off, true); dir.push(e, nm); off += 30 + nm.length + b.length;
    }
    const ds = dir.reduce((a, x) => a + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, ds, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...dir, e], { type: 'application/zip' });
  }

  /* Los vídeos grabados en directo no traen índice: se reempaquetan para poder moverse por ellos */
  async function remux(blob) {
    const MB = await lib(), input = new MB.Input({ source: new MB.BlobSource(blob), formats: MB.ALL_FORMATS });
    try {
      const mp4 = /mp4/.test(blob.type), type = blob.type.split(';')[0], parts = [], fix = []; let len = 0;
      // Se escribe por trozos para que un partido entero no tenga que caber en memoria
      const sink = new WritableStream({ write({ data, position }) { const b = new Blob([data]); if (position === len) { parts.push(b); len += b.size; } else fix.push([position, b]); } });
      const out = new MB.Output({ format: mp4 ? new MB.Mp4OutputFormat({ fastStart: false }) : new MB.WebMOutputFormat(), target: new MB.StreamTarget(sink, { chunked: true, chunkSize: 8 << 20 }) });
      const cv = await MB.Conversion.init({ input, output: out }); if (!cv.isValid) return blob;
      await cv.execute(); let r = new Blob(parts, { type });
      for (const [p, b] of fix) r = new Blob([r.slice(0, p), b, r.slice(p + b.size)], { type });
      return r;
    } finally { input.dispose(); }
  }
  return { Maker, Cancelled, card, paint, framesOf, zip, remux, load, even, FPS };
})();

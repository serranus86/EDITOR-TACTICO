'use strict';
/* Motor de dibujo: lo usan la pizarra táctica, los clips y la exportación.
   Todas las formas viven en un espacio de 1000 unidades de ancho. */
const Draw = (() => {
  const W = 1000;
  // Vista: escala + giro opcional (pizarra en vertical en el móvil)
  const view = (scale, rot = false, dx = 0, dy = 0) => ({
    s: scale, rot,
    p: (x, y) => rot ? [dx + y * scale, dy + (W - x) * scale] : [dx + x * scale, dy + y * scale],
    q: (X, Y) => rot ? [W - (Y - dy) / scale, (X - dx) / scale] : [(X - dx) / scale, (Y - dy) / scale]
  });
  const ink = hex => {
    const n = parseInt(hex.slice(1), 16), f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
    const L = .2126 * f(n >> 16) + .7152 * f(n >> 8 & 255) + .0722 * f(n & 255);
    return L > .36 ? '#10130f' : '#ffffff';
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  // Puntos que recorren la forma: para pintar, para la punta de flecha y para tocarla
  function path(s) {
    if (s.k === 'pen') return s.pts;
    if (s.k === 'line' || s.k === 'arrow') return [s.a, s.b];
    if (s.k === 'curve') return Array.from({ length: 33 }, (_, i) => {
      const t = i / 32, u = 1 - t;
      return [0, 1].map(j => u * u * s.a[j] + 2 * u * t * s.m[j] + t * t * s.b[j]);
    });
    if (s.k === 'rect') return [s.a, [s.b[0], s.a[1]], s.b, [s.a[0], s.b[1]], s.a];
    if (s.k === 'oval') {
      const cx = (s.a[0] + s.b[0]) / 2, cy = (s.a[1] + s.b[1]) / 2, rx = Math.abs(s.b[0] - s.a[0]) / 2, ry = Math.abs(s.b[1] - s.a[1]) / 2;
      return Array.from({ length: 49 }, (_, i) => [cx + rx * Math.cos(i * Math.PI / 24), cy + ry * Math.sin(i * Math.PI / 24)]);
    }
    return [[s.x, s.y]];
  }
  const R = s => s.k === 'token' ? (s.r || 21) : s.k === 'ball' ? 10 : s.k === 'cone' ? 12 : 0;
  function shape(ctx, s, v) {
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    const w = (s.w || 5) * v.s;
    if (s.k === 'token') {
      const [X, Y] = v.p(s.x, s.y), r = R(s) * v.s;
      ctx.beginPath(); ctx.arc(X, Y + r * .14, r, 0, 7); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
      ctx.beginPath(); ctx.arc(X, Y, r, 0, 7); ctx.fillStyle = s.c; ctx.fill();
      ctx.lineWidth = r * .13; ctx.strokeStyle = ink(s.c); ctx.stroke();
      ctx.fillStyle = ink(s.c); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `700 ${r * 1.15}px "Barlow Condensed",sans-serif`;
      if (s.n !== '') ctx.fillText(s.n, X, Y + r * .06);
      if (s.name) {
        ctx.font = `600 ${r * .85}px "Barlow Condensed",sans-serif`; ctx.lineWidth = r * .22;
        ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(s.name, X, Y + r * 1.62);
        ctx.fillStyle = '#fff'; ctx.fillText(s.name, X, Y + r * 1.62);
      }
    } else if (s.k === 'ball') {
      const [X, Y] = v.p(s.x, s.y), r = R(s) * v.s;
      ctx.beginPath(); ctx.arc(X, Y, r, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.lineWidth = r * .16; ctx.strokeStyle = '#141414'; ctx.stroke();
      ctx.fillStyle = '#141414'; ctx.beginPath();
      for (let i = 0; i < 5; i++) ctx.lineTo(X + r * .42 * Math.sin(i * 1.2566), Y - r * .42 * Math.cos(i * 1.2566));
      ctx.fill(); ctx.beginPath();
      for (let i = 0; i < 5; i++) { const a = i * 1.2566; ctx.moveTo(X + r * .42 * Math.sin(a), Y - r * .42 * Math.cos(a)); ctx.lineTo(X + r * .95 * Math.sin(a), Y - r * .95 * Math.cos(a)); }
      ctx.stroke();
    } else if (s.k === 'cone') {
      const [X, Y] = v.p(s.x, s.y), r = R(s) * v.s;
      ctx.beginPath(); ctx.moveTo(X, Y - r); ctx.lineTo(X + r, Y + r * .8); ctx.lineTo(X - r, Y + r * .8); ctx.closePath();
      ctx.fillStyle = s.c; ctx.fill(); ctx.lineWidth = r * .14; ctx.strokeStyle = ink(s.c); ctx.stroke();
    } else if (s.k === 'text') {
      const [X, Y] = v.p(s.x, s.y), f = (s.size || 34) * v.s;
      ctx.font = `700 ${f}px "Barlow Condensed",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(s.t).width, bg = ink(s.c) === '#ffffff' ? 'rgba(255,255,255,.88)' : 'rgba(12,14,12,.72)';
      s._w = tw / v.s; ctx.fillStyle = bg;
      ctx.beginPath(); ctx.roundRect(X - tw / 2 - f * .3, Y - f * .62, tw + f * .6, f * 1.24, f * .16); ctx.fill();
      ctx.fillStyle = s.c; ctx.fillText(s.t, X, Y + f * .05);
    } else {
      const P = path(s).map(q => v.p(q[0], q[1]));
      if (P.length < 2) { ctx.beginPath(); ctx.arc(P[0][0], P[0][1], w / 2, 0, 7); ctx.fillStyle = s.c; ctx.fill(); ctx.restore(); return; }
      let head = null;
      if (s.head) {
        const end = P[P.length - 1], L = Math.max(w * 3.6, 13 * v.s); let i = P.length - 1;
        while (i > 0 && Math.hypot(end[0] - P[i][0], end[1] - P[i][1]) < L) i--;
        const a = Math.atan2(end[1] - P[i][1], end[0] - P[i][0]);
        head = { end, a, L };
        while (P.length > 2 && Math.hypot(end[0] - P[P.length - 1][0], end[1] - P[P.length - 1][1]) < L * .7) P.pop();
        P[P.length > 2 ? P.length : 1] = [end[0] - Math.cos(a) * L * .7, end[1] - Math.sin(a) * L * .7];
      }
      const trace = () => {
        ctx.beginPath(); ctx.moveTo(...P[0]);
        if (s.k === 'pen' && P.length > 2) {
          for (let i = 1; i < P.length - 1; i++) ctx.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + P[i + 1][0]) / 2, (P[i][1] + P[i + 1][1]) / 2);
          ctx.lineTo(...P[P.length - 1]);
        } else for (let i = 1; i < P.length; i++) ctx.lineTo(...P[i]);
      };
      trace();
      if (s.fill && (s.k === 'oval' || s.k === 'rect')) { ctx.globalAlpha = .28; ctx.fillStyle = s.c; ctx.fill(); ctx.globalAlpha = 1; }
      ctx.lineWidth = w; ctx.strokeStyle = s.c;
      ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = w * .6;
      if (s.dash) { ctx.lineCap = 'butt'; ctx.setLineDash([w * 2.6, w * 1.7]); }
      ctx.stroke(); ctx.setLineDash([]);
      if (head) {
        const { end, a, L } = head; ctx.beginPath(); ctx.moveTo(...end);
        ctx.lineTo(end[0] - Math.cos(a - .48) * L, end[1] - Math.sin(a - .48) * L);
        ctx.lineTo(end[0] - Math.cos(a + .48) * L, end[1] - Math.sin(a + .48) * L);
        ctx.closePath(); ctx.fillStyle = s.c; ctx.fill();
      }
    }
    ctx.restore();
  }
  const all = (ctx, list, v) => list.forEach(s => shape(ctx, s, v));
  const handles = s => s.k === 'curve' ? ['a', 'b', 'm'] : s.a ? ['a', 'b'] : [];
  // El punto por el que pasa la curva es más fácil de agarrar que su punto de control
  const hpos = (s, h) => h === 'm' ? [0, 1].map(j => (s.a[j] + 2 * s.m[j] + s.b[j]) / 4) : s[h];
  function near(s, x, y, tol) {
    if (s.k === 'text') return Math.abs(x - s.x) < (s._w || 60) / 2 + 12 && Math.abs(y - s.y) < (s.size || 34) * .7 + tol / 2;
    if (R(s)) return Math.hypot(x - s.x, y - s.y) < R(s) + tol / 2;
    const P = path(s);
    if (s.fill && x > Math.min(s.a[0], s.b[0]) && x < Math.max(s.a[0], s.b[0]) && y > Math.min(s.a[1], s.b[1]) && y < Math.max(s.a[1], s.b[1])) return true;
    for (let i = 1; i < P.length; i++) {
      const [ax, ay] = P[i - 1], [bx, by] = P[i], d = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / d));
      if (Math.hypot(x - lerp(ax, bx, t), y - lerp(ay, by, t)) < tol + (s.w || 5) / 2) return true;
    }
    return P.length === 1 && Math.hypot(x - P[0][0], y - P[0][1]) < tol;
  }

  /* ---------- Campos ---------- */
  const PITCH = {
    f11: { name: 'Fútbol 11', h: 648 }, half: { name: 'Medio campo', h: 772 },
    f7: { name: 'Fútbol 7 / 8', h: 660 }, sala: { name: 'Fútbol sala', h: 540 }, blank: { name: 'En blanco', h: 648 }
  };
  function pitch(ctx, kind, v, col = '#2f7d46') {
    const h = PITCH[kind].h, line = (...p) => { ctx.beginPath(); p.forEach(q => ctx.lineTo(...v.p(...q))); ctx.stroke(); };
    const rect = (x, y, w, hh) => line([x, y], [x + w, y], [x + w, y + hh], [x, y + hh], [x, y]);
    const arc = (x, y, r, a0, a1) => line(...Array.from({ length: 41 }, (_, i) => { const a = lerp(a0, a1, i / 40); return [x + r * Math.cos(a), y + r * Math.sin(a)]; }));
    const dot = (x, y) => { ctx.beginPath(); ctx.arc(...v.p(x, y), 3.4 * v.s, 0, 7); ctx.fill(); };
    const fill = (x, y, w, hh) => { const [a, b] = v.p(x, y), [c, d] = v.p(x + w, y + hh); ctx.fillRect(Math.min(a, c), Math.min(b, d), Math.abs(c - a) + .6, Math.abs(d - b) + .6); };
    ctx.save();
    ctx.fillStyle = col; fill(0, 0, W, h);
    if (kind !== 'sala' && kind !== 'blank') { ctx.fillStyle = 'rgba(255,255,255,.055)'; for (let i = 0; i < 12; i += 2) fill(30 + i * 940 / 12, 0, 940 / 12, h); }
    ctx.strokeStyle = ctx.fillStyle = 'rgba(255,255,255,.88)'; ctx.lineWidth = 2.6 * v.s; ctx.lineCap = 'round';
    const mx = 30, my = 24, w = W - 60, H = h - 48, cy = h / 2;
    if (kind === 'blank') { ctx.restore(); return; }
    rect(mx, my, w, H);
    if (kind === 'half') {
      const u = H / 68, g = 1000 - mx; // portería a la derecha
      rect(g - 16.5 * u, cy - 20.16 * u, 16.5 * u, 40.32 * u); rect(g - 5.5 * u, cy - 9.16 * u, 5.5 * u, 18.32 * u);
      dot(g - 11 * u, cy); const a = Math.acos(5.5 / 9.15); arc(g - 11 * u, cy, 9.15 * u, Math.PI - a, Math.PI + a);
      rect(g, cy - 3.66 * u, 16, 7.32 * u);
      const cx = g - 52.5 * u; line([cx, my], [cx, h - my]); arc(cx, cy, 9.15 * u, 0, 7); dot(cx, cy);
      arc(g, my, u, Math.PI / 2, Math.PI); arc(g, h - my, u, Math.PI, Math.PI * 1.5);
    } else {
      line([500, my], [500, h - my]); dot(500, cy);
      const D = { f11: [105, 9.15, 16.5, 20.16, 5.5, 9.16, 11, 3.66], f7: [65, 6, 9, 12, 3, 6, 9, 3], sala: [40, 3, 6, 0, 0, 0, 6, 1.5] }[kind], u = w / D[0];
      arc(500, cy, D[1] * u, 0, 7);
      for (const sd of [1, -1]) {
        const X = d => sd > 0 ? mx + d * u : 1000 - mx - d * u, ang = a => sd > 0 ? a : Math.PI - a;
        if (kind === 'sala') {
          arc(X(0), cy - 1.5 * u, 6 * u, ang(-Math.PI / 2), ang(0)); arc(X(0), cy + 1.5 * u, 6 * u, ang(0), ang(Math.PI / 2));
          line([X(6), cy - 1.5 * u], [X(6), cy + 1.5 * u]); dot(X(10), cy);
        } else {
          line([X(0), cy - D[3] * u], [X(D[2]), cy - D[3] * u], [X(D[2]), cy + D[3] * u], [X(0), cy + D[3] * u]);
          line([X(0), cy - D[5] * u], [X(D[4]), cy - D[5] * u], [X(D[4]), cy + D[5] * u], [X(0), cy + D[5] * u]);
          if (kind === 'f11') { const a = Math.acos(5.5 / 9.15); arc(X(11), cy, 9.15 * u, ang(-a), ang(a)); }
        }
        dot(X(D[6]), cy);
        line([X(0), cy - D[7] * u], [X(0) - sd * 14, cy - D[7] * u], [X(0) - sd * 14, cy + D[7] * u], [X(0), cy + D[7] * u]);
      }
    }
    ctx.restore();
  }

  /* ---------- Formaciones: portero + líneas ---------- */
  const FORM = {
    f11: ['4-3-3', '4-4-2', '4-2-3-1', '4-1-4-1', '4-3-1-2', '3-5-2', '3-4-3', '5-3-2', '5-4-1'],
    f7: ['3-2-1', '2-3-1', '3-1-2', '2-2-2', '3-3-1', '2-4-1', '3-2-2'], sala: ['1-2-1', '2-2', '3-1', '4-0'],
  };
  FORM.half = FORM.blank = FORM.f11;
  function formation(kind, f, side, c, gk) {
    const h = PITCH[kind].h, L = f.split('-').map(Number).filter(Boolean), out = [];
    const span = kind === 'half' ? 1 : .5; let n = 1;
    const put = (d, y, col) => out.push({ k: 'token', team: side, x: side === 'a' ? d : W - d, y: side === 'a' ? y : h - y, c: col, n: String(n++), name: '' });
    put(62, h / 2, gk);
    const x0 = 62 + (W * span - 62) * .3, x1 = W * span - (kind === 'half' ? 130 : 42);
    L.forEach((k, i) => {
      const d = L.length === 1 ? (x0 + x1) / 2 : lerp(x0, x1, i / (L.length - 1));
      for (let j = 0; j < k; j++) {
        const y = k === 1 ? h / 2 : lerp(h * (k === 2 ? .33 : k === 3 ? .2 : .12), h * (k === 2 ? .67 : k === 3 ? .8 : .88), j / (k - 1));
        put(d - (k >= 3 && (j === 0 || j === k - 1) && i === 0 ? -16 : 0), y, c);
      }
    });
    return out;
  }

  /* ---------- Editor táctil ---------- */
  class Editor {
    constructor(cv, o) {
      Object.assign(this, { cv, h: 562.5, rot: false, shapes: [], sel: -1, on: true, bg: null, undoS: [], redoS: [], change() {}, ask: null, tool: { k: 'sel', c: '#ffd23f', w: 6, dash: false, fill: false } }, o);
      this.ctx = cv.getContext('2d'); this.lastTap = 0;
      cv.addEventListener('pointerdown', e => this.down(e)); cv.addEventListener('pointermove', e => this.move(e));
      for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => this.up(e));
      this.ro = new ResizeObserver(() => this.draw()); this.ro.observe(cv);
    }
    get v() { const r = this.cv.clientWidth * (this.dpr || 1); return view(r / (this.rot ? this.h : W), this.rot); }
    pt(e) { const b = this.cv.getBoundingClientRect(), d = this.dpr; return this.v.q((e.clientX - b.left) * d * this.cv.clientWidth / b.width, (e.clientY - b.top) * d * this.cv.clientHeight / b.height); }
    get tol() { return 14 * this.dpr / this.v.s; }
    snap() { this.undoS.push(JSON.stringify(this.shapes)); if (this.undoS.length > 80) this.undoS.shift(); this.redoS = []; }
    set(shapes) { this.shapes = shapes; this.sel = -1; this.undoS = []; this.redoS = []; this.draw(); }
    undo(from = 'undoS', to = 'redoS') {
      if (!this[from].length) return; this[to].push(JSON.stringify(this.shapes));
      this.shapes.splice(0, 1e9, ...JSON.parse(this[from].pop())); this.sel = -1; this.done();
    }
    redo() { this.undo('redoS', 'undoS'); }
    done() { this.draw(); this.change(); }
    remove() { if (this.sel < 0) return; this.snap(); this.shapes.splice(this.sel, 1); this.sel = -1; this.done(); }
    clear(f = () => false) { if (!this.shapes.length) return; this.snap(); this.shapes.splice(0, 1e9, ...this.shapes.filter(f)); this.sel = -1; this.done(); }
    style(p) { const s = this.shapes[this.sel]; if (s) { this.snap(); for (const k in p) if (k === 'c' || !(R(s) || s.k === 'text')) s[k] = p[k]; this.done(); } }
    down(e) {
      if (!this.on || e.button > 0 || this.act) return; e.preventDefault();
      try { this.cv.setPointerCapture(e.pointerId); } catch {}
      const [x, y] = this.pt(e), T = this.tool, base = { c: T.c, w: T.w, dash: T.dash }; this.pid = e.pointerId;
      if (T.k === 'sel') {
        const s = this.shapes[this.sel];
        const hd = s && handles(s).find(h => Math.hypot(x - hpos(s, h)[0], y - hpos(s, h)[1]) < this.tol * 1.3);
        if (hd) { this.act = { h: hd, x, y, pre: JSON.stringify(this.shapes) }; return; }
        let i = this.shapes.length - 1; while (i >= 0 && !near(this.shapes[i], x, y, this.tol)) i--;
        const dbl = i >= 0 && i === this.sel && performance.now() - this.lastTap < 380;
        this.lastTap = performance.now(); this.sel = i;
        if (dbl && this.ask) { this.lastTap = 0; this.edit(); return; }
        if (i >= 0) this.act = { x, y, pre: JSON.stringify(this.shapes) };
        this.draw(); this.change(true); return;
      }
      if (T.k === 'erase') { let i = this.shapes.length - 1; while (i >= 0 && !near(this.shapes[i], x, y, this.tol)) i--; if (i >= 0) { this.sel = i; this.remove(); } return; }
      if (['token', 'ball', 'cone', 'text'].includes(T.k)) {
        const s = { k: T.k, x, y, c: T.c };
        if (T.k === 'token') { const n = this.shapes.filter(q => q.k === 'token' && q.c === T.c).map(q => +q.n || 0); s.n = String(Math.max(0, ...n) + 1); s.name = ''; if (this.tokenR) s.r = this.tokenR; }
        if (T.k === 'text') { this.ask?.({ ...s, t: '' }).then(r => { if (r && r.t) { this.snap(); this.shapes.push(r); this.done(); } }); return; }
        this.snap(); this.shapes.push(s); this.act = { x, y, add: s }; this.draw(); return;
      }
      const s = T.k === 'pen' ? { k: 'pen', ...base, head: T.head, pts: [[x, y]] }
        : { k: T.k, ...base, a: [x, y], b: [x, y], head: T.k === 'arrow' || T.k === 'curve', fill: T.fill };
      if (T.k === 'curve') s.m = [x, y];
      this.act = { x, y, neu: s }; this.draw();
    }
    move(e) {
      const A = this.act; if (!A || e.pointerId !== this.pid) return;
      const [x, y] = this.pt(e);
      if (A.neu) {
        const s = A.neu;
        if (s.k === 'pen') { const l = s.pts[s.pts.length - 1]; if (Math.hypot(x - l[0], y - l[1]) > 3) s.pts.push([x, y]); }
        else { s.b = [x, y]; if (s.k === 'curve') { const dx = x - s.a[0], dy = y - s.a[1]; s.m = [(s.a[0] + x) / 2 + dy * .45, (s.a[1] + y) / 2 - dx * .45]; } }
      } else if (A.add) { A.add.x = x; A.add.y = y; }
      else {
        const s = this.shapes[this.sel], dx = x - A.x, dy = y - A.y;
        if (!A.moved && Math.hypot(dx, dy) < 4 * this.dpr / this.v.s) return;
        A.moved = true; A.x = x; A.y = y;
        if (A.h === 'm') s.m = [0, 1].map(j => 2 * [x, y][j] - (s.a[j] + s.b[j]) / 2);
        else if (A.h) s[A.h] = [x, y];
        else if (s.pts) s.pts = s.pts.map(p => [p[0] + dx, p[1] + dy]);
        else if (s.a) for (const k of ['a', 'b', 'm']) { if (s[k]) s[k] = [s[k][0] + dx, s[k][1] + dy]; }
        else { s.x += dx; s.y += dy; }
      }
      this.draw();
    }
    up(e) {
      const A = this.act; if (!A || e.pointerId !== this.pid) return; this.act = null;
      if (A.neu) {
        const s = A.neu, ok = s.k === 'pen' ? s.pts.length > 1 : Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) > 8;
        if (ok && e.type !== 'pointercancel') { this.snap(); this.shapes.push(s); this.done(); } else this.draw();
      } else if (A.moved) { this.undoS.push(A.pre); this.redoS = []; this.done(); } else if (A.add) this.done();
    }
    edit() { const s = this.shapes[this.sel]; if (!s || !this.ask || !['token', 'text'].includes(s.k)) return; this.ask({ ...s }).then(r => { if (r) { this.snap(); if (s.k === 'text' && !r.t) this.shapes.splice(this.sel, 1); else Object.assign(s, r); this.done(); } }); }
    draw() {
      const cv = this.cv, d = this.dpr = Math.min(3, devicePixelRatio || 1), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d);
      if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const ctx = this.ctx, v = this.v; ctx.clearRect(0, 0, w, h);
      this.bg?.(ctx, v); all(ctx, this.shapes, v); if (this.act?.neu) shape(ctx, this.act.neu, v);
      const s = this.on && this.shapes[this.sel]; if (!s) return;
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2 * d; ctx.setLineDash([5 * d, 4 * d]);
      if (R(s)) { const [X, Y] = v.p(s.x, s.y); ctx.beginPath(); ctx.arc(X, Y, R(s) * v.s + 6 * d, 0, 7); ctx.stroke(); }
      else if (s.k === 'text' || s.k === 'pen') {
        const P = (s.k === 'pen' ? s.pts : [[s.x - (s._w || 60) / 2 - 14, s.y - 26], [s.x + (s._w || 60) / 2 + 14, s.y + 26]]);
        let q = s.k === 'pen' ? P.map(p => v.p(...p)) : [[v.p(s.x, s.y)[0] - ((s._w || 60) / 2 + 14) * v.s, v.p(s.x, s.y)[1] - 26 * v.s], [v.p(s.x, s.y)[0] + ((s._w || 60) / 2 + 14) * v.s, v.p(s.x, s.y)[1] + 26 * v.s]];
        const xs = q.map(p => p[0]), ys = q.map(p => p[1]), x0 = Math.min(...xs) - 6 * d, y0 = Math.min(...ys) - 6 * d;
        ctx.strokeRect(x0, y0, Math.max(...xs) + 6 * d - x0, Math.max(...ys) + 6 * d - y0);
      }
      ctx.setLineDash([]);
      for (const k of handles(s)) { ctx.beginPath(); ctx.arc(...v.p(...hpos(s, k)), 7 * d, 0, 7); ctx.fillStyle = k === 'm' ? '#ff5a3c' : '#fff'; ctx.fill(); ctx.strokeStyle = '#111'; ctx.stroke(); }
    }
  }
  return { W, view, ink, shape, all, pitch, PITCH, FORM, formation, Editor };
})();

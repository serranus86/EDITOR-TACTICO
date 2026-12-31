'use strict';
/* Cálculo de métricas de jugadores: campo, cámara, seguimiento y estadísticas. Sin interfaz.
   Homografías: matrices de 9 números. Imagen de trabajo: 640 píxeles de ancho. */
const MX = (() => {
  const GW = 640;
  /* ---------- Álgebra ---------- */
  const mul = (a, b) => { const r = Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; };
  const inv = m => { const [a, b, c, d, e, f, g, h, i] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C; return [A, c * h - b * i, b * f - c * e, B, a * i - c * g, c * d - a * f, C, b * g - a * h, a * e - b * d].map(v => v / D); };
  const ap = (m, x, y) => { const w = m[6] * x + m[7] * y + m[8]; return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w]; };
  const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  // Homografía por mínimos cuadrados. P: [x,y,u,v,peso]
  function fit(P) {
    if (P.length < 4) return null;
    const nrm = k => { let mx = 0, my = 0, s = 0; for (const p of P) { mx += p[k]; my += p[k + 1]; } mx /= P.length; my /= P.length; for (const p of P) s += Math.hypot(p[k] - mx, p[k + 1] - my); s = Math.SQRT2 * P.length / (s || 1); return [s, 0, -s * mx, 0, s, -s * my, 0, 0, 1]; };
    const A = nrm(0), B = nrm(2), M = Array.from({ length: 8 }, () => new Float64Array(9)), r = new Float64Array(9);
    for (const p of P) {
      const x = A[0] * p[0] + A[2], y = A[4] * p[1] + A[5], u = B[0] * p[2] + B[2], v = B[4] * p[3] + B[5], w = p[4] ?? 1;
      for (const row of [[x, y, 1, 0, 0, 0, -x * u, -y * u, u], [0, 0, 0, x, y, 1, -x * v, -y * v, v]]) { r.set(row); for (let i = 0; i < 8; i++) if (r[i]) for (let j = i; j < 9; j++) M[i][j] += w * r[i] * r[j]; }
    }
    for (let i = 0; i < 8; i++) { for (let j = 0; j < i; j++) M[i][j] = M[j][i]; }
    for (let i = 0; i < 8; i++) {
      let q = i; for (let k = i + 1; k < 8; k++) if (Math.abs(M[k][i]) > Math.abs(M[q][i])) q = k; if (Math.abs(M[q][i]) < 1e-10) return null;[M[i], M[q]] = [M[q], M[i]];
      for (let k = 0; k < 8; k++) if (k !== i) { const f = M[k][i] / M[i][i]; if (f) for (let j = i; j < 9; j++) M[k][j] -= f * M[i][j]; }
    }
    const h = M.map((m, i) => m[8] / m[i]); const H = mul(inv(B), mul([...h, 1], A)); return H.every(isFinite) ? H.map(v => v / H[8]) : null;
  }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function ransac(P, tol, it = 300) {
    if (P.length < 8) return null; let best = [], H;
    for (let i = 0; i < it; i++) {
      const s = new Set(); while (s.size < 4) s.add(Math.floor(rnd() * P.length)); H = fit([...s].map(k => P[k])); if (!H) continue;
      const q = P.filter(p => { const [u, v] = ap(H, p[0], p[1]); return Math.hypot(u - p[2], v - p[3]) < tol; }); if (q.length > best.length) { best = q; if (q.length > P.length * .92) break; }
    }
    if (best.length < 8) return null; H = fit(best); return H && { H, n: best.length, share: best.length / P.length };
  }

  /* ---------- Campo ---------- */
  const KIND = { f11: { name: 'Fútbol 11', L: 105, W: 68, c: 9.15, pa: [16.5, 20.16], ga: [5.5, 9.16], sp: 11, g: 3.66 }, f7: { name: 'Fútbol 7 / 8', L: 65, W: 42, c: 6, pa: [9, 12], ga: [3, 6], sp: 9, g: 3 }, sala: { name: 'Fútbol sala', L: 40, W: 20, c: 3, sp: 6, g: 1.5 } };
  function field(kind, L, W) {
    const K = KIND[kind], cy = W / 2, pts = [], lines = [[0, 0, L, 0], [0, W, L, W], [0, 0, 0, W], [L, 0, L, W], [L / 2, 0, L / 2, W]], arcs = [[L / 2, cy, K.c, 0, 2 * Math.PI]];
    const P = (id, n, x, y) => pts.push({ id, n, x, y }); P('mt', 'Medio campo con banda lejana', L / 2, 0); P('mb', 'Medio campo con banda cercana', L / 2, W); P('cc', 'Centro del campo', L / 2, cy); P('ct', 'Círculo central con línea, arriba', L / 2, cy - K.c); P('cb', 'Círculo central con línea, abajo', L / 2, cy + K.c);
    P('cl', 'Círculo central, extremo izquierdo', L / 2 - K.c, cy); P('cr', 'Círculo central, extremo derecho', L / 2 + K.c, cy);
    for (const [s, nm, X, d] of [['l', 'izquierda', 0, 1], ['r', 'derecha', L, -1]]) {
      P(s + 'ct', 'Córner lejano, ' + nm, X, 0); P(s + 'cb', 'Córner cercano, ' + nm, X, W); P(s + 'sp', 'Punto de penalti, ' + nm, X + d * K.sp, cy); P(s + 'gt', 'Poste lejano, ' + nm, X, cy - K.g); P(s + 'gb', 'Poste cercano, ' + nm, X, cy + K.g);
      if (K.pa) {
        for (const [a, nn, [dx, dy]] of [['p', 'Área grande', K.pa], ['a', 'Área pequeña', K.ga]]) {
          P(s + a + '1', `${nn}, línea de fondo lejana, ${nm}`, X, cy - dy); P(s + a + '2', `${nn}, esquina lejana, ${nm}`, X + d * dx, cy - dy); P(s + a + '3', `${nn}, esquina cercana, ${nm}`, X + d * dx, cy + dy); P(s + a + '4', `${nn}, línea de fondo cercana, ${nm}`, X, cy + dy);
          lines.push([X, cy - dy, X + d * dx, cy - dy], [X + d * dx, cy - dy, X + d * dx, cy + dy], [X, cy + dy, X + d * dx, cy + dy]);
        }
        if (kind === 'f11') { const a = Math.acos(5.5 / K.c); arcs.push(d > 0 ? [X + 11, cy, K.c, -a, a] : [X - 11, cy, K.c, Math.PI - a, Math.PI + a]); const h = K.c * Math.sin(a); P(s + 'dt', 'Media luna con área, lejana, ' + nm, X + d * 16.5, cy - h); P(s + 'db', 'Media luna con área, cercana, ' + nm, X + d * 16.5, cy + h); }
      } else { const a = d > 0 ? [[-Math.PI / 2, 0], [0, Math.PI / 2]] : [[Math.PI, 1.5 * Math.PI], [Math.PI / 2, Math.PI]]; arcs.push([X, cy - K.g, 6, ...a[0]], [X, cy + K.g, 6, ...a[1]]); lines.push([X + d * 6, cy - K.g, X + d * 6, cy + K.g]); P(s + 'at', 'Área, extremo lejano, ' + nm, X + d * 6, cy - K.g); P(s + 'ab', 'Área, extremo cercano, ' + nm, X + d * 6, cy + K.g); }
    }
    const segs = [...lines.map(l => { const n = Math.max(2, Math.ceil(Math.hypot(l[2] - l[0], l[3] - l[1]))); return Array.from({ length: n + 1 }, (_, i) => [l[0] + (l[2] - l[0]) * i / n, l[1] + (l[3] - l[1]) * i / n]); }), ...arcs.map(([x, y, r, a, b]) => { const n = Math.max(6, Math.ceil(r * (b - a) / .8)); return Array.from({ length: n + 1 }, (_, i) => [x + r * Math.cos(a + (b - a) * i / n), y + r * Math.sin(a + (b - a) * i / n)]); })];
    return { kind, L, W, pts, segs };
  }

  /* ---------- Movimiento de cámara ---------- */
  function pyramid(g, w, h, n = 4) { const P = [{ g, w, h }]; while (P.length < n) { const a = P[P.length - 1], W = a.w >> 1, H = a.h >> 1, o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * a.w + x) * 2; o[y * W + x] = (a.g[i] + a.g[i + 1] + a.g[i + a.w] + a.g[i + a.w + 1] + 2) >> 2; } P.push({ g: o, w: W, h: H }); } return P; }
  function corners(im, boxes) {
    const { g, w, h } = im, C = 32, out = [];
    for (let cy = 0; cy + C <= h; cy += C) for (let cx = 0; cx + C <= w; cx += C) {
      let b = 0, bx = 0, by = 0;
      for (let y = Math.max(8, cy); y < Math.min(h - 8, cy + C); y += 3) for (let x = Math.max(8, cx); x < Math.min(w - 8, cx + C); x += 3) {
        let a = 0, c = 0, d = 0; for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) { const i = (y + v) * w + x + u, gx = g[i + 1] - g[i - 1], gy = g[i + w] - g[i - w]; a += gx * gx; c += gx * gy; d += gy * gy; }
        const e = (a + d) / 2 - Math.sqrt(((a - d) / 2) ** 2 + c * c); if (e > b) { b = e; bx = x; by = y; }
      }
      if (b > 900 && !boxes.some(q => bx > q[0] - 4 && bx < q[2] + 4 && by > q[1] - 4 && by < q[3] + 4)) out.push([bx, by]);
    }
    return out;
  }
  function flow(A, B, pts) {
    const R = 6, res = [];
    for (const [X, Y] of pts) {
      let dx = 0, dy = 0, ok = true, err = 0;
      for (let l = A.length - 1; l >= 0 && ok; l--) {
        const a = A[l], b = B[l], s = 1 / (1 << l), x0 = X * s, y0 = Y * s; if (l < A.length - 1) { dx *= 2; dy *= 2; }
        if (x0 < R + 2 || y0 < R + 2 || x0 > a.w - R - 3 || y0 > a.h - R - 3) { if (l) continue; ok = false; break; }
        const S = (m, x, y) => { const i = x | 0, j = y | 0, f = x - i, k = y - j, o = j * m.w + i; return (m.g[o] * (1 - f) + m.g[o + 1] * f) * (1 - k) + (m.g[o + m.w] * (1 - f) + m.g[o + m.w + 1] * f) * k; };
        const T = [], GX = [], GY = []; let xx = 0, xy = 0, yy = 0;
        for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const x = x0 + u, y = y0 + v, gx = (S(a, x + 1, y) - S(a, x - 1, y)) / 2, gy = (S(a, x, y + 1) - S(a, x, y - 1)) / 2; T.push(S(a, x, y)); GX.push(gx); GY.push(gy); xx += gx * gx; xy += gx * gy; yy += gy * gy; }
        const D = xx * yy - xy * xy; if (D < 1e-3) { if (l) continue; ok = false; break; }
        for (let it = 0; it < 12; it++) {
          const x1 = x0 + dx, y1 = y0 + dy; if (x1 < R + 1 || y1 < R + 1 || x1 > b.w - R - 2 || y1 > b.h - R - 2) { ok = false; break; }
          let p = 0, q = 0, n = 0; err = 0; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++, n++) { const e = T[n] - S(b, x1 + u, y1 + v); p += e * GX[n]; q += e * GY[n]; err += Math.abs(e); }
          const ux = (yy * p - xy * q) / D, uy = (xx * q - xy * p) / D; dx += ux; dy += uy; if (Math.hypot(ux, uy) < .02) break;
        }
      }
      if (ok && err / 169 < 14) res.push([X, Y, X + dx, Y + dy]);
    }
    return res;
  }
  // Homografía imagen anterior -> imagen actual, o null si hay corte de plano
  function motion(A, B, boxes) { const p = flow(A, B, corners(A[0], boxes)), r = ransac(p, 1.3); return r && r.n >= 12 && r.share > .3 ? r.H : null; }

  /* ---------- Ajuste a las líneas pintadas ---------- */
  // H: campo (m) -> imagen de trabajo. Busca cada línea cerca de donde debería estar y corrige.
  function snap(H, F, im, boxes, r = 7, iters = 4, prior = .25) {
    const { g, w, h } = im, H0 = H, px = (x, y) => g[Math.round(y) * w + Math.round(x)], Hi = inv(H0), keep = []; let info = { n: 0, err: 99, dirs: 0 };
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const u = w * (i + .5) / 5, v = h * (j + 1) / 5, [x, y] = ap(Hi, u, v); if (x > -30 && x < F.L + 30 && y > -30 && y < F.W + 30) keep.push([x, y, u, v]); }
    for (let it = 0; it < iters; it++) {
      const P = [], D = [], rr = Math.max(3, r * (1 - it * .18));
      F.segs.forEach((s, si) => { for (let i = 0; i < s.length; i++) {
        const w0 = H[6] * s[i][0] + H[7] * s[i][1] + H[8]; if (w0 * H[8] <= 0) continue; const [x, y] = ap(H, ...s[i]); if (x < 14 || y < 14 || x > w - 15 || y > h - 15) continue;
        const n = s[i + 1] || s[i - 1], q = ap(H, ...n); let tx = q[0] - x, ty = q[1] - y; const L = Math.hypot(tx, ty); if (L < .6 || L > 400) continue; tx /= L; ty /= L; const nx = -ty, ny = tx;
        if (boxes.some(b => x > b[0] - 5 && x < b[2] + 5 && y > b[1] - 5 && y < b[3] + 5)) continue; let best = 9, bd = null;
        for (let d = -rr; d <= rr; d += .5) { const X = x + nx * d, Y = y + ny * d; if (X < 6 || Y < 6 || X > w - 7 || Y > h - 7) continue; const c = px(X, Y), k = c - Math.max(px(X + nx * 4, Y + ny * 4), px(X - nx * 4, Y - ny * 4)) - Math.abs(d) * .7; if (k > best) { best = k; bd = d; } }
        if (bd !== null) { P.push([...s[i], x + nx * bd, y + ny * bd, si]); D.push(bd); }
      } });
      if (P.length < 14) break; const ab = D.map(Math.abs).sort((a, b) => a - b), sg = Math.max(1, ab[ab.length >> 1] * 1.5), ln = new Set(P.map(p => p[4]));
      const N = fit([...P.map((p, i) => [p[0], p[1], p[2], p[3], 1 / (1 + (D[i] / sg) ** 2)]), ...keep.map(k => [...k, prior * P.length / keep.length * (ln.size > 3 ? .25 : 1.5)])]); if (!N) break;
      H = N; info = { n: P.length, err: ab[ab.length >> 1], dirs: ln.size };
    }
    const mv = keep.map(k => { const a = ap(H, k[0], k[1]); return Math.hypot(a[0] - k[2], a[1] - k[3]); }); if (Math.max(0, ...mv) > r * 5) return { H: H0, ...info, ok: false };
    return { H, ...info, ok: info.n >= 14 };
  }
  // Parte de las líneas visibles que coincide con una línea pintada en la imagen (0..1)
  function match(H, F, im) { const { g, w, h } = im; let n = 0, k = 0; for (const s of F.segs) for (let i = 0; i < s.length - 1; i++) { if ((H[6] * s[i][0] + H[7] * s[i][1] + H[8]) * H[8] <= 0) continue; const [x, y] = ap(H, ...s[i]), q = ap(H, ...s[i + 1]), L = Math.hypot(q[0] - x, q[1] - y); if (x < 9 || y < 9 || x > w - 10 || y > h - 10 || L < .6 || L > 400) continue; const nx = -(q[1] - y) / L, ny = (q[0] - x) / L, P = d => g[Math.round(y + ny * d) * w + Math.round(x + nx * d)]; const c = Math.max(P(-1), P(0), P(1)); n++; if (c - Math.max(P(-5), P(5)) > 7) k++; } return n ? k / n : 0; }
  // Ajuste al marcar a mano: prueba varios alcances y se queda con el que mejor coincide
  function lock(H, F, im) { let b = { H, q: match(H, F, im) }; for (const r of [6, 9, 13, 18]) for (const pr of [.25, .06]) { let s = snap(H, F, im, [], r, 8, pr); for (const R of [7, 5]) if (s.ok) s = snap(s.H, F, im, [], R, 6, pr); const q = s.ok ? match(s.H, F, im) : 0; if (q > b.q) b = { H: s.H, q }; } return b; }
  // cals: [{i, H}] -> homografía campo->imagen de cada fotograma (o null)
  function chain(frames, F, cals) {
    const n = frames.length, runs = cals.filter(c => c.H).map(c => { const o = Array(n).fill(null); o[c.i] = snap(c.H, F, frames[c.i].im, frames[c.i].bx, 5, 3).H;
      for (let i = c.i + 1; i < n && frames[i].M; i++) o[i] = snap(mul(frames[i].M, o[i - 1]), F, frames[i].im, frames[i].bx, 5, 3).H;
      for (let i = c.i - 1; i >= 0 && frames[i + 1].M; i--) o[i] = snap(mul(inv(frames[i + 1].M), o[i + 1]), F, frames[i].im, frames[i].bx, 5, 3).H; return { i: c.i, o }; });
    return frames.map((f, i) => { const r = runs.filter(r => r.o[i]).map(r => ({ d: Math.abs(r.i - i), H: r.o[i] })).sort((a, b) => a.d - b.d); if (!r.length) return null; if (r.length === 1 || !r[0].d) return r[0].H.map(v => v / r[0].H[8]);
      const [a, b] = r, wa = b.d / (a.d + b.d), w = f.im.w, h = f.im.h, q = []; for (const u of [0, .5, 1]) for (const v of [.3, .65, 1]) { const A = ap(inv(a.H), u * w, v * h), B = ap(inv(b.H), u * w, v * h); q.push([A[0] * wa + B[0] * (1 - wa), A[1] * wa + B[1] * (1 - wa), u * w, v * h]); } return fit(q) || a.H; });
  }

  /* ---------- Seguimiento ---------- */
  function assign(C, max) { // húngaro (filas <= columnas tras rellenar)
    const n = C.length, m = Math.max(n, C[0]?.length || 0), u = Array(n + 1).fill(0), v = Array(m + 1).fill(0), p = Array(m + 1).fill(0), way = Array(m + 1).fill(0), c = (i, j) => C[i]?.[j] ?? max;
    for (let i = 1; i <= n; i++) { p[0] = i; let j0 = 0; const mn = Array(m + 1).fill(Infinity), us = Array(m + 1).fill(false); do { us[j0] = true; const i0 = p[j0]; let d = Infinity, j1 = 0; for (let j = 1; j <= m; j++) if (!us[j]) { const k = Math.min(max, c(i0 - 1, j - 1)) - u[i0] - v[j]; if (k < mn[j]) { mn[j] = k; way[j] = j0; } if (mn[j] < d) { d = mn[j]; j1 = j; } } for (let j = 0; j <= m; j++) if (us[j]) { u[p[j]] += d; v[j] -= d; } else mn[j] -= d; j0 = j1; } while (p[j0]); do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0); }
    const r = Array(n).fill(-1); for (let j = 1; j <= m; j++) if (p[j] && c(p[j] - 1, j - 1) < max) r[p[j] - 1] = j - 1; return r;
  }
  const cd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // frames[i]: {t, d:[{x,y,w,h (0..1), s, k, c}]}, Hs[i]: campo->imagen. Devuelve recorridos en metros
  function track(frames, Hs, F, asp) {
    let live = [], done = [], id = 0; const gh = GW * asp;
    frames.forEach((f, i) => {
      const H = Hs[i]; if (!H) { done.push(...live); live = []; return; } const Hi = inv(H);
      const D = f.d.filter(d => d.k !== 3).map(d => { const p = ap(Hi, (d.x + d.w / 2) * GW, (d.y + d.h) * gh); return { ...d, p }; }).filter(d => d.p[0] > -4 && d.p[0] < F.L + 4 && d.p[1] > -4 && d.p[1] < F.W + 4);
      for (const hi of [true, false]) {
        const dt = D.filter(d => !d.u && (hi ? d.s >= .35 : d.s < .35)), tr = live.filter(t => t.l < i); if (!tr.length || !dt.length) { if (hi) D.filter(d => !d.u && d.s >= .45).forEach(d => { d.nw = true; }); continue; }
        const C = tr.map(t => { const g = f.t - t.t, pr = [t.p[0] + t.v[0] * Math.min(g, .6), t.p[1] + t.v[1] * Math.min(g, .6)], gate = 1.6 + 7 * Math.min(g, 1.2); return dt.map(d => { const e = Math.hypot(d.p[0] - pr[0], (d.p[1] - pr[1]) * .8), c = cd(t.c, d.c) / 60; return e > gate ? 99 : e / gate + Math.min(1, c) * .7; }); });
        assign(C, 1.45).forEach((j, k) => { if (j < 0) return; const t = tr[k], d = dt[j], g = f.t - t.t, a = .35; t.v = t.v.map((v, q) => Math.max(-9, Math.min(9, v * (1 - a) + (d.p[q] - t.p[q]) / g * a))); t.p = d.p; t.t = f.t; t.l = i; t.c = t.c.map((v, q) => v * .9 + d.c[q] * .1); t.o.push([i, d]); d.u = true; });
        if (hi) dt.forEach(d => { if (!d.u && d.s >= .45) d.nw = true; });
      }
      D.forEach(d => { if (d.nw && !d.u) live.push({ id: id++, p: d.p, v: [0, 0], c: [...d.c], t: f.t, l: i, o: [[i, d]] }); });
      live = live.filter(t => f.t - t.t < 1.3 || (done.push(t), false));
    });
    done.push(...live); done = done.filter(t => t.o.length >= 4);
    const kl = t => { const n = [0, 0, 0]; t.o.forEach(o => n[o[1].k]++); return n.indexOf(Math.max(...n)); }, col = t => { const m = q => { const a = t.o.map(o => o[1].c[q]).sort((a, b) => a - b); return a[a.length >> 1]; }; return [m(0), m(1), m(2)]; };
    done.forEach(t => { t.k = kl(t); t.c = col(t); });
    teams(done, F);
    // Une trozos del mismo jugador cuando se le perdió de vista
    for (let again = true; again;) { again = false; let b = null; for (const a of done) for (const c of done) { if (a === c) continue; const A = a.o[a.o.length - 1], Z = c.o[0], g = frames[Z[0]].t - frames[A[0]].t; if (g <= 0 || g > 4 || a.team !== c.team) continue; const e = Math.hypot(A[1].p[0] - Z[1].p[0], A[1].p[1] - Z[1].p[1]), co = cd(a.c, c.c); if (e > 2 + 5.5 * g || co > 45) continue; const s = e / (2 + 5.5 * g) + g / 6 + co / 90; if (!b || s < b.s) b = { s, a, c }; } if (b && b.s < 1.1) { b.a.o.push(...b.c.o); done.splice(done.indexOf(b.c), 1); again = true; } }
    return done.filter(t => frames[t.o[t.o.length - 1][0]].t - frames[t.o[0][0]].t >= .8).map((t, i) => ({ id: 'j' + i, team: t.team, c: t.c.map(Math.round), name: '', o: t.o.map(([k, d]) => [k, ...d.p.map(v => +v.toFixed(2)), ...[d.x, d.y, d.w, d.h].map(v => +v.toFixed(4))]) }));
  }
  function teams(T, F) {
    const f = T.filter(t => t.k === 0 && t.o.length > 6), P = f.length > 3 ? f : T.filter(t => t.k < 2); if (P.length < 2) { T.forEach(t => t.team = t.k === 2 ? 'x' : 'a'); return; }
    let best = null; for (const a of P) for (const b of P) { if (a === b) continue; let A = a.c, B = b.c, e = 0; for (let it = 0; it < 6; it++) { const s = [[0, 0, 0, 0], [0, 0, 0, 0]]; e = 0; for (const t of P) { const x = cd(t.c, A), y = cd(t.c, B), k = x < y ? 0 : 1; e += Math.min(45, x, y) * t.o.length; t.c.forEach((v, q) => s[k][q] += v * t.o.length); s[k][3] += t.o.length; } if (s[0][3]) A = s[0].slice(0, 3).map(v => v / s[0][3]); if (s[1][3]) B = s[1].slice(0, 3).map(v => v / s[1][3]); } if (!best || e < best.e) best = { e, A, B }; }
    T.forEach(t => { const x = cd(t.c, best.A), y = cd(t.c, best.B); t.team = Math.min(x, y) > (t.k === 2 ? 18 : 30) ? 'x' : x < y ? 'a' : 'b'; });
    // Portero: del equipo que está más cerca de esa portería
    const mx = q => { let s = 0, n = 0; for (const t of T) if (t.team === q && t.k === 0) for (const o of t.o) { s += o[1].p[0]; n++; } return n ? s / n : F.L / 2; }, d = mx('a') - mx('b');
    T.forEach(t => { if (t.team === 'x') { const [x, y] = t.o[0][1].p; if (Math.min(x, F.L - x) < (t.k === 1 ? F.L * .25 : F.L * .1) && Math.abs(y - F.W / 2) < F.W * .25) t.team = (x > F.L / 2) === (d > 0) ? 'a' : 'b'; } });
  }

  /* ---------- Estadísticas ---------- */
  const ZONES = [['Andando', 0, 7], ['Trote', 7, 14], ['Carrera', 14, 20], ['Alta intensidad', 20, 25], ['Sprint', 25, 99]];
  // Puntos suavizados: [t, x, y, km/h] separados por tramos sin huecos largos
  function path(obs, times) {
    const pts = obs.map(o => [times[o[0]], o[1], o[2]]).sort((a, b) => a[0] - b[0]).filter((p, i, a) => !i || p[0] > a[i - 1][0]), parts = []; let cur = []; for (const p of pts) { if (cur.length && p[0] - cur[cur.length - 1][0] > 1) { parts.push(cur); cur = []; } cur.push(p); } if (cur.length) parts.push(cur);
    return parts.map(a => {
      // Regresión local de grado 1 con pesos: posición y velocidad a la vez, sin inflar la distancia con el temblor de la caja
      const med = a.map((p, i) => { const w = a.slice(Math.max(0, i - 2), i + 3), m = q => w.map(z => z[q]).sort((x, y) => x - y)[w.length >> 1]; return w.length === 5 && Math.hypot(p[1] - m(1), p[2] - m(2)) > 1.5 ? [p[0], m(1), m(2)] : p; }), R = .65;
      return med.map(([t]) => { let s = 0, st = 0, stt = 0, sx = 0, sy = 0, sxt = 0, syt = 0; for (const [u, x, y] of med) { const d = u - t; if (Math.abs(d) >= R) continue; const w = (1 - (Math.abs(d) / R) ** 3) ** 3; s += w; st += w * d; stt += w * d * d; sx += w * x; sy += w * y; sxt += w * d * x; syt += w * d * y; } const D = s * stt - st * st; if (D < 1e-6) return [t, sx / s, sy / s, 0]; const vx = (s * sxt - st * sx) / D, vy = (s * syt - st * sy) / D; return [t, (stt * sx - st * sxt) / D, (stt * sy - st * syt) / D, Math.min(38, Math.hypot(vx, vy) * 3.6)]; });
    });
  }
  function stats(parts) {
    let dist = 0, time = 0, max = 0, sprints = 0, hi = 0, sx = 0, sy = 0, n = 0; const z = ZONES.map(() => 0);
    for (const a of parts) {
      let run = 0; for (let i = 0; i < a.length; i++) {
        const [t, x, y, v] = a[i]; sx += x; sy += y; n++; const w = a.filter(p => Math.abs(p[0] - t) <= .36).map(p => p[3]); if (w.length > 2 && t - a[0][0] > .3 && a[a.length - 1][0] - t > .3) max = Math.max(max, w.reduce((p, q) => p + q) / w.length);
        if (i) { const d = t - a[i - 1][0], m = (v + a[i - 1][3]) / 2, e = m / 3.6 * d; dist += e; time += d; const k = ZONES.findIndex(q => m < q[2]); z[k] += e; if (m >= 20) hi += e; if (m >= 25) { run += d; if (run >= .7 && run - d < .7) sprints++; } else run = 0; }
      }
    }
    return { dist, time, max, avg: time ? dist / time * 3.6 : 0, sprints, hi, zones: z, x: n ? sx / n : 0, y: n ? sy / n : 0 };
  }

  /* ---------- Detección ---------- */
  // Salida del modelo [8 x N] -> cajas 0..1 de la imagen original
  function boxes(out, N, sx, sy, min = .15) {
    const B = []; for (let i = 0; i < N; i++) { let k = 0, s = 0; for (let c = 0; c < 4; c++) { const v = out[(4 + c) * N + i]; if (v > s) { s = v; k = c; } } if (s < min) continue; const w = out[2 * N + i], h = out[3 * N + i]; B.push({ x: (out[i] - w / 2) / sx, y: (out[N + i] - h / 2) / sy, w: w / sx, h: h / sy, s, k }); }
    B.sort((a, b) => b.s - a.s); const o = []; for (const b of B) { if (o.some(a => { if ((a.k === 3) !== (b.k === 3)) return false; const iw = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), ih = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); return iw > 0 && ih > 0 && iw * ih / (a.w * a.h + b.w * b.h - iw * ih) > .55; })) continue; o.push(b); } return o;
  }
  return { GW, mul, inv, ap, I3, fit, ransac, KIND, field, pyramid, corners, flow, motion, snap, match, lock, chain, assign, track, teams, path, stats, ZONES, boxes };
})();
if (typeof module !== 'undefined') module.exports = MX;

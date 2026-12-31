'use strict';
{
const $ = id => document.getElementById(id), doc = document;
const IC = {
  film: 'M4 5h16v14H4zM8 5v14M16 5v14M4 9.7h4M4 14.3h4M16 9.7h4M16 14.3h4', trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5', rec: 'M3 7h12v10H3zM15 11l6-3v8l-6-3M8.9 12h.1',
  board: 'M3 5h18v14H3zM12 5v14M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M3 9h3v6H3M21 9h-3v6h3', folder: 'M3 6h6l2 2h10v11H3z', gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', install: 'M12 3v11M7.5 10l4.5 4.5 4.5-4.5M4 17v4h16v-4',
  undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4', redo: 'M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h4', play: 'M7 4.5v15l12-7.5z', pause: 'M8 5v14M16 5v14', stop: 'M6 6h12v12H6z', prevf: 'M17 5v14l-9-7zM6 5v14', nextf: 'M7 5v14l9-7zM18 5v14',
  pen: 'M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4', loop: 'M5 12V9a3 3 0 0 1 3-3h11M16 3l3 3-3 3M19 12v3a3 3 0 0 1-3 3H5M8 21l-3-3 3-3', close: 'M6 6l12 12M18 6L6 18', plus: 'M12 5v14M5 12h14', export: 'M12 15V4M7.5 8.5L12 4l4.5 4.5M4 14v6h16v-6',
  sel: 'M6 3l13 9-6 1.2L10 20z', line: 'M5 19L19 5', arrow: 'M5 19L18 6M10 5.5h8.5V14', curve: 'M4 18C6 8 12 6 19 8M14.5 4L19.5 8l-4 5', oval: 'M12 6c5 0 9 2.5 9 6s-4 6-9 6-9-2.5-9-6 4-6 9-6', rect: 'M4 6h16v12H4z', text: 'M5 7V5h14v2M12 5v14M9 19h6', token: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M10.5 9.5L12.5 8v8',
  ball: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 9l3 2.2-1.2 3.4h-3.6L9 11.2z', cone: 'M12 4l6 15H6zM3.5 19h17M9 12.5h6', erase: 'M9 19l-5-5L14 4l6 6-9 9zM9 9l6 6M9 19h11', dash: 'M3 12h4M10 12h4M17 12h4', fill: 'M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14M8 14l6-7M10 17l7-7', copy: 'M8 8h12v12H8zM4 16V4h12', share: 'M12 14V3M8 7l4-4 4 4M6 11H5v10h14V11h-1', check: 'M5 12.5l4.5 4.5L19 7', run: 'M4 20V12M9.500 20V7M15 20v-9M20.500 20V4'
};
const icon = n => { const s = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = doc.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', IC[n]); s.append(p); return s; };
const h = (tag, props = {}, ...kids) => {
  const e = doc.createElement(tag);
  for (const k in props) { const v = props[k]; if (v == null || v === false) continue; if (k === 'i') e.prepend(icon(v)); else if (k === 'style') for (const s in v) e.style.setProperty(s, v[s]); else if (k.startsWith('on') || k in e && k !== 'list' && !k.startsWith('aria')) e[k] = v; else e.setAttribute(k, v); }
  e.append(...kids.flat().filter(x => x != null && x !== false)); return e;
};
const put = (e, ...k) => e.replaceChildren(...k.flat().filter(x => x != null && x !== false));
doc.querySelectorAll('[data-i]').forEach(b => b.prepend(icon(b.dataset.i)));
const uid = () => Math.random().toString(36).slice(2, 10), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const fmt = (t, d = 0) => { t = Math.max(0, t || 0); const H = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = (t % 60); const ss = d ? (Math.floor(s * 10) / 10).toFixed(1).padStart(4, '0') : String(Math.floor(s)).padStart(2, '0'); return (H ? H + ':' + String(m).padStart(2, '0') : m) + ':' + ss; };
const fsafe = s => (s || 'clip').replace(/[\\/:*?"<>|\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'clip';
const SPEEDS = [.25, .5, .75, 1, 1.25, 1.5, 2, 3, 4], ADJ0 = { vol: 1, speed: 1, zoom: 1, px: 0, py: 0, bright: 1 };
const COLORS = ['#ffd23f', '#ff3b30', '#ffffff', '#2f9bff', '#30d158', '#111111', '#ff8ad4'];
const THEMES = [['Césped', '#12291f', '#ff5a3c'], ['Grana', '#35101f', '#6cb2ff'], ['Marino', '#10213f', '#ff6b57'], ['Grafito', '#202124', '#ff4d42'], ['Blanco', '#f4f6f3', '#0b7a45'], ['Cielo', '#dff0f9', '#c8154f']];
const CREST = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 48 48"><path d="M24 3l17 5v15c0 11-7 18-17 22C14 41 7 34 7 23V8z" fill="#f4f6f0"/><path d="M24 7l13 4v12c0 8.500-5 14-13 17.500z" fill="#2f7d46"/><path d="M24 7L11 11v12c0 8.500 5 14 13 17.500z" fill="#1b4f2d"/><circle cx="24" cy="23" r="6.500" fill="none" stroke="#f4f6f0" stroke-width="2"/><path d="M24 8v32" stroke="#f4f6f0" stroke-width="2"/></svg>');

/* ---------- Estado y guardado ---------- */
const fresh = () => ({
  v: 1, cfg: { name: 'Editor de vídeo táctico', crest: '', base: THEMES[0][1], accent: THEMES[0][2] }, videos: [], clips: [], mode: 'auto', pre: 5, post: 5,
  cats: [['Gol', '#30b35a'], ['Ocasión', '#ffc42e'], ['Córner', '#3d9bff'], ['Falta', '#ff7a3d'], ['Recuperación', '#25c2b5'], ['Pérdida', '#e6394f']].map(([name, color]) => ({ id: uid(), name, color })),
  boards: [], exp: { fmt: 'film', res: 720, label: true, mark: false, cover: true, title: '', sub: '', coverS: 3, sep: true, sepS: 2, order: 'cat', boardS: 5 }
});
let S = fresh(), cur = null, clip = null, filter = new Set(), live = null, scene = null, open = {}, loop = false;
const blobs = new Map(), urls = new Map();
const DB = (() => {
  let p; const o = () => p ||= new Promise((ok, ko) => { const r = indexedDB.open('editor-tactico', 1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('blobs'); r.result.createObjectStore('rec', { autoIncrement: true }); }; r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
  const run = async (st, mode, f) => { const t = (await o()).transaction(st, mode), q = f(t.objectStore(st)); return new Promise((ok, ko) => { t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => ko(t.error || new Error('almacenamiento')); }); };
  return { get: (s, k) => run(s, 'readonly', x => x.get(k)), all: s => run(s, 'readonly', x => x.getAll()), put: (s, v, k) => run(s, 'readwrite', x => k === undefined ? x.add(v) : x.put(v, k)), del: (s, k) => run(s, 'readwrite', x => x.delete(k)), clear: s => run(s, 'readwrite', x => x.clear()) };
})();
const plain = () => JSON.parse(JSON.stringify(S, (k, v) => k === '_w' ? undefined : v));
let saveT; const flushSave = () => { clearTimeout(saveT); saveT = 0; return DB.put('kv', plain(), 'state').catch(() => {}); };
const save = () => { clearTimeout(saveT); saveT = setTimeout(flushSave, 350); };
doc.addEventListener('visibilitychange', () => { if (doc.hidden && saveT) flushSave(); });
async function keepBlob(id, b) {
  try { const e = await navigator.storage?.estimate?.(); if (e && e.quota - e.usage < b.size * 1.15) throw 0; navigator.storage?.persist?.(); await DB.put('blobs', b, id); }
  catch { toast('El vídeo es muy grande para guardarlo dentro de la app. Al volver a abrirla tendrás que elegir el archivo otra vez; tus clips sí se guardan.', null, 9000); }
}

/* ---------- Avisos y ventanas ---------- */
let toastT; function toast(msg, act, ms = 4500) { const t = $('toast'); t.replaceChildren(msg, act ? h('button', { onclick: () => { t.hidden = true; act[1](); } }, act[0]) : ''); t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, ms); }
function modal(title, body, foot, o = {}) {
  return new Promise(ok => {
    const d = h('dialog', { 'aria-label': title }), done = v => { d.close(); d.remove(); ok(v); };
    const f = h('form', { onsubmit: e => { e.preventDefault(); const b = foot?.find(x => x.main); b && done(b.v()); } }, h('h2', {}, title), ...[body].flat(),
      foot && h('div', { className: 'foot' }, foot.map(b => h('button', { type: b.main ? 'submit' : 'button', className: (b.main ? 'p ' : '') + (b.left ? 'l' : ''), onclick: b.main ? null : () => done(b.v?.()) }, b.t))));
    d.append(f); d.addEventListener('cancel', e => { e.preventDefault(); if (!o.lock?.()) done(); }); doc.body.append(d); o.ready?.(done, d); d.showModal();
  });
}
const fld = (t, el) => h('label', { className: 'fld' }, t, el), ck = (t, v, on) => { const i = h('input', { type: 'checkbox', checked: v, onchange: () => on?.(i.checked) }); const l = h('label', { className: 'ck' }, i, t); l.i = i; return l; };
const confirmBox = (t, p, yes) => modal(t, h('p', {}, p), [{ t: 'Cancelar' }, { t: yes, main: true, v: () => true }]);
const imgOf = src => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });

/* ---------- Apariencia ---------- */
function theme(c = S.cfg) {
  const r = doc.documentElement.style, dark = Draw.ink(c.base) === '#ffffff';
  r.setProperty('--base', c.base); r.setProperty('--accent', c.accent); r.setProperty('--on', Draw.ink(c.accent)); r.setProperty('--ink', dark ? '#f1f5ee' : '#14201a'); r.setProperty('--tint', dark ? '#fff' : '#33443a'); r.colorScheme = dark ? 'dark' : 'light';
  doc.querySelector('meta[name=theme-color]').content = c.base; $('appName').textContent = c.name; $('crestImg').src = c.crest || CREST;
}
async function settings() {
  const c = { ...S.cfg }, name = h('input', { type: 'text', value: c.name, maxLength: 50, oninput: () => { c.name = name.value; theme(c); } });
  const pic = h('img', { src: c.crest || CREST, width: 76, height: 76, style: { 'object-fit': 'contain' }, alt: 'Escudo actual' });
  const cb = h('input', { type: 'color', value: c.base, oninput: () => { c.base = cb.value; theme(c); } }), ca = h('input', { type: 'color', value: c.accent, oninput: () => { c.accent = ca.value; theme(c); } });
  const setPic = u => { c.crest = u; pic.src = u || CREST; theme(c); };
  const ok = await modal('Personalizar el programa', [fld('Nombre del programa o del club', name),
    h('div', { className: 'row' }, pic, h('button', { type: 'button', onclick: async () => { const f = await pick('fImg'); if (!f) return; try { const i = await imgOf(URL.createObjectURL(f)), k = Math.min(1, 512 / Math.max(i.width, i.height)), cv = h('canvas', { width: Math.max(1, i.width * k), height: Math.max(1, i.height * k) }); cv.getContext('2d').drawImage(i, 0, 0, cv.width, cv.height); setPic(cv.toDataURL('image/png')); } catch { toast('No se pudo leer esa imagen.'); } } }, 'Elegir escudo'), h('button', { type: 'button', onclick: () => setPic('') }, 'Quitar escudo')),
    h('div', { className: 'fld' }, 'Temas de color', h('div', { className: 'swatches' }, THEMES.map(([n, a, b]) => h('button', { type: 'button', className: 'th2', onclick: () => { cb.value = c.base = a; ca.value = c.accent = b; theme(c); } }, h('i', { style: { '--a': a, '--b': b } }), n)))),
    h('div', { className: 'cols' }, h('label', { className: 'ck' }, cb, 'Color de fondo'), h('label', { className: 'ck' }, ca, 'Color de botones')), h('p', { className: 'hint' }, 'Versión ' + VERSION)],
    [{ t: 'Cancelar' }, { t: 'Guardar', main: true, v: () => true }]);
  if (ok) { c.name = c.name.trim() || 'Editor de vídeo táctico'; S.cfg = c; save(); } theme();
}
$('bCfg').onclick = $('crest').onclick = settings;
const pick = (id, many) => new Promise(ok => { const i = $(id); i.value = ''; i.onchange = () => ok(many ? [...i.files] : i.files[0]); i.oncancel = () => ok(many ? [] : null); i.click(); });

/* ---------- Vídeos ---------- */
const vid = $('vid'), V = id => S.videos.find(v => v.id === id), C = id => S.cats.find(c => c.id === id) || { name: 'Sin categoría', color: '#8a938c' };
const urlOf = id => { if (!urls.has(id) && blobs.has(id)) urls.set(id, URL.createObjectURL(blobs.get(id))); return urls.get(id); };
const probe = b => new Promise((ok, ko) => { const v = h('video', { preload: 'metadata', muted: true }), u = URL.createObjectURL(b), end = m => { clearTimeout(w); v.onloadedmetadata = v.onerror = null; v.removeAttribute('src'); v.load(); URL.revokeObjectURL(u); m?.w ? ok(m) : ko(); }, w = setTimeout(end, 20000); v.onloadedmetadata = () => end({ dur: v.duration, w: v.videoWidth, h: v.videoHeight }); v.onerror = () => end(); v.src = u; });
async function addVideo(b, name, id = uid(), quiet) {
  let m; try { m = await probe(b); } catch { toast(`«${name}» no se puede abrir en este dispositivo. Prueba con un vídeo MP4 (H.264).`, null, 8000); return null; }
  const v = { id, name, size: b.size, dur: m.dur, w: m.w, h: m.h, adj: { ...ADJ0 } }; blobs.set(id, b); S.videos.push(v); save(); await openVideo(id); if (!quiet) keepBlob(id, b); return v;
}
async function insert() { for (const f of await pick('fVid', true)) await addVideo(f, f.name); }
async function openVideo(id, t = 0) {
  leaveClip(true); cur = V(id) || null; vid.pause(); const u = cur && urlOf(id);
  if (u) { if (vid.src !== u) { vid.src = u; await new Promise(r => { vid.onloadedmetadata = r; setTimeout(r, 4000); }); } vid.currentTime = t; } else { vid.removeAttribute('src'); vid.load(); }
  ui();
}
async function delVideo() {
  if (!cur) return; const n = S.clips.filter(c => c.vid === cur.id).length;
  if (!await confirmBox('Borrar vídeo', `Se quitará «${cur.name}»${n ? ` y ${n === 1 ? 'su clip' : 'sus ' + n + ' clips'}` : ''} del proyecto. El archivo original de tu dispositivo no se toca.`, 'Borrar vídeo')) return;
  const id = cur.id; S.videos = S.videos.filter(v => v.id !== id); S.clips = S.clips.filter(c => c.vid !== id); vid.pause(); if (urls.has(id)) URL.revokeObjectURL(urls.get(id)); urls.delete(id); blobs.delete(id); DB.del('blobs', id).catch(() => {}); save(); openVideo(S.videos[0]?.id);
}
$('bAdd').onclick = $('bAdd2').onclick = () => { showBoard(false); insert(); }; $('bDel').onclick = delVideo;
$('bRelink').onclick = async () => { const f = await pick('fRel'); if (!f || !cur) return; let m; try { m = await probe(f); } catch { return toast('Ese archivo no se puede abrir.'); } if (Math.abs(m.dur - cur.dur) > 1 && !await confirmBox('El vídeo parece distinto', 'La duración no coincide con la del vídeo original, así que los clips podrían quedar descolocados.', 'Usarlo igualmente')) return; blobs.set(cur.id, f); Object.assign(cur, { size: f.size, dur: m.dur, w: m.w, h: m.h }); keepBlob(cur.id, f); openVideo(cur.id); };
$('bDemo').onclick = async () => { try { const b = window.DEMO ? await (await fetch(window.DEMO)).blob() : await (await fetch('demo.mp4')).blob(); await addVideo(b, 'Ejemplo de jugada'); } catch { toast('No se pudo cargar el ejemplo.'); } };
const st = $('stage'); st.ondragover = e => { e.preventDefault(); st.classList.add('drop'); }; st.ondragleave = () => st.classList.remove('drop'); st.ondrop = async e => { e.preventDefault(); st.classList.remove('drop'); if (live) return; for (const f of e.dataTransfer.files) await addVideo(f, f.name); };
addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => e.preventDefault());

/* ---------- Volumen, velocidad, aumento ---------- */
let gain, actx; const adjT = () => clip?.adj || cur?.adj;
function applyAdj() {
  const a = adjT(); if (!a || live) return;
  if (a.vol > 1 && !gain) try { actx = new AudioContext(); gain = actx.createGain(); actx.createMediaElementSource(vid).connect(gain).connect(actx.destination); } catch {}
  if (gain) { gain.gain.value = a.vol; vid.volume = 1; actx.resume(); } else vid.volume = Math.min(1, a.vol);
  vid.muted = a.vol === 0; vid.preservesPitch = true; vid.playbackRate = a.speed;
  vid.style.transform = a.zoom > 1 ? `translate(${a.px * (a.zoom - 1) * 50}%,${a.py * (a.zoom - 1) * 50}%) scale(${a.zoom})` : ''; vid.style.filter = a.bright !== 1 ? `brightness(${a.bright})` : '';
  $('frame').classList.toggle('pan', a.zoom > 1 && !scene);
  $('rVol').value = a.vol; $('oVol').textContent = Math.round(a.vol * 100) + ' %'; $('rSpeed').value = SPEEDS.indexOf(a.speed); $('oSpeed').textContent = String(a.speed).replace('.', ',') + '×'; $('rZoom').value = a.zoom; $('oZoom').textContent = Math.round(a.zoom * 100) + ' %'; $('rBright').value = a.bright; $('oBright').textContent = Math.round(a.bright * 100) + ' %';
}
const onAdj = (id, k, f = Number) => $(id).oninput = e => { const a = adjT(); if (a) { a[k] = f(e.target.value); applyAdj(); save(); } };
onAdj('rVol', 'vol'); onAdj('rSpeed', 'speed', v => SPEEDS[v]); onAdj('rZoom', 'zoom'); onAdj('rBright', 'bright'); $('bAdj0').onclick = () => { Object.assign(adjT(), ADJ0); applyAdj(); save(); };
{ let p; const f = $('frame'); f.onpointerdown = e => { const a = adjT(); if (scene || !a || a.zoom <= 1 || live) return; p = [e.clientX, e.clientY, a.px, a.py]; f.setPointerCapture(e.pointerId); };
  f.onpointermove = e => { if (!p) return; const a = adjT(), b = f.getBoundingClientRect(), k = (a.zoom - 1) / 2; a.px = clamp(p[2] + (e.clientX - p[0]) / b.width / k, -1, 1); a.py = clamp(p[3] + (e.clientY - p[1]) / b.height / k, -1, 1); p[4] = Math.abs(e.clientX - p[0]) + Math.abs(e.clientY - p[1]) > 5; applyAdj(); };
  f.onpointerup = () => { if (p) save(); }; f.onclick = () => { const m = p?.[4]; p = null; if (!scene && !m && cur && !live) toggle(); }; }

/* ---------- Reproducción ---------- */
let prevT = 0, frz = null; const playing = () => !vid.paused || !!frz;
function play() { if (!cur || !blobs.has(cur.id)) return; closeScene(); if (clip && (vid.currentTime >= clip.out - .05 || vid.currentTime < clip.in - .05)) vid.currentTime = clip.in; prevT = vid.currentTime - .001; applyAdj(); vid.play().catch(() => {}); }
function pause() { if (frz) { clearTimeout(frz.t); frz = null; } vid.pause(); }
const toggle = () => playing() ? pause() : play();
const seek = t => { if (frz) pause(); vid.currentTime = clamp(t, 0, (cur?.dur || 1) - .02); prevT = vid.currentTime; };
$('bPlay').onclick = toggle; doc.querySelectorAll('[data-seek]').forEach(b => b.onclick = () => { closeScene(); seek(vid.currentTime + +b.dataset.seek); }); $('bPrev').onclick = () => { closeScene(); pause(); seek(vid.currentTime - 1 / 25); }; $('bNext').onclick = () => { closeScene(); pause(); seek(vid.currentTime + 1 / 25); };
const range = () => clip ? [Math.max(0, clip.in - Math.max(6, (clip.out - clip.in) * .4)), Math.min(cur.dur, clip.out + Math.max(6, (clip.out - clip.in) * .4))] : [0, cur?.dur || 1];
let wasP, ovKey;
function tick() {
  requestAnimationFrame(tick);
  if (live) { $('liveT').textContent = fmt(liveT()); if (open.cat) paintOpen(); return; }
  if (!cur) return; const t = vid.currentTime, p = playing();
  if (p !== wasP) { wasP = p; $('bPlay').replaceChildren(icon(p ? 'pause' : 'play')); }
  $('time').textContent = clip ? `${fmt(t - clip.in, 1)} / ${fmt(clip.out - clip.in, 1)}` : `${fmt(t, 1)} / ${fmt(cur.dur)}`;
  const [a, b] = rng; $('tlHead').style.left = clamp((t - a) / (b - a), 0, 1) * 100 + '%';
  if (open.cat) paintOpen();
  mx.paint(clip);
  if (clip && !scene) {
    if (!vid.paused) {
      const s = clip.scenes.find(s => s.freeze && s.shapes.length && s.t > prevT && s.t <= t);
      if (s) { vid.pause(); vid.currentTime = s.t; prevT = s.t; frz = { s, t: setTimeout(() => { frz = null; vid.play().catch(() => {}); }, s.dur * 1000) }; }
      else { prevT = t; if (t >= clip.out) { if (loop) { vid.currentTime = clip.in; prevT = clip.in - .001; } else { vid.pause(); vid.currentTime = clip.out; } } }
    }
    const act = clip.scenes.filter(s => frz ? s === frz.s || !s.freeze && t >= s.t && t < s.t + s.dur * clip.adj.speed : s.freeze ? vid.paused && Math.abs(s.t - t) < .05 : t >= s.t - .001 && t < s.t + s.dur * clip.adj.speed), key = act.map(s => s.id).join();
    if (key !== ovKey) { ovKey = key; ed.shapes = act.flatMap(s => s.shapes); ed.sel = -1; ed.draw(); }
  }
}

/* ---------- Línea de tiempo ---------- */
let rng = [0, 1];
function timeline() {
  rng = range(); const [a, b] = rng, x = t => (t - a) / (b - a) * 100, M = $('tlMarks'); M.replaceChildren(); if (!cur) return;
  const cs = S.clips.filter(c => c.vid === cur.id && c.out > a && c.in < b), used = [...new Set(cs.map(c => c.cat))];
  cs.forEach(c => M.append(h('i', { className: c === clip ? 'on' : '', style: { left: x(c.in) + '%', width: (c.out - c.in) / (b - a) * 100 + '%', top: 4 + used.indexOf(c.cat) % 3 * 13 + 'px', background: C(c.cat).color } })));
  clip?.scenes.forEach(s => M.append(h('s', { style: { left: x(s.t) + '%' } })));
  for (const [id, k] of [['tlIn', 'in'], ['tlOut', 'out']]) { $(id).hidden = !clip; if (clip) $(id).style.left = x(clip[k]) + '%'; }
}
{ let d; const T = $('tl'), at = e => { const b = T.getBoundingClientRect(); return rng[0] + clamp((e.clientX - b.left) / b.width, 0, 1) * (rng[1] - rng[0]); };
  const go = e => { const t = at(e); if (d === 'seek') { seek(t); return; } const r = rng; setTrim(d, t); rng = r; vid.currentTime = clip[d]; const x = (clip[d] - r[0]) / (r[1] - r[0]) * 100; $(d === 'in' ? 'tlIn' : 'tlOut').style.left = x + '%'; const on = $('tlMarks').querySelector('.on'); if (on) { on.style.left = (clip.in - r[0]) / (r[1] - r[0]) * 100 + '%'; on.style.width = (clip.out - clip.in) / (r[1] - r[0]) * 100 + '%'; } };
  T.onpointerdown = e => { if (!cur) return; closeScene(); d = e.target.id === 'tlIn' ? 'in' : e.target.id === 'tlOut' ? 'out' : 'seek'; T.setPointerCapture(e.pointerId); if (d !== 'seek') pause(); go(e); }; T.onpointermove = e => d && go(e);
  T.onpointerup = T.onpointercancel = () => { const x = d; d = null; if (x && x !== 'seek') { save(); timeline(); clipsUI(); } }; }
function setTrim(k, t) { if (!clip) return; if (k === 'in') clip.in = clamp(t, 0, clip.out - .3); else clip.out = clamp(t, clip.in + .3, cur.dur); }
$('bIn').onclick = () => { setTrim('in', vid.currentTime); save(); timeline(); clipsUI(); }; $('bOut').onclick = () => { setTrim('out', vid.currentTime); save(); timeline(); clipsUI(); };

/* ---------- Categorías ---------- */
const own = c => c.own || S, modeOf = c => own(c).mode;
function catsUI() {
  doc.querySelectorAll('#mode button').forEach(b => b.setAttribute('aria-checked', b.dataset.m === S.mode)); $('secs').hidden = S.mode === 'manual' ; $('iPre').value = S.pre; $('iPost').value = S.post;
  $('modeHint').textContent = S.mode === 'auto' ? 'Pulsa una categoría durante la jugada y el clip se corta solo.' : 'Pulsa una vez para empezar el clip y otra para terminarlo.';
  $('cats').replaceChildren(...S.cats.map((c, i) => h('div', { className: 'cat' + (open.cat === c.id ? ' on' : ''), style: { '--c': c.color, '--i': Draw.ink(c.color) } },
    h('button', { className: 'go', onclick: () => mark(c), title: i < 9 ? `Tecla ${i + 1}` : '' }, c.name, h('small', { 'data-s': c.id }, sub(c))), h('button', { className: 'ed', i: 'gear', title: `Editar o eliminar ${c.name}`, onclick: () => editCat(c) }))));
  if (!S.cats.length) $('cats').append(h('p', { className: 'none' }, 'Añade una categoría para empezar a cortar.'));
}
const sub = c => open.cat === c.id ? 'Grabando clip…' : modeOf(c) === 'auto' ? `−${own(c).pre} s  +${own(c).post} s` : 'Inicio y fin';
const now = () => live ? liveT() : vid.currentTime;
function paintOpen() { const e = doc.querySelector(`[data-s="${open.cat}"]`); if (e) e.textContent = `Terminar · ${fmt(Math.max(0, now() - open.t))}`; }
doc.querySelectorAll('#mode button').forEach(b => b.onclick = () => { S.mode = b.dataset.m; open = {}; save(); catsUI(); });
for (const [id, k] of [['iPre', 'pre'], ['iPost', 'post']]) $(id).onchange = e => { S[k] = clamp(Math.round(+e.target.value) || 0, 0, 120); save(); catsUI(); };
doc.querySelectorAll('[data-st]').forEach(b => b.onclick = e => { e.preventDefault(); const [k, d] = b.dataset.st.split(','); S[k] = clamp(S[k] + +d, 0, 120); save(); catsUI(); });
async function editCat(c) {
  const isNew = !c; c ||= { id: uid(), name: '', color: ['#a368ff', '#ff6bb0', '#8bd33c', '#00b7e6', '#d9a066'][S.cats.length % 5] };
  const name = h('input', { type: 'text', value: c.name, required: true, maxLength: 40, placeholder: 'Por ejemplo, Presión alta' }), col = h('input', { type: 'color', value: c.color });
  const o = { mode: 'auto', pre: S.pre, post: S.post, ...c.own }, mode = h('select', {}, h('option', { value: 'auto' }, 'Automático'), h('option', { value: 'manual' }, 'Manual (inicio y fin)')), pre = h('input', { type: 'number', min: 0, max: 120, value: o.pre }), post = h('input', { type: 'number', min: 0, max: 120, value: o.post }); mode.value = o.mode;
  const box = h('div', { className: 'cols', hidden: !c.own }, fld('Tipo de corte', mode), h('span'), fld('Segundos atrás', pre), fld('Segundos adelante', post)), use = ck('Usar ajustes propios para esta categoría', !!c.own, v => box.hidden = !v);
  const r = await modal(isNew ? 'Nueva categoría' : 'Editar categoría', [fld('Nombre', name), h('label', { className: 'ck' }, col, 'Color'), use, box], [...isNew ? [] : [{ t: 'Eliminar', left: true, v: () => 'del' }], { t: 'Cancelar' }, { t: 'Guardar', main: true, v: () => 'ok' }]);
  if (r === 'ok') { c.name = name.value.trim() || 'Categoría'; c.color = col.value; if (use.i.checked) c.own = { mode: mode.value, pre: clamp(+pre.value || 0, 0, 120), post: clamp(+post.value || 0, 0, 120) }; else delete c.own; if (isNew) S.cats.push(c); }
  if (r === 'del') {
    const n = S.clips.filter(k => k.cat === c.id).length; if (n && !await confirmBox('Eliminar categoría', `«${c.name}» tiene ${n} ${n === 1 ? 'clip' : 'clips'}. También se eliminarán.`, 'Eliminar todo')) return;
    const bk = [S.cats, S.clips]; if (clip?.cat === c.id) leaveClip(); S.cats = S.cats.filter(x => x !== c); S.clips = S.clips.filter(k => k.cat !== c.id); filter.delete(c.id); if (open.cat === c.id) open = {}; toast(`Categoría «${c.name}» eliminada`, ['Deshacer', () => { [S.cats, S.clips] = bk; save(); ui(); }], 7000);
  }
  if (r) { save(); ui(); }
}
$('bCatAdd').onclick = () => editCat();

/* ---------- Clips ---------- */
function thumb() { try { const v = vid.videoWidth, cv = h('canvas', { width: 192, height: 108 }), x = cv.getContext('2d'), k = Math.max(192 / v, 108 / vid.videoHeight); x.drawImage(vid, (192 - v * k) / 2, (108 - vid.videoHeight * k) / 2, v * k, vid.videoHeight * k); return cv.toDataURL('image/jpeg', .6); } catch { return ''; } }
function mark(c) {
  if (!live && (!cur || !blobs.has(cur.id))) return toast('Primero inserta un vídeo o empieza un directo.');
  const t = now(), id = live ? live.id : cur.id, dur = live ? Infinity : cur.dur;
  let a, b, th = open.th;
  if (modeOf(c) === 'auto') { a = t - own(c).pre; b = t + Math.max(own(c).post, own(c).pre ? 0 : .5); th = thumb(); }
  else if (open.cat !== c.id) { open = { cat: c.id, t, th: thumb() }; catsUI(); return; }
  else { a = Math.min(open.t, t); b = Math.max(open.t, t); open = {}; if (b - a < .3) { catsUI(); return toast('El clip es demasiado corto.'); } }
  const n = S.clips.filter(k => k.cat === c.id).length + 1;
  const k = { id: uid(), vid: id, cat: c.id, name: `${c.name} ${n}`, in: Math.max(0, a), out: Math.min(dur, b), adj: live ? { ...ADJ0 } : { ...cur.adj }, scenes: [], th };
  if (k.out - k.in < .3) k.in = Math.max(0, k.out - .5);
  S.clips.push(k); save(); catsUI(); clipsUI(); timeline(); toast(`Clip creado: ${k.name}`, live ? null : ['Ver clip', () => openClip(k)]);
}
const shown = () => S.clips.filter(c => !filter.size || filter.has(c.cat)).sort((a, b) => S.videos.findIndex(v => v.id === a.vid) - S.videos.findIndex(v => v.id === b.vid) || a.in - b.in);
function clipsUI() {
  const L = shown(); $('nClips').textContent = S.clips.length ? (L.length === S.clips.length ? L.length : `${L.length} de ${S.clips.length}`) : ''; $('bExport').disabled = !!live || !S.clips.length && !S.boards.length;
  const chip = (t, on, f, c) => h('button', { className: 'chip' + (c ? '' : ' all'), 'aria-pressed': on, onclick: f, style: c ? { '--c': c } : {} }, t);
  $('filters').replaceChildren(...S.clips.length ? [chip('Todos', !filter.size, () => { filter.clear(); clipsUI(); }), ...S.cats.map(c => [c, S.clips.filter(k => k.cat === c.id).length]).filter(x => x[1]).map(([c, n]) => chip(`${c.name} (${n})`, filter.has(c.id), () => { filter.has(c.id) ? filter.delete(c.id) : filter.add(c.id); clipsUI(); }, c.color))] : []);
  $('clips').replaceChildren(...L.map(c => { const n = c.scenes.filter(s => s.shapes.length).length; return h('div', { className: 'clip' + (c === clip ? ' on' : ''), onclick: () => openClip(c, true) }, h('div', { className: 'th', style: { '--c': C(c.cat).color, 'background-image': c.th ? `url("${c.th}")` : 'none' } }), h('button', { className: 'go' }, h('b', {}, c.name), h('span', {}, `${fmt(c.in)} · ${(c.out - c.in).toFixed(1).replace('.', ',')} s${n ? ` · ${n} ${n === 1 ? 'dibujo' : 'dibujos'}` : ''}`)),
    h('div', { className: 'ac' }, h('button', { i: 'pen', title: 'Dibujar sobre el clip', onclick: async e => { e.stopPropagation(); await openClip(c); drawHere(); } }), h('button', { i: 'trash', title: 'Borrar clip', onclick: e => { e.stopPropagation(); delClip(c); } }))); }));
  if (!L.length) $('clips').append(h('p', { className: 'none' }, S.clips.length ? 'No hay clips en este filtro.' : 'Aquí aparecerán tus clips.'));
}
function delClip(c) { const i = S.clips.indexOf(c); if (c === clip) leaveClip(); S.clips.splice(i, 1); save(); clipsUI(); timeline(); toast(`${c.name} borrado`, ['Deshacer', () => { S.clips.splice(i, 0, c); save(); clipsUI(); timeline(); }], 6000); }
async function openClip(c, auto) {
  if (live) return toast('Podrás ver el clip al terminar el directo.');
  if (cur?.id !== c.vid) await openVideo(c.vid); closeScene(); mx.close(); pause(); clip = c; ovKey = null; if (blobs.has(cur.id)) seek(c.in); ui(); if (innerWidth <= 860) $('left').scrollIntoView({ block: 'start' }); if (auto) play();
}
function leaveClip(quiet) { mx.close(); closeScene(); pause(); clip = null; ovKey = null; ed.shapes = []; ed.draw(); if (!quiet) ui(); }
$('bBack').onclick = () => leaveClip(); $('bLoop').onclick = () => { loop = !loop; $('bLoop').setAttribute('aria-pressed', loop); };
$('cName').oninput = e => { clip.name = e.target.value; save(); clipsUI(); }; $('cCat').onchange = e => { clip.cat = e.target.value; save(); ui(); };

/* ---------- Dibujo ---------- */
const askShape = async s => {
  const tk = s.k === 'token', a = h('input', { type: 'text', value: tk ? s.n : s.t, maxLength: tk ? 3 : 60 }), b = tk && h('input', { type: 'text', value: s.name || '', maxLength: 18 }), c = h('input', { type: 'color', value: s.c });
  const size = !tk && h('select', {}, [[24, 'Pequeño'], [34, 'Mediano'], [52, 'Grande']].map(([v, t]) => h('option', { value: v }, t))); if (size) size.value = s.size || 34;
  const ok = await modal(tk ? 'Ficha' : 'Texto', [fld(tk ? 'Número o letra' : 'Texto', a), b && fld('Nombre (opcional)', b), size && fld('Tamaño', size), h('label', { className: 'ck' }, c, 'Color')], [{ t: 'Cancelar' }, { t: 'Aceptar', main: true, v: () => true }]);
  return ok ? tk ? { ...s, n: a.value.trim(), name: b.value.trim(), c: c.value } : { ...s, t: a.value.trim(), size: +size.value, c: c.value } : null;
};
function drawbar(el, E, extra) {
  const T = E.tool, kinds = [['sel', 'Mover y seleccionar'], ['pen', 'Pintar a mano'], ['arrow', 'Flecha recta'], ['curve', 'Flecha curva'], ['line', 'Línea'], ['oval', 'Círculo'], ['rect', 'Rectángulo'], ['text', 'Texto'], ['token', 'Ficha'], ...extra ? [['ball', 'Balón'], ['cone', 'Cono']] : [], ['erase', 'Borrar tocando']];
  const B = (i, t, on, f, o = {}) => h('button', { type: 'button', i, title: t, 'aria-label': t, 'aria-pressed': on == null ? null : String(on), onclick: f, ...o }), re = () => drawbar(el, E, extra);
  const custom = h('input', { type: 'color', value: T.c, title: 'Otro color', 'aria-label': 'Otro color', onchange: () => { T.c = custom.value; E.style({ c: T.c }); re(); } });
  const sx = el.scrollLeft; el.className = 'dbar'; el.setAttribute('role', 'toolbar');
  el.replaceChildren(...kinds.map(([k, t]) => B(k, t, T.k === k, () => { T.k = k; E.sel = -1; E.draw(); re(); })), h('hr'),
    B('dash', 'Línea discontinua', T.dash, () => { T.dash = !T.dash; E.style({ dash: T.dash }); re(); }), B('fill', 'Rellenar círculos y rectángulos', T.fill, () => { T.fill = !T.fill; E.style({ fill: T.fill }); re(); }),
    h('input', { type: 'range', min: 2, max: 16, value: T.w, title: 'Grosor', 'aria-label': 'Grosor', onchange: e => { T.w = +e.target.value; E.style({ w: T.w }); } }), h('hr'),
    ...COLORS.map(c => h('button', { type: 'button', className: 'sw', style: { '--c': c }, title: 'Color', 'aria-label': 'Color ' + c, 'aria-pressed': String(T.c === c), onclick: () => { T.c = c; E.style({ c }); re(); } })), custom, h('hr'),
    B('undo', 'Deshacer', null, () => E.undo()), B('redo', 'Rehacer', null, () => E.redo()), B('trash', 'Borrar lo seleccionado; sin selección, borra todos los dibujos', null, () => E.sel >= 0 ? E.remove() : E.clear(extra ? s => ['token', 'ball', 'cone'].includes(s.k) : undefined)));
  el.scrollLeft = sx;
}
const ed = new Draw.Editor($('ov'), { on: false, ask: askShape, change: sel => { if (scene && !sel) { scene.shapes = ed.shapes; save(); scenesUI(); } } });
function openScene(s) { mx.close(); pause(); scene = s; ovKey = null; vid.currentTime = s.t; ed.on = true; ed.h = 1000 * cur.h / cur.w; if (ed.tool.k === 'sel' && !s.shapes.length) ed.tool.k = 'arrow'; ed.set(s.shapes); $('ov').className = ''; $('drawbar').hidden = false; drawbar($('drawbar'), ed); applyAdj(); scenesUI(); $('bDraw').lastChild.textContent = 'Terminar dibujo'; }
const mx = Metrics.ui({ $, h, put, fld, ck, modal, confirmBox, toast, fmt, fsafe, vid, save, seek, pause, saveFile, stop: () => { closeScene(); pause(); }, adj: () => adjT(), blob: c => blobs.get(c.vid), clips: () => S.clips, addBoard: b => { const n = { ...newBoard(), ...b }; S.boards.push(n); save(); bd = n; showBoard(true); } });
$('bMx').onclick = () => mx.on ? mx.close() : clip && blobs.has(cur.id) && mx.open(clip);
function closeScene() { if (!scene) return; const s = scene; scene = null; if (!s.shapes.length && clip) clip.scenes = clip.scenes.filter(x => x !== s); ed.on = false; ed.sel = -1; ovKey = null; $('ov').className = 'off'; $('drawbar').hidden = true; $('bDraw').lastChild.textContent = 'Dibujar'; prevT = vid.currentTime; save(); applyAdj(); scenesUI(); timeline(); clipsUI(); }
function drawHere() { if (!clip || !blobs.has(cur.id)) return; if (scene) return closeScene(); pause(); const t = clamp(vid.currentTime, clip.in, clip.out - .04); let s = clip.scenes.find(s => Math.abs(s.t - t) < .06); if (!s) { s = { id: uid(), t, dur: 3, freeze: true, shapes: [] }; clip.scenes.push(s); clip.scenes.sort((a, b) => a.t - b.t); } openScene(s); }
$('bDraw').onclick = drawHere;
function scenesUI() {
  const el = $('scenes'); el.hidden = !clip || !scene && !clip.scenes.length; if (el.hidden) return el.replaceChildren();
  const tabs = clip.scenes.map((s, i) => h('button', { 'aria-pressed': String(s === scene), onclick: () => { if (s === scene) return; closeScene(); openScene(s); } }, `Dibujo ${i + 1} · ${fmt(s.t - clip.in, 1)}`)); if (!scene) return el.replaceChildren(...tabs);
  const s = scene, d = h('input', { type: 'number', min: .5, max: 30, step: .5, value: s.dur, onchange: () => { s.dur = clamp(+d.value || 3, .5, 30); d.value = s.dur; save(); } });
  el.replaceChildren(...tabs, h('label', {}, 'Se ve durante', d, 'segundos'), ck('Congelar la imagen mientras se ve', s.freeze, v => { s.freeze = v; save(); }), h('button', { i: 'trash', onclick: () => { s.shapes = []; ed.set(s.shapes); closeScene(); } }, 'Borrar dibujo'));
}

/* ---------- Clips en directo ---------- */
const liveT = () => live?.t0 ? (performance.now() - live.t0) / 1000 : 0;
async function startLive() {
  if (live) return; showBoard(false); const md = navigator.mediaDevices, scr = !!md?.getDisplayMedia && !window.AndroidHost; if (!md?.getUserMedia || typeof MediaRecorder === 'undefined') return toast('Este navegador no permite grabar en directo. Instala la app y ábrela desde Chrome, Edge o Safari.', null, 8000);
  let cams = []; try { cams = (await md.enumerateDevices()).filter(d => d.kind === 'videoinput' && d.label); } catch {}
  const src = h('select', {}, h('option', { value: 'env' }, 'Cámara trasera o principal'), ...cams.map(c => h('option', { value: 'id:' + c.deviceId }, c.label)), h('option', { value: 'user' }, 'Cámara delantera'), scr && h('option', { value: 'screen' }, 'Pantalla o ventana (partido en streaming)')), snd = ck('Grabar también el sonido', true);
  if (!await modal('Clips en directo', [h('p', {}, 'Se graba la imagen mientras juegan. Pulsa las categorías en cada jugada y, al terminar, tendrás el vídeo completo con todos los clips ya cortados.'), fld('Imagen', src), snd], [{ t: 'Cancelar' }, { t: 'Empezar a grabar', main: true, v: () => true }])) return;
  let stream; const v = src.value, video = v === 'env' ? { facingMode: 'environment' } : v === 'user' ? { facingMode: 'user' } : { deviceId: { exact: v.slice(3) } }; Object.assign(video, { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } });
  try { stream = v === 'screen' ? await md.getDisplayMedia({ video: { frameRate: 30 }, audio: snd.i.checked }) : await md.getUserMedia({ video, audio: snd.i.checked }); }
  catch (e) { return toast(e.name === 'NotFoundError' ? 'No se encuentra ninguna cámara o micrófono en este dispositivo.' : 'No hay permiso para usar la cámara aquí. Acéptalo en el navegador o usa la app instalada.', null, 8000); }
  leaveClip(true); cur = null; vid.pause(); vid.removeAttribute('src'); vid.srcObject = stream; vid.muted = true; vid.style.transform = vid.style.filter = ''; vid.playbackRate = 1; vid.play();
  const type = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(t => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 5e6 }); live = { id: uid(), rec, stream, t0: 0, n: 0, mem: [], type: rec.mimeType || type }; open = {};
  await DB.clear('rec').catch(() => {}); await DB.put('kv', { id: live.id, type: live.type }, 'rec').catch(() => {});
  const L = live; L.q = Promise.resolve(); rec.onstart = () => { L.t0 = performance.now(); }; rec.ondataavailable = e => { if (e.data.size) L.q = L.q.then(() => DB.put('rec', e.data)).catch(() => {}).then(() => { L.mem.push(e.data); }); }; rec.onstop = () => endLive(L); stream.getVideoTracks()[0].onended = stopLive;
  rec.start(4000); try { L.lock = await navigator.wakeLock?.request('screen'); } catch {} vid.onloadedmetadata = () => $('frame').style.setProperty('--ar', vid.videoWidth / vid.videoHeight); ui();
}
function stopLive() { if (live?.rec.state !== 'inactive') { if (open.cat) { const c = C(open.cat); mark(c); } live.rec.stop(); } }
async function endLive(L) {
  L.stream.getTracks().forEach(t => t.stop()); L.lock?.release?.(); $('liveT').textContent = 'Guardando…'; await L.q;
  vid.srcObject = null; vid.onloadedmetadata = null; live = null; open = {}; await finishRec(L.id, new Blob(L.mem, { type: L.type }));
}
async function finishRec(id, raw) {
  toast('Preparando la grabación…', null, 60000); let b = raw; try { b = await Film.remux(raw); } catch {}
  const d = new Date(), v = await addVideo(b, `Directo ${d.toLocaleDateString('es')} ${d.toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' })}`, id, true);
  if (v) { if (!isFinite(v.dur)) v.dur = Math.max(1, ...S.clips.filter(c => c.vid === id).map(c => c.out)); S.clips.filter(c => c.vid === id).forEach(c => { c.out = Math.min(c.out, v.dur); c.in = Math.min(c.in, Math.max(0, c.out - .3)); }); await keepBlob(id, b); save(); toast('Directo guardado. Ya puedes ver y exportar los clips.', ['Guardar vídeo', () => saveFile(b, fsafe(v.name) + (/mp4/.test(b.type) ? '.mp4' : '.webm'))], 9000); }
  await DB.clear('rec').catch(() => {}); await DB.del('kv', 'rec').catch(() => {}); ui();
}
$('bLive').onclick = () => live ? stopLive() : startLive(); $('bStop').onclick = stopLive;

/* ---------- Pizarra ---------- */
let bd = null; const bed = new Draw.Editor($('bcv'), { ask: askShape, tool: { k: 'sel', c: '#ffd23f', w: 6, dash: false, fill: false }, bg: (x, v) => bd && Draw.pitch(x, bd.pitch, v, bd.grass), change: sel => { if (bd && !sel) { bd.shapes = bed.shapes; save(); } } });
const newBoard = () => { const f = Draw.formation; return { id: uid(), name: `Pizarra ${S.boards.length + 1}`, pitch: 'f11', grass: '#2f7d46', a: { c: '#e6303c', g: '#ffd23f', f: '4-3-3' }, b: { c: '#2456d6', g: '#30c26a', f: '4-4-2' }, shapes: [...f('f11', '4-3-3', 'a', '#e6303c', '#ffd23f'), ...f('f11', '4-4-2', 'b', '#2456d6', '#30c26a'), { k: 'ball', x: 500, y: 324, c: '#ffffff' }] }; };
function showBoard(on) { if (live && on) return toast('Termina el directo antes de abrir la pizarra.'); $('board').hidden = !on; $('edit').hidden = on; $('adj').hidden = on || !cur; $('bBoard').setAttribute('aria-pressed', on); if (on) { closeScene(); pause(); if (!S.boards.length) S.boards.push(newBoard()); openBoard(bd && S.boards.includes(bd) ? bd : S.boards[0]); } }
$('bBoard').onclick = () => showBoard($('board').hidden);
function openBoard(b) { bd = b; bed.rot = innerWidth <= 860 && innerHeight > innerWidth; const H = Draw.PITCH[b.pitch].h; bed.h = H; $('bcv').style.setProperty('--ar', bed.rot ? H / 1000 : 1000 / H); $('bwrap').style.setProperty('--ar', bed.rot ? H / 1000 : 1000 / H); bed.set(b.shapes); drawbar($('bdrawbar'), bed, true); boardUI(); requestAnimationFrame(() => bed.draw()); }
addEventListener('resize', () => { if (!$('board').hidden && bd) { const r = innerWidth <= 860 && innerHeight > innerWidth; if (r !== bed.rot) openBoard(bd); } });
function boardUI() {
  const place = k => { const t = bd[k]; bed.snap(); const keep = bd.shapes.filter(s => s.team !== k); bed.shapes = bd.shapes = [...Draw.formation(bd.pitch, t.f, k, t.c, t.g), ...keep]; bed.sel = -1; bed.done(); };
  const sel = (list, v, f, l) => { const s = h('select', { 'aria-label': l, onchange: () => f(s.value) }, list.map(([a, b]) => h('option', { value: a }, b))); s.value = v; return s; };
  const team = (k, n) => { const t = bd[k], F = Draw.FORM[bd.pitch]; if (!F.includes(t.f)) t.f = F[0]; const col = (p, l) => { const i = h('input', { type: 'color', value: t[p], onchange: () => { const o = t[p]; bed.snap(); t[p] = i.value; bd.shapes.forEach(s => { if (s.team === k && s.c === o) s.c = i.value; }); bed.done(); } }); return h('label', {}, l, i); }; return h('div', { className: 'team' }, h('h3', {}, n), col('c', 'Equipo'), col('g', 'Portero'), sel(F.map(f => [f, f]), t.f, v => { t.f = v; place(k); }, 'Formación ' + n), h('button', { onclick: () => place(k) }, 'Colocar')); };
  const ren = h('input', { type: 'text', value: bd.name, maxLength: 60, 'aria-label': 'Nombre de la pizarra', oninput: () => { bd.name = ren.value; save(); } }); ren.onchange = boardUI;
  $('bside').replaceChildren(h('div', {}, h('div', { className: 'hd2' }, h('h2', {}, 'Pizarra táctica'), h('button', { className: 'p', onclick: () => showBoard(false) }, 'Volver al vídeo')), h('div', { className: 'cols' }, fld('Campo', sel(Object.entries(Draw.PITCH).map(([k, v]) => [k, v.name]), bd.pitch, v => { const o = Draw.PITCH[bd.pitch].h, k = Draw.PITCH[v].h / o; bd.pitch = v; bd.shapes.forEach(s => { if ('y' in s) s.y *= k; }); save(); openBoard(bd); })), h('label', { className: 'fld' }, 'Color del campo', (() => { const i = h('input', { type: 'color', value: bd.grass, oninput: () => { bd.grass = i.value; bed.done(); } }); return i; })()))),
    team('a', 'Equipo 1'), team('b', 'Equipo 2'), h('p', { className: 'hint' }, 'Arrastra las fichas para moverlas. Toca dos veces una ficha para cambiar su número, nombre o color. Con el botón de ficha añades las que quieras.'),
    h('div', { className: 'row' }, h('button', { i: 'erase', onclick: () => bed.clear(s => ['token', 'ball', 'cone'].includes(s.k)) }, 'Quitar dibujos'), h('button', { i: 'trash', onclick: () => bed.clear() }, 'Vaciar campo')),
    h('div', {}, h('div', { className: 'hd2' }, h('h2', {}, 'Mis pizarras'), h('button', { i: 'plus', onclick: () => { const b = newBoard(); S.boards.push(b); save(); openBoard(b); } }, 'Nueva')), ren, h('div', { className: 'blist', style: { 'margin-top': '8px' } }, S.boards.map(b => h('div', { className: 'r' }, h('button', { 'aria-pressed': String(b === bd), onclick: () => openBoard(b) }, b.name), h('button', { className: 'i', i: 'copy', title: 'Duplicar', onclick: () => { const n = { ...JSON.parse(JSON.stringify(b)), id: uid(), name: b.name + ' (copia)' }; S.boards.splice(S.boards.indexOf(b) + 1, 0, n); save(); openBoard(n); } }), h('button', { className: 'i', i: 'trash', title: 'Eliminar pizarra', onclick: () => { const i = S.boards.indexOf(b); S.boards.splice(i, 1); const x = S.boards[0]; save(); if (!x) S.boards.push(newBoard()); openBoard(b === bd ? S.boards[0] : bd); toast(`${b.name} eliminada`, ['Deshacer', () => { S.boards.splice(i, 0, b); save(); openBoard(b); }], 6000); } }))))),
    h('button', { className: 'p', i: 'install', onclick: () => boardCanvas(bd, 1920).toBlob(b => saveFile(b, fsafe(bd.name) + '.png')) }, 'Descargar como imagen'), h('p', { className: 'hint' }, 'Al exportar una presentación puedes incluir tus pizarras entre los vídeos.'));
}
function boardCanvas(b, w) { const H = Draw.PITCH[b.pitch].h, c = h('canvas', { width: w, height: Math.round(w * H / 1000) }); const v = Draw.view(w / 1000); Draw.pitch(c.getContext('2d'), b.pitch, v, b.grass); Draw.all(c.getContext('2d'), b.shapes, v); return c; }

/* ---------- Guardar archivos ---------- */
const cap = window.claude?.use ? Promise.race([window.claude.use('downloads').catch(() => null), new Promise(r => setTimeout(r, 65000, null))]) : null;
async function saveFile(blob, name) {
  if (window.AndroidHost) return androidSave(blob, name);
  if (window.claude?.use) { const d = await cap; if (!d) return toast('Aquí no se pueden guardar archivos. Abre la app en un navegador o instálala.', null, 8000); try { await d.save({ filename: name, data: blob }); toast('Archivo guardado'); } catch (e) { if (e.code !== 'declined') toast(e.code === 'too_large' ? 'El archivo es demasiado grande para guardarlo aquí. Prueba con menos clips o a 480p.' : 'No se pudo guardar aquí. Abre la app en un navegador o instálala.', null, 8000); } return; }
  const a = h('a', { href: URL.createObjectURL(blob), download: name }); doc.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 120000);
}
async function androidSave(blob, name, share) { const id = AndroidHost.begin(name, blob.type); for (let i = 0; i < blob.size; i += 786432) { const u = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob.slice(i, i + 786432)); }); AndroidHost.chunk(id, u.slice(u.indexOf(',') + 1)); } const m = AndroidHost.end(id, !!share); if (m) toast(m, null, 6000); }
const canShare = f => { if (window.AndroidHost) return true; try { return !window.claude && navigator.canShare?.({ files: [f] }); } catch { return false; } };
async function shareFile(b, name) { if (window.AndroidHost) return androidSave(b, name, true); try { await navigator.share({ files: [new File([b], name, { type: b.type })], title: name }); } catch {} }

/* ---------- Exportar ---------- */
async function exportBox(only) {
  mx.close(); closeScene(); pause(); const E = S.exp, pickd = new Set((only ? [only] : shown()).filter(c => blobs.has(c.vid)).map(c => c.id)), bpick = new Set(S.boards.map(b => b.id)); let busy = false, ctl;
  const list = h('div', { className: 'list' }), quick = h('div', { className: 'row' }), body = h('div', { style: { display: 'grid', gap: '16px' } }), go = h('button', { type: 'button', className: 'p', i: 'export', onclick: () => run() }, 'Exportar'), close = h('button', { type: 'button', onclick: () => fin() }, 'Cancelar'); let fin;
  const all = [...S.clips].sort((a, b) => S.cats.findIndex(c => c.id === a.cat) - S.cats.findIndex(c => c.id === b.cat) || a.in - b.in);
  const drawList = () => {
    const q = (t, ids, c) => h('button', { type: 'button', className: 'chip' + (c ? '' : ' all'), style: c ? { '--c': c } : {}, 'aria-pressed': String(ids.length > 0 && ids.every(i => pickd.has(i)) && (c ? true : pickd.size === ids.length)), onclick: () => { const on = ids.every(i => pickd.has(i)); if (!c) { pickd.clear(); if (!on) ids.forEach(i => pickd.add(i)); } else ids.forEach(i => on ? pickd.delete(i) : pickd.add(i)); drawList(); } }, t);
    const ok = all.filter(c => blobs.has(c.vid)); quick.replaceChildren(q('Todos', ok.map(c => c.id)), ...S.cats.filter(c => ok.some(k => k.cat === c.id)).map(c => q(c.name, ok.filter(k => k.cat === c.id).map(k => k.id), c.color)));
    list.replaceChildren(...all.map(c => { const l = ck(`${c.name} · ${(c.out - c.in).toFixed(1).replace('.', ',')} s${blobs.has(c.vid) ? '' : ' (falta el vídeo)'}`, pickd.has(c.id), v => { v ? pickd.add(c.id) : pickd.delete(c.id); drawList(); }); l.i.disabled = !blobs.has(c.vid); return l; })); if (!all.length) list.append(h('p', { className: 'none' }, 'Todavía no hay clips.'));
  };
  const num = k => { const i = h('input', { type: 'number', min: 1, max: 60, value: E[k], onchange: () => { E[k] = clamp(+i.value || 3, 1, 60); save(); } }); return i; }, tx = (k, ph) => { const i = h('input', { type: 'text', value: E[k], placeholder: ph, maxLength: 70, oninput: () => { E[k] = i.value; save(); } }); return i; }, sl = (k, o, f) => { const s = h('select', { onchange: () => { E[k] = f ? f(s.value) : s.value; save(); drawOpts(); } }, o.map(([v, t]) => h('option', { value: v }, t))); s.value = E[k]; return s; }, sw = (t, k) => ck(t, E[k], v => { E[k] = v; save(); drawOpts(); });
  const opts = h('div', { style: { display: 'grid', gap: '12px' } }), fmts = h('div', { className: 'seg', role: 'radiogroup', 'aria-label': 'Formato' });
  const drawOpts = () => {
    fmts.replaceChildren(...[['clips', 'Clips sueltos'], ['film', 'Presentación en vídeo'], ['pptx', 'PowerPoint']].map(([k, t]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(E.fmt === k), style: { 'white-space': 'normal' }, onclick: () => { E.fmt = k; save(); drawOpts(); } }, t))); const pr = E.fmt !== 'clips';
    put(opts, h('p', { className: 'hint' }, { clips: 'Un archivo de vídeo por cada clip.', film: 'Un solo vídeo con portada, rótulos y todos los clips seguidos.', pptx: 'Una diapositiva por clip, con el vídeo dentro. Se abre en PowerPoint.' }[E.fmt]),
      h('div', { className: 'cols' }, fld('Calidad', sl('res', [[480, '480p, archivo pequeño'], [720, '720p, recomendada'], [1080, '1080p, máxima']], Number)), pr && fld('Orden', sl('order', [['cat', 'Por categoría'], ['time', 'Por tiempo de partido']]))),
      h('div', {}, sw('Mostrar categoría y nombre sobre el vídeo', 'label'), sw('Mostrar el escudo en la esquina', 'mark'), pr && sw('Portada', 'cover'), pr && E.order === 'cat' && sw('Rótulo al empezar cada categoría', 'sep')),
      pr && E.cover && h('div', { className: 'cols' }, fld('Título', tx('title', S.cfg.name)), fld('Subtítulo', tx('sub', 'Rival, jornada, fecha…'))),
      E.fmt === 'film' && h('div', { className: 'cols' }, E.cover && fld('Segundos de portada', num('coverS')), E.sep && E.order === 'cat' && fld('Segundos de cada rótulo', num('sepS')), S.boards.length > 0 && fld('Segundos de cada pizarra', num('boardS'))),
      pr && S.boards.length > 0 && h('div', {}, h('h3', {}, 'Pizarras incluidas'), S.boards.map(b => ck(b.name, bpick.has(b.id), v => v ? bpick.add(b.id) : bpick.delete(b.id)))));
  };
  drawList(); drawOpts(); body.append(h('div', { style: { display: 'grid', gap: '8px' } }, h('h3', {}, 'Qué clips'), quick, list), h('div', { style: { display: 'grid', gap: '10px' } }, h('h3', {}, 'Formato'), fmts, opts));
  const run = async () => {
    const clips = all.filter(c => pickd.has(c.id)), bs = E.fmt === 'clips' ? [] : S.boards.filter(b => bpick.has(b.id)); if (!clips.length && !bs.length) return toast('Elige al menos un clip.');
    if (E.order === 'time' && E.fmt !== 'clips') clips.sort((a, b) => S.videos.findIndex(v => v.id === a.vid) - S.videos.findIndex(v => v.id === b.vid) || a.in - b.in);
    const bar = h('progress', { max: 1, value: 0 }), msg = h('p', {}, 'Preparando…'); body.replaceChildren(h('h3', {}, 'Creando tus vídeos'), msg, bar, h('p', { className: 'hint' }, 'No cierres la app ni apagues la pantalla hasta que termine.')); go.hidden = true; busy = true; ctl = new AbortController(); let lock; try { lock = await navigator.wakeLock?.request('screen'); } catch {}
    try { const files = await build(clips, bs, E, ctl.signal, (p, t) => { bar.value = p; msg.textContent = `${Math.floor(p * 100)} % · ${t}`; }); results(files); }
    catch (e) { if (e instanceof Film.Cancelled) return; console.error(e); body.replaceChildren(h('h3', {}, 'No se pudo exportar'), h('p', {}, e.message || String(e))); }
    finally { busy = false; lock?.release?.(); close.lastChild.textContent = 'Cerrar'; }
  };
  const results = files => put(body, h('h3', {}, files.length === 1 ? 'Tu archivo está listo' : `Tus ${files.length} archivos están listos`), h('div', {}, files.map(f => h('div', { className: 'file' }, h('b', {}, f.name), h('span', { className: 'hint' }, (f.blob.size / 1048576).toFixed(1).replace('.', ',') + ' MB'), canShare(new File([f.blob], f.name, { type: f.blob.type })) && h('button', { type: 'button', i: 'share', onclick: () => shareFile(f.blob, f.name) }, 'Compartir'), h('button', { type: 'button', className: files.length === 1 ? 'p' : '', i: 'install', onclick: () => saveFile(f.blob, f.name) }, 'Guardar')))), files.length > 1 && h('button', { type: 'button', className: 'p', i: 'install', onclick: async () => saveFile(await Film.zip(files), fsafe(S.cfg.name) + ' - clips.zip') }, 'Guardar todos en un ZIP'));
  await modal('Exportar', [body, h('div', { className: 'foot' }, close, go)], null, { lock: () => busy, ready: d => { fin = () => { ctl?.abort(); d(); }; } });
}
$('bExport').onclick = () => exportBox();
async function build(clips, bs, E, signal, prog) {
  await doc.fonts.load('700 20px "Barlow Condensed"'); const crest = await imgOf(S.cfg.crest || CREST).catch(() => null), wm = E.mark ? crest : null, F = Film.FPS, cardO = { bg: S.cfg.base, accent: S.cfg.accent, crest };
  const cost = c => Film.framesOf(c).length; let total = clips.reduce((a, c) => a + cost(c), 0), done = 0, what = ''; const tick = () => { done++; if (done % 6 === 0) prog(Math.min(.99, done / total), what); }, O = { signal, tick };
  const cats = E.order === 'cat' ? S.cats.filter(k => clips.some(c => c.cat === k.id)) : [null], of = k => k ? clips.filter(c => c.cat === k.id) : clips, orphans = E.order === 'cat' ? clips.filter(c => !S.cats.some(k => k.id === c.cat)) : [];
  const one = async c => { const v = V(c.vid), r = Math.min(E.res / Math.min(v.w, v.h), 1.0001 * Math.max(1, E.res / Math.min(v.w, v.h))), m = new Film.Maker(v.w * r, v.h * r, O); what = c.name; try { await m.start(); await m.clip(c, blobs.get(c.vid), { label: E.label, cat: C(c.cat), crest: wm, over: (x, k, t, f) => Metrics.overlay(x, k.mx, t, f) }); return { blob: await m.finish(), ext: m.ext, cover: m.cover, w: m.W, h: m.H }; } catch (e) { await m.abort(); throw e; } };
  if (E.fmt === 'clips') { const out = [], seen = {}; for (const c of clips) { const r = await one(c); let n = fsafe(`${C(c.cat).name} - ${c.name}`.replace(new RegExp('^(.+) - \\1'), '$1')); seen[n] = (seen[n] || 0) + 1; if (seen[n] > 1) n += ` (${seen[n]})`; out.push({ name: `${n}.${r.ext}`, blob: r.blob }); } return out; }
  const title = E.title.trim() || S.cfg.name, sepOn = E.sep && E.order === 'cat';
  const boardOn = (b, name) => (x, W, H) => { x.fillStyle = S.cfg.base; x.fillRect(0, 0, W, H); const k = boardCanvas(b, 1920), top = name ? H * .1 : H * .03, s = Math.min(W * .94 / k.width, (H * .97 - top) / k.height); x.drawImage(k, (W - k.width * s) / 2, top, k.width * s, k.height * s); if (name) { x.fillStyle = Draw.ink(S.cfg.base); x.font = `700 ${H * .055}px "Barlow Condensed",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, W / 2, H * .052, W * .9); } };
  if (E.fmt === 'film') {
    total += (E.cover ? E.coverS * F : 0) + (sepOn ? cats.length * E.sepS * F : 0) + bs.length * E.boardS * F; const m = new Film.Maker(E.res * 16 / 9, E.res, O);
    try { await m.start(); what = 'Portada'; if (E.cover) await m.still((x, W, H) => Film.card(x, W, H, { ...cardO, title, sub: E.sub.trim() }), E.coverS);
      for (const b of bs) { what = b.name; await m.still(boardOn(b, b.name), E.boardS); }
      for (const k of cats) { if (sepOn && k) { what = k.name; const n = of(k).length; await m.still((x, W, H) => Film.card(x, W, H, { ...cardO, accent: k.color, title: k.name, sub: `${n} ${n === 1 ? 'clip' : 'clips'}` }), E.sepS); } for (const c of of(k)) { what = c.name; await m.clip(c, blobs.get(c.vid), { label: E.label, cat: C(c.cat), crest: wm, over: (x, k, t, f) => Metrics.overlay(x, k.mx, t, f) }); } }
      for (const c of orphans) await m.clip(c, blobs.get(c.vid), { label: E.label, cat: C(c.cat), crest: wm, over: (x, k, t, f) => Metrics.overlay(x, k.mx, t, f) });
      return [{ name: `${fsafe(title)}.${m.ext}`, blob: await m.finish() }]; } catch (e) { await m.abort(); throw e; }
  }
  const P = new (await Film.load('lib/pptxgen.bundle.js', 'PptxGenJS'))(); P.layout = 'LAYOUT_WIDE'; P.title = title; const X = 13.333, Y = 7.5, hex = c => c.slice(1).toUpperCase(), im = f => { const c = h('canvas', { width: 1600, height: 900 }); f(c.getContext('2d'), 1600, 900); return c.toDataURL('image/jpeg', .9); }, full = d => P.addSlide().addImage({ data: d, x: 0, y: 0, w: X, h: Y });
  if (E.cover) full(im((x, W, H) => Film.card(x, W, H, { ...cardO, title, sub: E.sub.trim() }))); bs.forEach(b => full(im(boardOn(b, b.name))));
  const b64 = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
  for (const k of [...cats, ...orphans.length ? ['x'] : []]) { if (sepOn && k && k !== 'x') full(im((x, W, H) => Film.card(x, W, H, { ...cardO, accent: k.color, title: k.name, sub: `${of(k).length} ${of(k).length === 1 ? 'clip' : 'clips'}` })));
    for (const c of k === 'x' ? orphans : of(k)) { const r = await one(c), s = P.addSlide(); s.background = { color: hex(S.cfg.base) }; const bh = 6.55, sc = Math.min((X - .5) / r.w, bh / r.h), w = r.w * sc, hh = r.h * sc; s.addText([{ text: C(c.cat).name + '   ', options: { bold: true, color: hex(C(c.cat).color) } }, { text: c.name, options: { color: hex(Draw.ink(S.cfg.base)) } }], { x: .3, y: .08, w: X - .6, h: .6, fontSize: 24, fontFace: 'Arial', valign: 'middle' }); s.addMedia({ type: 'video', data: await b64(r.blob), extn: r.ext, cover: await b64(await (await toJpgPng(r.cover))), x: (X - w) / 2, y: .75, w, h: hh }); } }
  what = 'Creando el PowerPoint'; prog(.99, what); return [{ name: fsafe(title) + '.pptx', blob: await P.write({ outputType: 'blob' }) }];
}
const toJpgPng = async d => { const i = await imgOf(d), c = h('canvas', { width: i.width, height: i.height }); c.getContext('2d').drawImage(i, 0, 0); return new Promise(r => c.toBlob(r, 'image/png')); };

/* ---------- Proyecto e instalación ---------- */
$('bProj').onclick = async () => {
  if (live) return; const r = await modal('Proyecto', [h('p', {}, 'Tu trabajo se guarda solo en este dispositivo. Para seguir en otro, guarda el proyecto y ábrelo allí junto con el mismo archivo de vídeo.'), h('div', { className: 'row' })], [{ t: 'Empezar de cero', left: true, v: () => 'new' }, { t: 'Abrir proyecto', v: () => 'open' }, { t: 'Guardar proyecto', main: true, v: () => 'save' }]);
  if (r === 'save') saveFile(new Blob([JSON.stringify(plain())], { type: 'application/json' }), fsafe(S.cfg.name) + ' - proyecto.json');
  if (r === 'open') { const f = await pick('fProj'); if (!f) return; try { const d = JSON.parse(await f.text()); if (d.v !== 1 || !Array.isArray(d.clips) || !Array.isArray(d.videos) || !Array.isArray(d.cats)) throw 0; if ((S.clips.length || S.videos.length) && !await confirmBox('Abrir proyecto', 'Sustituirá al proyecto que tienes abierto ahora.', 'Abrir')) return; const F = fresh(); await load({ ...F, ...d, cfg: { ...F.cfg, ...d.cfg }, exp: { ...F.exp, ...d.exp } }); save(); } catch { toast('Ese archivo no es un proyecto de esta app.'); } }
  if (r === 'new' && await confirmBox('Empezar de cero', 'Se borrarán los vídeos, clips y pizarras de este proyecto. Se mantienen tus categorías, nombre, escudo y colores.', 'Borrar y empezar')) { const F = fresh(), k = S; await DB.clear('blobs').catch(() => {}); blobs.clear(); await load({ ...F, cfg: k.cfg, cats: k.cats, mode: k.mode, pre: k.pre, post: k.post, exp: { ...k.exp, title: '', sub: '' } }); save(); }
};
let ip; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ip = e; $('bInst').classList.add('p'); }); addEventListener('appinstalled', () => { $('bInst').hidden = true; });
if (matchMedia('(display-mode: standalone)').matches || window.AndroidHost) $('bInst').hidden = true;
$('bInst').onclick = async () => {
  if (ip) { ip.prompt(); ip = null; $('bInst').classList.remove('p'); return; }
  const inC = !!window.claude?.use; if (inC) { const d = await Promise.race([window.claude.use('desktop').catch(() => null), new Promise(r => setTimeout(r, 1500, null))]); const s = await d?.install?.state().catch(() => ''); if (s === 'available') return d.install.request(); if (s === 'installed' && d.install.open) return d.install.open(); }
  const li = (t, ...x) => h('div', {}, h('h3', {}, t), h('p', {}, ...x));
  modal('Instalar en ordenador y móvil', inC ? [li('Ordenador', 'Abre esta página en la aplicación de escritorio de Claude y elige «Instalar como app» en el menú de la página.'), li('Móvil', 'Desde esta página de Claude no se puede instalar en el móvil. Usa la versión web de la app: ábrela en Chrome o Safari y pulsa Instalar.')]
    : [li('Ordenador (Chrome o Edge)', 'Pulsa el icono de instalar que aparece a la derecha de la barra de direcciones.'), li('Android', 'Abre el menú ⋮ de Chrome y elige «Añadir a pantalla de inicio» y luego «Instalar».'), li('iPhone y iPad', 'En Safari pulsa Compartir y elige «Añadir a pantalla de inicio».'), location.protocol === 'file:' && h('p', { className: 'hint' }, 'Has abierto la app como archivo: ya funciona sin internet, y para instalarla con icono hay que abrirla desde una dirección web.')], [{ t: 'Entendido', main: true, v: () => {} }]);
};

/* ---------- Interfaz ---------- */
function ui() {
  const has = !!cur, ok = has && blobs.has(cur.id); $('empty').hidden = has || !!live; $('relink').hidden = !has || ok || !!live; if (has && !ok) $('relinkName').textContent = `Elige de nuevo «${cur.name}» para seguir. Tus clips y dibujos están guardados.`;
  $('ctl').hidden = !ok || !!live; $('adj').hidden = !ok || !!live || !$('board').hidden; $('bDel').disabled = !has || !!live; $('bAdd').disabled = !!live; $('liveHud').hidden = !live; $('bLive').lastChild.textContent = live ? 'Terminar directo' : 'Clips en directo'; $('bLive').setAttribute('aria-pressed', !!live);
  if (has) $('frame').style.setProperty('--ar', cur.w / cur.h); $('ov').className = scene ? '' : 'off';
  $('vids').hidden = S.videos.length < 2 || !!live; $('vids').replaceChildren(...S.videos.map(v => h('button', { 'aria-pressed': String(v === cur), onclick: () => openVideo(v.id) }, v.name)));
  $('clipbar').hidden = !clip; if (clip) { $('cName').value = clip.name; $('cCat').replaceChildren(...S.cats.map(c => h('option', { value: c.id }, c.name))); $('cCat').value = clip.cat; }
  catsUI(); clipsUI(); timeline(); scenesUI(); applyAdj();
}
addEventListener('keydown', e => {
  if (e.target.closest('input:not([type=range]),select,textarea,dialog') || e.ctrlKey && e.key !== 'z' && e.key !== 'y' || e.altKey) return; const E = !$('board').hidden ? bed : scene ? ed : null, k = e.key;
  if (E) { if ((e.ctrlKey || e.metaKey) && k === 'z') { e.shiftKey ? E.redo() : E.undo(); e.preventDefault(); } else if ((e.ctrlKey || e.metaKey) && k === 'y') { E.redo(); e.preventDefault(); } else if (k === 'Delete' || k === 'Backspace') E.remove(); else if (k === 'Escape' && scene) closeScene(); if (E === bed) return; }
  if (e.metaKey || e.ctrlKey) return; if (/^[1-9]$/.test(k) && S.cats[k - 1]) return mark(S.cats[k - 1]); if (live || !cur) return;
  if (k === ' ' && !e.target.closest('button')) { e.preventDefault(); toggle(); } else if (k === 'ArrowLeft' || k === 'ArrowRight') { if (e.target.type === 'range') return; e.preventDefault(); closeScene(); seek(vid.currentTime + (k === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 5 : 1)); } else if (clip && k === 'i') $('bIn').click(); else if (clip && k === 'o') $('bOut').click(); else if (clip && k === 'd') drawHere();
});
addEventListener('beforeunload', e => { if (live) e.preventDefault(); });
{ // Ilustración de la pantalla vacía: un campo con una jugada dibujada
  const A = $('emptyArt'); A.setAttribute('preserveAspectRatio', 'xMidYMid slice');
  A.innerHTML = '<g fill="#2a6b44">' + [0, 2, 4, 6].map(i => `<path d="M${i * 92 - 40} 0h92L${i * 92 + 12} 360h-92z"/>`).join('') + '</g><g fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3"><path d="M330-10L290 370M640 60H520l-24 240h150M640 120h-52l-12 120h70"/><ellipse cx="310" cy="180" rx="66" ry="62"/><path d="M507 138c-34 8-38 74-8 84"/></g><g stroke="#ffd23f" stroke-width="6" fill="none" stroke-linecap="round"><path d="M92 268C170 330 300 330 392 262" stroke-dasharray="15 13"/><path d="M420 92L520 160"/></g><path d="M410 248l-26 2 12 22zM532 168l-24-2 11-17z" fill="#ffd23f"/><g stroke-width="3"><g fill="#e6303c" stroke="#fff"><circle cx="78" cy="256" r="17"/><circle cx="404" cy="82" r="17"/><circle cx="150" cy="70" r="17"/></g><g fill="#2456d6" stroke="#fff"><circle cx="470" cy="214" r="17"/><circle cx="548" cy="120" r="17"/><circle cx="222" cy="300" r="17"/></g></g>';
}
/* ---------- Actualizaciones ---------- */
const VERSION = '1.3', WEB = 'https://serranus86.github.io/EDITOR-TACTICO/', PCFILE = 'https://github.com/serranus86/EDITOR-TACTICO/releases/latest/download/Editor-tactico-PC.html';
function updates() {
  let used = false, hint; for (const e of ['pointerdown', 'keydown', 'drop']) addEventListener(e, () => { used = true; }, { capture: true, once: true });
  const offer = f => { if (!$('bUpd').hidden) return; $('bUpd').hidden = false; $('bUpd').onclick = f; hint = () => toast('Hay una versión nueva del editor.', ['Actualizar', f], 15000); hint(); };
  if (location.protocol === 'file:') { // archivo HTML del ordenador: no puede cambiarse solo, así que ofrece descargar el nuevo
    const n = v => v.split('.').reduce((a, x) => a * 1000 + +x, 0); fetch(WEB + 'version.json', { cache: 'no-store' }).then(r => r.json()).then(r => { if (/^\d+\.\d+$/.test(r.v) && n(r.v) > n(VERSION)) offer(() => { h('a', { href: PCFILE }).click(); toast('Se está descargando la versión nueva. Úsala en lugar de este archivo. Para pasar tus clips, guarda antes el proyecto y ábrelo en ella.', null, 12000); }); }).catch(() => {}); return;
  }
  const sw = navigator.serviceWorker; if (!sw || window.claude || window.AndroidHost || location.protocol !== 'https:' && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  const had = !!sw.controller; let done = false; const go = async () => { if (live) return toast('Termina el directo antes de actualizar.'); closeScene(); await flushSave(); location.reload(); };
  // Recién abierta se actualiza sola; si ya se está usando, avisa para no cortar el trabajo
  sw.addEventListener('controllerchange', () => { if (!had || done) return; done = true; used || live ? offer(go) : go(); });
  sw.register('sw.js', { updateViaCache: 'none' }).then(r => { let last = Date.now(); const look = () => { if (doc.hidden || Date.now() - last < 6e5) return; last = Date.now(); r.update().catch(() => {}); }; doc.addEventListener('visibilitychange', look); addEventListener('online', look); setInterval(look, 18e5); }).catch(() => {});
}
async function load(s) { vid.pause(); clip = scene = null; bd = null; S = s; urls.forEach(u => URL.revokeObjectURL(u)); urls.clear(); for (const v of S.videos) if (!blobs.has(v.id)) { const b = await DB.get('blobs', v.id).catch(() => null); if (b) blobs.set(v.id, b); } theme(); await openVideo(S.videos[0]?.id); }
(async () => {
  theme(); ui(); tick(); let s; try { s = await DB.get('kv', 'state'); } catch {} if (s?.v === 1) { const F = fresh(); await load({ ...F, ...s, cfg: { ...F.cfg, ...s.cfg }, exp: { ...F.exp, ...s.exp } }); }
  try { const r = await DB.get('kv', 'rec'), parts = r && await DB.all('rec'); if (parts?.length && !live) { if (await confirmBox('Hay una grabación sin terminar', 'La app se cerró durante un directo. Puedes recuperar lo grabado y sus clips.', 'Recuperar')) await finishRec(r.id, new Blob(parts, { type: r.type })); else { S.clips = S.clips.filter(c => c.vid !== r.id); await DB.clear('rec'); await DB.del('kv', 'rec'); save(); ui(); } } } catch {}
  updates();
})();
window.__app = { VERSION, get S() { return S; }, build, get clip() { return clip; } };
}

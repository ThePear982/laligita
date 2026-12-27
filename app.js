const KEY = 'liga_fcmobile_v2';
const DEF = { name: 'Mi Liga FC Mobile', ida: true, clas: 4, players: [], matches: [], jornadas: 0 };
const COLORS = ['#ef4444','#f59e0b','#22c55e','#3b82f6','#a855f7','#ec4899','#14b8a6','#f97316','#84cc16','#6366f1'];

let S = structuredClone(DEF);
let J = 1; // jornada actual

const $ = id => document.getElementById(id);
const uid = () => Math.random().toString(36).slice(2, 10);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const played = m => m.hg != null && m.ag != null;
const pOf = id => S.players.find(p => p.id === id);
const nameOf = id => pOf(id)?.name ?? '?';
const totalJ = () => Math.max(S.jornadas, ...S.matches.map(m => m.j), 0);
const fname = (what, ext) => `${(S.name || 'liga').replace(/[^\w-]+/g, '_')}_${what}_${new Date().toISOString().slice(0, 10)}.${ext}`;

/* ---------- Guardado ---------- */
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function load() { try { const d = localStorage.getItem(KEY); if (d) S = { ...DEF, ...JSON.parse(d) }; } catch (e) {} }
function touch() { save(); renderAll(); }
function renderAll() {
  $('h').textContent = S.name || 'Liga';
  renderPlayers(); renderJornada(); renderTable(); renderStats();
}

/* ---------- Pestañas ---------- */
function tab(v) {
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('on', b.dataset.tab === v));
  document.querySelectorAll('.view').forEach(s => s.classList.toggle('hidden', s.dataset.view !== v));
}

/* ---------- Jugadores ---------- */
function addPlayer() {
  const n = $('pn').value.trim(), t = $('pt').value.trim();
  if (!n) return alert('Escribe un nombre');
  if (S.players.some(p => p.name.toLowerCase() === n.toLowerCase())) return alert('Ese jugador ya existe');
  S.players.push({ id: uid(), name: n, team: t, color: COLORS[S.players.length % COLORS.length] });
  $('pn').value = ''; $('pt').value = '';
  touch();
}
function delPlayer(id) {
  if (!confirm('¿Eliminar jugador? También se borrarán sus partidos.')) return;
  S.players = S.players.filter(p => p.id !== id);
  S.matches = S.matches.filter(m => m.h !== id && m.a !== id);
  touch();
}
function renderPlayers() {
  $('plist').innerHTML = S.players.length
    ? S.players.map(p => `
      <div class="player">
        <span class="dot" style="background:${p.color}"></span>
        <div class="pinfo"><b>${esc(p.name)}</b><small>${esc(p.team) || 'Sin equipo'}</small></div>
        <button class="icon" data-del="${p.id}" title="Eliminar">✕</button>
      </div>`).join('')
    : '<p class="muted">Todavía no hay jugadores.</p>';
  $('plist').querySelectorAll('[data-del]').forEach(b => b.onclick = () => delPlayer(b.dataset.del));
  $('cnt2').textContent = S.players.length;
  $('tname').value = S.name;
  $('ida').checked = !!S.ida;
  $('clas').value = S.clas;
}

/* ---------- Fixture (método del círculo) ---------- */
function genFixture() {
  if (S.players.length < 2) return alert('Necesitas al menos 2 jugadores');
  if (S.matches.length && !confirm('Esto reemplaza todos los partidos y resultados. ¿Continuar?')) return;
  let list = S.players.map(p => p.id);
  if (list.length % 2) list.push(null);
  const m = list.length, R = m - 1, base = [];
  for (let r = 0; r < R; r++) {
    for (let i = 0; i < m / 2; i++) {
      let a = list[i], b = list[m - 1 - i];
      if (a && b) { if (i === 0 && r % 2) [a, b] = [b, a]; base.push({ j: r + 1, h: a, a: b }); }
    }
    const last = list.pop();
    list.splice(1, 0, last);
  }
  let all = base.map(x => ({ id: uid(), j: x.j, h: x.h, a: x.a, hg: null, ag: null }));
  if (S.ida) all = all.concat(base.map(x => ({ id: uid(), j: x.j + R, h: x.a, a: x.h, hg: null, ag: null })));
  S.matches = all;
  S.jornadas = S.ida ? 2 * R : R;
  J = 1;
  touch();
  tab('jor');
}

/* ---------- Jornadas ---------- */
function addJornada() {
  S.jornadas = totalJ() + 1;
  J = S.jornadas;
  touch();
}
function delJornada() {
  const T = totalJ();
  if (!T) return;
  if (!confirm(`¿Borrar la jornada ${J} y sus partidos? Las siguientes se renumeran.`)) return;
  S.matches = S.matches.filter(m => m.j !== J).map(m => m.j > J ? { ...m, j: m.j - 1 } : m);
  S.jornadas = T - 1;
  J = Math.min(J, Math.max(S.jornadas, 1));
  touch();
}
function addMatch() {
  const h = $('mh').value, a = $('ma').value;
  if (!h || !a || h === a) return alert('Elige dos jugadores distintos');
  const ms = S.matches.filter(m => m.j === J);
  if (ms.some(m => [m.h, m.a].includes(h) || [m.h, m.a].includes(a)))
    return alert('Uno de esos jugadores ya tiene partido en esta jornada');
  S.matches.push({ id: uid(), j: J, h, a, hg: null, ag: null });
  touch();
}
function renderChips() {
  const T = totalJ();
  $('chips').innerHTML = Array.from({ length: T }, (_, i) => {
    const ms = S.matches.filter(m => m.j === i + 1), done = ms.filter(played).length;
    const st = !ms.length ? '' : done === ms.length ? 'done' : done ? 'part' : '';
    return `<button class="chip ${st} ${i + 1 === J ? 'cur' : ''}" data-j="${i + 1}">${i + 1}</button>`;
  }).join('') || '<span class="muted">Sin jornadas todavía. Genera el fixture o agrega una.</span>';
}
function renderProg() {
  const ms = S.matches.filter(m => m.j === J), done = ms.filter(played).length;
  $('jprog').style.width = ms.length ? (done / ms.length * 100) + '%' : '0%';
  $('jtxt').textContent = ms.length ? `${done} de ${ms.length} partidos jugados` : 'Sin partidos en esta jornada';
}
function renderJornada() {
  const T = totalJ();
  J = Math.min(Math.max(J, 1), Math.max(T, 1));
  $('jsel').innerHTML = T
    ? Array.from({ length: T }, (_, i) => `<option value="${i + 1}">Jornada ${i + 1} de ${T}</option>`).join('')
    : '<option>Sin jornadas</option>';
  $('jsel').value = J;
  renderChips(); renderProg();
  const ms = S.matches.filter(m => m.j === J);
  $('jmatches').innerHTML = ms.map(m => `
    <div class="match">
      <span class="team h">${esc(nameOf(m.h))}</span>
      <div class="score">
        <input type="number" min="0" inputmode="numeric" data-id="${m.id}" data-s="hg" value="${m.hg ?? ''}">
        <span class="vs">-</span>
        <input type="number" min="0" inputmode="numeric" data-id="${m.id}" data-s="ag" value="${m.ag ?? ''}">
      </div>
      <span class="team a">${esc(nameOf(m.a))}</span>
      <button class="icon" data-rm="${m.id}" title="Quitar partido">✕</button>
    </div>`).join('') || '<p class="muted">No hay partidos en esta jornada. Agrega uno abajo o genera el fixture.</p>';
  const opts = S.players.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
  $('mh').innerHTML = opts; $('ma').innerHTML = opts;
  if (S.players.length > 1) $('ma').selectedIndex = 1;
}

/* ---------- Tabla ---------- */
function standings() {
  const T = {};
  S.players.forEach(p => T[p.id] = { p, pj: 0, g: 0, e: 0, pp: 0, gf: 0, gc: 0, pts: 0, form: [] });
  S.matches.filter(played).sort((a, b) => a.j - b.j).forEach(m => {
    const H = T[m.h], A = T[m.a];
    if (!H || !A) return;
    H.pj++; A.pj++; H.gf += m.hg; H.gc += m.ag; A.gf += m.ag; A.gc += m.hg;
    if (m.hg > m.ag)      { H.g++; H.pts += 3; A.pp++; H.form.push('W'); A.form.push('L'); }
    else if (m.hg < m.ag) { A.g++; A.pts += 3; H.pp++; H.form.push('L'); A.form.push('W'); }
    else                  { H.e++; A.e++; H.pts++; A.pts++; H.form.push('D'); A.form.push('D'); }
  });
  return Object.values(T).map(x => ({ ...x, dg: x.gf - x.gc }))
    .sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf || a.p.name.localeCompare(b.p.name));
}
function renderTable() {
  const rows = standings(), N = rows.length, clas = S.clas || 0;
  if (!N) { $('tabla').innerHTML = '<p class="muted">Agrega jugadores para ver la tabla.</p>'; return; }
  const body = rows.map((r, i) => {
    let c = 'transparent';
    if (i === 0) c = '#3b82f6';
    else if (i < clas) c = '#22c55e';
    else if (N > 4 && i >= N - 2) c = '#ef4444';
    const form = r.form.slice(-5).map(f => `<span class="${f}">${f === 'W' ? 'G' : f === 'D' ? 'E' : 'P'}</span>`).join('');
    return `<tr class="z" style="--c:${c}">
      <td>${i + 1}</td>
      <td class="name"><div class="pn"><span class="dot" style="background:${r.p.color}"></span><div><b>${esc(r.p.name)}</b><div class="muted">${esc(r.p.team)}</div></div></div></td>
      <td>${r.pj}</td><td>${r.g}</td><td>${r.e}</td><td>${r.pp}</td>
      <td>${r.gf}</td><td>${r.gc}</td><td>${r.dg > 0 ? '+' : ''}${r.dg}</td>
      <td class="pts">${r.pts}</td><td class="form">${form}</td></tr>`;
  }).join('');
  $('tabla').innerHTML = `<table>
    <thead><tr><th>#</th><th class="name">Jugador</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>GF</th><th>GC</th><th>DG</th><th>Pts</th><th>Últimos 5</th></tr></thead>
    <tbody>${body}</tbody></table>`;
}
function exportCsv() {
  const head = ['Pos','Jugador','Equipo','PJ','G','E','P','GF','GC','DG','Pts'];
  const lines = [head.join(','), ...standings().map((r, i) =>
    [i + 1, r.p.name, r.p.team, r.pj, r.g, r.e, r.pp, r.gf, r.gc, r.dg, r.pts]
      .map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))];
  download(new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv' }), fname('tabla', 'csv'));
}

/* ---------- Estadísticas ---------- */
function renderStats() {
  const P = S.matches.filter(played);
  const goals = P.reduce((s, m) => s + m.hg + m.ag, 0);
  const rows = standings(), lead = rows[0];
  const withGames = rows.filter(r => r.pj);
  const att = [...withGames].sort((a, b) => b.gf - a.gf)[0];
  const def = [...withGames].sort((a, b) => a.gc - b.gc)[0];
  const big = [...P].sort((a, b) => (b.hg + b.ag) - (a.hg + a.ag))[0];
  const sc = {};
  S.matches.forEach(m => (m.goals || []).forEach(g => {
    const k = `${(g.who || '?').trim() || '?'} (${pOf(g.pid)?.name ?? '?'})`;
    sc[k] = (sc[k] || 0) + 1;
  }));
  const top = Object.entries(sc).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} (${v})`).join(', ') || '—';
  const cards = [
    ['Partidos jugados', `${P.length} / ${S.matches.length}`],
    ['Goles totales', goals],
    ['Promedio por partido', P.length ? (goals / P.length).toFixed(2) : '0'],
    ['Líder', lead && lead.pj ? lead.p.name : '—'],
    ['Mejor ataque', att && att.pj ? `${att.p.name} (${att.gf} GF)` : '—'],
    ['Mejor defensa', def && def.pj ? `${def.p.name} (${def.gc} GC)` : '—'],
    ['Partido con más goles', big ? `${nameOf(big.h)} ${big.hg}-${big.ag} ${nameOf(big.a)}` : '—'],
    ['Jornadas', totalJ()],
    ['Goleadores', top],
  ];
  $('stats').innerHTML = cards.map(([k, v]) => `<div class="stat"><small>${k}</small><b>${esc(v)}</b></div>`).join('');
}

/* ---------- Archivos ---------- */
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- Eventos ---------- */
$('add').onclick = addPlayer;
$('pn').onkeydown = e => { if (e.key === 'Enter') addPlayer(); };
$('gen').onclick = genFixture;
$('tname').oninput = () => { S.name = $('tname').value; save(); $('h').textContent = S.name || 'Liga'; };
$('ida').onchange = () => {
  S.ida = $('ida').checked; save();
  if (S.matches.length) alert('Pulsa "Generar fixture" para aplicar el cambio de ida y vuelta.');
};
$('clas').onchange = () => { S.clas = +$('clas').value; touch(); };

$('jadd').onclick = addJornada;
$('jdel').onclick = delJornada;
$('jprev').onclick = () => { J = Math.max(1, J - 1); renderJornada(); };
$('jnext').onclick = () => { J = Math.min(Math.max(totalJ(), 1), J + 1); renderJornada(); };
$('jsel').onchange = e => { J = +e.target.value; renderJornada(); };
$('chips').onclick = e => { const b = e.target.closest('[data-j]'); if (b) { J = +b.dataset.j; renderJornada(); } };
$('madd').onclick = addMatch;

$('jmatches').addEventListener('input', e => {
  const t = e.target; if (!t.dataset.id) return;
  const m = S.matches.find(x => x.id === t.dataset.id); if (!m) return;
  const v = parseInt(t.value, 10);
  m[t.dataset.s] = isNaN(v) ? null : Math.max(0, v);
  save(); renderChips(); renderProg(); renderTable(); renderStats();
});
$('jmatches').addEventListener('click', e => {
  const b = e.target.closest('[data-rm]'); if (!b) return;
  S.matches = S.matches.filter(m => m.id !== b.dataset.rm); touch();
});

$('bSave').onclick = () => download(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' }), fname('liga', 'json'));
$('bCsv').onclick = exportCsv;
$('bLoad').onclick = () => $('file').click();
$('file').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!Array.isArray(d.players) || !Array.isArray(d.matches)) throw new Error();
      S = { ...DEF, ...d }; J = 1; touch();
      alert('Liga cargada ✔');
    } catch (_) { alert('Ese archivo no es una liga válida'); }
  };
  r.readAsText(f);
  e.target.value = '';
};
$('bReset').onclick = () => {
  if (!confirm('¿Borrar toda la liga? Guarda el archivo antes si la quieres conservar.')) return;
  S = structuredClone(DEF); J = 1; touch();
};

document.querySelectorAll('.tab').forEach(b => b.onclick = () => tab(b.dataset.tab));

load();
renderAll();
tab('jug');

/* ---------- Leer captura (OCR con Tesseract.js) ---------- */
let OCR = { goals: [] };
const cleanTxt = s => s.replace(/[^\p{L}\p{N}\s_.\-]/gu, ' ').replace(/\s+/g, ' ').trim();

function openOcr() {
  const opts = S.players.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
  $('ocrH').innerHTML = opts; $('ocrA').innerHTML = opts;
  if (S.players.length > 1) $('ocrA').selectedIndex = 1;
  $('ocrPanel').classList.remove('hidden');
  $('ocrStatus').textContent = 'Sube la captura del marcador. La primera vez puede tardar más porque descarga el lector.';
}

// Busca goles: "Nombre 39'" (local) o "22' Nombre" (visitante)
// Quita restos del ícono del balón que el lector confunde con texto (ej: "m0 Matheus" -> "Matheus")
function limpiarNombre(s) {
  const t = s.split(' ').filter(Boolean);
  while (t.length > 1 && t[0].length <= 3 && /\d/.test(t[0])) t.shift();
  while (t.length > 1 && t[0].length === 1) t.shift();
  return t.join(' ');
}

function parseGoals(text) {
  const goals = [];
  text.split('\n').map(l => l.trim()).filter(Boolean).forEach(t => {
    const m = t.match(/(\d{1,3})\s*['’`´]/);
    if (!m) return;
    const before = limpiarNombre(cleanTxt(t.slice(0, m.index)));
    const after = limpiarNombre(cleanTxt(t.slice(m.index + m[0].length)));
    if (before.length > 2) goals.push({ min: +m[1], side: 'h', who: before });
    else if (after.length > 2) goals.push({ min: +m[1], side: 'a', who: after });
    else goals.push({ min: +m[1], side: 'h', who: '' });
  });
  return goals.sort((a, b) => a.min - b.min);
}

function syncOcrScore() {
  $('ocrHg').value = OCR.goals.filter(g => g.side === 'h').length;
  $('ocrAg').value = OCR.goals.filter(g => g.side === 'a').length;
}

function renderOcrGoals() {
  $('ocrGoals').innerHTML = OCR.goals.map((g, i) => `
    <div class="goalrow">
      <input type="number" min="0" max="130" value="${g.min}" data-i="${i}" data-k="min" aria-label="Minuto">
      <select data-i="${i}" data-k="side">
        <option value="h" ${g.side === 'h' ? 'selected' : ''}>Local</option>
        <option value="a" ${g.side === 'a' ? 'selected' : ''}>Visitante</option>
      </select>
      <input data-i="${i}" data-k="who" value="${esc(g.who)}" placeholder="Goleador">
      <button class="icon" data-gdel="${i}" title="Quitar">✕</button>
    </div>`).join('') || '<p class="muted">No se detectaron goles. Agrégalos con "+ Gol".</p>';
}

// Mejora la captura: la agranda, la pasa a blanco y negro y la invierte si el fondo es oscuro
function prepararImagen(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(2, 2000 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const d = ctx.getImageData(0, 0, c.width, c.height), p = d.data;
      let suma = 0;
      for (let i = 0; i < p.length; i += 4) suma += 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
      const oscuro = suma / (p.length / 4) < 128;
      for (let i = 0; i < p.length; i += 4) {
        let g = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
        if (oscuro) g = 255 - g;
        const v = g > 140 ? 255 : 0;
        p[i] = p[i + 1] = p[i + 2] = v;
      }
      ctx.putImageData(d, 0, 0);
      URL.revokeObjectURL(url);
      c.toBlob(b => res(b), 'image/png');
    };
    img.onerror = () => rej(new Error('No se pudo abrir la imagen'));
    img.src = url;
  });
}

$('ocrFile').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  if (!window.Tesseract) return alert('No se cargó el lector de texto. Revisa tu conexión a internet y recarga la página.');
  $('ocrStatus').textContent = 'Leyendo captura… esto puede tardar unos segundos.';
  try {
    const img = await prepararImagen(f);
    const worker = await Tesseract.createWorker('eng');
    await worker.setParameters({ tessedit_pageseg_mode: '11' }); // texto disperso: ideal para marcadores
    const { data } = await worker.recognize(img);
    await worker.terminate();
    const text = data.text || '';
    // Si encuentra los gamertags de dos jugadores, los pone como Local (el de arriba a la izquierda) y Visitante
    const found = S.players
      .map(p => ({ p, i: text.toLowerCase().indexOf(p.name.toLowerCase()) }))
      .filter(x => x.i >= 0).sort((a, b) => a.i - b.i);
    if (found.length >= 2) { $('ocrH').value = found[0].p.id; $('ocrA').value = found[1].p.id; }
    OCR.goals = parseGoals(text);
    syncOcrScore();
    renderOcrGoals();
    $('ocrStatus').textContent = `Listo: detecté ${OCR.goals.length} gol(es). Revisa los datos antes de guardar.`;
  } catch (err) {
    $('ocrStatus').textContent = 'No pude leer la captura. Prueba con una imagen más clara o escribe los datos a mano.';
  }
  e.target.value = '';
};

$('ocrGoals').addEventListener('input', e => {
  const t = e.target; if (t.dataset.i === undefined) return;
  const g = OCR.goals[+t.dataset.i]; if (!g) return;
  g[t.dataset.k] = t.dataset.k === 'min' ? (+t.value || 0) : t.value;
  if (t.dataset.k === 'side') syncOcrScore();
});
$('ocrGoals').addEventListener('click', e => {
  const b = e.target.closest('[data-gdel]'); if (!b) return;
  OCR.goals.splice(+b.dataset.gdel, 1);
  renderOcrGoals(); syncOcrScore();
});
$('ocrAddGoal').onclick = () => { OCR.goals.push({ min: 0, side: 'h', who: '' }); renderOcrGoals(); syncOcrScore(); };
$('ocrOpen').onclick = openOcr;
$('ocrClose').onclick = () => { $('ocrPanel').classList.add('hidden'); OCR.goals = []; };

function applyOcr() {
  const h = $('ocrH').value, a = $('ocrA').value;
  if (!h || !a || h === a) return alert('Elige dos jugadores distintos');
  const hg = Math.max(0, +$('ocrHg').value || 0), ag = Math.max(0, +$('ocrAg').value || 0);
  let m = S.matches.find(x => x.j === J && ((x.h === h && x.a === a) || (x.h === a && x.a === h)));
  if (!m) { m = { id: uid(), j: J, h, a, hg: null, ag: null, goals: [] }; S.matches.push(m); }
  const flip = m.h !== h;
  m.hg = flip ? ag : hg;
  m.ag = flip ? hg : ag;
  m.goals = OCR.goals.map(g => ({ min: g.min, pid: g.side === 'h' ? h : a, who: g.who }));
  OCR.goals = [];
  $('ocrPanel').classList.add('hidden');
  touch();
  alert(`Resultado guardado: ${nameOf(h)} ${hg}-${ag} ${nameOf(a)}`);
}
$('ocrApply').onclick = applyOcr;

/* ---------- Lectura con IA (Gemini, clave propia del usuario) ---------- */
const GEM_MODEL = 'gemini-4-hydrogen'; // si Google cambia el modelo, solo edita esta línea
let ocrArchivo = null;

$('gemKey').value = localStorage.getItem('gemKey') || '';
$('gemKey').oninput = e => localStorage.setItem('gemKey', e.target.value.trim());

$('ocrFile').addEventListener('change', e => {
  const f = e.target.files[0];
  if (f) { ocrArchivo = f; $('ocrPrev').src = URL.createObjectURL(f); $('ocrPrev').classList.remove('hidden'); }
});

const aBase64 = f => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(r.result.split(',')[1]);
  r.onerror = rej;
  r.readAsDataURL(f);
});

async function leerConIA() {
  const key = $('gemKey').value.trim();
  if (!key) return alert('Pega tu clave de Gemini primero. Se consigue gratis en aistudio.google.com');
  if (!ocrArchivo) return alert('Primero elige la captura del partido');
  $('ocrStatus').textContent = 'Leyendo con IA… espera unos segundos.';
  const nombres = S.players.map(p => p.name).join(', ') || 'ninguno';
  const prompt = `Esta es una captura de un partido de EA FC Mobile. Responde SOLO con JSON válido, sin texto extra, con esta forma:
{"local":"nombre del equipo de la izquierda arriba","visitante":"nombre del equipo de la derecha arriba","goles_local":0,"goles_visitante":0,"goles":[{"minuto":39,"lado":"local o visitante","goleador":"nombre exacto como aparece"}]}
Incluye todos los goles de la lista de goleadores. Usa "local" para los goles de la columna izquierda y "visitante" para los de la derecha. Gamertags conocidos de la liga: ${nombres}.`;
  const body = {
    contents: [{ parts: [
      { text: prompt },
      { inline_data: { mime_type: ocrArchivo.type || 'image/png', data: await aBase64(ocrArchivo) } }
    ] }],
    generationConfig: { responseMimeType: 'application/json' }
  };
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEM_MODEL}:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    if (!r.ok) throw new Error('error ' + r.status);
    const j = await r.json();
    const txt = j.candidates[0].content.parts.map(p => p.text || '').join('');
    aplicarDatosIA(JSON.parse(txt.replace(/```json|```/g, '').trim()));
  } catch (err) {
    $('ocrStatus').textContent = `La IA no respondió bien (${err.message}). Revisa la clave o carga los datos a mano.`;
  }
}

function aplicarDatosIA(d) {
  const buscar = n => S.players.find(p => p.name.toLowerCase() === String(n || '').toLowerCase().trim());
  const h = buscar(d.local), a = buscar(d.visitante);
  if (h) $('ocrH').value = h.id;
  if (a) $('ocrA').value = a.id;
  OCR.goals = (d.goles || []).map(g => ({
    min: +g.minuto || 0,
    side: /visit/i.test(g.lado) ? 'a' : 'h',
    who: String(g.goleador || '')
  }));
  $('ocrHg').value = d.goles_local ?? 0;
  $('ocrAg').value = d.goles_visitante ?? 0;
  renderOcrGoals();
  const n = validarOcr();
  $('ocrStatus').textContent = n
    ? 'La IA leyó la captura, pero hay avisos. Revísalos antes de guardar.'
    : 'Listo. Todo cuadra. Revisa una vez más y guarda.';
}

// Revisa coherencia: marcador vs goles, minutos y duplicados. Devuelve cuántos avisos hay.
function validarOcr() {
  const avisos = [];
  const hg = +$('ocrHg').value || 0, ag = +$('ocrAg').value || 0;
  const cH = OCR.goals.filter(g => g.side === 'h').length, cA = OCR.goals.filter(g => g.side === 'a').length;
  if (!$('ocrH').value || !$('ocrA').value || $('ocrH').value === $('ocrA').value) avisos.push('Elige bien el equipo Local y el Visitante.');
  if (cH !== hg) avisos.push(`Local: el marcador dice ${hg} pero hay ${cH} gol(es) en la lista.`);
  if (cA !== ag) avisos.push(`Visitante: el marcador dice ${ag} pero hay ${cA} gol(es) en la lista.`);
  const vistos = new Set();
  OCR.goals.forEach((g, i) => {
    if (!(g.min >= 1 && g.min <= 120)) avisos.push(`Gol ${i + 1}: minuto ${g.min} fuera de rango.`);
    if (!g.who.trim()) avisos.push(`Gol ${i + 1}: falta el nombre del goleador.`);
    const k = `${g.side}|${g.min}|${g.who.toLowerCase()}`;
    if (vistos.has(k)) avisos.push(`Gol ${i + 1}: parece repetido (mismo minuto, lado y nombre).`);
    vistos.add(k);
  });
  $('ocrWarn').innerHTML = avisos.length
    ? avisos.map(a => `<div class="warn">⚠ ${esc(a)}</div>`).join('')
    : '<div class="ok">✔ Todo cuadra con el marcador.</div>';
  return avisos.length;
}

$('ocrAI').onclick = leerConIA;
['ocrHg', 'ocrAg', 'ocrH', 'ocrA'].forEach(id => $(id).addEventListener('input', validarOcr));
$('ocrGoals').addEventListener('input', validarOcr);
$('ocrGoals').addEventListener('click', () => setTimeout(validarOcr, 0));
$('ocrAddGoal').addEventListener('click', () => setTimeout(validarOcr, 0));

// Antes de guardar, avisa si hay problemas
$('ocrApply').onclick = () => {
  const n = validarOcr();
  if (n && !confirm(`Hay ${n} aviso(s) en la lectura. ¿Guardar igual?`)) return;
  applyOcr();
};

/* ---------- Balón de Oro (máximo goleador) ---------- */
function rankingGoleadores() {
  const mapa = {};
  S.matches.forEach(m => (m.goals || []).forEach(g => {
    const who = (g.who || '?').trim() || '?';
    const nombre = `${who} (${pOf(g.pid)?.name ?? '?'})`;
    const k = `${g.pid}|${who.toLowerCase()}`;
    if (!mapa[k]) mapa[k] = { nombre, goles: 0, partidos: new Set() };
    mapa[k].goles++;
    mapa[k].partidos.add(m.id);
  }));
  return Object.values(mapa)
    .map(x => ({ nombre: x.nombre, goles: x.goles, partidos: x.partidos.size }))
    .sort((a, b) => b.goles - a.goles || a.nombre.localeCompare(b.nombre));
}

function renderBalon() {
  const r = rankingGoleadores();
  if (!r.length) {
    $('balon').innerHTML = '<p class="muted">Aún no hay goles registrados. Carga resultados con goleadores para ver al Balón de Oro.</p>';
    return;
  }
  const max = r[0].goles;
  const lideres = r.filter(x => x.goles === max);
  const corona = lideres.map(x => esc(x.nombre)).join(' y ');
  $('balon').innerHTML = `
    <p class="muted">Cuenta los goles de cada jugador según de quién es: Papin de Pepito y Papin de Juan son distintos.</p>
    <div class="oro">
      <div class="trofeo">🏆</div>
      <small class="muted">${lideres.length > 1 ? 'Empate en el liderato' : 'Máximo goleador'}</small>
      <h2 class="corona">${corona}</h2>
      <b class="goles-oro">${max} gol${max === 1 ? '' : 'es'}</b>
    </div>
    <h3>Top 10 goleadores</h3>
    ${r.slice(0, 10).map((x, i) => `
      <div class="rrow">
        <span class="pos">${i + 1}</span>
        <div><b>${esc(x.nombre)}</b><div class="bar"><i style="width:${x.goles / max * 100}%"></i></div></div>
        <span class="gc">${x.goles}</span>
        <small class="muted">${x.partidos} partido${x.partidos === 1 ? '' : 's'}</small>
      </div>`).join('')}`;
}

// Se actualiza cada vez que cambian los datos
const _renderAllBase = renderAll;
renderAll = function () { _renderAllBase(); renderBalon(); };
renderBalon();

/* ---------- Jugadores de prueba (para probar sin datos reales) ---------- */
const NOMBRES_PRUEBA = ['Pepito','Juan','Carlos','Luis','Mateo','Diego','Andrés','Sofía','Lucía','Camila','Gabriel','Valentina','Tomás','Emilio','Renata','Bruno'];
const EQUIPOS_PRUEBA = ['Barcelona','Real Madrid','PSG','Man City','Bayern','Inter','Arsenal','Liverpool'];

function jugadoresPrueba(n = 8) {
  const libres = NOMBRES_PRUEBA.filter(x => !S.players.some(p => p.name.toLowerCase() === x.toLowerCase()));
  const cant = Math.min(n, libres.length);
  for (let i = 0; i < cant; i++) {
    const nombre = libres.splice(Math.floor(Math.random() * libres.length), 1)[0];
    S.players.push({
      id: uid(),
      name: nombre,
      team: EQUIPOS_PRUEBA[Math.floor(Math.random() * EQUIPOS_PRUEBA.length)],
      color: COLORS[S.players.length % COLORS.length]
    });
  }
  if (cant < n) alert(`Solo se agregaron ${cant}: ya usaste los nombres de prueba disponibles.`);
  touch();
}
$('pruebas').onclick = () => jugadoresPrueba(8);

/* ---------- Resultados de prueba (solo partidos pendientes) ---------- */
const GOLEADORES_PRUEBA = ['Messi','Papin','Owen','Vinicius','Haaland','Kane','Mbappé','Lewandowski','Salah','Rodrygo'];

function resultadosPrueba() {
  const pend = S.matches.filter(m => !played(m));
  if (!pend.length) return alert('No hay partidos pendientes para llenar.');
  const r = n => Math.floor(Math.random() * (n + 1)); // entero de 0 a n
  pend.forEach(m => {
    m.hg = r(4);
    m.ag = r(4);
    const goles = [];
    for (let i = 0; i < m.hg; i++) goles.push({ min: 1 + r(89), pid: m.h, who: GOLEADORES_PRUEBA[r(GOLEADORES_PRUEBA.length - 1)] });
    for (let i = 0; i < m.ag; i++) goles.push({ min: 1 + r(89), pid: m.a, who: GOLEADORES_PRUEBA[r(GOLEADORES_PRUEBA.length - 1)] });
    m.goals = goles.sort((a, b) => a.min - b.min);
  });
  touch();
}
$('rand').onclick = resultadosPrueba;

/* ---------- Eliminatorias (formato Champions 25/26) ---------- */
const NOMBRE_RONDA = { 2: 'Final', 4: 'Semifinales', 8: 'Cuartos', 16: 'Octavos' };

function construirElim() {
  if (S.players.length < 2) return alert('Agrega jugadores primero');
  if (!S.matches.some(played)) return alert('Juega primero la fase de liga para armar la tabla');
  if (S.elim && !confirm('Ya hay eliminatorias. Se reemplazan y se pierden sus resultados. ¿Continuar?')) return;
  const seeds = standings().map(r => r.p.id);
  let M = Math.min(seeds.length, 24);
  let B = 1; while (B * 2 <= M) B *= 2;
  let ties = M - B, direct = 2 * B - M;
  // Si cae justo en potencia de 2 (16, 32...), no habría repechaje: se reparte como la Champions (directos, repechaje y eliminados)
  if (ties === 0 && M >= 16) { B = B / 2; ties = B / 2; direct = B / 2; M = direct + 2 * ties; }
  S.elim = { seeds: seeds.slice(0, M), B, ties, direct, res: {} };
  touch();
  tab('elim');
}

// Devuelve las rondas: [repechaje?, octavos/cuartos/..., final]
function estructuraElim() {
  const E = S.elim, rondas = [];
  if (E.ties) {
    const pt = E.seeds.slice(E.direct), r0 = [];
    for (let i = 0; i < E.ties; i++) {
      r0.push({ id: `R${i}`, a: { id: pt[i] }, b: { id: pt[pt.length - 1 - i] }, ronda: 'Repechaje', legs: true });
    }
    rondas.push(r0);
  }
  let cur = [
    ...E.seeds.slice(0, E.direct).map(id => ({ id })),
    ...Array.from({ length: E.ties }, (_, i) => ({ mid: `R${i}` }))
  ];
  let primera = true;
  while (cur.length > 1) {
    const n = cur.length, ms = [];
    for (let i = 0; i < n / 2; i++) {
      const [x, y] = primera ? [cur[i], cur[n - 1 - i]] : [cur[2 * i], cur[2 * i + 1]];
      ms.push({ id: `M${n}-${i}`, a: x, b: y, ronda: NOMBRE_RONDA[n] || `Ronda ${n}`, legs: n > 2 });
    }
    rondas.push(ms);
    cur = ms.map(m => ({ mid: m.id }));
    primera = false;
  }
  return rondas;
}

function mapaElim(rondas) {
  const m = {};
  rondas.flat().forEach(x => m[x.id] = x);
  return m;
}

function equipoElim(slot, mapa) { return slot.id ?? ganadorElim(slot.mid, mapa); }

// Ida: local a, visitante b. Vuelta: local b, visitante a. Final: una sola ida.
function ganadorElim(mid, mapa) {
  const m = mapa[mid]; if (!m) return null;
  const a = equipoElim(m.a, mapa), b = equipoElim(m.b, mapa);
  if (!a || !b) return null;
  const r = S.elim.res[mid] || {};
  let ga, gb;
  if (m.legs) {
    const i = r.ida || {}, v = r.vuelta || {};
    if ([i.h, i.a, v.h, v.a].some(x => x == null)) return null;
    ga = i.h + v.a; gb = i.a + v.h;
  } else {
    const i = r.ida || {};
    if (i.h == null || i.a == null) return null;
    ga = i.h; gb = i.a;
  }
  if (ga === gb) return r.pen === 'a' ? a : r.pen === 'b' ? b : null;
  return ga > gb ? a : b;
}

function tarjetaElim(m, mapa) {
  const A = equipoElim(m.a, mapa), B = equipoElim(m.b, mapa), W = ganadorElim(m.id, mapa);
  const r = S.elim.res[m.id] || {};
  const v = (leg, s) => (r[leg] && r[leg][s] != null ? r[leg][s] : '');
  const inp = (leg, s) => `<input type="number" min="0" inputmode="numeric" data-m="${m.id}" data-leg="${leg}" data-s="${s}" value="${v(leg, s)}">`;
  const nom = id => id ? esc(nameOf(id)) : '<i class="muted">Por definir</i>';
  const fila = (x, y, leg) => `<div class="row2"><span class="${x && x === W ? 'win' : ''}">${nom(x)}</span>${inp(leg, 'h')}<span>-</span>${inp(leg, 'a')}<span class="${y && y === W ? 'win' : ''}">${nom(y)}</span></div>`;
  const pen = A && B
    ? `<select data-m="${m.id}" data-pen><option value="">Penales (si empatan): —</option><option value="a" ${r.pen === 'a' ? 'selected' : ''}>${esc(nameOf(A))}</option><option value="b" ${r.pen === 'b' ? 'selected' : ''}>${esc(nameOf(B))}</option></select>`
    : '';
  const cuerpo = m.legs
    ? `<div class="leg">Ida</div>${fila(A, B, 'ida')}<div class="leg">Vuelta</div>${fila(B, A, 'vuelta')}`
    : fila(A, B, 'ida');
  return `<div class="tie">${cuerpo}${pen}</div>`;
}

let TREE = null; // lados y padres del último cuadro dibujado

function marcadorElim(mid, mapa) {
  const m = mapa[mid];
  const a = equipoElim(m.a, mapa), b = equipoElim(m.b, mapa);
  const r = S.elim.res[mid] || {};
  let ga = null, gb = null;
  if (m.legs) {
    const i = r.ida || {}, v = r.vuelta || {};
    if ([i.h, i.a, v.h, v.a].every(x => x != null)) { ga = i.h + v.a; gb = i.a + v.h; }
  } else {
    const i = r.ida || {};
    if (i.h != null && i.a != null) { ga = i.h; gb = i.a; }
  }
  return { a, b, ga, gb, W: ganadorElim(mid, mapa) };
}

// Asigna lado (izquierda/derecha) a cada cruce y el orden de cada ronda
function ladosElim(rondas, mapa) {
  const side = {}, parent = {}, ord = rondas.map(() => []), ronda = {};
  rondas.forEach((ms, r) => ms.forEach(m => {
    ronda[m.id] = r;
    [m.a, m.b].forEach(s => { if (s.mid) parent[s.mid] = m.id; });
  }));
  const asignar = (mid, lado) => {
    side[mid] = lado;
    const m = mapa[mid];
    if (m.a.mid) asignar(m.a.mid, lado === 'C' ? 'L' : lado);
    if (m.b.mid) asignar(m.b.mid, lado === 'C' ? 'R' : lado);
  };
  const post = mid => {
    const m = mapa[mid];
    if (m.a.mid) post(m.a.mid);
    if (m.b.mid) post(m.b.mid);
    ord[ronda[mid]].push(mid);
  };
  const fin = rondas[rondas.length - 1][0].id;
  asignar(fin, 'C');
  post(fin);
  return { side, parent, ord };
}

function arbolElim(rondas, mapa, lados) {
  const R = rondas.length, fin = rondas[R - 1][0];
  const nodo = mid => {
    const x = marcadorElim(mid, mapa);
    const fila = (t, g, gan) => `<div class="trow ${gan ? 'tw' : ''}"><i class="pc" style="background:${t ? (pOf(t)?.color || '#3b82f6') : 'transparent'}"></i><span>${t ? esc(nameOf(t)) : '<i class="muted">Por definir</i>'}</span><b>${g ?? ''}</b></div>`;
    return `<div class="tnode" data-tid="${mid}">${fila(x.a, x.ga, x.W && x.W === x.a)}${fila(x.b, x.gb, x.W && x.W === x.b)}</div>`;
  };
  // Columnas verticales: de los extremos hacia la final, en el centro
  const col = (ids, nombre) => `<div class="tcol"><h5>${esc(nombre)}</h5>${ids.map(nodo).join('')}</div>`;
  let izq = '', der = '';
  for (let r = 0; r < R - 1; r++) {
    const nom = rondas[r][0].ronda;
    izq += col(lados.ord[r].filter(id => lados.side[id] === 'L'), nom);
    der = col(lados.ord[r].filter(id => lados.side[id] === 'R'), nom) + der;
  }
  const centro = `<div class="tcol tcenter"><h5>Final</h5>${nodo(fin.id)}<div class="trophy">🏆</div></div>`;
  // Altura según cruces por lado: así los cruces quedan juntos, como en la referencia
  const porLado = Math.max(...rondas.map(ms => Math.ceil(ms.length / 2)));
  const alto = Math.max(340, porLado * 150);
  return `<div class="tree-wrap"><div class="tree" id="tree" style="height:${alto}px"><svg id="lines"></svg><div class="tcols">${izq}${centro}${der}</div></div></div>`;
}

function dibujarLineas() {
  const tree = $('tree'), svg = $('lines');
  if (!tree || !svg || !TREE) return;
  const base = tree.getBoundingClientRect();
  svg.setAttribute('width', tree.scrollWidth);
  svg.setAttribute('height', tree.scrollHeight);
  let d = '';
  Object.entries(TREE.parent).forEach(([hijo, padre]) => {
    const h = tree.querySelector(`[data-tid="${hijo}"]`), p = tree.querySelector(`[data-tid="${padre}"]`);
    if (!h || !p) return;
    const hr = h.getBoundingClientRect(), pr = p.getBoundingClientRect();
    const izq = TREE.side[hijo] === 'L';
    const x1 = (izq ? hr.right : hr.left) - base.left;
    const x2 = (izq ? pr.left : pr.right) - base.left;
    const y1 = hr.top + hr.height / 2 - base.top;
    const y2 = pr.top + pr.height / 2 - base.top;
    const xm = (x1 + x2) / 2;
    d += `M${x1} ${y1} H${xm} V${y2} H${x2} `;
  });
  svg.innerHTML = `<path d="${d}" fill="none" stroke="#e8f0ff" stroke-width="1.6" stroke-linejoin="miter"/>`;
}
window.addEventListener('resize', dibujarLineas);

function renderElim() {
  const box = $('elim');
  if (!box) return;
  if (!S.elim) {
    box.innerHTML = '<p class="muted">Aún no hay eliminatorias. Juega la fase de liga y pulsa "Generar eliminatorias".</p>';
    return;
  }
  const E = S.elim, rondas = estructuraElim(), mapa = mapaElim(rondas);
  const nombres = ids => ids.map(id => esc(nameOf(id))).join(', ') || '—';
  const final = rondas[rondas.length - 1][0];
  const campeonChampions = ganadorElim(final.id, mapa);
  const campeonLiga = standings()[0]?.p;
  const lados = ladosElim(rondas, mapa);
  TREE = { side: lados.side, parent: lados.parent };
  box.innerHTML = `
    <div class="resumen">
      <p><b>Directos (puestos 1-${E.direct}):</b> ${nombres(E.seeds.slice(0, E.direct))}</p>
      ${E.ties ? `<p><b>Repechaje (puestos ${E.direct + 1}-${E.seeds.length}):</b> ${nombres(E.seeds.slice(E.direct))}</p>` : ''}
      <p><b>Eliminados:</b> ${S.players.length - E.seeds.length} jugador(es)</p>
      <p>🥇 <b>Campeón de liga:</b> ${campeonLiga ? esc(campeonLiga.name) : '—'} &nbsp;·&nbsp; 🏆 <b>Campeón de Champions:</b> ${campeonChampions ? esc(nameOf(campeonChampions)) : 'por definir'}</p>
    </div>
    ${arbolElim(rondas, mapa, lados)}
    <h3 class="sub">Resultados (escribe los marcadores aquí)</h3>
    <div class="bracket">
      ${rondas.map(ms => `<div class="col"><h3>${esc(ms[0].ronda)}</h3>${ms.map(m => tarjetaElim(m, mapa)).join('')}</div>`).join('')}
    </div>`;
  requestAnimationFrame(dibujarLineas);
}

// Llena con marcadores al azar los cruces que ya tienen equipos y aún no tienen resultado
function llenarElimRandom() {
  if (!S.elim) return alert('Primero genera las eliminatorias');
  const rnd = n => Math.floor(Math.random() * (n + 1));
  const rondas = estructuraElim(), mapa = mapaElim(rondas);
  rondas.flat().forEach(m => {
    const A = equipoElim(m.a, mapa), B = equipoElim(m.b, mapa);
    if (!A || !B || S.elim.res[m.id]) return;
    const res = { ida: { h: rnd(3), a: rnd(3) } };
    if (m.legs) res.vuelta = { h: rnd(3), a: rnd(3) };
    S.elim.res[m.id] = res;
    if (!ganadorElim(m.id, mapa)) res.pen = Math.random() < 0.5 ? 'a' : 'b';
  });
  touch();
}

$('elimGen').onclick = construirElim;
$('elimRand').onclick = llenarElimRandom;
$('elimDel').onclick = () => { if (confirm('¿Borrar las eliminatorias y sus resultados?')) { S.elim = null; touch(); } };
$('elim').addEventListener('change', e => {
  const t = e.target;
  if (!t.dataset.m || !S.elim) return;
  const r = S.elim.res[t.dataset.m] || (S.elim.res[t.dataset.m] = {});
  if (t.hasAttribute('data-pen')) {
    r.pen = t.value || null;
  } else {
    const leg = r[t.dataset.leg] || (r[t.dataset.leg] = {});
    const v = parseInt(t.value, 10);
    leg[t.dataset.s] = isNaN(v) ? null : Math.max(0, v);
  }
  save(); renderElim();
});

// Que las eliminatorias también se actualicen con cada cambio
const _renderAllBase2 = renderAll;
renderAll = function () { _renderAllBase2(); renderElim(); };
renderElim();

// Fondo personalizado: el usuario elige su propia imagen (no se guarda, se vuelve a elegir al recargar)
$('elimBg').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => document.documentElement.style.setProperty('--fondo', `url("${r.result}")`);
  r.readAsDataURL(f);
  e.target.value = '';
};

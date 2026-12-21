/* Boule-Trainer: Trainingsbogen – feste Übungen mit je n Würfen, Datum + Spieler, Verlauf.
 * Übungsarten: block = Treffer je Block (z. B. 2 × 6) → Quote · cm = Abstand je Kugel → Mittelwert
 *              hit = Treffer ja/nein je Wurf → Quote · pts = Punkte je Wurf → Mittelwert
 * Speicher: boule.bogenEx (Übungen), boule.bogen (Bögen), boule.bogenDraft (offener Bogen)
 * Wird von trainer.js eingebunden: BouleBogen.render(root, back)
 */
(() => {
  'use strict';
  const A = window.BouleApp, esc = A.esc;
  const TYPES = {
    block: { label: 'Treffer je Block', unit: '%', lower: false, kpi: 'Quote' },
    cm: { label: 'Abstand in cm', unit: 'cm', lower: true, kpi: 'Ø Abstand' },
    hit: { label: 'Treffer ja/nein je Wurf', unit: '%', lower: false, kpi: 'Quote' },
    pts: { label: 'Punkte je Wurf', unit: 'Pkt.', lower: false, kpi: 'Ø Punkte' },
  };
  const DEFAULT_EX = [
    { id: 'bs67', name: 'Schweinchen werfen 6–7 m', type: 'block', n: 12, block: 6 },
    { id: 'bs78', name: 'Schweinchen werfen 7–8 m', type: 'block', n: 12, block: 6 },
    { id: 'bl6', name: 'Legen 6 m', type: 'cm', n: 12 },
    { id: 'bl7', name: 'Legen 7 m', type: 'cm', n: 12 },
    { id: 'bl8', name: 'Legen 8 m', type: 'cm', n: 12 },
    { id: 'bl9', name: 'Legen 9 m', type: 'cm', n: 12 },
  ].map(e => ({ ...e, builtin: true, hidden: false }));
  const COL = ['#2c5d8a', '#2f9e5b', '#e0552b', '#b7791f', '#7a4fa0', '#b44a35'];

  let exs = A.LS.get('bogenEx', null) || DEFAULT_EX.map(e => ({ ...e }));
  let sheets = A.LS.get('bogen', []);
  let F = A.LS.get('bogenDraft', null); // offener Bogen
  const saveEx = () => A.LS.set('bogenEx', exs), saveSh = () => A.LS.set('bogen', sheets), saveF = () => A.LS.set('bogenDraft', F);
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  const dfmt = s => s ? s.split('-').reverse().join('.') : '';
  const exById = id => exs.find(e => e.id === id);
  const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.').trim()); return isFinite(n) ? n : null; };
  const f1 = v => v == null ? '–' : v.toLocaleString('de-DE', { maximumFractionDigits: 1 });
  const activePlayers = () => A.players().filter(p => p.active !== false).sort((a, b) => a.name.localeCompare(b.name, 'de'));
  const pName = id => A.pName(id);
  const slots = e => e.type === 'block' ? Math.ceil(e.n / e.block) : e.n;
  const used = id => sheets.some(s => s.vals[id] && s.vals[id].some(v => v != null));

  // Kennzahl einer Übung aus den eingetragenen Werten (null = nichts eingetragen)
  function kpi(e, arr) {
    const v = (arr || []).map(x => x == null ? null : +x);
    if (e.type === 'block') {
      let hits = 0, thrown = 0;
      v.forEach((x, i) => { if (x == null) return; hits += x; thrown += Math.min(e.block, e.n - i * e.block); });
      return thrown ? { val: 100 * hits / thrown, txt: `${f1(100 * hits / thrown)} %`, sub: `${hits}/${thrown} Treffer` } : null;
    }
    const f = v.filter(x => x != null); if (!f.length) return null;
    const m = f.reduce((a, b) => a + b, 0) / f.length;
    if (e.type === 'hit') return { val: 100 * m, txt: `${f1(100 * m)} %`, sub: `${f.filter(x => x).length}/${f.length} Treffer` };
    if (e.type === 'cm') return { val: m, txt: `${f1(m)} cm`, sub: `${f.length}/${e.n} Kugeln` };
    return { val: m, txt: `${f1(m)} Pkt.`, sub: `${f.length}/${e.n} Würfe` };
  }

  /* ---------- Ansichten ---------- */
  let root = null, back = null, view = 'list', listP = '', verP = null, editId = null, msg = '';
  function go(v) { view = v; draw(); window.scrollTo(0, 0); }
  function draw() {
    if (view === 'form' && F) return drawForm();
    if (view === 'verlauf') return drawVerlauf();
    if (view === 'ex') return drawEx();
    if (view === 'gruppe') return drawGroup();
    if (view === 'show') return drawShow();
    return drawList();
  }

  function drawList() {
    const ps = A.players().sort((a, b) => a.name.localeCompare(b.name, 'de'));
    const list = sheets.filter(s => !listP || s.pid === listP).sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
    const vis = exs.filter(e => !e.hidden);
    root.innerHTML = `<button class="btn" data-b="back">← Übungen</button>
      <div class="card" style="margin-top:10px"><h2>📋 Trainingsbogen</h2>
        <p class="muted" style="margin:0 0 8px">${vis.length} Übungen à ${[...new Set(vis.map(e => e.n))].join('/')} Würfe – Datum und Spieler wählen, Werte eintragen, speichern.</p>
        ${F ? `<button class="btn primary block" data-b="resume">Offenen Bogen fortsetzen (${esc(F.pid ? pName(F.pid) : 'ohne Spieler')} · ${dfmt(F.date)})</button>` :
          `<button class="btn primary block" data-b="new">+ Neuer Bogen</button>`}
        <div class="row" style="margin-top:8px"><button class="btn" data-b="show" ${sheets.length ? '' : 'disabled'}>🔍 Bogen</button><button class="btn" data-b="gruppe">👥 Übersicht</button><button class="btn" data-b="verlauf">📈 Verlauf</button><button class="btn" data-b="ex">⚙️</button></div>
        ${window.BouleSync ? (st => `<p class="muted" style="margin:8px 0 0;font-size:12px">${st.code ? (st.err ? '⚠️ Abgleich: ' + esc(st.err) : '☁️ Gemeinsame Daten' + (st.last ? ' · abgeglichen ' + new Date(st.last).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '')) : 'Nur auf diesem Handy – Gruppe verbinden unter ⚙️ oben rechts.'}</p>`)(BouleSync.state()) : ''}</div>
      ${msg ? `<div class="note">${esc(msg)}</div>` : ''}
      <div class="card"><h2>Gespeicherte Bögen</h2>
        ${sheets.length ? `<select class="f" id="bgP" style="margin-bottom:8px"><option value="">Alle Spieler</option>${ps.filter(p => sheets.some(s => s.pid === p.id)).map(p => `<option value="${p.id}" ${p.id === listP ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>` : ''}
        ${list.length ? `<ul class="hist">${list.slice(0, 40).map(s => `<li data-b="show" data-id="${s.id}" style="cursor:pointer"><span><b>${dfmt(s.date)}</b> · ${esc(pName(s.pid))}<br><span class="muted" style="font-size:13px">${
          exs.filter(e => s.vals[e.id]).map(e => { const k = kpi(e, s.vals[e.id]); return k ? `${esc(short(e))} ${k.txt}` : ''; }).filter(Boolean).join(' · ') || 'leer'}</span></span><span>›</span></li>`).join('')}</ul>`
          : '<p class="muted">Noch keine Bögen.</p>'}</div>`;
    msg = '';
    const sel = document.getElementById('bgP'); if (sel) sel.onchange = () => { listP = sel.value; drawList(); };
  }
  const short = e => e.name.replace(/^Schweinchen werfen/, 'Sau').replace(/^Legen /, 'L ');

  // zuletzt gewählter Spieler (nur auf diesem Handy) als Vorschlag für den nächsten neuen Bogen
  const lastP = () => { const id = A.LS.get('bogenLastP', ''); return activePlayers().some(p => p.id === id) ? id : ''; };
  function newSheet(date, pid) { F = { id: null, date: date || today(), pid: pid ?? lastP(), vals: {} }; saveF(); }
  function openSheet(s) { F = { id: s.id, date: s.date, pid: s.pid, vals: JSON.parse(JSON.stringify(s.vals)) }; saveF(); }

  function drawForm() {
    const ps = activePlayers(), vis = exs.filter(e => !e.hidden || F.vals[e.id]);
    if (F.pid && !ps.some(p => p.id === F.pid)) { const p = A.players().find(x => x.id === F.pid); if (p) ps.push(p); }
    const dup = F.pid && sheets.find(s => s.pid === F.pid && s.date === F.date && s.id !== F.id);
    root.innerHTML = `<button class="btn" data-b="list">← Bögen</button>
      ${F.pid ? `<div class="bwho">📋 <b>${esc(pName(F.pid))}</b> · ${dfmt(F.date)}${F.id ? ' · bearbeiten' : ''}</div>` : ''}
      <div class="card" style="margin-top:10px"><h2>${F.id ? 'Bogen bearbeiten' : 'Neuer Bogen'}</h2>
        <div class="filters" style="margin:0"><input class="f" type="date" id="bgDate" value="${F.date}" max="${today()}">
        <select class="f" id="bgPid"><option value="">Spieler wählen …</option>${ps.map(p => `<option value="${p.id}" ${p.id === F.pid ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>
        ${msg ? `<div class="note" style="margin-top:8px">${esc(msg)}</div>` : ''}
        ${!ps.length ? '<div class="note" style="margin-top:8px">Erst im Reiter „Spieler“ Spieler anlegen.</div>' : ''}
        ${dup ? `<div class="note" style="margin-top:8px">Für ${esc(pName(F.pid))} gibt es am ${dfmt(F.date)} schon einen Bogen. <button class="btn" data-b="open" data-id="${dup.id}">Diesen öffnen</button></div>` : ''}</div>
      ${vis.map(e => exCard(e)).join('')}
      <div class="row" style="margin:6px 0 10px"><button class="btn primary" data-b="save" ${F.pid ? '' : 'disabled'}>Speichern</button>
        <button class="btn" data-b="savenext" ${F.pid ? '' : 'disabled'}>Speichern + nächster Spieler</button></div>
      <div class="row"><button class="btn" data-b="discard">${F.id ? 'Änderungen verwerfen' : 'Verwerfen'}</button>${F.id ? '<button class="btn" data-b="del" style="color:var(--bad,#b44a35)">Bogen löschen</button>' : ''}</div>`;
    msg = '';
    document.getElementById('bgDate').onchange = ev => { F.date = ev.target.value || today(); saveF(); drawForm(); };
    document.getElementById('bgPid').onchange = ev => { F.pid = ev.target.value; if (F.pid) A.LS.set('bogenLastP', F.pid); saveF(); drawForm(); };
  }
  function exCard(e) {
    const v = F.vals[e.id] || [], k = kpi(e, v), t = TYPES[e.type];
    let cells = '';
    if (e.type === 'block') {
      cells = `<div class="bgrid" style="grid-template-columns:repeat(${Math.min(slots(e), 4)},1fr)">${Array.from({ length: slots(e) }, (_, i) => { const a = i * e.block + 1, b = Math.min(e.n, (i + 1) * e.block), mx = b - a + 1;
        return `<label class="bcell"><span>Kugel ${a}–${b}</span><input inputmode="numeric" data-bx="${e.id}" data-i="${i}" data-max="${mx}" value="${v[i] ?? ''}" placeholder="0–${mx}"></label>`; }).join('')}</div>
        <p class="muted" style="margin:4px 0 0;font-size:13px">Anzahl Treffer im Zielbereich je Block.</p>`;
    } else if (e.type === 'hit') {
      cells = `<div class="bgrid" style="grid-template-columns:repeat(6,1fr)">${Array.from({ length: e.n }, (_, i) => `<button class="bhit ${v[i] === 1 ? 'on' : v[i] === 0 ? 'off' : ''}" data-bh="${e.id}" data-i="${i}">${i + 1}<br>${v[i] === 1 ? '✓' : v[i] === 0 ? '✗' : '·'}</button>`).join('')}</div>
        <p class="muted" style="margin:4px 0 0;font-size:13px">Antippen: ✓ → ✗ → leer.</p>`;
    } else {
      const mx = e.type === 'cm' ? 1000 : e.max;
      cells = `<div class="bgrid" style="grid-template-columns:repeat(6,1fr)">${Array.from({ length: e.n }, (_, i) => `<label class="bcell"><span>${i + 1}</span><input inputmode="decimal" data-bx="${e.id}" data-i="${i}" data-max="${mx}" value="${v[i] == null ? '' : String(v[i]).replace('.', ',')}"></label>`).join('')}</div>
        <p class="muted" style="margin:4px 0 0;font-size:13px">${e.type === 'cm' ? 'Abstand Kugel – Schweinchen in cm. Leer lassen, wenn nicht gemessen.' : `Punkte 0–${e.max} je Wurf.`}</p>`;
    }
    return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><h2 style="margin:0">${esc(e.name)}</h2>
      <span id="bk-${e.id}" style="white-space:nowrap"><b>${k ? k.txt : '–'}</b></span></div>
      <div class="muted" style="font-size:13px;margin-bottom:6px" id="bs-${e.id}">${t.kpi}${k ? ' · ' + k.sub : ''}</div>${cells}</div>`;
  }
  function updKpi(id) {
    const e = exById(id), k = kpi(e, F.vals[id]);
    const a = document.getElementById('bk-' + id), b = document.getElementById('bs-' + id);
    if (a) a.innerHTML = `<b>${k ? k.txt : '–'}</b>`; if (b) b.textContent = TYPES[e.type].kpi + (k ? ' · ' + k.sub : '');
  }
  function clean(vals) { // leere Übungen weglassen
    const o = {}; for (const [k, a] of Object.entries(vals)) if (a && a.some(x => x != null)) o[k] = a.map(x => x == null ? null : x); return o;
  }
  function saveForm(next) {
    if (!F.pid) { alert('Bitte einen Spieler wählen.'); return false; }
    const bad = document.querySelector('#trainRoot input.bad'); if (bad) { bad.focus(); alert('Bitte die rot markierten Werte prüfen.'); return false; }
    const vals = clean(F.vals);
    if (!Object.keys(vals).length) { alert('Noch kein Wert eingetragen.'); return false; }
    const dup = sheets.find(s => s.pid === F.pid && s.date === F.date && s.id !== F.id);
    if (dup && !confirm(`Für ${pName(F.pid)} gibt es am ${dfmt(F.date)} schon einen Bogen. Trotzdem einen zweiten speichern?`)) return false;
    if (F.id) { const s = sheets.find(x => x.id === F.id); if (s) Object.assign(s, { date: F.date, pid: F.pid, vals, upd: Date.now() }); }
    else sheets.push({ id: uid(), date: F.date, pid: F.pid, vals, created: Date.now(), upd: Date.now() });
    saveSh();
    msg = `Gespeichert: ${pName(F.pid)}, ${dfmt(F.date)}.`;
    const d = F.date; F = null; saveF();
    if (next) { newSheet(d, ''); msg = msg + ' Jetzt den nächsten Spieler wählen.'; go('form'); } else go('list');
    if (navigator.vibrate) navigator.vibrate(30);
    return true;
  }

  /* ---------- Einzelnen Bogen ansehen ---------- */
  let showId = null, showFrom = 'list';
  const cellCol = (e, x, mx) => {
    if (x == null) return '';
    if (e.type === 'cm') return x <= 10 ? '#cfe9d6' : x <= 30 ? '#e6f2d9' : x <= 50 ? '#f8e7c4' : '#f5d0c6';
    if (e.type === 'hit') return x ? '#cfe9d6' : '#f5d0c6';
    const q = x / mx; return q >= 0.67 ? '#cfe9d6' : q >= 0.34 ? '#f8e7c4' : '#f5d0c6';
  };
  function drawShow() {
    let s = sheets.find(x => x.id === showId);
    if (!s) s = sheets.slice().sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created)[0];
    if (!s) return go('list');
    showId = s.id;
    const ps = A.players().filter(p => sheets.some(x => x.pid === p.id)).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    const mine = sheets.filter(x => x.pid === s.pid).sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
    const idx = mine.findIndex(x => x.id === s.id), older = mine[idx + 1], newer = mine[idx - 1];
    const cards = exs.filter(e => s.vals[e.id] && s.vals[e.id].some(v => v != null)).map(e => {
      const v = s.vals[e.id], k = kpi(e, v), t = TYPES[e.type];
      // Vergleich mit dem Ø aller anderen Bögen dieses Spielers
      const oth = mine.filter(x => x.id !== s.id && x.vals[e.id]).map(x => kpi(e, x.vals[e.id])).filter(Boolean).map(x => x.val);
      const avg = oth.length ? oth.reduce((a, b) => a + b, 0) / oth.length : null, d = avg == null || !k ? null : k.val - avg;
      const good = d != null && (t.lower ? d < 0 : d > 0), u = t.unit === '%' ? ' %' : ' ' + t.unit;
      let grid;
      if (e.type === 'block') grid = `<div class="bgrid" style="grid-template-columns:repeat(${Math.min(slots(e), 4)},1fr)">${Array.from({ length: slots(e) }, (_, i) => {
        const a = i * e.block + 1, b = Math.min(e.n, (i + 1) * e.block), mx = b - a + 1;
        return `<div class="bshow" style="background:${cellCol(e, v[i], mx)}"><span>Kugel ${a}–${b}</span><b>${v[i] == null ? '–' : `${v[i]} / ${mx}`}</b></div>`; }).join('')}</div>`;
      else grid = `<div class="bgrid" style="grid-template-columns:repeat(6,1fr)">${Array.from({ length: e.n }, (_, i) => `<div class="bshow" style="background:${cellCol(e, v[i], e.max)}"><span>${i + 1}</span><b>${
        v[i] == null ? '–' : e.type === 'hit' ? (v[i] ? '✓' : '✗') : f1(v[i])}</b></div>`).join('')}</div>`;
      return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><h2 style="margin:0">${esc(e.name)}</h2><b style="white-space:nowrap">${k ? k.txt : '–'}</b></div>
        <div class="muted" style="font-size:13px;margin-bottom:6px">${t.kpi}${k ? ' · ' + esc(k.sub) : ''}${d != null && Math.abs(d) >= 0.05 ? ` · <span style="color:${good ? 'var(--ok)' : '#b44a35'}">${d > 0 ? '+' : ''}${f1(d)}${t.unit === '%' ? ' %-Pkt.' : u} zum Ø (${f1(avg)}${u})</span>` : avg != null ? ` · wie Ø (${f1(avg)}${u})` : ''}</div>${grid}</div>`;
    }).join('');
    root.innerHTML = `<button class="btn" data-b="${showFrom}">← ${showFrom === 'verlauf' ? 'Verlauf' : 'Bögen'}</button>
      <div class="card" style="margin-top:10px"><h2>🔍 Bogen ansehen</h2>
        <div class="filters" style="margin:0"><select class="f" id="bsP">${ps.map(p => `<option value="${p.id}" ${p.id === s.pid ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
        <select class="f" id="bsD">${mine.map(x => `<option value="${x.id}" ${x.id === s.id ? 'selected' : ''}>${dfmt(x.date)}${mine.filter(y => y.date === x.date).length > 1 ? ' (' + new Date(x.created).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ')' : ''}</option>`).join('')}</select></div>
        <div class="row" style="margin-top:8px"><button class="btn" data-b="show" data-id="${older ? older.id : ''}" ${older ? '' : 'disabled'}>‹ älter</button><button class="btn" data-b="show" data-id="${newer ? newer.id : ''}" ${newer ? '' : 'disabled'}>neuer ›</button><button class="btn" data-b="open" data-id="${s.id}">✎ Ändern</button></div>
        <p class="muted" style="margin:8px 0 0;font-size:12px">Bogen ${mine.length - idx} von ${mine.length} · Vergleich mit dem Ø der übrigen Bögen von ${esc(pName(s.pid))}${exs.some(e => e.type === 'cm' && s.vals[e.id]) ? ' · Farben Legen: ≤ 10 / ≤ 30 / ≤ 50 / > 50 cm' : ''}</p></div>
      ${cards || '<div class="card muted">Dieser Bogen ist leer.</div>'}`;
    document.getElementById('bsP').onchange = ev => { const l = sheets.filter(x => x.pid === ev.target.value).sort((a, b) => b.date.localeCompare(a.date) || b.created - a.created);
      // gleiches Datum beim anderen Spieler, sonst dessen neuester Bogen
      showId = (l.find(x => x.date === s.date) || l[0]).id; drawShow(); };
    document.getElementById('bsD').onchange = ev => { showId = ev.target.value; drawShow(); };
  }

  /* ---------- Verlauf ---------- */
  function series(pid, e) {
    const list = sheets.filter(s => s.pid === pid && s.vals[e.id]).sort((a, b) => a.date.localeCompare(b.date) || a.created - b.created);
    return list.map(s => ({ id: s.id, date: s.date, k: kpi(e, s.vals[e.id]) })).filter(x => x.k);
  }
  function chart(pts, e) {
    const t = TYPES[e.type], n = pts.length, W = 320, H = 150, L = 34, R = 8, T = 10, B = 22;
    const vals = pts.map(p => p.k.val);
    const hi = t.unit === '%' ? 100 : e.type === 'pts' ? e.max : Math.max(10, Math.ceil(Math.max(...vals) / 10) * 10), lo = 0;
    const x = i => n === 1 ? (L + W - R) / 2 : L + (W - L - R) * i / (n - 1), y = v => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
    const path = pts.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.k.val).toFixed(1)).join(' ');
    // gleitender Mittelwert über 3 Einheiten als Trendlinie
    const mv = vals.map((_, i) => { const w = vals.slice(Math.max(0, i - 2), i + 1); return w.reduce((a, b) => a + b, 0) / w.length; });
    const trend = n >= 3 ? `<path d="${mv.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ')}" fill="none" stroke="var(--ink-2)" stroke-dasharray="4 4" stroke-width="1.5"/>` : '';
    return `<svg viewBox="0 0 ${W} ${H}" class="pchart" role="img" aria-label="${esc(e.name)}">
      ${[0, 0.5, 1].map(f => lo + (hi - lo) * f).map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--sand-2)"/><text x="${L - 4}" y="${y(v) + 4}" text-anchor="end" font-size="10" fill="var(--ink-2)">${Math.round(v)}</text>`).join('')}
      ${trend}<path d="${path}" fill="none" stroke="${COL[0]}" stroke-width="2.5" stroke-linejoin="round"/>
      ${pts.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.k.val).toFixed(1)}" r="3.5" fill="${COL[0]}"/>`).join('')}
      <text x="${x(0)}" y="${H - 5}" font-size="10" fill="var(--ink-2)" text-anchor="${n === 1 ? 'middle' : 'start'}">${dfmt(pts[0].date).slice(0, 6)}</text>
      ${n > 1 ? `<text x="${x(n - 1)}" y="${H - 5}" font-size="10" fill="var(--ink-2)" text-anchor="end">${dfmt(pts[n - 1].date).slice(0, 6)}</text>` : ''}</svg>`;
  }
  function drawVerlauf() {
    const ps = A.players().filter(p => sheets.some(s => s.pid === p.id)).sort((a, b) => a.name.localeCompare(b.name, 'de'));
    if (!ps.some(p => p.id === verP)) verP = ps[0] && ps[0].id;
    const cards = verP ? exs.map(e => ({ e, pts: series(verP, e) })).filter(o => o.pts.length).map(({ e, pts }) => {
      const t = TYPES[e.type], vals = pts.map(p => p.k.val), last = vals[vals.length - 1], avgAll = vals.reduce((a, b) => a + b, 0) / vals.length;
      const best = t.lower ? Math.min(...vals) : Math.max(...vals), u = t.unit === '%' ? ' %' : ' ' + t.unit, U = `<small style="font-size:13px">${u}</small>`;
      const f3 = vals.slice(0, 3), l3 = vals.slice(-3), d = vals.length >= 4 ? (l3.reduce((a, b) => a + b, 0) / l3.length) - (f3.reduce((a, b) => a + b, 0) / f3.length) : null;
      const good = d == null ? null : (t.lower ? d < 0 : d > 0);
      return `<div class="card"><h2>${esc(e.name)}</h2>
        <div class="kpis"><div class="kpi"><b>${f1(last)}${U}</b><span>zuletzt</span></div><div class="kpi"><b>${f1(avgAll)}${U}</b><span>Ø ${vals.length === 1 ? '1 Bogen' : vals.length + ' Bögen'}</span></div><div class="kpi"><b>${f1(best)}${U}</b><span>bester</span></div></div>
        ${d != null ? `<p style="margin:8px 0 0;font-size:14px">Trend erste 3 → letzte 3: <b style="color:${good ? 'var(--ok)' : 'var(--bad,#b44a35)'}">${d > 0 ? '+' : ''}${f1(d)}${u}</b> ${Math.abs(d) < 0.05 ? '' : good ? '(besser)' : '(schlechter)'}</p>` : ''}
        ${chart(pts, e)}
        <p class="muted" style="margin:4px 0 0;font-size:13px">${t.kpi} in ${t.unit} · ${t.lower ? 'weniger ist besser' : 'mehr ist besser'}${pts.length >= 3 ? ' · gestrichelt: Mittel der letzten 3' : ''}</p>
        <table class="st" style="margin-top:6px"><tr><th>Datum</th><th class="r">${t.kpi}</th><th class="r">Würfe</th></tr>
        ${pts.slice(-5).reverse().map(p => `<tr data-b="show" data-id="${p.id}" style="cursor:pointer"><td>${dfmt(p.date)}</td><td class="r"><b>${p.k.txt}</b></td><td class="r">${esc(p.k.sub)}</td></tr>`).join('')}</table></div>`;
    }).join('') : '';
    root.innerHTML = `<button class="btn" data-b="list">← Bögen</button>
      ${ps.length ? `<div style="margin-top:10px"><select class="f" id="bgVP">${ps.map(p => `<option value="${p.id}" ${p.id === verP ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></div>${cards}`
        : '<div class="card muted" style="margin-top:10px">Noch keine gespeicherten Bögen.</div>'}`;
    const s = document.getElementById('bgVP'); if (s) s.onchange = () => { verP = s.value; drawVerlauf(); };
  }

  /* ---------- Gruppenübersicht: alle Spieler je Übung ---------- */
  let gDays = 30;
  function drawGroup() {
    const from = gDays ? (() => { const d = new Date(); d.setDate(d.getDate() - gDays); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); })() : '';
    const inP = sheets.filter(s => s.date >= from);
    const pids = [...new Set(inP.map(s => s.pid))];
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
    const part = pids.map(pid => { const l = inP.filter(s => s.pid === pid); return { pid, n: l.length, last: l.map(s => s.date).sort().pop() }; })
      .sort((a, b) => b.n - a.n || pName(a.pid).localeCompare(pName(b.pid), 'de'));
    const cards = exs.filter(e => inP.some(s => s.vals[e.id])).map(e => {
      const t = TYPES[e.type], u = '';
      const rows = pids.map(pid => {
        const v = inP.filter(s => s.pid === pid && s.vals[e.id]).sort((a, b) => a.date.localeCompare(b.date) || a.created - b.created)
          .map(s => kpi(e, s.vals[e.id])).filter(Boolean).map(k => k.val);
        if (!v.length) return null;
        let tr = '';
        if (v.length >= 4) { const d = mean(v.slice(-3)) - mean(v.slice(0, -3).slice(-3)), good = t.lower ? d < 0 : d > 0;
          tr = Math.abs(d) < (t.unit === '%' ? 2 : 0.5) ? '<span class="muted">→</span>' : `<b style="color:${good ? 'var(--ok)' : '#b44a35'}">${good ? '▲' : '▼'}</b>`; }
        return { pid, n: v.length, avg: mean(v), best: t.lower ? Math.min(...v) : Math.max(...v), last: v[v.length - 1], tr };
      }).filter(Boolean).sort((a, b) => t.lower ? a.avg - b.avg : b.avg - a.avg);
      return `<div class="card"><h2>${esc(e.name)}</h2>
        <table class="st"><tr><th>Spieler</th><th class="r">Bögen</th><th class="r">Ø ${t.unit}</th><th class="r">bester</th><th class="r">zuletzt</th><th class="r" title="letzte 3 gegenüber den 3 davor">Trend</th></tr>
        ${rows.map((r, i) => `<tr data-b="gp" data-id="${r.pid}" style="cursor:pointer"><td>${i < 3 ? ['🥇', '🥈', '🥉'][i] + ' ' : ''}${esc(pName(r.pid))}</td><td class="r">${r.n}</td><td class="r"><b>${f1(r.avg)}${u}</b></td><td class="r">${f1(r.best)}${u}</td><td class="r">${f1(r.last)}${u}</td><td class="r">${r.tr || '<span class="muted">–</span>'}</td></tr>`).join('')}</table>
        <p class="muted" style="margin:6px 0 0;font-size:12px">${t.kpi} · ${t.lower ? 'weniger ist besser' : 'mehr ist besser'} · Trend ab 4 Bögen</p></div>`;
    }).join('');
    root.innerHTML = `<button class="btn" data-b="list">← Bögen</button>
      <div class="card" style="margin-top:10px"><h2>👥 Übersicht aller Spieler</h2>
        <div class="seg" style="display:flex;gap:6px">${[[30, '30 Tage'], [90, '3 Monate'], [365, '12 Monate'], [0, 'Alle']].map(([d, l]) => `<button class="btn ${gDays === d ? 'primary' : ''}" data-b="gdays" data-id="${d}" style="flex:1;padding:8px 4px;font-size:13px">${l}</button>`).join('')}</div>
        ${part.length ? `<table class="st" style="margin-top:8px"><tr><th>Spieler</th><th class="r">Bögen</th><th class="r">zuletzt</th></tr>${part.map(r => `<tr data-b="gp" data-id="${r.pid}" style="cursor:pointer"><td>${esc(pName(r.pid))}</td><td class="r">${r.n}</td><td class="r">${dfmt(r.last)}</td></tr>`).join('')}</table>` : '<p class="muted">Keine Bögen in diesem Zeitraum.</p>'}
        <p class="muted" style="margin:6px 0 0;font-size:12px">Zeile antippen → Verlauf des Spielers.</p></div>${cards}`;
  }

  /* ---------- Übungen verwalten ---------- */
  function drawEx() {
    const ed = editId && editId !== 'new' ? exById(editId) : null, lock = ed && used(ed.id);
    const form = editId ? `<div class="card" id="bgExForm"><h2>${ed ? 'Übung bearbeiten' : 'Neue Übung'}</h2>
        <label class="f">Name</label><input class="f" id="bxName" maxlength="40" value="${ed ? esc(ed.name) : ''}" placeholder="z. B. Schießen 7 m">
        <label class="f">Was wird je Wurf eingetragen?</label><select class="f" id="bxType" ${lock ? 'disabled' : ''}>${Object.entries(TYPES).map(([k, t]) => `<option value="${k}" ${(ed ? ed.type : 'cm') === k ? 'selected' : ''}>${t.label} → ${t.kpi}</option>`).join('')}</select>
        <div class="filters" style="margin-top:8px"><label style="flex:1">Würfe<input class="f" id="bxN" inputmode="numeric" value="${ed ? ed.n : 12}"></label>
          <label style="flex:1" id="bxBL">Blockgröße<input class="f" id="bxB" inputmode="numeric" value="${ed && ed.block || 6}"></label>
          <label style="flex:1" id="bxML">Max. Punkte<input class="f" id="bxM" inputmode="numeric" value="${ed && ed.max || 3}"></label></div>
        ${lock ? '<p class="muted" style="font-size:13px">Art und Blockgröße sind fest, weil schon Werte gespeichert sind. Würfe lassen sich nur erhöhen.</p>' : ''}
        <div class="row" style="margin-top:8px"><button class="btn primary" data-b="exsave">Übernehmen</button><button class="btn" data-b="excancel">Abbrechen</button></div></div>` : '';
    root.innerHTML = `<button class="btn" data-b="list">← Bögen</button>${form}
      <div class="card" style="margin-top:10px"><h2>Übungen im Bogen</h2>
        <ul class="hist">${exs.map((e, i) => `<li style="${e.hidden ? 'opacity:.5' : ''}"><span><b>${esc(e.name)}</b><br><span class="muted" style="font-size:13px">${TYPES[e.type].label} · ${e.n} Würfe${e.type === 'block' ? ` (je ${e.block})` : ''}${e.type === 'pts' ? ` · 0–${e.max}` : ''}${e.hidden ? ' · ausgeblendet' : ''}</span></span>
          <span style="white-space:nowrap"><button class="x" data-b="up" data-id="${e.id}" ${i ? '' : 'disabled'} aria-label="nach oben">↑</button><button class="x" data-b="exedit" data-id="${e.id}" aria-label="bearbeiten">✎</button><button class="x" data-b="exhide" data-id="${e.id}" aria-label="ein-/ausblenden">${e.hidden ? '👁' : '🙈'}</button>${!used(e.id) && !e.builtin ? `<button class="x" data-b="exdel" data-id="${e.id}" aria-label="löschen">×</button>` : ''}</span></li>`).join('')}</ul>
        ${editId ? '' : '<button class="btn block" data-b="exnew" style="margin-top:8px">+ Neue Übung</button>'}
        <p class="muted" style="font-size:13px;margin:8px 0 0">Ausgeblendete Übungen erscheinen nicht im neuen Bogen; ihre Werte und der Verlauf bleiben erhalten.</p></div>`;
    const ty = document.getElementById('bxType');
    const sync = () => { if (!ty) return; document.getElementById('bxBL').style.display = ty.value === 'block' ? '' : 'none'; document.getElementById('bxML').style.display = ty.value === 'pts' ? '' : 'none'; };
    if (ty) { ty.onchange = sync; sync(); }
  }
  function saveExForm() {
    const ed = editId !== 'new' ? exById(editId) : null, lock = ed && used(ed.id);
    const name = document.getElementById('bxName').value.trim(), type = lock ? ed.type : document.getElementById('bxType').value;
    const n = Math.round(num(document.getElementById('bxN').value)), block = lock ? ed.block : Math.round(num(document.getElementById('bxB').value)), max = Math.round(num(document.getElementById('bxM').value));
    if (!name) return alert('Bitte einen Namen eingeben.');
    if (!(n >= 1 && n <= 30)) return alert('Würfe: 1 bis 30.');
    if (lock && n < ed.n) return alert(`Würfe können nicht unter ${ed.n} sinken, weil schon Werte gespeichert sind.`);
    if (type === 'block' && !(block >= 1 && block <= n)) return alert('Blockgröße: 1 bis Anzahl Würfe.');
    if (type === 'pts' && !(max >= 1 && max <= 20)) return alert('Max. Punkte: 1 bis 20.');
    const o = { name, type, n, ...(type === 'block' ? { block } : {}), ...(type === 'pts' ? { max } : {}) };
    if (ed) { delete ed.block; delete ed.max; Object.assign(ed, o); } else exs.push({ id: 'bx' + uid(), ...o, builtin: false, hidden: false });
    saveEx(); editId = null; drawEx();
  }

  /* ---------- Ereignisse ---------- */
  function onClick(ev) {
    const t = ev.target.closest('[data-b],[data-bh]'); if (!t || !root.contains(t)) return;
    const d = t.dataset;
    if (d.bh) { const a = F.vals[d.bh] || (F.vals[d.bh] = []), i = +d.i; a[i] = a[i] === 1 ? 0 : a[i] === 0 ? null : 1; saveF();
      t.className = 'bhit ' + (a[i] === 1 ? 'on' : a[i] === 0 ? 'off' : ''); t.innerHTML = `${i + 1}<br>${a[i] === 1 ? '✓' : a[i] === 0 ? '✗' : '·'}`; updKpi(d.bh); return; }
    const id = d.id;
    switch (d.b) {
      case 'back': view = 'list'; back(); break;
      case 'list': go('list'); break;
      case 'new': newSheet(); go('form'); break;
      case 'resume': go('form'); break;
      case 'open': { const s = sheets.find(x => x.id === id); if (!s) break;
        if (F && F.id !== s.id && Object.keys(clean(F.vals)).length && !confirm('Der offene Bogen wird verworfen. Weiter?')) break;
        openSheet(s); go('form'); break; }
      case 'save': saveForm(false); break;
      case 'savenext': saveForm(true); break;
      case 'discard': if (!Object.keys(clean(F.vals)).length || F.id || confirm('Eingetragene Werte verwerfen?')) { F = null; saveF(); go('list'); } break;
      case 'del': if (confirm(`Bogen von ${pName(F.pid)} vom ${dfmt(F.date)} löschen?`)) { sheets = sheets.filter(s => s.id !== F.id); saveSh(); F = null; saveF(); msg = 'Bogen gelöscht.'; go('list'); } break;
      case 'verlauf': go('verlauf'); break;
      case 'show': if (d.id === '' && t.disabled) break; if (view === 'list' || view === 'verlauf') showFrom = view; showId = id || null; go('show'); break;
      case 'gruppe': go('gruppe'); break;
      case 'gdays': gDays = +id; drawGroup(); break;
      case 'gp': verP = id; go('verlauf'); break;
      case 'ex': editId = null; go('ex'); break;
      case 'exnew': editId = 'new'; drawEx(); break;
      case 'exedit': editId = id; drawEx(); window.scrollTo(0, 0); break;
      case 'excancel': editId = null; drawEx(); break;
      case 'exsave': saveExForm(); break;
      case 'exhide': { const e = exById(id); e.hidden = !e.hidden; saveEx(); drawEx(); break; }
      case 'exdel': if (confirm('Übung löschen?')) { exs = exs.filter(e => e.id !== id); saveEx(); drawEx(); } break;
      case 'up': { const i = exs.findIndex(e => e.id === id); if (i > 0) { [exs[i - 1], exs[i]] = [exs[i], exs[i - 1]]; saveEx(); drawEx(); } break; }
    }
  }
  function onInput(ev) {
    const el = ev.target; if (!el.dataset || !el.dataset.bx || !F) return;
    const e = exById(el.dataset.bx), i = +el.dataset.i, mx = +el.dataset.max, raw = el.value.trim();
    const a = F.vals[e.id] || (F.vals[e.id] = []);
    while (a.length < slots(e)) a.push(null);
    if (raw === '') { a[i] = null; el.classList.remove('bad'); }
    else { const v = num(raw), ok = v != null && v >= 0 && v <= mx && (e.type === 'cm' || Number.isInteger(v));
      el.classList.toggle('bad', !ok); a[i] = ok ? v : null; }
    saveF(); updKpi(e.id);
  }

  window.BouleBogen = {
    render(r, b) {
      if (root !== r) { root = r; r.addEventListener('click', onClick); r.addEventListener('input', onInput); }
      back = b; draw();
    },
    hasDraft: () => !!F,
    reload() { exs = A.LS.get('bogenEx', null) || DEFAULT_EX.map(e => ({ ...e })); sheets = A.LS.get('bogen', []);
      if (root && root.isConnected && view !== 'form' && view !== 'ex' && document.getElementById('tab-trainer').classList.contains('active') && root.querySelector('[data-b]')) draw(); },
    count: () => sheets.length,
    all: () => sheets,
    exercises: () => exs,
    // Import: Bögen über id zusammenführen (neuerer Stand gewinnt), unbekannte Übungen ergänzen
    merge(list, exList) {
      let k = 0;
      if (Array.isArray(exList)) exList.forEach(e => { if (e && e.id && e.name && TYPES[e.type] && !exById(e.id)) { exs.push(e); k++; } });
      if (Array.isArray(list)) list.forEach(s => { if (!s || !s.id || !s.pid || !s.date || !s.vals) return;
        const o = sheets.find(x => x.id === s.id);
        if (!o) { sheets.push(s); k++; } else if ((s.upd || 0) > (o.upd || 0)) { Object.assign(o, s); k++; } });
      saveEx(); saveSh(); return k;
    },
  };
})();

/* Boule-App: gemeinsame Daten über einen Gruppen-Code (Cloudflare Worker + D1).
 * Offline zuerst: alles bleibt im localStorage; Abgleich beim Start, beim Zurückkehren in die App,
 * kurz nach jeder Änderung und jede Minute. Änderungen werden über Hashes erkannt (kein Eingriff in die
 * übrigen Module nötig), gelöschte Einträge als „del“ gemeldet. Lizenz-Nr. und Kontakt bleiben auf dem Handy.
 */
(() => {
  'use strict';
  const A = window.BouleApp, $ = id => document.getElementById(id);
  const URL_DEFAULT = 'https://boule-sync.rsab1963.workers.dev';
  const PRIVATE = ['licence', 'contact'];
  const KINDS = [ // Art im Server ↔ Schlüssel im localStorage
    { k: 'player', key: 'players', t: 'arr' },
    { k: 'game', key: 'games', t: 'arr' },
    { k: 'training', key: 'trainings', t: 'arr' },
    { k: 'sheet', key: 'bogen', t: 'arr' },
    { k: 'plan', key: 'plans', t: 'obj' },
    { k: 'quiz', key: 'quizlt', t: 'obj' },
    { k: 'bogenEx', key: 'bogenEx', t: 'whole' },
  ];
  const KEYS = new Set(KINDS.map(x => x.key));
  const raw = { get: k => { try { const v = localStorage.getItem('boule.' + k); return v ? JSON.parse(v) : null; } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem('boule.' + k, JSON.stringify(v)); } catch { /* voll */ } } };
  let st = Object.assign({ code: '', url: URL_DEFAULT, since: 0, init: false, hashes: {}, last: 0, err: '' }, raw.get('sync') || {});
  const saveSt = () => raw.set('sync', st);

  // FNV-1a über das JSON – reicht zum Erkennen von Änderungen
  const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + s.length.toString(36); };
  const pub = (kind, o) => { if (kind !== 'player' || !o) return o; const c = { ...o }; PRIVATE.forEach(f => delete c[f]); return c; };

  // aktuelle lokale Einträge als Map "kind:id" → { kind, id, data, h }
  function local() {
    const m = new Map();
    for (const K of KINDS) {
      const v = raw.get(K.key);
      if (v == null) continue;
      const add = (id, data) => { if (!id) return; const d = pub(K.k, data); m.set(K.k + ':' + id, { kind: K.k, id: String(id), data: d, h: fnv(JSON.stringify(d)) }); };
      if (K.t === 'arr' && Array.isArray(v)) v.forEach(o => o && add(o.id, o));
      else if (K.t === 'obj' && typeof v === 'object') Object.entries(v).forEach(([id, o]) => add(id, o));
      else if (K.t === 'whole') add('all', v);
    }
    return m;
  }

  // Server-Einträge lokal übernehmen; force = auch lokal geänderte überschreiben (erster Abgleich)
  function apply(items, force) {
    if (!items.length) return 0;
    const loc = local(), store = {}, touched = new Set();
    const get = K => (K.key in store) ? store[K.key] : (store[K.key] = raw.get(K.key) ?? (K.t === 'arr' ? [] : K.t === 'obj' ? {} : null));
    let n = 0;
    for (const it of items) {
      const K = KINDS.find(x => x.k === it.kind); if (!K) continue;
      const key = it.kind + ':' + it.id, l = loc.get(key);
      const dirty = !!l && st.hashes[key] !== l.h;
      if (dirty && !force) continue; // lokale Änderung geht beim nächsten Upload hoch
      if (it.del) {
        if (l) { const v = get(K);
          if (K.t === 'arr') store[K.key] = v.filter(o => String(o && o.id) !== it.id);
          else if (K.t === 'obj') delete v[it.id]; else store[K.key] = null;
          touched.add(K.key); n++; }
        delete st.hashes[key]; continue;
      }
      const h = fnv(JSON.stringify(it.data));
      st.hashes[key] = h;
      if (l && l.h === h) continue;
      const v = get(K);
      if (K.t === 'arr') {
        const i = v.findIndex(o => String(o && o.id) === it.id);
        const keep = it.kind === 'player' && i >= 0 ? Object.fromEntries(PRIVATE.filter(f => v[i][f] != null).map(f => [f, v[i][f]])) : {};
        if (i >= 0) v[i] = { ...it.data, ...keep }; else v.push(it.data);
      } else if (K.t === 'obj') v[it.id] = it.data;
      else store[K.key] = it.data;
      touched.add(K.key); n++;
    }
    touched.forEach(k => raw.set(k, store[k]));
    if (touched.size) reloadAll();
    return n;
  }
  function reloadAll() {
    try { A.reload && A.reload(); } catch (e) { console.warn(e); }
    try { window.BouleTrainer && BouleTrainer.reload && BouleTrainer.reload(); } catch (e) { console.warn(e); }
    try { window.BouleBogen && BouleBogen.reload && BouleBogen.reload(); } catch (e) { console.warn(e); }
  }

  async function call(body) {
    const r = await fetch(st.url || URL_DEFAULT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(d.error || 'Fehler ' + r.status); e.status = r.status; throw e; }
    return d;
  }
  async function pull(items, since, force) {
    let got = 0, d = await call({ op: 'sync', code: st.code, since, items });
    got += apply(d.items, force);
    while (d.more) { d = await call({ op: 'sync', code: st.code, since: d.cursor, items: [] }); got += apply(d.items, force); }
    return { got, now: d.now };
  }

  let running = null, again = false, timer = null;
  async function sync() {
    if (!st.code || !navigator.onLine) return;
    if (running) { again = true; return running; }
    running = (async () => {
      try {
        let got = 0, sent = 0;
        if (!st.init) { // erst alles holen (Server gewinnt), dann Eigenes hochladen
          const r = await pull([], 0, true); got += r.got; st.since = r.now; st.init = true; saveSt();
        }
        const loc = local(), items = [];
        loc.forEach((l, key) => { if (st.hashes[key] !== l.h) items.push({ kind: l.kind, id: l.id, del: 0, data: l.data, _h: l.h, _k: key }); });
        Object.keys(st.hashes).forEach(key => { if (!loc.has(key)) { const [kind, ...rest] = key.split(':'); items.push({ kind, id: rest.join(':'), del: 1, _k: key }); } });
        const send = items.slice(0, 2500);
        const r = await pull(send.map(({ _h, _k, ...x }) => x), st.since, false);
        send.forEach(x => { if (x.del) delete st.hashes[x._k]; else st.hashes[x._k] = x._h; });
        sent = send.length; got += r.got; st.since = r.now; st.last = Date.now(); st.err = '';
        if (items.length > send.length) again = true;
        saveSt(); status(sent || got ? `${sent} gesendet, ${got} empfangen` : '');
      } catch (e) {
        st.err = e.message; saveSt(); status();
        if (e.status === 404) { /* Gruppe weg/Code falsch */ }
      } finally {
        running = null;
        if (again) { again = false; setTimeout(sync, 500); }
      }
    })();
    return running;
  }
  const soon = () => { clearTimeout(timer); timer = setTimeout(sync, 2500); };

  // jede Speicherung einer geteilten Liste löst einen Abgleich aus
  const origSet = A.LS.set.bind(A.LS);
  A.LS.set = (k, v) => { origSet(k, v); if (st.code && KEYS.has(k)) soon(); };

  /* ---------- Einstellungen ---------- */
  function status(extra) {
    const el = $('syncStatus'); if (!el) return;
    el.textContent = !st.code ? 'Nicht verbunden – Daten nur auf diesem Handy.'
      : st.err ? '⚠️ ' + st.err
      : st.last ? `☁️ Verbunden · zuletzt abgeglichen ${new Date(st.last).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}${extra ? ' · ' + extra : ''}`
      : '☁️ Verbunden · Abgleich läuft …';
    el.style.color = st.err ? '#b44a35' : '';
    $('syncCode').value = st.code; $('syncCode').disabled = !!st.code;
    $('syncJoin').classList.toggle('hide', !!st.code); $('syncNew').classList.toggle('hide', !!st.code);
    $('syncNow').classList.toggle('hide', !st.code); $('syncLeave').classList.toggle('hide', !st.code);
  }
  async function connect(create) {
    const code = $('syncCode').value.trim();
    if (code.length < 8) { alert('Der Gruppen-Code braucht mindestens 8 Zeichen. Tipp: drei Wörter, z. B. „Kugel-Sonne-Bruehl“.'); return; }
    try {
      if (create) await call({ op: 'create', code });
      else await call({ op: 'sync', code, since: Date.now() * 1000, items: [] }); // prüft nur, ob es die Gruppe gibt
    } catch (e) { alert(e.message); return; }
    st = { ...st, code, since: 0, init: false, hashes: {}, last: 0, err: '' }; saveSt(); status();
    await sync(); status();
    if (create) alert('Gruppe angelegt. Gib den Code an die anderen weiter – sie tragen ihn unter ⚙️ → „Gemeinsame Daten“ ein und tippen „Verbinden“.');
  }
  function mount() {
    if ($('syncBox')) return;
    const anchor = $('sWorker'); if (!anchor) return;
    anchor.insertAdjacentHTML('afterend', `<div id="syncBox" style="margin-top:14px;padding-top:10px;border-top:1px solid var(--sand-2)">
      <label class="f" for="syncCode">Gemeinsame Daten (Gruppen-Code)</label>
      <input class="f" id="syncCode" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="mind. 8 Zeichen">
      <p class="muted" id="syncStatus" style="margin:6px 0;font-size:13px"></p>
      <div class="row"><button type="button" class="btn" id="syncJoin">Verbinden</button><button type="button" class="btn" id="syncNew">Neue Gruppe anlegen</button>
        <button type="button" class="btn hide" id="syncNow">Jetzt abgleichen</button><button type="button" class="btn hide" id="syncLeave">Trennen</button></div>
      <p class="muted" style="margin:6px 0 0;font-size:12px">Alle mit dem Code sehen und ändern Spieler, Spiele, Trainings und Bögen. Lizenz-Nr. und Kontakt bleiben auf dem Handy.</p></div>`);
    $('syncJoin').onclick = () => connect(false);
    $('syncNew').onclick = () => connect(true);
    $('syncNow').onclick = async () => { await sync(); status(); };
    $('syncLeave').onclick = () => { if (!confirm('Von der Gruppe trennen? Die Daten bleiben auf diesem Handy, werden aber nicht mehr abgeglichen.')) return;
      st = { ...st, code: '', since: 0, init: false, hashes: {}, last: 0, err: '' }; saveSt(); status(); };
    status();
  }
  mount();
  $('btnSettings') && $('btnSettings').addEventListener('click', () => { mount(); status(); });

  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sync(); });
  window.addEventListener('online', () => sync());
  setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 60000);
  window.BouleSync = { sync, state: () => ({ code: !!st.code, last: st.last, err: st.err }), _st: () => st };
  sync();
})();

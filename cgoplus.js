/* CGO+ (10/12/2026) · módulo común de Propuesta de Valor, Biblioteca de Mensajes y Proceso de Gestión.
   Un solo archivo (vive en el repo proceso-de-gesti-n) y cada app lo carga con:
   <script>window.CGOPLUS_APP='pv'|'bib'|'pg'</script><script src="https://chriscgodistancianacional.github.io/Proceso-de-Gesti-n/cgoplus.js" defer></script>
   G3 «Mi día» · U1 enlaces entre apps · U2 buscador en las 3 apps · U3 aviso del supervisor (aviso.json) · U5 funciona sin internet (sw.js) */
(function () {
  if (window.__cgoplus) return; window.__cgoplus = 1;
  const APP = window.CGOPLUS_APP || 'pv';
  const BASE = 'https://chriscgodistancianacional.github.io/';
  const URL = { pv: BASE + 'Propuesta-de-Valor/', bib: BASE + 'Biblioteca-de-Mensajes/', pg: BASE + 'Proceso-de-Gesti-n/' };
  const NOM = { pv: '🏛️ Propuesta de Valor', bib: '💬 Biblioteca de Mensajes', pg: '🗺️ Proceso de Gestión' };
  const PG = URL.pg;
  const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };
  const getJ = u => fetch(u + (u.indexOf('?') < 0 ? '?' : '&') + 't=' + Math.floor(Date.now() / 6e4), { cache: 'no-cache' }).then(r => { if (!r.ok) throw 0; return r.json(); });

  // ---------- U5: sin internet, la app abre desde la copia guardada (imágenes con su peso real) ----------
  if ('serviceWorker' in navigator && /^https:$/.test(location.protocol)) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('sw.js').catch(() => {}); });
  }

  // ---------- estilos ----------
  const st = document.createElement('style'); st.id = 'cgoplusCss'; st.dataset.cgoTmp = '1';
  st.textContent = `
  .cgp-fab{position:fixed;left:14px;bottom:14px;z-index:9990;width:46px;height:46px;border-radius:50%;border:2px solid #E8B84A;background:#0E2240;color:#fff;font-size:20px;box-shadow:0 8px 22px rgba(0,0,0,.28);cursor:pointer}
  .cgp-fab:hover{background:#1B3560}
  .cgp-ov{position:fixed;inset:0;z-index:9995;background:rgba(14,34,64,.55);display:none;overflow:auto;padding:16px 10px 40px;font-family:Lexend,Inter,system-ui,sans-serif}
  .cgp-ov.on{display:block}
  .cgp-box{max-width:560px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.25);color:#0E2240}
  .cgp-hd{background:#0E2240;color:#fff;padding:12px 14px;display:flex;align-items:center;gap:8px}
  .cgp-hd input{flex:1;border:0;border-radius:999px;padding:11px 14px;font:inherit;font-size:16px;outline:none}
  .cgp-hd button{background:none;border:0;color:#fff;font-size:24px;cursor:pointer;padding:0 4px}
  .cgp-bd{padding:12px 14px 16px}
  .cgp-sec{font-size:12px;font-weight:700;color:#5B6B80;text-transform:uppercase;letter-spacing:.04em;margin:12px 0 6px}
  .cgp-dia{background:#F5F7FA;border-radius:12px;padding:12px}
  .cgp-dia .nm{font-weight:600;font-size:15px;margin-bottom:8px;display:flex;gap:8px;align-items:center}
  .cgp-dia select{font:inherit;font-size:14px;border:1px solid #D3DAE4;border-radius:999px;padding:6px 10px;max-width:100%}
  .cgp-k{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
  .cgp-k div{background:#fff;border-radius:10px;padding:8px 10px}
  .cgp-k b{display:block;font-size:22px;line-height:1.1}.cgp-k span{font-size:11.5px;color:#5B6B80}
  .cgp-dia .ft{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-size:12px;color:#6B7893;gap:8px;flex-wrap:wrap}
  .cgp-dia a{color:#0E2240;font-weight:600}
  .cgp-apps{display:flex;gap:8px;flex-wrap:wrap}
  .cgp-apps a{flex:1 1 150px;text-decoration:none;color:#0E2240;border:1px solid #D3DAE4;border-radius:12px;padding:10px 12px;font-size:14px;font-weight:600;text-align:center}
  .cgp-apps a.on{background:#FFF6E0;border-color:#F0D58C}
  .cgp-r{display:block;text-decoration:none;color:#0E2240;padding:9px 8px;border-radius:10px;border-bottom:1px solid #F0F2F5}
  .cgp-r:hover{background:#F5F7FA}
  .cgp-r b{font-size:14px;font-weight:600}.cgp-r small{display:block;color:#6B7893;font-size:12px;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .cgp-r i{font-style:normal;font-size:11px;border-radius:999px;padding:1px 7px;margin-right:6px;background:#EEF1F5}
  .cgp-av{position:relative;z-index:50;background:#FFF6DF;color:#5C4208;border-bottom:1px solid #F1D98F;padding:9px 40px 9px 14px;font-size:13.5px;text-align:center;font-family:Lexend,Inter,system-ui,sans-serif}
  .cgp-av b{font-weight:700}.cgp-av button{position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:0;font-size:18px;cursor:pointer;color:#5C4208}
  .cgp-flash{outline:3px solid #E8B84A !important;outline-offset:3px}
  body[data-cat="mapa"] .cgp-fab{bottom:76px}
  @media print{.cgp-fab,.cgp-av{display:none !important}}`;
  document.head.appendChild(st);

  // ---------- panel 🧭 ----------
  const fab = document.createElement('button'); fab.className = 'cgp-fab'; fab.title = 'Mi día · buscar en las 3 apps'; fab.setAttribute('aria-label', 'Mi día y buscador'); fab.textContent = '🧭';
  const ov = document.createElement('div'); ov.className = 'cgp-ov';
  ov.innerHTML = `<div class="cgp-box" role="dialog" aria-modal="true"><div class="cgp-hd"><input type="search" placeholder="🔍 Busca en las 3 apps: precio, examen, Nexus…" aria-label="Buscar en las 3 apps"><button aria-label="Cerrar">×</button></div><div class="cgp-bd"><div class="cgp-res"></div><div class="cgp-home"><div class="cgp-sec">☀️ Mi día</div><div class="cgp-dia">Cargando…</div><div class="cgp-sec">Ir a</div><div class="cgp-apps">${['pv', 'bib', 'pg'].map(a => `<a href="${URL[a]}" class="${a === APP ? 'on' : ''}">${NOM[a]}</a>`).join('')}</div></div></div></div>`;
  fab.dataset.cgoTmp = ov.dataset.cgoTmp = '1'; document.body.appendChild(fab); document.body.appendChild(ov);
  const inp = ov.querySelector('input'), res = ov.querySelector('.cgp-res'), home = ov.querySelector('.cgp-home');
  const cerrar = () => ov.classList.remove('on');
  ov.querySelector('.cgp-hd button').onclick = cerrar;
  ov.addEventListener('click', e => { if (e.target === ov) cerrar(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });
  fab.onclick = () => { ov.classList.add('on'); miDia(); setTimeout(() => inp.focus(), 50); };

  // ---------- G3: Mi día ----------
  let IDX = null, SIM = null;
  function quienSoy(ases) {
    const s = ls('cgo_sim_asesor'); if (s && ases.some(a => a.s === s)) return s;
    const n = norm(ls('cgo_advisor_name')); if (!n) return '';
    const w = n.split(/\s+/).filter(x => x.length > 2);
    let best = '', bp = 0;
    ases.forEach(a => { const t = norm(a.n + ' ' + a.d).split(/\s+/); const p = w.filter(x => t.includes(x)).length; if (p > bp) { bp = p; best = a.s; } });
    return bp ? best : '';
  }
  function miDia() {
    const box = ov.querySelector('.cgp-dia');
    Promise.all([IDX || getJ(PG + 'fichas/index.json'), SIM || getJ(PG + 'sim/datos.json')]).then(([idx, sim]) => {
      IDX = idx; SIM = sim;
      const ases = (idx.asesores || []).slice().sort((a, b) => a.d.localeCompare(b.d));
      const slug = quienSoy(ases);
      const sel = `<select aria-label="¿Quién eres?">${slug ? '' : '<option value="">¿Quién eres?</option>'}${ases.map(a => `<option value="${a.s}" ${a.s === slug ? 'selected' : ''}>${esc(a.d)} · ${esc(a.sede)}</option>`).join('')}</select>`;
      if (!slug) { box.innerHTML = `<div class="nm">👤 ${sel}</div><div style="font-size:13px;color:#5B6B80">Elige tu nombre para ver tu avance del día.</div>`; }
      else {
        const a = (sim.a || {})[slug] || { ll: {}, pre: {} };
        const hoy = new Date(Date.now() - 5 * 3600e3).toISOString().slice(8, 10);
        const pre = a.pre || {}, ll = a.ll || {};
        const preMes = Object.values(pre).reduce((x, y) => x + (+y || 0), 0);
        const dias = Object.keys(ll).filter(d => d < hoy).sort(); const ult = dias[dias.length - 1];
        box.innerHTML = `<div class="nm">👤 ${sel}</div><div class="cgp-k"><div><b>${+pre[hoy] || 0}</b><span>✍️ PRE hoy</span></div><div><b>${preMes}</b><span>✍️ PRE del mes</span></div><div><b>${ult ? ll[ult] : '—'}</b><span>📞 llamadas ${ult ? 'el ' + ult : ''}</span></div></div><div class="ft"><span>Corte ${esc(sim.corte || '')}</span><a href="${PG}#ficha">🪪 Ver mi ficha →</a></div>`;
      }
      box.querySelector('select').onchange = e => { ls('cgo_sim_asesor', e.target.value || null); const a = ases.find(x => x.s === e.target.value); if (a && !ls('cgo_advisor_name')) ls('cgo_advisor_name', a.d); miDia(); };
    }).catch(() => { box.innerHTML = '<span style="font-size:13px;color:#6B7893">Sin conexión: tu avance se verá cuando vuelva internet.</span>'; });
  }

  // ---------- U2: buscador en las 3 apps (buscar.json + lo que tiene esta app) ----------
  let IDXB = null;
  function enlace(it) { return it.a === APP ? '#' + it.h : URL[it.a] + '#' + it.h; }
  function buscar(q) {
    const t = norm(q).trim();
    if (t.length < 2) { res.innerHTML = ''; home.style.display = ''; return; }
    home.style.display = 'none';
    const go = () => {
      const ws = t.split(/\s+/);
      const L = IDXB.filter(it => { const h = it._n || (it._n = norm(it.t + ' ' + it.g + ' ' + it.x)); return ws.every(w => h.includes(w)); })
        .sort((a, b) => (norm(b.t).includes(t) - norm(a.t).includes(t)) || ((b.a === APP) - (a.a === APP))).slice(0, 30);
      res.innerHTML = L.length ? L.map(it => `<a class="cgp-r" href="${enlace(it)}" data-a="${it.a}"><b><i>${NOM[it.a].split(' ')[0]}</i>${esc(it.t)}</b><small>${esc(it.g)}${it.x ? ' · ' + esc(it.x) : ''}</small></a>`).join('') : '<p style="color:#6B7893;font-size:13px">No encontré nada con esa palabra. Prueba con otra.</p>';
      res.querySelectorAll('a[data-a="' + APP + '"]').forEach(a => a.onclick = e => { e.preventDefault(); cerrar(); ir(a.getAttribute('href').slice(1)); });
    };
    if (IDXB) return go();
    res.innerHTML = '<p style="font-size:13px;color:#6B7893">Buscando…</p>';
    getJ(PG + 'buscar.json').then(d => { IDXB = d.items || []; go(); }).catch(() => { res.innerHTML = '<p style="font-size:13px;color:#6B7893">Sin conexión para buscar en las otras apps.</p>'; });
  }
  let tmo; inp.addEventListener('input', () => { clearTimeout(tmo); tmo = setTimeout(() => buscar(inp.value), 180); });

  // ---------- U1: abrir lo que llega por enlace (#cgo-msg= · #cgo-buscar= · #cgo-ir=) ----------
  function flash(el) { if (!el) return; el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('cgp-flash'); setTimeout(() => el.classList.remove('cgp-flash'), 2200); }
  function ir(h) {
    const m = /^cgo-(msg|buscar|ir)=(.*)$/.exec(h || ''); if (!m) return;
    const k = m[1], v = decodeURIComponent(m[2]);
    try {
      if (APP === 'bib') {
        if (k === 'msg' && typeof appData !== 'undefined') { const msg = appData.mensajes.find(x => x.id === v); if (msg) { selectCategory(msg.catId); setTimeout(() => flash(document.querySelector('.msg-card[data-id="' + v + '"]')), 150); } }
        else if (k === 'buscar') { const s = document.getElementById('searchInput'); s.value = v; onSearch(); }
      } else if (APP === 'pv') {
        if (k === 'buscar' && window.pvIrFicha) pvIrFicha(v);
      } else if (APP === 'pg') {
        if (k === 'ir') { if (window.showView) showView('mapa'); setTimeout(() => { const b = document.getElementById(v === 'proceso' ? 'pgpProc' : 'pgpJour'); if (b) b.click(); }, 300); }
      }
    } catch (e) {}
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  const arrancar = () => setTimeout(() => ir(location.hash.slice(1)), 600);
  if (document.readyState === 'complete') arrancar(); else window.addEventListener('load', arrancar);
  window.addEventListener('hashchange', () => ir(location.hash.slice(1)));

  // ---------- U3: aviso del supervisor (aviso.json: {id, texto, hasta:'AAAA-MM-DD', apps:['pv','bib','pg']}) ----------
  getJ(PG + 'aviso.json').then(av => {
    if (!av || !av.texto) return;
    if (av.apps && av.apps.length && av.apps.indexOf(APP) < 0) return;
    const hoy = new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10);
    if (av.hasta && hoy > av.hasta) return;
    const id = 'cgo_aviso_' + (av.id || av.texto.length); if (ls(id)) return;
    const d = document.createElement('div'); d.className = 'cgp-av'; d.dataset.cgoTmp = '1'; d.innerHTML = '📣 ' + esc(av.texto).replace(/\*([^*]+)\*/g, '<b>$1</b>') + '<button aria-label="Cerrar aviso">×</button>';
    d.querySelector('button').onclick = () => { ls(id, '1'); d.remove(); };
    document.body.insertBefore(d, document.body.firstChild);
  }).catch(() => {});
})();

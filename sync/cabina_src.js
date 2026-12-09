/* ==== CABINA (prueba 08/12/2026): la ficha del asesor como tablero de avión ====
   Lee fichas/<slug>.html (la misma ficha del supervisor), saca sus indicadores y los dibuja en 3 frentes:
   Gestión · Atención · Seguimiento, con 2 tacómetros (Matrículas y Postulantes), un panel de alertas
   ordenado de peor a mejor y, debajo, lo que no se repite de la ficha: fortalezas, foco e información adicional. */
(function () {
    const KEY = 'cgo_ficha_asesor';
    let idx = null, slug = '', cache = {};
    const $ = id => document.getElementById(id);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const num = s => { const m = String(s == null ? '' : s).replace(/\s/g, '').replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? parseFloat(m[0]) : null; };
    const txt = el => el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
    const COL = { ok: '#3ecf8e', warn: '#f5b83d', bad: '#ff6b6b', na: '#6b7690' };
    const ORD = { bad: 0, warn: 1, ok: 2, na: 3 };

    // ---------- reloj SVG (240°, 0 = arriba) ----------
    function pt(cx, cy, r, a) { const t = (a - 90) * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; }
    function arc(cx, cy, r, a0, a1) { const p0 = pt(cx, cy, r, a0), p1 = pt(cx, cy, r, a1); return `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A${r} ${r} 0 ${(a1 - a0) > 180 ? 1 : 0} 1 ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`; }
    function dial(o) {
        // o: {s, f (0..1), col, big, unit, marker (0..1), ticks, sw, needle, red (0..1 desde donde va rojo)}
        const s = o.s, c = s / 2, sw = o.sw || s * 0.075, r = c - sw - 3, sweep = o.sweep || 240, a0 = -sweep / 2, f = Math.max(0, Math.min(1, o.f || 0)), av = a0 + sweep * f;
        let h = `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" role="img" aria-label="${esc(o.label || '')}: ${esc(o.big)}">`;
        h += `<path d="${arc(c, c, r, a0, sweep / 2)}" fill="none" stroke="#25304d" stroke-width="${sw}" stroke-linecap="round"/>`;
        if (o.red != null) h += `<path d="${arc(c, c, r, a0 + sweep * o.red, sweep / 2)}" fill="none" stroke="#ff6b6b" stroke-opacity=".28" stroke-width="${sw}"/>`;
        if (f > 0.004) h += `<path d="${arc(c, c, r, a0, av)}" fill="none" stroke="${o.col}" stroke-width="${sw}" stroke-linecap="round"/>`;
        const tk = o.ticks || 10;
        for (let i = 0; i <= tk; i++) { const a = a0 + sweep * i / tk, p = pt(c, c, r - sw * 0.95, a), q = pt(c, c, r - sw * 0.95 - (i % 5 === 0 ? s * 0.06 : s * 0.03), a); h += `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="#8a96b5" stroke-width="${i % 5 === 0 ? 2 : 1}"/>`; }
        if (o.marker != null) { const a = a0 + sweep * Math.max(0, Math.min(1, o.marker)), p = pt(c, c, r + sw * 0.8, a), q = pt(c, c, r - sw * 0.8, a); h += `<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="#f2f4fa" stroke-width="3" stroke-linecap="round"/>`; }
        if (o.needle !== false) { const p = pt(c, c, r - sw * 1.7, av); h += `<line x1="${c}" y1="${c}" x2="${p[0].toFixed(1)}" y2="${p[1].toFixed(1)}" stroke="${o.col}" stroke-width="${Math.max(2, s * 0.02).toFixed(1)}" stroke-linecap="round"/><circle cx="${c}" cy="${c}" r="${(s * 0.04).toFixed(1)}" fill="#f2f4fa"/>`; }
        const fs = o.fs || s * 0.2, yb = c + s * (o.needle === false ? 0.07 : 0.24);
        h += `<text x="${c}" y="${yb.toFixed(0)}" text-anchor="middle" font-size="${fs.toFixed(0)}" font-weight="700" fill="#f2f4fa" font-family="Lexend,sans-serif">${esc(o.big)}</text>`;
        if (o.unit) h += `<text x="${c}" y="${(yb + fs * 0.6).toFixed(0)}" text-anchor="middle" font-size="${(fs * 0.34).toFixed(0)}" fill="#9aa6c4" font-family="Lexend,sans-serif">${esc(o.unit)}</text>`;
        return h + '</svg>';
    }
    // barra vertical tipo instrumento de motor (meta = rayita)
    function vbar(v, meta, est, label) {
        const h = Math.max(2, Math.min(100, v || 0));
        return `<div class="cb-vb"><div class="cb-vbt"><i style="height:${h}%;background:${COL[est]}"></i><u style="bottom:${meta}%"></u></div><b style="color:${COL[est]}">${v == null ? '—' : Math.round(v) + '%'}</b><span>${esc(label)}</span></div>`;
    }

    // ---------- lectura de la ficha ----------
    function estDe(el) { const e = el && el.querySelector('.fx-sem'); if (!e) return 'na'; return e.classList.contains('ok') ? 'ok' : e.classList.contains('bad') ? 'bad' : 'warn'; }
    function leer(html) {
        const d = new DOMParser().parseFromString(html, 'text/html'), D = {};
        D.nombre = txt(d.querySelector('.v2nm b')); const sm = d.querySelectorAll('.v2nm small'); D.full = txt(sm[0]); D.sub = txt(sm[1]);
        const bd = d.querySelectorAll('.v2bdg > div'); D.rank = txt(bd[0] && bd[0].querySelector('b')); D.rankDe = txt(bd[0] && bd[0].querySelector('small')); D.nivel = txt(bd[1] && bd[1].querySelector('small'));
        D.k = {};
        d.querySelectorAll('.v2k .v2t').forEach(t => { const k = txt(t.querySelector('span')); D.k[k] = { b: txt(t.querySelector('b')), sm: txt(t), html: t.innerHTML }; });
        const km = Object.keys(D.k).find(k => /Matr/i.test(k)), kc = Object.keys(D.k).find(k => /Calidad/i.test(k)), kr = Object.keys(D.k).find(k => /Ritmo/i.test(k)), kp = Object.keys(D.k).find(k => /PRE/.test(k));
        const mb = km ? D.k[km].b : ''; const mm = mb.match(/(\d+)\s*\/\s*(\d+)/); D.mat = mm ? +mm[1] : null; D.meta = mm ? +mm[2] : null;
        const pr = km ? D.k[km].sm.match(/proyecci[oó]n\s*(\d+)/i) : null; D.proy = pr ? +pr[1] : null;
        D.cal = kc ? num(D.k[kc].b) : null; const cu = kc ? D.k[kc].sm.match(/última llamada\s*(\d+)/) : null; D.calUlt = cu ? +cu[1] : null;
        D.ritmo = kr ? num(D.k[kr].b) : null; const nc = kr ? D.k[kr].sm.match(/necesitas\s*([\d.,]+)/) : null; D.nec = nc ? num(nc[1]) : null; const eq = kr ? D.k[kr].sm.match(/equipo\s*([\d.,]+)/) : null; D.eqRitmo = eq ? num(eq[1]) : null;
        D.pm = kp ? num(D.k[kp].b) : null; const pmm = kp ? D.k[kp].sm.match(/meta\s*([\d.,]+)/) : null; D.pmMeta = pmm ? num(pmm[1]) : null;
        // cualidades (VOL, PRG, FRE, RIT, CIE, CHT, DIS, FDC)
        D.q = {};
        d.querySelectorAll('.v2a.v2m').forEach(r => {
            const k = txt(r.querySelector('.fak')); if (!k) return;
            const b = r.querySelector('b'); const nm = b ? (b.childNodes[0] ? b.childNodes[0].textContent.trim() : txt(b)) : k;
            const w = r.querySelector('.cb span'); const fr = w ? num(w.style.width) / 100 : null;
            const lv = r.querySelector('.v2lv'); D.q[k] = { n: nm, d: txt(b && b.querySelector('small')), v: txt(lv && lv.querySelector('b')), m: txt(lv && lv.querySelector('small')).replace(/^\/\s*/, ''), f: fr, e: estDe(r) };
        });
        // puntualidad
        D.punt = num(txt(d.querySelector('.v2pp')));
        // calidad por etapa
        D.et = [];
        d.querySelectorAll('.v3q').forEach(q => { const n = txt(q.querySelector('.v3qh b')); const i = q.querySelector('.v3qb i'); const v = i ? num(i.style.width) : null; if (n) D.et.push({ n, v }); });
        const all = txt(d.body);
        const tq = all.match(/TÉCNICAS\s*(\d+)\s*de\s*(\d+)/i); D.tec = tq ? [+tq[1], +tq[2]] : null;
        const ck = all.match(/CHECKLIST\s*·\s*(\d+)\s*DE\s*(\d+)/i); D.chk = ck ? [+ck[1], +ck[2]] : null;
        // embudo del mes y pasos
        D.emb = []; d.querySelectorAll('.v3frow').forEach(r => D.emb.push({ n: txt(r.querySelector('span')), v: num(txt(r.querySelector('b'))) }));
        D.pasos = []; d.querySelectorAll('.v3fpass').forEach(p => { const m = txt(p).match(/pasa el\s*([\d.,]+)\s*%\s*·\s*meta\s*([\d.,]+)/); if (m) D.pasos.push([num(m[1]), num(m[2])]); });
        const pe = all.match(/(\d+)\s*por empujar\s*([^.]*?ING)/); D.empujar = pe ? { n: +pe[1], d: pe[2].trim() } : null;
        // semana vs pasada
        D.sem = []; d.querySelectorAll('.v3tvt').forEach(t => { const n = txt(t.querySelector('.v3tvh b')); const bs = t.querySelectorAll('.v3tvg small, .v3tvg > b'); D.sem.push({ n, ant: num(txt(bs[0])), act: num(txt(bs[1])), est: txt(t.querySelector('.v3tvh span')) }); });
        // tiempo de mercado
        const ttm = all.match(/Time to market[^0-9]*?(\d+)\s*d\s*[^·]*·?[^0-9]*Meta\s*(\d+)\s*d/i); D.ttm = ttm ? [+ttm[1], +ttm[2]] : null;
        // en qué uso mi tiempo (texto del svg)
        D.tiempo = [];
        const sv = Array.from(d.querySelectorAll('svg')).find(s => /Leads recientes/.test(s.textContent));
        if (sv) { const t = Array.from(sv.querySelectorAll('text')).map(x => x.textContent.trim()); for (let i = 0; i < t.length; i++) { if (/^meta\s/.test(t[i]) && i > 0) { const nombre = t[i - 1]; const vs = []; for (let j = i + 1; j < t.length && /^\d+(\.\d+)?\s*%$/.test(t[j]); j++) vs.push(num(t[j])); D.tiempo.push({ n: nombre, meta: t[i], top: vs.length ? vs[0] : null, tu: vs.length > 1 ? vs[1] : null }); } } }
        // mi resumen en 6 puntos
        D.resumen = [];
        const sr = Array.from(d.querySelectorAll('svg')).find(s => /Auditor/.test(s.getAttribute('aria-label') || ''));
        if (sr) { const t = Array.from(sr.querySelectorAll('text')).map(x => x.textContent.trim()); ['Avance de mi meta', 'Mi gestión del día a día', 'Cómo avanzan mis clientes', 'Calidad de mis llamadas', 'A quién llamo', 'Cómo trabajo mis chats'].forEach(n => { const i = t.indexOf(n); if (i >= 0) { const v = t.slice(i + 1, i + 4).find(x => /^\d+$/.test(x) || /sin datos/.test(x)); D.resumen.push({ n, v: v && /^\d+$/.test(v) ? +v : null }); } }); }
        // fortalezas y foco (se reusan tal cual, en texto)
        D.bien = []; const cb = Array.from(d.querySelectorAll('.v3c')).find(c => /Lo que haces bien/.test(txt(c.querySelector('h4'))));
        if (cb) cb.querySelectorAll('.v3it').forEach(it => D.bien.push({ t: txt(it.querySelector('.v3ith b')), d: txt(it.querySelector('small')) }));
        D.sigue = cb ? Array.from(cb.querySelectorAll('.v3ul li')).map(txt) : [];
        D.foco = []; const cf = Array.from(d.querySelectorAll('.v3c')).find(c => /foco esta semana/.test(txt(c.querySelector('h4'))));
        if (cf) cf.querySelectorAll('.v3f').forEach(f => { const pasos = Array.from(f.querySelectorAll('li, p')).map(txt).filter(Boolean); D.foco.push({ t: txt(f.querySelector('.v3fh b')), dato: txt(f.querySelector('.v3fh em')), meta: (txt(f).match(/Meta de la semana:\s*(.+)$/) || [])[1] || '', pasos: pasos.slice(0, 3), guion: txt(f.querySelector('q, blockquote, .v3fq')) }); });
        D.plan = txt(Array.from(d.querySelectorAll('.v3sec')).find(s => /Mi plan/.test(txt(s))) ? Array.from(d.querySelectorAll('.v3sec')).find(s => /Mi plan/.test(txt(s))).querySelector('p') : null);
        return D;
    }

    // ---------- armado de los frentes (cabina v2 · 08/12 noche) ----------
    function frentes(D) {
        const q = D.q, I = (k, n, extra) => q[k] ? Object.assign({ k, n: n || q[k].n, v: q[k].v, m: q[k].m, f: q[k].f, e: q[k].e }, extra || {}) : null;
        const pasoE = (v, m) => v == null ? 'na' : v >= m ? 'ok' : v >= m - 5 ? 'warn' : 'bad';
        const P = D.pasos;
        const G = [I('VOL', 'Llamadas por día'), I('RIT', 'Ritmo de PRE'), I('DIS', 'Time out'), I('FDC', 'Fuera de cola'), I('CHT', 'Chats que preinscribe')].filter(Boolean);
        const A = D.et.map(e => ({ n: e.n, v: e.v, m: 85, e: e.v == null ? 'na' : e.v >= 85 ? 'ok' : e.v >= 75 ? 'warn' : 'bad' }));
        const S = [I('PRG', 'Programa'), I('FRE', 'Leads recientes'), I('CIE', 'Cierre de PRE')].filter(Boolean);
        const C = [['PRE → POS', P[0]], ['POS → ING', P[1]], ['ING → MAT', P[2]]].filter(x => x[1]).map(x => ({ n: x[0], v: x[1][0], m: x[1][1], e: pasoE(x[1][0], x[1][1]) }));
        const punt = D.punt != null ? { n: 'Puntualidad', v: D.punt + '%', e: D.punt >= 95 ? 'ok' : D.punt >= 85 ? 'warn' : 'bad' } : null;
        const ttm = D.ttm ? { n: 'Time to market', v: D.ttm[0], m: D.ttm[1], e: D.ttm[0] <= D.ttm[1] ? 'ok' : D.ttm[0] <= D.ttm[1] * 2 ? 'warn' : 'bad' } : null;
        return { G, A, S, C, punt, ttm };
    }
    function alertas(F, D) {
        const L = [];
        F.G.forEach(x => L.push({ fr: 'Gestión', n: x.n, v: x.v, m: x.m, e: x.e }));
        if (F.punt) L.push({ fr: 'Gestión', n: 'Puntualidad', v: F.punt.v, m: '100%', e: F.punt.e });
        F.A.forEach(x => L.push({ fr: 'Atención', n: x.n, v: x.v == null ? '—' : x.v + '%', m: '85%', e: x.e }));
        F.S.forEach(x => L.push({ fr: 'Seguimiento', n: x.n, v: x.v, m: x.m, e: x.e }));
        F.C.forEach(x => L.push({ fr: 'Seguimiento', n: x.n, v: x.v + '%', m: x.m + '%', e: x.e }));
        if (F.ttm) L.push({ fr: 'Seguimiento', n: 'Time to market', v: F.ttm.v + ' d', m: F.ttm.m + ' d', e: F.ttm.e });
        return L.sort((a, b) => ORD[a.e] - ORD[b.e]);
    }
    // horizonte artificial: cabeceo = promedio vs meta 85 · alabeo = cierre/solución vs confianza/indagación
    function horizonte(A, prom) {
        const vs = A.map(a => a.v).filter(v => v != null);
        const av = prom != null ? prom : (vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : 85);
        const p = A.map(a => a.v == null ? av : a.v);
        const roll = Math.max(-28, Math.min(28, ((p[2] || av) + (p[3] || av)) / 2 - ((p[0] || av) + (p[1] || av)) / 2)) * 0.9;
        const pitch = Math.max(-46, Math.min(46, (av - 85) * 2.4));
        const lvl = Math.abs(roll) < 5 && av >= 85 ? 'ok' : av >= 75 ? 'warn' : 'bad';
        let h = `<svg viewBox="0 0 220 220" class="cb2-ai" role="img" aria-label="Horizonte de calidad"><defs><clipPath id="cbAiC"><circle cx="110" cy="110" r="92"/></clipPath>
          <linearGradient id="cbSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f6fd1"/><stop offset="1" stop-color="#6fb6ff"/></linearGradient>
          <linearGradient id="cbGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a6a3a"/><stop offset="1" stop-color="#5b3a1d"/></linearGradient></defs>
          <g clip-path="url(#cbAiC)"><g transform="rotate(${(-roll).toFixed(1)} 110 110) translate(0 ${pitch.toFixed(1)})">
          <rect x="-120" y="-200" width="460" height="310" fill="url(#cbSky)"/><rect x="-120" y="110" width="460" height="320" fill="url(#cbGr)"/>
          <line x1="-120" y1="110" x2="340" y2="110" stroke="#fff" stroke-width="2.5"/>`;
        [-30, -20, -10, 10, 20, 30].forEach(t => { const y = 110 - t * 1.6, w = Math.abs(t) % 20 === 0 ? 46 : 26; h += `<line x1="${110 - w / 2}" y1="${y}" x2="${110 + w / 2}" y2="${y}" stroke="#fff" stroke-opacity=".8" stroke-width="1.5"/>`; });
        h += `</g></g><circle cx="110" cy="110" r="92" fill="none" stroke="#0b1020" stroke-width="6"/>
          <path d="M60 112 H95 L102 120 M118 120 L125 112 H160" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="110" cy="112" r="4" fill="#ffd23f"/>
          <path d="M110 22 l-7 12 h14 z" fill="#ffd23f"/></svg>`;
        return { svg: h, lvl, txt: lvl === 'ok' ? 'Vuelo nivelado: tu calidad está pareja y en meta' : roll > 6 ? 'Se inclina: tu inicio (confianza e indagación) está más bajo que tu cierre' : roll < -6 ? 'Se inclina: tu solución y cierre están más bajos que tu inicio' : av < 85 ? 'Nariz abajo: tu promedio está bajo la meta de 85 %' : 'Casi nivelado' };
    }
    // árbol de técnicas (juego): se desbloquean por paso de la venta
    let TEC = null;
    async function tecnicas() { if (TEC) return TEC; try { const r = await fetch('tecnicas.json?v=' + Date.now(), { cache: 'no-store' }); TEC = await r.json(); } catch (e) { TEC = { pasos: [], asesores: {} }; } return TEC; }
    const nz = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    function arbol(D, A, T) {
        if (!T || !T.pasos || !T.pasos.length) return '';
        const mio = (T.asesores || {})[nz(D.full)] || (T.asesores || {})[nz(D.nombre)] || [];
        const tiene = t => mio.some(x => nz(x) === nz(t.t));
        let peor = 0; A.forEach((a, i) => { if (a.v != null && (A[peor].v == null || a.v < A[peor].v)) peor = i; });
        let sug = null; const pd = T.pasos[peor] || T.pasos[0]; if (pd) sug = pd.tec.find(t => !tiene(t));
        const tot = T.pasos.reduce((a, p) => a + p.tec.length, 0), ya = T.pasos.reduce((a, p) => a + p.tec.filter(tiene).length, 0);
        const col = T.pasos.map((p, i) => {
            const n = p.tec.filter(tiene).length, cal = A[i] ? A[i].v : null;
            return `<div class="cb2-tc"><div class="cb2-tch"><em>${i + 1}</em><div><b>${esc(p.n)}</b><small>pesa ${p.peso} % · calidad ${cal == null ? '—' : cal + ' %'}</small></div><span>${n}/${p.tec.length}</span></div>
              <div class="cb2-tcb"><i style="width:${Math.round(n / p.tec.length * 100)}%"></i></div>
              <div class="cb2-nodes">${p.tec.map(t => { const ok = tiene(t), s = sug && t.t === sug.t; return `<div class="cb2-nd ${ok ? 'on' : s ? 'next' : ''}"><span class="ic">${ok ? esc(t.e) : s ? '🎯' : '🔒'}</span><span class="tt">${esc(t.c || t.t)}</span>${s ? '<small>siguiente a desbloquear</small>' : ''}</div>`; }).join('')}</div></div>`;
        }).join('');
        return `<div class="cb2-tree" id="cabTree" hidden><div class="cb2-trh"><div><div class="cb-eye">MODO CARRERA · ÁRBOL DE TÉCNICAS</div><h3>Desbloquea tus técnicas, paso a paso</h3>
            <p>Cada técnica se desbloquea cuando calidad o tu supervisor confirman que la usas bien en tus llamadas. Empieza por el paso donde tu calidad está más baja${sug ? `: <b>${esc(sug.c || sug.t)}</b>` : ''}.</p></div>
            <div class="cb2-xp"><b>${ya}<small> / ${tot}</small></b><span>técnicas desbloqueadas</span><div><i style="width:${Math.round(ya / tot * 100)}%"></i></div></div></div>
            <div class="cb2-tcs">${col}</div></div>`;
    }

    // ---------- pintado ----------
    function pintar(D) {
        const F = frentes(D), AL = alertas(F, D), T = TEC;
        const hoy = new Date(), dm = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate(), dia = hoy.getDate();
        const embPos = (D.emb.find(e => /POSTUL/i.test(e.n)) || {}).v;
        const metaPos = D.meta ? D.meta * 2 : null, proyPos = embPos != null ? Math.round(embPos / Math.max(1, dia) * dm) : null;
        const ins = (inner, cls) => `<div class="cb2-ins ${cls || ''}">${inner}</div>`;
        const big = (v, meta, proy, col, lab, unit) => ins(dial({ s: 250, f: meta ? v / meta : 0, col, big: v == null ? '—' : v, unit, marker: meta && proy != null ? proy / meta : null, ticks: 20, sw: 16, fs: 58, label: lab }) +
            `<b style="color:${col}">${lab}</b><small>${meta ? Math.round((v || 0) / meta * 100) + ' % de ' + meta : ''}${proy != null ? ' · proyecta ' + proy : ''}</small>`, 'big');
        const mini = (x, s) => ins(dial({ s: s || 112, f: x.f == null ? 0 : x.f, col: COL[x.e], big: x.v, ticks: 4, sw: 8, fs: 19, label: x.n }) + `<b>${esc(x.n)}</b><small>meta ${esc(x.m)}</small>`, 'mini ' + x.e);
        const bad = AL.filter(a => a.e === 'bad'), top3 = (bad.length ? bad : AL.filter(a => a.e === 'warn')).slice(0, 3);
        const cnt = { ok: 0, warn: 0, bad: 0 }; AL.forEach(a => { if (cnt[a.e] != null) cnt[a.e]++; });
        const hz = horizonte(F.A, D.cal);
        const calE = D.cal == null ? 'na' : D.cal >= 85 ? 'ok' : D.cal >= 75 ? 'warn' : 'bad';
        const tot = T && T.pasos ? T.pasos.reduce((a, p) => a + p.tec.length, 0) : (D.tec ? D.tec[1] : 0);
        const mio = T && T.asesores ? ((T.asesores[nz(D.full)] || T.asesores[nz(D.nombre)] || []).length) : (D.tec ? D.tec[0] : 0);
        const ttmG = F.ttm ? ins(dial({ s: 112, f: Math.min(1, F.ttm.v / Math.max(1, F.ttm.m * 4)), col: COL[F.ttm.e], big: F.ttm.v + ' d', ticks: 4, sw: 8, fs: 19, marker: 0.25, label: 'Time to market' }) + `<b>Time to market</b><small>meta ${F.ttm.m} d · menos es mejor</small>`, 'mini ' + F.ttm.e) : '';
        const thr = F.C.map(c => `<div class="cb2-thr ${c.e}"><div class="cb2-thrt"><i style="height:${Math.max(3, Math.min(100, c.v))}%"></i><u style="bottom:${Math.min(100, c.m)}%"><em>meta ${c.m}%</em></u></div><b>${c.v}%</b><span>${esc(c.n)}</span></div>`).join('');
        const semMax = Math.max(1, ...D.sem.map(s => Math.max(s.ant || 0, s.act || 0)));
        const sem = D.sem.length ? `<div class="cb2-mfd"><div class="cb2-mfh"><b>SEMANA ACTUAL vs PASADA</b><span><i class="a"></i>esta semana <i class="p"></i>pasada</span></div>${D.sem.map(s => {
            const up = (s.act || 0) >= (s.ant || 0); return `<div class="cb2-sr"><span>${esc(s.n)}</span><div class="cb2-sb"><i class="p" style="width:${Math.round((s.ant || 0) / semMax * 100)}%"></i><i class="a ${up ? 'ok' : 'bad'}" style="width:${Math.round((s.act || 0) / semMax * 100)}%"></i></div><b class="${up ? 'ok' : 'bad'}">${s.act == null ? '—' : s.act}<small> vs ${s.ant == null ? '—' : s.ant}</small></b></div>`; }).join('')}</div>` : '';
        const focoT = D.foco && D.foco[0] ? D.foco[0].t : '';
        const cab = `<div class="cb2">
          <div class="cb2-wind">
            <svg class="cb2-sky" viewBox="0 0 1600 300" preserveAspectRatio="none" aria-hidden="true"><defs>
              <linearGradient id="cbW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1b3d"/><stop offset=".55" stop-color="#3b5ea8"/><stop offset=".78" stop-color="#f2a65a"/><stop offset="1" stop-color="#2a2140"/></linearGradient>
              <radialGradient id="cbSun" cx=".5" cy=".78" r=".35"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".9"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient></defs>
              <rect width="1600" height="300" fill="url(#cbW)"/><rect width="1600" height="300" fill="url(#cbSun)"/>
              <path d="M0 236 Q400 222 800 230 T1600 226 V300 H0z" fill="#1b1730"/>
              <path d="M760 300 L792 232 H808 L840 300z" fill="#2e2c44"/><path d="M800 238 V246 M800 254 V266 M800 276 V296" stroke="#f2f4fa" stroke-width="3" opacity=".7"/>
              <g fill="#fff" opacity=".18"><ellipse cx="260" cy="90" rx="140" ry="16"/><ellipse cx="1240" cy="70" rx="180" ry="18"/><ellipse cx="900" cy="130" rx="110" ry="10"/></g></svg>
            <div class="cb2-frame"></div>
            <div class="cb2-hud">
              <div class="cb2-who"><div class="cb-eye">CABINA DE ${esc((D.nombre || '').toUpperCase())}</div><h2>${esc(D.nombre)}</h2><small>${esc(D.sub)}</small></div>
              <div class="cb2-hudc"><div class="cb2-hudt">${focoT ? `🎯 FOCO: ${esc(focoT)}` : 'SIN FOCO EN ESTE CORTE'}</div>
                <div class="cb2-hudal">${top3.map(a => `<span class="${a.e}">${a.e === 'bad' ? '⚠' : '△'} ${esc(a.n)} <b>${esc(a.v)}</b><small>/ ${esc(a.m)}</small></span>`).join('') || '<span class="ok">✓ todo en regla</span>'}</div>
                <div class="cb2-hudn"><i class="bad">${cnt.bad}</i> revisar · <i class="warn">${cnt.warn}</i> cerca · <i class="ok">${cnt.ok}</i> en regla</div></div>
              <div class="cb2-ref"><div><span>NIVEL</span><b>${esc(D.nivel || '—')}</b></div><div><span>RANKING</span><b>${esc(D.rank || '—')}</b><small>${esc(D.rankDe || '')}</small></div></div>
            </div>
          </div>
          <div class="cb2-glare"><span>GESTIÓN</span><span>MOTORES DEL MES</span><span>ATENCIÓN</span></div>
          <div class="cb2-panel">
            <div class="cb2-side"><div class="cb2-sh">GESTIÓN <small>cantidades y % de los sistemas</small></div>
              <div class="cb2-g3">${F.G.map(x => mini(x)).join('')}${F.punt ? ins(`<div class="cb2-lamp ${F.punt.e}"><i></i></div><b>Puntualidad</b><small>${esc(F.punt.v)} de días puntual</small>`, 'mini lamp ' + F.punt.e) : ''}</div></div>
            <div class="cb2-mid">${big(D.mat, D.meta, D.proy, '#e0bb3f', 'MATRÍCULAS', 'matrículas')}${big(embPos, metaPos, proyPos, '#5aa9ff', 'POSTULANTES', 'postulantes')}</div>
            <div class="cb2-side"><div class="cb2-sh">ATENCIÓN <small>calidad de tus llamadas · meta 85 %</small></div>
              <div class="cb2-att">${ins(hz.svg + `<b class="${hz.lvl}">${esc(hz.txt)}</b>`, 'ai')}
                <div class="cb2-att2">${D.cal != null ? ins(dial({ s: 112, f: D.cal / 100, col: COL[calE], big: D.cal + '%', marker: 0.85, ticks: 4, sw: 8, fs: 19, label: 'Promedio de calidad' }) + `<b>Promedio</b><small>última ${D.calUlt != null ? D.calUlt + '%' : '—'}</small>`, 'mini ' + calE) : ''}
                  <div class="cb2-ets">${F.A.map(a => `<div class="${a.e}"><span>${esc(a.n)}</span><b>${a.v == null ? '—' : a.v + '%'}</b></div>`).join('')}</div></div></div>
              <button class="cb2-tbtn" onclick="var t=document.getElementById('cabTree');if(t){t.hidden=!t.hidden;if(!t.hidden)t.scrollIntoView({behavior:'smooth',block:'start'});}">🎮 Árbol de técnicas <b>${mio} de ${tot}</b> <span>ver y desbloquear ▸</span></button></div>
          </div>
          <div class="cb2-console"><div class="cb2-sh">SEGUIMIENTO <small>abordaje y avance de tus clientes</small></div>
            <div class="cb2-cons">${F.S.map(x => mini(x, 104)).join('')}${ttmG}<div class="cb2-thrs">${thr}</div>${sem}</div></div>
        </div>${arbol(D, F.A, T)}`;

        // ---- lo que no se repite de la ficha ----
        const bien = D.bien.map(b => `<li><b>${esc(b.t)}</b><span>${esc(b.d)}</span></li>`).join('') + (D.sigue.length ? `<li class="cb-sig"><b>En tus llamadas, sigue haciendo</b><span>${D.sigue.map(esc).join(' · ')}</span></li>` : '');
        const foco = D.foco.map((f, i) => `<li><em>${i + 1}</em><div><b>${esc(f.t)}</b><span class="d">${esc(f.dato)}</span>${f.meta ? `<span class="m">Meta de la semana: ${esc(f.meta)}</span>` : ''}</div></li>`).join('');
        const tiempo = D.tiempo.length ? `<div class="cb-ad"><h4>¿En qué uso mi tiempo?</h4>${D.tiempo.map(t => `<div class="cb-tr"><span>${esc(t.n)} <small>${esc(t.meta)}${t.top != null ? ' · los que avanzan ' + t.top + '%' : ''}</small></span><b>${t.tu == null ? 'sin datos' : t.tu + '%'}</b></div>`).join('')}</div>` : '';
        const resumen = D.resumen.length ? `<div class="cb-ad"><h4>Mi resumen en 6 puntos <small>0 a 100 · 80+ fuerte</small></h4>${D.resumen.map(r => `<div class="cb-rs"><span>${esc(r.n)}</span><div><i style="width:${r.v || 0}%;background:${r.v == null ? '#c9ced9' : r.v >= 80 ? '#2e9e6a' : r.v >= 60 ? '#e0a31b' : '#d9534f'}"></i></div><b>${r.v == null ? 's/d' : r.v}</b></div>`).join('')}</div>` : '';
        const emb = D.emb.length ? `<div class="cb-ad"><h4>Mi embudo del mes</h4><div class="cb-emb">${D.emb.map((e, i) => `<div><span>${esc(e.n)}</span><b>${e.v}</b>${i && D.pasos[i - 1] ? `<small>${D.pasos[i - 1][0]} % · meta ${D.pasos[i - 1][1]} %</small>` : ''}</div>`).join('')}</div></div>` : '';
        const abajo = `<div class="cb-low">
            <div class="cb-card ok"><h3>💪 Fortalezas</h3><ul class="cb-bien">${bien || '<li>Sin datos en este corte.</li>'}</ul></div>
            <div class="cb-card bad"><h3>🎯 Oportunidades · tu foco esta semana</h3>${D.plan ? `<p class="cb-plan">${esc(D.plan)}</p>` : ''}<ol class="cb-foco">${foco || '<li>Sin datos en este corte.</li>'}</ol></div>
            <div class="cb-card"><h3>📎 Información adicional</h3>${emb}${tiempo}${resumen}</div></div>`;
        $('cabBody').innerHTML = cab + abajo;
    }

    async function cargar(s) {
        slug = s; try { localStorage.setItem(KEY, s); } catch (e) {}
        const body = $('cabBody'); body.innerHTML = '<div class="cb-msg">Cargando la cabina…</div>';
        try {
            await tecnicas(); if (!cache[s]) { const r = await fetch('fichas/' + s + '.html?v=' + encodeURIComponent((idx && idx.version) || Date.now()), { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); cache[s] = leer(await r.text()); }
            pintar(cache[s]);
        } catch (e) { body.innerHTML = '<div class="cb-msg">No se pudo leer la ficha (' + esc(e.message || e) + '). Ábrela desde la página en línea.</div>'; }
    }
    window.cabElegir = v => { if (v) cargar(v); };
    window.cabInit = async function () {
        const sel = $('cabSel'); if (!sel) return;
        if (!/^https?:$/.test(location.protocol)) { $('cabBody').innerHTML = '<div class="cb-msg">La cabina lee las fichas en línea: ábrela desde https://chriscgodistancianacional.github.io/Proceso-de-Gesti-n/#cabina</div>'; return; }
        try {
            if (!idx) { const r = await fetch('fichas/index.json?v=' + Date.now(), { cache: 'no-store' }); idx = await r.json(); cache = {};
                const grupos = {}; idx.asesores.forEach(a => { (grupos[a.sede] = grupos[a.sede] || []).push(a); });
                sel.innerHTML = '<option value="">Elige un asesor…</option>' + Object.keys(grupos).map(g => `<optgroup label="${g === 'HYO' ? 'Huancayo' : g === 'MIR' ? 'Miraflores' : esc(g)}">${grupos[g].sort((a, b) => a.d.localeCompare(b.d)).map(a => `<option value="${esc(a.s)}">${esc(a.d)}</option>`).join('')}</optgroup>`).join('');
                $('cabCorte').textContent = idx.corte || ''; }
            let st = ''; try { st = localStorage.getItem(KEY) || ''; } catch (e) {}
            if (st && idx.asesores.some(a => a.s === st)) { sel.value = st; if (st !== slug || !$('cabBody').querySelector('.cb-cab')) cargar(st); }
        } catch (e) { $('cabBody').innerHTML = '<div class="cb-msg">No se pudo leer la lista de fichas.</div>'; }
    };
})();

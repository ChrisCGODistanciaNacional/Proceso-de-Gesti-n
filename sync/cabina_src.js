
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
        D.ttm = null; /* 16/12: leer del bloque .fq (decimales y «+N d sobre la meta») */
        { const fq = Array.from(d.querySelectorAll('.fq')).find(q => /time to market/i.test(txt(q.querySelector('.fqn b'))));
          if (fq) { const v = num(txt(fq.querySelector('.fqv'))), mm = txt(fq.querySelector('.fqr')).match(/Meta\s*([\d.,]+)/i), m = mm ? num(mm[1]) : null; if (v != null && m != null) D.ttm = [v, m]; } }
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
        // rivales (09/12): «Frente al equipo» + podio de conversión de la ficha
        D.fq = []; d.querySelectorAll('.fq').forEach(q => D.fq.push({ i: txt(q.querySelector('.fqi')), n: txt(q.querySelector('.fqn b')), d: txt(q.querySelector('.fqn small')), v: txt(q.querySelector('.fqv')), e: /\bok\b/.test(q.className) ? 'ok' : /warn/.test(q.className) ? 'warn' : 'bad', p: txt(q.querySelector('.fqp')), r: txt(q.querySelector('.fqr')), f: txt(q.querySelector('.fqf')), w: num((q.querySelector('.fqfill') || {}).style ? q.querySelector('.fqfill').style.width : null), t: Array.from(q.querySelectorAll('.fqt i')).map(i => ({ l: num(i.style.left), t: i.getAttribute('title') })) }));
        D.podio = Array.from(d.querySelectorAll('.cvtop')).map(x => txt(x)); D.cvgap = txt(d.querySelector('.cvgap')); D.cvYo = txt(d.querySelector('.cvleg span')); { const cm = d.querySelector('.cvme b'); D.cvPM = cm ? num(txt(cm)) : null; if (D.cvPM != null && isNaN(D.cvPM)) D.cvPM = null; }
        D.act = null; try { const fa = d.querySelector('.fx-act'); if (fa) D.act = JSON.parse(fa.getAttribute('data-act')); } catch (e) {}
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
        const G = [I('VOL', 'Llamadas por día'), I('RIT', 'Preinscritos diarios'), I('DIS', 'Time out'), I('FDC', 'Fuera de cola'), I('CHT', 'Chats que preinscribe')].filter(Boolean);
        const A = D.et.map(e => ({ n: e.n, v: e.v, m: 85, e: e.v == null ? 'na' : e.v >= 85 ? 'ok' : e.v >= 75 ? 'warn' : 'bad' }));
        const S = [I('PRG', 'Programa'), I('FRE', 'Leads recientes')].filter(Boolean); // 11/12 (Christopher): se quita Cierre de PRE (repite PRE → POS)
        // v8 (10/12): fecha de seguimiento (📅SEG): cuántos positivos salen con fecha futura y cuántos seguimientos se cumplen (meta 80 %)
        const sg = ((window.CAB_SEG || {}).a || {})[D._s || slug];
        if (sg && sg.tot) { const pf = Math.round(sg.fecha / sg.tot * 100), due = sg.cum + sg.tar + sg.ven, pc = due ? Math.round((sg.cum + sg.tar) / due * 100) : 0;
            S.push({ k: 'AGF', n: 'Agenda con fecha', v: pf + '%', m: '50%', f: Math.min(1, pf / 50), e: pf >= 50 ? 'ok' : pf >= 25 ? 'warn' : 'bad' });
            /* 11/12 (Christopher): «Seguimiento cumplido» se quita por ahora (el dato sigue en juego/seg.json) */ }
        const C = [['PRE → POS', P[0]]].filter(x => x[1]).map(x => ({ n: x[0], v: x[1][0], m: x[1][1], e: pasoE(x[1][0], x[1][1]) }));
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
              <div class="cb2-nodes">${p.tec.map(t => { const ok = tiene(t), s = sug && t.t === sug.t; return `<div class="cb2-nd ${ok ? 'on' : s ? 'next' : ''}" data-tec="${esc(t.t)}" title="Ver de qué trata y un ejemplo"><span class="ic">${ok ? esc(t.e) : s ? '🎯' : '🔒'}</span><span class="tt">${esc(t.c || t.t)}</span>${s ? '<small>siguiente a desbloquear</small>' : ''}</div>`; }).join('')}</div></div>`;
        }).join('');
        return `<div class="cb2-tree" id="cabTree" hidden><div class="cb2-trh"><div><div class="cb-eye">MODO CARRERA · ÁRBOL DE TÉCNICAS</div><h3>Desbloquea tus técnicas, paso a paso</h3>
            <p>Cada técnica se desbloquea cuando calidad o tu supervisor confirman que la usas bien en tus llamadas. Empieza por el paso donde tu calidad está más baja${sug ? `: <b>${esc(sug.c || sug.t)}</b>` : ''}.</p></div>
            <div class="cb2-xp"><b>${ya}<small> / ${tot}</small></b><span>técnicas desbloqueadas</span><div><i style="width:${Math.round(ya / tot * 100)}%"></i></div></div></div>
            <div class="cb2-tcs">${col}</div></div>`;
    }

    // ======== SISTEMA DE JUEGO (común a los 4 pilotos) · 09/12/2026 ========
    // Puntaje semanal 0–100 (esquema ya definido): POS 30 · MAT 25 · conversión 20 · PRE 10 · seguimiento 10 · fuera de cola 5
    // Candados (disciplina): llamadas · time out · fuera de cola · calidad ≥ 75. Niveles: Aprendiz <40 · Bronce 40+ · Plata 50+ (2) · Oro 60+ (3) · Diamante 70+ (4)
    // XP de temporada (propuesta): se acumula y desbloquea premios.
    const NIV = [['Diamante', 70, 4, '💎', '#7fd8ff'], ['Oro', 60, 3, '🥇', '#ffd23f'], ['Plata', 50, 2, '🥈', '#d7dce8'], ['Bronce', 40, 0, '🥉', '#e09a5a'], ['Aprendiz', 0, 0, '🌱', '#8fd18a']];
    // v23 (11/12 09:50, Christopher): los premios se calculan según la meta del mes. «Puntos de meta» = meta de matrículas × 500 (lo que suma un mes en meta); cada premio pide un % de eso.
    const PREM0 = [[.4, '🎬', 'Entrada al cine'], [.5, '🎟️', 'Entrada doble al cine'], [.6, '🍿', 'Entrada doble al cine + canchita'], [.8, '🎁', 'Premio sorpresa'], [1, '🏅', 'Medalla en LinkedIn + premio del mes']], PXM = 500, META0 = 22;
    const premiosDe = meta => { const t = (meta || META0) * PXM; return PREM0.map(q => [Math.round(q[0] * t / 50) * 50, q[1], q[2], q[0]]); };
    const PREMIOS = premiosDe(META0); // 11/12 (Christopher)
    const XPW = { mat: 200, pos: 60, pre: 15, req: 100, dia: 20, estd: 10, cierre: 300 }; // v21 (11/12 09:10): estrella encendida +10 por día · estrella que llega encendida al cierre del domingo +300 // // 11/12: estrella 100 (antes 50) + 20 por cada día en verde del mes (constancia) // XP v2 (09/12 01:20): resultados + 50 por requisito cumplido cada semana
    function juego(D, F, mio) {
        const hoy = new Date(), dm = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate(), dia = Math.max(1, hoy.getDate()), avance = dia / dm;
        const cl = x => Math.max(0, Math.min(1, x || 0));
        const embPos = (D.emb.find(e => /POSTUL/i.test(e.n)) || {}).v || 0, embPre = (D.emb.find(e => /PREINS/i.test(e.n)) || {}).v || 0;
        const q = D.q, f = k => q[k] && q[k].f != null ? cl(q[k].f) : 0;
        // v3 (09/12 22:30): 4 tanques = Motores 40 (MAT 24 + POS 16) · Gestión 20 · Atención 20 · Seguimiento 20
        const comp = puntaje3(D, F);
        const pts = Math.round(comp.reduce((a, c) => a + c.pts, 0));
        const cand = [['Llamadas', q.VOL && q.VOL.e === 'ok'], ['Time out', q.DIS && q.DIS.e === 'ok'], ['Fuera de cola', q.FDC && q.FDC.e === 'ok'], ['Calidad ≥ 75', D.cal != null && D.cal >= 75]].map(c => ({ n: c[0], ok: !!c[1] }));
        const nc = cand.filter(c => c.ok).length;
        let niv = NIV[NIV.length - 1]; for (const n of NIV) { if (pts >= n[1] && nc >= n[2]) { niv = n; break; } }
        if (nc <= 1 && NIV.indexOf(niv) < 3) niv = NIV[3];
        const sig = NIV[NIV.indexOf(niv) - 1] || null;
        const falta = sig ? [sig[1] > pts ? (sig[1] - pts) + ' pts' : '', sig[2] > nc ? (sig[2] - nc) + ' requisito' + (sig[2] - nc > 1 ? 's' : '') + ' de disciplina' : ''].filter(Boolean).join(' y ') : '';
        // XP del mes: resultados + disciplina + técnicas (propuesta de puntos)
        const okInd = [...F.G, ...F.S].filter(x => x.e === 'ok').length + (F.punt && F.punt.e === 'ok' ? 1 : 0) + F.A.filter(a => a.e === 'ok').length;
        // XP v2: lo que YA tienes (resultados del mes + requisitos de esta semana), lo que tendrías A TU RITMO al cierre y lo que PIERDES por requisitos que fallan
        const semRest = Math.ceil(Math.max(0, dm - dia) / 7), mat = D.mat || 0;
        const pMat = Math.max(mat, D.proy != null ? D.proy : Math.round(mat / avance)), pPos = Math.max(embPos, Math.round(embPos / avance)), pPre = Math.max(embPre, Math.round(embPre / avance));
        // semanas cerradas del mes (juego/semanas.json): lo ganado o perdido ya queda; la semana actual usa el estado de hoy
        const SW = ((window.CAB_SEM && window.CAB_SEM.sem) || []).filter(w => w.cerrada), KQ = ['VOL', 'DIS', 'FDC', 'CAL'];
        const RQ = cand.map((c, i) => {
            const hist = SW.map(w => { const a = (w.a || {})[D._s || slug], v = a && a[KQ[i]]; return { s: w.id, ok: v ? v[0] : null, v: v ? v[1] : null }; });
            const pg = hist.filter(h => h.ok === true).length * XPW.req, pl = hist.filter(h => h.ok === false).length * XPW.req;
            return { n: c.n.replace(' ≥ 75', ''), ok: c.ok, hist, sem: (c.ok ? XPW.req : 0), tiene: pg + (c.ok ? XPW.req : 0), mes: pg + (c.ok ? XPW.req * (1 + semRest) : 0), yaPerdio: pl, pierde: pl + (c.ok ? 0 : XPW.req * (1 + semRest)) };
        });
        const RS = [['Matrículas', mat, pMat, XPW.mat, '🎓'], ['Postulantes', embPos, pPos, XPW.pos, '📨'], ['Preinscritos', embPre, pPre, XPW.pre, '📝']].map(r => ({ n: r[0], ic: r[4], c: r[1], pc: r[2], w: r[3], xp: r[1] * r[3], pxp: r[2] * r[3] }));
        // v8 (10/12): los puntos ya no restan. Suman resultados + 50 por estrella de la semana; las reglas van por tarjetas (amarilla → roja).
        const tq = k => { const c = comp.filter(x => x.k === k), mx = c.reduce((a, x) => a + x.max, 0); return mx ? c.reduce((a, x) => a + x.pts, 0) / mx : 0; };
        const stV = (tq('ges') >= .75 ? '1' : '0') + (cand[3].ok ? '1' : '0') + (tq('seg') >= .75 ? '1' : '0'), stN = stV.split('1').length - 1;
        // v21: historial diario de estrellas (juego/estrellas.json). Cada día con la estrella encendida suma; la que llega encendida al cierre de la semana (último corte de lunes a domingo) da el bono grande.
        const EV = (() => { const E = ((window.CAB_EST || {}).dias) || {}, sl = D._s || slug, iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), hI = iso(hoy), ym = hI.slice(0, 7), n1 = v => String(v || '').split('1').length - 1;
            const lun = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - (hoy.getDay() + 6) % 7), lI = iso(lun); let d = stN, cz = 0; const W = {};
            Object.keys(E).sort().forEach(k => { if (k.slice(0, 7) !== ym || k >= hI) return; const v = (E[k] || {})[sl]; d += n1(v); if (k < lI) { const p = k.split('-').map(Number), dt = new Date(p[0], p[1] - 1, p[2]); W[iso(new Date(p[0], p[1] - 1, p[2] - (dt.getDay() + 6) % 7))] = v; } });
            Object.keys(W).forEach(k => { cz += n1(W[k]); }); return { d, cz }; })();
        const diasV = (() => { const P = window.CAB_PIL || {}, R = Object.assign({ ll: 130, llf: 120, fc: 20, to: 5 }, P.reglas || {}), a = (P.a || {})[D._s || slug]; if (!a) return 0; const ym = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0'); let n = 0;
            Object.keys(a.d).forEach(k => { if (k.slice(0, 7) !== ym) return; const x = a.d[k]; if (!(x.ll >= 10)) return; const p = k.split('-').map(Number), w = (new Date(p[0], p[1] - 1, p[2]).getDay() + 6) % 7, toP = x.to == null ? null : 100 * x.to / x.ll; if (!(x.ll < (w < 5 ? R.ll : R.llf) || (x.fc != null && x.fc > R.fc) || (toP != null && toP > R.to))) n++; }); return n; })();
        const ganada = RS.reduce((a, r) => a + r.xp, 0) + EV.d * XPW.estd + EV.cz * XPW.cierre + diasV * XPW.dia;
        const proy = RS.reduce((a, r) => a + r.pxp, 0) + Math.round(EV.d / Math.max(.05, avance)) * XPW.estd + (EV.cz + stN * (1 + semRest)) * XPW.cierre + Math.round(diasV / Math.max(.05, avance)) * XPW.dia;
        const perdida = 0;
        const pa = SW.length ? (SW[SW.length - 1].a || {})[D._s || slug] : null;
        const TJ = [['VOL', 'Llamadas por día'], ['DIS', 'Time out'], ['FDC', 'Fuera de cola']].map(x => ({ k: x[0], n: x[1], v: q[x[0]] ? q[x[0]].v : '—', now: !!(q[x[0]] && q[x[0]].e === 'bad'), prev: !!(pa && pa[x[0]] && pa[x[0]][0] === false) }));
        const tarj = TJ.some(t => t.now && t.prev) ? 'roja' : TJ.some(t => t.now) ? 'amarilla' : 'verde';
        const XG = { ganada, proy, perdida, max: proy + perdida, RS, RQ, semRest };
        const xpL = RS.map(r => [r.n + ' (' + r.c + ' × ' + r.w + ')', r.xp]).concat([['Estrellas encendidas por día (' + EV.d + ' × ' + XPW.estd + ')', EV.d * XPW.estd], ['Estrellas al cierre de semana (' + EV.cz + ' × ' + XPW.cierre + ')', EV.cz * XPW.cierre]]);
        const xp = ganada;
        const prox = premiosDe(D.meta).find(p => p[0] > xp) || null;
        const piloto = [q.VOL && q.VOL.e === 'bad' ? 'llamadas bajo lo esperado' : '', q.DIS && q.DIS.e === 'bad' ? 'time out > 5 %' : '', q.FDC && q.FDC.e === 'bad' ? 'fuera de cola > 20 %' : ''].filter(Boolean);
        return { pts, comp, cand, nc, niv, sig, falta, xp, xpL, prox, piloto, embPos, embPre, XG, TJ, tarj, stN, stV, diasV, estD: EV.d, estC: EV.cz };
    }
    function marcador(J) {
        const n = J.niv;
        return `<div class="cg-mk"><div class="cg-niv" style="--c:${n[4]}"><span>${n[3]}</span><div><small>NIVEL DE LA SEMANA</small><b>${n[0]}</b><em>${J.sig ? 'Para ' + J.sig[0] + ': te faltan ' + (J.falta || 'pocos detalles') : 'Nivel máximo'}</em></div></div>
          <div class="cg-pt"><small>PUNTAJE</small><b>${J.pts}<i>/100</i></b><div class="cg-bar"><i style="width:${J.pts}%"></i>${[40, 50, 60, 70].map(x => `<u style="left:${x}%"></u>`).join('')}</div></div>
          <div class="cg-cd"><small>CANDADOS ${J.nc}/4</small><div>${J.cand.map(c => `<span class="${c.ok ? 'ok' : 'no'}">${c.ok ? '🔓' : '🔒'} ${esc(c.n)}</span>`).join('')}</div></div>
          <div class="cg-xp"><small>XP DEL MES</small><b>${J.xp.toLocaleString('es-PE')}</b><em>${J.prox ? 'Próximo premio: ' + J.prox[1] + ' ' + esc(J.prox[2]) + ' a ' + J.prox[0].toLocaleString('es-PE') + ' XP' : '🏆 todos los premios del mes desbloqueados'}</em></div>
          ${J.piloto.length ? `<div class="cg-pil">🚨 Piloto encendido: ${esc(J.piloto.join(' · '))} → la semana siguiente, 2 días sin chats BIDI</div>` : ''}</div>`;
    }
    function detalleJuego(J) {
        return `<details class="cg-det"><summary>¿Cómo se calculan mis puntos, mi XP y mis premios?</summary><div class="cg-dg">
          <div><h4>Puntaje de la semana (0–100)</h4>${J.comp.map(c => `<div class="cg-r"><span>${esc(c.n)}</span><div><i style="width:${c.pts / c.max * 100}%"></i></div><b>${c.pts}<small>/${c.max}</small></b></div>`).join('')}<p>Se compara contra lo que deberías llevar al día de hoy.</p></div>
          <div><h4>XP del mes</h4>${J.xpL.map(x => `<div class="cg-r2"><span>${esc(x[0])}</span><b>+${x[1].toLocaleString('es-PE')}</b></div>`).join('')}<p>1 matrícula = 200 · 1 postulante = 60 · 1 preinscrito = 15 · cada requisito de disciplina cumplido = 50 por semana (si falla, esa semana se pierde).</p></div>
          <div><h4>Premios que se desbloquean</h4>${PREMIOS.map(p => `<div class="cg-r2 ${J.xp >= p[0] ? 'on' : ''}"><span>${p[1]} ${esc(p[2])}</span><b>${J.xp >= p[0] ? '✓' : p[0].toLocaleString('es-PE') + ' XP'}</b></div>`).join('')}<p>Niveles: 🌱 Aprendiz · 🥉 Bronce 40+ · 🥈 Plata 50+ con 2 requisitos · 🥇 Oro 60+ con 3 · 💎 Diamante 70+ con 4.</p></div></div></details>`;
    }
    // ---------- Piloto 2: auto de carrera ----------
    function pAuto(D, F, J, T, mio, tot) {
        const sp = Math.round(J.pts * 3), gear = Math.max(1, Math.min(6, Math.ceil(J.pts / 17)));
        const rev = dial({ s: 300, f: J.pts / 100, col: J.pts >= 60 ? '#3ecf8e' : J.pts >= 40 ? '#f5b83d' : '#ff6b6b', big: sp, unit: 'km/h · puntaje ' + J.pts, red: .85, ticks: 20, sw: 18, fs: 62, label: 'Velocidad' });
        const tyre = x => `<div class="ca-ty ${x.e}"><i></i><b>${esc(x.v)}</b><span>${esc(x.n)}</span></div>`;
        const shift = [...F.G, ...F.S].map(x => `<i class="${x.e}" title="${esc(x.n)}"></i>`).join('');
        return `<div class="ca">
          <div class="ca-track"><svg viewBox="0 0 1600 180" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="caS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b0f3a"/><stop offset="1" stop-color="#ff7a3d"/></linearGradient></defs><rect width="1600" height="180" fill="url(#caS)"/><path d="M0 180 L700 70 H900 L1600 180z" fill="#26262e"/><path d="M800 76 V90 M800 104 V124 M800 140 V170" stroke="#fff" stroke-width="6" opacity=".8"/><path d="M0 180 L700 70 M1600 180 L900 70" stroke="#e33" stroke-width="10" stroke-dasharray="30 30"/></svg>
            <div class="ca-hud"><div><small>PILOTO</small><b>${esc(D.nombre)}</b><span>${esc(D.sub)}</span></div><div class="ca-pos"><small>POSICIÓN</small><b>${esc(D.rank || '—')}</b><span>${esc(D.rankDe || '')}</span></div><div><small>VUELTA</small><b>${new Date().getDate()}<i>/${new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate()}</i></b><span>días del mes</span></div></div></div>
          <div class="ca-shift">${shift}</div>
          <div class="ca-dash">
            <div class="ca-l"><h5>🛞 NEUMÁTICOS · gestión</h5><div class="ca-tys">${F.G.map(tyre).join('')}${F.punt ? tyre({ n: 'Puntualidad', v: F.punt.v, e: F.punt.e }) : ''}</div></div>
            <div class="ca-c"><div class="ca-wheel">${rev}<div class="ca-gear">${gear}<small>marcha</small></div></div>
              <div class="ca-fuel"><span>⛽ MATRÍCULAS</span><div><i style="width:${D.meta ? Math.min(100, (D.mat || 0) / D.meta * 100) : 0}%"></i></div><b>${D.mat == null ? '—' : D.mat} / ${D.meta || '—'}</b></div>
              <div class="ca-fuel n"><span>🔋 POSTULANTES</span><div><i style="width:${D.meta ? Math.min(100, J.embPos / (D.meta * 2) * 100) : 0}%"></i></div><b>${J.embPos} / ${D.meta ? D.meta * 2 : '—'}</b></div></div>
            <div class="ca-r"><h5>🔧 MOTOR · calidad</h5>${F.A.map(a => `<div class="ca-eng ${a.e}"><span>${esc(a.n)}</span><div><i style="width:${a.v || 0}%"></i><u style="left:85%"></u></div><b>${a.v == null ? '—' : a.v + '%'}</b></div>`).join('')}
              <button class="cb2-tbtn" onclick="var t=document.getElementById('cabTree');if(t){t.hidden=!t.hidden;if(!t.hidden)t.scrollIntoView({behavior:'smooth'})}">🧰 Mejoras del auto (técnicas) <b>${mio} de ${tot}</b></button></div></div>
          <div class="ca-pits"><h5>🏁 BOXES · seguimiento</h5><div>${[...F.S, ...F.C.map(c => ({ n: c.n, v: c.v + '%', m: c.m + '%', e: c.e })), ...(F.ttm ? [{ n: 'Time to market', v: F.ttm.v + ' d', m: F.ttm.m + ' d', e: F.ttm.e }] : [])].map(x => `<div class="ca-pit ${x.e}"><b>${esc(x.v)}</b><span>${esc(x.n)}</span><small>meta ${esc(x.m)}</small></div>`).join('')}</div>
            ${D.sem.length ? `<div class="ca-lap">${D.sem.map(s => `<span>${esc(s.n)}: <b class="${(s.act || 0) >= (s.ant || 0) ? 'ok' : 'bad'}">${s.act}</b> vs ${s.ant} la vuelta pasada</span>`).join('')}</div>` : ''}</div>
        </div>${arbol(D, F.A, T)}`;
    }
    // ---------- Piloto 3: aventura / RPG ----------
    function pRPG(D, F, J, T, mio, tot) {
        const hp = D.cal == null ? 0 : D.cal, mp = Math.round(F.G.filter(x => x.e === 'ok').length / Math.max(1, F.G.length) * 100);
        const lvlN = Math.max(1, Math.floor(J.xp / 500) + 1), xpIn = J.xp % 500;
        const stat = (ic, n, x) => `<div class="cr-st ${x.e}"><span>${ic}</span><b>${esc(n)}</b><em>${esc(x.v)}</em><small>meta ${esc(x.m)}</small></div>`;
        const ics = { VOL: '⚔️', RIT: '🏃', DIS: '🛡️', FDC: '🧭', CHT: '🗨️', PRG: '📜', FRE: '🌿', CIE: '🗝️' };
        const mis = (D.foco || []).slice(0, 3).map((f, i) => `<li><em>${['⭐', '⭐⭐', '⭐⭐⭐'][i]}</em><div><b>${esc(f.t)}</b><small>${esc(f.dato)}${f.meta ? ' · Meta: ' + esc(f.meta) : ''}</small></div><span>+${(i + 1) * 100} XP</span></li>`).join('');
        const mundos = F.C.map((c, i) => `<div class="cr-w ${c.e}"><span>${['🏰', '🌋', '🐉'][i] || '🏝️'}</span><b>${esc(c.n)}</b><em>${c.v}%<small> / ${c.m}%</small></em></div>`).join('');
        return `<div class="cr">
          <div class="cr-hero"><div class="cr-av">${(J.niv[3])}<i>Nv. ${lvlN}</i></div>
            <div class="cr-hi"><small>${esc(J.niv[0].toUpperCase())} · ${esc(D.sub)}</small><h2>${esc(D.nombre)}</h2>
              <div class="cr-bars"><div class="hp"><span>❤️ Vida (calidad)</span><div><i style="width:${hp}%"></i></div><b>${hp || '—'}%</b></div>
                <div class="mp"><span>🔷 Energía (gestión en meta)</span><div><i style="width:${mp}%"></i></div><b>${mp}%</b></div>
                <div class="xp"><span>✨ Experiencia</span><div><i style="width:${xpIn / 5}%"></i></div><b>${xpIn}/500</b></div></div></div>
            <div class="cr-gold"><span>🪙</span><b>${J.xp.toLocaleString('es-PE')}</b><small>XP del mes</small><span>🏆</span><b>${esc(D.rank || '—')}</b><small>${esc(D.rankDe || '')}</small></div></div>
          <div class="cr-grid">
            <div class="cr-box"><h5>📊 Atributos · gestión y seguimiento</h5><div class="cr-sts">${[...F.G, ...F.S].map(x => stat(ics[x.k] || '•', x.n, x)).join('')}${F.punt ? stat('⏰', 'Puntualidad', { v: F.punt.v, m: '100%', e: F.punt.e }) : ''}${F.ttm ? stat('⌛', 'Time to market', { v: F.ttm.v + ' d', m: F.ttm.m + ' d', e: F.ttm.e }) : ''}</div></div>
            <div class="cr-box"><h5>📜 Misiones de la semana</h5><ol class="cr-mis">${mis || '<li>Sin misiones en este corte.</li>'}</ol>
              <h5>🗺️ Mundos del embudo</h5><div class="cr-ws">${mundos}</div>
              <h5>🎯 Botín del mes</h5><div class="cr-loot"><div class="g"><span>💰</span><b>${D.mat == null ? '—' : D.mat}<small>/${D.meta || '—'}</small></b><em>matrículas</em></div><div class="b"><span>💎</span><b>${J.embPos}<small>/${D.meta ? D.meta * 2 : '—'}</small></b><em>postulantes</em></div></div></div>
            <div class="cr-box"><h5>⚔️ Habilidades de combate · calidad</h5>${F.A.map(a => `<div class="cr-sk ${a.e}"><span>${esc(a.n)}</span><div><i style="width:${a.v || 0}%"></i></div><b>${a.v == null ? '—' : a.v}</b></div>`).join('')}
              <button class="cb2-tbtn" onclick="var t=document.getElementById('cabTree');if(t){t.hidden=!t.hidden;if(!t.hidden)t.scrollIntoView({behavior:'smooth'})}">🌳 Árbol de habilidades <b>${mio} de ${tot}</b></button>
              ${D.sem.length ? `<h5>⚖️ Duelo contra tu yo de la semana pasada</h5>${D.sem.map(s => `<div class="cr-duel"><span>${esc(s.n)}</span><b class="${(s.act || 0) >= (s.ant || 0) ? 'ok' : 'bad'}">${s.act}</b><i>vs</i><b>${s.ant}</b></div>`).join('')}` : ''}</div></div>
        </div>${arbol(D, F.A, T)}`;
    }
    // ---------- Piloto 4: nave espacial ----------
    function pNave(D, F, J, T, mio, tot) {
        const trip = D.meta ? Math.min(1, (D.mat || 0) / D.meta) : 0, proyF = D.meta && D.proy != null ? Math.min(1.1, D.proy / D.meta) : null;
        const shield = (n, v, e) => `<div class="cn-sh ${e}"><svg viewBox="0 0 60 70"><path d="M30 4 L56 14 V34 C56 52 42 62 30 66 C18 62 4 52 4 34 V14 Z"/></svg><b>${esc(v)}</b><span>${esc(n)}</span></div>`;
        const planets = [['Preinscritos', J.embPre, '#6fd3ff'], ['Postulantes', J.embPos, '#b48bff'], ...D.emb.filter(e => /INGRES|MATRIC/i.test(e.n)).map((e, i) => [e.n.charAt(0) + e.n.slice(1).toLowerCase(), e.v, ['#ffb35c', '#5ff0a8'][i]])];
        return `<div class="cn">
          <div class="cn-space"><div class="cn-stars"></div>
            <div class="cn-hud"><div><small>COMANDANTE</small><b>${esc(D.nombre)}</b><span>${esc(D.sub)}</span></div>
              <div class="cn-mis"><small>MISIÓN DEL MES · LLEGAR A ${D.meta || '—'} MATRÍCULAS</small><div class="cn-route"><i style="width:${trip * 100}%"></i>${proyF != null ? `<u style="left:${Math.min(100, proyF * 100)}%" title="proyección"></u>` : ''}<span class="ship" style="left:${trip * 100}%">🚀</span><span class="goal">🪐</span></div>
                <em>${D.mat == null ? '—' : D.mat} de ${D.meta || '—'} · ${D.proy != null ? 'trayectoria proyectada: ' + D.proy : ''}</em></div>
              <div><small>RANGO</small><b>${esc(J.niv[3] + ' ' + J.niv[0])}</b><span>${esc(D.rank || '')} ${esc(D.rankDe || '')}</span></div></div>
            <div class="cn-planets">${planets.map(p => `<div><i style="background:radial-gradient(circle at 35% 30%,#fff8,${p[2]} 45%,#0006)"></i><b>${p[1] == null ? '—' : p[1]}</b><span>${esc(p[0])}</span></div>`).join('<em>➝</em>')}</div></div>
          <div class="cn-deck">
            <div class="cn-box"><h5>🛡️ ESCUDOS · gestión</h5><div class="cn-shs">${F.G.map(x => shield(x.n, x.v, x.e)).join('')}${F.punt ? shield('Puntualidad', F.punt.v, F.punt.e) : ''}</div></div>
            <div class="cn-box"><h5>⚡ REACTOR · calidad</h5><div class="cn-core ${D.cal == null ? 'na' : D.cal >= 85 ? 'ok' : D.cal >= 75 ? 'warn' : 'bad'}"><b>${D.cal == null ? '—' : D.cal + '%'}</b><small>meta 85 %</small></div>
              ${F.A.map(a => `<div class="cn-rod ${a.e}"><span>${esc(a.n)}</span><div><i style="width:${a.v || 0}%"></i></div><b>${a.v == null ? '—' : a.v}</b></div>`).join('')}
              <button class="cb2-tbtn" onclick="var t=document.getElementById('cabTree');if(t){t.hidden=!t.hidden;if(!t.hidden)t.scrollIntoView({behavior:'smooth'})}">🛰️ Módulos de la nave (técnicas) <b>${mio} de ${tot}</b></button></div>
            <div class="cn-box"><h5>📡 RADAR · seguimiento</h5><div class="cn-rad">${[...F.S, ...F.C.map(c => ({ n: c.n, v: c.v + '%', m: c.m + '%', e: c.e })), ...(F.ttm ? [{ n: 'Time to market', v: F.ttm.v + ' d', m: F.ttm.m + ' d', e: F.ttm.e }] : [])].map(x => `<div class="${x.e}"><i></i><span>${esc(x.n)}</span><b>${esc(x.v)}</b><small>/ ${esc(x.m)}</small></div>`).join('')}</div>
              ${D.sem.length ? `<h5>🛰️ BITÁCORA · esta semana vs pasada</h5>${D.sem.map(s => `<div class="cn-log"><span>${esc(s.n)}</span><b class="${(s.act || 0) >= (s.ant || 0) ? 'ok' : 'bad'}">${s.act}</b><small>vs ${s.ant}</small></div>`).join('')}` : ''}</div></div>
        </div>${arbol(D, F.A, T)}`;
    }
    // ---------- La liga: ranking de todos con el mismo puntaje ----------
    window.cabLiga = async function () {
        const box = $('cabLiga'); if (!box) return; box.hidden = false; box.innerHTML = '<div class="cb-msg">Calculando la liga con las fichas de todos…</div>';
        const T = await tecnicas(); await semanasJ(); await segJ(); await pilJ(); await estJ(); await incJ(); const rows = [];
        await Promise.all(idx.asesores.map(async a => { try { if (!cache[a.s]) { const r = await fetch('fichas/' + a.s + '.html?v=' + encodeURIComponent(idx.version || Date.now()), { cache: 'no-store' }); cache[a.s] = leer(await r.text()); cache[a.s]._s = a.s; }
            const D = cache[a.s], F = frentes(D), mio = ((T.asesores || {})[nz(D.full)] || []).length, J = juego(D, F, mio); if (D.nombre) rows.push({ a, D, J }); } catch (e) {} }));
        rows.sort((x, y) => NIV.indexOf(x.J.niv) - NIV.indexOf(y.J.niv) || y.J.pts - x.J.pts || y.J.xp - x.J.xp); // v3: primero el nivel (puntaje + requisitos), luego puntaje y XP
        const med = ['🥇', '🥈', '🥉'];
        box.innerHTML = `<div class="cg-liga"><div class="cg-lh"><div><div class="cb-eye">LA LIGA · TODOS LOS ASESORES · MISMO PUNTAJE</div><h3>¿Quién va primero esta semana?</h3><p>Ordenado por nivel (puntaje + requisitos), luego por puntaje y, si empatan, por XP del mes. 🚨 = piloto encendido (consecuencia la semana siguiente).</p></div><button onclick="document.getElementById('cabLiga').hidden=true">Cerrar ✕</button></div>
          <div class="cg-pod">${rows.slice(0, 3).map((r, i) => `<div class="p${i + 1}"><span>${med[i]}</span><b>${esc(r.D.nombre)}</b><em>${r.J.pts} pts · ${r.J.niv[3]} ${r.J.niv[0]}</em></div>`).join('')}</div>
          <table><thead><tr><th>#</th><th>Asesor</th><th>Sede</th><th>Nivel</th><th>Puntaje</th><th>Requisitos</th><th>XP del mes</th><th></th></tr></thead><tbody>${rows.map((r, i) => `<tr class="${r.a.s === slug ? 'yo' : ''}"><td>${med[i] || i + 1}</td><td>${esc(r.D.nombre)}</td><td>${esc(r.a.sede || '')}</td><td>${r.J.niv[3]} ${r.J.niv[0]}</td><td><div class="cg-mini"><i style="width:${r.J.pts}%"></i></div><b>${r.J.pts}</b></td><td>${'🔓'.repeat(r.J.nc)}${'🔒'.repeat(4 - r.J.nc)}</td><td>${r.J.xp.toLocaleString('es-PE')}</td><td>${r.J.piloto.length ? '🚨' : ''}</td></tr>`).join('')}</tbody></table></div>`;
        box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    window.cabTema = t => { try { localStorage.setItem('cgo_cab_tema', t); } catch (e) {} if (slug && cache[slug]) pintar(cache[slug]); };

    // ======== CONSOLA DE JUEGO v2 (09/12 01:10): todo en un solo panel oscuro ========
    // Arriba: Nivel · Requisitos (antes «candados») · Premios del mes. Izquierda: Misión y Radar (medidores de distancia al choque).
    window.CAB_PREM = window.CAB_PREM || {};
    try { fetch('premios.json?v=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.json() : {}).then(j => { window.CAB_PREM = j || {}; }).catch(() => {}); } catch (e) {}
    const REQ = [['VOL', 'Llamadas por día', 'alto', '📞'], ['DIS', 'Time out', 'bajo', '⏳'], ['FDC', 'Fuera de cola', 'bajo', '🚶'], ['CAL', 'Calidad', 'alto', '🎧']];
    function reqDato(D, k) {
        if (k === 'CAL') return D.cal == null ? null : { v: D.cal, lim: 75, vt: D.cal + '%', lt: 'mín. 75%' };
        const x = D.q[k]; if (!x) return null;
        const v = num(x.v), lim = num(x.m); if (v == null || lim == null) return null;
        const pct = /%/.test(x.v); return { v, lim, vt: x.v, lt: (REQ.find(r => r[0] === k)[2] === 'bajo' ? 'máx. ' : 'mín. ') + lim + (pct ? '%' : '') };
    }
    // medidor: zona verde / ámbar / roja, línea del límite y marcador con el valor
    function medidor(v, lim, dir) {
        const max = dir === 'bajo' ? lim * 2 : lim * 1.6, p = x => Math.max(0, Math.min(100, x / max * 100));
        const a = p(dir === 'bajo' ? lim * 0.8 : lim), b = p(dir === 'bajo' ? lim : lim * 1.0);
        const bg = dir === 'bajo' ? `linear-gradient(90deg,#2fd08f 0 ${a}%,#f5b83d ${a}% ${b}%,#ff5d6c ${b}% 100%)` : `linear-gradient(90deg,#ff5d6c 0 ${p(lim * 0.8)}%,#f5b83d ${p(lim * 0.8)}% ${p(lim)}%,#2fd08f ${p(lim)}% 100%)`;
        return `<div class="gm"><div class="gm-t" style="background:${bg}"></div><u style="left:${p(lim)}%"></u><i style="left:${p(v)}%"></i></div>`;
    }
    window.CAB_SEM = window.CAB_SEM || null;
    window.CAB_SEG = window.CAB_SEG || null;
    async function segJ() { if (window.CAB_SEG) return; try { const r = await fetch('juego/seg.json?v=' + Date.now(), { cache: 'no-store' }); window.CAB_SEG = r.ok ? await r.json() : { a: {} }; } catch (e) { window.CAB_SEG = { a: {} }; } }
    async function semanasJ() { if (window.CAB_SEM) return; try { const r = await fetch('juego/semanas.json?v=' + Date.now(), { cache: 'no-store' }); window.CAB_SEM = r.ok ? await r.json() : { sem: [] }; } catch (e) { window.CAB_SEM = { sem: [] }; } }
    function xpPanel(J) {
        const G = J.XG, top = Math.max(PREMIOS[PREMIOS.length - 1][0], G.max), p = x => Math.min(100, x / top * 100), entreg = (window.CAB_PREM[slug] || []);
        const fm = x => Math.round(x).toLocaleString('es-PE');
        const prox = PREMIOS.find(q => q[0] > G.ganada), proxR = PREMIOS.find(q => q[0] > G.proy);
        const bar = `<div class="gx-tr"><div class="gx-b"><i class="pi" style="left:${p(G.proy)}%;width:${p(G.perdida)}%"></i><i class="pr" style="width:${p(G.proy)}%"></i><i class="ga" style="width:${p(G.ganada)}%"></i></div>
          ${PREMIOS.map(q => { const got = G.ganada >= q[0], va = !got && G.proy >= q[0], dado = entreg.find(e => +e.xp === q[0]); return `<div class="gx-ms ${got ? 'got' : va ? 'va' : ''} ${dado ? 'dado' : ''}" style="left:${p(q[0])}%" title="${esc(q[2])}"><em>${q[1]}</em><small>${fm(q[0] / 1000)}k</small></div>`; }).join('')}</div>`;
        const leg = `<div class="gx-lg"><span><i class="ga"></i>Tienes <b>${fm(G.ganada)}</b></span><span><i class="pr"></i>A tu ritmo al cierre <b>${fm(G.proy)}</b></span><span><i class="pi"></i>Pierdes por requisitos <b>−${fm(G.perdida)}</b></span></div>`;
        const rows = G.RS.map(r => `<tr><td>${r.ic} ${r.n}</td><td>${r.c} × ${r.w}</td><td class="ga">${fm(r.xp)}</td><td class="pr">${fm(r.pxp)}<small> (${r.pc})</small></td><td>—</td></tr>`).join('') +
          G.RQ.map(r => `<tr class="${r.ok ? '' : 'no'}"><td>${r.ok ? '✅' : '✖'} ${esc(r.n)}${r.hist.map(h => `<i class="gx-w ${h.ok === true ? 'ok' : h.ok === false ? 'no' : ''}" title="${h.s}: ${h.ok === null ? 'sin dato' : h.v}">${h.s}</i>`).join('')}<i class="gx-w hoy ${r.ok ? 'ok' : 'no'}" title="semana actual">hoy</i></td><td>${r.ok ? 'cumple' : 'falla'}</td><td class="ga">${fm(r.tiene)}</td><td class="pr">${fm(r.mes)}</td><td class="pi">${r.pierde ? '−' + fm(r.pierde) : '—'}</td></tr>`).join('');
        const msg = proxR && proxR !== prox ? `A tu ritmo llegas a <b>${proxR[1]} ${esc(proxR[2])}</b>` : '';
        return bar + leg + `<p class="gq-tip">${prox ? `Próximo premio: <b>${prox[1]} ${esc(prox[2])}</b>, te faltan <b>${fm(prox[0] - G.ganada)} XP</b>. ` : '🏆 Todos los premios desbloqueados. '}${G.proy >= (prox || [Infinity])[0] ? '✅ A tu ritmo lo alcanzas este mes.' : '⚠️ A tu ritmo no lo alcanzas: sube resultados o recupera requisitos.'}${G.perdida ? ` Si recuperas los requisitos que fallan, sumas hasta <b>+${fm(G.perdida)} XP</b>.` : ''}</p>
          <details class="gx-d"><summary>Ver de dónde sale tu XP</summary><table><thead><tr><th></th><th>Hoy</th><th>Tienes</th><th>A tu ritmo</th><th>Pierdes</th></tr></thead><tbody>${rows}</tbody></table>
          <p>Resultados: matrícula ${XPW.mat} · postulante ${XPW.pos} · preinscrito ${XPW.pre}. Requisitos: ${XPW.req} XP por cada uno, cada semana. Las semanas cerradas ya quedaron (verde = ganó, rojo = perdió); la actual cuenta según cómo vas hoy y quedan ${G.semRest} semana${G.semRest === 1 ? '' : 's'} después de esta. Calidad solo se mide en la semana actual. Al desbloquear un premio, avisa a tu supervisor: él lo valida y lo entrega a fin de mes.</p>
          <ul class="gq-pl">${PREMIOS.map(q => { const got = G.ganada >= q[0], dado = entreg.find(e => +e.xp === q[0]); return `<li class="${got ? 'got' : ''}"><em>${q[1]}</em><span>${esc(q[2])}</span><b>${dado ? '✔ entregado ' + esc(dado.f || '') : got ? '🔓 ¡desbloqueado!' : fm(q[0]) + ' XP'}</b></li>`; }).join('')}</ul></details>`;
    }
    function hudStrip(D, J) {
        const n = J.niv, pr = J.prox, base = (PREMIOS.filter(p => p[0] <= J.xp).slice(-1)[0] || [0])[0];
        const pxp = Math.min(100, Math.round(J.xp / PREMIOS[PREMIOS.length - 1][0] * 100));
        const ok = REQ.map(r => { const d = reqDato(D, r[0]); const c = J.cand[REQ.indexOf(r)] || {}; return { r, d, ok: !!c.ok }; });
        const nok = ok.filter(x => x.ok).length;
        const entreg = (window.CAB_PREM[slug] || []);
        const escalera = NIV.slice().reverse().map(x => `<span class="${x[0] === n[0] ? 'on' : (J.pts >= x[1] ? 'pas' : '')}" style="--c:${x[4]}"><em>${x[3]}</em>${x[0]}<small>${x[1] ? x[1] + '+ pts' : 'inicio'}${x[2] ? ' · ' + x[2] + ' req.' : ''}</small></span>`).join('');
        return `<div class="gq-hud">
          <section class="gq-c gq-niv"><div class="gq-h">🏅 Tu nivel de la semana</div>
            <div class="gq-nv"><span class="gq-av" style="--c:${n[4]}">${n[3]}</span><div><b>${esc(n[0])}</b><small>${esc(D.nombre)} · puesto ${esc(D.rank || '—')} ${esc(D.rankDe || '')}</small></div><div class="gq-pt"><b>${J.pts}</b><small>de 100 pts</small></div></div>
            <div class="gq-esc">${escalera}</div>
            <p class="gq-tip">${J.sig ? `Para subir a <b>${J.sig[3]} ${J.sig[0]}</b> te falta: <b>${esc(J.falta)}</b>.` : '💎 Estás en el nivel más alto.'}</p></section>
          <section class="gq-c gq-req"><div class="gq-h">✅ Requisitos de disciplina <span>${nok} de 4</span></div>
            <p class="gq-sub">Además de los puntos, cada nivel pide cumplir reglas: Plata 2 · Oro 3 · Diamante 4.</p>
            ${ok.map(x => `<div class="gq-rq ${x.ok ? 'ok' : 'no'}"><em>${x.r[3]}</em><div><b>${x.r[1]}</b><small>${x.d ? esc(x.d.vt) + ' · ' + esc(x.d.lt) : 'sin dato'}</small>${x.d ? medidor(x.d.v, x.d.lim, x.r[2]) : ''}</div><span>${x.ok ? 'Cumple' : 'Falta'}</span></div>`).join('')}</section>
          <section class="gq-c gq-pre"><div class="gq-h">⚡ Experiencia y premios del mes <span>${J.xp.toLocaleString('es-PE')} XP</span></div>${xpPanel(J)}</section>
        </div>`;
    }
    function mision(D, J) {
        const f = (D.foco || [])[0]; if (!f) return '';
        return `<section class="gq-c gq-mis"><div class="gq-h">🎯 Misión de la semana <span>+100 XP</span></div><b class="gq-mt">${esc(f.t)}</b><small class="gq-md">${esc(f.dato)}</small>
          ${f.pasos && f.pasos.length ? `<ol>${f.pasos.slice(0, 3).map(p => `<li>${esc(p)}</li>`).join('')}</ol>` : ''}
          ${f.guion ? `<q>${esc(f.guion)}</q>` : ''}${f.meta ? `<p class="gq-goal">🏁 ${esc(f.meta)}</p>` : ''}
          ${(D.foco || []).slice(1, 3).length ? `<div class="gq-nx"><small>Después:</small>${(D.foco || []).slice(1, 3).map((x, i) => `<span>${i + 2}. ${esc(x.t)}</span>`).join('')}</div>` : ''}</section>`;
    }
    function rivales(D) {
        if (!D.fq || !D.fq.length) return '';
        const fila = q => `<div class="gr2 ${q.e}"><div class="gr2-h"><span>${esc(q.i)} <b>${esc(q.n)}</b></span><em>${esc(q.p)}</em></div>
            <div class="gr2-t"><i class="me" style="width:${Math.min(100, q.w || 0)}%"></i>${q.t.map(t => `<u style="left:${Math.min(100, t.l || 0)}%" title="${esc(t.t)}"></u>`).join('')}</div>
            <div class="gr2-v"><strong>Tú ${esc(q.v)}</strong><small>${esc(q.r)}</small></div>${q.f ? `<small class="gr2-f">${esc(q.f)}</small>` : ''}</div>`;
        const pod = D.podio && D.podio.length ? `<div class="gr2-pod"><small>🏆 Podio de conversión PRE → MAT</small><div>${D.podio.map(p => `<span>${esc(p)}</span>`).join('')}</div>${D.cvYo ? `<small>${esc(D.cvYo)}</small>` : ''}${D.cvgap ? `<p>${esc(D.cvgap)}</p>` : ''}</div>` : '';
        const n = D.fq.filter(q => q.e === 'ok').length;
        return `<section class="gq-c gq-riv"><div class="gq-h">⚔️ Rivales: tú vs el equipo <span>${n} de ${D.fq.length} ganados</span></div>${D.fq.map(fila).join('')}${pod}</section>`;
    }
    function radar(D, F, J) {
        const L = [], hoy = new Date(), dm = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate(), rest = Math.max(1, dm - hoy.getDate());
        const fix = { VOL: 'llega al mínimo de llamadas cada día que queda', DIS: 'nada de pausas sin aviso: baja el time out', FDC: 'quédate en cola: baja el fuera de cola' };
        REQ.slice(0, 3).forEach(r => { const x = D.q[r[0]], d = reqDato(D, r[0]); if (!x || !d || x.e === 'ok') return; L.push({ s: x.e === 'bad' ? 'crash' : 'warn', t: r[1], v: d.vt, lt: d.lt, g: medidor(d.v, d.lim, r[2]), c: x.e === 'bad' ? 'Choque: se enciende el piloto (2 días sin chats BIDI la próxima semana)' : 'Cerca del límite', a: fix[r[0]] }); });
        if (D.meta && D.proy != null && D.proy < D.meta) { const need = Math.max(0, D.meta - (D.mat || 0)); L.push({ s: D.proy >= D.meta * 0.7 ? 'warn' : 'crash', t: 'Matrículas del mes', v: 'proyectas ' + D.proy, lt: 'meta ' + D.meta, g: medidor(D.proy, D.meta, 'alto'), c: 'A este ritmo no llegas a la meta', a: `${(need / rest).toFixed(1)} matrículas por día en los ${rest} días que quedan` }); }
        if (D.nec != null && D.ritmo != null && D.ritmo < D.nec) L.push({ s: 'warn', t: 'Preinscritos por día', v: String(D.ritmo), lt: 'necesitas ' + D.nec, g: medidor(D.ritmo, D.nec, 'alto'), c: 'Tus preinscritos no alcanzan para la meta', a: `sube a ${D.nec} por día` });
        if (J.niv[1] > 0 && J.pts - J.niv[1] <= 3) L.push({ s: 'warn', t: 'Tu nivel ' + J.niv[0], v: J.pts + ' pts', lt: 'piso ' + J.niv[1], g: '', c: `Estás a ${J.pts - J.niv[1]} pts de bajar de nivel`, a: 'asegura postulantes y matrículas esta semana' });
        const ord = { crash: 0, warn: 1 }; L.sort((a, b) => ord[a.s] - ord[b.s]);
        const nc = L.filter(x => x.s === 'crash').length, nw = L.length - nc, st = nc ? 'crash' : nw ? 'warn' : 'ok';
        return `<section class="gq-c gq-rad ${st}"><div class="gq-h">📡 Radar de choques</div>
          <div class="gq-rs"><div class="gq-scope"><i></i>${L.slice(0, 6).map((x, i) => `<b class="${x.s}" style="--a:${i * 61 + 25}deg;--r:${x.s === 'crash' ? 12 : 22}px"></b>`).join('')}</div>
            <div><b>${st === 'crash' ? 'Riesgo de choque' : st === 'warn' ? 'Precaución' : 'Cielo despejado'}</b><small>${nc} choque${nc === 1 ? '' : 's'} · ${nw} precaución${nw === 1 ? '' : 'es'}</small><small class="gq-lg"><i class="g"></i>en regla <i class="a"></i>cerca <i class="r"></i>choque</small></div></div>
          ${L.length ? L.slice(0, 5).map(x => `<div class="gq-al ${x.s}"><div class="gq-at"><b>${x.s === 'crash' ? '⛔' : '⚠️'} ${esc(x.t)}</b><span>${esc(x.v)} <small>· ${esc(x.lt)}</small></span></div>${x.g}<small>${esc(x.c)}</small><em>➜ ${esc(x.a)}</em></div>`).join('') : '<p class="gq-okp">✅ Nada en el radar. ¡Sigue así!</p>'}</section>`;
    }
    function bitacora(D) {
        const A = D.act; if (!A || !A.d) return '';
        const [y, m] = (A.mes || '').split('-').map(Number); if (!y) return '';
        const dm = new Date(y, m, 0).getDate(), off = (new Date(y, m - 1, 1).getDay() + 6) % 7, hoy = new Date(), hd = (hoy.getFullYear() === y && hoy.getMonth() + 1 === m) ? hoy.getDate() : 99;
        const MES = ['', 'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
        let cells = '', sol = 0, nub = 0, llu = 0, best = null;
        for (let i = 0; i < off; i++) cells += '<div class="gb-c e"></div>';
        for (let d = 1; d <= dm; d++) {
            const k = String(d).padStart(2, '0'), x = A.d[k] || {}, l = x.l || {}, c = x.k || {}, n = l.n || 0, p = (l.p || 0) + (c.p || 0), dow = (off + d - 1) % 7;
            let w = '', cls = '';
            if (d > hd) { w = ''; cls = 'fut'; } else if (d === hd && !n && !(c.n)) { w = '🛫'; cls = 'off'; } else if (!n && !(c.n)) { w = dow === 6 ? '🛌' : '💤'; cls = 'off'; }
            else if (n >= 130 && p >= 3) { w = '☀️'; cls = 'sun'; sol++; } else if (n >= 100 || p >= 2) { w = '⛅'; cls = 'cloud'; nub++; } else { w = '🌧️'; cls = 'rain'; llu++; }
            if (n && (!best || p > best.p)) best = { d, p };
            cells += `<div class="gb-c ${cls} ${d === hd ? 'hoy' : ''}"><span>${d}</span><i>${w}</i>${n || c.n ? `<b>📞 ${n}</b><small>✅ ${p}${c.n ? ' · 💬 ' + c.n : ''}</small>` : ''}</div>`;
        }
        return `<section class="gb"><div class="gb-h"><div><h4>📖 Bitácora de vuelo · ${MES[m]} ${y}</h4><p>Cada día según tus llamadas y positivos: ☀️ 130+ llamadas y 3+ positivos · ⛅ 100+ llamadas o 2+ positivos · 🌧️ día bajo · 💤 sin actividad.</p></div>
          <div class="gb-sum"><span>☀️ <b>${sol}</b></span><span>⛅ <b>${nub}</b></span><span>🌧️ <b>${llu}</b></span>${best ? `<span>🏆 mejor día: <b>${best.d}</b> (${best.p} positivos)</span>` : ''}</div></div>
          <div class="gb-g">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map(x => `<div class="gb-w">${x}</div>`).join('')}${cells}</div></section>`;
    }

    // ======== CABINA v3 (09/12/2026 22:30): un solo avión, parabrisas al centro, todo en 4 franjas simétricas ========
    // Techo: Nivel (izq.) · Parabrisas (centro) · XP y premios (der.)
    // Panel: Gestión · Motores (MAT y POS) · Atención
    // Pedestal: Requisitos (checklist de despegue) · Seguimiento · Radar de choques
    // Pantalla de abajo (pestañas): Informe · Misión · Rivales · Bitácora · Cómo se juega · Liga
    const T3 = [['mot', '🎓', 'Motores', 40, 'Matrículas y postulantes contra lo que deberías llevar hoy'], ['ges', '⚙️', 'Gestión', 20, 'Llamadas, ritmo, time out, fuera de cola, chats y puntualidad'], ['ate', '🎧', 'Atención', 20, 'Calidad de tus llamadas contra la meta de 85 %'], ['seg', '🔁', 'Seguimiento', 20, 'Programados, leads recientes, cierre, conversiones y time to market']];
    function puntaje3(D, F) {
        const hoy = new Date(), dm = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate(), av = Math.max(1, hoy.getDate()) / dm;
        const cl = x => Math.max(0, Math.min(1, x || 0)), sc = e => e === 'ok' ? 1 : e === 'warn' ? 0.5 : e === 'bad' ? 0 : null;
        const prom = L => { const v = L.map(x => sc(x.e)).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0.5; };
        const pos = (D.emb.find(e => /POSTUL/i.test(e.n)) || {}).v || 0;
        const fMat = D.meta ? cl((D.mat || 0) / (D.meta * av)) : 0, fPos = D.meta ? cl(pos / (D.meta * 2 * av)) : 0;
        const fGes = prom([...F.G, ...(F.punt ? [F.punt] : [])]);
        const fAte = D.cal != null ? cl(D.cal / 85) : (F.A.some(a => a.v != null) ? cl(F.A.filter(a => a.v != null).reduce((a, b) => a + b.v, 0) / F.A.filter(a => a.v != null).length / 85) : 0.5);
        const fSeg = prom([...F.S, ...F.C, ...(F.ttm ? [F.ttm] : [])]);
        const r1 = x => Math.round(x * 10) / 10;
        const comp = [
            { k: 'mot', n: 'Motores: matrículas', max: 24, pts: r1(24 * fMat) }, { k: 'mot', n: 'Motores: postulantes', max: 16, pts: r1(16 * fPos) },
            { k: 'ges', n: 'Gestión', max: 20, pts: r1(20 * fGes) }, { k: 'ate', n: 'Atención', max: 20, pts: r1(20 * fAte) }, { k: 'seg', n: 'Seguimiento', max: 20, pts: r1(20 * fSeg) }];
        return comp;
    }
    function tanques(J) {
        return T3.map(t => { const c = J.comp.filter(x => x.k === t[0]), p = c.reduce((a, x) => a + x.pts, 0), f = p / t[3];
            return `<div class="c3-tk ${f >= .75 ? 'ok' : f >= .5 ? 'warn' : 'bad'}" title="${esc(t[4])}"><span>${t[1]} ${t[2]}</span><div><i style="width:${Math.round(f * 100)}%"></i></div><b>${Math.round(p)}<small>/${t[3]}</small></b></div>`; }).join('');
    }
    function c3Nivel(D, J) {
        const n = J.niv;
        const esc5 = NIV.slice().reverse().map(x => `<span class="${x[0] === n[0] ? 'on' : (J.pts >= x[1] ? 'pas' : '')}" style="--c:${x[4]}" title="${x[0]}: ${x[1] ? x[1] + '+ pts' : 'inicio'}${x[2] ? ' y ' + x[2] + ' requisitos' : ''}"><em>${x[3]}</em><small>${x[1] || '0'}</small></span>`).join('');
        return `<section class="c3-box c3-niv"><div class="c3-h">🏅 ALTITUD · nivel de la semana</div>
          <div class="c3-nv"><span class="c3-av" style="--c:${n[4]}">${n[3]}</span><div><b>${esc(n[0])}</b><small>${J.nc} de 4 requisitos</small></div><div class="c3-pt"><b>${J.pts}</b><small>/100 pts</small></div></div>
          <div class="c3-esc">${esc5}</div>
          <div class="c3-tks">${tanques(J)}</div>
          <p class="c3-tip">${J.sig ? `Para <b>${J.sig[3]} ${J.sig[0]}</b> te falta <b>${esc(J.falta)}</b>.` : '💎 Nivel más alto.'}</p></section>`;
    }
    function c3XP(J) {
        return `<section class="c3-box c3-xp"><div class="c3-h">⚡ XP DEL MES · premios <span>${J.xp.toLocaleString('es-PE')} XP</span></div>${xpPanel(J)}</section>`;
    }
    function c3Req(D, J) {
        const R = REQ.map((r, i) => ({ r, d: reqDato(D, r[0]), ok: !!(J.cand[i] || {}).ok }));
        return `<section class="c3-box c3-req"><div class="c3-h">✅ CHECKLIST DE DESPEGUE <span>${J.nc} de 4</span></div>
          <p class="c3-sub">Plata pide 2 · Oro 3 · Diamante 4. Cada uno suma ${XPW.req} XP por semana.</p>
          ${R.map(x => `<div class="c3-rq ${x.ok ? 'ok' : 'no'}"><em>${x.r[3]}</em><div><b>${x.r[1]} <small>${x.d ? esc(x.d.vt) + ' · ' + esc(x.d.lt) : 'sin dato'}</small></b>${x.d ? medidor(x.d.v, x.d.lim, x.r[2]) : ''}</div><span>${x.ok ? '✓' : '✗'}</span></div>`).join('')}
          ${J.piloto.length ? `<p class="c3-pil">🚨 Piloto encendido: ${esc(J.piloto.join(' · '))}. La semana siguiente: 2 días sin chats BIDI.</p>` : '<p class="c3-okp">🟢 Piloto apagado: sin castigo la próxima semana.</p>'}</section>`;
    }
    function c3Radar(D, F, J) {
        const L = [], hoy = new Date(), dm = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate(), rest = Math.max(1, dm - hoy.getDate());
        const fix = { VOL: 'llega al mínimo de llamadas cada día que queda', DIS: 'nada de pausas sin aviso: baja el time out', FDC: 'quédate en cola: baja el fuera de cola' };
        REQ.slice(0, 3).forEach(r => { const x = D.q[r[0]], d = reqDato(D, r[0]); if (!x || !d || x.e === 'ok') return; L.push({ s: x.e === 'bad' ? 'crash' : 'warn', t: r[1], v: d.vt, lt: d.lt, a: fix[r[0]] }); });
        if (D.meta && D.proy != null && D.proy < D.meta) { const need = Math.max(0, D.meta - (D.mat || 0)); L.push({ s: D.proy >= D.meta * 0.7 ? 'warn' : 'crash', t: 'Matrículas del mes', v: 'proyectas ' + D.proy, lt: 'meta ' + D.meta, a: `${(need / rest).toFixed(1)} matrículas por día en los ${rest} días que quedan` }); }
        if (D.nec != null && D.ritmo != null && D.ritmo < D.nec) L.push({ s: 'warn', t: 'Preinscritos por día', v: String(D.ritmo), lt: 'necesitas ' + D.nec, a: `sube a ${D.nec} por día` });
        if (J.niv[1] > 0 && J.pts - J.niv[1] <= 3) L.push({ s: 'warn', t: 'Nivel ' + J.niv[0], v: J.pts + ' pts', lt: 'piso ' + J.niv[1], a: `estás a ${J.pts - J.niv[1]} pts de bajar: asegura postulantes y matrículas` });
        L.sort((a, b) => (a.s === 'crash' ? 0 : 1) - (b.s === 'crash' ? 0 : 1));
        const nc = L.filter(x => x.s === 'crash').length, st = nc ? 'crash' : L.length ? 'warn' : 'ok';
        return `<section class="c3-box c3-rad ${st}"><div class="c3-h">📡 RADAR DE CHOQUES <span class="${st}">${st === 'crash' ? nc + ' choque' + (nc > 1 ? 's' : '') : st === 'warn' ? 'precaución' : 'despejado'}</span></div>
          ${L.length ? L.slice(0, 4).map(x => `<div class="c3-al ${x.s}"><div><b>${x.s === 'crash' ? '⛔' : '⚠️'} ${esc(x.t)}</b><span>${esc(x.v)} · ${esc(x.lt)}</span></div><em>➜ ${esc(x.a)}</em></div>`).join('') : '<p class="c3-okp">✅ Nada en el radar. ¡Sigue así!</p>'}</section>`;
    }
    function c3Informe(D) {
        const bien = D.bien.map(b => `<li><b>${esc(b.t)}</b><span>${esc(b.d)}</span></li>`).join('') + (D.sigue.length ? `<li><b>En tus llamadas, sigue haciendo</b><span>${D.sigue.map(esc).join(' · ')}</span></li>` : '');
        const foco = D.foco.map((f, i) => `<li><em>${i + 1}</em><div><b>${esc(f.t)}</b><span>${esc(f.dato)}</span>${f.meta ? `<span class="m">🏁 ${esc(f.meta)}</span>` : ''}</div></li>`).join('');
        const emb = D.emb.length ? `<div class="c3-emb">${D.emb.map((e, i) => `<div><span>${esc(e.n)}</span><b>${e.v}</b>${i && D.pasos[i - 1] ? `<small>${D.pasos[i - 1][0]} % · meta ${D.pasos[i - 1][1]} %</small>` : '<small>&nbsp;</small>'}</div>`).join('')}</div>` : '';
        const tiempo = D.tiempo.length ? `<h5>¿En qué uso mi tiempo?</h5>${D.tiempo.map(t => `<div class="c3-tr"><span>${esc(t.n)} <small>${esc(t.meta)}${t.top != null ? ' · los que avanzan ' + t.top + '%' : ''}</small></span><b>${t.tu == null ? 's/d' : t.tu + '%'}</b></div>`).join('')}` : '';
        const res = D.resumen.length ? `<h5>Mi resumen en 6 puntos <small>80+ fuerte</small></h5>${D.resumen.map(r => `<div class="c3-rs"><span>${esc(r.n)}</span><div><i class="${r.v == null ? '' : r.v >= 80 ? 'ok' : r.v >= 60 ? 'warn' : 'bad'}" style="width:${r.v || 0}%"></i></div><b>${r.v == null ? 's/d' : r.v}</b></div>`).join('')}` : '';
        return `<div class="c3-inf"><div class="c3-ic ok"><h4>💪 Lo que haces bien</h4><ul class="c3-bien">${bien || '<li>Sin datos en este corte.</li>'}</ul></div>
          <div class="c3-ic bad"><h4>🎯 Tu plan de vuelo esta semana</h4>${D.plan ? `<p class="c3-plan">${esc(D.plan)}</p>` : ''}<ol class="c3-plf">${foco || '<li>Sin datos en este corte.</li>'}</ol></div>
          <div class="c3-ic"><h4>📎 Mis números del mes</h4>${emb}${tiempo}${res}</div></div>`;
    }
    function c3Mision(D) {
        const f = (D.foco || [])[0]; if (!f) return '<p class="c3-okp">Sin misión en este corte.</p>';
        return `<div class="c3-mis"><div><small>MISIÓN DE LA SEMANA</small><b>${esc(f.t)}</b><span>${esc(f.dato)}</span>${f.meta ? `<p>🏁 ${esc(f.meta)}</p>` : ''}</div>
          <div>${f.pasos && f.pasos.length ? `<ol>${f.pasos.slice(0, 3).map(p => `<li>${esc(p)}</li>`).join('')}</ol>` : ''}${f.guion ? `<q>${esc(f.guion)}</q>` : ''}
          ${(D.foco || []).slice(1, 3).length ? `<p class="c3-nx">Después: ${(D.foco || []).slice(1, 3).map((x, i) => `<span>${i + 2}. ${esc(x.t)}</span>`).join('')}</p>` : ''}</div></div>`;
    }
    function c3Juego(J) {
        const fm = x => Math.round(x).toLocaleString('es-PE');
        return `<div class="c3-how">
          <div><h5>1 · Altitud (nivel de la semana)</h5><p>Tu puntaje de 0 a 100 se llena con 4 tanques, igual que la cabina:</p>
            ${T3.map(t => `<div class="c3-r"><span>${t[1]} <b>${t[2]}</b> <small>${esc(t[4])}</small></span><b>${t[3]}</b></div>`).join('')}
            <p>Verde vale completo, ámbar la mitad y rojo cero. Se compara con lo que deberías llevar a la fecha.</p></div>
          <div><h5>2 · Checklist de despegue</h5><p>4 requisitos: llamadas por día, time out, fuera de cola y calidad ≥ 75 %.</p>
            ${NIV.slice().reverse().map(x => `<div class="c3-r"><span>${x[3]} <b>${x[0]}</b></span><b>${x[1] ? x[1] + '+ pts' : 'inicio'}${x[2] ? ' · ' + x[2] + ' req.' : ''}</b></div>`).join('')}
            <p>Con 0–1 requisitos el tope es Bronce. 🚨 Piloto encendido (time out, fuera de cola o llamadas en rojo) = 2 días sin chats BIDI la semana siguiente.</p></div>
          <div><h5>3 · XP del mes → premios</h5>
            <div class="c3-r"><span>🎓 Matrícula</span><b>${XPW.mat}</b></div><div class="c3-r"><span>📨 Postulante</span><b>${XPW.pos}</b></div><div class="c3-r"><span>📝 Preinscrito</span><b>${XPW.pre}</b></div><div class="c3-r"><span>✅ Requisito cumplido, cada semana</span><b>${XPW.req}</b></div>
            ${PREMIOS.map(p => `<div class="c3-r ${J.xp >= p[0] ? 'on' : ''}"><span>${p[1]} ${esc(p[2])}</span><b>${J.xp >= p[0] ? '✓' : fm(p[0])}</b></div>`).join('')}
            <p>El nivel se reinicia cada lunes; el XP se acumula en el mes. Al desbloquear un premio, avisa a tu supervisor.</p></div></div>`;
    }
    function cabina3(D, F, J, T, mio, tot) {
        const AL = alertas(F, D), hoy = new Date(), dm = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate(), dia = hoy.getDate();
        const embPos = (D.emb.find(e => /POSTUL/i.test(e.n)) || {}).v, metaPos = D.meta ? D.meta * 2 : null, proyPos = embPos != null ? Math.round(embPos / Math.max(1, dia) * dm) : null;
        const ins = (inner, cls) => `<div class="cb2-ins ${cls || ''}">${inner}</div>`;
        const big = (v, meta, proy, col, lab, unit) => ins(dial({ s: 200, f: meta ? v / meta : 0, col, big: v == null ? '—' : v, unit, marker: meta && proy != null ? proy / meta : null, ticks: 20, sw: 14, fs: 50, label: lab }) +
            `<b style="color:${col}">${lab}</b><small>${meta ? Math.round((v || 0) / meta * 100) + ' % de ' + meta : ''}${proy != null ? ' · proyecta ' + proy : ''}</small>`, 'big');
        const mini = (x, s) => ins(dial({ s: s || 96, f: x.f == null ? 0 : x.f, col: COL[x.e], big: x.v, ticks: 4, sw: 7, fs: 17, label: x.n }) + `<b>${esc(x.n)}</b><small>meta ${esc(x.m)}</small>`, 'mini ' + x.e);
        const bad = AL.filter(a => a.e === 'bad'), top3 = (bad.length ? bad : AL.filter(a => a.e === 'warn')).slice(0, 3);
        const cnt = { ok: 0, warn: 0, bad: 0 }; AL.forEach(a => { if (cnt[a.e] != null) cnt[a.e]++; });
        const hz = horizonte(F.A, D.cal), calE = D.cal == null ? 'na' : D.cal >= 85 ? 'ok' : D.cal >= 75 ? 'warn' : 'bad';
        const ttmG = F.ttm ? ins(dial({ s: 96, f: Math.min(1, F.ttm.v / Math.max(1, F.ttm.m * 4)), col: COL[F.ttm.e], big: F.ttm.v + ' d', ticks: 4, sw: 7, fs: 17, marker: 0.25, label: 'Time to market' }) + `<b>Time to market</b><small>meta ${F.ttm.m} d</small>`, 'mini ' + F.ttm.e) : '';
        const thr = F.C.map(c => `<div class="cb2-thr ${c.e}"><div class="cb2-thrt"><i style="height:${Math.max(3, Math.min(100, c.v))}%"></i><u style="bottom:${Math.min(100, c.m)}%"><em>${c.m}%</em></u></div><b>${c.v}%</b><span>${esc(c.n)}</span></div>`).join('');
        const semMax = Math.max(1, ...D.sem.map(s => Math.max(s.ant || 0, s.act || 0)));
        const sem = D.sem.length ? `<div class="cb2-mfd"><div class="cb2-mfh"><b>ESTA SEMANA vs PASADA</b></div>${D.sem.map(s => { const up = (s.act || 0) >= (s.ant || 0);
            return `<div class="cb2-sr"><span>${esc(s.n)}</span><div class="cb2-sb"><i class="p" style="width:${Math.round((s.ant || 0) / semMax * 100)}%"></i><i class="a ${up ? 'ok' : 'bad'}" style="width:${Math.round((s.act || 0) / semMax * 100)}%"></i></div><b class="${up ? 'ok' : 'bad'}">${s.act == null ? '—' : s.act}<small> vs ${s.ant == null ? '—' : s.ant}</small></b></div>`; }).join('')}</div>` : '';
        const focoT = D.foco && D.foco[0] ? D.foco[0].t : '';
        const wx = J.piloto.length || J.pts < 40 ? 'storm' : J.pts < 60 ? 'cloud' : 'sun';
        const SKY = { sun: ['#2f6fd6', '#7fb6ff', '#cfe6ff', '#3c5a7a'], cloud: ['#0d1b3d', '#3b5ea8', '#f2a65a', '#2a2140'], storm: ['#05070f', '#1b2436', '#3a4458', '#0d0f18'] }[wx];
        const wind = `<section class="c3-wind w-${wx}">
            <svg class="c3-sky" viewBox="0 0 800 300" preserveAspectRatio="none" aria-hidden="true"><defs>
              <linearGradient id="c3W" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKY[0]}"/><stop offset=".55" stop-color="${SKY[1]}"/><stop offset=".8" stop-color="${SKY[2]}"/><stop offset="1" stop-color="${SKY[3]}"/></linearGradient></defs>
              <rect width="800" height="300" fill="url(#c3W)"/><path d="M0 250 Q200 238 400 244 T800 240 V300 H0z" fill="#1b1730"/>
              <path d="M380 300 L396 246 H404 L420 300z" fill="#2e2c44"/><g fill="#fff" opacity=".16"><ellipse cx="150" cy="80" rx="90" ry="10"/><ellipse cx="640" cy="64" rx="110" ry="12"/></g></svg>
            <div class="c3-post"></div>
            <div class="c3-hud">
              <div class="c3-top"><div><small>CABINA DE</small><h2>${esc(D.nombre)}</h2><span>${esc(D.sub)}</span></div>
                <div class="c3-chips"><div><small>RANKING</small><b>${esc(D.rank || '—')}</b><em>${esc(D.rankDe || '')}</em></div><div><small>NIVEL FICHA</small><b>${esc(D.nivel || '—')}</b></div></div></div>
              <div class="c3-foco">${focoT ? `🎯 FOCO: ${esc(focoT)}` : 'Sin foco en este corte'}</div>
              <div class="c3-hal">${top3.map(a => `<span class="${a.e}">${a.e === 'bad' ? '⚠' : '△'} ${esc(a.n)} <b>${esc(a.v)}</b><small>/ ${esc(a.m)}</small></span>`).join('') || '<span class="ok">✓ todo en regla</span>'}</div>
              <div class="c3-hn"><span class="c3-wx">${wx === 'sun' ? '☀️ Cielo despejado' : wx === 'cloud' ? '⛅ Nubes: cuidado' : '⛈️ Tormenta'}</span><span><i class="bad">${cnt.bad}</i> revisar · <i class="warn">${cnt.warn}</i> cerca · <i class="ok">${cnt.ok}</i> en regla</span></div>
            </div></section>`;
        const ges = `<section class="c3-box c3-ges"><div class="c3-h">⚙️ GESTIÓN <span>${Math.round(J.comp.filter(c => c.k === 'ges').reduce((a, c) => a + c.pts, 0))}/20</span></div>
            <div class="cb2-g3">${F.G.map(x => mini(x)).join('')}${F.punt ? ins(`<div class="cb2-lamp ${F.punt.e}"><i></i></div><b>Puntualidad</b><small>${esc(F.punt.v)} de días</small>`, 'mini lamp ' + F.punt.e) : ''}</div></section>`;
        const mot = `<section class="c3-box c3-mot"><div class="c3-h">🎓 MOTORES DEL MES <span>${Math.round(J.comp.filter(c => c.k === 'mot').reduce((a, c) => a + c.pts, 0))}/40</span></div>
            <div class="cb2-mid">${big(D.mat, D.meta, D.proy, '#e0bb3f', 'MATRÍCULAS', 'matrículas')}${big(embPos, metaPos, proyPos, '#5aa9ff', 'POSTULANTES', 'postulantes')}</div></section>`;
        const ate = `<section class="c3-box c3-ate"><div class="c3-h">🎧 ATENCIÓN <span>${Math.round(J.comp.filter(c => c.k === 'ate').reduce((a, c) => a + c.pts, 0))}/20</span></div>
            <div class="c3-att">${ins(hz.svg + `<b class="${hz.lvl}">${esc(hz.txt)}</b>`, 'ai')}
              <div class="cb2-att2">${D.cal != null ? `<div class="c3-cal ${calE}"><b>${D.cal}%</b><small>promedio · meta 85 %<br>última ${D.calUlt != null ? D.calUlt + '%' : '—'}</small></div>` : ''}
                <div class="cb2-ets">${F.A.map(a => `<div class="${a.e}"><span>${esc(a.n)}</span><b>${a.v == null ? '—' : a.v + '%'}</b></div>`).join('')}</div></div></div>
            <button class="cb2-tbtn" onclick="cabTab('tec')">🎮 Árbol de técnicas <b>${mio} de ${tot}</b> ▸</button></section>`;
        const seg = `<section class="c3-box c3-seg"><div class="c3-h">🔁 SEGUIMIENTO <span>${Math.round(J.comp.filter(c => c.k === 'seg').reduce((a, c) => a + c.pts, 0))}/20</span></div>
            <div class="c3-s1">${F.S.map(x => mini(x, 92)).join('')}${ttmG}</div><div class="c3-s2"><div class="cb2-thrs">${thr}</div>${sem}</div></section>`;
        let tab = 'inf'; try { tab = sessionStorage.getItem('cgo_cab_tab') || 'inf'; } catch (e) {}
        const TABS = [['inf', '📋 Informe'], ['mis', '🎯 Misión'], ['riv', '⚔️ Rivales'], ['bit', '📖 Bitácora'], ['tec', '🎮 Técnicas'], ['how', '🧮 Cómo se juega'], ['liga', '🏆 Liga']];
        const panes = { inf: c3Informe(D), mis: c3Mision(D), riv: rivales(D) || '<p class="c3-okp">Sin comparación en este corte.</p>', bit: bitacora(D) || '<p class="c3-okp">Sin bitácora en este corte.</p>', tec: (arbol(D, F.A, T) || '<p class="c3-okp">Sin árbol de técnicas.</p>').replace(' id="cabTree" hidden', ' id="cabTree"'), how: c3Juego(J), liga: '<div id="cabLiga"><p class="c3-okp">Pulsa la pestaña para calcular la liga.</p></div>' };
        const mfd = `<section class="c3-mfd"><nav>${TABS.map(t => `<button data-t="${t[0]}" class="${t[0] === tab ? 'on' : ''}" onclick="cabTab('${t[0]}')">${t[1]}</button>`).join('')}</nav>
            ${TABS.map(t => `<div class="c3-pane" data-p="${t[0]}" ${t[0] === tab ? '' : 'hidden'}>${panes[t[0]]}</div>`).join('')}</section>`;
        return `<div class="gq c3">${c3Nivel(D, J)}${wind}${c3XP(J)}${ges}${mot}${ate}${c3Req(D, J)}${seg}${c3Radar(D, F, J)}${mfd}</div>`;
    }
    // ======== CABINA v4 (09/12/2026 23:00): 4 propuestas de juego para elegir + gremios ========
    // A ⭐ Estrellas · B ✈️ Millas · C 🏆 Liga · D 🛡️ Gremios. Arriba: barra de nivel y barra de XP/premios a todo el ancho.
    const PROPS = [['A', '⭐', 'Estrellas', '5 estrellas por semana, una por frente'], ['B', '✈️', 'Millas', 'Una sola moneda: tus millas del mes'], ['C', '🏆', 'Liga', 'Divisiones con ascenso y descenso'], ['D', '🛡️', 'Gremios', 'Estrellas + equipo: tu gremio suma contigo']];
    const FR5 = [['ges', '⚙️', 'Gestión'], ['ate', '🎧', 'Atención'], ['seg', '🔁', 'Seguimiento']]; // v8: 3 frentes (Resultados da puntos y el nivel Diamante; Disciplina pasó a las tarjetas)
    const NIVS = [['Aprendiz', '🌱', '#8fd18a'], ['Bronce', '🥉', '#e09a5a'], ['Plata', '🥈', '#d7dce8'], ['Oro', '🥇', '#ffd23f'], ['Diamante', '💎', '#7fd8ff']];
    const MILLAS = [0, 1000, 2500, 4000, 6000];
    const GREM = [['A', '🦅', 'Halcones', '#5aa9ff'], ['B', '🐺', 'Lobos', '#b48bff'], ['C', '🦁', 'Leones', '#ffd23f'], ['D', '🐉', 'Dragones', '#ff7a6b'], ['E', '🦈', 'Tiburones', '#3ecf8e']];
    const GXP = 20; // XP extra por cada punto que logra tu gremio en la semana (propuesta)
    function tanque(J, k) { const c = J.comp.filter(x => x.k === k), max = c.reduce((a, x) => a + x.max, 0); return max ? c.reduce((a, x) => a + x.pts, 0) / max : 0; }
    function estrellas(J) {
        const st = FR5.map(f => { const v = tanque(J, f[0]); const ok = f[0] === 'ate' ? !!(J.cand[3] || {}).ok : v >= 0.75; return { k: f[0], ic: f[1], n: f[2], v, ok }; });
        st.dia = tanque(J, 'mot') >= 0.75; return st;
    }
    function nivA(st) { const n = st.filter(s => s.ok).length; return n >= 3 ? (st.dia ? 4 : 3) : n; }
    function nivB(xp) { let i = 0; MILLAS.forEach((m, j) => { if (xp >= m) i = j; }); return i; }
    let ALL = null;
    async function todos() {
        if (ALL) return ALL;
        const T = await tecnicas(); await semanasJ(); await segJ(); await pilJ(); await estJ(); await incJ(); const rows = [];
        await Promise.all(idx.asesores.map(async a => { try { if (!cache[a.s]) { const r = await fetch('fichas/' + a.s + '.html?v=' + encodeURIComponent(idx.version || Date.now()), { cache: 'no-store' }); cache[a.s] = leer(await r.text()); cache[a.s]._s = a.s; }
            const D = cache[a.s], F = frentes(D), mio = ((T.asesores || {})[nz(D.full)] || []).length, J = juego(D, F, mio); if (D.nombre) rows.push({ s: a.s, sede: a.sede, D, J, st: estrellas(J) }); } catch (e) {} }));
        rows.sort((x, y) => y.J.pts - x.J.pts || y.J.xp - x.J.xp);
        let G = null; try { const r = await fetch('juego/gremios.json?v=' + Date.now(), { cache: 'no-store' }); if (r.ok) G = await r.json(); } catch (e) {}
        const asig = {}; let fijo = false;
        if (G && G.gremios) { fijo = true; Object.keys(G.gremios).forEach(g => G.gremios[g].forEach(s => { asig[s] = g; })); }
        const L = GREM.map(g => g[0]); let i = 0;
        rows.forEach(r => { if (!asig[r.s]) { const ronda = Math.floor(i / L.length), p = i % L.length; asig[r.s] = L[ronda % 2 ? L.length - 1 - p : p]; i++; } r.g = asig[r.s]; });
        const grem = GREM.map(g => {
            const m = rows.filter(r => r.g === g[0]), pts = {};
            FR5.forEach(f => { const n = m.filter(r => r.st.find(s => s.k === f[0]).ok).length; pts[f[0]] = { n, full: m.length && n === m.length }; });
            const total = FR5.reduce((a, f) => a + pts[f[0]].n + (pts[f[0]].full ? 1 : 0), 0), max = FR5.length * (m.length + 1);
            return { g, m, pts, total, max, pct: max ? total / max : 0 };
        }).sort((a, b) => b.pct - a.pct);
        ALL = { rows, grem, fijo, ref: (G && G.ref) || {} };
        return ALL;
    }
    window.cabGremiosPropuestos = async () => { const A = await todos(); const o = {}; A.grem.forEach(x => { o[x.g[0]] = x.m.map(r => r.s); }); return o; };
    function getProp() { return 'D'; } // v5 (10/12): se eligió la propuesta D · Gremios
    window.cabProp = p => { try { localStorage.setItem('cgo_cab_prop', p); } catch (e) {} if (slug && cache[slug]) pintar(cache[slug]); };
    // barra horizontal con hitos y un avión que avanza
    function escalaBar(o) {
        // o: {pos 0..1, hitos:[{p, ic, t, on}], ok: texto izq, der: texto der, col}
        return `<div class="c4-bar"><div class="c4-bt"><i style="width:${Math.round(Math.max(0, Math.min(1, o.pos)) * 100)}%;background:${o.col || '#ffd23f'}"></i></div>
          ${o.hitos.map(h => `<div class="c4-hi ${h.on ? 'on' : ''} ${h.cur ? 'cur' : ''}" style="left:${(h.p * 100).toFixed(1)}%"><em>${h.ic}</em><small>${esc(h.t)}</small></div>`).join('')}
          <span class="c4-pl" style="left:${(Math.max(0, Math.min(1, o.pos)) * 100).toFixed(1)}%">✈️</span></div>`;
    }
    function barraNivel(D, J, st, prop, A) {
        if (prop === 'A' || prop === 'D') {
            const n = st.filter(s => s.ok).length, lv = nivA(st);
            const hit = [[0, 0], [2, 1], [3, 2], [4, 3], [5, 4]].map(x => ({ p: x[0] / 5, ic: NIVS[x[1]][1], t: NIVS[x[1]][0] + (x[0] ? ' · ' + x[0] + '⭐' : ''), on: n >= x[0], cur: lv === x[1] }));
            const sig = [2, 3, 4, 5].find(x => x > n);
            return { lv, html: escalaBar({ pos: n / 5, hitos: hit, col: 'linear-gradient(90deg,#ffd23f,#ffb347)' }), txt: `<b>${'⭐'.repeat(n)}${'☆'.repeat(5 - n)}</b> ${n} de 5 estrellas esta semana`, falta: sig ? `Para ${NIVS[nivA(Array(sig).fill({ ok: true }))][0]} te ${sig - n === 1 ? 'falta 1 estrella' : 'faltan ' + (sig - n) + ' estrellas'}: ${st.filter(s => !s.ok).map(s => s.ic + ' ' + s.n).join(' · ')}` : '💎 Nivel máximo: 5 estrellas' };
        }
        if (prop === 'B') {
            const xp = J.XG.ganada, lv = nivB(xp), top = MILLAS[MILLAS.length - 1] * 1.08;
            const hit = MILLAS.map((m, i) => ({ p: m / top, ic: NIVS[i][1], t: NIVS[i][0] + (m ? ' · ' + (m / 1000) + 'k' : ''), on: xp >= m, cur: lv === i }));
            const sig = MILLAS[lv + 1];
            return { lv, html: escalaBar({ pos: xp / top, hitos: hit, col: 'linear-gradient(90deg,#5aa9ff,#a77cff)' }), txt: `<b>${xp.toLocaleString('es-PE')}</b> millas del mes · a tu ritmo ${J.XG.proy.toLocaleString('es-PE')}`, falta: sig ? `Para ${NIVS[lv + 1][0]} te faltan ${(sig - xp).toLocaleString('es-PE')} millas${J.XG.proy >= sig ? ' (a tu ritmo llegas)' : ''}` : '💎 Nivel máximo' };
        }
        // C · Liga: divisiones por puesto de la semana
        const R = A ? A.rows : null, pos = R ? R.findIndex(r => r.s === slug) + 1 : 0, N = R ? R.length : 21;
        const cortes = [[1, 3, 4], [4, 8, 3], [9, 13, 2], [14, 18, 1], [19, 99, 0]], dv = cortes.find(c => pos >= c[0] && pos <= c[1]) || cortes[4], lv = pos ? dv[2] : 0;
        const hit = [[N, 0, '19+'], [18, 1, '14–18'], [13, 2, '9–13'], [8, 3, '4–8'], [3, 4, 'Top 3']].map(x => ({ p: 1 - (x[0] - 1) / Math.max(1, N - 1), ic: NIVS[x[1]][1], t: NIVS[x[1]][0] + ' · ' + x[2], on: lv >= x[1], cur: lv === x[1] }));
        const zona = !pos ? '' : pos === dv[0] && lv < 4 ? '⬆️ Zona de ascenso: si sigues así, subes de división' : pos === Math.min(dv[1], N) && lv > 0 ? '⬇️ Zona de descenso: cuida tu puesto' : 'Zona segura de tu división';
        return { lv, html: escalaBar({ pos: pos ? 1 - (pos - 1) / Math.max(1, N - 1) : 0, hitos: hit, col: 'linear-gradient(90deg,#3ecf8e,#ffd23f)' }), txt: pos ? `Puesto <b>#${pos}</b> de ${N} esta semana · ${J.pts} pts` : 'Calculando la liga…', falta: zona };
    }
    function luces(D, J) {
        return `<div class="c4-lz">${REQ.map((r, i) => { const d = reqDato(D, r[0]), ok = !!(J.cand[i] || {}).ok; return `<div class="${ok ? 'ok' : 'no'}" title="${esc(r[1])} · ${d ? esc(d.lt) : 'sin dato'}"><em>${r[3]}</em><b>${d ? esc(d.vt) : '—'}</b><small>${esc(r[1].replace(' por día', ''))}</small><i>${ok ? '✓' : '✗'}</i></div>`; }).join('')}</div>
          ${J.piloto.length ? `<p class="c3-pil">🚨 Piloto encendido → 2 días sin chats BIDI la próxima semana</p>` : '<p class="c3-okp">🟢 Piloto apagado</p>'}`;
    }
    function proximo(D, F, J, st) {
        const L = [], hoy = new Date(), dm = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate(), rest = Math.max(1, dm - hoy.getDate());
        const tip = { VOL: ['📞', 'Llamadas', 'llega a 130 por día'], DIS: ['⏳', 'Time out', 'avisa antes de cada pausa'], FDC: ['🚶', 'Fuera de cola', 'quédate en cola'] };
        ['VOL', 'DIS', 'FDC'].forEach(k => { const x = D.q[k]; if (x && x.e === 'bad') L.push({ s: 'bad', ic: tip[k][0], n: tip[k][1], v: x.v, a: tip[k][2] }); });
        if (D.meta && D.proy != null && D.proy < D.meta) L.push({ s: D.proy < D.meta * 0.7 ? 'bad' : 'warn', ic: '🎓', n: 'Matrículas', v: (D.meta - (D.mat || 0)) + ' faltan', a: ((D.meta - (D.mat || 0)) / rest).toFixed(1) + ' por día' });
        if (D.nec != null && D.ritmo != null && D.ritmo < D.nec) L.push({ s: 'warn', ic: '📝', n: 'Preinscritos', v: D.ritmo + ' / día', a: 'sube a ' + D.nec + ' por día' });
        const peor = F.A.filter(a => a.v != null).sort((a, b) => a.v - b.v)[0]; if (peor && peor.v < 85) L.push({ s: peor.v < 75 ? 'bad' : 'warn', ic: '🎧', n: peor.n, v: peor.v + '%', a: 'practica esta etapa' });
        L.sort((a, b) => (a.s === 'bad' ? 0 : 1) - (b.s === 'bad' ? 0 : 1));
        return L.length ? `<div class="c4-px">${L.slice(0, 4).map(x => `<div class="${x.s}"><em>${x.ic}</em><div><b>${esc(x.n)} <span>${esc(x.v)}</span></b><small>➜ ${esc(x.a)}</small></div></div>`).join('')}</div>` : '<p class="c3-okp">✅ Todo en regla. ¡Sigue así!</p>';
    }
    function atencionBarras(F, D) {
        const calE = D.cal == null ? 'na' : D.cal >= 85 ? 'ok' : D.cal >= 75 ? 'warn' : 'bad';
        return `<div class="c4-at"><div class="c4-eq">${F.A.map(a => `<div class="${a.e}"><div class="c4-eqt"><i style="height:${Math.max(3, Math.min(100, a.v || 0))}%"></i><u></u></div><b>${a.v == null ? '—' : a.v + '%'}</b><small>${esc(a.n)}</small></div>`).join('')}</div>
          ${D.cal != null ? `<div class="c3-cal ${calE}"><b>${D.cal}%</b><small>promedio<br>meta 85 %<br>última ${D.calUlt != null ? D.calUlt + '%' : '—'}</small></div>` : ''}</div>`;
    }
    // ---------- v5 (10/12): calidad como cuadro de crecimiento + ficha de cada indicador al hacer clic ----------
    let PVD = null;
    async function pvData() {
        if (PVD) return PVD;
        try { const r = await fetch('../Propuesta-de-Valor/data.json?v=' + Date.now(), { cache: 'no-store' }); PVD = r.ok ? await r.json() : { evaluacion: [] }; } catch (e) { PVD = { evaluacion: [] }; }
        return PVD;
    }
    const plano = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]/g, ' ').split(/\s+/).filter(w => w.length > 2);
    const ETQ = [['conf', 'Ganar confianza', '#5aa9ff', 15], ['nec', 'Identificar necesidades', '#a77cff', 26], ['sol', 'Solucionar problemas', '#3ecf8e', 36], ['cie', 'Cerrar', '#ff9f5a', 23]];
    function historialCal(D) {
        const ev = (PVD && PVD.evaluacion) || []; if (!ev.length) return [];
        const a = idx && idx.asesores ? idx.asesores.find(x => x.s === (D._s || slug)) : null;
        const mio = plano((a && a.n) || D.full || D.nombre);
        const nombres = [...new Set(ev.map(r => r.ASESOR).filter(Boolean))];
        let best = null, bs = 0; nombres.forEach(n => { const t = plano(n), s = mio.filter(w => t.includes(w)).length; if (s > bs) { bs = s; best = n; } });
        if (!best || bs < 2) return [];
        const pc = v => { const m = String(v == null ? '' : v).replace(',', '.').match(/-?\d+(\.\d+)?/); return m ? Math.round(parseFloat(m[0])) : null; };
        const fe = s => { const m = String(s || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); return m ? new Date(+m[3], +m[2] - 1, +m[1]) : null; };
        const key = n => Object.keys(ev[0]).find(k => k.startsWith(n) && !/Fortaleza|Oportunidad/.test(k));
        const K = ETQ.map(e => key(e[1]));
        return ev.filter(r => r.ASESOR === best).map(r => ({ f: fe(r.Fecha || r['FECHA DE EVA.']), ft: String(r.Fecha || '').slice(0, 5), sc: pc(r['Score cualitativo']), e: K.map(k => k ? pc(r[k]) : null), ev: r.Evaluador || '' }))
            .filter(x => x.f && x.sc != null).sort((a, b) => a.f - b.f);
    }
    function graficoCrec(H) {
        const W = 560, Ht = 200, l = 34, r = 24, t = 14, b = 30, n = H.length;
        const vs = H.flatMap(h => [h.sc, ...h.e]).filter(v => v != null), lo = Math.max(40, Math.min(60, Math.floor((Math.min(...vs) - 5) / 10) * 10));
        const X = i => l + (n === 1 ? (W - l - r) / 2 : i * (W - l - r) / (n - 1)), Y = v => t + (100 - Math.max(lo, Math.min(100, v))) / (100 - lo) * (Ht - t - b);
        let s = `<svg class="c5-chart" viewBox="0 0 ${W} ${Ht}" role="img" aria-label="Crecimiento de calidad en las últimas ${n} evaluaciones">`;
        s += `<rect x="${l}" y="${Y(75)}" width="${W - l - r}" height="${Ht - b - Y(75)}" fill="rgba(255,93,108,.07)"/>`;
        for (let g = lo; g <= 100; g += 10) s += `<line x1="${l}" x2="${W - r}" y1="${Y(g)}" y2="${Y(g)}" stroke="rgba(120,200,255,.10)"/><text x="${l - 6}" y="${Y(g) + 3.5}" text-anchor="end" class="c5-ax">${g}</text>`;
        s += `<line x1="${l}" x2="${W - r}" y1="${Y(85)}" y2="${Y(85)}" stroke="#ffd23f" stroke-dasharray="5 4" stroke-width="1.4"/><text x="${W - r}" y="${Y(85) - 4}" text-anchor="end" class="c5-ax c5-meta">META 85</text>`;
        H.forEach((h, i) => { if (n <= 10 || i % 2 === 0 || i === n - 1) s += `<text x="${X(i)}" y="${Ht - 10}" text-anchor="middle" class="c5-ax">${h.ft}</text>`; });
        ETQ.forEach((e, k) => { const p = H.map((h, i) => h.e[k] == null ? null : [X(i), Y(h.e[k])]).filter(Boolean); if (p.length > 1) s += `<polyline class="c5-ln" data-k="${e[0]}" points="${p.map(q => q.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${e[2]}" stroke-width="1.6" stroke-opacity=".75" stroke-linejoin="round"/>`; });
        const ps = H.map((h, i) => [X(i), Y(h.sc)]);
        s += `<polygon points="${ps.map(q => q.map(v => v.toFixed(1)).join(',')).join(' ')} ${X(n - 1).toFixed(1)},${Ht - b} ${X(0).toFixed(1)},${Ht - b}" fill="url(#c5g)" opacity=".5"/>`;
        s += `<defs><linearGradient id="c5g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd23f" stop-opacity=".35"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></linearGradient></defs>`;
        s += `<polyline points="${ps.map(q => q.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#ffd23f" stroke-width="3" stroke-linejoin="round" filter="drop-shadow(0 0 4px rgba(255,210,63,.6))"/>`;
        H.forEach((h, i) => { s += `<circle cx="${X(i).toFixed(1)}" cy="${Y(h.sc).toFixed(1)}" r="${i === n - 1 ? 5 : 3.2}" fill="${h.sc >= 85 ? '#3ecf8e' : h.sc >= 75 ? '#f5b83d' : '#ff6b6b'}" stroke="#05080f" stroke-width="1.5"><title>${h.ft}: ${h.sc}%${h.ev ? ' · ' + esc(h.ev) : ''}</title></circle>`; });
        return s + '</svg>';
    }
    function calidadCrec(F, D) {
        const H = historialCal(D).slice(-10);
        const calE = D.cal == null ? 'na' : D.cal >= 85 ? 'ok' : D.cal >= 75 ? 'warn' : 'bad';
        const lado = D.cal != null ? `<div class="c3-cal ${calE}" data-info="Calidad promedio"><b>${D.cal}%</b><small>promedio<br>meta 85 %<br>última ${D.calUlt != null ? D.calUlt + '%' : '—'}</small></div>` : '';
        if (H.length < 2) return atencionBarras(F, D);
        const u = H[H.length - 1], p = H[H.length - 2], k3 = Math.min(3, Math.floor(H.length / 2));
        const avg = a => a.reduce((x, y) => x + y, 0) / a.length, ant = avg(H.slice(0, k3).map(h => h.sc)), rec = avg(H.slice(-k3).map(h => h.sc)), dt = Math.round(rec - ant);
        const tend = dt >= 3 ? ['up', `▲ Subiendo +${dt} pts`] : dt <= -3 ? ['down', `▼ Bajando ${dt} pts`] : ['flat', '◆ Estable'];
        const chips = ETQ.map((e, k) => { const v = u.e[k], pv = p.e[k], d = v != null && pv != null ? v - pv : null, st = v == null ? 'na' : v >= 85 ? 'ok' : v >= 75 ? 'warn' : 'bad';
            return `<button class="c5-chip ${st}" style="--lc:${e[2]}" data-info="${esc(e[1])}" data-k="${e[0]}"><i></i><span>${esc(e[1])}<small>pesa ${e[3]} %</small></span><b>${v == null ? '—' : v + '%'}</b><em class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d == null ? '' : d > 0 ? '▲' + d : d < 0 ? '▼' + Math.abs(d) : '='}</em></button>`; }).join('');
        return `<div class="c5-crec"><div class="c5-mfd"><div class="c5-mh"><span>CRECIMIENTO · ÚLTIMAS ${H.length} EVALUACIONES</span><em class="${tend[0]}">${tend[1]}</em></div>${graficoCrec(H)}
              <div class="c5-leg"><span><i style="background:#ffd23f"></i>Puntaje total</span>${ETQ.map(e => `<span><i style="background:${e[2]}"></i>${esc(e[1])}</span>`).join('')}</div></div>
            <div class="c5-side">${lado}<div class="c5-last"><small>ÚLTIMA EVALUACIÓN</small><b>${u.ft}</b><span>${u.sc}% ${u.sc - p.sc > 0 ? '▲' : u.sc - p.sc < 0 ? '▼' : '='} ${Math.abs(u.sc - p.sc)}</span></div></div></div>
          <div class="c5-chips">${chips}</div><p class="c3-sub">👆 Toca cada etapa para ver de qué trata, un ejemplo y su valor ideal.</p>`;
    }
    // ---------- v6 (10/12 06:15): calidad compacta (total vs mejor vs equipo vs meta), araña de gestión comercial, seguimiento en una línea ----------
    function refCal(A) {
        const R = (A && A.rows || []).filter(r => r.D && r.D.cal != null);
        if (!R.length) return null;
        const best = R.slice().sort((a, b) => b.D.cal - a.D.cal)[0];
        return { best: best.D.cal, bestN: best.D.nombre, avg: Math.round(R.reduce((a, r) => a + r.D.cal, 0) / R.length) };
    }
    function graficoCal(H, ref) {
        const W = 420, Ht = 180, l = 30, r = 12, t = 12, b = 24, n = H.length;
        const vs = H.map(h => h.sc).concat(ref ? [ref.best, ref.avg] : []).filter(v => v != null), lo = Math.max(40, Math.min(70, Math.floor((Math.min(...vs) - 5) / 10) * 10));
        const X = i => l + (n === 1 ? (W - l - r) / 2 : i * (W - l - r) / (n - 1)), Y = v => t + (100 - Math.max(lo, Math.min(100, v))) / (100 - lo) * (Ht - t - b);
        let s = `<svg class="c5-chart" viewBox="0 0 ${W} ${Ht}" role="img" aria-label="Tu puntaje de calidad frente a la meta, el mejor asesor y el promedio del equipo">`;
        for (let g = lo; g <= 100; g += 10) s += `<line x1="${l}" x2="${W - r}" y1="${Y(g)}" y2="${Y(g)}" stroke="rgba(120,200,255,.08)"/><text x="${l - 5}" y="${Y(g) + 3.5}" text-anchor="end" class="c5-ax">${g}</text>`;
        const hl = (v, col, dash) => `<line x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${col}" stroke-dasharray="${dash}" stroke-width="1.6"/>`;
        s += hl(85, '#ffd23f', '6 4');
        if (ref) { s += hl(ref.best, '#3ecf8e', '2 3'); s += hl(ref.avg, '#5aa9ff', '2 3'); }
        H.forEach((h, i) => { if (n <= 8 || i % 2 === 0 || i === n - 1) s += `<text x="${X(i)}" y="${Ht - 7}" text-anchor="middle" class="c5-ax">${h.ft}</text>`; });
        const ps = H.map((h, i) => [X(i), Y(h.sc)]);
        s += `<polyline points="${ps.map(q => q.map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#f3c969" stroke-width="3" stroke-linejoin="round"/>`;
        H.forEach((h, i) => { s += `<circle cx="${X(i).toFixed(1)}" cy="${Y(h.sc).toFixed(1)}" r="${i === n - 1 ? 5 : 3}" fill="${h.sc >= 85 ? '#3ecf8e' : h.sc >= 75 ? '#f5b83d' : '#ff6b6b'}" stroke="#05080f" stroke-width="1.5"><title>${h.ft}: ${h.sc}%</title></circle>`; });
        return s + '</svg>';
    }
    function calidadV6(F, D, A) {
        const H = historialCal(D).slice(-10), ref = refCal(A);
        const calE = D.cal == null ? 'na' : D.cal >= 85 ? 'ok' : D.cal >= 75 ? 'warn' : 'bad';
        const u = H[H.length - 1], p = H[H.length - 2];
        const kpis = `<div class="c6-k">
            <div class="${calE}" data-info="Calidad promedio"><small>TU PROMEDIO</small><b>${D.cal != null ? D.cal + '%' : '—'}</b>${u ? `<em>última ${u.sc}%${p ? (u.sc > p.sc ? ' ▲' : u.sc < p.sc ? ' ▼' : '') : ''}</em>` : ''}</div>
            <div class="meta"><small>META</small><b>85%</b><em>${D.cal != null ? (D.cal >= 85 ? 'cumplida' : 'faltan ' + (85 - D.cal) + ' pts') : ''}</em></div>
            <div class="best"><small>MEJOR ASESOR</small><b>${ref ? ref.best + '%' : '—'}</b><em>${ref ? esc(ref.bestN) : ''}</em></div>
            <div class="avg"><small>PROMEDIO EQUIPO</small><b>${ref ? ref.avg + '%' : '—'}</b><em>${ref && D.cal != null ? (D.cal >= ref.avg ? 'estás arriba' : 'estás debajo') : ''}</em></div></div>`;
        const graf = H.length >= 2 ? `<div class="c5-mfd">${graficoCal(H, ref)}<div class="c6-leg"><span><i style="background:#f3c969"></i>Tu puntaje</span><span><i class="d" style="border-color:#ffd23f"></i>Meta</span><span><i class="d" style="border-color:#3ecf8e"></i>Mejor</span><span><i class="d" style="border-color:#5aa9ff"></i>Equipo</span></div></div>` : atencionBarras(F, D);
        const et = F.A.length ? `<div class="c6-et">${F.A.map(a => `<button class="${a.e}" data-info="${esc(a.n)}"><span>${esc(a.n)}</span><b>${a.v == null ? '—' : a.v + '%'}</b></button>`).join('')}</div>` : '';
        return kpis + graf + et;
    }
    function aranaGestion(D) {
        const K = [['VOL', 'Llamadas'], ['RIT', 'Ritmo PRE'], ['PRG', 'Programa'], ['FRE', 'Recientes'], ['CIE', 'Cierre PRE'], ['CHT', 'Chats'], ['DIS', 'Time out'], ['FDC', 'F. de cola']];
        const ax = K.filter(k => D.q && D.q[k[0]] && D.q[k[0]].f != null).map(k => ({ k: k[0], n: k[1], f: Math.max(0, Math.min(1, D.q[k[0]].f)), e: D.q[k[0]].e, v: D.q[k[0]].v, m: D.q[k[0]].m }));
        if (D.punt != null) ax.push({ k: 'PUN', n: 'Puntual', f: Math.max(0, Math.min(1, D.punt / 100)), e: D.punt >= 95 ? 'ok' : D.punt >= 85 ? 'warn' : 'bad', v: D.punt + '%', m: '95%' });
        if (ax.length < 3) return '';
        const S = 260, c = S / 2, R = 88, N = ax.length, P = (i, f) => { const a = -Math.PI / 2 + i * 2 * Math.PI / N; return [c + Math.cos(a) * R * f, c + Math.sin(a) * R * f]; };
        const CO = { ok: '#5ff0b0', warn: '#ffd23f', bad: '#ff6b78', na: '#9aa6c2' };
        let s = `<svg viewBox="0 0 ${S} ${S}" class="c6-spi" role="img" aria-label="Gestión comercial: cada indicador frente a su meta">`;
        [.25, .5, .75, 1].forEach(g => { s += `<polygon points="${ax.map((_, i) => P(i, g).map(v => v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="rgba(160,255,210,${g === 1 ? .55 : .16})" stroke-width="${g === 1 ? 1.4 : 1}" ${g === 1 ? 'stroke-dasharray="4 3"' : ''}/>`; });
        ax.forEach((a, i) => { const q = P(i, 1); s += `<line x1="${c}" y1="${c}" x2="${q[0].toFixed(1)}" y2="${q[1].toFixed(1)}" stroke="rgba(160,255,210,.14)"/>`; });
        s += `<polygon points="${ax.map((a, i) => P(i, Math.max(.04, a.f)).map(v => v.toFixed(1)).join(',')).join(' ')}" fill="rgba(95,240,176,.22)" stroke="#5ff0b0" stroke-width="2" stroke-linejoin="round"/>`;
        ax.forEach((a, i) => { const q = P(i, Math.max(.04, a.f)), L = P(i, 1.24); s += `<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="3.6" fill="${CO[a.e] || CO.na}"><title>${esc(a.n)}: ${esc(a.v)} / meta ${esc(a.m)}</title></circle><text x="${L[0].toFixed(1)}" y="${(L[1] + 3).toFixed(1)}" text-anchor="middle" class="c6-sl" fill="${CO[a.e] || CO.na}">${esc(a.n)}</text>`; });
        const peor = ax.filter(a => a.e === 'bad').map(a => a.n);
        return `<div class="c6-spw"><div class="c6-st">GESTIÓN COMERCIAL · vs meta</div>${s}</svg><div class="c6-sf">${peor.length ? '⚠ Falla en: ' + peor.slice(0, 3).map(esc).join(' · ') : '✓ Todo cerca o en meta'}</div></div>`;
    }
    function seguimientoLinea(F, J) {
        const it = [];
        F.S.forEach(x => it.push({ n: x.n, v: x.v, m: x.m, e: x.e }));
        if (F.ttm) it.push({ n: 'Time to market', v: F.ttm.v + ' d', m: F.ttm.m + ' d', e: F.ttm.e });
        F.C.forEach(x => it.push({ n: x.n, v: x.v + '%', m: x.m + '%', e: x.e }));
        return `<section class="c3-box c6-seg"><div class="c6-sh">🔁 SEGUIMIENTO <b>${Math.round(tanque(J, 'seg') * 20)}/20</b></div><div class="c6-sl2">${it.map(x => `<div class="${x.e}" data-info="${esc(x.n)}"><i></i><span>${esc(x.n)}</span><b>${esc(String(x.v))}</b><small>/ ${esc(String(x.m))}</small></div>`).join('')}</div></section>`;
    }
    // Ficha de cada indicador
    const INFO = {
        'Ganar confianza': { a: 'Abre con tu nombre, la UC y el motivo en los primeros 10 segundos.', q: 'Los primeros segundos de la llamada: saludas, te presentas con tu nombre y el de la UC, dices por qué llamas y generas un trato cercano.', ej: '«Hola María, te saluda Luis de la Universidad Continental. Vi que te interesa Derecho a distancia, ¿tienes 2 minutos?»', ideal: '85 % o más en cada evaluación (pesa 15 % del puntaje).', b: 'El cliente te escucha, responde con confianza y acepta seguir la conversación.', m: 'Si fallas aquí, el cliente cuelga rápido o responde a la defensiva: pierdes la llamada antes de empezar.' },
        'Identificar necesidades': { a: 'Haz 3 preguntas (trabajo, horario, motivo) antes de hablar de precio.', q: 'Preguntas antes de ofrecer: trabajo, horario, carrera, para qué quiere estudiar y qué le preocupa.', ej: '«¿Trabajas actualmente? ¿En qué horario te quedaría mejor estudiar? ¿Qué te motiva a empezar este año?»', ideal: '85 % o más (pesa 26 %).', b: 'Sabes exactamente qué beneficio mostrar y el cliente siente que lo entiendes.', m: 'Hablas de precios y requisitos sin saber qué busca: aparecen más objeciones y «lo voy a pensar».' },
        'Solucionar problemas': { a: 'Une cada beneficio a lo que te dijo: «como trabajas de día…».', q: 'Conectas la propuesta de valor con lo que te dijo y respondes sus dudas u objeciones. Es la etapa que más pesa.', ej: '«Como trabajas de día, las clases grabadas te permiten estudiar en la noche y no pierdes ninguna sesión.»', ideal: '85 % o más (pesa 36 %, la más importante).', b: 'El cliente ve que la carrera encaja con su vida y avanza a preinscribirse o pagar.', m: 'Las dudas quedan abiertas, el cliente compara con otras opciones y se enfría.' },
        'Cerrar': { a: 'Termina siempre con día y hora del siguiente paso y regístralo.', q: 'Dejas un siguiente paso concreto (día y hora), registras el compromiso y te despides con tu nombre y el de la UC.', ej: '«Te registro ahora y el jueves a las 7 pm te llamo para tu evaluación. Soy Luis, de la Continental.»', ideal: '85 % o más (pesa 23 %).', b: 'El lead queda programado con fecha: sube la conversión a postulante y matrícula.', m: 'La llamada termina en «te escribo luego»: el lead se enfría y hay que empezar de nuevo.' },
        'Calidad promedio': { a: 'Escucha 1 llamada tuya al día y corrige la etapa más baja.', q: 'Promedio de tus llamadas evaluadas por calidad. Junta las 4 etapas con su peso: confianza 15 %, necesidades 26 %, soluciones 36 % y cierre 23 %.', ej: 'Si sacas 100 en confianza, 80 en necesidades, 75 en soluciones y 80 en cierre, tu puntaje es ≈ 81 %.', ideal: '85 % o más. Menos de 75 % enciende el piloto de Disciplina.', b: 'Llamadas bien hechas convierten más con los mismos leads.', m: 'Con calidad baja se gastan leads: llamas mucho pero matriculas poco.' },
        'Calidad': { alias: 'Calidad promedio' },
        'Llamadas por día': { a: 'Bloques de 1 hora en cola sin pausas; cuenta tus llamadas al mediodía.', q: 'Cuántas llamadas haces en promedio por día en Genesys.', ej: 'Si en la semana hiciste 650 llamadas en 5 días, tu promedio es 130 por día.', ideal: 'La meta que marca tu cabina (≈130 por día).', b: 'Más contactos útiles = más preinscritos y más oportunidades de cierre.', m: 'Pocas llamadas dejan leads frescos sin atender. Ojo: muchas llamadas muy cortas tampoco sirven.' },
        'Ritmo de PRE': { a: 'Prioriza leads de hoy y ayer; cierra la preinscripción en la misma llamada.', q: 'Cuántos preinscritos logras por día en el mes.', ej: '0,9 por día en 20 días = 18 preinscritos.', ideal: 'Lo que necesitas por día para llegar a tu meta de matrículas (lo indica tu ficha).', b: 'Un buen ritmo de PRE asegura el embudo de la próxima semana.', m: 'Si el ritmo baja, en 2–3 semanas faltan postulantes y matrículas.' },
        'Time out': { a: 'Tipifica apenas cuelgas; no dejes la llamada abierta.', q: 'Tiempo que el sistema te marca en pausa o sin tipificar la llamada a tiempo.', ej: 'Si terminas la llamada y no tipificas, Genesys corta por time out y ese tiempo no cuenta.', ideal: 'Por debajo del máximo que marca tu cabina (cuanto menos, mejor).', b: 'Más tiempo disponible para recibir y hacer llamadas.', m: 'Mucho time out baja tus llamadas y enciende el piloto de Disciplina.' },
        'Fuera de cola': { a: 'Sal de la cola solo con aviso y vuelve en menos de 10 minutos.', q: 'Tiempo que estás conectado pero fuera de la cola de llamadas.', ej: 'Salir de la cola 20 minutos para hacer chats sin avisar.', ideal: 'Por debajo del máximo de tu cabina; avisa siempre a tu supervisor.', b: 'Estando en cola, el sistema te pasa leads frescos.', m: 'Fuera de cola los leads esperan, se enfrían o se los lleva otro.' },
        'Chats que preinscribe': { a: 'Si el chat se estanca 2 mensajes, pásalo a llamada.', q: 'De tus chats atendidos, cuántos terminan en preinscripción.', ej: 'De 20 chats, 3 preinscritos = 15 %.', ideal: 'La meta de tu ficha.', b: 'Aprovechas el canal que el cliente prefiere.', m: 'Chats sin cierre: pasa a llamada cuando el chat se estanque.' },
        'Puntualidad': { a: 'Conéctate 5 minutos antes: los primeros leads del turno son los mejores.', q: '% de días que llegaste a tiempo a tu turno.', ej: '19 de 20 días puntual = 95 %.', ideal: '95 % o más.', b: 'Tomas los leads más frescos del inicio del turno y das el ejemplo.', m: 'Llegar tarde te quita los mejores leads y te puede dejar sin base en el corte.' },
        'Programa': { a: 'Cada lead sin cierre sale con fecha y hora en el CRM.', q: 'Leads que dejas programados con fecha y hora de seguimiento.', ej: '«Te llamo el lunes 10 am» y queda registrado en el CRM.', ideal: 'La meta de tu ficha.', b: 'Seguimientos ordenados: no se te escapa ningún cliente.', m: 'Sin programación el lead queda en el aire y se enfría.' },
        'Leads recientes': { a: 'Empieza el turno por los leads de los últimos 3 días.', q: 'Qué parte de tus llamadas van a leads nuevos (frescos) y no a leads muy llamados.', ej: 'De 100 llamadas, 60 a leads de los últimos 3 días.', ideal: 'La meta de tu ficha.', b: 'Los leads frescos convierten mucho más.', m: 'Insistir en leads muy llamados gasta tiempo con poca respuesta.' },
        'Cierre de PRE': { a: 'Llama a tus preinscritos en 48 h con un gancho y fecha de evaluación.', q: 'De los preinscritos, cuántos avanzan (postulan o pagan).', ej: 'De 10 preinscritos, 5 postulan = 50 %.', ideal: 'La meta de tu ficha.', b: 'Tus preinscritos sí avanzan: menos esfuerzo por matrícula.', m: 'Preinscritos que no avanzan: revisa el cierre con fecha y el uso de ganchos.' },
        'Time to market': { a: 'Al preinscribir, deja agendado el pago de admisión y acompaña cada paso hasta la matrícula.', q: 'Días que pasan desde que preinscribes al cliente hasta que se matricula (mediana de tus matrículas del mes).', ej: 'Preinscrito el lunes y matriculado el jueves = 3 días.', ideal: 'Igual o menos que la meta de tu ficha.', b: 'Cerrar rápido = el cliente sigue decidido y no lo gana otra universidad.', m: 'Mientras más días pasan, más se enfría y más probable que no pague.' },
        'Agenda con fecha': { a: 'Al tipificar un positivo, pon la fecha y hora en que volverás a llamar (no la de hoy).', q: 'De tus clientes con interés, cuántos salen con una fecha de seguimiento futura en el CRM.', ej: 'De 10 clientes interesados, 6 tienen fecha para mañana o después = 60 %.', ideal: '50 % o más.', b: 'Sabes a quién llamar cada día y el cliente no se enfría.', m: 'Si dejas la fecha de hoy o en blanco, el sistema no puede recordarte a quién volver a llamar.' },
        'Seguimiento cumplido': { a: 'Empieza el turno por los seguimientos de hoy de tu base PROG.', q: 'De los seguimientos que tú mismo agendaste, cuántos llamaste el día que tocaba (o después).', ej: 'Agendaste 20 seguimientos y llamaste a 16 = 80 %.', ideal: '80 % o más.', b: 'El cliente recibe la llamada que le prometiste: sube tu conversión.', m: 'Cada seguimiento vencido es un cliente interesado que se queda esperando.' },
        'PREINSCRITOS': { a: 'Cierra la preinscripción en la misma llamada.', q: 'Preinscritos que llevas en el mes.', ej: '18 preinscritos en 20 días = 0,9 por día.', ideal: 'El ritmo por día que te pide tu ficha.', b: 'Llenas el embudo de las próximas semanas.', m: 'Sin preinscritos hoy, faltarán postulantes y matrículas después.' },
        'MATRÍCULAS': { a: 'Esta semana: llama a tus postulantes con pago pendiente.', q: 'Matrículas del mes contra tu meta. La aguja blanca es tu proyección a fin de mes.', ej: '8 de 22 al día 10 → proyección 11.', ideal: 'Proyectar tu meta completa (100 %).', b: 'Es la venta real: lo que cuenta para tu comisión.', m: 'Si la proyección queda corta, refuerza postulantes e ingresantes esta semana.' },
        'POSTULANTES': { a: 'Programa la evaluación de tus preinscritos de la semana.', q: 'Postulantes del mes: clientes que ya rindieron o programaron su evaluación.', ej: '30 postulantes con meta 44.', ideal: 'El doble de tu meta de matrículas.', b: 'Asegura las matrículas de las próximas semanas.', m: 'Pocos postulantes hoy = pocas matrículas mañana.' }
    };
    const INFOK = Object.keys(INFO).sort((a, b) => b.length - a.length);
    function decorar(root) {
        if (!root) return;
        root.querySelectorAll('.cb2-ins, .c4-lz > div, .c3-tk, .cb2-thr, .c4-eq > div').forEach(el => {
            if (el.dataset.info) return; const tx = el.textContent || ''; const k = INFOK.find(x => tx.indexOf(x) >= 0); if (k) { el.dataset.info = k; }
        });
        root.querySelectorAll('[data-info]').forEach(el => el.classList.add('c5-click'));
    }
    // v7b: en verde, «Mantén» + a quién de tu gremio puedes ayudar en ese indicador
    const QK = { 'Llamadas por día': 'VOL', 'Ritmo de PRE': 'RIT', 'Programa': 'PRG', 'Leads recientes': 'FRE', 'Cierre de PRE': 'CIE', 'Chats que preinscribe': 'CHT', 'Time out': 'DIS', 'Fuera de cola': 'FDC' };
    function flojo(r, k) {
        const D = r.D || {};
        if (QK[k]) { const q = D.q && D.q[QK[k]]; return q ? q.e === 'bad' || q.e === 'warn' : false; }
        if (k === 'Calidad promedio' || ETQ.some(e => e[1] === k)) return D.cal != null && D.cal < 85;
        if (k === 'Puntualidad') return D.punt != null && D.punt < 95;
        return false;
    }
    function manten(k) {
        const base = 'Sigue igual: cuida este número cada día de la semana.';
        if (!ALL) return esc(base);
        const me = ALL.rows.find(r => r.s === slug); if (!me) return esc(base);
        const mates = ALL.rows.filter(r => r.g === me.g && r.s !== slug && flojo(r, k)).map(r => r.D.nombre);
        return mates.length ? `${esc(base)} Tu gremio suma si ayudas a <u>${mates.slice(0, 2).map(esc).join(' y ')}</u>: cuéntale cómo lo haces.` : `${esc(base)} Todo tu gremio está bien aquí: mantengan la racha.`;
    }
    window.cabInfo = function (k, el) {
        let I = INFO[k]; if (!I) return; if (I.alias) { k = I.alias; I = INFO[k]; }
        const D = cache[slug] || {}, lns = el ? (el.innerText || '').split('\n').map(x => x.trim()).filter(Boolean) : [];
        const val = (lns.find(x => /\d/.test(x) && !/meta/i.test(x) && x.length < 14) || '').replace(/\s+/g, ' ');
        const metaEl = (lns.find(x => /meta|\/\s*\d/i.test(x) && /\d/.test(x)) || '').replace(/^\/\s*/, 'meta ');
        let hist = '';
        const ei = ETQ.findIndex(e => e[1] === k);
        if (ei >= 0 || k === 'Calidad promedio') { const H = historialCal(D).slice(-5); if (H.length) hist = `<div class="c5-mh2">Últimas evaluaciones</div><div class="c5-hist">${H.map(h => { const v = ei >= 0 ? h.e[ei] : h.sc; return `<div class="${v == null ? 'na' : v >= 85 ? 'ok' : v >= 75 ? 'warn' : 'bad'}"><i style="height:${Math.max(4, v || 0)}%"></i><b>${v == null ? '—' : v}</b><small>${h.ft}</small></div>`; }).join('')}</div>`; }
        let m = document.getElementById('c5Modal'); if (!m) { m = document.createElement('div'); m.id = 'c5Modal'; m.className = 'c5-modal'; document.body.appendChild(m); m.addEventListener('click', e => { if (e.target === m || e.target.closest('.c5-x')) m.hidden = true; }); }
        const stEl = el ? (['bad', 'warn', 'ok'].find(c => el.classList.contains(c)) || ['bad', 'warn', 'ok'].find(c => el.querySelector('.' + c))) : '';
        const est = stEl === 'ok' ? ['ok', '💪 FORTALEZA', I.b] : stEl === 'bad' ? ['bad', '⚠️ DEBILIDAD', I.m] : stEl === 'warn' ? ['warn', '△ CERCA DE LA META', I.m] : ['', '', ''];
        const corto = t => { const x = String(t || '').split(/(?<=\.)\s/)[0]; return x; };
        m.innerHTML = `<div class="c5-card c7-card" role="dialog" aria-label="${esc(k)}"><button class="c5-x" aria-label="Cerrar">✕</button><h3>${esc(k)}${val ? ` <span>${esc(val)}</span>` : ''}</h3>
            <p class="c7-q">${esc(corto(I.q))}</p>
            <div class="c7-row"><small>🎯 META</small><b>${metaEl ? esc(metaEl.replace(/^meta/i, 'Tu meta:')) + (/ficha|cabina/i.test(I.ideal) ? '' : ' · ' + esc(corto(I.ideal))) : esc(corto(I.ideal))}</b></div>
            ${est[0] ? `<div class="c7-row ${est[0]}"><small>${est[1]}</small><b>${esc(corto(est[2]))}</b></div>` : ''}
            ${est[0] === 'ok' ? `<div class="c7-row go"><small>✅ MANTÉN</small><b>${manten(k)}</b></div>` : I.a ? `<div class="c7-row go"><small>➜ QUÉ HACER</small><b>${esc(I.a)}</b></div>` : ''}${hist}</div>`;
        m.hidden = false;
    };
    document.addEventListener('click', e => { const t = e.target.closest('#cabBody [data-info]'); if (!t) return; const b = e.target.closest('button'); if (b && b !== t) return; cabInfo(t.dataset.info, t); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = document.getElementById('c5Modal'); if (m) m.hidden = true; } });
    function panelProp(D, J, st, prop, A) {
        const fm = x => Math.round(x).toLocaleString('es-PE');
        if (prop === 'A') return `<div class="c3-h">⭐ TUS 5 ESTRELLAS <span>${st.filter(s => s.ok).length} de 5</span></div><div class="c4-st">${st.map(s => `<div class="${s.ok ? 'ok' : 'no'}"><em>${s.ok ? '⭐' : '☆'}</em><b>${s.ic} ${esc(s.n)}</b><div><i style="width:${Math.round(Math.min(1, s.v) * 100)}%"></i><u></u></div><small>${s.k === 'dis' ? J.nc + ' de 4 requisitos' : Math.round(s.v * 100) + ' % · estrella desde 75 %'}</small></div>`).join('')}</div>`;
        if (prop === 'B') { const G = J.XG; return `<div class="c3-h">✈️ TUS MILLAS <span>${fm(G.ganada)}</span></div><div class="c4-mi">${G.RS.map(r => `<div><span>${r.ic} ${r.n} <small>${r.c} × ${r.w}</small></span><b>${fm(r.xp)}</b></div>`).join('')}${G.RQ.map(r => `<div class="${r.ok ? '' : 'no'}"><span>${r.ok ? '✅' : '🌀'} ${esc(r.n)} <small>${r.ok ? 'cumple' : 'turbulencia'}</small></span><b>${r.ok ? '+' + fm(r.tiene) : '−' + fm(r.pierde)}</b></div>`).join('')}</div><p class="c3-sub">🌀 Turbulencia = requisito que falla: esa semana no suma sus millas.</p>`; }
        if (!A) return `<div class="c3-h">${prop === 'C' ? '🏆 TU DIVISIÓN' : '🛡️ TU GREMIO'}</div><p class="c3-okp">Calculando con las fichas de todo el equipo…</p>`;
        if (prop === 'C') {
            const R = A.rows, pos = R.findIndex(r => r.s === slug), cortes = [[0, 2], [3, 7], [8, 12], [13, 17], [18, 99]], dv = cortes.find(c => pos >= c[0] && pos <= c[1]) || cortes[4];
            const lv = 4 - cortes.indexOf(dv), mem = R.slice(dv[0], Math.min(R.length, dv[1] + 1));
            return `<div class="c3-h">🏆 DIVISIÓN ${esc(NIVS[lv][0].toUpperCase())} ${NIVS[lv][1]} <span>#${pos + 1} de ${R.length}</span></div><div class="c4-dv">${mem.map((r, i) => `<div class="${r.s === slug ? 'yo' : ''} ${i === 0 && lv < 4 ? 'up' : i === mem.length - 1 && lv > 0 ? 'down' : ''}"><em>${R.indexOf(r) + 1}</em><span>${esc(r.D.nombre)}</span><small>${r.sede || ''}</small><b>${r.J.pts}</b></div>`).join('')}</div><p class="c3-sub">⬆️ el primero de la división sube · ⬇️ el último baja. Se recalcula cada lunes.</p>`;
        }
        const me = A.rows.find(r => r.s === slug), gg = me ? A.grem.find(x => x.g[0] === me.g) : null; if (!gg) return '<p class="c3-okp">Sin gremio.</p>';
        const rk = A.grem.indexOf(gg) + 1, ayuda = [];
        if (me) me.st.filter(s => !s.ok).forEach(s => { const h = gg.m.find(r => r.s !== slug && r.st.find(x => x.k === s.k).ok); if (h) ayuda.push(`${s.ic} ${s.n}: apóyate en <b>${esc(h.D.nombre)}</b>`); });
        const doy = me ? me.st.filter(s => s.ok).map(s => { const q = gg.m.filter(r => r.s !== slug && !r.st.find(x => x.k === s.k).ok); return q.length ? `${s.ic} ${s.n}: ayuda a <b>${q.map(r => esc(r.D.nombre)).join(', ')}</b>` : ''; }).filter(Boolean) : [];
        return `<div class="c3-h" style="--gc:${gg.g[3]}">${gg.g[1]} GREMIO ${gg.g[0]} · ${esc(gg.g[2].toUpperCase())} <span>#${rk} de 5 · ${gg.total} pts</span></div>
          <table class="c4-gt"><thead><tr><th></th>${FR5.map(f => `<th title="${esc(f[2])}">${f[1]}</th>`).join('')}</tr></thead><tbody>${gg.m.map(r => `<tr class="${r.s === slug ? 'yo' : ''}"><td>${esc(r.D.nombre)}</td>${FR5.map(f => `<td>${r.st.find(s => s.k === f[0]).ok ? '⭐' : '·'}</td>`).join('')}</tr>`).join('')}
          <tr class="tot"><td>Gremio</td>${FR5.map(f => `<td>${gg.pts[f[0]].n}${gg.pts[f[0]].full ? '<sup>+1</sup>' : ''}</td>`).join('')}</tr></tbody></table>
          ${ayuda.length || doy.length ? `<div class="c4-ay">${ayuda.slice(0, 2).map(x => `<span>🤝 ${x}</span>`).join('')}${doy.slice(0, 2).map(x => `<span>💪 ${x}</span>`).join('')}</div>` : ''}
          <p class="c3-sub">Cada estrella de un integrante = +1 al gremio. Si todos logran la misma estrella, +1 extra. Tu bono: +${GXP} XP por punto del gremio (${gg.total * GXP} XP).</p>`;
    }
    function comoProp(prop) {
        const T = {
            A: ['⭐ Estrellas', ['Cada semana puedes ganar 5 estrellas: 🎓 Resultados, ⚙️ Gestión, 🎧 Atención, 🔁 Seguimiento y ✅ Disciplina.', 'Ganas la estrella del frente cuando llegas al 75 % o más; la de Disciplina, cuando cumples los 4 requisitos.', 'Nivel: 2⭐ Bronce · 3⭐ Plata · 4⭐ Oro · 5⭐ Diamante. Se reinicia cada lunes.', 'Premios: con tu XP del mes (barra de arriba). Castigo: sin estrella de Disciplina por time out, fuera de cola o llamadas en rojo = piloto encendido.']],
            B: ['✈️ Millas', ['Todo es una sola moneda: millas (XP). Matrícula 200 · postulante 60 · preinscrito 15 · requisito cumplido 50 por semana.', 'Tu nivel sale de tus millas del mes: Bronce 1 000 · Plata 2 500 · Oro 4 000 · Diamante 6 000.', 'Turbulencia: el requisito que falla esa semana no suma sus millas.', 'Los mismos premios de la barra de XP. Fácil de entender; ojo: premia más el volumen que la calidad.']],
            C: ['🏆 Liga', ['Todos compiten con el mismo puntaje (4 tanques: motores 40, gestión 20, atención 20, seguimiento 20).', 'Divisiones por puesto de la semana: Diamante top 3 · Oro 4–8 · Plata 9–13 · Bronce 14–18 · Aprendiz el resto.', 'El primero de cada división sube y el último baja la semana siguiente.', 'Motiva a los competitivos; úsala con cuidado para que no se sienta como exposición pública.']],
            D: ['🛡️ Gremios', ['Juegas con 3 estrellas (Gestión, Atención y Seguimiento) y además perteneces a un gremio de 4–5 asesores (A a E), mezclando HYO y MIR.', 'Cada estrella de un integrante suma +1 al gremio en esa cualidad; si todos la logran, +1 extra.', `Tu bono: +${GXP} XP por cada punto de tu gremio. El gremio campeón del mes gana un premio grupal.`, 'Así los fuertes en un frente ayudan a los que les falta: la cabina te dice a quién pedir apoyo y a quién ayudar.']]
        };
        return PROPS.filter(p => p[0] === prop).map(p => `<div class="${p[0] === prop ? 'on' : ''}"><h5>${p[0]} · ${T[p[0]][0]}</h5><ul>${T[p[0]][1].map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('');
    }
    function cabina4(D, F, J, T, mio, tot) {
        const prop = getProp(), st = estrellas(J), A = ALL;
        const NB = barraNivel(D, J, st, prop, A), NV = NIVS[NB.lv];
        if (prop === 'D' && A) { const me = A.rows.find(r => r.s === slug), gg = me && A.grem.find(x => x.g[0] === me.g); if (gg) J = Object.assign({}, J, { XG: Object.assign({}, J.XG, { ganada: J.XG.ganada + gg.total * GXP, proy: J.XG.proy + gg.total * GXP }), xp: J.xp + gg.total * GXP }); }
        const sel = `<div class="c5-mode"><span>🛡️ MODO GREMIOS</span><small>Estrellas + equipo: tu gremio suma contigo · toca cualquier indicador para ver qué es y su valor ideal</small></div>`;
        const top = `<section class="c3-box c4-top"><div class="c4-lv" style="--c:${NV[2]}"><span class="c3-av">${NV[1]}</span><div><small>NIVEL DE LA SEMANA</small><b>${NV[0]}</b></div></div>
            <div class="c4-mid"><div class="c4-tx">${NB.txt}</div>${NB.html}<p class="c3-tip">${NB.falta}</p></div></section>
          <section class="c3-box c4-top c4-xpb"><div class="c4-lv"><span class="c3-av" style="--c:#a77cff">⚡</span><div><small>XP DEL MES${prop === 'D' ? ' · con bono de gremio' : ''}</small><b>${J.XG.ganada.toLocaleString('es-PE')}</b></div></div><div class="c4-mid">${xpPanel(J)}</div></section>`;
        // reusar piezas de la v3
        const full = cabina3(D, F, J, T, mio, tot);
        const tmp = document.createElement('div'); tmp.innerHTML = full;
        const pick = s => { const e = tmp.querySelector(s); return e ? e.outerHTML : ''; };
        const wEl = tmp.querySelector('.c3-wind'); if (wEl) { wEl.querySelectorAll('.c3-foco, .c3-hal, .c3-hn').forEach(e => e.remove()); const hud = wEl.querySelector('.c3-hud'); if (hud) hud.insertAdjacentHTML('beforeend', aranaGestion(D)); }
        const wind = pick('.c3-wind'), ges = pick('.c3-ges'), mot = pick('.c3-mot');
        const seg = pick('.c3-seg').replace('c3-box c3-seg', 'c3-box c3-seg c4-seg c7-seg');
        const ate = `<section class="c3-box c3-ate c6-ate"><div class="c3-h">🎧 CALIDAD · ATENCIÓN <span>${Math.round(tanque(J, 'ate') * 20)}/20</span></div>${calidadV6(F, D, A)}<button class="cb2-tbtn" onclick="cabTab('tec')">🎮 Árbol de técnicas <b>${mio} de ${tot}</b> ▸</button></section>`;
        const left = `<section class="c3-box c4-left"><div class="c3-h">✅ DISCIPLINA <span>${J.nc} de 4</span></div>${luces(D, J)}<div class="c3-h" style="margin-top:12px">👉 PRÓXIMO PASO</div>${proximo(D, F, J, st)}</section>`;
        const right = `<section class="c3-box c4-right" id="c4Right">${panelProp(D, J, st, prop, A)}</section>`;
        const mfdEl = tmp.querySelector('.c3-mfd');
        if (mfdEl) {
            const nav = mfdEl.querySelector('nav'), how = mfdEl.querySelector('[data-p="how"]');
            if (how) how.innerHTML = `<div class="c4-how">${comoProp(prop)}</div>`;
            // 11/12: Gremios, Cómo se juega, Liga, Informe y Misión salen de las pestañas (gremios y ranking ya están arriba; las reglas van en «Premios y reglas»)
            let tab = 'inf'; try { tab = sessionStorage.getItem('cgo_cab_tab') || 'inf'; } catch (e) {}
            mfdEl.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.t === tab)); mfdEl.querySelectorAll('.c3-pane').forEach(p => { p.hidden = p.dataset.p !== tab; });
        }
        const html = `${sel}<div class="gq c3 c4">${top}${left}${wind}${right}${ges}${mot}${ate}${seg}${mfdEl ? mfdEl.outerHTML : ''}</div>`;
        if (!A && (prop === 'C' || prop === 'D')) todos().then(() => { if (slug && cache[slug] && getProp() === prop) pintar(cache[slug]); });
        else if (!A) todos().then(() => { const g = document.getElementById('c4Gre'); if (g) g.innerHTML = rankGremios(ALL); });
        return html;
    }
    // ======== CABINA v8 (10/12/2026 noche): juego en 3 frentes · una sola vista ========
    // Pantalla principal (nivel, 3 estrellas, puntos y tarjeta) · 3 frentes: Gestión, Atención, Seguimiento · Resultados, Ranking y Alertas.
    // Reglas v8 (propuesta): estrella = frente al 75 % (Atención: calidad 75+) · nivel = estrellas (💎 = 3 estrellas + resultados al día)
    // puntos = resultados + 50 por estrella + 20 por punto del gremio · tarjeta amarilla = regla en rojo · roja = la misma regla 2 semanas seguidas.
    const TOPN = 5; // los primeros del ranking entran a la Cola TOP la semana siguiente (propuesta)
    function c8Rank(A) {
        return A.rows.map(r => ({ r, lv: nivA(r.st), n: r.st.filter(s => s.ok).length })).sort((x, y) => y.lv - x.lv || y.n - x.n || y.r.J.pts - x.r.J.pts || y.r.J.xp - x.r.J.xp);
    }
    function c8Como() {
        return `<div class="c8-how">
          <div><h5>1 · Gana estrellas (cada semana)</h5><p>Hay 3 frentes. Ganas la estrella de un frente cuando llega a 75 % o más.</p>
            <div class="c3-r"><span>⚙️ <b>Gestión</b> <small>llamadas, time out, fuera de cola, ritmo, chats, puntualidad</small></span><b>★</b></div>
            <div class="c3-r"><span>🎧 <b>Atención</b> <small>calidad de tus llamadas: 75 o más (meta 85)</small></span><b>★</b></div>
            <div class="c3-r"><span>🔁 <b>Seguimiento</b> <small>agenda con fecha, cumple tus seguimientos, clientes que avanzan</small></span><b>★</b></div>
            <p>Nivel: ${NIVS.map((n, i) => `${n[1]} ${i < 4 ? i + '★' : '3★ + meta al día'}`).join(' · ')}. Se reinicia cada lunes.</p></div>
          <div><h5>2 · Suma puntos (todo el mes)</h5>
            <div class="c3-r"><span>🎓 Matrícula</span><b>${XPW.mat}</b></div><div class="c3-r"><span>📨 Postulante</span><b>${XPW.pos}</b></div><div class="c3-r"><span>📝 Preinscrito</span><b>${XPW.pre}</b></div><div class="c3-r"><span>⭐ Estrella de la semana</span><b>${XPW.req}</b></div><div class="c3-r"><span>🛡️ Punto de tu gremio</span><b>${GXP}</b></div>
            ${PREMIOS.map(p => `<div class="c3-r"><span>${p[1]} ${esc(p[2])}</span><b>${p[0].toLocaleString('es-PE')}</b></div>`).join('')}
            <p>🔥 Los ${TOPN} primeros del ranking de la semana entran a la Cola TOP la semana siguiente.</p></div>
          <div><h5>3 · Juego limpio (tarjetas)</h5><p>3 reglas: llamadas por día, time out y fuera de cola.</p>
            <div class="c3-r"><span>🟩 <b>Verde</b> <small>las 3 reglas en orden</small></span><b>✓</b></div>
            <div class="c3-r"><span>🟨 <b>Amarilla</b> <small>una regla en rojo al cierre de la semana: aviso y apoyo de tu gremio</small></span><b>!</b></div>
            <div class="c3-r"><span>🟥 <b>Roja</b> <small>la misma regla en rojo 2 semanas seguidas: 2 días sin chats BIDI</small></span><b>✗</b></div>
            <p>Una semana limpia borra la tarjeta. 🛡️ Gremio: cada estrella tuya suma +1 a tu gremio; si todos ganan la misma, +1 extra.</p>
            <a class="c8-btn" href="juego/cartilla.html" target="_blank" rel="noopener">🖨️ Abrir la cartilla para imprimir</a></div></div>`;
    }
    // ======== v9 (10/12/2026 22:00): 3 propuestas de ambiente de juego, mismas reglas y mismos datos ========
    // A 🔥 Racha (hábito diario: racha, camino de la semana, misiones de hoy) · B ⚽ Liga (marcador en vivo: partido de gremios, tabla, tarjeta del árbitro)
    // C 🗡️ Aventura (héroe con vidas, jefe del mes = meta de matrículas, tu equipo). Se recuerda en localStorage cgo_cab_skin.
    const SKINS = [['A', '🔥', 'Racha', 'Hábito diario: tu racha, el camino de la semana y 3 misiones de hoy'], ['B', '⚽', 'Liga', 'Marcador en vivo: partido de gremios, tu puesto y la tarjeta del árbitro'], ['C', '🗡️', 'Aventura', 'Eres el héroe: vidas, jefe del mes y tu equipo']];
    function getSkin() { return 'A'; } // v10 (10/12 22:45): Christopher eligió A · Racha, ambientada como nave espacial. B y C quedan en el código sin usar.
    window.cabSkin = s => { try { localStorage.setItem('cgo_cab_skin', s); } catch (e) {} if (slug && cache[slug]) pintar(cache[slug]); };
    function c9Dias(D) {
        const A = D.act, hoy = new Date(), out = { sem: [], racha: 0, hoy: { n: 0, p: 0 } }; if (!A || !A.d) return out;
        const [y, m] = (A.mes || '').split('-').map(Number), mismo = hoy.getFullYear() === y && hoy.getMonth() + 1 === m, hd = mismo ? hoy.getDate() : 0;
        const dia = d => { const x = A.d[String(d).padStart(2, '0')] || {}, l = x.l || {}, c = x.k || {}; return { n: l.n || 0, p: (l.p || 0) + (c.p || 0), on: !!(l.n || c.n) }; };
        const lun = new Date(hoy); lun.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
        for (let i = 0; i < 7; i++) { const f = new Date(lun); f.setDate(lun.getDate() + i); const enMes = f.getFullYear() === y && f.getMonth() + 1 === m, d = f.getDate(), x = enMes ? dia(d) : { n: 0, p: 0, on: false }, fut = f > hoy && f.toDateString() !== hoy.toDateString(), esHoy = f.toDateString() === hoy.toDateString();
            out.sem.push({ l: ['L', 'M', 'M', 'J', 'V', 'S', 'D'][i], n: x.n, p: x.p, e: fut ? 'fut' : !x.on ? (esHoy ? 'hoy' : 'off') : x.n >= 130 ? 'ok' : x.n >= 100 ? 'mid' : 'low', hoy: esHoy }); }
        if (hd) { out.hoy = dia(hd); let d = hd; if (out.hoy.n < 130) d--; for (; d >= 1; d--) { const x = dia(d); if (!x.on) continue; if (x.n >= 130) out.racha++; else break; } }
        return out;
    }
    function c9Strip(sk, D, F, J, st, A, gg) {
        const fm = x => Math.round(x).toLocaleString('es-PE'), W = Object.assign({ hoy: { n: 0, p: 0 } }, c18Dias(D));
        if (sk === 'A') {
            const fdc = D.q.FDC ? num(D.q.FDC.v) : null;
            const M = [['📞', '', Math.min(1, W.hoy.n / 130), W.hoy.n + ' de 130 llamadas'], ['✅', '', Math.min(1, W.hoy.p / 3), W.hoy.p + ' de 3 con interés'], ['🚶', '', fdc == null ? 0 : fdc <= 20 ? 1 : 0, (fdc == null ? '—' : fdc + '%') + ' fuera de cola']];
            return `<section class="c9-strip"><div class="c13-rr">
              <div class="c9-rc ${W.racha ? 'on' : ''}"><em>🔥</em><b>${W.racha}</b><small>${W.racha === 1 ? 'día' : 'días'} seguidos en verde: llamadas, fuera de cola y time out en regla</small></div>
              <div class="c9-path"><small>RUTA DE LA SEMANA</small><div>${W.sem.map(d => `<span class="${d.e}${d.hoy ? ' hoy' : ''}" title="${d.e === 'ok' ? 'Día en verde' : d.e === 'low' ? 'Día en rojo: falló alguna de las 3 reglas' : ''}"><i>${d.hoy && d.e !== 'ok' ? '<b>🚀</b>' : d.e === 'ok' ? '🔥' : d.e === 'mid' ? '◐' : d.e === 'low' ? '✕' : d.e === 'off' ? '–' : '🪐'}</i><u>${d.l}</u></span>`).join('')}</div><p>${W.racha >= 3 ? '¡Propulsores a tope! No cortes la racha hoy.' : 'Cada día en verde enciende un propulsor.'}</p></div></div>
              ${c16Carrera(D, J, A, gg)}</section>`;
        }
        if (sk === 'B') {
            if (!A || !gg) return `<section class="c9-strip"><p class="c3-okp">Armando el partido con las fichas de todo el equipo…</p></section>`;
            const i = A.grem.indexOf(gg), rv = A.grem[i === 0 ? 1 : i - 1], R = c8Rank(A), pos = R.findIndex(x => x.r.s === slug) + 1, mvp = R[0];
            const lado = (g, yo) => `<div class="c9-tm ${yo ? 'yo' : ''}" style="--gc:${g.g[3]}"><em>${g.g[1]}</em><span>${esc(g.g[2])}</span><small>${yo ? 'tu gremio' : i === 0 ? 'te persigue' : 'tu rival a alcanzar'}</small></div>`;
            return `<section class="c9-strip">
              <div class="c9-sb"><small>PARTIDO DE LA SEMANA</small><div>${lado(gg, true)}<b>${gg.total}<i>–</i>${rv.total}</b>${lado(rv, false)}</div><p>${gg.total > rv.total ? 'Van ganando. Cada estrella tuya es un gol.' : gg.total === rv.total ? 'Empate. Tu próxima estrella desempata.' : `Faltan ${rv.total - gg.total} gol${rv.total - gg.total === 1 ? '' : 'es'} para empatar. Cada estrella tuya es un gol.`}</p></div>
              <div class="c9-pos"><small>TU PUESTO EN LA TABLA</small><b>#${pos || '—'}<i> de ${R.length}</i></b><div>${R.slice(0, 8).map((x, k) => `<span class="${x.r.s === slug ? 'yo' : ''} ${k < TOPN ? 'top' : ''}" title="${esc(x.r.D.nombre)}">${k + 1}</span>`).join('')}</div><p>${pos && pos <= TOPN ? '🔥 Zona Cola TOP: defiende tu puesto.' : `🔥 Los ${TOPN} primeros juegan la Cola TOP.`}</p></div>
              <div class="c9-ref ${J.tarj}"><small>ÁRBITRO</small><div><i></i><span>${J.tarj === 'verde' ? 'Juego limpio' : J.tarj === 'amarilla' ? 'Amarilla: corrige esta semana' : 'Roja: 2 días sin chats BIDI si cierras así'}</span></div><p>⭐ Figura de la semana: <b>${esc(mvp.r.D.nombre)}</b></p></div></section>`;
        }
        const vidas = 3 - J.TJ.filter(t => t.now).length, mat = D.mat || 0, meta = D.meta || 0, hp = Math.max(0, meta - mat);
        return `<section class="c9-strip">
          <div class="c9-hp"><small>TUS VIDAS</small><b>${'❤️'.repeat(Math.max(0, vidas))}${'🖤'.repeat(3 - Math.max(0, vidas))}</b><p>${vidas === 3 ? 'Intacto: las 3 reglas en orden.' : 'Pierdes una vida por cada regla en rojo: ' + J.TJ.filter(t => t.now).map(t => t.n.toLowerCase()).join(' y ') + '.'}</p></div>
          <div class="c9-boss"><small>JEFE DEL MES · META DE MATRÍCULAS</small><div><em>🐉</em><div><span><i style="width:${meta ? Math.round(hp / meta * 100) : 100}%"></i></span><b>${hp} <small>de ${meta} de vida</small></b></div></div><p>${hp ? `Cada matrícula le quita 1 de vida. Llevas ${mat} golpe${mat === 1 ? '' : 's'}.` : '🏆 ¡Jefe derrotado! Meta cumplida.'}</p></div>
          <div class="c9-pty"><small>TU EQUIPO${gg ? ' · ' + gg.g[1] + ' ' + esc(gg.g[2].toUpperCase()) : ''}</small>${gg ? `<div>${gg.m.map(r => `<span class="${r.s === slug ? 'yo' : ''}"><u>${esc(r.D.nombre)}</u><i>${r.st.map(s => s.ok ? '★' : '<s>★</s>').join('')}</i></span>`).join('')}</div><p>Cada estrella del equipo suma +${GXP} pts para todos.</p>` : '<p class="c3-okp">Reuniendo a tu equipo…</p>'}</div></section>`;
    }
    // ======== v11 (11/12/2026): ventana del indicador más gráfica · escena de la nave según el puntaje · aporte de cada asesor al gremio · bitácora de la semana ========
    window.CAB_PIL = window.CAB_PIL || null;

    // v22 (11/12 09:40): cuadro «Datos al»: cada fuente con su fecha y hora; en ámbar la que no es de hoy.
    async function cabFechas(idx) {
        try { await segJ(); await pilJ(); } catch (e) { }
        const e = $('cabCorteS'); if (!e) return;
        const main = String((idx && idx.corte) || '').replace(/^Corte\s*/i, ''), d0 = main.slice(0, 5), hoy = new Date(), hI = String(hoy.getDate()).padStart(2, '0') + '/' + String(hoy.getMonth() + 1).padStart(2, '0');
        const L = [['📊', 'Ventas y calidad', main], ['📞', 'Llamadas', String((window.CAB_PIL || {}).corte || '').split(' · ')[0]], ['🔁', 'Seguimiento', String((window.CAB_SEG || {}).upd || '')]].filter(x => x[2]);
        e.className = 'cab-fe'; e.title = 'Cada dato vale a la hora que marca. Verde = de hoy · ámbar = no es de hoy'; e.innerHTML = L.map(x => `<span class="${x[2].slice(0, 5) === hI ? 'ok' : 'old'}"><i>${x[0]} ${x[1]}</i><b>${esc(x[2])}</b></span>`).join('');
    }

    // v22 (11/12 09:45): nombres claros de los indicadores en toda la pantalla (las claves internas no cambian).
    const NOMX = { 'Programa': 'Leads programados', 'Cerrar': 'Cerrar la venta' };
    const NOMS = [['PRE → POS', 'Conversión Pre a Pos'], ['Time to market', 'Días de PRE a matrícula'], ['Leads recientes', 'Llamadas a leads nuevos'], ['Chats que preinscribe', 'Conversión de chats a Pre'], ['Agenda con fecha', 'Seguimiento con fecha']];
    function cabNombres(root) {
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; const L = [];
        while ((n = w.nextNode())) L.push(n);
        L.forEach(t => { let v = t.nodeValue; if (!v || v.length > 400) return; const k = v.trim(); if (NOMX[k]) v = v.replace(k, NOMX[k]); NOMS.forEach(x => { if (v.indexOf(x[0]) >= 0) v = v.split(x[0]).join(x[1]); }); if (v !== t.nodeValue) t.nodeValue = v; });
    }
    (function () { let busy = false; const run = () => { if (busy) return; busy = true; try { const b = document.getElementById('cabBody'), m = document.getElementById('c5Modal'); if (b) cabNombres(b); if (m) cabNombres(m); } catch (e) { } busy = false; };
        new MutationObserver(run).observe(document.body, { childList: true, subtree: true, characterData: true }); })();
    window.CAB_EST = window.CAB_EST || null;
    async function estJ() { if (window.CAB_EST) return; try { const r = await fetch('juego/estrellas.json?v=' + Date.now(), { cache: 'no-store' }); window.CAB_EST = r.ok ? await r.json() : { dias: {} }; } catch (e) { window.CAB_EST = { dias: {} }; } }
    async function pilJ() { if (window.CAB_PIL) return; try { const r = await fetch('piloto/datos.json?v=' + Date.now(), { cache: 'no-store' }); window.CAB_PIL = r.ok ? await r.json() : { a: {}, reglas: {} }; } catch (e) { window.CAB_PIL = { a: {}, reglas: {} }; } }
    const ICN = { 'Llamadas por día': '📞', 'Ritmo de PRE': '📝', 'Time out': '⏳', 'Fuera de cola': '🚶', 'Chats que preinscribe': '💬', 'Puntualidad': '⏰', 'Calidad promedio': '🎧', 'Programa': '📅', 'Leads recientes': '🆕', 'Cierre de PRE': '🤝', 'Time to market': '⚡', 'Agenda con fecha': '🗓️', 'Seguimiento cumplido': '🔁', 'MATRÍCULAS': '🎓', 'POSTULANTES': '📨', 'PREINSCRITOS': '📝' };
    const GCOL = ['#5fe0ff', '#ffc94a', '#ff8fa3', '#9d8cff', '#5ff0b0', '#ffa86b'];
    function fuerte(k) {
        if (!ALL || !(QK[k] || k === 'Calidad promedio' || k === 'Puntualidad' || ETQ.some(e => e[1] === k))) return '';
        const me = ALL.rows.find(r => r.s === slug); if (!me) return '';
        const ok = ALL.rows.filter(r => r.g === me.g && r.s !== slug && !flojo(r, k)).map(r => r.D.nombre);
        return ok.length ? ok.slice(0, 2).join(' o ') : '';
    }
    window.cabInfo = function (k, el) {
        let I = INFO[k]; if (!I) return; if (I.alias) { k = I.alias; I = INFO[k]; }
        const D = cache[slug] || {}, lns = el ? (el.innerText || '').split('\n').map(x => x.trim()).filter(Boolean) : [];
        const val = (lns.find(x => /\d/.test(x) && !/meta|pts/i.test(x) && x.length < 14) || '').replace(/\s+/g, ' ');
        const metaEl = (lns.find(x => /meta|\/\s*\d/i.test(x) && /\d/.test(x)) || '');
        const vn = num(val), mn = num(metaEl.replace(/^[^\d≤]*/, '')), uni = /%/.test(val) ? '%' : / d$/.test(val) ? ' d' : '';
        const low = /≤/.test(metaEl) || ['Time out', 'Fuera de cola', 'Time to market'].includes(k);
        const stEl = el ? (['bad', 'warn', 'ok'].find(c => el.classList.contains(c)) || ['bad', 'warn', 'ok'].find(c => el.querySelector('.' + c))) : '';
        const e = stEl || (vn != null && mn != null ? ((low ? vn <= mn : vn >= mn) ? 'ok' : 'bad') : '');
        const r1 = x => (Math.round(x * 10) / 10).toLocaleString('es-PE');
        let gauge = '';
        if (vn != null && mn != null && mn > 0) {
            const top = Math.max(vn, mn) * (low ? 1.5 : 1.2), pv = Math.min(100, vn / top * 100), pm = mn / top * 100, dif = Math.abs(vn - mn); const ud = uni === '%' ? (Math.abs(dif - 1) < .05 ? ' punto' : ' puntos') : uni;
            const txt = low ? (vn <= mn ? `Vas ${r1(dif)}${ud} por debajo del límite` : `Te pasaste por ${r1(dif)}${ud}`) : (vn >= mn ? `Superas la meta por ${r1(dif)}${ud}` : `Te faltan ${r1(dif)}${ud} para la meta`);
            gauge = `<div class="c11-g ${low ? 'low' : 'hi'} ${e}"><div class="c11-gt"><span class="z" style="${low ? `left:0;width:${pm}%` : `left:${pm}%;right:0`}"></span><i style="--w:${pv}%"></i><u style="left:${pm}%"><b>META ${esc(metaEl.replace(/^[^\d≤]*/, ''))}</b></u><em style="--w:${pv}%">TÚ ${esc(val)}</em></div><p>${esc(txt)}</p></div>`;
        }
        let hist = '';
        const ei = ETQ.findIndex(x => x[1] === k);
        if (ei >= 0 || k === 'Calidad promedio') { const H = historialCal(D).slice(-6); if (H.length) hist = c13Linea(H, h => ei >= 0 ? h.e[ei] : h.sc); }
        const corto = t => String(t || '').split(/(?<=\.)\s/)[0];
        const CAB = { ok: ['💪', 'Es tu fortaleza', 'Sigue así'], warn: ['🟡', 'Estás cerca', 'Un empujón y lo logras'], bad: ['🚨', 'Hoy te está frenando', 'Se arregla con una jugada'], '': ['🧭', 'Así vas', ''] }[e];
        const amigo = e !== 'ok' ? fuerte(k) : '';
        let m = document.getElementById('c5Modal'); if (!m) { m = document.createElement('div'); m.id = 'c5Modal'; m.className = 'c5-modal'; document.body.appendChild(m); m.addEventListener('click', ev => { if (ev.target === m || ev.target.closest('.c5-x')) m.hidden = true; }); }
        m.innerHTML = `<div class="c5-card c11-card ${e}" role="dialog" aria-label="${esc(k)}"><button class="c5-x" aria-label="Cerrar">✕</button>
            <header><span class="c11-ic">${ICN[k] || (ei >= 0 ? '🎧' : '📊')}</span><div><h3>${esc(k)}</h3><p>${esc(corto(I.q))}</p></div></header>
            <div class="c11-st"><em>${CAB[0]}</em><div><b>${CAB[1]}</b><small>${CAB[2]}</small></div>${val ? `<strong>${esc(val)}</strong>` : ''}</div>
            ${gauge}
            <div class="c11-go"><small>⚡ ${e === 'ok' ? 'CÓMO MANTENERLO' : 'TU JUGADA DE HOY'}</small><b>${e === 'ok' ? manten(k) : esc(I.a || corto(I.ideal))}</b></div>
            <div class="c11-why"><em>${e === 'ok' ? '🎁' : '💡'}</em><span>${esc(corto(e === 'ok' ? I.b : I.m))}</span></div>
            ${amigo ? `<div class="c11-why ami"><em>🤝</em><span>En tu gremio, <b>${esc(amigo)}</b> lo tiene bien: pídele su truco.</span></div>` : ''}${hist}</div>`;
        m.hidden = false;
    };
    // Escena del encabezado: la nave sube según el puntaje de la semana (0 a 100)
    function c11Escena(D, J, W) {
        const pts = Math.max(0, Math.min(100, Math.round(J.pts))), et = pts >= 75 ? ['orb', 'EN ÓRBITA', 'Semana de estrella: mantén el rumbo.'] : pts >= 50 ? ['asc', 'EN ASCENSO', 'Vas subiendo: un frente más y entras en órbita.'] : pts >= 25 ? ['des', 'DESPEGANDO', 'Los motores encienden: sube tus frentes en rojo.'] : ['pla', 'EN PLATAFORMA', 'Aún no despegas: empieza por tu próximo paso.'];
        const fdc = D.q.FDC ? num(D.q.FDC.v) : null;
        const M = [['📞', Math.min(1, W.hoy.n / 130), W.hoy.n + ' de 130 llamadas hoy'], ['✅', Math.min(1, W.hoy.p / 3), W.hoy.p + ' de 3 clientes con interés hoy'], ['🚶', fdc == null ? 0 : fdc <= 20 ? 1 : Math.max(0, 1 - (fdc - 20) / 30), 'Fuera de cola ' + (fdc == null ? '—' : fdc + '%') + ' (hasta 20 %)']];
        return `<div class="c11-sc ${et[0]} t-${J.tarj}"><div class="c11-sky"><span class="s1"></span><span class="s2"></span><span class="s3"></span><i class="orb"></i><i class="pl"></i>
              <div class="c11-rk" style="--h:${pts}"><b>🚀</b><u></u></div><ol><li style="bottom:75%">órbita</li><li style="bottom:50%">ascenso</li><li style="bottom:25%">despegue</li></ol></div>
            <div class="c11-rd"><small>PUNTAJE DE LA SEMANA</small><b>${pts}<i>/100</i></b><strong>${et[1]}</strong><p>${et[2]}</p>
              <div class="c11-rg" aria-label="Misiones de hoy">${M.map(x => `<span class="${x[1] >= 1 ? 'ok' : ''}" style="--p:${Math.round(x[1] * 100)}" title="${esc(x[2])}"><em>${x[1] >= 1 ? '✓' : x[0]}</em></span>`).join('')}<small>misiones de hoy</small></div></div></div>`;
    }
    // Gremio en celdas: cada celda es 1 punto y lleva el color de quien lo aportó
    function gremCeldas(x, grande) {
        const cel = [], bon = FR5.filter(f => x.pts[f[0]].full).length;
        x.m.forEach((r, i) => { const n = r.st.filter(s => s.ok).length; for (let j = 0; j < n; j++) cel.push(`<i style="background:${GCOL[i % GCOL.length]}" title="${esc(r.D.nombre)}">${grande ? esc(r.D.nombre.slice(0, 1)) : ''}</i>`); });
        for (let j = 0; j < bon; j++) cel.push('<i class="bo" title="Bono: todo el gremio ganó la misma estrella">+</i>');
        for (let j = cel.length; j < x.max; j++) cel.push('<i class="va"></i>');
        const ley = grande ? `<div class="c11-ley">${x.m.map((r, i) => { const n = r.st.filter(s => s.ok).length; return `<span class="${r.s === slug ? 'yo' : ''}"><i style="background:${GCOL[i % GCOL.length]}"></i>${esc(r.D.nombre)} <b>${n ? '+' + n : '0'}</b></span>`; }).join('')}${bon ? `<span><i class="bo"></i>bono de equipo <b>+${bon}</b></span>` : ''}</div>` : '';
        return `<div class="c11-cel${grande ? ' big' : ''}">${cel.join('')}</div>${ley}`;
    }
    function rankGremios(A) {
        if (!A) return '<p class="c3-okp">Calculando gremios…</p>';
        const me = A.rows.find(r => r.s === slug);
        return `<div class="c11-grs">${A.grem.map((x, i) => `<div class="${me && x.g[0] === me.g ? 'yo' : ''}" style="--gc:${x.g[3]}"><header><em>${['🥇', '🥈', '🥉', '4', '5'][i]}</em><b>${x.g[1]} ${esc(x.g[2])}</b>${x.m[0] && x.m.every(r => r.sede === x.m[0].sede) ? `<u class="${esc(x.m[0].sede)}">${esc(x.m[0].sede)}</u>` : ''}<span>${x.total}<small> de ${x.max} puntos</small></span></header>${gremCeldas(x, true)}</div>`).join('')}</div>
          <p class="c3-sub">Cada celda es 1 punto del gremio y lleva el color de quien lo aportó. «+» es el bono cuando todos ganan la misma estrella. ${A.fijo ? 'Gremios fijos del mes.' : 'Gremios propuestos: repartidos para que queden parejos (HYO y MIR mezclados).'}</p>`;
    }
    // Bitácora de la semana: cada día como en el simulador (llamadas, fuera de cola, time out, piloto) + acumulado
    function bitSemana(D) {
        const P = window.CAB_PIL || {}, R = Object.assign({ ll: 130, llf: 120, fc: 20, to: 5 }, P.reglas || {}), a = (P.a || {})[D._s || slug];
        if (!a) return '<p class="c3-okp">Aún no hay llamadas por día para este asesor.</p>';
        const hoy = new Date(), iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        const lun = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - ((hoy.getDay() + 6) % 7)), hoyK = iso(hoy), fer = R.feriados || [];
        const DN = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'], r1 = x => (Math.round(x * 10) / 10).toLocaleString('es-PE');
        let sLl = 0, sTo = 0, sFc = 0, nD = 0, mal = 0;
        const dias = DN.map((n, i) => { const d = new Date(lun.getFullYear(), lun.getMonth(), lun.getDate() + i), k = iso(d), x = a.d[k], meta = i < 5 ? R.ll : R.llf;
            if (!x || !(x.ll >= 10)) { const est = k > hoyK ? ['fut', 'por venir'] : k === hoyK ? ['hoy', 'en curso'] : fer.includes(k) ? ['off', 'feriado'] : ['off', 'sin llamadas'];
                return `<div class="c11-d ${est[0]}"><header><b>${n} ${d.getDate()}</b><span class="lz"></span></header><p>${est[1]}</p></div>`; }
            const toP = x.to == null ? null : 100 * x.to / x.ll, f = { ll: x.ll < meta, fc: x.fc != null && x.fc > R.fc, to: toP != null && toP > R.to }, bad = f.ll || f.fc || f.to;
            sLl += x.ll; sTo += x.to || 0; sFc += x.fc || 0; nD++; if (bad) mal++;
            const fila = (ic, v, tx, pct, mk, malo) => `<div class="${malo ? 'bad' : 'ok'}"><em>${ic}</em><span><i style="width:${Math.max(3, Math.min(100, pct))}%"></i><u style="left:${mk}%"></u></span><b>${tx}</b></div>`;
            return `<div class="c11-d ${bad ? 'rojo' : 'verde'}${k === hoyK ? ' hoy' : ''}"><header><b>${n} ${d.getDate()}</b><span class="lz" title="${bad ? 'Piloto en rojo' : 'Piloto en verde'}"></span></header>
                ${fila('📞', x.ll, x.ll, x.ll / (meta * 1.6) * 100, 62.5, f.ll)}${fila('🚶', x.fc, x.fc == null ? '—' : r1(x.fc) + '%', (x.fc || 0) / (R.fc * 2) * 100, 50, f.fc)}${fila('⏳', toP, toP == null ? '—' : r1(toP) + '%', (toP || 0) / (R.to * 2) * 100, 50, f.to)}
                <footer>✅ ${(x.p || 0) + (x.cp || 0)} con interés${x.pre ? ' · 📝 ' + x.pre : ''}</footer></div>`; });
        const aLl = nD ? sLl / nD : 0, aTo = sLl ? 100 * sTo / sLl : 0, aFc = nD ? sFc / nD : 0, F = { ll: nD && aLl < R.ll, fc: aFc > R.fc, to: aTo > R.to }, rojo = nD && (F.ll || F.fc || F.to);
        const kp = (ic, n, v, m, malo) => `<div class="${!nD ? 'na' : malo ? 'bad' : 'ok'}"><em>${ic}</em><b>${nD ? v : '—'}</b><span>${n}</span><small>${m}</small></div>`;
        return `<div class="c11-bit"><div class="c11-bh"><b>📖 Bitácora de la semana</b><span>Cada día: 📞 llamadas (meta ${R.ll}, fin de semana ${R.llf}) · 🚶 fuera de cola (hasta ${R.fc} %) · ⏳ time out (hasta ${R.to} %). La raya blanca es el límite.</span></div>
            <div class="c11-ds">${dias.join('')}</div>
            <div class="c11-ac ${!nD ? 'na' : rojo ? (((new Date().getDay() + 6) % 7) >= 4 ? 'rojo' : 'naranja') : 'verde'}"><div class="c11-pil"><span class="lz"></span><div><small>ACUMULADO DE LA SEMANA · ${nD} día${nD === 1 ? '' : 's'}</small><b>${!nD ? 'SIN DATOS AÚN' : rojo ? (((new Date().getDay() + 6) % 7) >= 4 ? 'PILOTO ROJO' : 'PILOTO NARANJA') : 'PILOTO VERDE'}</b><p>${!nD ? 'Se llena con el primer corte del día.' : rojo ? 'Falla: ' + [F.ll && 'llamadas', F.fc && 'fuera de cola', F.to && 'time out'].filter(Boolean).join(' y ') + '. Aún puedes compensar antes del domingo.' : 'Tus 3 reglas van en orden. Mantén el ritmo hasta el domingo.'}</p></div></div>
              ${kp('📞', 'llamadas por día', Math.round(aLl), 'meta ' + R.ll, F.ll)}${kp('🚶', 'fuera de cola', r1(aFc) + '%', 'hasta ' + R.fc + ' %', F.fc)}${kp('⏳', 'time out', r1(aTo) + '%', 'hasta ' + R.to + ' %', F.to)}${kp('🟢', 'días en verde', (nD - mal) + ' de ' + nD, 'esta semana', mal > 0)}</div>
            <p class="c8-nt">Datos del simulador de llamadas${P.corte ? ' · ' + esc(P.corte) : ''}. El día de hoy aparece después del siguiente corte.</p></div>`;
    }
    // ======== v12 (11/12/2026 07:20): estado de producción (bien · más o menos · mal) con la carrera del gremio, en lugar de la escena de la nave ========
    INFO['Preinscritos diarios'] = INFO['Ritmo de PRE']; QK['Preinscritos diarios'] = 'RIT'; ICN['Preinscritos diarios'] = '📝';
    function c12Prod(D, J, A, gg) {
        const pr = j => Math.round(Math.max(0, Math.min(1, tanque(j, 'mot'))) * 100), yo = pr(J);
        const est = p => p >= 75 ? 'ok' : p >= 50 ? 'warn' : 'bad', E = { ok: ['🟢', '¡VAS AL DÍA!', ''], warn: ['🟡', 'YA CASI', ''], bad: ['🚀', 'EN CAMINO', ''] }[est(yo)];
        const sal = Math.round((Math.min(1, tanque(J, 'ges')) + Math.min(1, D.cal == null ? 0 : D.cal / 85) + Math.min(1, tanque(J, 'seg'))) / 3 * 100), seg5 = Math.max(1, Math.round(sal / 20));
        const NV = sal >= 75 ? [1, 'Nave impecable', sal, '✨'] : sal >= 50 ? [2, 'Nave con rasguños', sal, '🔧'] : [3, 'Nave en taller', sal, '🛠️'];
        const fila = (n, p, cls) => `<div class="${cls} ${est(p)}"><span>${esc(n)}</span><div><i style="--w:${p}%"></i><em style="--w:${p}%">🚀</em></div><b>${p}%</b></div>`;
        let filas = fila(D.nombre, yo, 'yo'), pie = '';
        if (A) { const todos = A.rows.map(r => ({ r, p: pr(r.J) })).sort((a, b) => b.p - a.p), pos = todos.findIndex(x => x.r.s === slug) + 1, prom = Math.round(todos.reduce((a, x) => a + x.p, 0) / Math.max(1, todos.length));
            const mates = gg ? gg.m.map(r => ({ r, p: pr(r.J) })).sort((a, b) => b.p - a.p) : [];
            filas = (mates.length ? mates.map(x => fila(x.r.D.nombre, x.r.s === slug ? yo : x.p, x.r.s === slug ? 'yo' : '')).join('') : filas);
            pie = `${pos ? `Vas #${pos} de ${todos.length} en producción.` : ''} ${gg ? `Tu gremio ${gg.g[1]}: ${mates.filter(x => x.p >= 75).length} de ${mates.length} van al día.` : ''}`; }
        return `<div class="c12 ${est(yo)}"><div class="c12-st c15" title="Tramo = lo que llevas en matrículas y postulantes frente a lo que deberías llevar hoy. Estado de la nave = cómo van tus indicadores de Gestión, Atención y Seguimiento."><small>TU NAVE</small>
              <div class="c15-top"><div class="c15-ship s${NV[0]}"><b>🚀</b>${NV[3] ? `<i>${NV[3]}</i>` : ''}</div><div class="c15-tx"><b>${E[1]}</b><span>${NV[1]}</span></div></div>
              <div class="c15-sh s${NV[0]}"><span>ESTADO</span><div>${[0, 1, 2, 3, 4].map(i => `<i class="${i < seg5 ? 'on' : ''}"></i>`).join('')}</div></div>
              <div class="c15-map"><em>🌍</em><div><i style="--w:${Math.min(100, yo)}%"></i><u style="--w:${Math.min(100, yo)}%">🚀</u></div><em>🪐</em></div>
              <div class="c15-ft"><span>tramo <b>${yo}%</b></span><span>meta del mes</span></div></div>
            <div class="c12-ln"><small>${gg ? 'CARRERA DE TU GREMIO' : 'TU AVANCE'} <u>en camino</u><u>ya casi</u><u>al día</u></small>${filas}
              ${pie ? `<p>${pie}</p>` : ''}</div></div>`;
    }
    // ======== v13 (11/12/2026 07:40): evolución en línea, estrellas en vertical, ventana de premios, producción sin «mal», gremios por sede, encabezado equilibrado ========
    window.cabStars = () => ALL ? ALL.rows.map(r => ({ s: r.s, v: r.J.stV })) : null;
    window.cabRows = () => ALL ? ALL.rows.map(r => ({ s: r.s, sede: r.sede, n: r.D.nombre, p: Math.round(r.J.pts), g: r.g, xp: Math.round(r.J.xp), meta: r.D.meta || null, mat: r.D.mat || 0, pos: r.J.embPos, pre: r.J.embPre, fr: r.st.map(x => Math.round(x.v * 100)), cal: r.D.cal })) : null;
    function c13Linea(H, pick) {
        const P = H.map(h => ({ v: pick(h), f: h.f })).filter(x => x.v != null); if (!P.length) return '';
        const W = 320, Hh = 146, x0 = 26, x1 = W - 16, y0 = 20, y1 = Hh - 44, lo = Math.min(50, ...P.map(p => p.v)) - 4, hi = 100;
        const X = i => P.length === 1 ? (x0 + x1) / 2 : x0 + (x1 - x0) * i / (P.length - 1), Y = v => y1 - (y1 - y0) * (v - lo) / (hi - lo);
        const fch = f => { const d = f instanceof Date ? f : new Date(f); return isNaN(d) ? String(f || '').slice(0, 5) : String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); };
        const col = v => v >= 85 ? '#3ecf8e' : v >= 75 ? '#f5b83d' : '#ff6b6b', pts = P.map((p, i) => X(i).toFixed(1) + ',' + Y(p.v).toFixed(1)).join(' ');
        const dif = P.length > 1 ? P[P.length - 1].v - P[0].v : 0;
        return `<div class="c13-ev"><div class="c13-eh"><small>TU EVOLUCIÓN · últimas ${P.length} evaluaciones</small>${P.length > 1 ? `<b class="${dif > 0 ? 'up' : dif < 0 ? 'dn' : ''}">${dif > 0 ? '▲ +' + dif : dif < 0 ? '▼ ' + dif : '= igual'} pts</b>` : ''}</div>
          <svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Evolución de tus evaluaciones"><rect x="${x0 - 8}" y="${Y(100).toFixed(1)}" width="${x1 - x0 + 16}" height="${(Y(85) - Y(100)).toFixed(1)}" fill="rgba(62,207,142,.12)" rx="4"/>
            <line x1="${x0 - 8}" x2="${x1 + 8}" y1="${Y(85).toFixed(1)}" y2="${Y(85).toFixed(1)}" stroke="#ffc94a" stroke-width="1.4" stroke-dasharray="4 4"/><text x="${x0 - 8}" y="${Hh - 22}" text-anchor="start" class="mt">- - META 85</text>
            ${P.length > 1 ? `<polyline points="${pts}" fill="none" stroke="#7fe3ff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" class="ln" pathLength="1"/>` : ''}
            ${P.map((p, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="${i === P.length - 1 ? 6 : 4.5}" fill="${col(p.v)}" stroke="#0b1226" stroke-width="2"/><text x="${X(i).toFixed(1)}" y="${(Y(p.v) - 10).toFixed(1)}" text-anchor="middle" class="vl">${p.v}</text><text x="${X(i).toFixed(1)}" y="${Hh - 6}" text-anchor="middle" class="fc">${fch(p.f)}</text>`).join('')}</svg></div>`;
    }
    window.cabPremios = function () {
        const D = cache[slug]; if (!D) return; const J = D._J8 || {}, pts = J.pts8 || 0, lv = J.lv8 || 0, fm = x => Math.round(x).toLocaleString('es-PE');
        let m = document.getElementById('c5Modal'); if (!m) { m = document.createElement('div'); m.id = 'c5Modal'; m.className = 'c5-modal'; document.body.appendChild(m); m.addEventListener('click', ev => { if (ev.target === m || ev.target.closest('.c5-x')) m.hidden = true; }); }
        const PR = premiosDe(D.meta), top = PR[PR.length - 1][0], mt = D.meta || META0;
        m.innerHTML = `<div class="c5-card c11-card c13-pr" role="dialog" aria-label="Premios"><button class="c5-x" aria-label="Cerrar">✕</button>
            <header><span class="c11-ic">🎁</span><div><h3>Premios y puntos</h3><p>Tienes <b>${fm(pts)} puntos</b> este mes.</p></div></header>
            <div class="c13-sec">➕ ASÍ SUMAS PUNTOS</div>
            <div class="c18-pts"><div><em>🎓</em><b>+${XPW.mat}</b><span>matrícula</span></div><div><em>📨</em><b>+${XPW.pos}</b><span>postulante</span></div><div><em>📝</em><b>+${XPW.pre}</b><span>preinscrito</span></div><div><em>🏁</em><b>+${XPW.cierre}</b><span>estrella al cierre de la semana</span></div><div><em>⭐</em><b>+${XPW.estd}</b><span>estrella encendida, cada día</span></div><div><em>🟢</em><b>+${XPW.dia}</b><span>día en verde</span></div><div><em>🛡️</em><b>+${GXP}</b><span>punto de tu gremio</span></div></div>
            <div class="c13-sec">🏆 PREMIOS · según tu meta del mes</div>
            <p class="c23-mt">Tu meta: <b>${mt} matrículas</b> = <b>${fm(top)} puntos</b> (500 por cada matrícula de meta). Cada premio pide una parte de esos puntos.</p>
            <div class="c13-pl">${PR.map(q => { const ok = pts >= q[0]; return `<div class="${ok ? 'ok' : ''}"><em>${q[1]}</em><div><b>${esc(q[2])} <small class="c23-pc">${Math.round(q[3] * 100)} %</small></b><span><i style="width:${Math.min(100, pts / q[0] * 100)}%"></i></span></div><strong>${fm(q[0])}<small>${ok ? '✓ ganado' : 'te faltan ' + fm(q[0] - pts)}</small></strong></div>`; }).join('')}<div class="top"><em>🔥</em><div><b>Entrar a la Cola TOP</b><span style="background:none;height:auto;font-size:11px;color:#aab5d0;margin-top:2px">cada semana · la mejor base para llamar</span></div><strong>Top ${TOPN}<small>del ranking</small></strong></div></div>
            <div class="c13-sec">📘 EL JUEGO EN 3 IDEAS</div>
            <div class="c18-como"><div><em>🏆</em><b>Puntos = premios</b>Todo lo que logras en el mes suma puntos. Con puntos ganas los premios.</div><div><em>⭐</em><b>Estrellas = cómo trabajas</b>Hay 3: Gestión, Atención y Seguimiento. Cada día encendida te da +${XPW.estd}; si llega encendida al cierre del domingo, +${XPW.cierre}.</div><div><em>🚦</em><b>Piloto = tu constancia</b>Llamadas, fuera de cola y time out. Cada día que cumples las 3 queda en verde y te da +${XPW.dia} puntos.</div></div>
            <a class="c8-btn" href="juego/cartilla.html" target="_blank" rel="noopener">🖨️ Cartilla para imprimir</a></div>`;
        m.hidden = false;
    };
    // ======== v14 (11/12/2026 08:00): ventana simple para TODOS los indicadores (título, gráfica comparativa o historial, 1 recomendación), informe de fortalezas, menos texto ========
    INFO['PRE → POS'] = { a: 'Llama a tus preinscritos en 48 horas, con un gancho y una fecha de evaluación.', q: 'De tus preinscritos, cuántos llegan a postular.', ideal: 'La meta de tu ficha.', b: 'Tus preinscritos avanzan: cada matrícula te cuesta menos llamadas.', m: 'tus preinscritos se enfrían y el trabajo de esas llamadas se pierde.' };
    ICN['PRE → POS'] = '➡️';
    INFO['Conversión de Pre a Mat'] = { a: 'Lleva a tus preinscritos hasta la matrícula: postulación, evaluación y pago, sin dejar que se enfríen.', q: 'De tus preinscritos del mes, cuántos se matriculan (matrículas del mes ÷ preinscritos del mes).', ej: 'Si tienes 20 preinscritos y 6 matrículas = 30 %.', ideal: '30 % o más (desde ahí empieza el acelerador de 5 %).', b: 'Cada preinscrito rinde más y se acerca tu acelerador de conversión.', m: 'tus preinscritos se quedan en el camino y el esfuerzo de captarlos se pierde.' };
    ICN['Conversión de Pre a Mat'] = '🎓';
    const SIASI = { 'Llamadas por día': 'llegan menos clientes a tu embudo y bajan tus matrículas del mes.', 'Preinscritos diarios': 'en 2 o 3 semanas te faltarán postulantes y matrículas.', 'Time out': 'pierdes llamadas que ya te tocaban y entra la tarjeta.', 'Fuera de cola': 'tus leads se enfrían o se los lleva otro, y entra la tarjeta.', 'Chats que preinscribe': 'tus chats se quedan en conversación y no suman al embudo.', 'Puntualidad': 'pierdes los primeros leads del turno, que son los más frescos.', 'Programa': 'tus clientes interesados se quedan sin próxima llamada.', 'Leads recientes': 'los leads nuevos se enfrían antes de que los llames.', 'Agenda con fecha': 'no sabrás a quién volver a llamar cada día.', 'Time to market': 'el cliente elige otra opción antes de preinscribirse contigo.' };
    function indVal(D, k) {
        const F = frentes(D), x = F.G.concat(F.S).find(i => i.n === k); if (x) return num(x.v);
        const c = F.C.find(i => i.n === k); if (c) return num(c.v);
        const a = F.A.find(i => i.n === k); if (a) return a.v;
        if (k === 'Puntualidad') return F.punt ? num(F.punt.v) : null; if (k === 'Time to market') return F.ttm ? num(F.ttm.v) : null; if (k === 'Calidad promedio') return D.cal;
        if (k === 'MATRÍCULAS') return D.mat || 0; const e = n => (D.emb.find(z => n.test(z.n)) || {}).v || 0; if (k === 'POSTULANTES') return e(/POSTUL/i); if (k === 'PREINSCRITOS') return e(/PREINS/i);
        return null;
    }
    function c14Comp(k, vn, mn, low, e, uni) {
        const r1 = x => (Math.round(x * 10) / 10).toLocaleString('es-PE') + uni, L = [['TÚ', vn, 'yo ' + e]];
        let pie = '';
        if (ALL) { const V = ALL.rows.map(r => ({ n: r.D.nombre, v: r.s === slug ? vn : indVal(r.D, k) })).filter(x => x.v != null && !isNaN(x.v));
            if (V.length > 2) { const ord = V.slice().sort((a, b) => low ? a.v - b.v : b.v - a.v), prom = V.reduce((a, x) => a + x.v, 0) / V.length, pos = ord.findIndex(x => x.v === vn) + 1;
                L.push(['EQUIPO', prom, 'eq'], ['MEJOR · ' + ord[0].n, ord[0].v, 'top']); pie = pos ? `Puesto <b>#${pos}</b> de ${V.length} en este indicador.` : ''; } }
        const top = Math.max(mn || 0, ...L.map(x => x[1])) * 1.12 || 1, pm = mn ? mn / top * 100 : null;
        return `<div class="c14-cmp ${low ? 'low' : ''}"><small>CÓMO VAS FRENTE AL EQUIPO${low ? ' · menos es mejor' : ''}</small>${L.map(x => `<div class="${x[2]}"><span>${esc(x[0])}</span><div><i style="--w:${Math.max(2, x[1] / top * 100)}%"></i>${pm != null ? `<u style="left:${pm}%"></u>` : ''}</div><b>${r1(x[1])}</b></div>`).join('')}${pm != null ? `<p><u></u> meta ${low ? 'hasta ' : ''}${r1(mn)}${pie ? ' · ' + pie : ''}</p>` : pie ? `<p>${pie}</p>` : ''}</div>`;
    }
    window.cabInfo = function (k, el) {
        let I = INFO[k]; if (!I) return; if (I.alias) { k = I.alias; I = INFO[k]; }
        const D = cache[slug] || {}, lns = el ? (el.innerText || '').split('\n').map(x => x.trim()).filter(Boolean) : [];
        const val = (lns.find(x => /\d/.test(x) && !/meta|pts/i.test(x) && x.length < 14) || '').replace(/\s+/g, ' ');
        const metaEl = (lns.find(x => /meta|\/\s*\d/i.test(x) && /\d/.test(x)) || '');
        let vn = num(val), mn = num(metaEl.replace(/^[^\d≤]*/, '')); const uni = /%/.test(val) ? '%' : / d$/.test(val) ? ' d' : '';
        if (/^(MATRÍCULAS|POSTULANTES|PREINSCRITOS)$/.test(k)) { vn = indVal(D, k); mn = k === 'MATRÍCULAS' ? D.meta : k === 'POSTULANTES' && D.meta ? D.meta * 2 : null; }
        const low = /≤/.test(metaEl) || ['Time out', 'Fuera de cola', 'Time to market'].includes(k);
        const stEl = el ? (['bad', 'warn', 'ok'].find(c => el.classList.contains(c)) || ['bad', 'warn', 'ok'].find(c => el.querySelector('.' + c))) : '';
        const e = stEl || (vn != null && mn ? ((low ? vn <= mn : vn >= mn) ? 'ok' : 'warn') : '');
        const ei = ETQ.findIndex(x => x[1] === k), corto = t => String(t || '').split(/(?<=\.)\s/)[0];
        let graf = '';
        if (ei >= 0 || k === 'Calidad promedio') { const H = historialCal(D).slice(-6); if (H.length > 1) graf = c13Linea(H, h => ei >= 0 ? h.e[ei] : h.sc); }
        if (!graf && vn != null) graf = c14Comp(k, vn, mn, low, e, uni);
        const CAB = { ok: ['💪', 'Es tu fortaleza'], warn: ['🟡', 'Estás cerca'], bad: ['🚨', 'Hoy te frena'], '': ['🧭', 'Así vas'] }[e];
        const si = SIASI[k] || String(I.m || '').replace(/^[A-ZÁÉÍÓÚ]/, c => c.toLowerCase());
        const msg = e === 'ok' ? `<div class="c11-go ok"><small>✅ SIGUE ASÍ</small><b>${esc(corto(I.b))}</b></div>` : `<div class="c11-go"><small>⚡ PARA MEJORARLO</small><b>${esc(I.a || corto(I.ideal))}</b></div>${e === 'bad' && si ? `<div class="c14-al"><em>⚠️</em><span><b>Si sigues a este ritmo:</b> ${esc(si)}</span></div>` : ''}`;
        let m = document.getElementById('c5Modal'); if (!m) { m = document.createElement('div'); m.id = 'c5Modal'; m.className = 'c5-modal'; document.body.appendChild(m); m.addEventListener('click', ev => { if (ev.target === m || ev.target.closest('.c5-x')) m.hidden = true; }); }
        m.innerHTML = `<div class="c5-card c11-card ${e}" role="dialog" aria-label="${esc(k)}"><button class="c5-x" aria-label="Cerrar">✕</button>
            <header><span class="c11-ic">${ICN[k] || (ei >= 0 ? '🎧' : '📊')}</span><div><h3>${esc(/^[A-ZÁÉÍÓÚÑ]{4,}$/.test(k) ? k[0] + k.slice(1).toLowerCase() : k)}</h3><p>${esc(corto(I.q))}</p></div></header>
            <div class="c11-st"><em>${CAB[0]}</em><div><b>${CAB[1]}</b></div>${val || vn != null ? `<strong>${esc(val || String(vn))}</strong>` : ''}</div>
            ${graf}${msg}</div>`;
        m.hidden = false;
    };
    function c14Informe(R3, OPS) {
        const all = R3.flatMap(x => x[1].map(r => Object.assign({ fr: x[0] }, r))).filter(r => r.e !== 'na');
        const ok = all.filter(r => r.e === 'ok').sort((a, b) => (b.f || 0) - (a.f || 0)).slice(0, 3), bad = all.filter(r => r.e === 'bad').sort((a, b) => (a.f || 0) - (b.f || 0)).concat(all.filter(r => r.e === 'warn').sort((a, b) => (a.f || 0) - (b.f || 0))).slice(0, 3);
        const pf = R3.map(x => { const v = x[1].filter(r => r.e !== 'na'); return { n: x[0], ic: x[2], p: v.length ? v.filter(r => r.e === 'ok').length / v.length : 0 }; }).sort((a, b) => b.p - a.p);
        const it = (r, c) => `<button type="button" class="c14-it ${c}"${INFO[r.n] ? ` data-info="${esc(r.n)}"` : ''}><span>${esc(r.n)}</span><b>${esc(r.v)}</b><small>meta ${esc(r.m)}</small></button>`;
        return `<section class="c8-box c14-inf"><div class="c8-h">💪 FORTALEZAS Y OPORTUNIDADES <span>${all.filter(r => r.e === 'ok').length} de ${all.length} en verde</span></div>
            <div class="c14-fr"><div class="up"><em>${pf[0].ic}</em><small>TU FUERTE</small><b>${esc(pf[0].n)}</b></div><div class="dn"><em>${pf[pf.length - 1].ic}</em><small>TU RETO</small><b>${esc(pf[pf.length - 1].n)}</b></div></div>
            <div class="c14-t up">💪 Fortalezas · lo que haces bien</div>${ok.length ? ok.map(r => it(r, 'ok')).join('') : '<p class="c8-nt">Aún sin indicadores en verde: empieza por tu tarea crítica.</p>'}
            <div class="c14-t dn">🎯 Oportunidades · lo más importante por corregir</div>${OPS}</section>`;
    }
    // ======== v16 (11/12/2026 08:30): carrera animada del gremio (cada nave = un compañero) · incentivos adicionales · ficha de cada técnica · informe solo de fortalezas ========
    const salud = (D, J) => Math.round((Math.min(1, tanque(J, 'ges')) + Math.min(1, D.cal == null ? 0 : D.cal / 85) + Math.min(1, tanque(J, 'seg'))) / 3 * 100);
    const naveE = s => s >= 75 ? [1, 'impecable', '✨'] : s >= 50 ? [2, 'con rasguños', '🔧'] : [3, 'en taller', '🛠️'];
    function c16Carrera(D, J, A, gg) {
        // v17: la nave avanza hacia la META DEL MES (matrículas 60 % + postulantes 40 %); la raya «HOY» marca dónde debería ir a la fecha.
        const hoy = new Date(), dm = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate(), av = Math.round(Math.max(1, hoy.getDate()) / dm * 100);
        const real = (d, j) => { if (!d.meta) return 0; return Math.round((Math.min(1, (d.mat || 0) / d.meta) * 24 + Math.min(1, (j.embPos || 0) / (d.meta * 2)) * 16) / 40 * 100); };
        const yo = real(D, J), sy = salud(D, J), NY = naveE(sy);
        let L = [{ n: D.nombre, p: yo, s: sy, yo: true }], pie = '';
        if (A && gg) { L = gg.m.map(r => r.s === slug ? { n: D.nombre, p: yo, s: sy, yo: true } : { n: r.D.nombre, p: real(r.D, r.J), s: salud(r.D, r.J) }).sort((a, b) => b.p - a.p);
            const todos = A.rows.map(r => real(r.D, r.J)).sort((a, b) => b - a), pos = todos.indexOf(yo) + 1; pie = pos ? ` · #${pos} de ${todos.length}` : ''; }
        const rit = av ? yo / av : 0, tramo = rit >= 1 ? '¡Vas al día!' : rit >= .75 ? 'Ya casi' : 'En camino';
        return `<div class="c16"><div class="c16-h"><small>CARRERA DE TU GREMIO${gg ? ' · ' + esc(gg.g[2].toUpperCase()) : ''} · rumbo a la meta del mes</small><span>✨ impecable</span><span>🔧 rasguños</span><span>🛠️ taller</span></div>
            <div class="c16-sky"><i class="st a"></i><i class="st b"></i><em class="c16-go" title="Meta del mes: 100 % de tus matrículas y postulantes">🪐<small>META</small></em><i class="c16-hoy" style="--h:${av}" title="A día ${hoy.getDate()} de ${dm} deberías llevar ${av} % de tu meta"><small>HOY ${av}%</small></i>
              ${L.map(x => { const e = naveE(x.s); return `<div class="c16-ln s${e[0]}${x.yo ? ' yo' : ''}${x.p < av ? ' atras' : ''}" style="--x:${Math.min(100, x.p)}" title="${esc(x.n)}: lleva ${x.p} % de su meta del mes · nave ${e[1]} (${x.s} % de sus indicadores)"><span>${esc(x.n)}</span><div><u></u><div class="c16-sh"><i class="fl"></i>${e[0] === 3 ? '<i class="sm">💨</i>' : ''}<b>🚀</b><em>${e[2]}</em></div><strong>${x.p}%</strong></div></div>`; }).join('')}</div>
            <div class="c16-f"><b>${tramo}</b><span>llevas <b>${yo}%</b> de tu meta del mes <i>· hoy tocaría ${av}%</i>${pie}</span><span class="n${NY[0]}">${NY[2]} tu nave: <b>${NY[1]}</b></span></div></div>`;
    }
    // ---- incentivos adicionales (juego/incentivos.json) ----
    window.CAB_INC = window.CAB_INC || null;
    async function incJ() { if (window.CAB_INC) return; try { const r = await fetch('juego/incentivos.json?v=' + Date.now(), { cache: 'no-store' }); window.CAB_INC = r.ok ? await r.json() : { lista: [] }; } catch (e) { window.CAB_INC = { lista: [] }; } try { const q = await fetch('juego/pagos.json?v=' + Date.now(), { cache: 'no-store' }); window.CAB_PAG = q.ok ? await q.json() : null; } catch (e) { window.CAB_PAG = null; } }
    const incPago = (I, n) => { let t = 0; (I.tramos || []).forEach(x => { if (n >= x[0]) t = x[1]; }); return n * t; };
    function incDias(I) { const out = [], iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), p = I.desde.split('-').map(Number), hoy = new Date(), fin = I.hasta && I.hasta < iso(hoy) ? I.hasta : iso(hoy);
        for (let d = new Date(p[0], p[1] - 1, p[2]); iso(d) <= fin && out.length < 62; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) out.push(iso(d)); return out; }
    function incCalc(I, s) { const a = ((window.CAB_PIL || {}).a || {})[s], dias = incDias(I); let tot = 0, ok = 0; const det = dias.map(k => { const x = a && a.d[k], n = x && x.pre != null ? x.pre : (x ? 0 : null), pg = n == null ? 0 : incPago(I, n); tot += pg; if (pg) ok++; return { k, n, pg }; }); return { det, tot, ok }; }
    function incTotal(s) { const m = isoD(new Date()).slice(0, 7); return ((window.CAB_INC || {}).lista || []).filter(I => I.desde.slice(0, 7) === m || (I.hasta || '9999').slice(0, 7) >= m && I.desde.slice(0, 7) <= m).reduce((a, I) => a + (I.tipo === 'pagos_tramo' ? conCalc(I, s).tot : incCalc(I, s).tot), 0); }

    // v24 (11/12 13:25, Christopher): aceleradores de 5 y 10 % sobre la comisión (calidad + conversión). Tramos en juego/incentivos.json → aceleradores.
    function acelCfg() { return (window.CAB_INC || {}).aceleradores || null; }
    function acelTramo(v, T) { if (v == null || isNaN(v)) return { pc: 0, i: -1, sig: null }; let i = -1; T.forEach((t, k) => { if (v >= t[0]) i = k; }); const sig = T[i + 1] || null; return { pc: i >= 0 ? T[i][1] : 0, i, sig }; }
    function acelDe(D) { const A = acelCfg(); if (!A || !D) return null; const pre = (D.emb.find(e => /PREINS/i.test(e.n)) || {}).v || 0, cal = D.cal, cv = pre > 0 ? Math.round((D.mat || 0) / pre * 1000) / 10 : null /* 11/12 14:02 (Christopher): conversión = Pre a Mat de este mes */, a = acelTramo(cal, A.calidad.tramos), b = acelTramo(cv, A.conversion.tramos); return { cal, cv, a, b, tot: a.pc + b.pc }; }
    // v25 (11/12 14:11, Christopher): ventana de incentivos más simple + botón 📷 que copia la tabla como imagen clara (HD) para WhatsApp.
    function incHoy(s) { const a = ((window.CAB_PIL || {}).a || {})[s], h = new Date(), k = h.getFullYear() + '-' + String(h.getMonth() + 1).padStart(2, '0') + '-' + String(h.getDate()).padStart(2, '0'); return a && a.d[k] && a.d[k].pre != null ? a.d[k].pre : 0; }
    function incSig(I, h) { const T = I.tramos, min = T[0][0], top = T[T.length - 1]; if (h < min) { const f = min - h; return `Te ${f === 1 ? 'falta' : 'faltan'} <b>${f}</b> para cobrar <b>S/ ${incPago(I, min)}</b>`; } if (h >= top[0]) return `<b>S/ ${top[1]}</b> por cada uno 🔥 · cada uno más suma S/ ${top[1]}`; return `Llevas <b>S/ ${incPago(I, h)}</b> · 1 más = <b>S/ ${incPago(I, h + 1)}</b>`; }
    function incFilas(I) { const P = (window.CAB_PIL || {}).a || {}; return Object.keys(P).filter(s => !idx || !idx.asesores || idx.asesores.some(a => a.s === s)).map(s => { const c = incCalc(I, s); return { s, n: P[s].n, sede: P[s].sede, tot: c.tot, ok: c.ok, hoy: incHoy(s), pre: c.det.reduce((x, d) => x + (d.n || 0), 0) }; }).sort((a, b) => b.tot - a.tot || b.hoy - a.hoy || b.pre - a.pre || a.n.localeCompare(b.n)); }
    function acelFilas() { return (ALL ? ALL.rows : []).map(r => ({ s: r.s, n: r.D.nombre, sede: r.sede, x: acelDe(r.D), mat: r.D.mat || 0, pre: (r.D.emb.find(e => /PREINS/i.test(e.n)) || {}).v || 0 })).filter(z => z.x).sort((p, q) => q.x.tot - p.x.tot || (q.x.cv || 0) - (p.x.cv || 0) || (q.x.cal || 0) - (p.x.cal || 0)); }
    const sedeTag = s => `<i class="c25-sd ${esc(s || '')}">${esc(s || '')}</i>`, MED = ['🥇', '🥈', '🥉'];
    function incBody(I) {
        const yo = incCalc(I, slug), h = incHoy(slug), F = incFilas(I), min = I.tramos[0][0], fd = k => k.slice(8) + '/' + k.slice(5, 7);
        return `<div class="c25-hero"><div><small>TÚ LLEVAS</small><b>S/ ${yo.tot}</b><span>${yo.ok} día${yo.ok === 1 ? '' : 's'} que ${yo.ok === 1 ? 'pagó' : 'pagaron'}</span></div>
            <div class="c25-hoy"><small>HOY</small><div class="c25-co">${[0, 1, 2, 3, 4].map(i => `<i class="${i < h ? 'on' : ''}">${i + 1}</i>`).join('')}</div><span>${incSig(I, h)}</span></div></div>
          <div class="c25-rule">${I.tramos.map((t, i) => `<div><b>${t[0]}${i === I.tramos.length - 1 ? '+' : ''}</b><span>en el día</span><em>S/ ${t[1]} c/u</em></div>`).join('')}<div class="no"><b>&lt; ${min}</b><span>en el día</span><em>no paga</em></div></div>
          <div class="c25-rk">${F.map((f, i) => `<div class="${f.s === slug ? 'yo' : ''} ${f.tot ? '' : 'cero'}"><em>${f.tot && i < 3 ? MED[i] : i + 1}</em><span>${esc(f.n)} ${sedeTag(f.sede)}</span><small>hoy ${f.hoy}</small><b>S/ ${f.tot}</b></div>`).join('')}</div>
          <p class="c25-ft">📅 Desde ${fd(I.desde)}${I.estado ? ' · ' + esc(I.estado) : ''}${(window.CAB_PIL || {}).corte ? ' · datos ' + esc(String(window.CAB_PIL.corte).split(' · ')[0]) : ''}</p>`;
    }
    function acelBar(v, T) { const lo = T[0][0] - 15, hi = T[T.length - 1][0] + 15, p = x => Math.max(0, Math.min(100, (x - lo) / (hi - lo) * 100)); return `<div class="c25-bar">${T.map((t, k) => `<u style="left:${p(t[0])}%;width:${(k < T.length - 1 ? p(T[k + 1][0]) : 100) - p(t[0])}%" class="z${k}"><i>${t[1] ? '+' + t[1] + ' %' : '0 %'}</i></u>`).join('')}${v != null ? `<b style="left:${p(v)}%"></b>` : ''}</div>`; }
    function acelBody() {
        const A = acelCfg(), D = cache[slug], X = acelDe(D) || { a: { pc: 0, i: -1 }, b: { pc: 0, i: -1 }, tot: 0 }, f1 = v => v == null ? '—' : (Math.round(v * 10) / 10).toLocaleString('es-PE') + ' %', F = acelFilas();
        const msg = (v, x) => v == null ? 'Aún sin dato este mes' : x.sig ? (x.sig[1] > 0 ? `<b>${(Math.round((x.sig[0] - v) * 10) / 10).toLocaleString('es-PE')} pts</b> más = <b>+${x.sig[1]} %</b>` : `${(Math.round((x.sig[0] - v) * 10) / 10).toLocaleString('es-PE')} pts para entrar`) : '¡Tramo más alto! 🔥';
        const row = (ic, n, v, x, T, det) => `<div class="c25-ac"><div class="t"><span>${ic}</span><div><b>${n}</b>${det ? `<small>${det}</small>` : ''}</div><strong>${f1(v)}</strong><em class="${x.pc ? 'ok' : ''}">+${x.pc} %</em></div>${acelBar(v, T)}<p>${msg(v, x)}</p></div>`;
        const pre = D ? (D.emb.find(e => /PREINS/i.test(e.n)) || {}).v || 0 : 0;
        return `<div class="c25-hero ac"><div><small>TU EXTRA SOBRE LA COMISIÓN</small><b>+${X.tot} %</b><span>calidad +${X.a.pc} % · conversión +${X.b.pc} %</span></div></div>
          ${row('🎧', 'Calidad', X.cal, X.a, A.calidad.tramos, 'promedio del mes')}${row('🎯', 'Conversión', X.cv, X.b, A.conversion.tramos, D ? (D.mat || 0) + ' mat. de ' + pre + ' pre del mes' : '')}
          <div class="c25-rk ac">${F.map((z, i) => `<div class="${z.s === slug ? 'yo' : ''} ${z.x.tot ? '' : 'cero'}"><em>${z.x.tot && i < 3 ? MED[i] : i + 1}</em><span>${esc(z.n)} ${sedeTag(z.sede)}</span><small class="${z.x.a.pc ? 'ok' : ''}">🎧 ${f1(z.x.cal)}</small><small class="${z.x.b.pc ? 'ok' : ''}">🎯 ${f1(z.x.cv)}</small><b>+${z.x.tot} %</b></div>`).join('')}</div>
          <p class="c25-ft">${esc(A.fase || '')} · bajo ${A.calidad.tramos[0][0]} % de calidad o ${A.conversion.tramos[0][0]} % de conversión no suma ni resta</p>`;
    }

    // v27 (11/12 14:29, Christopher): los concursos viven dentro de «Incentivos adicionales» con un selector; cada uno con sus fechas (juego/incentivos.json → lista).
    //   tipo 'pre_dia' = preinscritos del día · tipo 'pagos_tramo' = pagos de admisión (sin convenio) sumados en las fechas del concurso, pagados según el tramo alcanzado.
    const isoD = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const fdc = k => k ? k.slice(8) + '/' + k.slice(5, 7) : '';
    function incEstado(I) { const h = isoD(new Date()); return I.desde > h ? 'prox' : I.hasta && I.hasta < h ? 'fin' : 'vig'; }
    const EST = { vig: '🟢 Vigente', prox: '⏳ Próximo', fin: '✅ Terminó' };
    function conPagos(I, s) { const A = ((window.CAB_PAG || {}).a || {})[s] || {}, h = isoD(new Date()), fin = I.hasta && I.hasta < h ? I.hasta : h; let n = 0; Object.keys(A).forEach(k => { if (k >= I.desde && k <= fin) n += A[k]; }); return n; }
    function conCalc(I, s) { const n = conPagos(I, s), T = I.tramos; let i = 0; T.forEach((t, k) => { if (n >= t[0]) i = k; }); const sig = T[i + 1] || null; return { n, i, pc: T[i][1], tot: n * T[i][1], sig }; }
    function conFilas(I) { const L = ALL ? ALL.rows.map(r => ({ s: r.s, n: r.D.nombre, sede: r.sede })) : []; return L.map(z => Object.assign(z, { c: conCalc(I, z.s) })).sort((a, b) => b.c.tot - a.c.tot || b.c.n - a.c.n || a.n.localeCompare(b.n)); }
    function conBody(I) {
        const X = conCalc(I, slug), T = I.tramos, F = conFilas(I), mx = Math.max(T[T.length - 1][0] + 6, X.n + 2), est = incEstado(I);
        const tr = k => k === 0 ? 'Sin incentivo' : 'S/ ' + T[k][1] + ' por pago';
        const msg = est === 'prox' ? `Empieza el <b>${fdc(I.desde)}</b>` : X.sig ? `Te ${X.sig[0] - X.n === 1 ? 'falta' : 'faltan'} <b>${X.sig[0] - X.n} pago${X.sig[0] - X.n === 1 ? '' : 's'}</b> para el Tramo ${X.i + 2}: <b>S/ ${X.sig[0] * X.sig[1]}</b>` : `¡Tramo más alto! Cada pago más suma <b>S/ ${T[X.i][1]}</b> 🔥`;
        const bar = `<div class="c26-bar">${T.map((t, k) => { const a = t[0] / mx * 100, b = (k < T.length - 1 ? T[k + 1][0] : mx) / mx * 100; return `<u class="z${k}" style="left:${a}%;width:${b - a}%"><i>Tramo ${k + 1}</i></u>`; }).join('')}<b style="left:${Math.min(100, X.n / mx * 100)}%"><em>${X.n}</em></b></div><div class="c26-tk">${T.map(t => `<span style="left:${t[0] / mx * 100}%">${t[0]}</span>`).join('')}</div>`;
        return `<div class="c25-hero"><div><small>TUS PAGOS EN EL CONCURSO</small><b>${X.n}</b><span>Tramo ${X.i + 1} · ${tr(X.i)}</span></div><div class="c25-hoy"><small>TU INCENTIVO</small><b class="c26-big">S/ ${X.tot}</b><span>${msg}</span></div></div>
          ${bar}
          <div class="c25-rule c26-rule">${T.map((t, k) => `<div class="${k === X.i ? 'on' : ''} ${k === 0 ? 'no' : ''}"><b>Tramo ${k + 1}</b><span>${k < T.length - 1 ? t[0] + ' a ' + (T[k + 1][0] - 1) : t[0] + ' o más'} pagos</span><em>${k === 0 ? 'sin incentivo' : 'S/ ' + t[1] + ' c/u'}</em></div>`).join('')}</div>
          <div class="c25-rk c26-rk">${F.map((f, i) => `<div class="${f.s === slug ? 'yo' : ''} ${f.c.tot ? '' : 'cero'}"><em>${f.c.tot && i < 3 ? MED[i] : i + 1}</em><span>${esc(f.n)} ${sedeTag(f.sede)}</span><small>${f.c.n} pago${f.c.n === 1 ? '' : 's'}</small><small class="${f.c.i ? 'ok' : ''}">T${f.c.i + 1}</small><b>S/ ${f.c.tot}</b></div>`).join('')}</div>
          <p class="c25-ft">${esc(I.regla || '')}${(window.CAB_PAG || {}).upd ? ' · datos ' + esc(window.CAB_PAG.upd) : ''}</p>`;
    }
    function incDefecto(LI) { const o = { vig: 0, prox: 1, fin: 2 }; return LI.slice().sort((a, b) => o[incEstado(a)] - o[incEstado(b)] || (a.tipo === 'pagos_tramo' ? -1 : 1) - (b.tipo === 'pagos_tramo' ? -1 : 1) || (b.desde > a.desde ? 1 : -1))[0]; }
    window.cabIncent = function (id) {
        const LI = (window.CAB_INC || {}).lista || []; if (!LI.length && !acelCfg()) return;
        const tab = (id === 'acel' && acelCfg()) || !LI.length ? 'acel' : 'inc', I = LI.find(x => x.id === id) || incDefecto(LI);
        let m = document.getElementById('c5Modal'); if (!m) { m = document.createElement('div'); m.id = 'c5Modal'; m.className = 'c5-modal'; document.body.appendChild(m); m.addEventListener('click', ev => { if (ev.target === m || ev.target.closest('.c5-x')) m.hidden = true; }); }
        const sel = tab === 'inc' ? `<div class="c27-sel"><label>CONCURSO</label><select onchange="cabIncent(this.value)">${LI.slice().sort((a, b) => b.desde.localeCompare(a.desde)).map(x => `<option value="${esc(x.id)}" ${x.id === I.id ? 'selected' : ''}>${x.ic || '💰'} ${esc(x.n)} · ${fdc(x.desde)}${x.hasta ? ' al ' + fdc(x.hasta) : ' en adelante'} · ${EST[incEstado(x)]}</option>`).join('')}</select></div>
            <div class="c27-vg"><span class="${incEstado(I)}">${EST[incEstado(I)]}</span><b>📅 ${fdc(I.desde)}${I.hasta ? ' al ' + fdc(I.hasta) : ' en adelante'}</b>${I.estado ? `<em>${esc(I.estado)}</em>` : ''}</div>` : '';
        m.innerHTML = `<div class="c5-card c11-card c16-inc c25" role="dialog" aria-label="Incentivos"><button class="c5-x" aria-label="Cerrar">✕</button>
            <header class="c25-top"><span class="c11-ic">💰</span><h3>Incentivos</h3><button type="button" class="c25-cam" onclick="cabIncShot('${tab}','${esc(I ? I.id : '')}')" title="Copiar la tabla como imagen para WhatsApp">📷</button></header>
            <nav class="c25-tabs">${LI.length ? `<button type="button" class="${tab === 'inc' ? 'on' : ''}" onclick="cabIncent('${esc(I.id)}')">💰 Incentivos adicionales</button>` : ''}${acelCfg() ? `<button type="button" class="${tab === 'acel' ? 'on' : ''}" onclick="cabIncent('acel')">🚀 Aceleradores 5 y 10 %</button>` : ''}</nav>
            ${tab === 'acel' ? acelBody() : sel + `<p class="c25-sub">${esc(I.txt || '')}</p>` + (I.tipo === 'pagos_tramo' ? conBody(I) : incBody(I))}</div>`;
        m.hidden = false;
    };
    // ---- 📷 imagen clara en HD para el grupo de WhatsApp ----
    window.cabIncShot = async function (tab, id) {
        const btn = document.querySelector('.c25-cam'), fm = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'), hoy = new Date();
        const toast = t => { let el = document.getElementById('c25Toast'); if (!el) { el = document.createElement('div'); el.id = 'c25Toast'; el.className = 'c25-toast'; document.body.appendChild(el); } el.textContent = t; el.classList.add('on'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('on'), 3200); };
        try {
            if (btn) { btn.disabled = true; btn.textContent = '⏳'; }
            if (!window.html2canvas) await new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
            const LI = (window.CAB_INC || {}).lista || [], I = LI.find(x => x.id === id) || LI[0], A = acelCfg(), f1 = v => v == null ? '—' : (Math.round(v * 10) / 10).toLocaleString('es-PE') + ' %';
            let tit, sub, head, rows, regla;
            if (tab === 'inc' && I.tipo === 'pagos_tramo') {
                const C = I; tit = (C.ic || '🏆') + ' ' + esc(C.n); sub = esc(C.sub || '') + ' · del ' + fdc(C.desde) + (C.hasta ? ' al ' + fdc(C.hasta) : '');
                head = ['#', 'ASESOR', 'PAGOS', 'TRAMO', 'INCENTIVO'];
                rows = conFilas(C).map((f, i) => ({ s: f.sede, c: [f.c.tot && i < 3 ? MED[i] : i + 1, esc(f.n), f.c.n, `<span class="t${f.c.i}">Tramo ${f.c.i + 1}</span>`, `<b class="${f.c.tot ? 'ok' : 'z'}">S/ ${f.c.tot}</b>`] }));
                regla = C.tramos.map((t, k) => `Tramo ${k + 1}: ${k < C.tramos.length - 1 ? t[0] + ' a ' + (C.tramos[k + 1][0] - 1) : t[0] + ' o más'} pagos → ${k === 0 ? 'sin incentivo' : 'S/ ' + t[1] + ' c/u'}`).join(' · ') + ' · solo pagos de admisión sin convenio';
            } else if (tab === 'acel') {
                tit = '🚀 Aceleradores de 5 y 10 %'; sub = 'Extra sobre la comisión del mes · ' + (A.fase || '');
                head = ['#', 'ASESOR', 'CALIDAD', 'CONVERSIÓN', 'EXTRA'];
                rows = acelFilas().map((z, i) => ({ s: z.sede, c: [z.x.tot && i < 3 ? MED[i] : i + 1, esc(z.n), `<span class="${z.x.a.pc ? 'ok' : ''}">${f1(z.x.cal)}</span>`, `<span class="${z.x.b.pc ? 'ok' : ''}">${f1(z.x.cv)}</span>`, `<b class="${z.x.tot ? 'ok' : 'z'}">+${z.x.tot} %</b>`] }));
                regla = `🎧 Calidad: ${A.calidad.tramos.slice(1).map(t => t[0] + ' % → +' + t[1] + ' %').join(' · ')} &nbsp;&nbsp; 🎯 Conversión Pre a Mat del mes: ${A.conversion.tramos.slice(1).map(t => t[0] + ' % → +' + t[1] + ' %').join(' · ')}`;
            } else {
                tit = `${I.ic || '💰'} ${esc(I.n)}`; sub = esc(I.txt || '');
                head = ['#', 'ASESOR', 'HOY', 'DÍAS QUE PAGAN', 'TOTAL'];
                rows = incFilas(I).map((f, i) => ({ s: f.sede, c: [f.tot && i < 3 ? MED[i] : i + 1, esc(f.n), f.hoy, f.ok, `<b class="${f.tot ? 'ok' : 'z'}">S/ ${f.tot}</b>`] }));
                regla = I.tramos.map((t, i) => `${t[0]}${i === I.tramos.length - 1 ? '+' : ''} en el día → S/ ${t[1]} c/u`).join(' · ') + ` · menos de ${I.tramos[0][0]}: no paga`;
            }
            const half = Math.ceil(rows.length / 2), tb = R => `<table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${R.map(r => `<tr>${r.c.map((c, j) => `<td>${j === 1 ? `${c} <i class="${esc(r.s || '')}">${esc(r.s || '')}</i>` : c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
            const card = document.createElement('div'); card.className = 'c25-img';
            card.innerHTML = `<header><div><h4>${tit}</h4><p>${sub}</p></div><span>CGO Distancia · ${fm(hoy)} ${String(hoy.getHours()).padStart(2, '0')}:${String(hoy.getMinutes()).padStart(2, '0')}</span></header><div class="cols">${tb(rows.slice(0, half))}${tb(rows.slice(half))}</div><footer>${regla}</footer>`;
            document.body.appendChild(card);
            const cv = await window.html2canvas(card, { backgroundColor: '#ffffff', scale: 3, useCORS: true, logging: false });
            card.remove();
            const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
            try { if (!navigator.clipboard || !window.ClipboardItem) throw 0; await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]); toast('📋 Imagen copiada: pégala en el grupo de WhatsApp'); }
            catch (e) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (tab === 'acel' ? 'Aceleradores' : I && I.tipo === 'pagos_tramo' ? I.n : 'Incentivos') + ' ' + fm(hoy).replace('/', '-') + '.png'; document.body.appendChild(a); a.click(); a.remove(); toast('⬇️ Imagen descargada: envíala al grupo de WhatsApp'); }
        } catch (e) { toast('No se pudo crear la imagen. Revisa tu conexión e inténtalo otra vez.'); }
        finally { if (btn) { btn.disabled = false; btn.textContent = '📷'; } }
    };
    // ---- ficha de cada técnica (copiada de Propuesta de Valor) ----
    let TECI = null;
    window.cabTec = async function (t) {
        if (!TECI) { try { const r = await fetch('juego/tecnicas_info.json?v=' + Date.now(), { cache: 'no-store' }); TECI = r.ok ? (await r.json()).t : {}; } catch (e) { TECI = {}; } }
        const k = String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim(), X = TECI[k]; if (!X) return;
        let m = document.getElementById('c5Modal'); if (!m) { m = document.createElement('div'); m.id = 'c5Modal'; m.className = 'c5-modal'; document.body.appendChild(m); m.addEventListener('click', ev => { if (ev.target === m || ev.target.closest('.c5-x')) m.hidden = true; }); }
        const ic = (X.t.match(/^\S+/) || ['🎮'])[0], nom = X.t.replace(/^\S+\s*/, '');
        m.innerHTML = `<div class="c5-card c11-card c16-tec" role="dialog" aria-label="${esc(nom)}"><button class="c5-x" aria-label="Cerrar">✕</button>
            <header><span class="c11-ic">${esc(ic)}</span><div><h3>${esc(nom)}</h3><p>${esc(X.q)}</p></div></header>
            ${X.c ? `<div class="c16-row"><small>🕒 CUÁNDO USARLA</small><span>${esc(X.c)}</span></div>` : ''}
            ${X.f ? `<div class="c11-go"><small>💬 LA FRASE</small><b>«${esc(X.f)}»</b>${X.tono ? `<i>${esc(X.tono)}</i>` : ''}</div>` : ''}
            ${(X.ej || []).length ? `<div class="c16-row"><small>🗣️ EJEMPLO${X.ej.length > 1 ? 'S' : ''}</small>${X.ej.map(e => `<blockquote>${esc(e)}</blockquote>`).join('')}</div>` : ''}
            ${X.s ? `<div class="c11-why"><em>✅</em><span><b>Sabes que funcionó si:</b> ${esc(X.s)}</span></div>` : ''}</div>`;
        m.hidden = false;
    };
    document.addEventListener('click', e => { const n = e.target.closest('#cabBody [data-tec]'); if (n) cabTec(n.dataset.tec); });
    // ======== v17 (11/12/2026 08:20): carrera contra la meta del mes con la raya de «hoy», piloto verde/naranja/rojo, fichas de premios · incentivos · piloto, gremio top con detalle ========
    function c17Piloto(D) {
        const P = window.CAB_PIL || {}, R = Object.assign({ ll: 130, llf: 120, fc: 20, to: 5 }, P.reglas || {}), a = (P.a || {})[D._s || slug], hoy = new Date();
        const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), dow = (hoy.getDay() + 6) % 7;
        let sLl = 0, sTo = 0, sFc = 0, nD = 0;
        if (a) for (let i = 0; i < 7; i++) { const x = a.d[iso(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - dow + i))]; if (x && x.ll >= 10) { sLl += x.ll; sTo += x.to || 0; sFc += x.fc || 0; nD++; } }
        const F = { ll: nD && sLl / nD < R.ll, fc: nD && sFc / nD > R.fc, to: sLl && 100 * sTo / sLl > R.to }, falla = [F.ll && 'llamadas', F.fc && 'fuera de cola', F.to && 'time out'].filter(Boolean);
        const e = !nD ? 'na' : !falla.length ? 'verde' : dow >= 4 ? 'rojo' : 'naranja';
        return { e, falla, nD, n: { na: 'SIN DATOS', verde: 'PILOTO VERDE', naranja: 'PILOTO NARANJA', rojo: 'PILOTO ROJO' }[e], t: { na: 'Se llena con el primer corte.', verde: 'Tu semana va en orden.', naranja: 'Aún tienes días para corregir: ' + falla.join(' y ') + '.', rojo: 'Cierra el domingo: corrige ' + falla.join(' y ') + '.' }[e] };
    }
    window.cabGremio = function (g) {
        if (!ALL) return; const x = ALL.grem.find(z => z.g[0] === g); if (!x) return; const pos = ALL.grem.indexOf(x) + 1, bon = FR5.filter(f => x.pts[f[0]].full).length;
        const M = x.m.map((r, i) => ({ r, i, n: r.st.filter(s => s.ok).length })).sort((a, b) => b.n - a.n || b.r.J.pts - a.r.J.pts), mx = Math.max(1, FR5.length);
        let m = document.getElementById('c5Modal'); if (!m) { m = document.createElement('div'); m.id = 'c5Modal'; m.className = 'c5-modal'; document.body.appendChild(m); m.addEventListener('click', ev => { if (ev.target === m || ev.target.closest('.c5-x')) m.hidden = true; }); }
        m.innerHTML = `<div class="c5-card c11-card c17-gr" role="dialog" aria-label="Gremio ${esc(x.g[2])}"><button class="c5-x" aria-label="Cerrar">✕</button>
            <header><span class="c11-ic">${x.g[1]}</span><div><h3>Gremio ${esc(x.g[2])}</h3><p>Puesto #${pos} de ${ALL.grem.length} · <b>${x.total} de ${x.max} puntos</b> esta semana${x.m[0] && x.m.every(r => r.sede === x.m[0].sede) ? ' · ' + esc(x.m[0].sede) : ''}</p></div></header>
            <div class="c13-sec">🏅 QUIÉN APORTA MÁS · 1 estrella = 1 punto</div>
            <div class="c17-ml">${M.map((z, k) => `<div class="${z.r.s === slug ? 'yo' : ''}"><em>${z.n ? ['🥇', '🥈', '🥉'][k] || k + 1 : '·'}</em><span>${esc(z.r.D.nombre)}${(ALL.ref || {})[g] === z.r.s ? ' <small class="c23-ref">⭐ referente</small>' : ''}</span><div>${FR5.map(f => { const s = z.r.st.find(q => q.k === f[0]); return `<i class="${s.ok ? 'on' : ''}" title="${esc(f[2])}">${f[1]}</i>`; }).join('')}</div><b>+${z.n}</b></div>`).join('')}
              ${bon ? `<div class="bo"><em>➕</em><span>Bono: todos ganaron la misma estrella</span><div></div><b>+${bon}</b></div>` : ''}</div>
            <div class="c11-why"><em>💡</em><span>${bon ? 'Ya tienen bono de equipo.' : 'Si todos ganan la misma estrella, el gremio suma <b>+1 extra</b>.'} Cada punto del gremio da <b>+${GXP} pts</b> a cada integrante.</span></div></div>`;
        m.hidden = false;
    };
    // ======== v18 (11/12/2026 08:40): racha = días seguidos en verde (misma regla de la Bitácora) · ficha de técnica como en Propuesta de Valor · premios más claros ========
    function c18Dias(D) {
        const P = window.CAB_PIL || {}, R = Object.assign({ ll: 130, llf: 120, fc: 20, to: 5 }, P.reglas || {}), a = (P.a || {})[D._s || slug], hoy = new Date(), out = { sem: [], racha: 0 };
        const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), dia = n => new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + n);
        const ev = d => { const x = a && a.d[iso(d)]; if (!x || !(x.ll >= 10)) return null; const w = (d.getDay() + 6) % 7, toP = x.to == null ? null : 100 * x.to / x.ll; return !(x.ll < (w < 5 ? R.ll : R.llf) || (x.fc != null && x.fc > R.fc) || (toP != null && toP > R.to)); };
        const dow = (hoy.getDay() + 6) % 7;
        for (let i = 0; i < 7; i++) { const d = dia(i - dow), e = ev(d); out.sem.push({ l: ['L', 'M', 'M', 'J', 'V', 'S', 'D'][i], e: i > dow ? 'fut' : e == null ? (i === dow ? 'hoy' : 'off') : e ? 'ok' : 'low', hoy: i === dow }); }
        for (let n = 0; n > -45; n--) { const e = ev(dia(n)); if (e == null) continue; if (e) out.racha++; else break; }
        return out;
    }
    window.cabTec = async function (t) {
        if (!TECI) { try { const r = await fetch('juego/tecnicas_info.json?v=' + Date.now(), { cache: 'no-store' }); TECI = r.ok ? (await r.json()).t : {}; } catch (e) { TECI = {}; } }
        const k = String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim(), X = TECI[k]; if (!X) return;
        let m = document.getElementById('c5Modal'); if (!m) { m = document.createElement('div'); m.id = 'c5Modal'; m.className = 'c5-modal'; document.body.appendChild(m); m.addEventListener('click', ev => { if (ev.target === m || ev.target.closest('.c5-x')) m.hidden = true; }); }
        const ic = (X.t.match(/^\S+/) || ['🎮'])[0], nom = X.t.replace(/^\S+\s*/, ''), yo = (cache[slug] || {}).nombre || 'Asesor', hl = s => esc(s).replace(/\*([^*]+)\*/g, '<mark>$1</mark>');
        m.innerHTML = `<div class="c18-tec" role="dialog" aria-label="${esc(nom)}"><div class="c18-top"><b>🎬 Cómo se usa</b><button class="c5-x" aria-label="Cerrar">✕</button></div>
          <div class="c18-bd">${X.p ? `<span class="c18-paso">${esc(X.p)}</span>` : ''}<h3>${esc(ic)} ${esc(nom)}</h3><p class="c18-q">${esc(X.q)}</p>
            ${X.c ? `<div class="c18-cu"><em>⏱️</em><div><small>CUÁNDO USARLA</small>${esc(X.c)}</div></div>` : ''}
            <div class="c18-3">${X.f ? `<div class="fr"><em>💬</em><small>LA FRASE</small><b>«${esc(X.f)}»</b></div>` : ''}${X.tono ? `<div><em>🎙️</em><small>EL TONO</small><span>${esc(X.tono)}</span></div>` : ''}${X.forma ? `<div><em>🧩</em><small>LA FORMA</small><span>${esc(X.forma)}</span></div>` : ''}</div>
            ${(X.dlg || []).length ? `<div class="c18-sec">📞 ASÍ SUENA EN LA LLAMADA</div><div class="c18-chat">${X.dlg.map(d => `<div class="${d[0] === 'a' ? 'a' : 'c'}"><small>${d[0] === 'a' ? esc(yo) : 'Cliente'}</small>${hl(d[1])}</div>`).join('')}</div><p class="c18-nt"><mark>Resaltado</mark> = donde está el truco</p>` : (X.ej || []).length ? `<div class="c18-sec">🗣️ EJEMPLOS</div><div class="c18-chat">${X.ej.map(e => `<div class="a"><small>${esc(yo)}</small>${esc(e)}</div>`).join('')}</div>` : ''}
            <div class="c18-2">${X.s ? `<div class="ok"><b>✅ Funcionó si…</b><span>${esc(X.s)}</span></div>` : ''}${(X.err || []).length ? `<div class="no"><b>🚫 Evita</b>${X.err.map(e => `<span>• ${esc(e)}</span>`).join('')}</div>` : ''}</div></div></div>`;
        m.hidden = false;
    };
    function cabina8(D, F, J, T, mio, tot) {
        const A = ALL, st = estrellas(J), lv = nivA(st), NV = NIVS[lv], fm = x => Math.round(x).toLocaleString('es-PE');
        const me = A ? A.rows.find(r => r.s === slug) : null, gg = me ? A.grem.find(x => x.g[0] === me.g) : null;
        const bono = gg ? gg.total * GXP : 0, pts = J.XG.ganada + bono, proy = J.XG.proy + bono;
        const hoy = new Date(), dm = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate(), av = Math.max(1, hoy.getDate()) / dm;
        const nSt = st.filter(s => s.ok).length, cerca = st.filter(s => !s.ok).sort((a, b) => b.v - a.v)[0];
        const sig = lv >= 4 ? 'Nivel máximo: mantén tus 3 estrellas y tu meta al día.' : nSt === 3 ? 'Para 💎 Diamante: pon tus matrículas y postulantes al día.' : `Para ${NIVS[lv + 1][1]} ${NIVS[lv + 1][0]} te falta 1 estrella. La más cerca: ${cerca.ic} ${cerca.n}.`;
        // ---- pantalla principal ----
        const PR8 = premiosDe(D.meta), top = Math.max(PR8[PR8.length - 1][0] * 1.06, proy), p = x => Math.min(100, x / top * 100), prox = PR8.find(q => q[0] > pts), entreg = (window.CAB_PREM[slug] || []);
        const TJ = { verde: ['🟩', 'Juego limpio', 'Tus 3 reglas están en orden.'], amarilla: ['🟨', 'Tarjeta amarilla', 'Corrige esta semana y se borra.'], roja: ['🟥', 'Tarjeta roja', 'Si la semana cierra así: 2 días sin chats BIDI.'] }[J.tarj];
        D._J8 = { pts8: pts, lv8: lv }; const PL = c17Piloto(D), preHoy = (() => { const a = ((window.CAB_PIL || {}).a || {})[slug], h = new Date(), k = h.getFullYear() + '-' + String(h.getMonth() + 1).padStart(2, '0') + '-' + String(h.getDate()).padStart(2, '0'); return Math.min(3, (a && a.d[k] && a.d[k].pre) || 0); })();
        const hero = `<div class="c19-niv">
            <div class="c8-me"><span class="c8-av" style="--c:${NV[2]}">${NV[1]}</span><div><small>NIVEL DE LA SEMANA</small><b>${NV[0]}</b><em>${esc(D.nombre)}${gg ? ` · ${gg.g[1]} Gremio ${gg.g[0]}` : ''}</em></div><div class="c13-stv" title="Estrellas ganadas esta semana">${st.map(s => `<span class="${s.ok ? 'ok' : ''}"><i>${s.ok ? '★' : '☆'}</i>${s.ic} ${esc(s.n)}</span>`).join('')}</div></div>
            <div class="c8-xp"><div class="c8-xh"><small>PUNTOS DEL MES · VIAJE</small><b>${fm(pts)}</b><span>${prox ? `próximo destino ${prox[1]} a ${fm(prox[0] - pts)} pts` : '🏆 todos los premios ganados'}</span></div>
              <div class="c8-tr"><i class="pr" style="width:${p(proy)}%"></i><i class="ga" style="width:${p(pts)}%"></i><em class="c8-rk8" style="left:${p(pts)}%">🚀</em>${PR8.map(q => `<u class="${pts >= q[0] ? 'got' : ''}${entreg.find(e => +e.xp === q[0]) ? ' dado' : ''}" style="left:${p(q[0])}%" title="${esc(q[2])} · ${fm(q[0])} pts">${q[1]}</u>`).join('')}</div>
              <div class="c8-xl"><span><i class="ga"></i>tienes</span><span><i class="pr"></i>a tu ritmo al cierre: ${fm(proy)}</span></div></div>
            <div class="c17-tiles">
              <button type="button" class="c17-t pr" onclick="cabPremios()" title="Premios, niveles y reglas"><em>${prox ? prox[1] : '🏆'}</em><small>PREMIOS</small><b>${prox ? 'a ' + fm(prox[0] - pts) + ' pts' : '¡todos!'}</b><span>ver premios y reglas ▸</span></button>
              ${((window.CAB_INC || {}).lista || []).length ? `<button type="button" class="c17-t in" onclick="cabIncent()" title="Incentivos adicionales del mes"><small>💰 INCENTIVOS</small><b>S/ ${incTotal(slug)}${acelDe(D) ? ` <u class="c24-pc" title="Acelerador sobre tu comisión">+${acelDe(D).tot} %</u>` : ''}</b>${(() => { const LI = (window.CAB_INC || {}).lista || [], I = LI.find(x => x.tipo === 'pagos_tramo' && incEstado(x) === 'vig') || null; if (I) { const X = conCalc(I, slug); return `<span>🏆 ${X.n} pago${X.n === 1 ? '' : 's'} · Tramo ${X.i + 1} ▸</span>`; } return '<span>ver concursos ▸</span>'; })()}</button>` : ''}
              <div class="c17-t pl ${PL.e}" title="${esc(PL.t)}"><em></em><small>MI SEMANA</small><b>${PL.n}</b><span>${PL.e === 'verde' ? 'en orden' : PL.falla.length ? esc(PL.falla.join(' · ')) : 'sin datos'}</span></div></div></div>`;
        // ---- 3 frentes ----
        const row = x => `<button type="button" class="c8-r ${x.e}" style="--f:${Math.round(Math.max(0, Math.min(1, x.f == null ? 0 : x.f)) * 100)}%"${INFO[x.n] ? ` data-info="${esc(x.n)}"` : ''}><i></i><span>${esc(x.n)}</span><b>${esc(x.v)}</b><small>meta ${esc(x.m)}</small></button>`;
        const pc = v => v == null ? '—' : v + '%';
        const calE = D.cal == null ? 'na' : D.cal >= 85 ? 'ok' : D.cal >= 75 ? 'warn' : 'bad';
        const RG = F.G.map(x => ({ n: x.n, v: x.v, m: x.m, e: x.e, f: x.f })).concat(F.punt ? [{ n: 'Puntualidad', v: F.punt.v, m: '95%', e: F.punt.e, f: (num(F.punt.v) || 0) / 95 }] : []);
        const RA = F.A.map(a => ({ n: a.n, v: pc(a.v), m: '85%', e: a.e, f: (a.v || 0) / 85 })); // 11/12: sin «Calidad promedio» (ya está en la barra del frente)
        const RS = F.S.map(x => ({ n: x.n, v: x.v, m: x.m, e: x.e, f: x.f })).concat(F.ttm ? [{ n: 'Time to market', v: F.ttm.v + ' d', m: F.ttm.m + ' d', e: F.ttm.e, f: F.ttm.v ? F.ttm.m / F.ttm.v : 1 }] : [], F.C.map(c => ({ n: c.n, v: c.v + '%', m: c.m + '%', e: c.e, f: c.m ? c.v / c.m : 0 })));
        // 11/12 15:20 (Christopher): «Conversión de Pre a Mat» al final de Seguimiento, solo para medir (no cambia la ★). Mat del mes ÷ preinscritos del mes; meta 30 % (donde empieza el acelerador).
        { const pm = (D.emb.find(e => /PREINS/i.test(e.n)) || {}).v || 0; if (pm > 0) { const v = Math.round((D.mat || 0) / pm * 1000) / 10; RS.push({ n: 'Conversión de Pre a Mat', v: v + '%', m: '30%', e: v >= 30 ? 'ok' : v >= 25 ? 'warn' : 'bad', f: v / 30, fin: 1 }); } }
        const ORD = { bad: 0, warn: 1, ok: 2, na: 3 }; const frente = (s, rows, sub) => { if (s.k !== 'ate') rows = rows.slice().sort((a, b) => (a.fin || 0) - (b.fin || 0) || (ORD[a.e] == null ? 3 : ORD[a.e]) - (ORD[b.e] == null ? 3 : ORD[b.e])); const cnt = k => rows.filter(r => r.e === k).length; const val = s.k === 'ate' ? (D.cal == null ? 0 : D.cal) : Math.round(s.v * 100), g = rows.filter(r => r.e === 'ok').length, n = rows.filter(r => r.e !== 'na').length;
            return `<section class="c8-box c8-fr ${s.ok ? 'ok' : 'no'}"><header><em>${s.ic}</em><div><b>${esc(s.n.toUpperCase())}</b><small><b>${esc(sub.split('|')[0])}</b> · ${esc(sub.split('|')[1])}</small></div><span class="c13-ch">${cnt('bad') ? `<i class="b">${cnt('bad')} en rojo</i>` : ''}${cnt('warn') ? `<i class="w">${cnt('warn')} cerca</i>` : ''}${!cnt('bad') && !cnt('warn') ? '<i class="o">todo en verde</i>' : ''}</span><span class="c8-star">${s.ok ? '★' : '☆'}</span></header>
              <div class="c8-tk"><div><i style="width:${Math.min(100, val)}%"></i><u></u></div><b>${val}${s.k === 'ate' ? '' : '%'}</b></div>
              <p class="c8-tx">${s.ok ? '⭐ Estrella ganada' : `Te faltan ${Math.max(1, 75 - val)} pts para la ★`}</p>
              <div class="c8-rows">${rows.map(row).join('')}</div>${s.k === 'ate' ? `<button class="c8-btn" onclick="cabTab('tec')">🎮 Técnicas de venta <b>${mio} de ${tot}</b> ▸</button>` : ''}
</section>`; };
        const sx = k => st.find(s => s.k === k);
        const fr = frente(sx('ges'), RG, 'Motores|cómo usas tu tiempo') + frente(sx('ate'), RA, 'Comunicaciones|cómo atiendes la llamada') + frente(sx('seg'), RS, 'Navegación|cómo avanzan tus clientes');
        // ---- resultados ----
        const res = [['🎓', 'Matrículas', D.mat || 0, D.meta, XPW.mat, '#a98be6'], ['📨', 'Postulantes', J.embPos, D.meta ? D.meta * 2 : null, XPW.pos, '#3ecf8e'], ['📝', 'Preinscritos', J.embPre, null, XPW.pre, '#f5c542']];
        const PT = J.XG.RS.map(r => [r.ic, r.n, r.c + ' × ' + r.w, r.xp, { 'Matrículas': '#a98be6', 'Postulantes': '#3ecf8e', 'Preinscritos': '#f5c542' }[r.n] || '#7fe3ff']).concat([['⭐', 'Estrellas encendidas', (J.estD || 0) + ' × ' + XPW.estd + ' por día', (J.estD || 0) * XPW.estd, '#ffc94a'], ['🏁', 'Estrellas al cierre de semana', (J.estC || 0) + ' × ' + XPW.cierre + ((J.stN || 0) ? ' · en juego +' + (J.stN * XPW.cierre) : ''), (J.estC || 0) * XPW.cierre, '#ff9f43'], ['🟢', 'Días en verde', (J.diasV || 0) + ' × ' + XPW.dia, (J.diasV || 0) * XPW.dia, '#6ff0b6'], ['🛡️', 'Puntos de tu gremio', (gg ? gg.total : 0) + ' × ' + GXP, bono, '#5fe0ff']]), ptMax = Math.max(1, ...PT.map(x => x[3]));
        const resH = `<section class="c8-box c8-res"><div class="c8-h">🏆 TUS PUNTOS DEL MES <span>de dónde salen</span></div>
            <div class="c19-pt">${PT.map(x => `<div><span>${x[0]} ${esc(x[1])}<small>${esc(x[2])}</small></span><div><i style="--w:${Math.round(x[3] / ptMax * 100)}%;background:${x[4]}"></i></div><b>+${fm(x[3])}</b></div>`).join('')}</div>
            <div class="c19-tot"><span>Total del mes${prox ? ` · próximo premio ${prox[1]} a ${fm(prox[0] - pts)} pts` : ''}</span><b>${fm(pts)}</b></div></section>`;
        // ---- ranking ----
        let rk = `<section class="c8-box c8-rk" id="c8Rk"><div class="c8-h">🏆 RANKING</div><p class="c3-okp">Calculando con las fichas de todo el equipo…</p></section>`;
        if (A) { const R = c8Rank(A), pos = R.findIndex(x => x.r.s === slug) + 1, dentro = pos && pos <= TOPN, grk = gg ? A.grem.indexOf(gg) + 1 : 0;
            rk = `<section class="c8-box c8-rk" id="c8Rk"><div class="c8-h">🛰️ FLOTA · RANKING DE LA SEMANA <span>${pos ? '#' + pos + ' de ' + R.length : ''}</span></div>
              <div class="c8-top ${dentro ? 'in' : ''}"><em>🔥</em><div><b>Cola TOP · próxima semana</b><small>${dentro ? 'Hoy estás dentro: mantén tu puesto hasta el domingo.' : pos ? `Entran los ${TOPN} primeros. Te faltan ${pos - TOPN} puesto${pos - TOPN === 1 ? '' : 's'}.` : `Entran los ${TOPN} primeros.`}</small></div></div>
              <ol class="c8-pod">${R.slice(0, TOPN).map((x, i) => `<li class="${x.r.s === slug ? 'yo' : ''}"><em>${['🥇', '🥈', '🥉', '4', '5'][i]}</em><span>${esc(x.r.D.nombre)}</span><b>${'★'.repeat(x.n)}<s>${'★'.repeat(3 - x.n)}</s></b></li>`).join('')}</ol>
              <div class="c17-gt"><small>🛡️ GREMIO TOP · toca un gremio para ver quién aporta</small>${A.grem.map((x, i) => `<button type="button" class="${gg && x === gg ? 'yo' : ''}" onclick="cabGremio('${x.g[0]}')"><em>${['🥇', '🥈', '🥉', '4', '5'][i]}</em><span>${x.g[1]} ${esc(x.g[2])}${x.m[0] && x.m.every(r => r.sede === x.m[0].sede) ? `<u class="${esc(x.m[0].sede)}">${esc(x.m[0].sede)}</u>` : ''}</span>${gremCeldas(x, false)}<b>${x.total}</b></button>`).join('')}</div></section>`; }
        // ---- alertas ----
        const tj = J.TJ.filter(t => t.now);
        const al = `<section class="c8-box c8-al"><div class="c8-h">🚨 TAREAS CRÍTICAS <span>${PL.e === 'verde' ? '🟢' : PL.e === 'naranja' ? '🟠' : PL.e === 'rojo' ? '🔴' : '⚪'} ${PL.n.toLowerCase().replace('piloto', 'Piloto')}</span></div>
            ${proximo(D, F, J, st)}</section>`;
        // ---- pantalla de abajo (pestañas de la v3) ----
        const tmp = document.createElement('div'); tmp.innerHTML = cabina3(D, F, J, T, mio, tot); const mfdEl = tmp.querySelector('.c3-mfd');
        if (mfdEl) { const nav = mfdEl.querySelector('nav'), how = mfdEl.querySelector('[data-p="how"]'); if (how) how.innerHTML = c8Como(); ['mis', 'how', 'liga', 'inf', 'gre', 'riv'].forEach(t => mfdEl.querySelectorAll('[data-t="' + t + '"],[data-p="' + t + '"]').forEach(x => x.remove())); const nb = mfdEl.querySelector('nav [data-t="bit"]'); if (nb && nav) nav.insertBefore(nb, nav.firstChild); const bitP = mfdEl.querySelector('[data-p="bit"]'); if (bitP) bitP.innerHTML = bitSemana(D);
            // 11/12: sin pestaña Gremios (ya está arriba)
            let tab = 'bit'; // 11/12: la Bitácora queda fija y abierta; Técnicas solo se abre al tocarla
            mfdEl.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.t === tab)); mfdEl.querySelectorAll('.c3-pane').forEach(pn => { pn.hidden = pn.dataset.p !== tab; }); }
        if (!A) todos().then(() => { if (slug && cache[slug]) pintar(cache[slug]); });
        const sk = getSkin(), SK = SKINS.find(x => x[0] === sk);
        const tabs = `<div class="c10-mode"><span>🚀 CARRERA A LA META</span><small>Toca cualquier indicador para ver cómo vas y qué hacer</small></div>`;
        return `${tabs}<div class="gq c8 sk-${sk}"><section class="c9-strip c19">${hero}${c16Carrera(D, J, A, gg)}</section>${fr}${mfdEl ? mfdEl.outerHTML : ''}${resH}${rk}${c14Informe([['Gestión', RG, '⚙️'], ['Atención', RA, '🎧'], ['Seguimiento', RS, '🔁']], proximo(D, F, J, st))}</div>`;
    }
    // Liga según la propuesta elegida (v4)
    window.cabLiga = async function () {
        const box = $('cabLiga'); if (!box) return; box.hidden = false; box.innerHTML = '<div class="cb-msg">Calculando la liga con las fichas de todos…</div>';
        const A = await todos(), prop = getProp(), med = ['🥇', '🥈', '🥉'];
        const R = A.rows.map((r, i) => { const n = r.st.filter(s => s.ok).length; const lv = prop === 'B' ? nivB(r.J.XG.ganada) : prop === 'C' ? (i < 3 ? 4 : i < 8 ? 3 : i < 13 ? 2 : i < 18 ? 1 : 0) : nivA(r.st); return Object.assign({ n, lv, key: prop === 'B' ? r.J.XG.ganada : prop === 'C' ? r.J.pts : n * 1000 + r.J.pts }, r); });
        R.sort((x, y) => y.lv - x.lv || y.key - x.key || y.J.xp - x.J.xp);
        const P = PROPS.find(p => p[0] === getProp());
        box.innerHTML = `<div class="cg-liga"><div class="cg-lh"><div><div class="cb-eye">LA LIGA · PROPUESTA ${P[0]} · ${esc(P[2].toUpperCase())}</div><h3>¿Quién va primero esta semana?</h3><p>${prop === 'B' ? 'Ordenado por millas del mes.' : prop === 'C' ? 'Ordenado por puntaje (4 tanques).' : 'Ordenado por estrellas y, si empatan, por puntaje.'} 🚨 = piloto encendido.</p></div></div>
          <div class="cg-pod">${R.slice(0, 3).map((r, i) => `<div class="p${i + 1}"><span>${med[i]}</span><b>${esc(r.D.nombre)}</b><em>${NIVS[r.lv][1]} ${NIVS[r.lv][0]}</em></div>`).join('')}</div>
          <table><thead><tr><th>#</th><th>Asesor</th><th>Sede</th><th>Gremio</th><th>Nivel</th><th>Estrellas</th><th>Puntaje</th><th>XP del mes</th><th></th></tr></thead><tbody>${R.map((r, i) => { const g = GREM.find(x => x[0] === r.g) || ['', '', '']; return `<tr class="${r.s === slug ? 'yo' : ''}"><td>${med[i] || i + 1}</td><td>${esc(r.D.nombre)}</td><td>${esc(r.sede || '')}</td><td>${g[1]} ${g[0]}</td><td>${NIVS[r.lv][1]} ${NIVS[r.lv][0]}</td><td>${r.st.map(s => s.ok ? '⭐' : '☆').join('')}</td><td><div class="cg-mini"><i style="width:${r.J.pts}%"></i></div><b>${r.J.pts}</b></td><td>${r.J.xp.toLocaleString('es-PE')}</td><td>${r.J.piloto.length ? '🚨' : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
    };

    window.cabTab = t => {
        try { sessionStorage.setItem('cgo_cab_tab', t); } catch (e) {}
        document.querySelectorAll('.c3-mfd nav button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
        document.querySelectorAll('.c3-pane').forEach(p => { p.hidden = p.dataset.p !== t; });
        if (t === 'liga' && window.cabLiga) window.cabLiga();
        const m = document.querySelector('.c3-mfd'); if (m && t === 'tec') m.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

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
        const Jw = juego(D, F, mio), wx = Jw.piloto.length || Jw.pts < 40 ? 'storm' : Jw.pts < 60 ? 'cloud' : 'sun';
        const SKY = { sun: ['#2f6fd6', '#7fb6ff', '#cfe6ff', '#3c5a7a'], cloud: ['#0d1b3d', '#3b5ea8', '#f2a65a', '#2a2140'], storm: ['#05070f', '#1b2436', '#3a4458', '#0d0f18'] }[wx];
        const cab = `<div class="cb2 w-${wx}">
          <div class="cb2-wind">
            <svg class="cb2-sky" viewBox="0 0 1600 300" preserveAspectRatio="none" aria-hidden="true"><defs>
              <linearGradient id="cbW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKY[0]}"/><stop offset=".55" stop-color="${SKY[1]}"/><stop offset=".78" stop-color="${SKY[2]}"/><stop offset="1" stop-color="${SKY[3]}"/></linearGradient>
              <radialGradient id="cbSun" cx=".5" cy=".78" r=".35"><stop offset="0" stop-color="#ffd9a0" stop-opacity=".9"/><stop offset="1" stop-color="#ffd9a0" stop-opacity="0"/></radialGradient></defs>
              <rect width="1600" height="300" fill="url(#cbW)"/><rect width="1600" height="300" fill="url(#cbSun)"/>
              <path d="M0 236 Q400 222 800 230 T1600 226 V300 H0z" fill="#1b1730"/>
              <path d="M760 300 L792 232 H808 L840 300z" fill="#2e2c44"/><path d="M800 238 V246 M800 254 V266 M800 276 V296" stroke="#f2f4fa" stroke-width="3" opacity=".7"/>
              <g fill="#fff" opacity=".18"><ellipse cx="260" cy="90" rx="140" ry="16"/><ellipse cx="1240" cy="70" rx="180" ry="18"/><ellipse cx="900" cy="130" rx="110" ry="10"/></g></svg>
            <div class="wx"></div><div class="cb2-wxt">${wx === 'sun' ? '☀️ Cielo despejado' : wx === 'cloud' ? '⛅ Nubes: cuidado' : '⛈️ Tormenta: piloto encendido'}</div>
            <div class="cb2-frame"></div>
            <div class="cb2-hud">
              <div class="cb2-who"><div class="cb-eye">CABINA DE ${esc((D.nombre || '').toUpperCase())}</div><h2>${esc(D.nombre)}</h2><small>${esc(D.sub)}</small></div>
              <div class="cb2-hudc"><div class="cb2-hudt">${focoT ? `🎯 FOCO: ${esc(focoT)}` : 'SIN FOCO EN ESTE CORTE'}</div>
                <div class="cb2-hudal">${top3.map(a => `<span class="${a.e}">${a.e === 'bad' ? '⚠' : '△'} ${esc(a.n)} <b>${esc(a.v)}</b><small>/ ${esc(a.m)}</small></span>`).join('') || '<span class="ok">✓ todo en regla</span>'}</div>
                <div class="cb2-hudn"><i class="bad">${cnt.bad}</i> revisar · <i class="warn">${cnt.warn}</i> cerca · <i class="ok">${cnt.ok}</i> en regla</div></div>
              <div class="cb2-ref"><div><span>NIVEL FICHA</span><b>${esc(D.nivel || '—')}</b></div><div><span>RANKING</span><b>${esc(D.rank || '—')}</b><small>${esc(D.rankDe || '')}</small></div></div>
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

        let tema = 'avion'; try { tema = localStorage.getItem('cgo_cab_tema') || 'avion'; } catch (e) {}
        const J = juego(D, F, mio);
        const TEM = [['avion', '✈️ Piloto 1 · Avión'], ['auto', '🏎️ Piloto 2 · Carrera'], ['rpg', '🗡️ Piloto 3 · Aventura'], ['nave', '🚀 Piloto 4 · Nave']];
        const tabs = `<div class="cg-tabs">${TEM.map(t => `<button class="${t[0] === tema ? 'on' : ''}" onclick="cabTema('${t[0]}')">${t[1]}</button>`).join('')}<button class="liga" onclick="cabLiga()">🏆 Ver la liga</button></div>`;
        const cabT = tema === 'auto' ? pAuto(D, F, J, T, mio, tot) : tema === 'rpg' ? pRPG(D, F, J, T, mio, tot) : tema === 'nave' ? pNave(D, F, J, T, mio, tot) : cab;
        const juegoH = tabs + '<div class="gq">' + hudStrip(D, J) + '<div class="cg-stage"><aside class="cg-rail">' + mision(D, J) + radar(D, F, J) + rivales(D) + '</aside><div class="cg-main">' + cabT + '</div></div></div>' + bitacora(D) + detalleJuego(J) + '<div id="cabLiga" hidden></div>';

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
        $('cabBody').innerHTML = cabina8(D, F, J, T, mio, tot); decorar($('cabBody')); // v8 (10/12): 3 frentes en una sola vista; cabina4 queda sin usar // v3: un solo avión (los pilotos 2–4 y el armado anterior quedan sin usar)
    }

    async function cargar(s) {
        slug = s; try { localStorage.setItem(KEY, s); } catch (e) {}
        const body = $('cabBody'); body.innerHTML = '<div class="cb-msg">Cargando la cabina…</div>';
        try {
            await tecnicas(); await semanasJ(); await segJ(); await pilJ(); await estJ(); await incJ(); await pvData(); if (!cache[s]) { const r = await fetch('fichas/' + s + '.html?v=' + encodeURIComponent((idx && idx.version) || Date.now()), { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); cache[s] = leer(await r.text()); cache[s]._s = s; }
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
                $('cabCorte').textContent = String(idx.corte || '').replace(/^Corte\s*/i, ''); cabFechas(idx); }
            let st = ''; try { st = localStorage.getItem(KEY) || ''; } catch (e) {}
            if (st && idx.asesores.some(a => a.s === st)) { sel.value = st; if (st !== slug || !$('cabBody').querySelector('.cb-cab')) cargar(st); }
        } catch (e) { $('cabBody').innerHTML = '<div class="cb-msg">No se pudo leer la lista de fichas.</div>'; }
    };
})();

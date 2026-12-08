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

    // ---------- armado de los frentes ----------
    function frentes(D) {
        const q = D.q, I = (k, n, extra) => q[k] ? Object.assign({ n: n || q[k].n, v: q[k].v, m: q[k].m, f: q[k].f, e: q[k].e }, extra || {}) : null;
        const pasoE = (v, m) => v == null ? 'na' : v >= m ? 'ok' : v >= m - 5 ? 'warn' : 'bad';
        const P = D.pasos;
        const G = [I('VOL', 'Llamadas por día'), I('RIT', 'Ritmo de preinscritos'), I('DIS', 'Time out'), I('FDC', 'Fuera de cola'), I('CHT', 'Chats que preinscribe'),
            D.punt != null ? { n: 'Puntualidad', v: D.punt + '%', m: '100%', f: D.punt / 100, e: D.punt >= 95 ? 'ok' : D.punt >= 85 ? 'warn' : 'bad' } : null].filter(Boolean);
        const A = D.et.map(e => ({ n: e.n, v: e.v, m: 85, e: e.v == null ? 'na' : e.v >= 85 ? 'ok' : e.v >= 75 ? 'warn' : 'bad' }));
        const S = [I('PRG', 'Llamadas que programa'), I('FRE', 'Llama a leads recientes'), I('CIE', 'Cierre de sus PRE'),
            P[0] ? { n: 'PRE → POS', v: P[0][0] + '%', m: P[0][1] + '%', f: P[0][0] / P[0][1], e: pasoE(P[0][0], P[0][1]) } : null,
            P[1] ? { n: 'POS → ING', v: P[1][0] + '%', m: P[1][1] + '%', f: P[1][0] / P[1][1], e: pasoE(P[1][0], P[1][1]) } : null,
            P[2] ? { n: 'ING → MAT', v: P[2][0] + '%', m: P[2][1] + '%', f: P[2][0] / P[2][1], e: pasoE(P[2][0], P[2][1]) } : null].filter(Boolean);
        return { G, A, S };
    }
    function alertas(F, D) {
        const L = [];
        F.G.forEach(x => L.push(Object.assign({ fr: 'Gestión' }, x)));
        F.A.forEach(x => L.push({ fr: 'Atención', n: x.n, v: x.v == null ? '—' : x.v + '%', m: '85%', e: x.e }));
        if (D.tec) L.push({ fr: 'Atención', n: 'Técnicas dominadas', v: D.tec[0] + ' de ' + D.tec[1], m: 'calidad', e: D.tec[0] / D.tec[1] >= 0.5 ? 'ok' : D.tec[0] > 0 ? 'warn' : 'bad' });
        F.S.forEach(x => L.push(Object.assign({ fr: 'Seguimiento' }, x)));
        return L.sort((a, b) => ORD[a.e] - ORD[b.e]);
    }

    // ---------- pintado ----------
    function pintar(D) {
        const F = frentes(D), AL = alertas(F, D);
        const hoy = new Date(), dm = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate(), dia = hoy.getDate();
        const embPos = (D.emb.find(e => /POSTUL/i.test(e.n)) || {}).v;
        const metaPos = D.meta ? D.meta * 2 : null, proyPos = embPos != null ? Math.round(embPos / Math.max(1, dia) * dm) : null;
        const cnt = { ok: 0, warn: 0, bad: 0 }; AL.forEach(a => { if (cnt[a.e] != null) cnt[a.e]++; });
        const big = (v, meta, proy, col, lab, unit) => `<div class="cb-big">${dial({ s: 250, f: meta ? v / meta : 0, col, big: v == null ? '—' : v, unit: unit, marker: meta && proy != null ? proy / meta : null, ticks: 20, sw: 17, fs: 60, label: lab })}<b style="color:${col}">${lab}</b><small>${meta ? Math.round(v / meta * 100) + ' % de ' + meta : ''}${proy != null ? ' · proyecta ' + proy : ''}</small></div>`;
        const ann = AL.map(a => `<div class="cb-an ${a.e}"><span>${esc(a.fr)}</span><b>${esc(a.n)}</b><em>${esc(a.v)} <small>/ ${esc(a.m)}</small></em></div>`).join('');
        const mini = x => `<div class="cb-mi ${x.e}">${dial({ s: 104, f: x.f == null ? 0 : x.f, col: COL[x.e], big: x.v, ticks: 4, sw: 8, fs: 18, needle: true, label: x.n })}<b>${esc(x.n)}</b><small>meta ${esc(x.m)}</small></div>`;
        const res = (l) => { const c = { ok: 0, warn: 0, bad: 0 }; l.forEach(x => { if (c[x.e] != null) c[x.e]++; }); return `<span class="cb-cnt"><i class="ok">${c.ok}</i><i class="warn">${c.warn}</i><i class="bad">${c.bad}</i></span>`; };
        const prom = D.cal != null ? `<div class="cb-mi ${D.cal >= 85 ? 'ok' : D.cal >= 75 ? 'warn' : 'bad'}">${dial({ s: 104, f: D.cal / 100, col: COL[D.cal >= 85 ? 'ok' : D.cal >= 75 ? 'warn' : 'bad'], big: D.cal + '%', marker: 0.85, ticks: 4, sw: 8, fs: 18, label: 'Promedio de calidad' })}<b>Promedio</b><small>última ${D.calUlt != null ? D.calUlt + '%' : '—'}</small></div>` : '';
        const otros = [['Ranking', D.rank + ' ' + D.rankDe], ['Nivel', D.nivel], ['PRE → MAT', D.pm != null ? D.pm + '% · meta ' + D.pmMeta + '%' : '—'],
            ['Time to market', D.ttm ? D.ttm[0] + ' d · meta ' + D.ttm[1] + ' d' : '—'],
            ['Semana vs pasada', D.sem.map(s => (s.n || '').slice(0, 3).toUpperCase() + ' ' + s.act + ' vs ' + s.ant).join(' · ') || '—'],
            ['Por empujar', D.empujar ? D.empujar.n + ' · ' + D.empujar.d : '—']].map(o => `<div class="cb-ot"><span>${esc(o[0])}</span><b>${esc(o[1])}</b></div>`).join('');
        const cab = `<div class="cb-cab">
            <div class="cb-top"><div><div class="cb-eye">CABINA · PRUEBA</div><h2>${esc(D.nombre)} <small>${esc(D.sub)}</small></h2></div>
              <div class="cb-bdg"><div><span>RANKING</span><b>${esc(D.rank)}</b><small>${esc(D.rankDe)}</small></div><div><span>NIVEL</span><b class="g">${esc(D.nivel)}</b></div></div></div>
            <div class="cb-row1">${big(D.mat, D.meta, D.proy, '#e0bb3f', 'MATRÍCULAS', 'matrículas')}
              <div class="cb-ann"><div class="cb-anh"><b>PANEL DE ALERTAS</b><span>primero lo que no funciona</span><span class="cb-cnt"><i class="bad">${cnt.bad}</i> revisar · <i class="warn">${cnt.warn}</i> cerca · <i class="ok">${cnt.ok}</i> en regla</span></div><div class="cb-ang">${ann}</div></div>
              ${big(embPos, metaPos, proyPos, '#5aa9ff', 'POSTULANTES', 'postulantes')}</div>
            <div class="cb-row2">
              <div class="cb-fr"><div class="cb-frh"><b>GESTIÓN</b><small>cantidades y % de los sistemas</small>${res(F.G)}</div><div class="cb-grid3">${F.G.map(mini).join('')}</div></div>
              <div class="cb-fr"><div class="cb-frh"><b>ATENCIÓN</b><small>calidad de tus llamadas · meta 85 %</small>${res(F.A)}</div><div class="cb-at"><div class="cb-vbs">${F.A.map(a => vbar(a.v, a.m, a.e, a.n)).join('')}</div>${prom}</div>
                <div class="cb-atx">${D.tec ? `<span>Técnicas <b>${D.tec[0]} de ${D.tec[1]}</b></span>` : ''}${D.chk ? `<span>Checklist <b>${D.chk[0]} de ${D.chk[1]}</b></span>` : ''}</div></div>
              <div class="cb-fr"><div class="cb-frh"><b>SEGUIMIENTO</b><small>abordaje y avance de tus clientes</small>${res(F.S)}</div><div class="cb-grid3">${F.S.map(mini).join('')}</div></div>
            </div>
            <div class="cb-otros"><b>OTROS</b>${otros}</div>
          </div>`;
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
            if (!cache[s]) { const r = await fetch('fichas/' + s + '.html?v=' + encodeURIComponent((idx && idx.version) || Date.now()), { cache: 'no-store' }); if (!r.ok) throw new Error('HTTP ' + r.status); cache[s] = leer(await r.text()); }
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

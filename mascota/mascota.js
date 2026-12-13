/* 🐯 Mascota CGO · widget para Biblioteca, Propuesta, Proceso y Cabina.
   Uso: <script src="https://chriscgodistancianacional.github.io/proceso-de-gesti-n/mascota/mascota.js" defer></script>
   API: CGOMascota.decir('texto', 'estado')  ·  estados: feliz listo celebra bases esfuerzo triste cola noche urgente alerta ayuda really golpe
*/
(function () {
  if (window.CGOMascota) return;
  var BASE = (document.currentScript && document.currentScript.src.replace(/mascota\.js.*$/, '')) ||
             'https://chriscgodistancianacional.github.io/proceso-de-gesti-n/mascota/';
  var Q0 = location.search;   // se lee al cargar: algunas páginas borran la dirección después
  var ESTADOS = ['feliz','listo','celebra','bases','esfuerzo','triste','cola','noche','urgente','alerta','ayuda','really','golpe'];
  var ANIM = { celebra:'salta', listo:'salta', esfuerzo:'vibra', alerta:'mueve', urgente:'mueve', golpe:'vibra', triste:'baja' };

  var css = '#cgo-pet{position:fixed;right:18px;bottom:18px;z-index:99999;display:flex;align-items:flex-end;gap:8px;font-family:Inter,Arial,sans-serif}' +
    '#cgo-pet .img{position:relative;width:96px;height:96px;margin-top:28px;cursor:pointer;filter:drop-shadow(0 4px 6px rgba(0,0,0,.25));transform-origin:50% 100%;animation:cgoResp 3.2s ease-in-out infinite}' +
    '#cgo-pet .img img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transition:opacity .28s ease}' +
    '#cgo-pet .globo{max-width:240px;background:#fff;border:2px solid #5b2a86;border-radius:14px 14px 4px 14px;padding:9px 12px;font-size:13px;color:#1f2937;box-shadow:0 4px 14px rgba(0,0,0,.15);display:none}' +
    '#cgo-pet .globo b{color:#5b2a86}#cgo-pet .x{float:right;margin-left:8px;cursor:pointer;color:#9ca3af}' +
    '#cgo-pet.min .img{width:56px;height:56px}' +
    '#cgo-pet .ctl{display:flex;gap:6px;margin-top:8px;flex-wrap:wrap}#cgo-pet .ctl button{border:0;border-radius:8px;padding:5px 9px;font:600 12px Inter,Arial,sans-serif;cursor:pointer;background:#5b2a86;color:#fff}' +
    '#cgo-pet .ctl button.sec{background:#ede9fe;color:#5b2a86}#cgo-pet .cnt{font-size:11px;color:#6b7280;margin-left:auto;align-self:center}' +
    '@keyframes cgoResp{0%,100%{transform:scale(1,1) rotate(0)}50%{transform:scale(1.015,1.035) rotate(-.6deg)}}' +
    '@keyframes cgoSalta{0%{transform:scale(1,1)}15%{transform:scale(1.12,.86)}40%{transform:translateY(-22px) scale(.94,1.08)}62%{transform:translateY(0) scale(1.1,.9)}78%{transform:scale(.97,1.03)}100%{transform:scale(1,1)}}' +
    '@keyframes cgoMueve{0%,100%{transform:rotate(0)}20%{transform:rotate(-8deg)}40%{transform:rotate(6deg)}60%{transform:rotate(-4deg)}80%{transform:rotate(2deg)}}@keyframes cgoVibra{0%,100%{transform:translateX(0)}25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}' +
    '@keyframes cgoEntra{0%{transform:translateY(40px) scale(.6);opacity:0}70%{transform:translateY(-6px) scale(1.04);opacity:1}100%{transform:none}}' +
    '@keyframes cgoBaja{50%{transform:translateY(6px) scale(.97)}}' +
    '@media (prefers-reduced-motion:reduce){#cgo-pet .img{animation:none!important}}@media (max-width:600px){#cgo-pet .img{width:72px;height:72px}}';

  function el(t, c) { var e = document.createElement(t); if (c) e.className = c; return e; }
  var raiz, img, globo, txt, timer;

  function montar() {
    var st = el('style'); st.textContent = css; document.head.appendChild(st);
    raiz = el('div'); raiz.id = 'cgo-pet';
    globo = el('div', 'globo'); var x = el('span', 'x'); x.textContent = '✕'; txt = el('span');
    var ctl = el('div', 'ctl'), bSig = el('button'), bNot = el('button', 'sec'), cnt = el('span', 'cnt');
    bSig.textContent = 'Siguiente ›'; bNot.textContent = '🔔 Activar avisos';
    ctl.appendChild(bNot); ctl.appendChild(bSig); ctl.appendChild(cnt);
    globo.appendChild(x); globo.appendChild(txt); globo.appendChild(ctl);
    window.__cgoCtl = { sig: bSig, not: bNot, cnt: cnt };
    bSig.onclick = function (e) { e.stopPropagation(); siguiente(); };
    bNot.onclick = function (e) { e.stopPropagation(); activarNotif(); };
    txt.onclick = function () { if (cola.length > 1) siguiente(); };
    pintarCtl();
    img = el('div', 'img'); img.title = 'Conti · tu asistente CGO';
    img.innerHTML = '<img alt="Tigre Conti" src="' + BASE + 'feliz.webp"><img alt="" src="' + BASE + 'feliz.webp" style="opacity:0">';
    img.style.animation = 'cgoEntra .7s ease-out';
    raiz.appendChild(globo); raiz.appendChild(img); document.body.appendChild(raiz);
    x.onclick = function () { globo.style.display = 'none'; raiz.classList.add('min'); };
    img.onclick = function () { raiz.classList.remove('min'); if (globo.style.display === 'block' && cola.length > 1) { siguiente(); return; } globo.style.display = globo.style.display === 'block' ? 'none' : 'block'; };
    ESTADOS.forEach(function (s) { var p = new Image(); p.src = BASE + s + '.webp'; }); // precarga
    saludo();
    setTimeout(function () { if (clave()) { try { localStorage.removeItem('cgo_conti'); } catch (e) {} arrancarAvisos(); } else if (!modoPrueba()) arrancarAvisos(); }, 1500);
  }

  function decir(texto, estado) {
    if (!raiz) return;
    estado = ESTADOS.indexOf(estado) >= 0 ? estado : 'feliz';
    var capas = img.querySelectorAll('img'), vis = capas[0].style.opacity === '0' ? capas[1] : capas[0], oculta = vis === capas[0] ? capas[1] : capas[0];
    if (vis.getAttribute('src') !== BASE + estado + '.webp') {
      oculta.onload = function () { oculta.style.opacity = '1'; vis.style.opacity = '0'; };
      oculta.src = BASE + estado + '.webp';
    }
    var a = ANIM[estado];
    img.style.animation = a ? 'cgo' + a[0].toUpperCase() + a.slice(1) + (a === 'salta' ? ' .9s cubic-bezier(.3,.7,.4,1) 2' : ' .7s ease-in-out 2') : '';
    clearTimeout(timer); timer = setTimeout(function () { img.style.animation = ''; }, 2200);
    txt.innerHTML = String(texto).replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; })
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    raiz.classList.remove('min'); globo.style.display = 'block';
  }

  function saludo() {
    var h = new Date().getHours(), n = '';
    try { n = localStorage.getItem('cgo_nombre') || ''; } catch (e) {}
    var q = new URLSearchParams(Q0).get('a'); if (q) { n = q; try { localStorage.setItem('cgo_nombre', q); } catch (e) {} }
    var hola = n ? ', **' + n + '**' : '';
    if (h < 12) decir('¡Buenos días' + hola + '! Hoy vamos con todo 💪', 'feliz');
    else if (h < 19) decir('¡Vamos' + hola + '! Revisa tus seguimientos de hoy.', 'listo');
    else decir('¡Gracias por tu trabajo' + hola + '! Nos vemos mañana.', 'noche');
  }

  /* ---- Fase 2: avisos reales del asesor (misma fuente que Sheets y el celular) ----
     El asesor entra una vez con su enlace ?k=<su código> y queda guardado en este navegador. */
  var API = window.CGO_MASCOTA_API || 'https://script.google.com/a/macros/continental.edu.pe/s/AKfycbxtxA4CJV67zr4lAfzIgkUwjj3Q10fXsdYYqbA82sHKyiPhmIS_V7FYETmld24-rXKekg/exec';
  var ESTADO_POR_TIPO = { logro: 'celebra', alerta: 'alerta', tarea: 'ayuda', info: 'listo' };
  var cola = [], iCola = 0;
  function clave() {
    var q = new URLSearchParams(Q0).get('k'), k = '';
    try { if (q) localStorage.setItem('cgo_k', q); k = localStorage.getItem('cgo_k') || ''; } catch (e) { k = q || ''; }
    return k;
  }
  function pedir() {
    var k = clave(); if (!k || API.indexOf('http') !== 0) return;
    var cb = 'cgoMas' + Date.now(), s = document.createElement('script');
    window[cb] = function (r) {
      delete window[cb]; s.remove();
      if (!r || r.error || !r.mensajes) return;
      try { if (r.persona) localStorage.setItem('cgo_nombre', r.persona.corto); } catch (e) {}
      cola = r.mensajes; iCola = 0; siguiente(); notificar(r);
    };
    s.onerror = function () { delete window[cb]; if (!modoPrueba()) decir('No pude leer tus avisos: entra con tu cuenta @continental en este navegador.', 'really'); };
    s.src = API + '?k=' + encodeURIComponent(k) + '&cb=' + cb;
    document.head.appendChild(s);
  }
  function siguiente() {
    if (!cola.length) return;
    var m = cola[iCola % cola.length]; iCola++;
    decir(m.texto, m.estado || ESTADO_POR_TIPO[m.tipo] || 'feliz');
    pintarCtl((iCola - 1) % cola.length + 1);
  }
  function arrancarAvisos() {
    pedir(); setInterval(pedir, 5 * 60 * 1000);            // cada 5 min (lee la caché, es liviano)
  }

  /* ---- Modo prueba con datos publicados: ?conti=<slug de la ficha> (ej. jean-carlos-espinoza) ---- */
  var RAIZ = BASE.replace(/mascota\/$/, '');
  function hoyLima() { var d = new Date(Date.now() - 5 * 3600e3); return { dd: ('0' + d.getUTCDate()).slice(-2), dow: d.getUTCDay() }; }
  function avisosPublicos(slug) {
    return Promise.all([
      fetch(RAIZ + 'sim/datos.json', { cache: 'no-store' }).then(function (r) { return r.json(); }),
      fetch(RAIZ + 'juego/semanas.json', { cache: 'no-store' }).then(function (r) { return r.json(); }),
      fetch(RAIZ + 'fichas/index.json', { cache: 'no-store' }).then(function (r) { return r.json(); })
    ]).then(function (x) {
      var sim = x[0], sem = x[1], idx = x[2], a = sim.a[slug] || { ll: {}, pre: {} }, m = [];
      var yo = (idx.asesores || []).filter(function (p) { return p.s === slug; })[0];
      var nombre = yo ? yo.d : slug.split('-')[0];
      var dias = Object.keys(a.ll || {}).sort(), ult = dias[dias.length - 1];
      var meta = sem.reglas ? sem.reglas.ll : 130;
      var preMes = 0; Object.keys(a.pre || {}).forEach(function (k) { preMes += a.pre[k]; });
      var transcurridos = dias.length || 1, debePre = transcurridos * 2;
      var verdes = dias.filter(function (k) { return a.ll[k] >= meta; }).length;
      var racha = 0; for (var i = dias.length - 1; i >= 0 && a.ll[dias[i]] >= meta; i--) racha++;
      if (racha >= 3) m.push({ tipo: 'logro', estado: 'celebra', texto: '¡' + racha + ' días seguidos con ' + meta + '+ llamadas, ' + nombre + '! Esa es la racha que construye la matrícula 🔥' });
      if (ult) {
        var ll = a.ll[ult], pre = (a.pre || {})[ult] || 0;
        if (ll < meta) m.push({ tipo: 'alerta', estado: 'alerta', texto: 'El día ' + ult + ' cerraste con ' + ll + ' llamadas: te faltaron ' + (meta - ll) + ' para la meta de ' + meta + '.' });
        else m.push({ tipo: 'logro', estado: 'listo', texto: 'El día ' + ult + ' hiciste ' + ll + ' llamadas ✅ y ' + pre + ' preinscrito(s).' });
      }
      if (preMes >= debePre) m.push({ tipo: 'logro', estado: 'celebra', texto: 'Vas ' + preMes + ' preinscritos en el mes: estás al día con tu ritmo de 2 por día 💪' });
      else m.push({ tipo: 'tarea', estado: 'esfuerzo', texto: 'Llevas ' + preMes + ' preinscritos en el mes; a tu ritmo deberías llevar ' + debePre + '. Te faltan ' + (debePre - preMes) + ': ¡último esfuerzo!' });
      var s = (sem.sem || []).filter(function (w) { return w.a && w.a[slug]; }).pop();
      if (s) {
        var q = s.a[slug], malos = [];
        if (q.VOL && !q.VOL[0]) malos.push('llamadas (' + q.VOL[1] + ' por día)');
        if (q.DIS && !q.DIS[0]) malos.push('time out (' + q.DIS[1] + '%)');
        if (q.FDC && !q.FDC[0]) malos.push('fuera de cola (' + q.FDC[1] + '%)');
        m.push(malos.length
          ? { tipo: 'alerta', estado: 'golpe', texto: 'Tu nave esta semana tiene rasguños en: ' + malos.join(', ') + '. Ajusta eso hoy.' }
          : { tipo: 'logro', estado: 'celebra', texto: 'Nave impecable esta semana ✨: llamadas, time out y fuera de cola en verde.' });
      }
      m.push({ tipo: 'info', estado: 'ayuda', texto: 'Este mes llevas ' + verdes + ' de ' + transcurridos + ' días con ' + meta + '+ llamadas.' });
      return { persona: { corto: nombre }, mensajes: m };
    });
  }
  function pintarCtl(n) {
    var c = window.__cgoCtl; if (!c) return;
    c.sig.style.display = cola.length > 1 ? '' : 'none';
    c.cnt.textContent = cola.length > 1 ? (n || 1) + ' de ' + cola.length : '';
    var ok = ('Notification' in window) && Notification.permission === 'granted';
    c.not.style.display = (!('Notification' in window) || ok) ? 'none' : '';
    if ('Notification' in window && Notification.permission === 'denied') { c.not.textContent = '🔕 Avisos bloqueados (candado de la barra)'; c.not.disabled = true; }
  }
  var ultimoR = null;
  function activarNotif() {
    if (!('Notification' in window)) return;
    Notification.requestPermission().then(function (p) {
      pintarCtl();
      if (p === 'granted') {
        try { new Notification('🐯 Conti', { body: '¡Listo! Te avisaré aquí aunque estés en otra pestaña.', icon: BASE + 'app/icono-192.png' }); } catch (e) {}
        if (ultimoR) setTimeout(function () { notificar(ultimoR, true); }, 1500);
      }
    });
  }
  function notificar(r, forzar) {
    if (!('Notification' in window) || !r.mensajes.length) return;
    var top = r.mensajes.filter(function (x) { return x.tipo === 'alerta'; })[0] || r.mensajes[0];
    ultimoR = r;
    if (Notification.permission !== 'granted') return;
    var vistos = {}; try { vistos = JSON.parse(localStorage.getItem('cgo_vistos') || '{}'); } catch (e) {}
    var hoy = new Date().toISOString().slice(0, 10), nuevos = r.mensajes.filter(function (m) { return forzar || !vistos[hoy + m.texto]; });
    nuevos.slice(0, 2).forEach(function (m, i) {
      setTimeout(function () {
        try { var n = new Notification('🐯 Conti · ' + r.persona.corto, { body: m.texto, icon: BASE + 'app/icono-192.png', tag: 'conti-' + i }); n.onclick = function () { window.focus(); n.close(); }; } catch (e) {}
      }, i * 1200);
      vistos[hoy + m.texto] = 1;
    });
    try { localStorage.setItem('cgo_vistos', JSON.stringify(vistos)); } catch (e) {}
  }
  function modoPrueba() {
    var slug = new URLSearchParams(Q0).get('conti');
    try { if (slug) localStorage.setItem('cgo_conti', slug); else slug = localStorage.getItem('cgo_conti'); } catch (e) {}
    if (!slug) return false;
    var cargar = function () { avisosPublicos(slug).then(function (r) { cola = r.mensajes; pintarCtl(); notificar(r); }).catch(function () {}); };
    setInterval(cargar, 10 * 60 * 1000);
    avisosPublicos(slug).then(function (r) {
      try { localStorage.setItem('cgo_nombre', r.persona.corto); } catch (e) {}
      cola = r.mensajes; iCola = 0; siguiente(); notificar(r);
    }).catch(function () {});
    return true;
  }

  window.CGOMascota = { decir: decir, estados: ESTADOS, base: BASE, actualizar: pedir, prueba: modoPrueba };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();

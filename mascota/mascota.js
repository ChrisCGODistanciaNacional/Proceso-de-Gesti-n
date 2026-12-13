/* 🐯 Mascota CGO · widget para Biblioteca, Propuesta, Proceso y Cabina.
   Uso: <script src="https://chriscgodistancianacional.github.io/proceso-de-gesti-n/mascota/mascota.js" defer></script>
   API: CGOMascota.decir('texto', 'estado')  ·  estados: feliz listo celebra bases esfuerzo triste cola noche urgente alerta ayuda really golpe
*/
(function () {
  if (window.CGOMascota) return;
  var BASE = (document.currentScript && document.currentScript.src.replace(/mascota\.js.*$/, '')) ||
             'https://chriscgodistancianacional.github.io/proceso-de-gesti-n/mascota/';
  var ESTADOS = ['feliz','listo','celebra','bases','esfuerzo','triste','cola','noche','urgente','alerta','ayuda','really','golpe'];
  var ANIM = { celebra:'salta', listo:'salta', esfuerzo:'vibra', alerta:'mueve', urgente:'mueve', golpe:'vibra', triste:'baja' };

  var css = '#cgo-pet{position:fixed;right:18px;bottom:18px;z-index:99999;display:flex;align-items:flex-end;gap:8px;font-family:Inter,Arial,sans-serif}' +
    '#cgo-pet .img{width:96px;height:96px;cursor:pointer;filter:drop-shadow(0 4px 6px rgba(0,0,0,.25));transform-origin:50% 100%;animation:cgoResp 3.2s ease-in-out infinite}' +
    '#cgo-pet .img img{width:100%;height:100%;object-fit:contain}' +
    '#cgo-pet .globo{max-width:240px;background:#fff;border:2px solid #5b2a86;border-radius:14px 14px 4px 14px;padding:9px 12px;font-size:13px;color:#1f2937;box-shadow:0 4px 14px rgba(0,0,0,.15);display:none}' +
    '#cgo-pet .globo b{color:#5b2a86}#cgo-pet .x{float:right;margin-left:8px;cursor:pointer;color:#9ca3af}' +
    '#cgo-pet.min .img{width:56px;height:56px}' +
    '@keyframes cgoResp{50%{transform:scale(1.04)}}@keyframes cgoSalta{30%{transform:translateY(-18px)}60%{transform:translateY(0)}}' +
    '@keyframes cgoMueve{25%{transform:rotate(-7deg)}75%{transform:rotate(7deg)}}@keyframes cgoVibra{25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}' +
    '@keyframes cgoBaja{50%{transform:translateY(6px) scale(.97)}}' +
    '@media (prefers-reduced-motion:reduce){#cgo-pet .img{animation:none!important}}@media (max-width:600px){#cgo-pet .img{width:72px;height:72px}}';

  function el(t, c) { var e = document.createElement(t); if (c) e.className = c; return e; }
  var raiz, img, globo, txt, timer;

  function montar() {
    var st = el('style'); st.textContent = css; document.head.appendChild(st);
    raiz = el('div'); raiz.id = 'cgo-pet';
    globo = el('div', 'globo'); var x = el('span', 'x'); x.textContent = '✕'; txt = el('span');
    globo.appendChild(x); globo.appendChild(txt);
    img = el('div', 'img'); img.title = 'Conti · tu asistente CGO';
    img.innerHTML = '<img alt="Tigre Conti" src="' + BASE + 'feliz.webp">';
    raiz.appendChild(globo); raiz.appendChild(img); document.body.appendChild(raiz);
    x.onclick = function () { globo.style.display = 'none'; raiz.classList.add('min'); };
    img.onclick = function () { raiz.classList.remove('min'); if (globo.style.display === 'block' && cola.length > 1) { siguiente(); return; } globo.style.display = globo.style.display === 'block' ? 'none' : 'block'; };
    ESTADOS.forEach(function (s) { var p = new Image(); p.src = BASE + s + '.webp'; }); // precarga
    saludo();
    setTimeout(arrancarAvisos, 2500);
  }

  function decir(texto, estado) {
    if (!raiz) return;
    estado = ESTADOS.indexOf(estado) >= 0 ? estado : 'feliz';
    img.firstChild.src = BASE + estado + '.webp';
    var a = ANIM[estado];
    img.style.animation = a ? 'cgo' + a[0].toUpperCase() + a.slice(1) + ' .6s ease-in-out 3' : '';
    clearTimeout(timer); timer = setTimeout(function () { img.style.animation = ''; }, 2200);
    txt.innerHTML = String(texto).replace(/[<>&]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]; })
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    raiz.classList.remove('min'); globo.style.display = 'block';
  }

  function saludo() {
    var h = new Date().getHours(), n = '';
    try { n = localStorage.getItem('cgo_nombre') || ''; } catch (e) {}
    var q = new URLSearchParams(location.search).get('a'); if (q) { n = q; try { localStorage.setItem('cgo_nombre', q); } catch (e) {} }
    var hola = n ? ', **' + n + '**' : '';
    if (h < 12) decir('¡Buenos días' + hola + '! Hoy vamos con todo 💪', 'feliz');
    else if (h < 19) decir('¡Vamos' + hola + '! Revisa tus seguimientos de hoy.', 'listo');
    else decir('¡Gracias por tu trabajo' + hola + '! Nos vemos mañana.', 'noche');
  }

  /* ---- Fase 2: avisos reales del asesor (misma fuente que Sheets y el celular) ----
     El asesor entra una vez con su enlace ?k=<su código> y queda guardado en este navegador. */
  var API = window.CGO_MASCOTA_API || 'PENDIENTE_API';
  var ESTADO_POR_TIPO = { logro: 'celebra', alerta: 'alerta', tarea: 'ayuda', info: 'listo' };
  var cola = [], iCola = 0;
  function clave() {
    var q = new URLSearchParams(location.search).get('k'), k = '';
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
      cola = r.mensajes; iCola = 0; siguiente();
    };
    s.src = API + '?k=' + encodeURIComponent(k) + '&cb=' + cb; s.onerror = function () { delete window[cb]; };
    document.head.appendChild(s);
  }
  function siguiente() {
    if (!cola.length) return;
    var m = cola[iCola % cola.length]; iCola++;
    decir(m.texto + (cola.length > 1 ? '  (' + ((iCola - 1) % cola.length + 1) + '/' + cola.length + ' · toca para ver otro)' : ''), m.estado || ESTADO_POR_TIPO[m.tipo] || 'feliz');
  }
  function arrancarAvisos() {
    pedir(); setInterval(pedir, 15 * 60 * 1000);           // cada 15 min
  }

  window.CGOMascota = { decir: decir, estados: ESTADOS, base: BASE, actualizar: pedir };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();

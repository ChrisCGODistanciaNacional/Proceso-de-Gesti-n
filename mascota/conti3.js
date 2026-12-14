/* 🐯 Conti v3 · una sola tarjeta animada para la app, el panel del Sheet y la prueba (13/12/2026).
   Uso: Conti3.card(m,i) devuelve el HTML · Conti3.vida(raiz) da vida a los tigres · Conti3.fuegos() lanza los fuegos. */
(function (g) {
  var R = (function () { var s = document.currentScript && document.currentScript.src || ''; return s.replace(/conti3\.js.*$/, ''); })();
  var F = R + 'v3/';
  var POSE = { chats: 'alerta', to: 'alerta', fdc: 'alerta', ritmo: 'animo', cero: 'animo', mes: 'animo', seguimiento: 'piensa', bases: 'saludo', info: 'saludo', nave: 'animo', naveroja: 'apenado', noche: 'cierre', topdia: 'celebra', topsemana: 'celebra', primerpre: 'celebra', racha: 'celebra', logro: 'celebra' };
  var DICE = { alerta: '¡Ojo aquí!', aviso: '¡Tú puedes!', fiesta: '¡Bravo! 🎉', noche: '¡Descansa!', nave: '¡Buen vuelo!', clasico: '¡Hola!' };
  var YO = ''; var NOT = /([A-ZÁÉÍÓÚÑ][a-záéíóúñ]+) (lidera|abrió|logró|cierra|lleva|puso|alcanzó|ganó)/;
  function noticia(m, e) { var x = e === 'fiesta' && NOT.exec(String(m.texto || '')); return !!(x && YO && x[1] !== YO); }
  var COL = { noticia: '#0B7FB8', alerta: '#D92D20', aviso: '#D97706', clasico: '#6B3FA0', fiesta: '#B8860B', nave: '#0B7FB8', noche: '#6366F1' };
  var halo = function (a, b) { return '<circle cx="455" cy="130" r="120" fill="' + a + '"/><circle cx="455" cy="130" r="82" fill="' + b + '" opacity=".75"/>'; };
  var sv = function (x) { return '<svg class="c3-deco" viewBox="0 0 540 220" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">' + x + '</svg>'; };
  var pts = function (n, f) { var s = ''; for (var i = 0; i < n; i++) s += f(i); return s; };
  var DECO = {
    fiesta: sv(halo('#FDE68A', '#FCD34D') + pts(30, function (i) { var x = 250 + (i * 137) % 280, y = 6 + (i * 89) % 150, c = ['#F59E0B', '#6B3FA0', '#16A34A', '#0B7FB8', '#EC4899'][i % 5]; return i % 2 ? '<rect x="' + x + '" y="' + y + '" width="10" height="5" rx="1" fill="' + c + '" opacity=".8" transform="rotate(' + (i * 33) + ' ' + x + ' ' + y + ')"/>' : '<circle cx="' + x + '" cy="' + y + '" r="3.5" fill="' + c + '" opacity=".8"/>'; })),
    alerta: sv(halo('#FEE2E2', '#FECACA') + '<path d="M330 14 L374 90 H286Z" fill="#D92D20" opacity=".1"/>'),
    aviso: sv(halo('#FEF3C7', '#FDE68A') + '<path d="M318 62 l18 -18 l18 18 M336 44 v50" stroke="#F59E0B" stroke-width="7" fill="none" stroke-linecap="round" opacity=".28"/>'),
    clasico: sv(halo('#F3E8FF', '#E9D5FF')),
    nave: sv(halo('#CDEBFA', '#BAE6FD') + '<circle cx="455" cy="130" r="100" fill="none" stroke="#0B7FB8" stroke-width="1.5" stroke-dasharray="4 6" opacity=".6"><animateTransform attributeName="transform" type="rotate" from="0 455 130" to="360 455 130" dur="18s" repeatCount="indefinite"/></circle>'),
    noticia: sv(halo('#CDEBFA', '#BAE6FD')),
    noche: sv(pts(34, function (i) { return '<circle cx="' + (i * 151) % 540 + '" cy="' + (i * 59) % 200 + '" r="' + (i % 6 ? 1 : 2) + '" fill="#fff"><animate attributeName="opacity" values="1;.2;1" dur="' + (2 + i % 4) + 's" repeatCount="indefinite"/></circle>'; }) + '<circle cx="330" cy="46" r="24" fill="#FDE68A"/><circle cx="340" cy="39" r="21" fill="#2A2670"/>')
  };
  var CSS = '.c3w{container-type:inline-size;margin-bottom:12px}' +
    '.c3{--c:#6B3FA0;position:relative;overflow:hidden;border-radius:22px;min-height:176px;padding:16px 170px 34px 18px;color:#1F1530;font-family:Inter,Segoe UI,Arial,sans-serif;background:linear-gradient(120deg,#fff 52%,color-mix(in srgb,var(--c) 16%,#fff));border:1px solid color-mix(in srgb,var(--c) 24%,#fff);border-left:7px solid var(--c);box-shadow:0 10px 26px rgba(20,10,40,.16);animation:c3pop .5s cubic-bezier(.2,1.4,.4,1) both}' +
    '.c3::after{content:"";position:absolute;left:0;right:0;top:0;height:5px;background:repeating-linear-gradient(115deg,var(--c) 0 10px,color-mix(in srgb,var(--c) 55%,#fff) 10px 20px);opacity:.55}' +
    '.c3>*{position:relative}.c3 .c3-deco{position:absolute;inset:0;width:100%;height:100%}' +
    '.c3-chip{display:inline-block;background:var(--c);color:#fff;font-weight:800;font-size:12px;letter-spacing:.03em;border-radius:999px;padding:4px 12px;box-shadow:0 2px 0 color-mix(in srgb,var(--c) 60%,#000)}' +
    '.c3-dato{display:block;width:fit-content;font-weight:800;font-size:42px;line-height:1;color:var(--c);margin-top:10px;border-bottom:3px solid color-mix(in srgb,var(--c) 30%,#fff);padding-bottom:2px;font-variant-numeric:tabular-nums}.c3-dato span{font-size:13px;color:#6B6478;margin-left:6px}' +
    '.c3-h{font-weight:700;font-size:16px;line-height:1.3;margin:10px 0 0;text-wrap:pretty}.c3-leg{font-size:12px;color:#6B6478;margin-top:8px}' +
    '.c3-f{list-style:none;margin:6px 0 0;padding:0;font-size:13.5px;line-height:1.4;font-weight:400}.c3-f li{position:relative;padding-left:14px;margin-top:3px}.c3-f li::before{content:"";position:absolute;left:1px;top:.55em;width:6px;height:6px;border-radius:50%;background:var(--c)}.c3-f b{font-weight:800;color:var(--c)}.c3-noche .c3-f b{color:#C7D2FE}' +
    '.c3-pie{position:absolute!important;left:18px;bottom:9px;font-size:10.5px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:color-mix(in srgb,var(--c) 70%,#333)}' +
    '.c3-t{position:absolute!important;right:4px;bottom:0;width:166px;height:166px;transform-origin:50% 100%;animation:c3entra .7s cubic-bezier(.2,1.5,.4,1) both,c3flota 3.2s ease-in-out .8s infinite;pointer-events:none}' +
    '.c3-t img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:top;opacity:0;filter:drop-shadow(0 8px 10px rgba(0,0,0,.22))}.c3-t img.on{opacity:1}.c3-t img.g{transition:opacity .22s}' +
    '.c3-dice{position:absolute;right:82%;top:6px;white-space:nowrap;background:#fff;color:#2A1B45;font-weight:800;font-size:12.5px;border-radius:14px 14px 4px 14px;padding:5px 10px;box-shadow:0 4px 12px rgba(20,10,40,.22);transform-origin:100% 100%;animation:c3dice .45s cubic-bezier(.2,1.6,.4,1) .9s both;z-index:2}' +
    '.c3-s img{object-fit:contain;object-position:bottom}.c3-alerta .c3-s{animation:c3entra .7s cubic-bezier(.2,1.5,.4,1) both,c3tiembla .7s ease-in-out .7s 3,c3flota 3.2s ease-in-out 2.9s infinite}.c3-aviso .c3-s{animation:c3entra .7s cubic-bezier(.2,1.5,.4,1) both,c3asiente 1.1s ease-in-out .7s 2,c3flota 3.2s ease-in-out 3s infinite}.c3-fiesta .c3-s{animation:c3entra .7s cubic-bezier(.2,1.5,.4,1) both,c3salta .9s ease-in-out .7s 3,c3flota 3.2s ease-in-out 3.5s infinite}' +
    '.c3-alerta{animation:c3pop .5s cubic-bezier(.2,1.4,.4,1) both,c3late 1.2s .6s 3}.c3-alerta .c3-t.gesto{animation:c3tiembla .7s ease-in-out 2}' +
    '.c3-aviso .c3-t.gesto{animation:c3asiente 1s ease-in-out 2}.c3-fiesta .c3-t.gesto{animation:c3salta .9s ease-in-out 3}' +
    '.c3-fiesta{background:linear-gradient(120deg,#FFFDF3 50%,#FCE9A8);box-shadow:0 0 0 3px #F5B301,0 0 30px rgba(245,179,1,.55),0 12px 26px rgba(20,10,40,.22);animation:c3pop .5s cubic-bezier(.2,1.4,.4,1) both,c3aura 1.4s ease-in-out .5s 4}' +
    '.c3-fiesta .c3-luz{position:absolute!important;top:-20%;bottom:-20%;left:-40%;width:34%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.85),transparent);transform:skewX(-18deg);animation:c3barre 1.3s ease-in .6s 2 both;pointer-events:none}' +
    '.c3-conf{position:absolute!important;inset:0;overflow:hidden;pointer-events:none}.c3-conf i{position:absolute;top:-12px;width:8px;height:12px;border-radius:2px;animation:c3cae 1.8s ease-in forwards}' +
    '.c3-noche{background:linear-gradient(150deg,#1E1B4B,#3730A3);border-color:#4F52C9;color:#fff}.c3-noche .c3-dato{color:#C7D2FE;border-color:#6366F1}.c3-noche .c3-dato span,.c3-noche .c3-leg{color:#C7D2FE}.c3-noche .c3-pie{color:#A5B4FC}.c3-noche .c3-chip{background:#6366F1}' +
    '.c3-nave,.c3-noticia{background:linear-gradient(120deg,#fff 45%,#CDEBFA)}' +
    '@container (max-width:400px){.c3{min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 64px;column-gap:8px;align-items:center;padding:12px 12px 28px 12px;border-radius:18px;border-left-width:6px}.c3 .c3-deco{opacity:.4}.c3-chip{grid-column:1;grid-row:1;justify-self:start;max-width:100%;font-size:10.5px;padding:3px 9px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.c3-t{grid-column:2;grid-row:1;position:relative!important;width:64px;height:64px;right:auto;bottom:auto;margin:-4px -2px 0 0}.c3-dato,.c3-h,.c3-leg,.c3-f{grid-column:1/-1}.c3-h{font-size:14.5px;line-height:1.4;margin-top:6px}.c3-dato{font-size:30px;margin-top:4px}.c3-dice{display:none}.c3-pie{left:12px}.c3 .c3-t.c3-s{animation:c3entra .7s cubic-bezier(.2,1.5,.4,1) both}}' +
    '#c3fx{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:99999}' +
    '@keyframes c3pop{from{transform:scale(.86) translateY(16px);opacity:0}}@keyframes c3entra{from{transform:translateY(105%) rotate(-6deg)}60%{transform:translateY(-6%) rotate(2deg)}}@keyframes c3flota{50%{transform:translateY(-4px)}}' +
    '@keyframes c3tiembla{0%,100%{transform:none}20%{transform:translateX(-3px) rotate(-2.5deg)}40%{transform:translateX(3px) rotate(2.5deg)}60%{transform:translateX(-2px) rotate(-1.5deg)}80%{transform:translateX(2px) rotate(1deg)}}' +
    '@keyframes c3salta{0%,100%{transform:none}30%{transform:translateY(-14px) scale(1.04,.97)}55%{transform:scale(.97,1.04)}75%{transform:translateY(-5px)}}@keyframes c3asiente{0%,100%{transform:none}30%{transform:rotate(-4deg)}60%{transform:rotate(4deg)}}' +
    '@keyframes c3dice{from{transform:scale(0) rotate(-12deg);opacity:0}}@keyframes c3late{50%{box-shadow:0 0 0 6px rgba(217,45,32,.22),0 10px 26px rgba(20,10,40,.2)}}' +
    '@keyframes c3aura{50%{box-shadow:0 0 0 5px #FFD84D,0 0 56px rgba(255,200,40,.95),0 12px 26px rgba(20,10,40,.22)}}@keyframes c3barre{to{left:130%}}@keyframes c3cae{to{transform:translateY(240px) rotate(260deg);opacity:0}}' +
    '@media (prefers-reduced-motion:reduce){.c3,.c3 *{animation:none!important}}';
  if (!document.getElementById('c3css')) { var st = document.createElement('style'); st.id = 'c3css'; st.textContent = CSS; document.head.appendChild(st); }
  ['base', 'parpadeo', 'habla', 'habla2'].forEach(function (n) { new Image().src = F + n + '.webp'; });

  function esc(s) { return String(s == null ? '' : s).replace(/[<>&"]/g, function (c) { return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]; }); }
  function conf() { var h = '', c = ['#F5B301', '#6B3FA0', '#D92D20', '#0B7FB8', '#16A34A']; for (var i = 0; i < 24; i++) h += '<i style="left:' + (4 + Math.random() * 92) + '%;background:' + c[i % 5] + ';animation-delay:' + (Math.random() * .7 + .4).toFixed(2) + 's"></i>'; return '<div class="c3-conf">' + h + '</div>'; }
  function tigre(pose, dice) { return '<div class="c3-t" data-pose="' + pose + '">' + (dice ? '<span class="c3-dice">' + dice + '</span>' : '') + '<img class="on" data-f="base" src="' + F + 'base.webp" alt="Conti"><img data-f="parpadeo" src="' + F + 'parpadeo.webp" alt=""><img data-f="habla2" src="' + F + 'habla2.webp" alt=""><img data-f="habla" src="' + F + 'habla.webp" alt="">' + (pose && pose !== 'parpadeo' ? '<img class="g" data-f="pose" src="' + F + pose + '.webp" alt="">' : '') + '</div>'; }

  var TIT = { chats: 'Clientes esperando tu respuesta', to: 'Cuida el timbre', fdc: 'Vuelve a la cola', ritmo: 'Sube el ritmo de llamadas', cero: 'Arranquemos la semana', seguimiento: 'Tus seguimientos', bases: 'Llegaron bases nuevas', mes: 'Así va tu mes', topdia: '¡Felicitaciones! Lideras el día', topsemana: '¡Felicitaciones! Lideras la semana', primerpre: '¡Felicitaciones! Primer PRE del día', racha: '¡Felicitaciones! Estás en racha', logro: '¡Felicitaciones!', nave: 'Tu nave está impecable', naveroja: 'Tu nave necesita ajustes', noche: 'Buen cierre de día', info: 'Para ti', noticia: 'Así va el equipo' };
  /* una idea por fila: corta en cada oración, en «: » y en « y » cuando sigue un número */
  function filas(t) {
    var out = [];
    t = String(t || '').replace(/[\uD800-\uDFFF\u2600-\u27BF\u2B00-\u2BFF\uFE0F\u200D]/g, ''); t = t.replace(/\(s\)/g, /^\D*1(\D|$)/.test(t) ? '' : 's').replace(/\s{2,}/g, ' ').trim();
    t.split(/(?<=[.!?])\s+/).forEach(function (o) {
      o.split(/(?::\s+(?=\D{0,2}\d))|(?:\s+y\s+(?=\d))|(?:;\s+)/).forEach(function (q) {
        q = (q || '').trim(); if (/[A-Za-zÁÉÍÓÚÑáéíóúñ\d]/.test(q)) out.push(q); else if (q && out.length) out[out.length - 1] += ' ' + q;
      });
    });
    for (var z = 0; z < out.length - 1; z++) if (out[z].length < 10) { out[z + 1] = out[z] + ' ' + out[z + 1]; out.splice(z, 1); z--; }
    return out.slice(0, 5).map(function (f) { f = f.replace(/\.$/, ''); if (/^¡/.test(f) && !/!/.test(f)) f += '!'; if (/^[^¡¿].*!$/.test(f)) f = '¡' + f; return f.charAt(0).toUpperCase() + f.slice(1); });
  }
  function negr(t) { return esc(t).replace(/(\d[\d.,]*\s?%?\+?)/g, '<b>$1</b>'); }
  /* m: {texto, tipo, caso?, dato?, u?, leyenda?} */
  function card(m, i, o) {
    var k = g.contiCaso ? g.contiCaso(m) : 'info', c = (g.CONTI_CASOS || {})[k] || { estilo: 'clasico', tag: 'Para ti', icono: '🐯' }, e = c.estilo;
    if (noticia(m, e)) { e = 'noticia'; c = { icono: '📣', tag: 'Noticia del equipo', pose: c.pose }; }
    return '<div class="c3w"><article class="c3 c3-' + e + '" data-caso="' + k + '" style="--c:' + (COL[e] || COL.clasico) + ';animation-delay:' + ((i || 0) * 90) + 'ms">' + (DECO[e] || DECO.clasico) +
      '<div class="c3-t c3-s" data-vivo="s">' + ((o && o.sinDice) || !DICE[e] ? '' : '<span class="c3-dice">' + DICE[e] + '</span>') + '<img class="on" src="' + R + 'busto/' + (c.pose || 'feliz') + '.webp" alt="Conti"></div>' +
      (e === 'fiesta' ? conf() + '<span class="c3-luz"></span>' : '') + '<span class="c3-chip">' + c.icono + ' ' + esc(c.tag) + '</span>' +
      (m.dato ? '<div class="c3-dato">' + esc(m.dato) + '<span>' + esc(m.u || '') + '</span></div>' : '') +
      '<p class="c3-h">' + esc(TIT[e === 'noticia' ? 'noticia' : k] || c.tag) + '</p><ul class="c3-f">' + filas(m.texto).map(function (f) { return '<li>' + negr(f) + '</li>'; }).join('') + '</ul>' + (m.leyenda ? '<div class="c3-leg">' + esc(m.leyenda) + '</div>' : '') +
      '<span class="c3-pie">Conti · CGO Distancia</span></article></div>';
  }

  /* da vida: habla al entrar, hace su gesto, vuelve a la base y parpadea */
  function vida(raiz) {
    (raiz || document).querySelectorAll('.c3-t:not([data-vivo])').forEach(function (t, n) {
      t.setAttribute('data-vivo', '1');
      var im = {}; t.querySelectorAll('img').forEach(function (x) { im[x.getAttribute('data-f')] = x; });
      var pose = t.getAttribute('data-pose'), ocupado = false, quieto = g.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
      function ver(f) { for (var k in im) im[k].classList.toggle('on', k === f); }
      function hablar(ms, fin) { ocupado = true; var s = ['habla2', 'habla', 'habla2', 'base'], i = 0, id = setInterval(function () { ver(s[i++ % 4]); }, 110); setTimeout(function () { clearInterval(id); ver('base'); ocupado = false; fin && fin(); }, ms); }
      function gesto() { if (ocupado) return; ocupado = true; t.classList.add('gesto'); ver(pose === 'parpadeo' ? 'parpadeo' : (im.pose ? 'pose' : 'base')); setTimeout(function () { t.classList.remove('gesto'); ver('base'); ocupado = false; }, pose === 'parpadeo' ? 1800 : 2800); }
      if (quieto) { ver(im.pose ? 'pose' : 'base'); return; }
      setTimeout(function () { hablar(1300, gesto); }, 900 + n * 250);
      var id = setInterval(function () {
        if (!t.isConnected) { clearInterval(id); return; }
        if (ocupado) return; var r = Math.random();
        if (r < .5) { ver('parpadeo'); setTimeout(function () { if (!ocupado) ver('base'); }, 140); }
        else if (r < .62) gesto();
      }, 2600 + n * 300);
    });
  }

  /* fuegos artificiales sobre toda la pantalla, ~5 s */
  var fx = 0;
  function fuegos(nmax) {
    nmax = nmax || 16;
    if (g.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var cv = document.getElementById('c3fx'); if (!cv) { cv = document.createElement('canvas'); cv.id = 'c3fx'; document.body.appendChild(cv); }
    var d = Math.min(2, g.devicePixelRatio || 1), W = innerWidth, H = innerHeight, x = cv.getContext('2d'), my = ++fx;
    cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
    var C = ['#FFC21A', '#FF5A5F', '#A46BFF', '#27B4E8', '#3CCB6B', '#FF8A00'], P = [], Rk = [], t0 = performance.now(), next = 0, n = 0;
    function paso(now) {
      if (my !== fx) return; var t = now - t0; x.clearRect(0, 0, W, H);
      if (t > next && n < nmax && t < 5200) { Rk.push({ x: W * (.1 + .8 * Math.random()), y: H, vy: -(H * .012 + Math.random() * H * .006), ty: H * (.1 + .35 * Math.random()), c: C[n % C.length] }); n++; next = t + 170 + Math.random() * 220; }
      Rk = Rk.filter(function (o) { o.y += o.vy; x.fillStyle = o.c; x.beginPath(); x.arc(o.x, o.y, 2.6, 0, 7); x.fill(); x.globalAlpha = .35; x.fillRect(o.x - 1, o.y, 2, 16); x.globalAlpha = 1; if (o.y > o.ty) return true; var k = 70 + Math.random() * 30 | 0, an = Math.random() < .4; for (var i = 0; i < k; i++) { var a = Math.PI * 2 * i / k, s = an ? 5.2 : 1.5 + Math.random() * 5.2; P.push({ x: o.x, y: o.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, d: .008 + Math.random() * .009, c: Math.random() < .2 ? '#FFE9A8' : o.c, r: 2.6 + Math.random() * 2.6 }); } return false; });
      P = P.filter(function (p) { p.x += p.vx; p.y += p.vy; p.vy += .045; p.vx *= .985; p.vy *= .985; p.l -= p.d; if (p.l <= 0) return false; x.globalAlpha = p.l; x.shadowBlur = 14; x.shadowColor = p.c; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, p.r * (.5 + p.l * .5), 0, 7); x.fill(); return true; });
      x.globalAlpha = 1; x.shadowBlur = 0;
      if (t < Math.min(5200, nmax * 400) || P.length || Rk.length) requestAnimationFrame(paso); else { cv.remove(); }
    }
    requestAnimationFrame(paso);
  }

  /* fuegos solo la primera vez que llega una celebración nueva en el día (por equipo) */
  function celebraNuevos(ms) {
    try {
      var hoy = new Date().toISOString().slice(0, 10), v = JSON.parse(localStorage.getItem('c3_fiestas') || '{}'), nuevo = 0; if (v.d !== hoy) v = { d: hoy, t: {} };
      (ms || []).forEach(function (m) { var k = g.contiCaso ? g.contiCaso(m) : ''; if (((g.CONTI_CASOS || {})[k] || {}).estilo === 'fiesta' && !v.t[m.texto]) { v.t[m.texto] = 1; nuevo = Math.max(nuevo, noticia(m, 'fiesta') ? 1 : 2); } });
      localStorage.setItem('c3_fiestas', JSON.stringify(v)); if (nuevo) fuegos(nuevo === 2 ? 16 : 4); return nuevo;
    } catch (e) { return false; }
  }
  g.Conti3 = { yo: function (n) { YO = String(n || '').split(' ')[0]; }, POSE: POSE, card: card, vida: vida, fuegos: fuegos, celebraNuevos: celebraNuevos, tigre: tigre, F: F };
})(window);

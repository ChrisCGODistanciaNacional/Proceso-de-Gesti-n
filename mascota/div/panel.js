/* 🐯 Conti · panel de División (Postulantes / Ingresantes) · v2 (14/12/2026): menos texto, estilo de la ficha.
   Se carga desde GitHub: cambiarlo no requiere tocar Apps Script. Lee solo lo que entrega CONTI_divDatos(). */
(function(){
  var st=document.createElement('style'); st.textContent=[
  ':root{--uc:#5B2A86;--tx:#1F2937;--mu:#6B7280;--ln:#E5E7EB;--ok:#16A34A;--amb:#D97706;--mal:#DC2626}',
  '*{box-sizing:border-box}body{font-family:Inter,"Segoe UI",Arial,sans-serif;margin:0;color:var(--tx);background:#F6F5FA;font-size:13px}',
  'header{position:relative;background:linear-gradient(150deg,#5B2A86,#3B1A5A);color:#fff;padding:14px 14px 16px;border-radius:0 0 20px 20px;min-height:96px;overflow:hidden}',
  'header b{display:block;font-size:18px;line-height:1.15;max-width:62%}header span{display:block;margin-top:5px;font-size:11px;color:#DDD6FE;max-width:62%}',
  'header img{position:absolute;right:2px;bottom:-6px;width:98px;height:98px;object-fit:cover;object-position:top}',
  'main{padding:10px 12px 18px}',
  'h3{font-size:10.5px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--mu);margin:15px 2px 7px;display:flex;justify-content:space-between;align-items:baseline}',
  'h3 small{font-size:10px;font-weight:700;letter-spacing:0;text-transform:none}',
  '.seg{display:flex;background:#fff;border:1px solid var(--ln);border-radius:12px;overflow:hidden;margin-top:10px}',
  '.seg button{flex:1;border:0;background:none;padding:8px 4px;font:700 12.5px inherit;color:var(--mu);cursor:pointer}.seg button.on{background:var(--uc);color:#fff}',
  '.b{background:#fff;border:1px solid var(--ln);border-radius:14px;padding:10px 11px}',
  /* meta del equipo: tarjeta oscura como «Tu nave» */
  '.meta{background:radial-gradient(120% 140% at 85% 0,#2B1B4F,#0F172A 65%);border-radius:16px;padding:12px;color:#E5E7EB}',
  '.meta .t{display:flex;justify-content:space-between;align-items:baseline;font-weight:800;font-size:12px}.meta .t small{font-weight:600;font-size:10.5px;color:#A5B4FC}',
  '.meta .g{font-size:30px;font-weight:800;line-height:1.1;margin-top:6px;font-variant-numeric:tabular-nums}.meta .g small{font-size:13px;font-weight:600;color:#C7D2FE}',
  '.meta .bar{height:9px;border-radius:99px;background:rgba(255,255,255,.14);overflow:hidden;margin:8px 0 9px}.meta .bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#A78BFA,#F0ABFC)}',
  '.n3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}',
  '.n3 div{border-radius:11px;padding:7px 3px;text-align:center;font-size:9.5px;font-weight:600;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:#C7D2FE}',
  '.n3 b{display:block;font-size:16px;font-weight:800;color:#fff;margin-top:1px;font-variant-numeric:tabular-nums}.n3 .ok b{color:#86EFAC}.n3 .bad b{color:#FCA5A5}',
  '.meta .p{margin-top:9px;font-size:12px;font-weight:700;color:#FDE68A}',
  /* 3 indicadores */
  '.k3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}',
  '.k3>div{background:#fff;border:1px solid var(--ln);border-radius:12px;padding:8px 5px 7px;text-align:center}',
  '.k3 .l{font-size:9px;font-weight:800;color:var(--mu);text-transform:uppercase;letter-spacing:.03em}',
  '.k3 b{display:block;font-size:18px;font-weight:800;color:var(--uc);margin-top:2px;font-variant-numeric:tabular-nums}',
  '.k3 i{display:block;height:5px;border-radius:9px;background:#EDE9FE;overflow:hidden;margin:5px 4px 4px}.k3 i u{display:block;height:100%;border-radius:9px;background:var(--uc)}',
  '.k3 small{display:block;font-size:9.5px;color:var(--mu)}',
  /* semana */
  '.sem{display:grid;grid-template-columns:1fr auto;align-items:center;gap:8px}',
  '.sem .v{font-size:22px;font-weight:800;font-variant-numeric:tabular-nums}.sem .v small{font-size:11px;font-weight:600;color:var(--mu)}',
  '.pill{font-size:11px;font-weight:800;border-radius:99px;padding:4px 9px;white-space:nowrap}.pill.ok{background:#DCFCE7;color:#166534}.pill.bad{background:#FEE2E2;color:#991B1B}.pill.eq{background:#F3F4F6;color:#374151}',
  /* filas */
  '.r{display:grid;grid-template-columns:1fr auto;gap:2px 8px;padding:6px 0;border-bottom:1px solid #F1EEF7;align-items:center;font-size:12.5px}.r:last-child{border-bottom:0}',
  '.r b{font-weight:800;font-variant-numeric:tabular-nums}.r b small{font-weight:400;color:var(--mu);font-size:10.5px}',
  '.r i{grid-column:1/-1;height:5px;border-radius:9px;background:#EEE;overflow:hidden}.r i u{display:block;height:100%;border-radius:9px;background:#C4B5FD}',
  '.r .cnt{min-width:24px;text-align:center;border-radius:99px;background:#FEE2E2;color:#991B1B;padding:2px 7px;font-size:12px}',
  '.bien{display:flex;align-items:center;gap:8px;font-weight:700;color:#166534;background:#DCFCE7;border-radius:12px;padding:9px 11px}',
  '.s{font-size:11px;color:var(--mu);margin-top:6px}',
  'details{background:#fff;border:1px solid var(--ln);border-radius:14px;padding:9px 11px;margin-top:12px}details summary{cursor:pointer;font-weight:700;font-size:12.5px;color:var(--uc)}details[open] summary{margin-bottom:6px}',
  'details h4{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--mu);margin:9px 0 2px}',
  'button.act{display:block;width:100%;margin-top:12px;padding:10px;border:1px solid var(--ln);border-radius:12px;background:#fff;color:var(--uc);font:700 13px inherit;cursor:pointer}'
  ].join('\n'); document.head.appendChild(st);
  document.body.innerHTML='<header><b id="hola">Cargando…</b><span id="sub">Soy Conti, tu asistente.</span>'+
    '<img alt="Conti" src="https://chriscgodistancianacional.github.io/Proceso-de-Gesti-n/mascota/v3/saludo.webp"></header>'+
    '<main><div class="seg" id="seg"></div><div id="cuerpo"></div><button class="act" onclick="cargar()">Actualizar</button></main>';

  var D=null, yo='';
  function esc(s){return String(s==null?'':s).replace(/[<>&"]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]})}
  function num(s){var n=parseFloat(String(s==null?'':s).replace(/\.(?=\d{3}\b)/g,'').replace(',','.').replace(/[^\d.\-]/g,''));return isNaN(n)?null:n}
  function val(L,re){for(var i=0;i<L.length;i++)if(re.test(L[i][0]))return L[i];return null}
  function corto(s){return String(s).replace(/\s*\(.*?\)/g,'').replace(/^Post\.\s*/i,'').replace(/^Postulantes\s+/i,'').replace(/^Ingresantes\s+/i,'').replace(/^Matr[ií]culas?\s+/i,'').replace(/^Matriculad[oa]s?\s+/i,'').replace(/^Compromisos\s+/i,'').replace(/^./,function(c){return c.toUpperCase()})}
  function pinta(){
    var P=D.personas.filter(function(p){return p.yo===yo})[0]||D.personas[0], O=D.personas.filter(function(p){return p!==P})[0]||P; yo=P.yo;
    try{localStorage.setItem('conti_div_yo',yo)}catch(e){}
    document.getElementById('seg').innerHTML=D.personas.map(function(p){return '<button class="'+(p===P?'on':'')+'" onclick="contiSel(\''+p.yo+'\')">'+esc(p.yo)+'</button>'}).join('');
    var h=new Date().getHours(); document.getElementById('hola').textContent=(h<12?'¡Buenos días':h<19?'¡Vamos':'¡Buen cierre')+', '+P.yo+'!';
    document.getElementById('sub').textContent=D.nombre+' · '+D.hora;
    var o='';
    /* 1 · meta conjunta */
    var meta=val(P.equipo,/meta total/i), av=val(P.equipo,/avance q/i), pc=val(P.equipo,/avance %/i), fal=val(P.equipo,/faltan/i);
    var rm=val(P.ritmo,/ritmo del mes/i), nec=val(P.ritmo,/necesario/i), dias=val(P.ritmo,/d[ií]as h[aá]biles/i), msg=val(P.ritmo,/^⚡|juntas:|juntos:/i);
    var pct=pc?num(pc[1]):0, vr=rm?num(rm[1]):null, vn=nec?num(nec[1]):null, okR=vr!=null&&vn!=null&&vr>=vn;
    o+='<h3>Meta del equipo</h3><div class="meta"><div class="t"><span>'+esc(D.juntos)+' vamos</span><small>'+(dias?esc(dias[1])+' días hábiles':'')+'</small></div>'+
       '<div class="g">'+esc(av?av[1]:'–')+' <small>de '+esc(meta?meta[1]:'–')+' · '+esc(pc?pc[1].replace(/(,\d)\d%/,'$1%'):'')+'</small></div>'+
       '<div class="bar"><i style="width:'+Math.max(2,Math.min(100,pct||0))+'%"></i></div>'+
       '<div class="n3"><div>Faltan<b>'+esc(fal?fal[1]:'–')+'</b></div><div class="'+(okR?'ok':'bad')+'">Ritmo por día<b>'+esc(rm?rm[1]:'–')+'</b></div><div>Necesario<b>'+esc(nec?nec[1]:'–')+'</b></div></div>'+
       (msg?'<div class="p">'+esc(msg[0].replace(/^[^A-Za-zÁÉÍÓÚ+]+/,''))+'</div>':'')+'</div>';
    /* 2 · los 3 indicadores propios */
    var ap=P.juntos[0], conv=val(P.juntos,/conversi/i), cum=val(P.juntos,/cumplimiento/i);
    var a1=ap?num(ap[1]):null, a2=ap?num(ap[2]):null, tot=(a1||0)+(a2||0), sh=tot?Math.round(100*a1/tot):0;
    var tile=function(l,v,w,s){return '<div><div class="l">'+l+'</div><b>'+esc(v||'–')+'</b><i><u style="width:'+Math.max(3,Math.min(100,w||0))+'%"></u></i><small>'+esc(s)+'</small></div>'};
    o+='<h3>Tu aporte</h3><div class="k3">'+
       tile('Aporte',ap?ap[1]:'',sh,tot?'de '+tot+' del equipo':'')+
       tile('Conversión',conv?conv[1]:'',conv?num(conv[1]):0,conv?O.yo+' '+conv[2]:'')+
       tile('Cumplimiento',cum?cum[1]:'',cum?num(cum[1]):0,cum?O.yo+' '+cum[2]:'')+'</div>';
    /* 3 · esta semana contra la pasada */
    var s1=val(P.juntos,/esta semana/i), s0=val(P.juntos,/semana pasada/i);
    if(s1){ var n1=num(s1[1]), n0=s0?num(s0[1]):null, d=n0!=null&&n1!=null?n1-n0:null;
      o+='<h3>Esta semana</h3><div class="b sem"><div><div class="v">'+esc(s1[1])+' <small>'+esc(s1[0].split(' ')[0].toLowerCase())+'</small></div>'+
         '<div class="s" style="margin-top:1px">'+(n0!=null?'Semana pasada: '+esc(s0[1]):'')+'</div></div>'+
         (d==null?'':'<span class="pill '+(d>0?'ok':d<0?'bad':'eq')+'">'+(d>0?'▲ +'+d:d<0?'▼ '+d:'= igual')+'</span>')+'</div>'; }
    /* 4 · por ordenar: solo lo pendiente */
    var pend=P.alertas.filter(function(x){return x[1]&&x[1]!=='✅'}), bien=P.alertas.length-pend.length;
    o+='<h3>Por ordenar'+(pend.length?' <small style="color:var(--mal)">'+pend.length+' pendiente'+(pend.length===1?'':'s')+'</small>':'')+'</h3>';
    o+=pend.length?'<div class="b">'+pend.map(function(x){return '<div class="r"><span>'+esc(x[0])+'</span><b class="cnt">'+esc(x[1])+'</b></div>'}).join('')+'</div>'+(bien?'<div class="s">'+bien+' revisiones más en orden.</div>':'')
                  :'<div class="bien"><span>✅</span><span>Todo en orden en tu Drive.</span></div>';
    /* 5 · funnel con barras */
    var F=P.funnel, mx=Math.max.apply(null,F.map(function(x){return num(x[1])||0}))||1;
    if(F.length)o+='<h3>Mi funnel</h3><div class="b">'+F.map(function(x){var n=num(x[1])||0, p=/%/.test(x[2])?x[2]:'', w=p?num(p):Math.round(100*n/mx);
      return '<div class="r"><span>'+esc(x[0])+(/[⚠❌]/.test(x[2])?' '+esc(x[2]):'')+'</span><b>'+esc(x[1])+(p?' <small>'+esc(p)+'</small>':'')+'</b><i><u style="width:'+Math.max(2,Math.min(100,w||0))+'%"></u></i></div>'}).join('')+'</div>';
    /* 6 · lo demás, plegado */
    var res=P.reserva.filter(function(x){return !/c[aá]lculo al/i.test(x[0])}), usados=[rm,nec,dias,msg], rit=P.ritmo.filter(function(x){return usados.indexOf(x)<0});
    var jr=P.juntos.filter(function(x){return [ap,conv,cum,s1,s0].indexOf(x)<0});
    var fila=function(x){return '<div class="r"><span>'+esc(x[0])+'</span><b>'+esc(x[1])+'</b></div>'};
    if(res.length||rit.length||jr.length)o+='<details><summary>Ver más datos</summary>'+
      (jr.length?'<h4>Del mes</h4>'+jr.map(fila).join(''):'')+(rit.length?'<h4>Ritmo</h4>'+rit.map(fila).join(''):'')+(res.length?'<h4>Otro equipo · reserva</h4>'+res.map(fila).join(''):'')+'</details>';
    document.getElementById('cuerpo').innerHTML=o;
  }
  function recibe(d){D=d; try{yo=d.activa||localStorage.getItem('conti_div_yo')||''}catch(e){yo=d.activa||''} if(!d.personas||!d.personas.length){document.getElementById('hola').textContent='No encontré las pestañas de la división';return} pinta()}
  function cargar(){document.getElementById('hola').textContent='Revisando tus datos…';
    google.script.run.withSuccessHandler(recibe).withFailureHandler(function(e){document.getElementById('hola').textContent='No pude leer tus datos: '+e.message}).CONTI_divDatos();}
  window.cargar=cargar; window.contiSel=function(n){yo=n;pinta()};
  cargar();
})();

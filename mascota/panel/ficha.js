/* 🐯 Conti · ficha rápida del panel del Sheet (se carga desde GitHub: cambiarla no requiere tocar Apps Script) */
(function(){
  var st=document.createElement('style'); st.textContent="  /* ficha rápida en el panel (13/12) */\n  .fx-pos{display:grid;grid-template-columns:1fr 1fr;gap:8px}\n  .fx-b{background:#fff;border:1px solid var(--ln);border-radius:14px;padding:9px 11px}\n  .fx-b .l{font:700 10px Inter,Arial;letter-spacing:.05em;text-transform:uppercase;color:var(--mu)}\n  .fx-b .v{font:800 22px Inter,Arial;margin-top:1px;font-variant-numeric:tabular-nums}.fx-b .v small{font:600 12px Inter,Arial;color:var(--mu)}\n  .fx-b .s{font-size:11px;color:var(--mu);margin-top:2px}\n  .fx-mat{grid-column:1/-1}.fx-bar{height:9px;border-radius:99px;background:#EDE9FE;overflow:hidden;margin-top:6px}.fx-bar i{display:block;height:100%;border-radius:99px;background:var(--uc)}\n  .fx-nave{background:radial-gradient(120% 140% at 85% 0,#2B1B4F,#0F172A 65%);border-radius:16px;padding:11px;color:#E5E7EB}\n  .fx-nave .t{display:flex;justify-content:space-between;align-items:baseline;font:800 12px Inter,Arial}.fx-nave .t small{font:600 10.5px Inter,Arial;color:#A5B4FC}\n  .fx-n3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}\n  .fx-n3 div{border-radius:11px;padding:7px 4px;text-align:center;font:600 10px Inter,Arial;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14)}\n  .fx-n3 div.ok,.fx-n3 div.warn,.fx-n3 div.bad{color:#E5E7EB;background:rgba(255,255,255,.08)}\n  .fx-n3 b{display:block;font:800 16px Inter,Arial;margin:1px 0;font-variant-numeric:tabular-nums}.fx-n3 small{font-size:9.5px;color:#C7D2FE}\n  .fx-n3 .ok b{color:#86EFAC}.fx-n3 .warn b{color:#FCD34D}.fx-n3 .bad b{color:#FCA5A5}\n  .fx-semw{margin-top:8px}.fx-nave .p{margin-top:8px;font-size:11.5px;color:#DDD6FE}\n  .fx-row{display:grid;grid-template-columns:1fr auto 18px;gap:6px;align-items:center;padding:6px 0;border-bottom:1px solid #F1EEF7;font-size:12.5px}\n  .fx-row:last-child{border-bottom:0}.fx-row b{font-weight:600}.fx-row .n{font:800 12.5px Inter,Arial;font-variant-numeric:tabular-nums;text-align:right}.fx-row .n small{font:400 10.5px Inter,Arial;color:var(--mu)}\n  .fx-row .bar{grid-column:1/-1;height:5px;border-radius:9px;background:#EEE;overflow:hidden;margin-top:-2px}.fx-row .bar i{display:block;height:100%;border-radius:9px}\n  .fx-i{display:inline-block!important;border:0!important;background:#EDE9FE;color:#5B2A86;width:16px!important;min-width:0;height:16px;margin:0 0 0 4px!important;box-shadow:none;border-radius:50%;font:800 10px/16px Georgia,serif;font-style:italic;padding:0!important;cursor:pointer;vertical-align:1px}.fx-i:hover{background:#5B2A86;color:#fff}\n  .fx-x{grid-column:1/-1;background:#F3E8FF;color:#3B1A5A;border-radius:9px;padding:7px 9px;font-size:11.5px;line-height:1.4;margin:2px 0 4px}.fx-x[hidden]{display:none}\n  .fx-foco{background:#fff;border:1px solid var(--ln);border-radius:14px;padding:9px 11px;margin-bottom:7px}\n  .fx-foco .h{display:flex;gap:8px;align-items:flex-start;font:700 12.5px/1.3 Inter,Arial}.fx-foco .h span{flex:none;width:19px;height:19px;border-radius:50%;background:var(--uc);color:#fff;font:800 11px/19px Inter,Arial;text-align:center}\n  .fx-foco em{display:block;font-style:normal;font-size:11px;color:var(--mu);margin:3px 0 0 27px}\n  .fx-foco .q{margin:6px 0 0 27px;font-size:11.5px;line-height:1.4;color:#4B4560;background:#F6F5FA;border-radius:9px;padding:6px 8px}\n  details.fx-av{background:#fff;border:1px solid var(--ln);border-radius:14px;padding:9px 11px;margin-top:12px}\n  details.fx-av summary{cursor:pointer;font:700 12.5px Inter,Arial;color:var(--uc)}details.fx-av[open] summary{margin-bottom:9px}\n  .fx-g{display:grid;grid-template-columns:1fr auto;gap:2px 8px;align-items:center;font-size:12px;padding:4px 0}.fx-g b{font:800 12.5px Inter,Arial;font-variant-numeric:tabular-nums}.fx-g i{grid-column:1/-1;height:6px;border-radius:9px;background:#EEE;overflow:hidden}.fx-g u{display:block;height:100%;border-radius:9px;background:#C4B5FD}.fx-g.yo span{font-weight:800;color:var(--uc)}.fx-g.yo u{background:var(--uc)}\n"; document.head.appendChild(st);
  function esc(s){return String(s==null?'':s).replace(/[<>&"]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]})}
  /* Ficha rápida: lee la ficha publicada del asesor y muestra lo esencial (puesto, matrículas, nave, gestión y foco) */
  function tx(e){return e?e.textContent.replace(/\s+/g,' ').trim():''}
  /* matrículas del mes por asesor, del CRM (juego/mes.json); null si no hay lectura del mes: se usa la ficha */
  function matCRM(G){ return fetch(G+'juego/mes.json?t='+Date.now()).then(function(x){return x.json()}).then(function(j){ var h=new Date(), m=h.getFullYear()+'-'+('0'+(h.getMonth()+1)).slice(-2); return j.mat&&j.mat.a&&j.mat.mes===m?j.mat.a:null }).catch(function(){return null}) }
  function fichaNueva(r){
    var f=r.ficha, box=document.getElementById('fichaX'); if(!f||!f.slug){box.innerHTML='';return}
    var G='https://chriscgodistancianacional.github.io/Proceso-de-Gesti-n/';
    Promise.all([fetch(G+'fichas/'+f.slug+'.html?t='+Date.now()).then(function(x){if(!x.ok)throw 0;return x.text()}),fetch(G+'sim/datos.json?t='+Date.now()).then(function(x){return x.json()}).catch(function(){return {}}),matCRM(G)]).then(function(rr){
      var h=rr[0], META=+rr[1].meta||0;
      var d=new DOMParser().parseFromString(h,'text/html'), q=function(s){return d.querySelector(s)}, qa=function(s){return [].slice.call(d.querySelectorAll(s))};
      var rk=q('.v2bdg>div:first-child'), nv=q('.v2bdg .v2nv'), T={};
      qa('.v2k .v2t').forEach(function(t){var l=tx(t.querySelector('span')), b=t.querySelector('b'), c=b&&b.querySelector('.chip'); if(c)c.remove(); var sm=t.querySelectorAll(':scope>small'); T[l.replace(/^[^A-Za-zÁÉÍÓÚ]+/,'')]={v:tx(b),s:tx(sm[sm.length-1])}});
      var R={}; qa('.v2a').forEach(function(a){var k=tx(a.querySelector('.fak')), b=a.querySelector(':scope>b'), lv=a.querySelector('.v2lv'), em=a.querySelector('em.fx-sem'), bar=a.querySelector('.cb span');
        if(!k||!lv)return; R[k]={n:b&&b.firstChild?b.firstChild.textContent.trim():k, v:tx(lv.querySelector('b')), m:tx(lv.querySelector('small')), e:em?(em.className.match(/ok|warn|bad/)||['warn'])[0]:'warn', w:bar?parseFloat(bar.style.width)||0:0}});
      var mat=T['Matrículas'], cal=T['Calidad de llamada'], cie=T['PRE → MAT'], out='';
      if(!rk&&!mat){box.innerHTML='';return}
      var pm=mat?mat.v.match(/([\d.]+)\s*\/\s*([\d.]+)/):null, mMeta=pm?(META||+pm[2]):0, pct=pm?Math.min(100,Math.round(100*pm[1]/Math.max(1,mMeta))):0, pry=mat?(mat.s.match(/proyecci[oó]n\s*([\d.]+)/i)||[])[1]:'';
      /* 31/12 (Christopher): las matrículas oficiales son las del CRM por usuario de preinscripción */
      if(pm&&rr[2]){ var mc=rr[2][f.slug]||0; if(pry)pry=String(Math.max(mc,+pry+mc-(+pm[1]))); pm[1]=String(mc); pct=Math.min(100,Math.round(100*mc/Math.max(1,mMeta))); }
      /* 15/12 10:20 (Christopher): la etiqueta de arriba («HYO · Actualizado …») muestra la hora del CORTE de los datos, no la hora en que se abrió el panel. Las fichas se publican tras cada Avance (07:58 · 10:58 · 13:58 · 16:58 · 19:58). */
      try{ var hE=document.getElementById('hora'), ct=String(rr[1].corte||''), hy=new Date(), dd=('0'+hy.getDate()).slice(-2)+'/'+('0'+(hy.getMonth()+1)).slice(-2);
        if(hE&&ct){ var sd=(hE.textContent.split(' · ')[0]||'').trim(); hE.textContent=(sd&&!/Actualizado/.test(sd)?sd+' · ':'')+'Actualizado '+(ct.slice(0,5)===dd?ct.slice(6):ct); hE.title='Hora del último corte de datos (se actualiza en cada Avance)'; } }catch(e){}
      out+='<h3>Tu posición</h3><div class="fx-pos">'+
        '<div class="fx-b"><div class="l">Ranking</div><div class="v">'+esc(tx(rk&&rk.querySelector('b')))+' <small>'+esc(tx(rk&&rk.querySelector('small')))+'</small></div></div>'+
        '<div class="fx-b"><div class="l">Nivel</div><div class="v">'+esc(tx(nv&&nv.querySelector('b')))+' <small>'+esc(tx(nv&&nv.querySelector('small')))+'</small></div></div>'+
        (mat?'<div class="fx-b fx-mat"><div class="l">🎓 Matrículas del mes</div><div class="v">'+(pm?esc(pm[1])+' / '+mMeta:esc(mat.v))+'</div><div class="fx-bar"><i style="width:'+pct+'%;background:'+(pct>=100?'var(--ok)':'var(--uc)')+'"></i></div><div class="s">'+(pm?pct+'% de tu meta'+(pry?' · proyección '+esc(pry):''):esc(mat.s))+'</div></div>':'')+'</div>';
      var N=[['VOL','Llamadas'],['DIS','Time out'],['FDC','Fuera de cola']].filter(function(x){return R[x[0]]});
      if(N.length){ out+='<h3>Tu nave</h3><div class="fx-nave"><div class="t"><span>🚀 Indicadores clave</span><small id="fxSem"></small></div><div class="fx-n3">'+
        N.map(function(x){var o=R[x[0]];return '<div class="'+o.e+'">'+x[1]+'<b>'+esc(o.v)+'</b><small>meta '+esc(o.m.replace(/^\/\s*/,''))+'</small></div>'}).join('')+'</div><div class="p" id="fxPuesto">'+N.filter(function(x){return R[x[0]].e==='ok'}).length+' de '+N.length+' en verde.</div></div>'; }
      /* 14/12 20:30: 📅 Tu semana (PRE · POS · MAT) bajo la nave, mismo estilo; color vs semana pasada */
      var sw=r.semana; if(sw){ var c3=function(l,a,b){var e=a>=b&&a>0?'ok':a>0?'warn':'bad';return '<div class="'+e+'">'+l+'<b>'+a+'</b><small>pasada '+b+'</small></div>'};
        out+='<div class="fx-nave fx-semw"><div class="t"><span>📅 Tu semana</span><small>lunes a hoy · '+esc(sw.hora||'')+'</small></div><div class="fx-n3">'+c3('PRE',sw.pre,sw.ppre)+c3('POS',sw.pos,sw.ppos)+c3('MAT',sw.mat,sw.pmat)+'</div><div class="p">Semana pasada: '+sw.ppre+' PRE · '+sw.ppos+' POS · '+sw.pmat+' MAT</div></div>'; }
      var Gs=['PRG','FRE','RIT','CIE','CHT'].filter(function(k){return R[k]}), col={ok:'#16A34A',warn:'#D97706',bad:'#DC2626'}, ico={ok:'✅',warn:'⚠️',bad:'❌'};
      var INFO={PRG:'De cada 100 llamadas, cuántas terminan como útiles o con cita programada. Sube si cierras cada llamada con día y hora.',
        FRE:'Qué parte de tus llamadas va a clientes que llegaron ayer y hoy. El cliente nuevo contesta más: llámalo primero.',
        RIT:'Tus preinscritos por día en los últimos 14 días. Te dice si tu paso alcanza para la meta del mes.',
        CIE:'De tus preinscritos, cuántos ya se matricularon. Sube con seguimiento a tus postulantes e ingresantes.',
        CHT:'De los chats que atendiste, cuántos terminaron en preinscripción. Sube si respondes rápido y pasas a llamada.',
        CAL:'Nota promedio de tus llamadas auditadas por Calidad. La meta es 80 %: sigue la estructura de atención en cada llamada.'};
      var fila=function(k,n,v,m,e,w){return '<div class="fx-row"><b>'+esc(n)+' <button class="fx-i" data-i="'+k+'" aria-label="Qué significa '+esc(n)+'">i</button></b><span class="n">'+esc(v)+(m?' <small>'+esc(m)+'</small>':'')+'</span><span>'+ico[e]+'</span><span class="bar"><i style="width:'+Math.max(4,Math.min(100,w))+'%;background:'+col[e]+'"></i></span><span class="fx-x" id="fxx-'+k+'" hidden>'+esc(INFO[k]||'')+'</span></div>'};
      var nCal=cal?parseFloat(cal.v):NaN, eCal=nCal>=80?'ok':nCal>=64?'warn':'bad';
      if(Gs.length||cal){ var tot=Gs.length+(cal&&!isNaN(nCal)?1:0);
        out+='<div id="fxGremio"></div><h3>Cómo gestionas · tus '+tot+' indicadores</h3><div class="fx-b" id="fxInd">'+
        Gs.map(function(k){var o=R[k];return fila(k,o.n,o.v,o.m,o.e,o.w)}).join('')+
        (cal&&!isNaN(nCal)?fila('CAL','Calidad de llamada',cal.v,'/ 80%',eCal,100*nCal/80):'')+
        '<div class="s" style="margin-top:6px">Toca la <b>i</b> para ver qué mide cada uno.</div></div>'; }
      var F=qa('.v3f').slice(0,3);
      if(F.length){ out+='<h3>Tu foco esta semana</h3>'+F.map(function(x,i){return '<div class="fx-foco"><div class="h"><span>'+(i+1)+'</span><b>'+esc(tx(x.querySelector('.v3fh b')))+'</b></div><em>'+esc(tx(x.querySelector('.v3fh em')))+'</em>'+(x.querySelector('li')?'<div class="q">'+esc(tx(x.querySelector('li')))+'</div>':'')+'</div>'}).join(''); }
      out+='<a class="btn" href="'+esc(f.enlace||(G+'?ficha='+f.slug+'#cabina'))+'" target="_blank">🚀 Ver mi ficha completa</a>';
      box.innerHTML=out; document.getElementById('ficha').innerHTML=''; var ind=document.getElementById('fxInd'); if(ind)ind.onclick=function(ev){var t=ev.target; if(!t||!t.getAttribute||!t.getAttribute('data-i'))return; var x=document.getElementById('fxx-'+t.getAttribute('data-i')); if(x)x.hidden=!x.hidden}; gremio(f.slug,META);
      /* puesto de la nave frente al equipo (sin nombres) */
      fetch(G+'juego/semanas.json?t='+Date.now()).then(function(x){return x.json()}).then(function(s){
        var ws=(s.sem||[]).filter(function(w){return w.a&&w.a[f.slug]}), w=ws[ws.length-1]; if(!w)return;
        var pts=function(a){return ['VOL','DIS','FDC'].filter(function(k){return a[k]&&a[k][0]}).length}, yo=pts(w.a[f.slug]), ks=Object.keys(w.a), mejor=ks.filter(function(k){return pts(w.a[k])>yo}).length, imp=ks.filter(function(k){return pts(w.a[k])===3}).length;
        var e1=document.getElementById('fxSem'), e2=document.getElementById('fxPuesto'); if(e1)e1.textContent='semana '+w.id;
        if(e2)e2.textContent=(yo===3?'Nave impecable ✨ · ':yo+' de 3 en verde · ')+'puesto '+(mejor+1)+' de '+ks.length+' naves · '+imp+' impecables en el equipo';
      }).catch(function(){});
    }).catch(function(){ box.innerHTML=''; });
  }

  /* 14/12 20:30: el panel se recarga solo cada 15 min mientras está abierto */
  if(!window.__fxAuto){ window.__fxAuto=setInterval(function(){ try{ if(typeof cargar==='function') cargar(); }catch(e){} }, 15*60*1000); }
  /* el panel del Sheet ya no muestra avisos (van por el escritorio): no se dibujan tarjetas ni fuegos aquí */
  if(window.Conti3){ window.Conti3.card=function(){return ''}; window.Conti3.celebraNuevos=function(){return false}; }
  var GN={A:['🦅','Halcones'],B:['🐺','Lobos'],C:['🦁','Leones'],D:['🐲','Dragones'],E:['🦈','Tiburones']};
  function gremio(slug,META){
    var G='https://chriscgodistancianacional.github.io/Proceso-de-Gesti-n/', box=document.getElementById('fxGremio'); if(!box)return;
    var J=function(u){return fetch(G+u+'?t='+Date.now()).then(function(x){return x.json()})};
    /* matrículas del mes de un asesor: se leen de su ficha publicada (misma cifra que ve en «Matrículas del mes») */
    var matDe=function(s){return fetch(G+'fichas/'+s+'.html?t='+Date.now()).then(function(x){return x.ok?x.text():''}).then(function(h){var m=h.match(/Matr[ií]culas<\/span>\s*<b>\s*([\d.]+)\s*<small>\s*\/\s*([\d.]+)/); return m?{m:+m[1],meta:META||+m[2]}:null}).catch(function(){return null})};
    Promise.all([J('juego/gremios.json'),J('fichas/index.json'),matCRM(G)]).then(function(r){
      var g=r[0].gremios||{}, ref=r[0].ref||{}, nom={}; (r[1].asesores||[]).forEach(function(x){nom[x.s]=x.d});
      var mio=''; Object.keys(g).forEach(function(k){if((g[k]||[]).indexOf(slug)>=0)mio=k});
      if(!mio){box.innerHTML='';return}
      var todos=[]; Object.keys(g).forEach(function(k){(g[k]||[]).forEach(function(s){todos.push([k,s])})});
      return Promise.all(todos.map(function(t){return matDe(t[1])})).then(function(V){
        var D={}; todos.forEach(function(t,i){D[t[1]]=V[i]; if(V[i]&&r[2])V[i].m=r[2][t[1]]||0});
        var pc=function(s){var d=D[s]; return d&&d.meta?100*d.m/d.meta:0};
        var T=Object.keys(g).map(function(k){var ms=(g[k]||[]).filter(function(s){return D[s]}), t=0; ms.forEach(function(s){t+=pc(s)}); return {k:k,x:ms.length?t/ms.length:0}}).sort(function(p,q){return q.x-p.x});
        var pos=T.map(function(t){return t.k}).indexOf(mio)+1, n=GN[mio]||['🛡️','Gremio '+mio];
        var M=(g[mio]||[]).filter(function(s){return D[s]}).map(function(s){return {s:s,n:nom[s]||s.split('-')[0],m:D[s].m,meta:D[s].meta,p:pc(s)}}).sort(function(p,q){return q.p-p.p||q.m-p.m});
        if(!M.length){box.innerHTML='';return}
        var mx=Math.max(100,M[0].p), yo=M.filter(function(m){return m.s===slug})[0], lider=M[0], falta=yo&&lider.s!==slug?(lider.m-yo.m):0;
        box.innerHTML='<h3>Carrera de tu gremio · '+n[0]+' '+n[1]+'</h3><div class="fx-b"><div class="s" style="margin:0 0 6px">Avance del mes: matrículas contra la meta</div>'+
          M.map(function(m,i){var soy=m.s===slug, esRef=ref[mio]===m.s; return '<div class="fx-g'+(soy?' yo':'')+'"><span>'+(i+1)+'. '+esc(m.n)+(soy?' · tú':'')+(esRef?' ⭐':'')+'</span><b>'+Math.round(m.p)+'% <small style="font:400 10.5px Inter,Arial;color:var(--mu)">'+m.m+' de '+m.meta+'</small></b><i><u style="width:'+Math.max(3,Math.round(100*m.p/mx))+'%"></u></i></div>'}).join('')+
          '<div class="s" style="margin-top:7px">'+(falta>0?'Estás a <b>'+falta+'</b> matrícula'+(falta===1?'':'s')+' de '+esc(lider.n)+'. ':(yo&&lider.s===slug?'Vas primero en tu gremio. ':(yo?'Vas igualado con el primero. ':'')))+'Tu gremio va <b>'+pos+'.º de '+T.length+'</b> (avance promedio '+Math.round(T[pos-1].x)+'%).</div></div>';
      });
    }).catch(function(){box.innerHTML=''});
  }
  var listo=false;
  function preparar(){
    if(listo)return; var li=document.getElementById('lista'), fi=document.getElementById('ficha'); if(!li||!fi)return; listo=true;
    var h=li.previousElementSibling; if(h&&h.tagName==='H3')h.remove();
    var fx=document.createElement('div'); fx.id='fichaX'; fi.parentNode.insertBefore(fx,fi);
    li.style.display='none';
  }
  window.fichaPanel=function(r,m){
    preparar(); var li=document.getElementById('lista'); if(li)li.innerHTML='';
    fichaNueva(r);
  };
})();

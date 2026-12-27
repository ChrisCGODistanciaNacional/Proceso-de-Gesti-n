#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_fichas.py — Ficha de evaluación de cada asesor para el Mapa de Procesos (GitHub Pages).

Toma la "vista compartida" que el Tablero DIV-PRE guarda en su base de datos cada vez que el
supervisor lo abre (colección `snap`/`snapparts`, ya sin datos personales de clientes) y arma
una página independiente por asesor con el MISMO HTML y el MISMO CSS del tablero, de modo que
la ficha se vea en el Mapa tal cual se ve en el tablero.

Entradas (las deja la tarea programada en sync/inputs/):
  sync/inputs/snap/meta.json              ← ArtifactData get  snap/meta   (out_dir=sync/inputs)
  sync/inputs/snapparts/ase2-<i>.json     ← ArtifactData list snapparts   (out_dir=sync/inputs)
  sync/inputs/tablero/index.html          ← Artifact read   path=index.html (out_dir=sync/inputs/tablero)
                                            (opcional: si falta, se conserva fichas/ficha.css)
Salidas (se publican en el repo):
  fichas/ficha.css          CSS del tablero + ajustes para la ficha sola
  fichas/<slug>.html        una página por asesor
  fichas/index.json         versión (savedAt del corte), corte y lista de asesores

Uso:  python3 sync/build_fichas.py            (desde la raíz del repo)
Sale con código 0 si generó o si no hubo cambios; imprime "fichas: ACTUALIZADO" o "fichas: SIN CAMBIOS".
"""
import hashlib
import json
import os
import re
import sys
import unicodedata
from datetime import datetime, timezone, timedelta

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INP = os.path.join(ROOT, 'sync', 'inputs')
OUT = os.path.join(ROOT, 'fichas')
META_PATH = os.path.join(INP, 'snap', 'meta.json')
PARTS_DIR = os.path.join(INP, 'snapparts')
TABLERO_PATHS = [os.path.join(INP, 'tablero', 'index.html'), os.path.join(INP, 'tablero.html')]
LIMA = timezone(timedelta(hours=-5))


def read_json(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def doc_data(obj):
    """ArtifactData guarda {id,data,version,...}; también acepto el documento pelado."""
    if isinstance(obj, dict) and 'data' in obj and isinstance(obj['data'], dict):
        return obj['data']
    return obj


def slug(name):
    s = unicodedata.normalize('NFKD', name).encode('ascii', 'ignore').decode('ascii')
    s = re.sub(r'[^A-Za-z0-9]+', '-', s).strip('-').lower()
    return s or 'asesor'


def remove_elements(html, open_re):
    """Quita cada elemento cuya etiqueta de apertura cumple open_re (regex), con todo su contenido."""
    out = html
    pat = re.compile(open_re)
    while True:
        m = pat.search(out)
        if not m:
            return out
        start = m.start()
        tag = re.match(r'<([A-Za-z][A-Za-z0-9]*)', out[start:]).group(1)
        tok = re.compile(r'<(/?)(' + re.escape(tag) + r')(?=[\s>/])', re.I)
        depth = 0
        end = None
        for mm in tok.finditer(out, start):
            if mm.group(1):
                depth -= 1
            else:
                # etiqueta autocerrada <tag .../> no cuenta
                close = out.find('>', mm.start())
                if close > 0 and out[close - 1] == '/':
                    continue
                depth += 1
            if depth == 0:
                end = out.find('>', mm.start()) + 1
                break
        if end is None:
            # sin cierre: quito solo la apertura para no ciclar
            end = out.find('>', start) + 1
        out = out[:start] + out[end:]


def extract_style(tablero_html):
    """El <style> propio del tablero (el que define --bg); el archivo publicado trae antes un reset chico."""
    for m in re.finditer(r'<style>', tablero_html):
        i = m.end()
        j = tablero_html.find('</style>', i)
        if j < 0:
            break
        chunk = tablero_html[i:j]
        if '--bg:#ffffff' in chunk[:600] or '--bg:' in chunk[:400]:
            return chunk
    raise SystemExit('No encontré el <style> del tablero en el archivo de entrada')


EXTRA_CSS = r"""
/* ===== Ajustes para la ficha sola (fuera del tablero) ===== */
html,body{min-height:0}
body.ficha-solo{padding:0;margin:0;display:block}
body.ficha-solo main{max-width:1180px;margin:0 auto;padding:12px 12px 20px}
body.ficha-solo .view{display:block}
body.ficha-solo .ase-card2[hidden]{display:block}
body.ficha-solo .blk{margin-bottom:0}
body.ficha-solo .fb,body.ficha-solo .ctrl,body.ficha-solo [data-send],body.ficha-solo [data-cal],body.ficha-solo [data-drive],body.ficha-solo details.ckf,body.ficha-solo .nosnap,body.ficha-solo .mvb,body.ficha-solo .kord{display:none!important}
body.ficha-solo.en-marco main{padding:0 0 6px}
body.ficha-solo.en-marco .blk{border-radius:14px}
/* Barra propia cuando la ficha se abre en su propia pestaña */
.fx-bar{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;background:var(--surface);border-bottom:1px solid var(--line);font-size:13px}
.fx-bar b{font-size:14px;color:var(--ink)}
.fx-bar .mut{color:var(--muted)}
.fx-bar .sp{flex:1}
.fx-bar a,.fx-bar button{font:inherit;font-weight:600;font-size:12.5px;border:1px solid var(--line);background:var(--bg);color:var(--ink);border-radius:999px;padding:6px 12px;cursor:pointer;text-decoration:none;white-space:nowrap}
.fx-bar a:hover,.fx-bar button:hover{border-color:var(--ink)}
body.en-marco .fx-bar{display:none}
@media (max-width:640px){body.ficha-solo main{padding:8px 6px 16px}.fx-bar{padding:8px 10px;gap:6px}}
/* Semáforo de Gestión comercial */
body.ficha-solo .v2lv>em.fx-sem{min-width:30px;font-size:1rem;line-height:1;text-align:right;cursor:help}
body.ficha-solo .v2fl span.fx-add i{color:var(--ok)}
body.ficha-solo .fx-fuente{display:block;margin-top:4px;font-size:.7rem;color:var(--muted)}
/* Celular: cada indicador en 2 líneas (nombre + valor arriba, barra completa abajo) para que la barra no tape
   los números, y la leyenda de siglas con el texto completo (sin "…") */
@media (max-width:560px){
  body.ficha-solo .v2a.v2m{grid-template-columns:34px minmax(0,1fr) auto;grid-template-areas:"k n v" "b b b";row-gap:4px;column-gap:6px;padding:4px 0 6px;border-bottom:1px solid var(--line)}
  body.ficha-solo .v2a.v2m:last-child{border-bottom:0}
  body.ficha-solo .v2a.v2m>.fak{grid-area:k}
  body.ficha-solo .v2a.v2m>b:nth-child(2){grid-area:n;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  body.ficha-solo .v2a.v2m>.cb{grid-area:b;height:7px}
  body.ficha-solo .v2a.v2m>.v2lv{grid-area:v;justify-content:flex-end}
  body.ficha-solo .v2att{gap:2px}
  body.ficha-solo .v2gl>div{white-space:normal;overflow:visible;text-overflow:clip;display:grid;grid-template-columns:34px minmax(0,1fr);gap:6px;padding:2px 0}
  body.ficha-solo .v2gl{font-size:.74rem;line-height:1.35}
  body.ficha-solo .v2gl small{font-size:.74rem}
}
/* Responsive v2 (12/12/2026): nada se corta en celular/tablet */
body.ficha-solo .c3cal{grid-template-columns:repeat(7,minmax(0,1fr))}
body.ficha-solo .c3d,body.ficha-solo .c3free,body.ficha-solo .v3tv,body.ficha-solo .v3cw,body.ficha-solo .v3c{min-width:0}
body.ficha-solo .v3sem{grid-template-columns:minmax(0,1fr) minmax(0,1.2fr)}
body.ficha-solo .v3cw{overflow-x:auto;-webkit-overflow-scrolling:touch}
body.ficha-solo .c3meta2{flex-wrap:wrap;justify-content:center;row-gap:3px}
body.ficha-solo img,body.ficha-solo svg,body.ficha-solo canvas{max-width:100%}
@media (max-width:900px){body.ficha-solo .v3sem{grid-template-columns:minmax(0,1fr);gap:16px}}
@media (max-width:520px){
  body.ficha-solo .v3g.g12>.v3c>.c3cal{gap:3px}
  body.ficha-solo .v3g.g12>.v3c>.c3cal .c3d{padding:3px 2px;border-radius:6px}
  body.ficha-solo .v3g.g12>.v3c>.c3cal .c3d b{font-size:.6rem;padding:1px 2px}
  body.ficha-solo .v3g.g12>.v3c>.c3cal .c3d small{font-size:.56rem}
  body.ficha-solo .c3meta2>span{width:100%;text-align:center;margin:0}
  body.ficha-solo .c3meta2>div{padding:2px 6px}
  body.ficha-solo .v3tvg{grid-template-columns:72px minmax(0,1fr) 24px}
  body.ficha-solo .v3tvh{flex-wrap:wrap;gap:2px 8px}
  body.ficha-solo .v3tab{font-size:.78rem}
  body.ficha-solo .v3tab th{font-size:.6rem;letter-spacing:.02em}
  body.ficha-solo .v3tvg{font-size:.7rem}
}
@media (max-width:560px){
  body.ficha-solo .v3fh{flex-wrap:wrap;row-gap:4px}
  body.ficha-solo .v3fh b{flex:1 1 calc(100% - 34px);min-width:0}
  body.ficha-solo .v3fh em{flex:1 1 100%;text-align:left;padding-left:34px}
  body.ficha-solo .v3c.v3wide:has(>svg[viewBox="0 0 720 334"]){overflow-x:auto;-webkit-overflow-scrolling:touch}
  body.ficha-solo .v3c.v3wide>svg[viewBox="0 0 720 334"]{min-width:540px;height:auto}
}
"""

# El script de la ficha: alto para el marco, tema, cajas del plan, copiar como imagen.
FICHA_JS = r"""
(function(){
  'use strict';
  var $=function(s,r){return (r||document).querySelector(s);};
  var enMarco=false; try{ enMarco=window.self!==window.top; }catch(e){ enMarco=true; }
  if(enMarco) document.body.classList.add('en-marco');
  var INFO=window.__FICHA||{};
  function temaGuardado(){ try{ return localStorage.getItem('cgo_ficha_tema'); }catch(e){ return null; } }
  function aplicarTema(t,guardar){ t=(t==='light'||t==='claro')?'light':'dark'; document.documentElement.setAttribute('data-theme',t);
    if(guardar){ try{ localStorage.setItem('cgo_ficha_tema',t); }catch(e){} }
    var b=$('#fxTema'); if(b) b.textContent=t==='dark'?'☀️ Modo claro':'🌙 Modo oscuro';
    avisarAlto(); }
  var q=new URLSearchParams(location.search); aplicarTema(q.get('tema')||temaGuardado()||'light',false);
  // Las 3 cajas del plan (bien / foco / siguiente nivel) con la misma altura, igual que en el tablero
  function fitPlan(pl){ if(!pl||!pl.offsetHeight) return; var bx=[].slice.call(pl.children); if(bx.length<3) return;
    pl.querySelectorAll('.fxh').forEach(function(e){e.classList.remove('fxh');});
    if(window.innerWidth<900||bx[0].getBoundingClientRect().top!==bx[2].getBoundingClientRect().top) return;   // en celular/tablet se ve todo el texto
    bx.forEach(function(b){b.style.alignSelf='start';}); var H=bx[2].offsetHeight;
    [bx[0],bx[1]].forEach(function(b){ var L=[].slice.call(b.querySelectorAll('[data-fx]')).sort(function(x,y){return (+y.dataset.fx)-(+x.dataset.fx);}); var i=0; while(b.offsetHeight>H&&i<L.length) L[i++].classList.add('fxh'); });
    bx.forEach(function(b){b.style.alignSelf='';}); }
  function ajustar(){ requestAnimationFrame(function(){ document.querySelectorAll('.v2plan').forEach(fitPlan); avisarAlto(); }); }
  var altoT; function avisarAlto(){ if(!enMarco) return; clearTimeout(altoT); altoT=setTimeout(function(){ var h=Math.ceil(document.documentElement.scrollHeight); try{ window.parent.postMessage({type:'cgo-ficha-alto',alto:h,slug:INFO.slug||''},'*'); }catch(e){} },30); }
  window.addEventListener('resize',function(){ clearTimeout(window.__fpT); window.__fpT=setTimeout(ajustar,150); });
  if(window.ResizeObserver){ try{ new ResizeObserver(function(){ avisarAlto(); }).observe(document.body); }catch(e){} }
  window.addEventListener('message',function(ev){ var d=ev&&ev.data||{}; if(d.type==='cgo-ficha-tema') aplicarTema(d.tema,true); if(d.type==='cgo-ficha-copiar') copiar(); if(d.type==='cgo-ficha-alto?') avisarAlto(); });
  // ---- Copiar como imagen (mismo cuadro que manda el tablero por WhatsApp)
  function loadH2C(){ return new Promise(function(res,rej){ if(window.html2canvas) return res(); var s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'; s.onload=res; s.onerror=function(){rej(new Error('html2canvas'));}; document.head.appendChild(s); }); }
  var esMovil=function(){ return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1&&window.matchMedia&&matchMedia('(pointer:coarse)').matches); };
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  async function renderSnap(sec){
    await loadH2C(); var oscuro=document.documentElement.getAttribute('data-theme')!=='light';
    var card=document.createElement('div'); card.className='snapcard';
    var title=sec.querySelector('.bh h2')?sec.querySelector('.bh h2').innerHTML:''; var q=sec.querySelector('.bh .desc > p')?sec.querySelector('.bh .desc > p').textContent:'';
    card.innerHTML='<div class="snaphead"><div><div class="snapbrand">Dashboard CGO Distancia Nacional · By: Christopher Huaman</div><div class="snaptitle">'+title+'</div>'+(q?'<div class="snapq">'+esc(q)+'</div>':'')+'</div><div class="snapdate">'+esc(INFO.fecha||'')+'</div></div>';
    var body=sec.querySelector('.bb').cloneNode(true); body.querySelectorAll('details.more,details.mini,details.alerta').forEach(function(d){d.remove();}); body.querySelectorAll('details').forEach(function(d){ d.setAttribute('open',''); });
    body.querySelectorAll('.ctrl,select,input,button,.expbar').forEach(function(el){el.remove();}); card.appendChild(body);
    var host=document.createElement('div'); host.className='snaphost'+(oscuro?'':' light'); host.setAttribute('data-theme',oscuro?'dark':'light'); host.appendChild(card); document.body.appendChild(host);
    var need=Math.max(1180,...[].slice.call(card.querySelectorAll('table')).map(function(t){return t.scrollWidth+80;})); host.style.width=need+'px';   // la ficha está pensada para ~1180 px: así la imagen sale igual que en pantalla
    try{ card.querySelectorAll('.v2plan').forEach(fitPlan); }catch(e){}
    var over=Math.max(card.scrollWidth,...[].slice.call(card.querySelectorAll('.fifa,.fgrid,.fbody,.cal,.tw,.grid2')).map(function(e){return e.scrollWidth+60;})); if(over>need){ need=Math.min(1600,over+20); host.style.width=need+'px'; }
    try{
      var W0=card.offsetWidth||1100,H0=card.offsetHeight||800,wantS=Math.min(3,Math.max(2,(window.devicePixelRatio||1)*2));
      var maxS=Math.min(4,Math.max(wantS,3),Math.sqrt((esMovil()?14e6:60e6)/(W0*H0)),16000/H0,16000/W0);
      var shot=function(sc){ return window.html2canvas(card,{backgroundColor:oscuro?'#0f1626':'#ffffff',scale:Math.max(1,sc),useCORS:true,logging:false,windowWidth:need}); };
      var canvas; try{ canvas=await shot(maxS); }catch(e1){ canvas=await shot(Math.min(1.5,maxS)); }
      var blob=await new Promise(function(r){canvas.toBlob(r,'image/png');}); if(!blob){ canvas=await shot(1.5); blob=await new Promise(function(r){canvas.toBlob(r,'image/png');}); }
      return {blob:blob,url:canvas.toDataURL('image/png')};
    } finally { host.remove(); }
  }
  function showShare(r,nombre){
    var m=$('#imgModal'); if(!m){ m=document.createElement('div'); m.id='imgModal'; m.className='modal'; document.body.appendChild(m); m.addEventListener('click',function(ev){ if(ev.target===m||ev.target.dataset.close) m.remove(); }); }
    var file=function(){ return new File([r.blob],nombre,{type:'image/png'}); }; var puedeShare=false; try{ puedeShare=!!(navigator.share&&navigator.canShare&&navigator.canShare({files:[file()]})); }catch(e){}
    m.innerHTML='<div class="mbox shbox"><div class="mhead"><b>📷 Imagen lista</b><button class="btn" data-close="1">Cerrar</button></div>'
      +'<div class="expbar shbar">'+(puedeShare?'<button class="btn pri" id="shShare">📲 Enviar por WhatsApp…</button>':'')+'<button class="btn '+(puedeShare?'':'pri')+'" id="shSave">⬇ Guardar</button><button class="btn" id="shCopy">📋 Copiar</button></div>'
      +'<p class="note" id="shMsg">'+(puedeShare?'«Enviar» abre el menú de compartir: elige WhatsApp y el chat.':'Guárdala y adjúntala desde WhatsApp.')+' También puedes mantener presionada la imagen → Compartir o Guardar.</p>'
      +'<img src="'+r.url+'" alt="Imagen de la ficha" style="width:100%;height:auto;border-radius:8px"></div>';
    var msg=function(t){ var el=$('#shMsg'); if(el) el.textContent=t; };
    var sh=$('#shShare'); if(sh) sh.onclick=async function(){ try{ await navigator.share({files:[file()],title:nombre.replace(/_/g,' ').replace(/\.png$/,'')}); msg('Enviada ✅'); }catch(e){ if(e&&e.name==='AbortError') return; msg('Aquí no se puede abrir el menú de compartir: usa «Guardar» o mantén presionada la imagen → Compartir.'); } };
    $('#shSave').onclick=function(){ try{ var a=document.createElement('a'); a.href=r.url; a.download=nombre; document.body.appendChild(a); a.click(); a.remove(); msg('Descargada: búscala en Descargas y adjúntala desde WhatsApp.'); }catch(e){ msg('No se pudo guardar: mantén presionada la imagen → Guardar imagen.'); } };
    $('#shCopy').onclick=async function(){ try{ if(!navigator.clipboard||!window.ClipboardItem) throw new Error('sin portapapeles'); await navigator.clipboard.write([new ClipboardItem({'image/png':r.blob})]); msg('Copiada ✅ Pégala en el chat. Si tu WhatsApp no deja pegar imágenes, usa «Enviar» o «Guardar».'); }catch(e){ msg('Este dispositivo no permite copiar imágenes desde el navegador: usa «Enviar» o «Guardar».'); } };
    avisarAlto();
  }
  var copiando=false;
  async function copiar(){ if(copiando) return; copiando=true; var b=$('#fxCopiar'); var old=b?b.textContent:''; if(b){ b.textContent='Generando…'; b.disabled=true; }
    try{ var sec=$('.ase-card2 section.blk'); var r=await renderSnap(sec); var nombre='Ficha_'+(INFO.corto||'asesor')+'.png';
      // Dentro del Mapa de Procesos la vista previa la muestra la página de afuera (en su propia ventana)
      var enviado=false; if(enMarco){ try{ window.parent.postMessage({type:'cgo-ficha-imagen',url:r.url,nombre:nombre},'*'); enviado=true; }catch(e){} }
      if(!enviado) showShare(r,nombre); }
    catch(e){ console.error('Captura',e); var avisado=false; if(enMarco){ try{ window.parent.postMessage({type:'cgo-ficha-error',msg:'No se pudo generar la imagen'},'*'); avisado=true; }catch(e2){} } if(!avisado) alert('No se pudo generar la imagen'); }
    if(b){ b.disabled=false; b.textContent=old; } copiando=false; }
  // ---- «Lo que haces bien»: si la etapa más fuerte llega sin detalle, se completa con lo que observó
  // calidad en esa etapa (data.json de Propuesta de Valor, publicado en el mismo sitio).
  var ETAPAS={'ganar confianza':'paso1','identificar necesidades':'paso2','solucionar problemas':'paso3','cerrar':'paso4'};
  var GENERICO={paso1:'Calidad te califica bien al generar confianza: saludo, trato cercano y buena disposición desde el inicio.',
    paso2:'Calidad te califica bien al identificar necesidades: preguntas y escuchas para entender qué busca el prospecto.',
    paso3:'Calidad te califica bien al solucionar problemas: explicas la propuesta de valor y resuelves sus dudas.',
    paso4:'Calidad te califica bien al cerrar: dejas un siguiente paso y te despides con tu nombre y el de la UC.'};
  function plano(t){ return String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim(); }
  function frasesBien(t){
    return String(t||'').replace(/[🟢🟠🔴🟡✅]/gu,'\n').split(/\n+|(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿])/).map(function(x){
      x=x.trim().replace(/^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+,\s+/,'').replace(/^(bien|tú|tu)\s*:\s*/i,'');   // «María, realizas…» → «Realizas…»
      if(x.length>170){ var c=x.lastIndexOf(', ',165); x=(c>60?x.slice(0,c):x.slice(0,165).replace(/\s+\S*$/,''))+'.'; }
      if(!x) return ''; x=x.charAt(0).toUpperCase()+x.slice(1); return /[.!?]$/.test(x)?x:x+'.';
    }).filter(function(x){ return x.length>18 && !/^(te falta|falta|evita|no |recuerda|procura|refuerza|trata|aseg|sin )/i.test(x) && !/\b(te falta|faltó|falto|debes|deberías)\b/i.test(x); });
  }
  function buscarAsesor(an,nombre){ var A=plano(nombre).split(' ').filter(function(w){return w.length>2;}); var mejor=null,pts=0;
    Object.keys(an||{}).forEach(function(k){ var B=plano(k).split(' '); var c=A.filter(function(w){ return B.indexOf(w)>=0; }).length; if(c>pts){ pts=c; mejor=k; } });
    return pts>=2?mejor:null; }
  function completarBien(){
    var lis=[].slice.call(document.querySelectorAll('.v2plan li')).filter(function(li){ var sm=li.querySelector('small'); return sm&&/sigue haciendo/i.test(sm.textContent); });
    if(!lis.length) return;
    fetch('../../Propuesta-de-Valor/data.json',{cache:'no-store'}).then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; }).then(function(d){
      lis.forEach(function(li){
        var fl=li.querySelector('.v2fl'); if(!fl){ fl=document.createElement('div'); fl.className='v2fl'; li.appendChild(fl); }
        // fuera lo que en realidad es «por mejorar» (a veces llega mezclado en la conclusión)
        [].slice.call(fl.children).forEach(function(e){ var t=e.textContent.replace(/^\s*[✓•★✕]\s*/,''); if(/^(te falta|falta|evita|no |recuerda|procura|refuerza|sin )/i.test(t)||/\b(te falta|faltó|debes|deberías)\b/i.test(t)) e.remove(); });
        var ya=[].slice.call(fl.children).map(function(e){ return plano(e.textContent); });
        if(ya.length>=2) return;
        var nm=li.querySelector('b')?li.querySelector('b').textContent.replace(/^[^A-Za-zÁÉÍÓÚÑáéíóúñ]+/,''):'';
        var k=ETAPAS[plano(nm)]; if(!k) return;
        var L=[], fuente='';
        var key=d&&buscarAsesor(d.analisis,INFO.nombre||INFO.corto);
        if(key){
          var st=((d.analisis[key]||{}).stages||{})[k]||{};
          L=frasesBien(st.fortaleza).concat(st.oportunidad?[]:frasesBien(st.conclusion));   // la conclusión solo si esa etapa no trae algo por mejorar
          if(L.length) fuente='Lo que destacó calidad en tu última evaluación.';
          if(!L.length){ var ev=(d.evaluacion||[]).filter(function(r){ return r.ASESOR===key&&r._etapas&&r._etapas[k]&&r._etapas[k].fortaleza; });
            if(ev.length){ var u=ev[ev.length-1]; L=frasesBien(u._etapas[k].fortaleza); fuente='Lo que destacó calidad en tu evaluación del '+(u.Fecha||'')+'.'; } }
        }
        if(!L.length){ L=[GENERICO[k]]; fuente='Basado en tu promedio: calidad aún no detalló qué haces bien en esta etapa.'; }
        var n=0;
        L.forEach(function(t){ if(n>=3-ya.length) return; var pt=plano(t); if(ya.some(function(y){ return y&&(y.indexOf(pt.slice(0,40))>=0||pt.indexOf(y.slice(0,40))>=0); })) return;
          var sp=document.createElement('span'); sp.className='ok fx-add'; sp.innerHTML='<i>✓</i>'+esc(t); fl.appendChild(sp); ya.push(pt); n++; });
        if(n&&fuente){ var f=document.createElement('small'); f.className='fx-fuente'; f.textContent=fuente; fl.appendChild(f); }
      });
      ajustar();
    });
  }
  completarBien();
  window.cgoFicha={copiar:copiar,tema:function(t){aplicarTema(t,true);},alto:avisarAlto};
  document.addEventListener('click',function(e){ var t=e.target.closest&&e.target.closest('[data-fx-accion]'); if(!t) return; var a=t.dataset.fxAccion; if(a==='copiar') copiar(); if(a==='tema') aplicarTema(document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark',true); });
  document.addEventListener('toggle',function(){ avisarAlto(); },true);
  window.addEventListener('load',function(){ ajustar(); setTimeout(avisarAlto,400); setTimeout(avisarAlto,1500); });
  ajustar();
})();
"""


SEMAFORO = {'ok': ('✅', 'Cumple su meta'), 'warn': ('⚠️', 'Cerca de su meta'), 'bad': ('❌', 'Lejos de su meta')}

def semaforo(card_html):
    """Gestión comercial: en vez del % de cumplimiento, un semáforo (✅ cumple · ⚠️ cerca · ❌ lejos).
    El % queda en el texto de ayuda (title) al tocar o pasar el mouse. Mismo corte de colores del tablero
    (≥100 % verde, ≥80 % ámbar, menos rojo)."""
    def r(m):
        ico, txt = SEMAFORO[m.group(1)]
        return '</small><em class="fx-sem %s" title="%s: %s%%" aria-label="%s (%s%%)">%s</em></span>' % (m.group(1), txt, m.group(2), txt, m.group(2), ico)
    card_html = re.sub(r'</small><em style="color:var\(--(ok|warn|bad)\)">(\d+)%</em></span>', r, card_html)
    card_html = card_html.replace('<small>logrado / meta · % = cuánto de su meta cumple</small>',
                                  '<small>logrado / meta · ✅ cumple · ⚠️ cerca (80–99 %) · ❌ lejos</small>')
    return card_html


def ocultar_seccion(card_html, titulo, nuevo_num=None):
    """Oculta (no borra) una sección numerada de la ficha (cabecera .v3sec + su cuadro .v3c siguiente).
    Pedido del 06/12/2026: el punto 6 «¿En qué estoy usando mi tiempo?» repite lo del 7 «Mi resumen»;
    se oculta con display:none y la sección siguiente pasa a numerarse como 6 para no dejar un salto."""
    m = re.search(r'<div class="v3sec"><span>(\d+)</span><div><h3>' + re.escape(titulo) + '</h3>', card_html)
    if not m:
        return card_html
    num = int(m.group(1))
    start = m.start()
    # fin de la cabecera .v3sec (elemento balanceado) y del cuadro .v3c que le sigue
    def fin_elemento(html, start):
        tok = re.compile(r'<(/?)div(?=[\s>/])', re.I)
        depth = 0
        for mm in tok.finditer(html, start):
            if mm.group(1):
                depth -= 1
            else:
                close = html.find('>', mm.start())
                if close > 0 and html[close - 1] == '/':
                    continue
                depth += 1
            if depth == 0:
                return html.find('>', mm.start()) + 1
        return None
    fin_sec = fin_elemento(card_html, start)
    if fin_sec is None:
        return card_html
    mc = re.compile(r'<div class="v3c[^"]*"').search(card_html, fin_sec)
    fin_c = fin_elemento(card_html, mc.start()) if mc and card_html[fin_sec:mc.start()].strip() == '' else None
    oculto = ' hidden style="display:none!important" data-fx-oculto="%d"' % num
    pieza = card_html[start:fin_c if fin_c else fin_sec]
    pieza = pieza.replace('<div class="v3sec">', '<div class="v3sec"' + oculto + '>', 1)
    if mc and fin_c:
        pieza = re.sub(r'(<div class="v3c[^"]*")', lambda z: z.group(1) + oculto, pieza, count=1)
    out = card_html[:start] + pieza + card_html[fin_c if fin_c else fin_sec:]
    # renumerar las secciones siguientes (7 → 6, …)
    if nuevo_num is not None:
        def renum(mm):
            n = int(mm.group(1))
            return '<div class="v3sec"><span>%d</span>' % (n - 1) if n > num else mm.group(0)
        out = re.sub(r'<div class="v3sec"><span>(\d+)</span>', renum, out)
    return out


SECCIONES_OCULTAS = [('¿En qué estoy usando mi tiempo?', True)]   # (título, renumerar las siguientes)


def ficha_html(card_html, a, meta, css_v):
    card_html = semaforo(card_html)
    for _t, _r in SECCIONES_OCULTAS:
        card_html = ocultar_seccion(card_html, _t, True if _r else None)
    nombre_corto = a['d']
    titulo = 'Ficha de %s · CGO Distancia' % nombre_corto
    corte = meta.get('corte', '')
    corte_corto = re.sub(r'\s*·\s*By:.*$', '', corte).strip()
    info = {'slug': a['s'], 'corto': nombre_corto, 'nombre': a['n'], 'sede': a.get('sede', ''), 'corte': corte_corto, 'fecha': meta.get('fecha', ''), 'version': meta.get('savedAt', '')}
    bar = ('<div class="fx-bar"><b>📋 Ficha de evaluación · %s</b><span class="mut">%s</span><span class="sp"></span>'
           '<button type="button" id="fxTema" data-fx-accion="tema">☀️ Modo claro</button>'
           '<button type="button" id="fxCopiar" data-fx-accion="copiar">📷 Copiar como imagen</button>'
           '<a href="../#ficha">← Volver a Proceso de Gestión</a></div>') % (esc(nombre_corto + (' · ' + a['sede'] if a.get('sede') else '')), esc(corte_corto))
    return ('<!DOCTYPE html>\n<html lang="es" data-theme="light">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
            '<meta name="robots" content="noindex, nofollow">\n'
            '<title>%s</title>\n'
            '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
            '<link href="https://fonts.googleapis.com/css2?family=Public+Sans:wght@400;500;600;800&display=swap" rel="stylesheet">\n'
            '<link rel="stylesheet" href="ficha.css?v=%s">\n'
            '</head>\n<body class="shared ficha-solo">\n%s\n<main><div class="view on" id="v-ase2"><div id="ase2">%s</div></div></main>\n'
            '<script>window.__FICHA=%s;</script>\n<script>%s</script>\n</body>\n</html>\n'
            ) % (esc(titulo), css_v, bar, card_html, json.dumps(info, ensure_ascii=False), FICHA_JS)


def esc(s):
    return (str(s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;').replace('"', '&quot;'))


def main():
    if not os.path.exists(META_PATH):
        raise SystemExit('Falta %s (ArtifactData get snap/meta con out_dir=sync/inputs)' % META_PATH)
    meta = doc_data(read_json(META_PATH))
    n_parts = int((meta.get('parts') or {}).get('ase2') or 0)
    if n_parts <= 0:
        raise SystemExit('snap/meta no trae parts.ase2: el tablero aún no guardó la vista de Asesor')
    html = ''
    pre = (meta.get('key') + '-') if meta.get('key') else ''   # desde v228 del Tablero las partes llevan la clave del corte
    for i in range(n_parts):
        p = os.path.join(PARTS_DIR, '%sase2-%d.json' % (pre, i))
        if not os.path.exists(p):
            raise SystemExit('Falta la parte %s' % p)
        html += doc_data(read_json(p)).get('h', '')

    # ---- asesores (orden alfabético del selector del tablero)
    sel = {}
    for m in re.finditer(r'<option value="([^"]*)"[^>]*>([^<]*)</option>', html):
        full = unescape_html(m.group(1)); label = unescape_html(m.group(2))
        d, _, sede = label.partition(' · ')
        sel[full] = {'d': d.strip(), 'sede': sede.strip()}
    pieces = html.split('<div class="ase-card2" ')
    cards = []
    for piece in pieces[1:]:
        card = '<div class="ase-card2" ' + piece
        m = re.match(r'<div class="ase-card2" data-ase="([^"]*)"', card)
        if not m:
            continue
        full = unescape_html(m.group(1))
        card = re.sub(r'^(<div class="ase-card2" data-ase="[^"]*")\s*hidden(?:="")?', r'\1', card)
        card = remove_elements(card, r'<div[^>]*\bclass="fb"[^>]*>')
        card = remove_elements(card, r'<details[^>]*\bclass="[^"]*\bckf\b[^"]*"[^>]*>')
        card = remove_elements(card, r'<[a-z]+[^>]*\bclass="[^"]*\bnosnap\b[^"]*"[^>]*>')
        card = remove_elements(card, r'<button[^>]*\bdata-(?:send|cal|drive|snap|snapdl|fb)=[^>]*>')
        info = sel.get(full) or {'d': full.split(' ')[0].title(), 'sede': ''}
        cards.append({'n': full, 's': slug(full), 'd': info['d'], 'sede': info['sede'], 'html': card})
    if not cards:
        raise SystemExit('La vista de Asesor no trae fichas')
    cards.sort(key=lambda c: (c['d'].lower(), c['n']))

    # ---- CSS
    os.makedirs(OUT, exist_ok=True)
    css_path = os.path.join(OUT, 'ficha.css')
    tablero = next((p for p in TABLERO_PATHS if os.path.exists(p)), None)
    if tablero:
        with open(tablero, encoding='utf-8') as f:
            css = extract_style(f.read().replace('\r\n', '\n')) + '\n' + EXTRA_CSS
        with open(css_path, 'w', encoding='utf-8') as f:
            f.write(css)
    elif os.path.exists(css_path):
        print('⚠️ Sin sync/inputs/tablero/index.html: se conserva el CSS del tablero de fichas/ficha.css (con los ajustes propios al día)')
        with open(css_path, encoding='utf-8') as f:
            base = f.read().split('/* ===== Ajustes para la ficha sola')[0].rstrip('\n')
        with open(css_path, 'w', encoding='utf-8') as f:
            f.write(base + '\n' + EXTRA_CSS)
    else:
        raise SystemExit('Falta el CSS: no hay sync/inputs/tablero/index.html ni fichas/ficha.css')
    with open(css_path, 'rb') as f:
        css_v = hashlib.sha1(f.read()).hexdigest()[:10]

    # ---- páginas
    wanted = set()
    for a in cards:
        fn = a['s'] + '.html'
        wanted.add(fn)
        with open(os.path.join(OUT, fn), 'w', encoding='utf-8') as f:
            f.write(ficha_html(a['html'], a, meta, css_v))
    # fichas de asesores que ya no están
    for fn in os.listdir(OUT):
        if fn.endswith('.html') and fn not in wanted and fn != 'index.html':
            os.remove(os.path.join(OUT, fn))

    # ---- índice
    idx_path = os.path.join(OUT, 'index.json')
    prev = read_json(idx_path) if os.path.exists(idx_path) else {}
    corte = meta.get('corte', '')
    index = {
        'version': meta.get('savedAt', ''),
        'corte': re.sub(r'\s*·\s*By:.*$', '', corte).strip(),
        'fecha': meta.get('fecha', ''),
        'css': css_v,
        'generado': datetime.now(LIMA).strftime('%Y-%m-%dT%H:%M:%S%z'),
        'asesores': [{'n': a['n'], 's': a['s'], 'd': a['d'], 'sede': a['sede']} for a in cards],
    }
    same = prev.get('version') == index['version'] and prev.get('css') == css_v and prev.get('asesores') == index['asesores']
    if same:
        index['generado'] = prev.get('generado', index['generado'])
    with open(idx_path, 'w', encoding='utf-8') as f:
        json.dump(index, f, ensure_ascii=False, indent=1)
    print('fichas: %s · corte "%s" · %d asesores · css %s' % ('SIN CAMBIOS' if same else 'ACTUALIZADO', index['corte'], len(cards), css_v))


def unescape_html(s):
    import html as _h
    return _h.unescape(s)


if __name__ == '__main__':
    main()
    try:  # 09/12: el Simulador (Llamadas) toma las llamadas por día de las fichas
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import sim_from_fichas; sim_from_fichas.main()
    except Exception as e:
        print('sim: no se actualizó (' + str(e) + ')')
    try:  # 09/12: el Piloto (#piloto) también se actualiza solo (antes quedó al 05/12)
        import piloto_from_fichas; piloto_from_fichas.main()
    except Exception as e:
        print('piloto: no se actualizó (' + str(e) + ')')
    try:  # 09/12: historial semanal de requisitos para el XP de la cabina
        import semanas_juego; semanas_juego.main()
    except Exception as e:
        print('semanas: no se actualizó (' + str(e) + ')')
    try:  # 27/12 (Christopher): archivo mensual por asesor → juego/meses/AAAA-MM.json (para comparar con el mes pasado)
        import mes_hist; mes_hist.main()
    except Exception as e:
        print('mes: no se guardó (' + str(e) + ')')
    try:  # 25/12 (Christopher): foto diaria de las 3 estrellas → juego/estrellas.json (necesita navegador; si no hay, sigue y lo avisa la salud de datos)
        import subprocess as _sp, sys as _sys, os as _os
        _r = _sp.run([_sys.executable, _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'estrellas_snap.py')], capture_output=True, text=True, timeout=240)
        print('estrellas: ' + ((_r.stdout or _r.stderr or '').strip().splitlines() or ['sin salida'])[-1][:160])
    except Exception as e:
        print('estrellas: no se guardó la foto (' + str(e)[:120] + ')')
    try:  # 25/12 (Christopher): chequeo de salud de los indicadores → fichas/salud.json (solo mira, no cambia nada)
        import salud_fichas; salud_fichas.main()
    except Exception as e:
        print('salud: no se revisó (' + str(e) + ')')

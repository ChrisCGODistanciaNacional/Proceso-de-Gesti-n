/**
 * ContiDiv.gs — 🐯 Conti · asistente de División (Postulantes / Ingresantes) · v1 (13/12/2026)
 * Lee SOLO el encabezado (filas 2 a 8) de las dos pestañas de la división y lo muestra en un panel lateral.
 * No escribe nada en el archivo ni agrega fórmulas. Se abre desde el menú «🐯 Conti».
 */
var CONTI_DIV = {
  POS: { nombre: 'Postulantes', juntos: 'Juntas', tabs: [['Maruzzella', '🔰DIV/POS MARUZZELLA'], ['Karla', '🔰DIV/POS KARLA']], rango: 'A2:U8',
         eq: [2, 3], res: [4, 5], rec: 7, fun: [9, 10, 12], ale: [13, 14], jun: [15, 16, 18], rit: [19, 20] },
  ING: { nombre: 'Ingresantes', juntos: 'Juntos', tabs: [['Daniel', '🔰DIV/ING DANIEL'], ['José', '🔰DIV/ING JOSE']], rango: 'A2:AB8',
         eq: [3, 4], res: [17, 18], rec: 9, fun: [10, 11, 14], ale: [15, 16], jun: [19, 20, 22], rit: [23, 27] }
};
function onOpen() { contiMenu_(); }
function contiMenu_() { SpreadsheetApp.getUi().createMenu('🐯 Conti').addItem('Abrir mi asistente', 'contiAbrir').addToUi(); }
function contiAbrir() {
  SpreadsheetApp.getUi().showSidebar(HtmlService.createHtmlOutputFromFile('ContiDivPanel').setTitle('🐯 Conti · tu asistente'));
}
function CONTI_divDatos() {
  var ss = SpreadsheetApp.getActive(), k = ss.getSheetByName(CONTI_DIV.POS.tabs[0][1]) ? 'POS' : 'ING', C = CONTI_DIV[k];
  var activa = ss.getActiveSheet().getName(), out = { div: k, nombre: C.nombre, juntos: C.juntos, activa: '', personas: [], hora: Utilities.formatDate(new Date(), 'America/Lima', 'dd/MM HH:mm') };
  C.tabs.forEach(function (t) {
    var sh = ss.getSheetByName(t[1]); if (!sh) return;
    if (t[1] === activa) out.activa = t[0];
    var v = sh.getRange(C.rango).getDisplayValues(), filas = v.slice(1), par = function (a, b) { return filas.map(function (r) { return [String(r[a] || '').trim(), String(r[b] || '').trim()]; }).filter(function (x) { return x[0]; }); };
    out.personas.push({ yo: t[0],
      equipo: par(C.eq[0], C.eq[1]), reserva: par(C.res[0], C.res[1]), alertas: par(C.ale[0], C.ale[1]), ritmo: par(C.rit[0], C.rit[1]),
      funnel: filas.map(function (r) { return [String(r[C.fun[0]] || '').trim(), String(r[C.fun[1]] || '').trim(), String(r[C.fun[2]] || '').trim()]; }).filter(function (x) { return x[0]; }),
      juntos: filas.map(function (r) { return [String(r[C.jun[0]] || '').trim(), String(r[C.jun[1]] || '').trim(), String(r[C.jun[2]] || '').trim()]; }).filter(function (x) { return x[0]; }),
      recibidos: filas.map(function (r) { return String(r[C.rec] || '').trim(); }) });
  });
  return out;
}

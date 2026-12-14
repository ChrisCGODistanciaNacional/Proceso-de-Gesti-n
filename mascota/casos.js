/* 🐯 Conti · catálogo de casos (una sola fuente para el widget, la app, el kit y el correo).
   Cada aviso se clasifica en un caso; el caso decide estilo del globo, etiqueta, pose y color. */
(function (g) {
  var C = {
    chats:      { estilo: 'alerta', tag: 'Atiende primero',   pose: 'chat',  color: '#DC2626', icono: '💬' },
    to:         { estilo: 'alerta', tag: 'Cuida el timbre',   pose: 'tipifica',   color: '#DC2626', icono: '⏰' },
    fdc:        { estilo: 'alerta', tag: 'Vuelve a la cola',  pose: 'regreso',     color: '#DC2626', icono: '📞' },
    ritmo:      { estilo: 'aviso',  tag: 'Sube el ritmo',     pose: 'llamando', color: '#D97706', icono: '📈' },
    cero:       { estilo: 'aviso',  tag: 'Arranca la semana', pose: 'animo',   color: '#D97706', icono: '🚀' },
    seguimiento:{ estilo: 'clasico',tag: 'Tus seguimientos',  pose: 'seguimiento',    color: '#5B2A86', icono: '📋' },
    bases:      { estilo: 'clasico',tag: 'Bases nuevas',      pose: 'bases2',    color: '#5B2A86', icono: '📥' },
    mes:        { estilo: 'clasico',tag: 'Tu mes',            pose: 'bases2', color: '#5B2A86', icono: '🎯' },
    topdia:     { estilo: 'fiesta', tag: 'TOP del día',       pose: 'trofeo',  color: '#B45309', icono: '🏆' },
    topsemana:  { estilo: 'fiesta', tag: 'TOP de la semana',  pose: 'trofeo',  color: '#B45309', icono: '🥇' },
    primerpre:  { estilo: 'fiesta', tag: '¡Primer PRE!',      pose: 'listo',    color: '#B45309', icono: '🎉' },
    racha:      { estilo: 'fiesta', tag: 'Racha',             pose: 'racha',  color: '#B45309', icono: '🔥' },
    logro:      { estilo: 'fiesta', tag: 'Logro',             pose: 'trofeo',  color: '#B45309', icono: '⭐' },
    nave:       { estilo: 'nave',   tag: 'Tu nave',           pose: 'listo',    color: '#0EA5E9', icono: '🛸' },
    naveroja:   { estilo: 'nave',   tag: 'Nave en revisión',  pose: 'golpe',    color: '#F87171', icono: '🛠️' },
    noche:      { estilo: 'noche',  tag: 'Buen cierre',       pose: 'noche',    color: '#6366F1', icono: '🌙' },
    info:       { estilo: 'clasico',tag: 'Para ti',           pose: 'feliz',    color: '#5B2A86', icono: '🐯' }
  };
  function caso(m) {
    var t = String((m && m.texto) || ''), tipo = (m && m.tipo) || 'info', k = m && m.caso;
    if (k && C[k]) return k;
    if (/nave/i.test(t)) return /rasgu|revisi|rojo/i.test(t) ? 'naveroja' : 'nave';
    if (/chat/i.test(t)) return 'chats';
    if (/time ?out/i.test(t)) return 'to';
    if (/fuera de cola/i.test(t)) return 'fdc';
    if (/primer (pre|preinscrito)/i.test(t)) return 'primerpre';
    if (/top|lidera/i.test(t)) return /semana/i.test(t) ? 'topsemana' : 'topdia';
    if (/racha|seguidos/i.test(t)) return 'racha';
    if (/0 pre|ning[uú]n pre|sin pre/i.test(t)) return 'cero';
    if (/bases?|new lead/i.test(t)) return 'bases';
    if (/seguimiento/i.test(t)) return 'seguimiento';
    if (/llamadas/i.test(t) && tipo !== 'logro') return 'ritmo';
    if (/preinscrit|matr[ií]cul|ritmo/i.test(t)) return tipo === 'logro' ? 'logro' : 'mes';
    if (/gracias|ma[ñn]ana|cierre/i.test(t) && tipo !== 'alerta') return 'noche';
    return tipo === 'logro' ? 'logro' : tipo === 'alerta' ? 'ritmo' : tipo === 'tarea' ? 'seguimiento' : 'info';
  }
  g.CONTI_CASOS = C; g.contiCaso = caso;
})(typeof window !== 'undefined' ? window : this);

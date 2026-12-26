/* Pauli corre — control con el celular (lado de la tele).
   La tele abre una sala de Supabase Realtime (canal de difusión, sin base de datos) con un código al azar
   y muestra un QR a control.html?s=CÓDIGO. El celular se une a la misma sala y manda teclas, el carril
   según la inclinación y el nombre para el ranking. Necesita internet en la tele y en el celular. */
(function () {
  var C = window.PAULI_CONFIG || {}, R = C.realtime || {};
  var M = { activo: false, conectado: false, url: '', alMensaje: null };
  window.Celular = M;
  if (!R.url || !R.clave || !window.supabase || !window.qrcode) return;

  /* código de sala: se guarda en el equipo para que el QR impreso o ya escaneado siga sirviendo */
  var cod = '';
  try { cod = localStorage.getItem('pauli-sala') || ''; } catch (e) {}
  if (!/^[a-z0-9]{6}$/.test(cod)) {
    var abc = 'abcdefghjkmnpqrstuvwxyz23456789';
    for (var i = 0; i < 6; i++) cod += abc[Math.floor(Math.random() * abc.length)];
    try { localStorage.setItem('pauli-sala', cod); } catch (e) {}
  }
  var base = location.href.split('#')[0].split('?')[0].replace(/[^\/]*$/, '');
  M.url = base + '?s=' + cod; /* index.html reenvía a control.html: QR más corto y fácil de leer */
  M.activo = true;

  var cli = window.supabase.createClient(R.url, R.clave, { auth: { persistSession: false }, realtime: { params: { eventsPerSecond: 30 } } });
  var canal = cli.channel('pauli-' + cod, { config: { broadcast: { self: false } } });
  var ultimo = 0;
  canal.on('broadcast', { event: 'cel' }, function (m) {
    ultimo = Date.now();
    if (!M.conectado) { M.conectado = true; avisar(); }
    if (M.alMensaje) M.alMensaje(m.payload || {});
  }).subscribe();
  setInterval(function () { if (M.conectado && Date.now() - ultimo > 20000) { M.conectado = false; avisar(); } }, 3000);

  var estadoAct = {};
  M.estado = function (e) {
    estadoAct = e;
    canal.send({ type: 'broadcast', event: 'tele', payload: e });
  };
  M.reenviar = function () { M.estado(estadoAct); };

  /* QR para la pantalla de inicio */
  M.dibujarQR = function (el) {
    var q = window.qrcode(0, 'L'); q.addData(M.url); q.make();
    var n = q.getModuleCount(), d = '', x, y;
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + x + ' ' + y + 'h1v1h-1z';
    el.innerHTML = '<svg viewBox="-3 -3 ' + (n + 6) + ' ' + (n + 6) + '" shape-rendering="crispEdges"><rect x="-3" y="-3" width="' + (n + 6) + '" height="' + (n + 6) + '" fill="#fff"/><path d="' + d + '" fill="#2a1660"/></svg>';
  };
  function avisar() { var el = document.getElementById('inicio-qr-estado'); if (el) el.innerHTML = M.conectado ? '📱 Celular conectado' : ''; }
})();

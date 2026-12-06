/* Pauli corre: corredor de tres carriles para televisor vertical, sin red.
   Se juega con el control del Fire TV (flechas + OK) o táctil (deslizar + tocar).
   JavaScript conservador (var, funciones) para WebViews viejos; misma base que la ruleta de Pilar XV. */
(function () {
  'use strict';
  var CFG = window.PAULI_CONFIG;
  var KEY = 'pauli:' + CFG.id, KEY_RK = 'pauli-ranking';
  var $ = function (id) { return document.getElementById(id); };
  function mostrar(id, si) { var el = $(id); el.className = el.className.replace(/\s*oculto/g, '') + (si ? '' : ' oculto'); }
  function visible(id) { return !/oculto/.test($(id).className); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------- estado persistente ---------- */
  function deFabrica() { return { aj: copia(CFG.ajustes), rot: null, modo: 'control', pin: CFG.pin }; }
  function leer() {
    var e = null;
    try { e = JSON.parse(window.localStorage.getItem(KEY)); } catch (x) {}
    if (e && e.aj) {
      for (var k in CFG.ajustes) if (!(k in e.aj)) e.aj[k] = CFG.ajustes[k];
      return e;
    }
    e = deFabrica();
    /* al cambiar el id se vuelven a los ajustes de fábrica, pero se conserva la orientación y el modo */
    try {
      for (var i = 0; i < window.localStorage.length; i++) {
        var key = window.localStorage.key(i), v;
        if (key.indexOf('pauli:') !== 0 || key === KEY) continue;
        v = JSON.parse(window.localStorage.getItem(key));
        if (v && typeof v.rot === 'number') { e.rot = v.rot; if (v.modo) e.modo = v.modo; }
      }
    } catch (x) {}
    return e;
  }
  var est = leer(), AJ = est.aj;
  function guardar() { try { window.localStorage.setItem(KEY, JSON.stringify(est)); } catch (x) {} }
  var partidas = [];
  try { partidas = JSON.parse(window.localStorage.getItem(KEY_RK)) || []; } catch (x) { partidas = []; }
  function guardarRanking() { try { window.localStorage.setItem(KEY_RK, JSON.stringify(partidas)); } catch (x) {} }
  function ordenadas() {
    return partidas.slice().sort(function (a, b) { return b.puntos - a.puntos || a.t - b.t; });
  }

  /* ---------- lienzo: escala y rotación ---------- */
  var stage = $('stage');
  function ajustar() {
    var W = window.innerWidth, H = window.innerHeight, rot = est.rot || 0;
    var lado = (rot === 90 || rot === 270);
    var s = lado ? Math.min(W / 1920, H / 1080) : Math.min(W / 1080, H / 1920);
    stage.style.transform = 'rotate(' + rot + 'deg) scale(' + s + ')';
    stage.style.webkitTransform = stage.style.transform;
  }
  window.addEventListener('resize', ajustar);

  /* ---------- imágenes ---------- */
  var IMG = {};
  ['fondo.jpg', 'pauli-corre.png', 'arbol1.png', 'arbol2.png', 'farol.png', 'maceta.png', 'caja.png', 'valla.png', 'cono.png', 'avatar.png'].forEach(function (n) {
    var im = new Image(); im.src = 'assets/' + n; IMG[n.split('.')[0]] = im;
  });
  function lista(im) { return im && im.complete && im.naturalWidth > 0; }
  /* Copia de la imagen pintada de un solo color respetando su silueta: se dibuja encima con transparencia
     para la bruma de lo lejano (celeste) y para la vereda a la sombra (violeta oscuro). Se arma una vez. */
  var BRUMA = '#c4d4f2';
  function tinte(img, color) {
    var c = img['__' + color];
    if (c) return c;
    c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    var g = c.getContext('2d'); g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    img['__' + color] = c; return c;
  }
  function bruma(z) { return Math.max(0, Math.min(1, (z - 10) / (ZLEJOS - 10))) * 0.55; }

  /* Arte generado por código y guardado en lienzos auxiliares, para no redibujarlo en cada cuadro. */
  function lienzo(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
  function huella(g, cx, cy, r, color) {
    g.fillStyle = color;
    g.beginPath(); g.ellipse ? g.ellipse(cx, cy + r * 0.32, r * 0.46, r * 0.38, 0, 0, Math.PI * 2) : g.arc(cx, cy + r * 0.32, r * 0.42, 0, Math.PI * 2); g.fill();
    [[-0.52, -0.18], [-0.2, -0.5], [0.2, -0.5], [0.52, -0.18]].forEach(function (p) {
      g.beginPath(); g.arc(cx + p[0] * r, cy + p[1] * r, r * 0.17, 0, Math.PI * 2); g.fill();
    });
  }
  var MONEDA = lienzo(160, 160, function (g) {
    var gr = g.createRadialGradient(62, 52, 8, 80, 80, 78);
    gr.addColorStop(0, '#fff6b0'); gr.addColorStop(0.45, '#ffd02a'); gr.addColorStop(0.85, '#f09a00'); gr.addColorStop(1, '#b86400');
    g.fillStyle = gr; g.beginPath(); g.arc(80, 80, 76, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 5; g.beginPath(); g.arc(80, 80, 60, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(170,90,0,.55)'; g.lineWidth = 4; g.beginPath(); g.arc(80, 80, 66, 0, Math.PI * 2); g.stroke();
    huella(g, 80, 84, 52, 'rgba(190,105,0,.75)');
    huella(g, 78, 81, 52, '#ffe680');
  });
  var CORAZON = lienzo(100, 90, function (g) {
    g.fillStyle = '#ff5fa8';
    g.beginPath(); g.moveTo(50, 84); g.bezierCurveTo(-18, 38, 14, -14, 50, 22); g.bezierCurveTo(86, -14, 118, 38, 50, 84); g.fill();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse ? g.ellipse(30, 30, 12, 8, -0.6, 0, Math.PI * 2) : g.arc(30, 30, 9, 0, 7); g.fill();
  });
  var CORAZON_VACIO = lienzo(100, 90, function (g) {
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 7;
    g.beginPath(); g.moveTo(50, 80); g.bezierCurveTo(-12, 38, 16, -8, 50, 26); g.bezierCurveTo(84, -8, 112, 38, 50, 80); g.stroke();
  });
  /* Árboles en tres paletas (jacarandá, verde y rosado) y dos formas, para que la vereda no se repita. */
  function arbol(pal, forma) {
    return lienzo(360, 520, function (g) {
      g.fillStyle = '#5a3a2a'; g.fillRect(166, 250, 28, 270);
      g.fillStyle = '#3e271c'; g.fillRect(184, 250, 10, 270);
      var bolas = forma ? [[180, 120, 100], [110, 200, 85], [250, 200, 85], [180, 230, 95], [180, 50, 70]]
                        : [[180, 150, 120], [90, 210, 90], [270, 210, 90], [130, 90, 80], [240, 95, 80], [180, 240, 90]];
      bolas.forEach(function (b, i) {
        var gr = g.createRadialGradient(b[0] - b[2] * 0.3, b[1] - b[2] * 0.35, 4, b[0], b[1], b[2]);
        gr.addColorStop(0, pal[0]); gr.addColorStop(0.5, i % 2 ? pal[1] : pal[2]); gr.addColorStop(1, pal[3]);
        g.fillStyle = gr; g.beginPath(); g.arc(b[0], b[1], b[2], 0, Math.PI * 2); g.fill();
      });
      g.fillStyle = pal[4];
      for (var i = 0; i < 70; i++) { var a = i * 2.4, r = 30 + (i * 37) % 120; g.beginPath(); g.arc(180 + Math.cos(a) * r * 1.2, 160 + Math.sin(a) * r * 0.8, 4, 0, 7); g.fill(); }
    });
  }
  var ARBOLES = [
    arbol(['#e8c8ff', '#a66ae6', '#b47cf0', '#5e2fa0', 'rgba(255,255,255,.5)'], 0),
    arbol(['#d6f5a0', '#6cbf4a', '#7fd05a', '#2f6e2a', 'rgba(255,255,200,.35)'], 1),
    arbol(['#ffe0f0', '#f08cc4', '#f7a8d4', '#b0407e', 'rgba(255,255,255,.6)'], 0),
    arbol(['#c8f0b0', '#58a844', '#68b850', '#2a5e26', 'rgba(255,240,120,.5)'], 0)
  ];
  var FAROL = lienzo(200, 700, function (g) {
    g.fillStyle = '#1e2342'; g.fillRect(92, 120, 16, 580); g.fillRect(78, 660, 44, 40);
    g.fillStyle = '#2b3158'; g.fillRect(70, 100, 60, 20); g.fillRect(80, 30, 40, 75);
    var gr = g.createRadialGradient(100, 70, 4, 100, 70, 90); gr.addColorStop(0, 'rgba(255,230,150,.9)'); gr.addColorStop(1, 'rgba(255,200,100,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(100, 70, 90, 0, 7); g.fill();
    g.fillStyle = '#ffe9a8'; g.fillRect(86, 40, 28, 56);
    g.fillStyle = '#6a2fb8'; g.fillRect(108, 170, 80, 170);
    g.beginPath(); g.moveTo(108, 340); g.lineTo(148, 310); g.lineTo(188, 340); g.fill();
    g.fillStyle = '#4a1d8a'; g.fillRect(108, 165, 80, 10);
    huella(g, 148, 250, 52, '#e8d8ff');
  });
  /* Banco y cantero: detalles de vereda. */
  var BANCO = lienzo(300, 160, function (g) {
    g.fillStyle = '#2b3158'; g.fillRect(30, 90, 14, 70); g.fillRect(256, 90, 14, 70);
    g.fillStyle = '#8a5a3a'; for (var i = 0; i < 3; i++) g.fillRect(10, 20 + i * 26, 280, 18);
    g.fillStyle = '#6a4228'; g.fillRect(10, 96, 280, 16);
  });

  /* ---------- sonido sintetizado ---------- */
  var actx = null, master = null;
  function audio() {
    if (!actx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { actx = new AC(); master = actx.createGain(); master.connect(actx.destination); } catch (x) { actx = null; return null; }
    }
    if (actx.state === 'suspended' && actx.resume) actx.resume();
    master.gain.value = AJ.volumen / 10;
    return actx;
  }
  function nota(f, cuando, dur, tipo, vol, f2) {
    if (!AJ.sonido) return;
    var c = audio(); if (!c) return;
    var t = c.currentTime + (cuando || 0), o = c.createOscillator(), g = c.createGain();
    o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  var SFX = {
    moneda: function () { nota(988, 0, 0.08, 'square', 0.08); nota(1319, 0.06, 0.22, 'square', 0.08); },
    salto: function () { nota(300, 0, 0.22, 'triangle', 0.18, 700); },
    rampa: function () { nota(260, 0, 0.5, 'sawtooth', 0.08, 1100); nota(520, 0.05, 0.45, 'triangle', 0.12, 1500); },
    golpe: function () { nota(160, 0, 0.35, 'sawtooth', 0.22, 50); nota(90, 0, 0.3, 'square', 0.15, 40); },
    carril: function () { nota(500, 0, 0.06, 'sine', 0.06, 650); },
    tic: function () { nota(660, 0, 0.12, 'square', 0.12); },
    ya: function () { nota(880, 0, 0.12, 'square', 0.14); nota(1320, 0.1, 0.3, 'square', 0.12); },
    mover: function () { nota(700, 0, 0.04, 'triangle', 0.08); },
    ok: function () { nota(660, 0, 0.07, 'triangle', 0.12); nota(990, 0.06, 0.12, 'triangle', 0.12); },
    fin: function () { [784, 659, 523, 392].forEach(function (f, i) { nota(f, i * 0.16, 0.22, 'triangle', 0.18); }); },
    record: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { nota(f, i * 0.11, 0.18, 'square', 0.09); }); }
  };

  /* Música en bucle: melodía y bajo programados por adelantado, solo durante la partida. */
  var MEL = [72, 76, 79, 76, 77, 76, 74, 0, 72, 76, 79, 84, 83, 79, 76, 0, 74, 77, 81, 77, 79, 77, 76, 74, 72, 74, 76, 79, 76, 74, 72, 0];
  var BAJO = [48, 48, 55, 55, 53, 53, 55, 55];
  var musT = 0, musPaso = 0, musTimer = null;
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function musicaPrograma() {
    var c = actx; if (!c) return;
    var negra = 60 / 150 / 2;
    while (musT < c.currentTime + 0.25) {
      var m = MEL[musPaso % MEL.length];
      if (m) nota(midi(m), musT - c.currentTime, negra * 0.9, 'square', 0.035);
      if (musPaso % 4 === 0) nota(midi(BAJO[(musPaso / 4) % BAJO.length]), musT - c.currentTime, negra * 3.5, 'triangle', 0.09);
      if (musPaso % 2 === 1) nota(4000, musT - c.currentTime, 0.03, 'square', 0.012);
      musT += negra; musPaso++;
    }
  }
  function musicaOn() {
    if (!AJ.musica || !AJ.sonido || musTimer) return;
    var c = audio(); if (!c) return;
    musT = c.currentTime + 0.1; musPaso = 0;
    musTimer = setInterval(musicaPrograma, 80);
  }
  function musicaOff() { if (musTimer) { clearInterval(musTimer); musTimer = null; } }

  /* ---------- pantallas ---------- */
  var pantalla = 'inicio';
  function ir(p) {
    pantalla = p;
    mostrar('inicio', p === 'inicio');
    mostrar('pausa', p === 'pausa');
    mostrar('fin', p === 'fin');
    mostrar('ranking', p === 'ranking');
    mostrar('admin', p === 'admin');
    mostrar('pin', p === 'pin');
    if (p !== 'juego' && p !== 'cuenta' && p !== 'pausa') musicaOff();
    if (p === 'inicio') pintarInicio();
  }

  /* ---------- inicio ---------- */
  var inicioSel = 0;
  function pintarInicio() {
    $('b-jugar').className = 'btn grande' + (inicioSel === 0 ? ' sel' : '');
    $('b-ranking').className = 'btn chico' + (inicioSel === 1 ? ' sel' : '');
    $('inicio-ayuda').innerHTML = est.modo === 'tactil' ? 'Tocá JUGAR' : window.Android ? 'Apretá el botón del centro para jugar' : 'Teclado: flechas para moverte · Enter salta · Esc pausa';
  }

  /* =====================================================================
     MOTOR DEL JUEGO
     Mundo: carriles en x = -1, 0, 1 (1 unidad = 1 carril). z = distancia hacia adelante, en metros.
     Proyección: escala s = F / (z + Z0); y en pantalla = HORIZ + s * CAM_H.
     ===================================================================== */
  var cv = $('juego'), ctx = cv.getContext('2d');
  /* Horizonte en y = 690: ahí termina el agua y se apoya la ciudad lejana (fondo.jpg). El puente se dibuja hasta su cima (ZC). */
  var HORIZ = 690, CX = 540, CAM_H = 2.08, Z0 = 3, S0 = 486, F = S0 * Z0, ZLEJOS = 46, ZCERCA = -1.6;
  /* Puente con lomo: el piso sube con K*z*z, así la calzada llega a una cima en ZC y del otro lado baja.
     Lo que está pasando la cima aparece de a poco desde atrás (se recorta en YC). */
  var ZC = 28, K = CAM_H / ((ZC + Z0) * (ZC + Z0) - Z0 * Z0);
  /* Pauli pisa en y = 1700. Los carriles se dibujan un poco más juntos (CARRIL) para que nada quede cortado en los bordes. */
  var CARRIL = 0.82;
  function esc_(z) { return F / (z + Z0); }
  function Y(z, h) { return HORIZ + esc_(z) * (CAM_H - (h || 0) + (z > 0 ? K * z * z : 0)); }
  function yPiso(z) { return Y(z, 0); }
  var YC = Y(ZC, 0);

  var DEF = {
    caja: { ancho: 0.78, alto: 0.72, img: 'caja' },
    valla: { ancho: 0.98, alto: 0.78, img: 'valla' },
    cono: { ancho: 0.46, alto: 0.6, img: 'cono' }
  };
  var SALTO_H = 0.85, SALTO_T = 0.66, RAMPA_H = 1.2, RAMPA_T = 1.15;

  var J = null; /* partida en curso */
  function nuevaPartida() {
    J = {
      d: 0, v: AJ.velInicial, t: 0, vidas: AJ.vidas, monedas: 0,
      carril: 0, px: 0, py: 0, vy: 0, grav: 0, enAire: false, inv: 0, freno: 0, sacudon: 0,
      objs: [], gen: 18, parts: [], paso: 0, fin: '', finT: 0, cuenta: 3.2, inclina: 0, aviso: '', avisoT: 0
    };
  }
  function puntos() { return J ? J.monedas * AJ.puntosMoneda + Math.floor(J.d / 10) * AJ.puntosMetro : 0; }

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function elegir(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function tipoObst() { var r = Math.random(); return r < 0.45 ? 'caja' : r < 0.8 ? 'valla' : 'cono'; }
  function ocupado(carril, desde, hasta) {
    for (var i = 0; i < J.objs.length; i++) {
      var o = J.objs[i];
      if (o.carril === carril && o.pos > desde && o.pos < hasta && o.tipo !== 'moneda') return o;
    }
    return null;
  }
  function filaMonedas(carril, pos, n, arco) {
    for (var i = 0; i < n; i++) {
      var h = 0.5;
      if (arco) { var u = i / (n - 1); h = 0.5 + 4 * u * (1 - u) * (arco - 0.3); }
      J.objs.push({ tipo: 'moneda', carril: carril, pos: pos + i * 1.7, h: h, fase: Math.random() * 6 });
    }
  }
  /* Genera la pista por tramos, siempre unos 75 m por delante de la jugadora. */
  function generar() {
    var dens = (AJ.obstaculos - 1) / 9, mdens = (AJ.monedas - 1) / 9;
    while (J.gen < J.d + ZLEJOS) {
      var hueco = Math.max(J.v * 0.62, (17 - dens * 9) * (0.7 + J.v / AJ.velInicial * 0.3)) * rnd(0.85, 1.25);
      var pos = J.gen + hueco, r = Math.random(), libres = [-1, 0, 1], i, c;
      if (AJ.rampas && r < 0.09) {
        c = elegir(libres);
        J.objs.push({ tipo: 'rampa', carril: c, pos: pos });
        filaMonedas(c, pos + 3, 9, RAMPA_H);
        J.gen = pos + 20;
        continue;
      }
      var cuantos = r < 0.55 - dens * 0.2 ? 1 : (r < 0.93 ? 2 : 3);
      if (J.v < AJ.velInicial + 2 && cuantos === 3) cuantos = 2;
      libres.sort(function () { return Math.random() - 0.5; });
      var tapados = libres.slice(0, cuantos), libre = libres[cuantos];
      for (i = 0; i < tapados.length; i++) {
        var tipo = cuantos === 3 ? elegir(['caja', 'cono', 'valla']) : tipoObst();
        J.objs.push({ tipo: tipo, carril: tapados[i], pos: pos });
      }
      /* monedas: en el carril libre, o en arco sobre un obstáculo */
      if (Math.random() < 0.35 + mdens * 0.6) {
        if (libre !== undefined && Math.random() < 0.65) filaMonedas(libre, pos - 6, 4 + Math.round(mdens * 4), 0);
        else filaMonedas(tapados[0], pos - 3.4, 5, SALTO_H);
      }
      J.gen = pos;
    }
  }

  function saltar() {
    if (!J || J.enAire) return;
    J.enAire = true; J.vy = 4 * SALTO_H / SALTO_T; J.grav = 8 * SALTO_H / (SALTO_T * SALTO_T);
    SFX.salto();
  }
  function bajar() { if (J && J.enAire && J.vy > -8) J.vy = -12; }
  function mover(dir) {
    if (!J) return;
    var n = Math.max(-1, Math.min(1, J.carril + dir));
    if (n !== J.carril) { J.carril = n; J.inclina = dir; SFX.carril(); }
  }
  function particulas(x, y, color, n) {
    for (var i = 0; i < n; i++) J.parts.push({ x: x, y: y, vx: rnd(-500, 500), vy: rnd(-900, -200), v: 0.7, c: color });
  }

  function paso(dt) {
    if (pantalla === 'cuenta') {
      var antes = Math.ceil(J.cuenta);
      J.cuenta -= dt;
      if (Math.ceil(J.cuenta) !== antes && J.cuenta > 0) SFX.tic();
      if (J.cuenta <= 0) { SFX.ya(); J.aviso = '¡YA!'; J.avisoT = 0.8; ir('juego'); musicaOn(); }
      J.paso += dt * 3;
      return;
    }
    if (pantalla !== 'juego') return;
    if (J.fin) {
      J.finT -= dt; J.v *= Math.pow(0.05, dt);
      J.d += J.v * dt;
      if (J.finT <= 0) terminar();
      return;
    }
    J.t += dt;
    J.v = Math.min(AJ.velMax, J.v + AJ.acelera * dt);
    var vel = J.v * (J.freno > 0 ? 0.55 : 1);
    J.freno = Math.max(0, J.freno - dt);
    J.d += vel * dt;
    J.paso += dt * (7 + vel * 0.25);
    J.inv = Math.max(0, J.inv - dt);
    J.sacudon = Math.max(0, J.sacudon - dt);
    J.avisoT = Math.max(0, J.avisoT - dt);
    J.inclina *= Math.pow(0.002, dt);
    /* carril */
    var dx = J.carril - J.px;
    J.px += Math.max(-dt * 11, Math.min(dt * 11, dx));
    /* salto */
    if (J.enAire) {
      J.py += J.vy * dt; J.vy -= J.grav * dt;
      if (J.py <= 0) { J.py = 0; J.vy = 0; J.enAire = false; }
    }
    generar();
    /* colisiones */
    var vivos = [];
    for (var i = 0; i < J.objs.length; i++) {
      var o = J.objs[i], z = o.pos - J.d;
      if (o.vuela) { o.vt += dt; if (o.vt > 0.8) continue; }
      if (z < -2) continue;
      var mismo = Math.abs(J.px - o.carril) < 0.5;
      if (o.tipo === 'moneda' && !o.tomada) {
        if (mismo && Math.abs(z) < 0.7 && Math.abs(J.py + 0.5 - o.h) < 1.0) {
          o.tomada = true; J.monedas++; SFX.moneda();
          particulas(CX + o.carril * CARRIL * S0, yPiso(0) - (o.h) * S0, '#ffd84a', 6);
          continue;
        }
      } else if (o.tipo === 'rampa') {
        if (mismo && z < 0.8 && z > -1.2 && J.py < 0.3 && !o.usada) {
          o.usada = true; J.enAire = true; J.py = 0.05;
          J.vy = 4 * RAMPA_H / RAMPA_T; J.grav = 8 * RAMPA_H / (RAMPA_T * RAMPA_T);
          SFX.rampa();
        }
      } else if (DEF[o.tipo] && !o.vuela) {
        if (mismo && z < 0.32 && z > -0.42 && J.py < DEF[o.tipo].alto * 0.75 && J.inv <= 0) {
          golpe(o);
        }
      }
      vivos.push(o);
    }
    J.objs = vivos;
    if (AJ.segundos > 0 && J.t >= AJ.segundos && !J.fin) { J.fin = '¡Tiempo!'; J.finT = 1.4; SFX.fin(); }
  }
  function golpe(o) {
    o.vuela = true; o.vt = 0; o.dir = J.px > o.carril ? -1 : 1;
    J.vidas--; J.inv = 1.6; J.freno = 0.9; J.sacudon = 0.4;
    SFX.golpe();
    if (J.vidas <= 0) { J.fin = '¡Ay, chocaste!'; J.finT = 1.5; J.inv = 9; setTimeout(SFX.fin, 300); }
  }

  /* ---------- dibujo ---------- */
  var gradCalle = null, gradVereda = null, gradAgua = null;
  function gradientes() {
    gradCalle = ctx.createLinearGradient(0, YC, 0, 1920);
    gradCalle.addColorStop(0, '#a796b4'); gradCalle.addColorStop(0.15, '#7a6a8c'); gradCalle.addColorStop(1, '#4e4360');
    gradVereda = ctx.createLinearGradient(0, YC, 0, 1920);
    gradVereda.addColorStop(0, '#e6cbd8'); gradVereda.addColorStop(0.15, '#c9a8bf'); gradVereda.addColorStop(1, '#a1809c');
    gradAgua = ctx.createLinearGradient(0, HORIZ, 0, 1920);
    gradAgua.addColorStop(0, '#bfe6f2'); gradAgua.addColorStop(0.12, '#6fc0dc'); gradAgua.addColorStop(1, '#1d6fa3');
  }
  /* Banda del piso entre z1 y z2; se parte en tramos para que siga la curva del puente. */
  function quad(x1a, x1b, z1, x2a, x2b, z2, h1, h2) {
    h1 = h1 || 0; h2 = h2 === undefined ? h1 : h2;
    var n = Math.max(1, Math.ceil(Math.abs(z2 - z1) / 2.5)), i, t, z, sc, izq = [], der = [];
    for (i = 0; i <= n; i++) {
      t = i / n; z = z1 + (z2 - z1) * t; sc = esc_(z);
      var y = Y(z, h1 + (h2 - h1) * t);
      izq.push([CX + (x1a + (x2a - x1a) * t) * sc, y]); der.push([CX + (x1b + (x2b - x1b) * t) * sc, y]);
    }
    ctx.beginPath(); ctx.moveTo(izq[0][0], izq[0][1]);
    for (i = 1; i <= n; i++) ctx.lineTo(izq[i][0], izq[i][1]);
    for (i = n; i >= 0; i--) ctx.lineTo(der[i][0], der[i][1]);
    ctx.closePath(); ctx.fill();
  }
  /* Puente sobre la bahía: agua que se mueve, calzada con líneas de carril, veredas y baranda. Todo llega hasta la cima (ZC). */
  var BORDE = 2.5, CALZ = 1.62;
  /* El puente sigue después de la cima: baja a un tramo más bajo y llega derecho hasta la ciudad, con sus torres. */
  var BAJA = 3;
  function Yb(z, h) { return HORIZ + esc_(z) * (CAM_H + BAJA - h); }
  function tira(xa, xb, ha, hb, za, zb, color) {
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(CX + xa * esc_(za), Yb(za, ha)); ctx.lineTo(CX + xb * esc_(za), Yb(za, hb));
    ctx.lineTo(CX + xb * esc_(zb), Yb(zb, hb)); ctx.lineTo(CX + xa * esc_(zb), Yb(zb, ha)); ctx.closePath(); ctx.fill();
  }
  function puenteLejos() {
    var za = 36, zb = 900;
    tira(-BORDE, BORDE, 0, 0, za, zb, '#c3aecb');
    tira(-CALZ, CALZ, 0, 0, za, zb, '#8d80a3');
    [-1, 1].forEach(function (l) { tira(l * BORDE, l * BORDE, 0.85, 1.05, za, zb, ACERO); });
    [70, 150, 300].forEach(function (z) {
      var sc = esc_(z), yb = Yb(z, 0), yt = Yb(z, TH), w = Math.max(2, 0.42 * sc);
      ctx.fillStyle = '#6f9c8a';
      ctx.fillRect(CX - TX * sc - w / 2, yt, w, yb - yt); ctx.fillRect(CX + TX * sc - w / 2, yt, w, yb - yt);
      ctx.fillRect(CX - TX * sc, yt, 2 * TX * sc, Math.max(1, 0.45 * sc));
      ctx.fillRect(CX - TX * sc, Yb(z, TH - 2.4), 2 * TX * sc, Math.max(1, 0.45 * sc));
    });
    /* cables entre torres lejanas */
    ctx.strokeStyle = '#6f9c8a'; ctx.lineWidth = 1.5;
    [[36, 70], [70, 150], [150, 300], [300, 500]].forEach(function (t) {
      [-1, 1].forEach(function (l) {
        ctx.beginPath();
        for (var j = 0; j <= 10; j++) { var z = t[0] + (t[1] - t[0]) * j / 10, u = j / 5 - 1, h = 1.4 + (TH - 1.6) * u * u; if (j === 0 && t[0] === 36) h = 1.4 + (TH - 1.6) * 0.2; var q = [CX + l * TX * esc_(z), Yb(z, h)]; if (j) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
        ctx.stroke();
      });
    });
  }
  function dibujarPiso(d) {
    ctx.fillStyle = gradAgua; ctx.fillRect(0, HORIZ, 1080, 1920 - HORIZ);
    /* bruma suave donde el agua toca la orilla de la ciudad */
    var gb = ctx.createLinearGradient(0, HORIZ - 10, 0, HORIZ + 40);
    gb.addColorStop(0, 'rgba(225,240,250,0)'); gb.addColorStop(0.3, 'rgba(225,240,250,.7)'); gb.addColorStop(1, 'rgba(225,240,250,0)');
    ctx.fillStyle = gb; ctx.fillRect(0, HORIZ - 10, 1080, 50);
    var k, z, per, off, x;
    /* brillos del agua, en un plano plano bien abajo del puente */
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    per = 3; off = d % per;
    for (k = 0; k < 40; k++) {
      z = k * per - off + 2; var sa = esc_(z), ya = HORIZ + sa * (CAM_H + 9);
      if (ya > 1920) continue;
      for (var m = 0; m < 4; m++) {
        x = (azar(k * 7 + m + Math.floor((d - off) / per) * 5) - 0.5) * 70; if (Math.abs(x) < 3) continue;
        ctx.fillRect(CX + x * sa, ya, 1.4 * sa, Math.max(1, 0.07 * sa));
      }
    }
    puenteLejos();
    /* veredas y calzada */
    ctx.fillStyle = gradVereda; quad(-BORDE, BORDE, ZCERCA, -BORDE, BORDE, ZC);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; quad(-CALZ - 0.08, -CALZ, ZCERCA, -CALZ - 0.08, -CALZ, ZC); quad(CALZ, CALZ + 0.08, ZCERCA, CALZ, CALZ + 0.08, ZC);
    ctx.fillStyle = gradCalle; quad(-CALZ, CALZ, ZCERCA, -CALZ, CALZ, ZC);
    /* juntas de las veredas que avanzan */
    per = 1.5; off = d % per; ctx.fillStyle = 'rgba(90,50,90,.18)';
    for (k = 0; k < 22; k++) { z = k * per - off; if (z < ZCERCA || z > ZC) continue; quad(-BORDE, -CALZ - 0.08, z, -BORDE, -CALZ - 0.08, z + 0.07); quad(CALZ + 0.08, BORDE, z, CALZ + 0.08, BORDE, z + 0.07); }
    /* líneas entre carriles */
    per = 4; off = d % per; ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (k = 0; k < 9; k++) {
      z = k * per - off; if (z + 1.8 < ZCERCA || z > ZC) continue;
      var z1 = Math.max(ZCERCA, z), z2 = Math.min(ZC, z + 1.8);
      quad(-0.44, -0.38, z1, -0.44, -0.38, z2); quad(0.38, 0.44, z1, 0.38, 0.44, z2);
    }
    /* baranda: cordón, parantes que avanzan y pasamanos */
    ctx.fillStyle = '#b86a8e'; quad(-BORDE - 0.12, -BORDE, ZCERCA, -BORDE - 0.12, -BORDE, ZC, 0.12); quad(BORDE, BORDE + 0.12, ZCERCA, BORDE, BORDE + 0.12, ZC, 0.12);
    per = 1.2; off = d % per; ctx.fillStyle = '#f3e6f0';
    for (k = 0; k < 26; k++) {
      z = k * per - off; if (z < ZCERCA || z > ZC) continue;
      pared(-BORDE, z, z + 0.1, 0.12, 0.95); pared(BORDE, z, z + 0.1, 0.12, 0.95);
    }
    ctx.fillStyle = ACERO;
    pared(-BORDE, ZCERCA, ZC, 0.88, 1.02); pared(BORDE, ZCERCA, ZC, 0.88, 1.02);
  }
  /* Azar fijo por posición: la misma cuadra siempre se ve igual. */
  function azar(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  /* Recorre los elementos que se repiten cada "per" metros y están a la vista. */
  function cada(d, per, off, fn) {
    var i = Math.floor((d - 3 - off) / per), z;
    for (; ; i++) { z = i * per + off - d; if (z > ZLEJOS) break; if (z > -2.4) fn(z, i); }
  }
  /* Faroles sobre la baranda y torres del puente con sus cables. */
  var TORRE = 34, TX = 2.95, TH = 8.2;
  /* Torre de acero verde: patas que se afinan hacia arriba, remate en punta, un arco que cruza la calle y bandas de remaches. */
  var ACERO = '#5e8f7c', ACERO_O = '#3d6657', ACERO_C = '#9cc9b2';
  function torre(z) {
    var s = esc_(z), yb = Y(z, 0), yt = Y(z, TH), wb = 0.62 * s, wt = 0.34 * s, i, lado, x, k;
    for (i = 0; i < 2; i++) {
      lado = i ? 1 : -1; x = CX + lado * TX * s;
      ctx.fillStyle = ACERO_O; poli([[x - wb / 2 - lado * wb * 0.3, yb], [x - wt / 2 - lado * wt * 0.3, yt], [x - wt / 2, yt], [x - wb / 2, yb]]);
      ctx.fillStyle = ACERO; poli([[x - wb / 2, yb], [x - wt / 2, yt], [x + wt / 2, yt], [x + wb / 2, yb]]);
      ctx.fillStyle = 'rgba(255,255,255,.16)'; poli([[x - wb / 2, yb], [x - wt / 2, yt], [x - wt / 4, yt], [x - wb / 4, yb]]);
      /* bandas de remaches */
      ctx.fillStyle = ACERO_O;
      for (k = 1; k < 6; k++) { var yk = yb + (yt - yb) * k / 6, wk = wb + (wt - wb) * k / 6; ctx.fillRect(x - wk / 2, yk, wk, Math.max(1, 0.07 * s)); }
      /* remate en punta con farolito */
      ctx.fillStyle = ACERO; poli([[x - wt * 0.6, yt], [x, yt - 0.9 * s], [x + wt * 0.6, yt]]);
      ctx.fillStyle = '#ffe39a'; ctx.beginPath(); ctx.arc(x, yt - 0.95 * s, Math.max(1.5, 0.09 * s), 0, 7); ctx.fill();
    }
    /* arco que cruza por arriba de la calle y viga recta más abajo */
    var ya = Y(z, TH - 0.6), r = TX * s, g = Math.max(2, 0.32 * s);
    ctx.strokeStyle = ACERO; ctx.lineWidth = g; ctx.beginPath();
    ctx.moveTo(CX - r, ya + 0.9 * s); ctx.quadraticCurveTo(CX, ya - 1.1 * s, CX + r, ya + 0.9 * s); ctx.stroke();
    ctx.strokeStyle = ACERO_O; ctx.lineWidth = Math.max(1, g * 0.3); ctx.beginPath();
    ctx.moveTo(CX - r, ya + 0.9 * s + g * 0.6); ctx.quadraticCurveTo(CX, ya - 1.1 * s + g * 0.6, CX + r, ya + 0.9 * s + g * 0.6); ctx.stroke();
    var y1 = Y(z, TH - 2.6), y2 = Y(z, TH - 3.0);
    ctx.fillStyle = ACERO; ctx.fillRect(CX - r, y1, 2 * r, y2 - y1);
    ctx.fillStyle = ACERO_O; ctx.fillRect(CX - r, y2, 2 * r, Math.max(1, 0.06 * s));
  }
  /* Cable principal entre dos torres, con tensores verticales; lo que pasa la cima se recorta. */
  function cables(d, lejos) {
    var i0 = Math.floor((d - 4) / TORRE), i, j, lado, za, zb, z, h, n = 16, p;
    ctx.strokeStyle = ACERO_O; ctx.lineCap = 'round';
    for (i = i0; i * TORRE - d < ZLEJOS; i++) {
      za = i * TORRE - d; zb = za + TORRE;
      for (lado = -1; lado <= 1; lado += 2) {
        var pts = [];
        for (j = 0; j <= n; j++) {
          z = za + (zb - za) * j / n; if (z < ZCERCA - 1 || z > ZLEJOS) continue;
          var t = j / n * 2 - 1; h = 1.4 + (TH - 1.6) * t * t;
          pts.push([P(lado * TX, z, h), P(lado * TX, z, 1.0), z]);
        }
        /* de cerca: hasta la cima sin recorte; de lejos: lo que pasa la cima, recortado */
        if (lejos) pts = pts.filter(function (q, k) { return q[2] > ZC || (pts[k + 1] && pts[k + 1][2] > ZC); });
        else pts = pts.filter(function (q, k) { return q[2] <= ZC || (pts[k - 1] && pts[k - 1][2] <= ZC); });
        if (pts.length < 2) continue;
        ctx.lineWidth = Math.max(2, 0.07 * esc_(Math.max(0, pts[0][2])));
        ctx.beginPath(); ctx.moveTo(pts[0][0][0], pts[0][0][1]);
        for (j = 1; j < pts.length; j++) ctx.lineTo(pts[j][0][0], pts[j][0][1]);
        ctx.stroke();
        ctx.lineWidth = 2;
        for (j = 1; j < pts.length - 1; j++) { p = pts[j]; if (p[2] > ZC) continue; ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); ctx.lineTo(p[1][0], p[1][1]); ctx.stroke(); }
      }
    }
  }
  function decorados(d) {
    var l = [];
    cada(d, 12, 0, function (z) {
      l.push({ z: z, x: -BORDE - 0.1, img: IMG.farol, w: 0.72, h: 2.6 });
      l.push({ z: z + 6, x: BORDE + 0.1, img: IMG.farol, w: 0.72, h: 2.6, espejo: true });
    });
    cada(d, TORRE, 0, function (z) { l.push({ z: z, fn: torre }); });
    return l;
  }
  /* Frentes de edificios con locales y toldos, en perspectiva, a cada lado de la vereda. */
  var PAREDES = ['#f4c6d8', '#d9c4f2', '#ffd9b3', '#c8ecd9', '#fff0c2', '#bfe0f5', '#f2b6c6', '#e6d3ff'];
  var TOLDOS = [['#7a3fd0', '#fff'], ['#e0409a', '#fff'], ['#1fa59a', '#fff'], ['#f08a24', '#fff6e0'], ['#3a6fd8', '#fff']];
  function P(x, z, h) { return [CX + x * esc_(z), Y(z, h)]; }
  function poli(pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); ctx.fill(); }
  /* Plano vertical paralelo a la calle: en x, de z1 a z2 y de altura h1 a h2. */
  function pared(x, z1, z2, h1, h2) {
    var n = Math.max(1, Math.ceil((z2 - z1) / 2.5)), i, a = [], b = [];
    for (i = 0; i <= n; i++) { var z = z1 + (z2 - z1) * i / n; a.push(P(x, z, h1)); b.unshift(P(x, z, h2)); }
    poli(a.concat(b));
  }
  /* Edificios dibujados por código como cajas: frente, pared del costado que mira a la cámara, cornisa y toldo que sobresalen,
     vidriera iluminada y ventanas con macetero. Entre edificio y edificio queda un pasaje angosto, así se ve el volumen. */
  var CASAS = [
    ['#f6c9d6', '#c9909f', '#e0409a'], ['#dccbf3', '#a491c4', '#7a3fd0'], ['#ffdcb8', '#c99b72', '#f08a24'],
    ['#cfeadb', '#93b8a3', '#1fa59a'], ['#fff1c9', '#cdb98a', '#e0409a'], ['#c9e2f6', '#8eaac4', '#3a6fd8'], ['#f3d0e8', '#b98fae', '#9b4fd8']
  ];
  function color(c, a) { ctx.fillStyle = c; ctx.globalAlpha = a === undefined ? 1 : a; }
  function casa(lado, za, zb, H, n) {
    var X = lado * 4.3, D = lado * 7, out = -lado, pal = CASAS[n % CASAS.length], k, f, w = zb - za;
    za = Math.max(za, -1.5); if (zb <= za) return;
    /* pared del costado (la que mira a la cámara), más oscura, con dos ventanas */
    if (za > -1.4) {
      color(pal[1]); poli([P(X, za, 0), P(X, za, H), P(X + D, za, H), P(X + D, za, 0)]);
      color('rgba(60,40,90,.35)'); for (f = 3.4; f + 1.3 < H - 0.6; f += 2.2) { poli([P(X + lado * 1.2, za, f), P(X + lado * 1.2, za, f + 1.2), P(X + lado * 2.1, za, f + 1.2), P(X + lado * 2.1, za, f)]); }
    }
    /* frente */
    color(pal[0]); pared(X, za, zb, 0, H);
    color('rgba(90,60,110,.22)'); pared(X, za, zb, 0, 0.35);
    /* columnas en las esquinas */
    color('rgba(255,255,255,.45)'); pared(X, za, za + 0.3, 0.35, H - 0.5); pared(X, zb - 0.3, zb, 0.35, H - 0.5);
    /* vidriera iluminada con marco y puerta en el medio */
    var v1 = za + 0.6, v2 = zb - 0.6, m = (za + zb) / 2;
    if (v2 > v1) {
      color('#5b3f78'); pared(X, v1, v2, 0.4, 2.45);
      color('#ffd98f'); pared(X, v1 + 0.1, v2 - 0.1, 0.5, 2.35);
      color('rgba(255,170,90,.55)'); pared(X, v1 + 0.1, v2 - 0.1, 0.5, 1.1);
      color('#5b3f78'); for (k = v1 + 1.4; k < v2 - 0.5; k += 1.4) pared(X, k, k + 0.08, 0.5, 2.35);
      color(pal[2]); pared(X, m - 0.55, m + 0.55, 0.4, 2.4);
      color('rgba(255,255,255,.35)'); pared(X, m - 0.4, m + 0.4, 1.3, 2.25);
    }
    /* cartel */
    color(pal[2]); pared(X, m - 1.4, m + 1.4, 2.55, 2.95);
    color('#fff'); pared(X, m - 1.2, m + 1.2, 2.68, 2.82);
    /* toldo a rayas que sale hacia la calle, con su faldón */
    var t1 = za + 0.4, t2 = zb - 0.4, nt = Math.max(4, Math.round((t2 - t1) / 0.55)), pz = (t2 - t1) / nt, xo = X + out * 1.1;
    for (k = 0; k < nt; k++) {
      var a = t1 + k * pz, b = a + pz;
      color(k % 2 ? '#fff6fa' : pal[2]); poli([P(X, a, 3.25), P(xo, a, 2.65), P(xo, b, 2.65), P(X, b, 3.25)]);
      color(k % 2 ? '#f0dde8' : pal[1]); poli([P(xo, a, 2.65), P(xo, a, 2.4), P(xo, b, 2.4), P(xo, b, 2.65)]);
    }
    color('rgba(40,20,60,.18)'); poli([P(X, t1, 0.02), P(xo, t1, 0.02), P(xo, t2, 0.02), P(X, t2, 0.02)]);
    /* pisos de arriba: ventanas con marco, vidrio celeste y macetero con flores */
    for (f = 3.7; f + 1.5 < H - 0.6; f += 2.2) {
      for (k = za + 0.9; k + 1 < zb - 0.6; k += 1.9) {
        color('#fff8f0'); pared(X, k - 0.08, k + 1.08, f - 0.08, f + 1.48);
        color('#7fa9de'); pared(X, k, k + 1, f, f + 1.4);
        color('rgba(255,255,255,.45)'); pared(X, k + 0.1, k + 0.45, f + 0.75, f + 1.3);
        color('#fff8f0'); pared(X, k + 0.47, k + 0.53, f, f + 1.4);
        color('#8a5a3a'); poli([P(X, k - 0.1, f - 0.05), P(X + out * 0.25, k - 0.1, f - 0.05), P(X + out * 0.25, k + 1.1, f - 0.05), P(X, k + 1.1, f - 0.05)]);
        color(((k * 7 + f) | 0) % 2 ? '#ff7ac8' : '#b47cf0'); poli([P(X + out * 0.22, k - 0.05, f + 0.02), P(X + out * 0.22, k - 0.05, f + 0.22), P(X + out * 0.22, k + 1.05, f + 0.22), P(X + out * 0.22, k + 1.05, f + 0.02)]);
      }
    }
    /* cornisa que sobresale, con su parte de abajo en sombra */
    var xc = X + out * 0.3;
    color(pal[1]); poli([P(X, za, H - 0.45), P(xc, za, H - 0.45), P(xc, zb, H - 0.45), P(X, zb, H - 0.45)]);
    color('#fffaf2'); poli([P(xc, za, H - 0.45), P(xc, za, H), P(xc, zb, H), P(xc, zb, H - 0.45)]);
    /* bruma de lo lejano sobre todo el edificio */
    var br = bruma(za + w / 2);
    if (br > 0.02) { color(BRUMA, br); pared(X, za, zb, 0, H + 0.05); if (za > -1.4) poli([P(X, za, 0), P(X, za, H), P(X + D, za, H), P(X + D, za, 0)]); }
    ctx.globalAlpha = 1;
  }
  function edificios(d) {
    var per = 8;
    ctx.fillStyle = 'rgba(50,25,70,.16)'; quad(-4.3, -3.9, ZCERCA, -4.3, -3.9, ZLEJOS); quad(3.9, 4.3, ZCERCA, 3.9, 4.3, ZLEJOS);
    [-1, 1].forEach(function (lado) {
      var off = lado > 0 ? 4 : 0, l = [], i;
      for (i = Math.floor((d - per - off) / per); ; i++) { var z0 = i * per + off - d; if (z0 > ZLEJOS) break; if (z0 + per > -1.5) l.push([z0, i]); }
      l.reverse().forEach(function (e) {
        var n = e[1] * 2 + (lado > 0 ? 1 : 0), r = azar(n + 77);
        casa(lado, e[0], e[0] + per - 0.7, 5.3 + Math.floor(r * 3) * 2.2, Math.floor(azar(n + 3) * 97));
      });
    });
  }
  function sprite(img, x, z, w, h, alt, espejo, alfa) {
    if (z < ZCERCA - 2 || z > ZLEJOS) return;
    var s = esc_(z), W = w * s, H = h * s, sx = CX + x * s, sy = Y(z, alt);
    if (sy - H > 1920 || W < 1) return;
    var a = Math.min(1, (ZLEJOS - z) / 6) * (alfa === undefined ? 1 : alfa);
    if (a <= 0) return;
    ctx.globalAlpha = a;
    var b = lista(img) ? bruma(z) : 0, x0 = sx - W / 2;
    if (espejo) { ctx.save(); ctx.translate(sx, 0); ctx.scale(-1, 1); x0 = -W / 2; }
    ctx.drawImage(img, x0, sy - H, W, H);
    if (b > 0.02) { ctx.globalAlpha = a * b; ctx.drawImage(tinte(img, BRUMA), x0, sy - H, W, H); }
    if (espejo) ctx.restore();
    ctx.globalAlpha = 1;
  }
  function sombra(x, z, w, alt) {
    if (z > ZLEJOS - 5) return;
    var s = esc_(z), y = yPiso(z), k = Math.max(0.35, 1 - (alt || 0) * 0.25);
    ctx.fillStyle = 'rgba(30,10,40,' + (0.32 * k) + ')';
    ctx.beginPath();
    if (ctx.ellipse) ctx.ellipse(CX + x * s, y, w * s * 0.55 * k, w * s * 0.14 * k, 0, 0, Math.PI * 2);
    else ctx.arc(CX + x * s, y, w * s * 0.4 * k, 0, 7);
    ctx.fill();
  }
  function dibujarRampa(o, z) {
    var c = o.carril * CARRIL, zf = z + 2.4;
    ctx.fillStyle = '#2a2f4a'; quad(c - 0.42, c + 0.42, z, c - 0.42, c + 0.42, zf, 0, 0.45);
    ctx.fillStyle = '#f2b51f'; quad(c - 0.42, c - 0.34, z, c - 0.42, c - 0.34, zf, 0, 0.45); quad(c + 0.34, c + 0.42, z, c + 0.34, c + 0.42, zf, 0, 0.45);
    ctx.fillStyle = 'rgba(80,220,255,' + (0.7 + 0.3 * Math.sin(Date.now() / 120)) + ')';
    for (var i = 0; i < 2; i++) {
      var za = z + 0.5 + i * 0.9, zb = za + 0.45, ha = 0.45 * (za - z) / 2.4, hb = 0.45 * (zb - z) / 2.4;
      var sA = esc_(za), sB = esc_(zb), yA = Y(za, ha), yB = Y(zb, hb), ym = (yA + yB) / 2, sm = (sA + sB) / 2;
      ctx.beginPath();
      ctx.moveTo(CX + (c - 0.26) * sA, yA); ctx.lineTo(CX + c * sB, yB); ctx.lineTo(CX + (c + 0.26) * sA, yA);
      ctx.lineTo(CX + (c + 0.26) * sm, ym + (yA - yB) * 0.6); ctx.lineTo(CX + c * (sm + sB) / 2, yB + (yA - yB) * 0.55); ctx.lineTo(CX + (c - 0.26) * sm, ym + (yA - yB) * 0.6);
      ctx.closePath(); ctx.fill();
    }
  }
  function dibujarMoneda(o, z) {
    var s = esc_(z), sx = CX + o.carril * CARRIL * s, sy = Y(z, o.h), R = 0.21 * s;
    var giro = Math.abs(Math.cos(Date.now() / 260 + o.fase));
    var a = Math.min(1, (ZLEJOS - z) / 6); if (a <= 0) return;
    ctx.globalAlpha = a;
    ctx.drawImage(MONEDA, sx - R * Math.max(0.18, giro), sy - R, 2 * R * Math.max(0.18, giro), 2 * R);
    ctx.globalAlpha = 1;
  }
  /* Pauli: 4 cuadros de carrera que avanzan con la velocidad, y uno de salto en el aire. */
  function dibujarNena() {
    var img = IMG['pauli-corre'];
    if (!lista(img)) return;
    var fw = img.naturalWidth / 5, fh = img.naturalHeight, H = 1.1 * S0, W = H * fw / fh;
    var x = CX + J.px * CARRIL * S0, yb = yPiso(0) - J.py * S0;
    var cuadro = J.enAire ? 4 : (pantalla === 'juego' && !J.fin ? Math.floor(J.paso) % 4 : 0);
    sombra(J.px * CARRIL, 0, 0.7, J.py);
    if (J.inv > 0 && !J.fin && Math.floor(J.inv * 12) % 2 === 0) return;
    ctx.save();
    ctx.translate(x, yb);
    ctx.rotate(J.inclina * -0.1 + (J.fin && J.vidas <= 0 ? 0.25 : 0));
    /* el cuadro de salto se dibuja un poco más arriba: las piernas van recogidas */
    ctx.drawImage(img, cuadro * fw, 0, fw, fh, -W / 2, -H - (cuadro === 4 ? H * 0.05 : 0), W, H);
    ctx.restore();
  }
  function textoBorde(t, x, y, tam, color, borde, alin) {
    ctx.font = '700 ' + tam + 'px Fredoka, Roboto, Arial, sans-serif';
    ctx.textAlign = alin || 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(6, tam * 0.16); ctx.strokeStyle = borde;
    ctx.strokeText(t, x, y); ctx.fillStyle = color; ctx.fillText(t, x, y);
  }
  function pastilla(x, y, w, h) {
    ctx.fillStyle = 'rgba(30,20,70,.72)'; ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 4;
    var r = h / 2;
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(x + r, y + h); ctx.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  function hud() {
    /* corazones */
    pastilla(150, 62, 70 + AJ.vidas * 82, 104);
    for (var i = 0; i < AJ.vidas; i++) ctx.drawImage(i < J.vidas ? CORAZON : CORAZON_VACIO, 205 + i * 82, 72, 76, 68 + 16);
    if (lista(IMG.avatar)) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(130, 114, 96, 0, 7); ctx.fill();
      ctx.fillStyle = '#a45ae8'; ctx.beginPath(); ctx.arc(130, 114, 90, 0, 7); ctx.fill();
      ctx.drawImage(IMG.avatar, 44, 28, 172, 172);
    }
    /* monedas y puntos */
    pastilla(700, 62, 340, 104);
    ctx.drawImage(MONEDA, 680, 44, 140, 140);
    textoBorde(String(J.monedas), 925, 116, 64, '#fff', '#2a1660');
    textoBorde(puntos() + ' pts', 1040, 220, 62, '#ffe680', '#5a2a00', 'right');
    /* tiempo */
    if (AJ.segundos > 0) {
      var resta = Math.max(0, Math.ceil(AJ.segundos - J.t)), m = Math.floor(resta / 60), sg = resta % 60;
      textoBorde(m + ':' + (sg < 10 ? '0' : '') + sg, 130, 270, 64, resta <= 10 ? '#ff7a9a' : '#fff', '#2a1660');
    }
    if (est.modo === 'tactil') { pastilla(950, 1780, 100, 100); ctx.fillStyle = '#fff'; ctx.fillRect(983, 1808, 12, 44); ctx.fillRect(1005, 1808, 12, 44); }
  }
  function dibujar() {
    var q = AJ.calidad / 100;
    if (cv.width !== Math.round(1080 * q)) { cv.width = Math.round(1080 * q); cv.height = Math.round(1920 * q); gradientes(); }
    if (!gradCalle) gradientes();
    ctx.setTransform(q, 0, 0, q, 0, 0);
    if (J && J.sacudon > 0) ctx.translate(rnd(-1, 1) * 22 * J.sacudon / 0.4, rnd(-1, 1) * 14 * J.sacudon / 0.4);
    var d = J ? J.d : (Date.now() / 1000) * 6;
    /* cielo y ciudad */
    /* la base de la ciudad se apoya justo donde termina la calle */
    if (lista(IMG.fondo)) ctx.drawImage(IMG.fondo, 0, 0, 1080, HORIZ + 14);
    else { ctx.fillStyle = '#9ad0ff'; ctx.fillRect(0, 0, 1080, HORIZ); }
    dibujarPiso(d);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 1080, YC); ctx.clip(); cables(d, true); ctx.restore();
    cables(d, false);
    /* bruma solo sobre el piso lejano, para que la calle se funda con la base de la ciudad */
    if (!J) return;
    /* objetos de lejos a cerca, con la nena intercalada */
    var todo = decorados(d), i, o, z;
    for (i = 0; i < J.objs.length; i++) { o = J.objs[i]; if (!o.tomada && o.pos - J.d > ZCERCA - 1.5) todo.push({ o: o, z: o.pos - J.d }); }
    todo.sort(function (a, b) { return b.z - a.z; });
    var nena = false, recorte = false;
    for (i = 0; i < todo.length; i++) {
      var e = todo[i];
      /* lo que está pasando la cima se dibuja recortado: asoma desde atrás del lomo */
      if (e.z > ZC && !recorte) { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 1080, YC); ctx.clip(); recorte = true; }
      if (e.z <= ZC && recorte) { ctx.restore(); recorte = false; }
      if (e.fn) { e.fn(e.z); continue; }
      if (!nena && e.z < -0.1) { dibujarNena(); nena = true; }
      if (e.img) { if (!e.sinSombra) sombra(e.x + (e.x > 0 ? -0.25 : 0.25), e.z - 0.2, e.w * 0.9, 1.4); sprite(e.img, e.x, e.z, e.w, e.h, 0, e.espejo); continue; }
      o = e.o; z = e.z;
      if (o.tipo === 'moneda') dibujarMoneda(o, z);
      else if (o.tipo === 'rampa') dibujarRampa(o, z);
      else {
        var def = DEF[o.tipo], img = IMG[def.img];
        if (!lista(img)) continue;
        var h = def.ancho * img.naturalHeight / img.naturalWidth;
        if (o.vuela) {
          var t = o.vt, s = esc_(z);
          ctx.save(); ctx.translate(CX + (o.carril * CARRIL + o.dir * t * 1.6) * s, yPiso(z) - (t * 5 - t * t * 6) * s);
          ctx.rotate(o.dir * t * 6); ctx.globalAlpha = Math.max(0, 1 - t / 0.8);
          ctx.drawImage(img, -def.ancho * s / 2, -h * s, def.ancho * s, h * s); ctx.restore(); ctx.globalAlpha = 1;
        } else { sombra(o.carril * CARRIL, z, def.ancho, 0); sprite(img, o.carril * CARRIL, z, def.ancho, h, 0); }
      }
    }
    if (recorte) ctx.restore();
    if (!nena) dibujarNena();
    /* partículas */
    for (i = J.parts.length - 1; i >= 0; i--) {
      var p = J.parts[i]; p.v -= 1 / 60; if (p.v <= 0) { J.parts.splice(i, 1); continue; }
      p.x += p.vx / 60; p.y += p.vy / 60; p.vy += 2200 / 60;
      ctx.globalAlpha = Math.min(1, p.v * 2); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(q, 0, 0, q, 0, 0);
    hud();
    if (pantalla === 'cuenta') {
      var n = Math.ceil(J.cuenta), f = J.cuenta - Math.floor(J.cuenta);
      textoBorde(String(n), 540, 900, 300 + f * 120, '#fff', '#7a2bd0');
      textoBorde(est.modo === 'tactil' ? 'Deslizá para cambiar de carril · Tocá para saltar' : '← → cambiás de carril · OK salta', 540, 1150, 46, '#fff', '#2a1660');
    }
    if (J.avisoT > 0) textoBorde(J.aviso, 540, 900, 220, '#ffe680', '#c0306a');
    if (J.fin) textoBorde(J.fin, 540, 900, 130, '#fff', '#c0306a');
  }

  var ultimo = 0, raf = window.requestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  function bucle(ts) {
    var dt = ultimo ? Math.min(0.05, (ts - ultimo) / 1000) : 0.016;
    ultimo = ts;
    if (J && (pantalla === 'juego' || pantalla === 'cuenta')) paso(dt);
    if (pantalla === 'juego' || pantalla === 'cuenta' || pantalla === 'pausa' || (pantalla === 'fin' && J)) dibujar();
    raf(bucle);
  }

  function jugar() {
    audio();
    nuevaPartida();
    J.objs = []; J.gen = 22;
    generar();
    ir('cuenta');
    SFX.tic();
  }
  function pausar() { if (pantalla === 'juego' || pantalla === 'cuenta') { pausaDe = pantalla; pausaSel = 0; pintarPausa(); ir('pausa'); musicaOff(); } }
  var pausaDe = 'juego', pausaSel = 0;
  function pintarPausa() {
    var b = document.querySelectorAll('#pausa .btn');
    for (var i = 0; i < b.length; i++) b[i].className = 'btn' + (i === pausaSel ? ' sel' : '');
  }
  function accionPausa(i) {
    if (i === 0) { ir(pausaDe); ultimo = 0; if (pausaDe === 'juego') musicaOn(); }
    else { J = null; ir('inicio'); }
  }

  /* ---------- fin de partida y nombre ---------- */
  var nombre = '', ultimaId = null;
  function terminar() {
    musicaOff();
    var pts = puntos();
    $('fin-titulo').innerHTML = esc(J.fin || '¡Llegaste!');
    $('fin-puntos').innerHTML = pts;
    $('fin-det').innerHTML = J.monedas + ' monedas · ' + Math.round(J.d) + ' metros';
    var res = { t: Date.now(), puntos: pts, monedas: J.monedas, metros: Math.round(J.d), nombre: '' };
    finRes = res;
    nombre = '';
    if (AJ.pedirNombre) { mostrar('fin-nombre-caja', true); tecSel = 0; pintarTeclado(); }
    else mostrar('fin-nombre-caja', false);
    ir('fin');
    if (!AJ.pedirNombre) setTimeout(function () { if (pantalla === 'fin') confirmarNombre(); }, 2500);
  }
  var finRes = null;
  function confirmarNombre() {
    if (!finRes) return;
    finRes.nombre = nombre.replace(/^\s+|\s+$/g, '') || ('Jugador ' + (partidas.length + 1));
    partidas.push(finRes);
    guardarRanking();
    ultimaId = finRes.t;
    var pos = posicion(finRes.t);
    if (pos === 1 && partidas.length > 1) SFX.record(); else SFX.ok();
    finRes = null; J = null;
    verRanking(true);
  }
  function posicion(t) { var o = ordenadas(); for (var i = 0; i < o.length; i++) if (o[i].t === t) return i + 1; return 0; }

  var TECLAS = [['A', 'B', 'C', 'D', 'E', 'F', 'G'], ['H', 'I', 'J', 'K', 'L', 'M', 'N'], ['Ñ', 'O', 'P', 'Q', 'R', 'S', 'T'], ['U', 'V', 'W', 'X', 'Y', 'Z', ' '], ['⌫', 'LISTO']];
  var PINTECLAS = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['⌫', '0', 'OK']];
  var tecSel = 0, pinSel = 0, pinTxt = '';
  function armarTeclado(cont, filas, sel, pref) {
    var h = '<div class="tec">', n = 0;
    filas.forEach(function (f) {
      h += '<div class="tec-fila">';
      f.forEach(function (k) {
        var cls = 'k' + (k.length > 1 || k === '⌫' ? ' ancha' : '') + (k === 'LISTO' || k === 'OK' ? ' listo' : '') + (n === sel ? ' sel' : '');
        h += '<div class="' + cls + '" data-' + pref + '="' + n + '">' + (k === ' ' ? '␣' : k === 'LISTO' ? '✔ Listo' : k === '⌫' ? '⌫ Borrar' : k) + '</div>';
        n++;
      });
      h += '</div>';
    });
    $(cont).innerHTML = h + '</div>';
  }
  function plano(filas) { var r = []; filas.forEach(function (f) { f.forEach(function (k) { r.push(k); }); }); return r; }
  function moverEnGrilla(filas, sel, dx, dy) {
    var fi = 0, co = sel, i;
    for (i = 0; i < filas.length; i++) { if (co < filas[i].length) { fi = i; break; } co -= filas[i].length; }
    if (dx) co = Math.max(0, Math.min(filas[fi].length - 1, co + dx));
    if (dy) {
      var nf = Math.max(0, Math.min(filas.length - 1, fi + dy));
      if (nf !== fi) { co = Math.round(co / Math.max(1, filas[fi].length - 1) * (filas[nf].length - 1)); fi = nf; }
    }
    var n = 0; for (i = 0; i < fi; i++) n += filas[i].length;
    return n + co;
  }
  function pintarTeclado() {
    armarTeclado('teclado', TECLAS, tecSel, 'k');
    $('fin-nombre').innerHTML = esc(nombre) + '<i></i>';
  }
  function teclaNombre(i) {
    var k = plano(TECLAS)[i];
    if (k === 'LISTO') { confirmarNombre(); return; }
    if (k === '⌫') nombre = nombre.slice(0, -1);
    else if (nombre.length < AJ.largoNombre && !(k === ' ' && (!nombre || / $/.test(nombre)))) nombre += k;
    SFX.mover();
    pintarTeclado();
  }

  /* ---------- ranking ---------- */
  var rkTimer = null;
  function verRanking(alTerminar) {
    var o = ordenadas(), h = '', i, pos = ultimaId && alTerminar ? posicion(ultimaId) : 0;
    for (i = 0; i < Math.min(10, o.length); i++) {
      h += '<div class="rk' + (i < 3 ? ' p' + (i + 1) : '') + (alTerminar && o[i].t === ultimaId ? ' yo' : '') + '"><b>' + (i + 1) + '</b><span>' + esc(o[i].nombre) + '</span><em>' + o[i].puntos + '</em></div>';
    }
    if (!o.length) h = '<div class="rk-vacio">Todavía no jugó nadie.<br>¡Sé la primera persona!</div>';
    $('rk-lista').innerHTML = h;
    $('rk-tuyo').innerHTML = pos > 10 ? 'Quedaste en el puesto ' + pos + ' de ' + o.length : (pos ? '¡Quedaste en el puesto ' + pos + '!' : '');
    ir('ranking');
    clearTimeout(rkTimer);
    rkTimer = setTimeout(function () { if (pantalla === 'ranking') ir('inicio'); }, AJ.segundosRanking * 1000);
  }

  /* ---------- PIN (solo modo táctil) ---------- */
  function abrirPin() { pinTxt = ''; pinSel = 0; pintarPin(); ir('pin'); }
  function pintarPin() { armarTeclado('teclado-pin', PINTECLAS, pinSel, 'p'); $('pin-txt').innerHTML = pinTxt.replace(/./g, '●') + '<i></i>'; }
  function teclaPin(i) {
    var k = plano(PINTECLAS)[i];
    if (k === 'OK') { if (pinTxt === est.pin) abrirAdmin(); else { pinTxt = ''; SFX.golpe(); pintarPin(); } return; }
    if (k === '⌫') pinTxt = pinTxt.slice(0, -1); else if (pinTxt.length < 8) pinTxt += k;
    SFX.mover(); pintarPin();
  }

  /* =====================================================================
     PANEL DE OPERADOR
     ↑ ↓ eligen fila, ← → cambian el valor (o la solapa, en la fila de solapas), OK confirma, Atrás vuelve.
     ===================================================================== */
  var TABS = [['ranking', 'Ranking'], ['juego', 'Juego'], ['pantalla', 'Pantalla']];
  var tab = 0, filaSel = -1, filas = [], confirma = '', aviso = '';
  function num(et, k, min, max, pasoV, fmt, nota_) { return { tipo: 'num', et: et, k: k, min: min, max: max, paso: pasoV, fmt: fmt, nota: nota_ }; }
  function bool(et, k, nota_) { return { tipo: 'bool', et: et, k: k, nota: nota_ }; }
  function acc(id, et, fn, peligro) { return { tipo: 'acc', id: id, et: et, fn: fn, peligro: peligro }; }
  function sec(et) { return { tipo: 'sec', et: et }; }
  function armarFilas() {
    var f = [];
    if (TABS[tab][0] === 'ranking') {
      var o = ordenadas();
      f.push(sec(partidas.length + ' partidas jugadas'));
      f.push(acc('csv', 'Exportar ranking (CSV)', exportar));
      f.push(acc('ver', 'Ver el ranking en pantalla', function () { ultimaId = null; verRanking(false); }));
      if (o.length) f.push(sec('OK sobre una partida para borrarla'));
      o.forEach(function (p, i) {
        f.push({ tipo: 'partida', id: 'p' + p.t, t: p.t, et: (i + 1) + '. ' + p.nombre, va: p.puntos + ' pts' });
      });
      f.push(acc('borrar', 'Borrar todo el ranking', function () { partidas = []; guardarRanking(); aviso = 'Ranking borrado'; }, true));
    } else if (TABS[tab][0] === 'juego') {
      f.push(sec('Partida'));
      f.push(num('Vidas', 'vidas', 1, 9, 1));
      f.push(num('Duración', 'segundos', 0, 300, 15, function (v) { return v ? (v >= 60 ? Math.floor(v / 60) + ':' + (v % 60 < 10 ? '0' : '') + v % 60 + ' min' : v + ' s') : 'sin límite'; }));
      f.push(sec('Dificultad'));
      f.push(num('Velocidad inicial', 'velInicial', 5, 22, 1, function (v) { return v + ' m/s'; }));
      f.push(num('Velocidad máxima', 'velMax', 8, 35, 1, function (v) { return v + ' m/s'; }));
      f.push(num('Aceleración', 'acelera', 0, 1, 0.02, function (v) { return v.toFixed(2); }));
      f.push(num('Obstáculos', 'obstaculos', 1, 10, 1, function (v) { return v + ' / 10'; }));
      f.push(num('Monedas', 'monedas', 1, 10, 1, function (v) { return v + ' / 10'; }));
      f.push(bool('Rampas de salto largo', 'rampas'));
      f.push(sec('Puntaje'));
      f.push(num('Puntos por moneda', 'puntosMoneda', 0, 100, 1));
      f.push(num('Puntos cada 10 m', 'puntosMetro', 0, 20, 1));
      f.push(sec('Al terminar'));
      f.push(bool('Pedir nombre', 'pedirNombre'));
      f.push(num('Largo máximo del nombre', 'largoNombre', 4, 16, 1));
      f.push(num('Ranking en pantalla', 'segundosRanking', 5, 120, 5, function (v) { return v + ' s'; }));
    } else {
      f.push(sec('Entrada'));
      f.push({ tipo: 'modo', et: 'Se juega con' });
      f.push(sec('Sonido'));
      f.push(bool('Sonido', 'sonido'));
      f.push(bool('Música durante la partida', 'musica'));
      f.push(num('Volumen', 'volumen', 0, 10, 1));
      f.push(acc('probar', 'Probar sonido', function () { SFX.record(); }));
      f.push(sec('Pantalla'));
      f.push(num('Calidad de imagen', 'calidad', 50, 100, 25, function (v) { return v + ' %'; }, 'Bajarla si el juego va lento en el equipo.'));
      f.push(acc('orientar', 'Reorientar la pantalla', function () { cerrarAdmin(); pedirOrientacion(); }));
      f.push(sec('Otros (fábrica no borra el ranking)'));
      f.push(acc('fabrica', 'Valores de fábrica', function () { var r = est.rot, m = est.modo; est = deFabrica(); est.rot = r; est.modo = m; AJ = est.aj; guardar(); aviso = 'Ajustes de fábrica restaurados'; }, true));
    }
    f.push(acc('salir', '← Volver al juego', function () { cerrarAdmin(); }));
    filas = f;
  }
  function elegible(i) { return filas[i] && filas[i].tipo !== 'sec'; }
  function valorFila(r) {
    if (r.tipo === 'num') { var v = AJ[r.k]; return '<span class="fl">◀ </span>' + (r.fmt ? r.fmt(v) : v) + '<span class="fl"> ▶</span>'; }
    if (r.tipo === 'bool') return '<span class="fl">◀ </span>' + (AJ[r.k] ? 'Sí' : 'No') + '<span class="fl"> ▶</span>';
    if (r.tipo === 'modo') return '<span class="fl">◀ </span>' + (est.modo === 'tactil' ? 'Táctil' : 'Control remoto') + '<span class="fl"> ▶</span>';
    if (r.tipo === 'partida') return confirma === r.id ? '¿Borrar? OK de nuevo' : r.va;
    return '';
  }
  function pintarAdmin() {
    armarFilas();
    var h = '<div class="ad-tabs">' + TABS.map(function (t, i) { return '<div class="ad-tab' + (i === tab ? ' on' : '') + (i === tab && filaSel < 0 ? ' sel' : '') + '" data-tab="' + i + '">' + t[1] + '</div>'; }).join('') + '</div>';
    h += '<div class="ad-cuerpo"><div class="ad-lista" id="ad-lista">';
    filas.forEach(function (r, i) {
      var cls = 'ad-fila' + (r.tipo === 'sec' ? ' titulo-sec' : '') + (r.tipo === 'acc' ? ' acc' : '') + (r.peligro ? ' peligro' : '') + (i === filaSel ? ' sel' : '');
      var et = r.tipo === 'acc' && confirma === r.id ? '¿Seguro? Apretá OK de nuevo' : esc(r.et);
      h += '<div class="' + cls + '" data-fila="' + i + '"><span class="et">' + et + '</span><span class="va">' + valorFila(r) + '</span>' + (r.nota && i === filaSel ? '<div class="nota">' + esc(r.nota) + '</div>' : '') + '</div>';
    });
    h += '</div></div><div class="ad-pie">' + (aviso ? '<span class="ad-aviso">' + esc(aviso) + '</span><br>' : '') +
      (est.modo === 'tactil' ? 'Tocá una fila: mitad izquierda baja, mitad derecha sube' : '↑ ↓ elegir · ← → cambiar · OK confirmar · Atrás volver') + '</div>';
    $('admin').innerHTML = h;
    /* que la fila elegida quede a la vista */
    var lista_ = $('ad-lista'), sel = lista_.querySelector('.sel');
    if (sel) { var top = sel.offsetTop, alto = 1630; lista_.style.top = (top > alto - 300 ? -(top - alto + 300) : 0) + 'px'; }
  }
  function abrirAdmin() { tab = 0; filaSel = -1; confirma = ''; aviso = ''; J = null; ir('admin'); pintarAdmin(); }
  function cerrarAdmin() { guardar(); ir('inicio'); }
  function cambiar(r, dir) {
    if (r.tipo === 'num') {
      var v = Math.round((AJ[r.k] + dir * r.paso) * 100) / 100;
      AJ[r.k] = Math.max(r.min, Math.min(r.max, v));
      if (r.k === 'velMax' && AJ.velMax < AJ.velInicial) AJ.velInicial = AJ.velMax;
      if (r.k === 'velInicial' && AJ.velMax < AJ.velInicial) AJ.velMax = AJ.velInicial;
    } else if (r.tipo === 'bool') AJ[r.k] = !AJ[r.k];
    else if (r.tipo === 'modo') est.modo = est.modo === 'tactil' ? 'control' : 'tactil';
    else return;
    if (r.k === 'volumen' || r.k === 'sonido') { audio(); SFX.mover(); }
    guardar();
  }
  function okFila(r) {
    if (!r) return;
    if (r.tipo === 'acc' || r.tipo === 'partida') {
      if (r.tipo === 'acc' && (r.id === 'salir' || r.id === 'csv' || r.id === 'ver' || r.id === 'probar' || r.id === 'orientar')) { confirma = ''; r.fn(); if (pantalla === 'admin') pintarAdmin(); return; }
      if (confirma !== r.id) { confirma = r.id; pintarAdmin(); return; }
      confirma = '';
      if (r.tipo === 'partida') { partidas = partidas.filter(function (p) { return p.t !== r.t; }); guardarRanking(); aviso = 'Partida borrada'; }
      else r.fn();
      armarFilas(); if (filaSel >= filas.length) filaSel = filas.length - 1;
      if (pantalla === 'admin') pintarAdmin();
      return;
    }
    cambiar(r, 1); pintarAdmin();
  }
  function teclaAdmin(k) {
    aviso = '';
    if (k === 'arriba' || k === 'abajo') {
      var d = k === 'arriba' ? -1 : 1, i = filaSel;
      do { i += d; } while (i >= 0 && i < filas.length && !elegible(i));
      if (i < 0) i = -1;
      if (i < filas.length) filaSel = i;
      confirma = '';
    } else if (k === 'izq' || k === 'der') {
      if (filaSel < 0) { tab = (tab + (k === 'der' ? 1 : TABS.length - 1)) % TABS.length; }
      else cambiar(filas[filaSel], k === 'der' ? 1 : -1);
      confirma = '';
    } else if (k === 'ok') { if (filaSel < 0) { filaSel = 0; while (filaSel < filas.length && !elegible(filaSel)) filaSel++; } else { okFila(filas[filaSel]); return; } }
    else if (k === 'atras') { if (confirma) confirma = ''; else if (filaSel >= 0) filaSel = -1; else { cerrarAdmin(); return; } }
    pintarAdmin();
  }
  function exportar() {
    var o = ordenadas(), lineas = ['Puesto;Nombre;Puntos;Monedas;Metros;Fecha'];
    o.forEach(function (p, i) {
      var f = new Date(p.t);
      lineas.push((i + 1) + ';"' + String(p.nombre).replace(/"/g, '""') + '";' + p.puntos + ';' + p.monedas + ';' + p.metros + ';' + f.toLocaleDateString() + ' ' + f.toLocaleTimeString());
    });
    var txt = lineas.join('\r\n'), nom = 'ranking-pauli.csv';
    try {
      if (window.Android && window.Android.guardar) { aviso = 'Guardado en ' + window.Android.guardar(nom, txt); return; }
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['﻿' + txt], { type: 'text/csv' })); a.download = nom;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      aviso = 'Descargado ' + nom;
    } catch (x) { aviso = 'No se pudo exportar'; }
  }

  /* ---------- orientación ---------- */
  var ops = document.querySelectorAll('#orientar .op'), opSel = 0;
  function pedirOrientacion() { opSel = 0; marcarOp(); mostrar('orientar', true); pantallaPrevia = pantalla; pantalla = 'orientar'; }
  var pantallaPrevia = 'inicio';
  function marcarOp() { for (var i = 0; i < ops.length; i++) ops[i].className = 'op' + (i === opSel ? ' sel' : ''); }
  function elegirOp(i) {
    est.rot = parseInt(ops[i].getAttribute('data-rot'), 10); guardar();
    mostrar('orientar', false); ajustar(); ir('inicio');
  }

  /* =====================================================================
     ENTRADA
     ===================================================================== */
  var secuencia = [];
  function tecla(k) {
    audio();
    if (pantalla === 'orientar') {
      if (k === 'izq' || k === 'arriba') opSel = (opSel + ops.length - 1) % ops.length;
      else if (k === 'der' || k === 'abajo') opSel = (opSel + 1) % ops.length;
      else if (k === 'ok') { elegirOp(opSel); return; }
      marcarOp(); return;
    }
    if (pantalla === 'inicio') {
      /* acceso al panel: ↑ ↑ ↓ ↓ en menos de 3 segundos */
      var ahora = Date.now();
      secuencia.push({ k: k, t: ahora });
      secuencia = secuencia.filter(function (s) { return ahora - s.t < 3000; }).slice(-4);
      if (secuencia.map(function (s) { return s.k; }).join() === 'arriba,arriba,abajo,abajo') { secuencia = []; abrirAdmin(); return; }
      if (k === 'arriba' || k === 'abajo') { inicioSel = k === 'abajo' ? 1 : 0; pintarInicio(); }
      else if (k === 'ok') { if (inicioSel === 0) jugar(); else { ultimaId = null; verRanking(false); } }
      return;
    }
    if (pantalla === 'juego' || pantalla === 'cuenta') {
      if (k === 'atras') { pausar(); return; }
      if (pantalla !== 'juego' || J.fin) return;
      if (k === 'izq') mover(-1); else if (k === 'der') mover(1);
      else if (k === 'ok' || k === 'arriba') saltar(); else if (k === 'abajo') bajar();
      return;
    }
    if (pantalla === 'pausa') {
      if (k === 'arriba' || k === 'abajo') { pausaSel = 1 - pausaSel; pintarPausa(); }
      else if (k === 'ok') accionPausa(pausaSel); else if (k === 'atras') accionPausa(0);
      return;
    }
    if (pantalla === 'fin') {
      if (!AJ.pedirNombre) { if (k === 'ok') confirmarNombre(); return; }
      var dirs = { izq: [-1, 0], der: [1, 0], arriba: [0, -1], abajo: [0, 1] };
      if (dirs[k]) { tecSel = moverEnGrilla(TECLAS, tecSel, dirs[k][0], dirs[k][1]); SFX.mover(); pintarTeclado(); }
      else if (k === 'ok') teclaNombre(tecSel);
      else if (k === 'atras') { nombre = nombre.slice(0, -1); pintarTeclado(); }
      return;
    }
    if (pantalla === 'ranking') { if (k === 'ok' || k === 'atras') ir('inicio'); return; }
    if (pantalla === 'pin') {
      var dp = { izq: [-1, 0], der: [1, 0], arriba: [0, -1], abajo: [0, 1] };
      if (dp[k]) { pinSel = moverEnGrilla(PINTECLAS, pinSel, dp[k][0], dp[k][1]); pintarPin(); }
      else if (k === 'ok') teclaPin(pinSel); else if (k === 'atras') ir('inicio');
      return;
    }
    if (pantalla === 'admin') teclaAdmin(k);
  }
  var NOMBRES = { 37: 'izq', 38: 'arriba', 39: 'der', 40: 'abajo', 13: 'ok', 23: 'ok', 32: 'ok', 66: 'ok', 27: 'atras', 8: 'atras', 4: 'atras' };
  var apretadas = {};
  document.addEventListener('keydown', function (ev) {
    var k = NOMBRES[ev.keyCode];
    if (!k) return;
    ev.preventDefault();
    /* en la partida no se repite la tecla mantenida: un toque = un cambio de carril */
    if ((pantalla === 'juego') && apretadas[ev.keyCode]) return;
    apretadas[ev.keyCode] = true;
    tecla(k);
  });
  document.addEventListener('keyup', function (ev) { apretadas[ev.keyCode] = false; });
  /* botón Atrás del control, reenviado por la app Android */
  window.__atras = function () { tecla('atras'); };
  window.__tecla = function () {};
  window.__ev = function () {};

  /* ---------- táctil ---------- */
  var rotar = function (dx, dy) {
    var r = (est.rot || 0) * Math.PI / 180, c = Math.cos(-r), s = Math.sin(-r);
    return [dx * c - dy * s, dx * s + dy * c];
  };
  function enEscenario(x, y) {
    var b = stage.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    var v = rotar(x - cx, y - cy), lado = (est.rot === 90 || est.rot === 270), esc2 = (lado ? b.height : b.width) / 1080;
    return [540 + v[0] / esc2, 960 + v[1] / esc2];
  }
  var t0 = null, toquesEsquina = [];
  function inicioToque(x, y) { t0 = { x: x, y: y, t: Date.now() }; }
  function finToque(x, y, el) {
    if (!t0) return;
    var dx = x - t0.x, dy = y - t0.y, v = rotar(dx, dy), dist = Math.sqrt(dx * dx + dy * dy);
    t0 = null;
    audio();
    if (pantalla === 'juego' || pantalla === 'cuenta') {
      var p = enEscenario(x, y);
      if (est.modo === 'tactil' && p[0] > 930 && p[1] > 1760) { pausar(); return; }
      if (pantalla !== 'juego' || J.fin) return;
      if (dist > 40) {
        if (Math.abs(v[0]) > Math.abs(v[1])) mover(v[0] > 0 ? 1 : -1);
        else if (v[1] < 0) saltar(); else bajar();
      } else saltar();
      return;
    }
    if (dist > 40) return;
    clicEn(el, x, y);
  }
  function busca(el, attr) { while (el && el !== document) { if (el.getAttribute && el.getAttribute(attr) !== null) return el; el = el.parentNode; } return null; }
  function clicEn(el, x, y) {
    if (!el) return;
    var n;
    if (pantalla === 'orientar') { n = busca(el, 'data-rot'); if (n) for (var i = 0; i < ops.length; i++) if (ops[i] === n) elegirOp(i); return; }
    if (pantalla === 'inicio') {
      var p = enEscenario(x, y), ahora = Date.now();
      if (p[0] < 260 && p[1] < 260) {
        toquesEsquina.push(ahora); toquesEsquina = toquesEsquina.filter(function (t) { return ahora - t < 4000; });
        if (toquesEsquina.length >= 5) { toquesEsquina = []; abrirPin(); }
        return;
      }
      if (busca(el, 'id') && busca(el, 'id').id === 'b-ranking') { ultimaId = null; verRanking(false); return; }
      var dentro = el; while (dentro && dentro.id !== 'b-jugar') dentro = dentro.parentNode;
      if (dentro) jugar();
      return;
    }
    if (pantalla === 'pausa') { n = busca(el, 'data-acc'); if (n) accionPausa(n.getAttribute('data-acc') === 'seguir' ? 0 : 1); return; }
    if (pantalla === 'fin') { n = busca(el, 'data-k'); if (n) { tecSel = +n.getAttribute('data-k'); teclaNombre(tecSel); } else if (!AJ.pedirNombre) confirmarNombre(); return; }
    if (pantalla === 'ranking') { ir('inicio'); return; }
    if (pantalla === 'pin') { n = busca(el, 'data-p'); if (n) { pinSel = +n.getAttribute('data-p'); teclaPin(pinSel); } return; }
    if (pantalla === 'admin') {
      n = busca(el, 'data-tab'); if (n) { tab = +n.getAttribute('data-tab'); filaSel = -1; confirma = ''; pintarAdmin(); return; }
      n = busca(el, 'data-fila');
      if (n) {
        var i2 = +n.getAttribute('data-fila'), r = filas[i2], q = enEscenario(x, y);
        if (!elegible(i2)) return;
        filaSel = i2;
        if (r.tipo === 'num' || r.tipo === 'bool' || r.tipo === 'modo') { cambiar(r, q[0] < 540 ? -1 : 1); confirma = ''; pintarAdmin(); }
        else okFila(r);
      }
    }
  }
  document.addEventListener('touchstart', function (ev) { var t = ev.touches[0]; inicioToque(t.clientX, t.clientY); ev.preventDefault(); }, { passive: false });
  document.addEventListener('touchend', function (ev) { var t = ev.changedTouches[0]; finToque(t.clientX, t.clientY, document.elementFromPoint(t.clientX, t.clientY)); ev.preventDefault(); }, { passive: false });
  document.addEventListener('mousedown', function (ev) { inicioToque(ev.clientX, ev.clientY); });
  document.addEventListener('mouseup', function (ev) { finToque(ev.clientX, ev.clientY, ev.target); });

  /* ---------- arranque ---------- */
  ajustar();
  ir('inicio');
  /* en una computadora no hace falta elegir orientación: el Fire TV es el que emite siempre en horizontal */
  if ((est.rot === null || est.rot === undefined) && !window.Android) { est.rot = 0; guardar(); ajustar(); }
  if (est.rot === null || est.rot === undefined) pedirOrientacion();
  raf(bucle);
  /* para probar desde la consola del navegador */
  window.__pauli = { est: function () { return est; }, partida: function () { return J; }, tecla: tecla, partidas: function () { return partidas; } };
})();

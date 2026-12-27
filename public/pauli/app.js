/* Pauli corre: corredor de tres carriles para televisor vertical, sin red.
   Se juega con el control del Fire TV (flechas + OK) o táctil (deslizar + tocar).
   JavaScript conservador (var, funciones) para WebViews viejos; misma base que la ruleta de Pilar XV. */
(function () {
  'use strict';
  var CFG = window.PAULI_CONFIG;
  var KEY = 'pauli:' + CFG.id, KEY_RK = 'pauli-ranking';
  /* si cambia "ranking" en config.js, el ranking guardado se borra una sola vez (para empezar de cero) */
  try { if (CFG.ranking && localStorage.getItem('pauli-ranking-id') !== CFG.ranking) { localStorage.removeItem(KEY_RK); localStorage.setItem('pauli-ranking-id', CFG.ranking); } } catch (e) {}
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
  /* ?girar=0|90|180|270 en la dirección fija la rotación (tele colgada vertical que el navegador muestra horizontal) */
  (function () {
    var m = /[?&]girar=(0|90|180|270)\b/.exec(location.search);
    if (m) { est.rot = +m[1]; est.giroManual = true; guardar(); return; }
    /* la tele del cumple está colgada vertical pero el navegador emite horizontal: se gira solo,
       salvo que se haya elegido otro giro desde el panel */
    var W = window.innerWidth, H = window.innerHeight;
    if (!window.Android && !est.giroManual && W > H && typeof CFG.giro === 'number') { est.rot = CFG.giro; guardar(); }
  })();
  var partidas = [];
  try { partidas = JSON.parse(window.localStorage.getItem(KEY_RK)) || []; } catch (x) { partidas = []; }
  function guardarRanking() { try { window.localStorage.setItem(KEY_RK, JSON.stringify(partidas)); } catch (x) {} }
  function ordenadas() {
    return partidas.slice().sort(function (a, b) { return b.puntos - a.puntos || a.t - b.t; });
  }

  /* ---------- lienzo: escala y rotación ---------- */
  var stage = $('stage');
  function ajustar() {
    /* se usa el área visible de verdad: en algunos visores el marco es más alto que lo que se ve */
    var vv = window.visualViewport, de = document.documentElement;
    var W = Math.min(window.innerWidth, de.clientWidth || 1e9, vv ? vv.width : 1e9);
    var H = Math.min(window.innerHeight, de.clientHeight || 1e9, vv ? vv.height : 1e9), rot = est.rot || 0;
    var lado = (rot === 90 || rot === 270);
    var s = lado ? Math.min(W / 1920, H / 1080) : Math.min(W / 1080, H / 1920);
    stage.style.top = (H / 2) + 'px'; stage.style.left = (W / 2) + 'px';
    stage.style.transform = 'rotate(' + rot + 'deg) scale(' + s + ')';
    stage.style.webkitTransform = stage.style.transform;
  }
  window.addEventListener('resize', ajustar);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', ajustar);

  /* ---------- imágenes ---------- */
  var IMG = {};
  ['caja.png', 'valla.png', 'cono.png', 'avatar.png'].forEach(function (n) {
    var im = new Image(); im.src = 'assets/' + n; IMG[n.split('.')[0]] = im;
  });
  function lista(im) { return im && im.complete && im.naturalWidth > 0; }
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
    if (window.Celular && Celular.activo) Celular.estado({ p: p, nombre: AJ.pedirNombre, largo: AJ.largoNombre, sens: AJ.sensibilidad });
  }

  /* ---------- inicio ---------- */
  var inicioSel = 0;
  function pintarInicio() {
    $('b-jugar').className = 'btn grande' + (inicioSel === 0 ? ' sel' : '');
    $('b-ranking').className = 'btn chico' + (inicioSel === 1 ? ' sel' : '');
    var cel = window.Celular && Celular.activo && AJ.celular;
    mostrar('inicio-botones', !cel); mostrar('inicio-qr-caja', !!cel);
    if (cel && !$('inicio-qr').firstChild) Celular.dibujarQR($('inicio-qr'));
    $('inicio-ayuda').innerHTML = cel ? '' : est.modo === 'tactil' ? 'Tocá JUGAR' : window.Android ? 'Apretá el botón del centro para jugar' : 'Apretá Enter para jugar';
  }

  /* ---------- control con el celular (celular.js) ---------- */
  if (window.Celular && Celular.activo) Celular.alMensaje = function (m) {
    if (!AJ.celular) return;
    if (m.t === 'hola') { Celular.reenviar(); return; }
    if (m.t === 'k') { tecla(m.k); return; }
    if (m.t === 'jugar') {
      if (pantalla === 'ranking') ir('inicio');
      if (pantalla === 'inicio') { inicioSel = 0; jugar(); }
      return;
    }
    if (m.t === 'admin' && pantalla === 'inicio') { abrirPin(); return; }
    if (m.t === 'pin' && pantalla === 'pin') { if (String(m.v) === est.pin) abrirAdmin(); else { SFX.golpe(); Celular.reenviar(); } return; }
    if (m.t === 'ranking' && pantalla === 'inicio') { ultimaId = null; verRanking(false); return; }
    if (m.t === 'carril' && pantalla === 'juego' && J && !J.fin) {
      var c = Math.max(-1, Math.min(1, m.c | 0));
      while (J.carril !== c) mover(c > J.carril ? 1 : -1);
      return;
    }
    if (m.t === 'salta' && pantalla === 'juego' && J && !J.fin) { saltar(); return; }
    if (m.t === 'nombre' && pantalla === 'fin' && finRes) {
      nombre = String(m.n || '').replace(/[<>]/g, '').slice(0, AJ.largoNombre);
      confirmarNombre();
    }
  };

  /* =====================================================================
     MOTOR DEL JUEGO
     Mundo: carriles en x = -1, 0, 1 (1 unidad = 1 carril). z = distancia hacia adelante, en metros.
     Tres niveles por partida (Centro, Atardecer, Noche de fiesta): cada uno más rápido, con más obstáculos y monedas que valen más.
     El dibujo en 3D está en mundo3d.js; este archivo lleva la partida y dibuja el marcador encima.
     ===================================================================== */
  var cv = $('juego'), ctx = cv.getContext('2d');
  var VISTA = 80; /* metros por delante en los que ya hay obstáculos */

  var DEF = {
    caja: { ancho: 0.78, alto: 0.72, img: 'caja' },
    valla: { ancho: 0.98, alto: 0.78, img: 'valla' },
    cono: { ancho: 0.46, alto: 0.6, img: 'cono' }
  };
  var NIVELES = [null,
    { nombre: 'Centro', tipos: ['caja', 'caja', 'cono', 'valla'] },
    { nombre: 'Atardecer', tipos: ['caja', 'valla', 'cono', 'valla'] },
    { nombre: 'Noche de fiesta', tipos: ['caja', 'valla', 'valla', 'cono', 'cono'] }
  ];
  function nivelDe(d) { return d >= AJ.nivel3 ? 3 : d >= AJ.nivel2 ? 2 : 1; }
  var SALTO_H = 0.85, SALTO_T = 0.66, RAMPA_H = 1.2, RAMPA_T = 1.15;

  var J = null; /* partida en curso */
  function nuevaPartida() {
    J = {
      d: 0, v: AJ.velInicial, t: 0, vidas: AJ.vidas, monedas: 0,
      carril: 0, px: 0, py: 0, vy: 0, grav: 0, enAire: false, inv: 0, freno: 0, sacudon: 0,
      objs: [], gen: 18, parts: [], paso: 0, fin: '', finT: 0, cuenta: 3.2, inclina: 0, aviso: '', avisoT: 0,
      nivel: 1, ptsMon: 0, cartel: 0
    };
    if (window.Mundo3D) Mundo3D.nivel(1, true);
  }
  /* cada moneda vale más en los niveles altos: x1, x2, x3 */
  function puntos() { return J ? J.ptsMon + Math.floor(J.d / 10) * AJ.puntosMetro : 0; }

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function elegir(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function tipoObst() { return elegir(NIVELES[nivelDe(J.gen)].tipos); }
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
    var mdens = (AJ.monedas - 1) / 9;
    while (J.gen < J.d + VISTA) {
      var nv = nivelDe(J.gen), dens = Math.min(1, (AJ.obstaculos - 1) / 9 + (nv - 1) * 0.15);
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
      if ((nv < 3 || J.v < AJ.velInicial + 2) && cuantos === 3) cuantos = 2;
      libres.sort(function () { return Math.random() - 0.5; });
      var tapados = libres.slice(0, cuantos), libre = libres[cuantos];
      for (i = 0; i < tapados.length; i++) {
        var tipo = cuantos === 3 ? elegir(['caja', 'cono', 'valla']) : tipoObst();
        if (cuantos === 3 && i === 0) tipo = 'cono'; /* en el nivel 3 se puede tapar todo, pero uno siempre es un cono que se salta */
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
    /* cambio de nivel: más velocidad, cartel y ambiente nuevo */
    var nv = nivelDe(J.d);
    if (nv !== J.nivel) {
      J.nivel = nv; J.v += 1.5; J.cartel = 2.6; SFX.record();
      J.ptsMon += AJ.bonusNivel;
      if (window.Mundo3D) Mundo3D.nivel(nv);
    }
    J.cartel = Math.max(0, J.cartel - dt);
    J.v = Math.min(AJ.velMax + (J.nivel - 1) * 1.5, J.v + AJ.acelera * dt);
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
          o.tomada = true; J.monedas++; J.ptsMon += AJ.puntosMoneda; SFX.moneda();
          var pp = Mundo3D.proyectar(o.carril, o.h, 0); particulas(pp[0], pp[1], '#ffd84a', 6);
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

  /* ---------- dibujo: el mundo en 3D y el marcador encima ---------- */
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
    /* nivel */
    pastilla(380, 220, 320, 84);
    textoBorde('Nivel ' + J.nivel, 540, 260, 52, '#fff', '#2a1660');
    /* tiempo */
    if (AJ.segundos > 0) {
      var resta = Math.max(0, Math.ceil(AJ.segundos - J.t)), m = Math.floor(resta / 60), sg = resta % 60;
      textoBorde(m + ':' + (sg < 10 ? '0' : '') + sg, 130, 270, 64, resta <= 10 ? '#ff7a9a' : '#fff', '#2a1660');
    }
    if (est.modo === 'tactil') { pastilla(950, 1780, 100, 100); ctx.fillStyle = '#fff'; ctx.fillRect(983, 1808, 12, 44); ctx.fillRect(1005, 1808, 12, 44); }
  }
  function dibujar() {
    medirFps();
    calidadAuto();
    Mundo3D.dibujar(J, { DEF: DEF, IMG: IMG, corre: pantalla === 'juego' && J && !J.fin });
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 1080, 1920);
    if (!J) return;
    var i;
    /* partículas */
    for (i = J.parts.length - 1; i >= 0; i--) {
      var p = J.parts[i]; p.v -= 1 / 60; if (p.v <= 0) { J.parts.splice(i, 1); continue; }
      p.x += p.vx / 60; p.y += p.vy / 60; p.vy += 2200 / 60;
      ctx.globalAlpha = Math.min(1, p.v * 2); ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    hud();
    if (pantalla === 'cuenta') {
      var n = Math.ceil(J.cuenta), f = J.cuenta - Math.floor(J.cuenta);
      textoBorde(String(n), 540, 900, 300 + f * 120, '#fff', '#7a2bd0');
    }
    if (J.avisoT > 0) textoBorde(J.aviso, 540, 900, 220, '#ffe680', '#c0306a');
    if (J.cartel > 0 && !J.fin) {
      var a = Math.min(1, J.cartel * 2, (2.6 - J.cartel) * 4);
      ctx.globalAlpha = a;
      textoBorde('¡Nivel ' + J.nivel + '!', 540, 820, 170, '#ffe680', '#c0306a');
      textoBorde(NIVELES[J.nivel].nombre, 540, 950, 84, '#fff', '#2a1660');
      if (AJ.bonusNivel > 0) textoBorde('+' + AJ.bonusNivel + ' puntos', 540, 1050, 60, '#ffd84a', '#5a2a00');
      ctx.globalAlpha = 1;
    }
    if (J.fin) textoBorde(J.fin, 540, 900, 130, '#fff', '#c0306a');
    if (AJ.fps) textoBorde(Math.round(fpsProm) + ' cps · ' + Math.round(qAuto * 100) + '%', 40, 1880, 40, '#b8ffb0', '#000', 'left');
  }
  /* calidad automática: si la tele no llega a ~45 cuadros por segundo, baja la resolución interna (hasta 50 %) */
  var qAuto = 1, qT = 0;
  function calidadAuto() {
    var tope = AJ.calidad / 100, ahora = Date.now();
    if (!AJ.calidadAuto) qAuto = tope;
    else if (pantalla === 'juego' && ahora - qT > 1500) {
      if (fpsProm < 45 && qAuto > 0.5) { qAuto = Math.max(0.5, qAuto - 0.1); qT = ahora; }
      else if (fpsProm > 57 && qAuto < tope && ahora - qT > 5000) { qAuto = Math.min(tope, qAuto + 0.05); qT = ahora; }
    }
    if (qAuto > tope) qAuto = tope;
    Mundo3D.calidad(qAuto);
  }
  /* cuadros por segundo, promediados: para medir la fluidez en el televisor */
  var fpsProm = 60, fpsAnt = 0;
  function medirFps() { var t = Date.now(); if (fpsAnt) fpsProm += (1000 / Math.max(1, t - fpsAnt) - fpsProm) * 0.05; fpsAnt = t; }

  var ultimo = 0, raf = window.requestAnimationFrame || function (f) { return setTimeout(function () { f(Date.now()); }, 16); };
  function bucle(ts) {
    var dt = ultimo ? Math.min(0.1, (ts - ultimo) / 1000) : 0.016;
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
    $('fin-det').innerHTML = J.monedas + ' monedas · ' + Math.round(J.d) + ' metros · nivel ' + J.nivel;
    var res = { t: Date.now(), puntos: pts, monedas: J.monedas, metros: Math.round(J.d), nivel: J.nivel, nombre: '' };
    finRes = res;
    nombre = '';
    if (AJ.pedirNombre) { mostrar('fin-nombre-caja', true); tecSel = 0; pintarTeclado(); }
    else mostrar('fin-nombre-caja', false);
    ir('fin');
    /* si nadie escribe el nombre, se guarda como "Jugador N" y sigue solo */
    var r0 = res; setTimeout(function () { if (pantalla === 'fin' && finRes === r0) confirmarNombre(); }, AJ.pedirNombre ? AJ.segundosNombre * 1000 : 2500);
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
    /* vuelve solo al inicio, con cuenta regresiva en el botón (no hace falta que nadie lo apriete) */
    var quedan = AJ.segundosRanking;
    (function tic() {
      if (pantalla !== 'ranking') return;
      if (quedan <= 0) { ir('inicio'); return; }
      $('b-rk-volver').innerHTML = 'Vuelve al inicio en ' + quedan + '…';
      quedan--; rkTimer = setTimeout(tic, 1000);
    })();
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
  var TABS = [['juego', 'Juego'], ['avanzado', 'Avanzado'], ['ranking', 'Ranking']];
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
      f.push(sec('Pantalla'));
      f.push({ tipo: 'giro', et: 'Girar la imagen' });
      f.push(sec('Cómo se juega'));
      f.push({ tipo: 'modo', et: 'Se juega con' });
      if (AJ.celular) f.push(num('Sensibilidad al inclinar', 'sensibilidad', 1, 10, 1, function (v) { return v + (v <= 3 ? ' (inclinar mucho)' : v >= 8 ? ' (con poquito)' : ''); }));
      f.push(sec('Partida'));
      f.push(num('Vidas', 'vidas', 1, 9, 1));
      f.push(num('Duración', 'segundos', 0, 300, 15, function (v) { return v ? (v >= 60 ? Math.floor(v / 60) + ':' + (v % 60 < 10 ? '0' : '') + v % 60 + ' min' : v + ' s') : 'sin límite'; }));
      f.push(num('Velocidad', 'velInicial', 5, 22, 1, function (v) { return v + ' m/s'; }));
      f.push(sec('Sonido'));
      f.push(bool('Sonido', 'sonido'));
      f.push(num('Volumen', 'volumen', 0, 10, 1));
    } else {
      f.push(sec('Dificultad'));
      f.push(num('Velocidad máxima', 'velMax', 8, 35, 1, function (v) { return v + ' m/s'; }));
      f.push(num('Aceleración', 'acelera', 0, 1, 0.02, function (v) { return v.toFixed(2); }));
      f.push(num('Obstáculos', 'obstaculos', 1, 10, 1, function (v) { return v + ' / 10'; }));
      f.push(num('Monedas', 'monedas', 1, 10, 1, function (v) { return v + ' / 10'; }));
      f.push(bool('Rampas de salto largo', 'rampas'));
      f.push(num('Nivel 2 desde', 'nivel2', 50, 3000, 50, function (v) { return v + ' m'; }));
      f.push(num('Nivel 3 desde', 'nivel3', 100, 6000, 50, function (v) { return v + ' m'; }));
      f.push(sec('Puntaje'));
      f.push(num('Puntos por moneda', 'puntosMoneda', 0, 100, 1));
      f.push(num('Bonus al pasar de nivel', 'bonusNivel', 0, 500, 10));
      f.push(num('Puntos cada 10 m', 'puntosMetro', 0, 20, 1));
      f.push(sec('Al terminar'));
      f.push(bool('Pedir nombre', 'pedirNombre'));
      f.push(num('Largo máximo del nombre', 'largoNombre', 4, 16, 1));
      f.push(num('Ranking en pantalla', 'segundosRanking', 3, 60, 1, function (v) { return v + ' s'; }));
      f.push(num('Tiempo para escribir el nombre', 'segundosNombre', 10, 120, 5, function (v) { return v + ' s'; }));
      f.push(sec('Pantalla y sonido'));
      f.push(bool('Música durante la partida', 'musica'));
      f.push(acc('probar', 'Probar sonido', function () { SFX.record(); }));
      f.push(bool('Calidad automática', 'calidadAuto'));
      f.push(num('Calidad máxima', 'calidad', 50, 100, 25, function (v) { return v + ' %'; }));
      f.push(bool('Mostrar cps (prueba)', 'fps'));
      f.push(acc('orientar', 'Reorientar la pantalla', function () { cerrarAdmin(); pedirOrientacion(); }));
      f.push(acc('fabrica', 'Valores de fábrica (no borra el ranking)', function () { var r = est.rot, m = est.modo; est = deFabrica(); est.rot = r; est.modo = m; AJ = est.aj; guardar(); aviso = 'Ajustes de fábrica restaurados'; }, true));
    }
    f.push(acc('salir', '← Volver al juego', function () { cerrarAdmin(); }));
    filas = f;
  }
  function elegible(i) { return filas[i] && filas[i].tipo !== 'sec'; }
  function valorFila(r) {
    if (r.tipo === 'num') { var v = AJ[r.k]; return '<span class="fl">◀ </span>' + (r.fmt ? r.fmt(v) : v) + '<span class="fl"> ▶</span>'; }
    if (r.tipo === 'bool') return '<span class="fl">◀ </span>' + (AJ[r.k] ? 'Sí' : 'No') + '<span class="fl"> ▶</span>';
    if (r.tipo === 'giro') return '<span class="fl">◀ </span>' + (est.rot || 0) + '°<span class="fl"> ▶</span>';
    if (r.tipo === 'modo') return '<span class="fl">◀ </span>' + (AJ.celular ? 'Celular (QR)' : est.modo === 'tactil' ? 'Pantalla táctil' : 'Control o teclado') + '<span class="fl"> ▶</span>';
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
      'Clic en una fila: lado izquierdo baja, lado derecho sube · Clic en las solapas para cambiar' + '</div>';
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
      if (r.k === 'nivel2' && AJ.nivel3 <= AJ.nivel2) AJ.nivel3 = AJ.nivel2 + 50;
      if (r.k === 'nivel3' && AJ.nivel3 <= AJ.nivel2) AJ.nivel2 = Math.max(50, AJ.nivel3 - 50);
      if (r.k === 'velInicial' && AJ.velMax < AJ.velInicial) AJ.velMax = AJ.velInicial;
    } else if (r.tipo === 'bool') AJ[r.k] = !AJ[r.k];
    else if (r.tipo === 'giro') { est.rot = ((est.rot || 0) + (dir < 0 ? 270 : 90)) % 360; est.giroManual = true; ajustar(); }
    else if (r.tipo === 'modo') {
      var MODOS = ['celular', 'control', 'tactil'], act = AJ.celular ? 0 : est.modo === 'tactil' ? 2 : 1, nu = MODOS[(act + (dir < 0 ? 2 : 1)) % 3];
      AJ.celular = nu === 'celular'; if (nu !== 'celular') est.modo = nu;
      armarFilas();
    }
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
  var mantener = null;
  function inicioToque(x, y) {
    t0 = { x: x, y: y, t: Date.now() };
    /* panel de operador: mantener apretado 2 segundos (mouse o dedo) en la esquina de arriba a la izquierda del inicio */
    clearTimeout(mantener);
    var p = enEscenario(x, y);
    if (pantalla === 'inicio' && p[0] < 350 && p[1] < 350) mantener = setTimeout(function () { if (t0 && pantalla === 'inicio') { t0 = null; abrirAdmin(); } }, 2000);
  }
  function finToque(x, y, el) {
    clearTimeout(mantener);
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
        if (r.tipo === 'num' || r.tipo === 'bool' || r.tipo === 'modo' || r.tipo === 'giro') { cambiar(r, q[0] < 540 ? -1 : 1); confirma = ''; pintarAdmin(); }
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
  Mundo3D.iniciar($('mundo'), MONEDA);
  raf(bucle);
  /* para probar desde la consola del navegador */
  window.__pauli = { info: function () { return Mundo3D.info(); }, est: function () { return est; }, partida: function () { return J; }, tecla: tecla, partidas: function () { return partidas; } };
})();

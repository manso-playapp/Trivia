/* Pauli corre: el mundo en 3D (Three.js). Dibuja la calle, los edificios, los faroles, los obstáculos, las monedas y a Pauli
   a partir del estado de la partida que lleva app.js. La lógica del juego (carriles, saltos, choques, puntos) no vive acá.
   Unidades: metros. Carril = 2 m. Las alturas del juego (Pauli mide 1,1) se multiplican por ALTO. La cámara mira hacia -z. */
(function () {
  'use strict';
  var T = window.THREE;
  var LANE = 2.0, ALTO = 1.6, VISTA = 80;
  var M = { listo: false };
  var ren, esc, cam, hemi, sol, fondo, pauli, ptex, sombraP, raiz;
  var ciudad = [], faroles = [], brillos = [], rayas = [], LARGO = 0;
  var pool = {}, usados = [];

  function color(c) { return new T.Color(c).convertSRGBToLinear(); }
  function tex(n) { var t = new T.TextureLoader().load(n); t.encoding = T.sRGBEncoding; return t; }
  function texLienzo(c, rep) { var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
  function lienzo(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
  function rnd(a) { var x = Math.sin(a * 127.1 + 31.7) * 43758.5; return x - Math.floor(x); }

  /* ---------- texturas hechas por código ---------- */
  var LADRILLO = texLienzo(lienzo(512, 512, function (g) {
    var filas = 16, cols = 8, h = 32, w = 64, f, k;
    g.fillStyle = '#cfc6bd'; g.fillRect(0, 0, 512, 512);
    for (f = 0; f < filas; f++) for (k = -1; k < cols; k++) {
      var v = 232 + Math.round((rnd(f * 31 + k) - 0.5) * 30), x = k * w + (f % 2 ? w / 2 : 0);
      g.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 8) + ')'; g.fillRect(x + 3, f * h + 3, w - 6, h - 6);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 3, f * h + 3, w - 6, 3);
    }
    for (k = 0; k < 3000; k++) { g.fillStyle = 'rgba(0,0,0,' + (rnd(k) * 0.05) + ')'; g.fillRect(rnd(k + 9) * 512, rnd(k + 77) * 512, 2, 2); }
  }), true);
  var GRANO = texLienzo(lienzo(256, 256, function (g) {
    g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
    for (var k = 0; k < 2500; k++) { g.fillStyle = 'rgba(' + (rnd(k) > 0.5 ? '255,255,255' : '0,0,0') + ',' + (rnd(k + 3) * 0.06) + ')'; g.fillRect(rnd(k + 5) * 256, rnd(k + 8) * 256, 3, 3); }
  }), true);
  var FLECHAS = texLienzo(lienzo(128, 256, function (g) {
    g.fillStyle = '#2a2f4a'; g.fillRect(0, 0, 128, 256);
    g.fillStyle = '#f2b51f'; g.fillRect(0, 0, 12, 256); g.fillRect(116, 0, 12, 256);
    g.fillStyle = '#5fe0ff';
    [40, 140].forEach(function (y) { g.beginPath(); g.moveTo(24, y + 50); g.lineTo(64, y); g.lineTo(104, y + 50); g.lineTo(104, y + 78); g.lineTo(64, y + 30); g.lineTo(24, y + 78); g.closePath(); g.fill(); });
  }));
  var BRILLO = texLienzo(lienzo(128, 128, function (g) {
    var gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,236,170,1)'); gr.addColorStop(0.3, 'rgba(255,210,120,.55)'); gr.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }));

  /* ---------- materiales compartidos: los edificios usan unos pocos, así los cambios de nivel son baratos ---------- */
  var PALETA = [0xf2a04e, 0xe0604a, 0xf6c23e, 0x26a69a, 0xb066d8, 0xf0709e, 0x4fb2ea, 0x72c060];
  var MATS = {}, VIDRIO = null;
  function mat(clave, c, mapa) {
    if (!MATS[clave]) MATS[clave] = new T.MeshLambertMaterial({ color: color(c), map: mapa || null });
    return MATS[clave];
  }
  function pintar(obj, k) {
    obj.traverse(function (o) {
      if (!o.isMesh) return;
      var n = o.material.name || '';
      if (/Glass/.test(n)) { if (!VIDRIO) VIDRIO = new T.MeshLambertMaterial({ color: color(0x4cc4ec), emissive: color(0x1d3a52) }); o.material = VIDRIO; return; }
      if (/Brick/.test(n)) { var c = PALETA[k % PALETA.length]; o.material = mat('l' + c, c, LADRILLO); return; }
      if (/Trim_Dark/.test(n)) o.material = mat('td', 0x5a2f8a, GRANO);
      else if (/Trim_Green/.test(n)) o.material = mat('tg', 0x1f9a86, GRANO);
      else if (/MetalConcrete/.test(n)) o.material = mat('mc', 0xf3dcc0, GRANO);
      else if (/Trim/.test(n)) o.material = mat('tr', 0xfbf1de, GRANO);
      else if (/Dirt/.test(n)) o.material = mat('ti', 0x6a4a32);
      else o.material = mat('co', 0xe6dcea, GRANO);
    });
  }

  /* ---------- ambientes de los tres niveles ---------- */
  var AMB = [null,
    { cielo: 0x5aa8ea, niebla: 0xe9c9e4, cerca: 120, lejos: 300, hCielo: 0xffffff, hSuelo: 0x8a6aa8, hI: 0.55, sCol: 0xffe7c4, sI: 1.15, sPos: [-30, 50, 20], tinte: 0xffffff, vidrio: 0x1d3a52, luz: 0 },
    { cielo: 0xf3a46e, niebla: 0xf2b48a, cerca: 110, lejos: 280, hCielo: 0xffd6b8, hSuelo: 0x7a4a7a, hI: 0.5, sCol: 0xff9d58, sI: 1.25, sPos: [45, 22, -10], tinte: 0xffc49c, vidrio: 0x6a3a2a, luz: 0.35 },
    { cielo: 0x1c1640, niebla: 0x2a2152, cerca: 90, lejos: 260, hCielo: 0x8a86ff, hSuelo: 0x2a1a4a, hI: 0.5, sCol: 0xa8b4ff, sI: 0.45, sPos: [-20, 40, 30], tinte: 0x5a52a6, vidrio: 0xffc35a, luz: 1 }
  ];
  var amb = null, meta = null;
  function copiaAmb(a) {
    return { cielo: new T.Color(a.cielo), niebla: new T.Color(a.niebla), cerca: a.cerca, lejos: a.lejos, hCielo: new T.Color(a.hCielo), hSuelo: new T.Color(a.hSuelo),
      hI: a.hI, sCol: new T.Color(a.sCol), sI: a.sI, sPos: new T.Vector3(a.sPos[0], a.sPos[1], a.sPos[2]), tinte: new T.Color(a.tinte), vidrio: new T.Color(a.vidrio), luz: a.luz };
  }
  M.nivel = function (n, ya) {
    meta = copiaAmb(AMB[n]);
    if (ya || !amb) amb = copiaAmb(AMB[n]);
  };
  function aplicarAmb(dt) {
    var k = Math.min(1, dt * 0.9);
    ['cielo', 'niebla', 'hCielo', 'hSuelo', 'sCol', 'tinte', 'vidrio'].forEach(function (c) { amb[c].lerp(meta[c], k); });
    amb.sPos.lerp(meta.sPos, k);
    ['cerca', 'lejos', 'hI', 'sI', 'luz'].forEach(function (c) { amb[c] += (meta[c] - amb[c]) * k; });
    esc.background.copy(amb.cielo).convertSRGBToLinear();
    esc.fog.color.copy(amb.niebla).convertSRGBToLinear(); esc.fog.near = amb.cerca; esc.fog.far = amb.lejos;
    hemi.color.copy(amb.hCielo).convertSRGBToLinear(); hemi.groundColor.copy(amb.hSuelo).convertSRGBToLinear(); hemi.intensity = amb.hI;
    sol.color.copy(amb.sCol).convertSRGBToLinear(); sol.intensity = amb.sI; sol.position.copy(amb.sPos);
    fondo.material.color.copy(amb.tinte).convertSRGBToLinear();
    if (VIDRIO) VIDRIO.emissive.copy(amb.vidrio).convertSRGBToLinear();
    for (var i = 0; i < brillos.length; i++) { brillos[i].material.opacity = amb.luz; brillos[i].visible = amb.luz > 0.03; }
  }

  /* ---------- armado de la escena ---------- */
  function plano(w, l, c, x, y) {
    var m = new T.Mesh(new T.PlaneGeometry(w, l), new T.MeshLambertMaterial({ color: color(c) }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, -l / 2 + 12); esc.add(m); return m;
  }
  function recorte(t, w, h) {
    var g = new T.PlaneGeometry(w, h); g.translate(0, h / 2, 0);
    return new T.Mesh(g, new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.25 }));
  }
  function base64(b) { var s = atob(b), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }

  var TX = {};
  M.iniciar = function (lienzoGL, monedaCanvas, hecho) {
    ren = new T.WebGLRenderer({ canvas: lienzoGL, antialias: false, powerPreference: 'high-performance' });
    ren.setPixelRatio(1); ren.setSize(1080, 1920, false); ren.outputEncoding = T.sRGBEncoding;
    esc = new T.Scene(); esc.background = new T.Color(); esc.fog = new T.Fog(0xffffff, 90, 200);
    cam = new T.PerspectiveCamera(60, 1080 / 1920, 0.1, 400);
    hemi = new T.HemisphereLight(0xffffff, 0x888888, 0.5); esc.add(hemi);
    sol = new T.DirectionalLight(0xffffff, 1); esc.add(sol);
    raiz = new T.Group(); esc.add(raiz);

    fondo = new T.Mesh(new T.PlaneGeometry(130, 130), new T.MeshBasicMaterial({ map: tex('assets/ciudad.jpg'), fog: false }));
    fondo.position.set(0, 58, -185); fondo.renderOrder = -10; fondo.material.depthWrite = false; esc.add(fondo);

    plano(7.2, 197, 0x54406f, 0, 0);
    plano(4.2, 197, 0xe896bd, -5.3, 0.15); plano(4.2, 197, 0xe896bd, 5.3, 0.15);
    plano(0.25, 197, 0xffffff, -3.65, 0.16); plano(0.25, 197, 0xffffff, 3.65, 0.16);
    var rmat = new T.MeshBasicMaterial({ color: 0xffffff });
    /* las 88 rayas de los carriles en una sola malla (una sola llamada de dibujo) */
    var rp = [], ri = [], nv = 0;
    for (var i = 0; i < 45; i++) [-LANE / 2, LANE / 2].forEach(function (x) {
      var z = 10 - i * 5;
      rp.push(x - 0.07, 0, z - 1, x + 0.07, 0, z - 1, x + 0.07, 0, z + 1, x - 0.07, 0, z + 1);
      ri.push(nv, nv + 2, nv + 1, nv, nv + 3, nv + 2); nv += 4;
    });
    var rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(rp, 3)); rg.setIndex(ri);
    var rm = new T.Mesh(rg, rmat); rm.position.y = 0.02; rm.frustumCulled = false; esc.add(rm); rayas.push(rm);

    ['caja', 'valla', 'cono', 'farol'].forEach(function (n) { TX[n] = tex('assets/' + n + '.png'); });
    TX.moneda = texLienzo(monedaCanvas);
    for (i = 0; i < 12; i++) [-1, 1].forEach(function (l) {
      var f = recorte(TX.farol, 1.1, 4); f.position.x = l * 4.1; f.userData.z0 = 10 - i * 18 - (l > 0 ? 9 : 0); if (l > 0) f.scale.x = -1; esc.add(f); faroles.push(f);
      var b = new T.Sprite(new T.SpriteMaterial({ map: BRILLO, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 }));
      b.scale.set(2.6, 2.6, 1); b.position.set(l * 4.1, 3.75, 0); b.userData.f = f; esc.add(b); brillos.push(b);
    });

    ptex = tex('assets/pauli-corre.png'); ptex.repeat.set(1 / 5, 1);
    var pimg = new Image(); pimg.onload = function () {
      var hP = 1.1 * ALTO, wP = hP * (pimg.naturalWidth / 5) / pimg.naturalHeight, g = new T.PlaneGeometry(wP, hP); g.translate(0, hP / 2, 0);
      pauli.geometry.dispose(); pauli.geometry = g;
    }; pimg.src = 'assets/pauli-corre.png';
    pauli = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: ptex, transparent: true, alphaTest: 0.1 }));
    esc.add(pauli);
    sombraP = new T.Mesh(new T.CircleGeometry(0.55, 24), new T.MeshBasicMaterial({ color: 0x1e0a28, transparent: true, opacity: 0.32, depthWrite: false }));
    sombraP.rotation.x = -Math.PI / 2; sombraP.position.y = 0.03; esc.add(sombraP);

    M.nivel(1, true); aplicarAmb(1);

    /* edificios: se cargan de los modelos empaquetados y se reparten a los dos lados */
    var gl = new T.GLTFLoader(), nombres = ['chico', 'medio', 'grande', 'cantero'], base = {}, faltan = nombres.length;
    nombres.forEach(function (n) {
      gl.parse(base64(window.PAULI_MODELOS[n]), '', function (g) {
        base[n] = g.scene; if (--faltan === 0) armar(base);
      }, function (e) { if (window.console) console.error('modelo ' + n, e); });
    });
    function armar(b) {
      var ANCHO = { chico: 12.5, medio: 15, grande: 20.6 }, tipos = ['chico', 'medio', 'grande'];
      M.cantero = b.cantero; pintar(M.cantero, 0);
      [-1, 1].forEach(function (lado) {
        var z = 12, k = lado > 0 ? 3 : 0;
        while (z > -175) {
          var n = tipos[(k * 7 + (lado > 0 ? 1 : 0)) % 3], e = b[n].clone(true), w = ANCHO[n];
          pintar(e, k * 3 + (lado > 0 ? 1 : 0));
          e.rotation.y = lado > 0 ? -Math.PI / 2 : Math.PI / 2;
          e.position.set(lado * 7.6, 0.15, 0); e.userData.z0 = z - (lado > 0 ? w : 0);
          esc.add(e); ciudad.push(e); z -= w + 0.4; k++;
        }
        LARGO = Math.max(LARGO, 12 - z);
      });
      M.listo = true; if (hecho) hecho();
    }
  };
  M.calidad = function (q) { var w = Math.round(1080 * q), h = Math.round(1920 * q); if (ren.domElement.width !== w) ren.setSize(w, h, false); };

  /* ---------- objetos de la partida (se reciclan) ---------- */
  function tomar(tipo, def, img) {
    var l = pool[tipo] || (pool[tipo] = []), m = l.pop();
    if (!m) {
      if (tipo === 'moneda') { m = new T.Mesh(new T.PlaneGeometry(0.62, 0.62), new T.MeshBasicMaterial({ map: TX.moneda, transparent: true, alphaTest: 0.3, side: T.DoubleSide })); }
      else if (tipo === 'rampa') {
        var g = new T.BufferGeometry(), L = 2.4 * 1, A = 1.7, H = 0.45 * ALTO;
        var v = [-A / 2, 0, 0, A / 2, 0, 0, A / 2, H, -L, -A / 2, H, -L, -A / 2, 0, -L, A / 2, 0, -L];
        g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 1], 2));
        g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 1, 5, 2]); g.computeVertexNormals();
        m = new T.Mesh(g, new T.MeshLambertMaterial({ map: FLECHAS, side: T.DoubleSide }));
      } else if (tipo === 'cantero') { m = M.cantero.clone(true); m.scale.set(0.8, 1.15, 0.6); }
      else { var h = def.alto * ALTO * 1.15, w = h * img.naturalWidth / Math.max(1, img.naturalHeight); m = recorte(TX[def.img], w, h); }
      esc.add(m);
    }
    m.visible = true; m.userData.tipo = tipo; usados.push(m); return m;
  }
  function soltarTodo() { for (var i = 0; i < usados.length; i++) { var m = usados[i]; m.visible = false; m.rotation.set(0, 0, 0); pool[m.userData.tipo].push(m); } usados = []; }

  var vec = new T.Vector3();
  M.proyectar = function (carril, h, z) {
    vec.set(carril * LANE, h * ALTO, -z).project(cam);
    return [(vec.x + 1) * 540, (1 - vec.y) * 960];
  };

  var reloj = 0, sombraObj = [];
  M.dibujar = function (J, op) {
    if (!M.listo) return;
    var ahora = Date.now() / 1000, dt = reloj ? Math.min(0.1, ahora - reloj) : 0.016; reloj = ahora;
    aplicarAmb(dt);
    var d = J ? J.d : ahora * 6, i, o, m, z;
    /* lo que se repite: edificios, faroles, rayas */
    for (i = 0; i < ciudad.length; i++) { m = ciudad[i]; z = m.userData.z0 + d % LARGO; if (z > 40) z -= LARGO; m.position.z = z; }
    for (i = 0; i < faroles.length; i++) { m = faroles[i]; z = m.userData.z0 + d % 216; if (z > 12) z -= 216; m.position.z = z; }
    for (i = 0; i < brillos.length; i++) brillos[i].position.z = brillos[i].userData.f.position.z;
    rayas[0].position.z = d % 5;

    soltarTodo();
    var px = J ? J.px : 0;
    if (J) for (i = 0; i < J.objs.length; i++) {
      o = J.objs[i]; z = o.pos - J.d;
      if (z > VISTA || z < -6 || o.tomada) continue;
      if (o.tipo === 'moneda') {
        m = tomar('moneda'); m.position.set(o.carril * LANE, o.h * ALTO, -z);
        m.scale.x = Math.max(0.15, Math.abs(Math.cos(ahora * 3.8 + o.fase)));
      } else if (o.tipo === 'rampa') { m = tomar('rampa'); m.position.set(o.carril * LANE, 0.01, -z); }
      else {
        var def = op.DEF[o.tipo]; if (!def) continue;
        m = tomar(o.tipo, def, op.IMG[def.img] || {});
        m.position.set(o.carril * LANE, 0.02, -z);
        if (o.vuela) { var t = o.vt; m.position.x += o.dir * t * 3.2; m.position.y = (t * 5 - t * t * 6) * ALTO; m.rotation.z = -o.dir * t * 6; }
      }
    }
    /* Pauli */
    var cuadro = J && J.enAire ? 4 : (J && op.corre ? Math.floor(J.paso) % 4 : 0);
    ptex.offset.x = cuadro / 5;
    var py = J ? J.py : 0;
    pauli.position.set(px * LANE, py * ALTO - (cuadro === 4 ? 0.08 : 0), 0);
    pauli.rotation.z = J ? J.inclina * -0.1 + (J.fin && J.vidas <= 0 ? 0.25 : 0) : 0;
    pauli.visible = !(J && J.inv > 0 && !J.fin && Math.floor(J.inv * 12) % 2 === 0);
    var k = Math.max(0.35, 1 - py * 0.25); sombraP.position.x = px * LANE; sombraP.scale.set(k, k * 0.35, 1);
    /* cámara: sigue un poco a Pauli y tiembla en los choques */
    var cx = px * LANE * 0.4, sx = 0, sy = 0;
    if (J && op.corre && J.sacudon > 0) { sx = (Math.random() - 0.5) * 0.5 * J.sacudon / 0.4; sy = (Math.random() - 0.5) * 0.3 * J.sacudon / 0.4; }
    cam.position.set(cx + sx, 4.4 + sy, 6.4); cam.lookAt(cx, 0, -20);
    ren.render(esc, cam);
  };
  M.escena = function () { return esc; };
  M.info = function () { return ren ? ren.info.render.triangles + ' tris, ' + ren.info.render.calls + ' llamadas' : ''; };
  window.Mundo3D = M;
})();

/* Pauli corre — valores de fábrica. Durante el evento todo se edita desde el panel de operador.
   Si cambiás algo acá, cambiá también "id" para que el dispositivo descarte los ajustes guardados.
   El ranking se guarda aparte y no se borra al cambiar el id. */
window.PAULI_CONFIG = {
  id: 'pauli-8-9',
  ranking: 'r1',          /* cambiarlo borra el ranking guardado al abrir el juego (una sola vez) */
  /* sala en internet para jugar con el celular (Supabase Realtime, clave pública) */
  realtime: { url: 'https://qsqhbzwtidqxxeaoepcl.supabase.co', clave: 'sb_publishable_GKXNx5AukBCYtzERTSweTg_gPxAE6j-' },
  giro: 270,               /* en pantallas horizontales el juego se gira solo (tele colgada vertical). null = no girar */
  pin: '1234',              /* PIN del panel (táctil y celular). Con mouse: mantener apretado 2 s arriba a la izquierda del inicio; con control: ↑ ↑ ↓ ↓ */
  ajustes: {
    vidas: 3,               /* corazones por partida */
    segundos: 60,           /* duración máxima de cada partida; 0 = sin límite, termina al perder las vidas */
    velInicial: 11,         /* metros por segundo al arrancar */
    velMax: 17,
    acelera: 0.15,          /* cuánto sube la velocidad por segundo */
    obstaculos: 5,          /* 1 (pocos) a 10 (muchos) */
    monedas: 6,             /* 1 (pocas) a 10 (muchas) */
    rampas: true,           /* rampas que dan un salto largo */
    nivel2: 250,            /* metros donde empieza el nivel 2 (Atardecer) */
    nivel3: 550,            /* metros donde empieza el nivel 3 (Noche de fiesta) */
    puntosMoneda: 10,
    bonusNivel: 50,         /* puntos extra al llegar a los niveles 2 y 3 */
    puntosMetro: 1,         /* puntos por cada 10 metros recorridos */
    pedirNombre: true,      /* al terminar, cargar el nombre con el teclado en pantalla */
    largoNombre: 10,
    segundosRanking: 6,     /* el ranking final vuelve solo al inicio */
    segundosNombre: 40,     /* si nadie escribe el nombre, se guarda como "Jugador N" */
    celular: true,          /* se juega escaneando el QR con el celular (necesita internet); false = control remoto o teclado */
    sensibilidad: 6,        /* 1 (hay que inclinar mucho el celular) a 10 (con poquito alcanza) */
    sonido: true,
    musica: true,
    volumen: 7,             /* 0 a 10 */
    calidad: 100,           /* resolución interna máxima del juego, en % */
    calidadAuto: true,      /* baja la resolución sola si el equipo no llega a ~45 cuadros por segundo */
    fps: true               /* muestra abajo a la izquierda los cuadros por segundo (para probar en el televisor) */
  }
};

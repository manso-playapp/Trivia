/* Pauli corre — valores de fábrica. Durante el evento todo se edita desde el panel de operador.
   Si cambiás algo acá, cambiá también "id" para que el dispositivo descarte los ajustes guardados.
   El ranking se guarda aparte y no se borra al cambiar el id. */
window.PAULI_CONFIG = {
  id: 'pauli-8-1',
  pin: '1234',              /* solo para el modo táctil; con control se entra con ↑ ↑ ↓ ↓ en la pantalla de inicio */
  ajustes: {
    vidas: 3,               /* corazones por partida */
    segundos: 60,           /* duración máxima de cada partida; 0 = sin límite, termina al perder las vidas */
    velInicial: 11,         /* metros por segundo al arrancar */
    velMax: 24,
    acelera: 0.22,          /* cuánto sube la velocidad por segundo */
    obstaculos: 5,          /* 1 (pocos) a 10 (muchos) */
    monedas: 6,             /* 1 (pocas) a 10 (muchas) */
    rampas: true,           /* rampas que dan un salto largo */
    personajes: true,       /* Nick y Judy parados en la vereda */
    puntosMoneda: 10,
    puntosMetro: 1,         /* puntos por cada 10 metros recorridos */
    pedirNombre: true,      /* al terminar, cargar el nombre con el teclado en pantalla */
    largoNombre: 10,
    segundosRanking: 20,    /* el ranking final vuelve solo al inicio */
    sonido: true,
    musica: true,
    volumen: 7,             /* 0 a 10 */
    calidad: 100            /* resolución interna del juego, en %: bajarla si el equipo va lento */
  }
};

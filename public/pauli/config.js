/* Pauli corre — valores de fábrica. Durante el evento todo se edita desde el panel de operador.
   Si cambiás algo acá, cambiá también "id" para que el dispositivo descarte los ajustes guardados.
   El ranking se guarda aparte y no se borra al cambiar el id. */
window.PAULI_CONFIG = {
  id: 'pauli-8-4',
  pin: '1234',              /* solo para el modo táctil; con control se entra con ↑ ↑ ↓ ↓ en la pantalla de inicio */
  ajustes: {
    vidas: 3,               /* corazones por partida */
    segundos: 60,           /* duración máxima de cada partida; 0 = sin límite, termina al perder las vidas */
    velInicial: 8,          /* metros por segundo al arrancar */
    velMax: 13,
    acelera: 0.12,          /* cuánto sube la velocidad por segundo */
    obstaculos: 5,          /* 1 (pocos) a 10 (muchos) */
    monedas: 6,             /* 1 (pocas) a 10 (muchas) */
    rampas: true,           /* rampas que dan un salto largo */
    nivel2: 150,            /* metros donde empieza el nivel 2 (Atardecer) */
    nivel3: 350,            /* metros donde empieza el nivel 3 (Noche de fiesta) */
    puntosMoneda: 10,
    puntosMetro: 1,         /* puntos por cada 10 metros recorridos */
    pedirNombre: true,      /* al terminar, cargar el nombre con el teclado en pantalla */
    largoNombre: 10,
    segundosRanking: 20,    /* el ranking final vuelve solo al inicio */
    sonido: true,
    musica: true,
    volumen: 7,             /* 0 a 10 */
    calidad: 100,           /* resolución interna del juego, en %: bajarla si el equipo va lento */
    fps: true               /* muestra abajo a la izquierda los cuadros por segundo (para probar en el televisor) */
  }
};

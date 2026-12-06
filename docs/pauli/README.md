# Pauli corre — juego para el cumple 8 de Pauli

**Estado: primera versión jugable (APK 1.0), sin probar todavía en el Fire TV.**

Corredor de tres carriles en una ciudad de animales: Pauli corre, junta monedas con huellita y esquiva cajas, vallas y conos. Se juega en un televisor vertical con el control del Fire TV (o táctil). Cada partida suma puntos y al final se muestra el ranking de los 10 mejores. Web estática en `public/pauli/`, misma base que la ruleta de Pilar XV ([guía de juegos offline](../GUIA-JUEGOS-OFFLINE.md)). No usa Next ni Supabase ni red.

## Cómo se juega

| | Control remoto | Táctil |
| --- | --- | --- |
| Cambiar de carril | ← → | Deslizar a los costados |
| Saltar | OK o ↑ | Tocar o deslizar hacia arriba |
| Bajar rápido en el aire | ↓ | Deslizar hacia abajo |
| Pausa | Atrás | Botón ❚❚ abajo a la derecha |

- Arranca con una cuenta 3, 2, 1. Cada choque quita un corazón y da un momento de invulnerabilidad.
- La partida termina al perder todas las vidas o al acabarse el tiempo (si hay límite).
- **Puntos** = monedas × puntos por moneda + (metros ÷ 10) × puntos cada 10 m.
- Al terminar se escribe el nombre con un teclado en pantalla (flechas + OK; Atrás borra) y aparece el ranking con el puesto resaltado. Si quedó fuera del top 10, se avisa el puesto. El ranking vuelve solo al inicio.
- Rampas con flechas celestes: dan un salto largo con una fila de monedas en el aire.

## Panel de operador

- **Con control**: en la pantalla de inicio, ↑ ↑ ↓ ↓ en menos de 3 segundos. Sin PIN.
- **Táctil**: tocar 5 veces la esquina superior izquierda del inicio y PIN `1234`.
- Navegación: ↑ ↓ eligen fila, ← → cambian el valor (en la fila de solapas cambian de solapa), OK confirma, Atrás vuelve. Lo que borra pide OK dos veces.

| Solapa | Qué tiene |
| --- | --- |
| Ranking | Cantidad de partidas, exportar CSV, ver el ranking, borrar una partida, borrar todo |
| Juego | Vidas, duración (o sin límite), velocidad inicial y máxima, aceleración, cantidad de obstáculos y de monedas, rampas, puntos por moneda y cada 10 m, pedir nombre, largo del nombre, segundos del ranking en pantalla |
| Pantalla | Control o táctil, sonido, música, volumen, probar sonido, calidad de imagen (bajarla si va lento), reorientar, valores de fábrica |

Los ajustes se guardan en el equipo. El ranking se guarda aparte (`pauli-ranking`) y **no** se borra con "Valores de fábrica" ni al cambiar el `id` de `config.js`: solo desde el panel.

## Archivos

| Ruta | Qué es |
| --- | --- |
| `public/pauli/config.js` | Valores de fábrica de todos los ajustes. Si se cambian, cambiar también `id`. |
| `public/pauli/index.html`, `style.css`, `app.js` | El juego. Lienzo fijo de 1080×1920 que se escala y rota solo. |
| `public/pauli/assets/inicio.jpg` | Pantalla de inicio que mandó el usuario ("Pauli cumple 8", del Drive). |
| `public/pauli/assets/calle2.jpg`, `lejos.png` | La calle de referencia generada por el usuario: es el fondo, y `lejos.png` es su tramo lejano (con bordes suaves) que se dibuja encima del final del mundo en movimiento. La perspectiva de `app.js` (`HORIZ`, `CX`, `CAM_H`, `ZLEJOS`) está medida sobre esta imagen: si se cambia, hay que volver a medir y rehacer `lejos.png`. |
| `public/pauli/assets/pauli-corre.png` | Tira de 5 cuadros de Pauli (4 corriendo y 1 saltando), recortada del fondo verde. |
| `public/pauli/assets/arbol1.png`, `arbol2.png`, `farol.png`, `local1.png`, `local2.png`, `local3.png` | Decorados generados por el usuario sobre verde y recortados. Los locales se pegan en perspectiva sobre las paredes de los costados (`fachada()` en `app.js`); `local3` es la heladería, sacada de la lámina de muestras; `local1` tiene un piso repetido para que sea más alto. Los toldos se recortan de cada imagen y se dibujan saliendo de la pared. `maceta.png` sale de la imagen del banco. |
| `public/pauli/assets/caja.png`, `valla.png`, `cono.png`, `avatar.png` | Recortes del primer mock: obstáculos y cara para el marcador. |
| `public/pauli/assets/fonts/` | Tipografía Fredoka (licencia OFL incluida). |
| `public/pauli/pauli-corre.apk` | Instalador para Fire TV, versión 1.0. |
| `tools/pauli-apk/` | Contenedor Android (copia del de Pilar, paquete `com.playapp.pauli`) y `build.sh`. |

Las monedas, corazones, rampas, la calle y las veredas se dibujan por código en `app.js`. Se probó un fondo fijo con la calle pintada, pero se descartó: con una imagen quieta el juego no avanza.

## Rearmar la APK

```bash
SDK=<carpeta con android-14 (build-tools 34) y android-34> KEYSTORE=<pauli.keystore> tools/pauli-apk/build.sh public/pauli/pauli-corre.apk
```

Firmada con `pauli.keystore` (alias `pauli`, contraseña `android`, clave de prueba). No está en el repo: se entregó como archivo en la sesión y hay que guardarla en la carpeta del cliente. Subir `versionCode` en `AndroidManifest.xml` en cada entrega. Instalación en el Fire TV: ver la guía de juegos offline.

## Probar en la computadora

Abrir `public/pauli/index.html` en Chrome. Flechas, Enter (OK) y Escape (Atrás). En el primer arranque se elige la orientación con Enter.

## Pendiente

- Probar en el Fire TV real: fluidez (si va lento, bajar "Calidad de imagen"), sonido y música.
- Rearmar la APK con el arte nuevo (la 1.0 tiene la versión anterior).

# Pauli corre — juego para el cumple 8 de Pauli

**Estado: versión 2.0 en 3D con tres niveles (APK 2.1), sin probar todavía en el Fire TV.**

Corredor de tres carriles en una ciudad de animales: Pauli corre, junta monedas con huellita y esquiva cajas, vallas y conos. Se juega en un televisor vertical con el control del Fire TV (o táctil). Cada partida suma puntos y al final se muestra el ranking de los 10 mejores. Web estática en `public/pauli/`, misma base que la ruleta de Pilar XV ([guía de juegos offline](../GUIA-JUEGOS-OFFLINE.md)). No usa Next ni Supabase ni red.

## Jugar con el celular (QR)

Desde diciembre 2026 la opción principal (sin el Fire TV Stick): el juego se abre en el **navegador del Smart TV** desde la dirección publicada en Vercel y en la pantalla de inicio aparece un **QR**. Se escanea con el celular, se toca "¡Listo!" (el iPhone pide permiso para el sensor de movimiento) y se juega:

- **Inclinar el celular** a la izquierda o la derecha: cambia de carril (centro = carril del medio).
- **Tocar la pantalla**: salta. Si el celular no da el sensor, aparecen botones ◀ SALTA ▶.
- Al terminar, el nombre se escribe en el celular. Desde el celular también se ve el ranking y se vuelve a jugar.
- **Tele vertical**: en pantallas horizontales el juego se gira solo (`giro: 270` en config.js). Si queda cabeza abajo: panel → Juego → "Girar la imagen", o abrir `/pauli/?girar=90`.
- **Panel con mouse o dedo en la tele**: mantener apretado 2 segundos en la esquina de arriba a la izquierda del inicio (sin PIN). Dentro, clic en las solapas y en las filas (lado izquierdo baja, derecho sube).
- **Panel desde el celular**: en la pantalla "¡Hola!" del celular, tocar 5 veces seguidas el título; la tele pide el PIN (`1234`) y se escribe en el celular. Después el celular muestra flechas, OK y Atrás para manejar el panel. Solapas: **Juego** (cómo se juega, sensibilidad, vidas, duración, velocidad, sonido), **Avanzado** (resto) y **Ranking**.
- Los archivos propios se cargan con `?v=N` en `index.html` y `control.html`: subir N en cada publicación para que el navegador no use la versión vieja.

**Necesita internet** en la tele y en el celular (el celular puede usar sus datos). La conexión pasa por un canal de Supabase Realtime (proyecto `manso-playapp's Project`, clave pública en `config.js`, sin base de datos). El código de sala queda guardado en la tele, así el QR no cambia entre partidas. Se apaga en el panel (Pantalla → "Jugar con el celular") y vuelve a control remoto o teclado. El sonido en la tele arranca recién cuando se aprieta una tecla del control de la tele (regla de los navegadores).

Archivos: `celular.js` (lado de la tele), `control.html` (página del celular), `lib/supabase.js` y `lib/qrcode.js` (MIT).

## Cómo se juega

| | Control remoto | Táctil |
| --- | --- | --- |
| Cambiar de carril | ← → | Deslizar a los costados |
| Saltar | OK o ↑ | Tocar o deslizar hacia arriba |
| Bajar rápido en el aire | ↓ | Deslizar hacia abajo |
| Pausa | Atrás | Botón ❚❚ abajo a la derecha |

- Arranca con una cuenta 3, 2, 1. Cada choque quita un corazón y da un momento de invulnerabilidad.
- La partida termina al perder todas las vidas o al acabarse el tiempo (si hay límite).
- **Puntos** = monedas × puntos por moneda + (metros ÷ 10) × puntos cada 10 m + bonus por nivel alcanzado.
- Al terminar se escribe el nombre con un teclado en pantalla (flechas + OK; Atrás borra) y aparece el ranking con el puesto resaltado. Si quedó fuera del top 10, se avisa el puesto. El ranking vuelve solo al inicio.
- Rampas con flechas celestes: dan un salto largo con una fila de monedas en el aire.
- **Tres niveles por partida**, según los metros recorridos (se cambian en el panel): 1 Centro (de día), 2 Atardecer (desde 250 m), 3 Noche de fiesta (desde 550 m, ventanas encendidas). Cada nivel suma velocidad y obstáculos (más vallas y conos). Al llegar a los niveles 2 y 3 se suman 50 puntos de bonus (se cambia en el panel).

## Panel de operador

- **Con control**: en la pantalla de inicio, ↑ ↑ ↓ ↓ en menos de 3 segundos. Sin PIN.
- **Táctil**: tocar 5 veces la esquina superior izquierda del inicio y PIN `1234`.
- Navegación: ↑ ↓ eligen fila, ← → cambian el valor (en la fila de solapas cambian de solapa), OK confirma, Atrás vuelve. Lo que borra pide OK dos veces.

| Solapa | Qué tiene |
| --- | --- |
| Ranking | Cantidad de partidas, exportar CSV, ver el ranking, borrar una partida, borrar todo |
| Juego | Vidas, duración (o sin límite), velocidad inicial y máxima, aceleración, cantidad de obstáculos y de monedas, rampas, puntos por moneda, bonus por nivel y puntos cada 10 m, pedir nombre, largo del nombre, segundos del ranking en pantalla |
| Pantalla | Control o táctil, sonido, música, volumen, probar sonido, calidad de imagen (bajarla si va lento), reorientar, valores de fábrica |

Los ajustes se guardan en el equipo. El ranking se guarda aparte (`pauli-ranking`) y **no** se borra con "Valores de fábrica" ni al cambiar el `id` de `config.js`: solo desde el panel o cambiando `ranking` en `config.js` (se borra una vez al abrir).

## Archivos

| Ruta | Qué es |
| --- | --- |
| `public/pauli/config.js` | Valores de fábrica de todos los ajustes. Si se cambian, cambiar también `id`. |
| `public/pauli/index.html`, `style.css`, `app.js` | La partida, las pantallas, el panel y el marcador (lienzo 2D encima del 3D). Lienzo fijo de 1080×1920 que se escala y rota solo. |
| `public/pauli/mundo3d.js` | El mundo en 3D con Three.js: calle, edificios, faroles, obstáculos, monedas, Pauli y los ambientes de cada nivel. |
| `public/pauli/lib/` | Three.js r147 y su cargador de glTF (licencia MIT), versiones sin módulos para WebViews viejos. |
| `public/pauli/assets/3d/modelos.js` | Tres edificios y un cantero del *Downtown City MegaKit* de Quaternius (licencia CC0), sin interiores, simplificados y empaquetados en el código para que carguen sin red. Las texturas de ladrillo y molduras se hacen por código y los colores se eligen en `mundo3d.js`. |
| `public/pauli/assets/ciudad.jpg` | Ciudad ilustrada que cierra la calle (generada por el usuario). |
| `public/pauli/assets/inicio.jpg` | Pantalla de inicio que mandó el usuario ("Pauli cumple 8", del Drive). |
| `public/pauli/assets/pauli-corre.png` | Tira de 5 cuadros de Pauli (4 corriendo y 1 saltando). |
| `public/pauli/assets/farol.png`, `caja.png`, `valla.png`, `cono.png`, `avatar.png` | Recortes: faroles, obstáculos y cara para el marcador. |
| `public/pauli/assets/fonts/` | Tipografía Fredoka (licencia OFL incluida). |
| `public/pauli/pauli-corre.apk` | Instalador para Fire TV, versión 2.1. |
| `tools/pauli-apk/` | Contenedor Android (paquete `com.playapp.pauli`) y `build.sh`. |

Se probaron antes un mundo dibujado en 2D (calle, parque, puente) y se descartó: los edificios por código o recortados de imágenes se veían planos. La versión 2D quedó en el historial de git.

## Rearmar la APK

```bash
SDK=<carpeta con android-14 (build-tools 34) y android-34> KEYSTORE=<pauli.keystore> tools/pauli-apk/build.sh public/pauli/pauli-corre.apk
```

Firmada con `pauli.keystore` (alias `pauli`, contraseña `android`, clave de prueba). No está en el repo: se entregó como archivo en la sesión y hay que guardarla en la carpeta del cliente. Subir `versionCode` en `AndroidManifest.xml` en cada entrega. Instalación en el Fire TV: ver la guía de juegos offline.

## Probar en la computadora

Abrir `public/pauli/index.html` en Chrome. Flechas, Enter (OK) y Escape (Atrás). En el primer arranque se elige la orientación con Enter.

## Pendiente

- Probar en el Fire TV real: fluidez con el contador de cuadros por segundo (abajo a la izquierda; con 30 o más va bien; si va lento, bajar "Calidad de imagen"), sonido y música.
- Después de la prueba, apagar "Mostrar cuadros por segundo" en el panel (o `fps: false` en `config.js`).

# Pauli corre — juego para el cumple 8 de Pauli

**Estado: versión 2.0 en 3D con tres niveles (APK 2.1), sin probar todavía en el Fire TV.**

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

# Rompecabezas deslizante

El clásico juego de ordenar las fichas moviéndolas hacia el espacio vacío. Se puede jugar solo, contra la IA o de a dos, y al terminar te dice **cuántos movimientos tenía la solución más corta**.

Empezó como una app de Android y también tiene versión web.

## App de Android

![Menú, solitario y dos jugadores en la app](docs/version-android.png)

Hecha en Java, con el solucionador en Python dentro del teléfono. El código y cómo compilarla están en [`version-android/`](version-android/).

## Versión web

**[Jugar en línea](https://cesarveraa.github.io/rompecabezas/)**

![Partida de 4 × 4 en la versión web](docs/partida.png)

### Qué se puede hacer

- **Un jugador.** Tableros de 3 × 3, 4 × 4 y 5 × 5, con tres niveles de mezcla. Hay pistas y se guardan los cinco mejores tiempos.
- **Contra la IA.** Los dos parten del mismo tablero. El rival tranquilo y el rápido resuelven como una persona; el imposible usa siempre la solución más corta.
- **Dos jugadores.** En el mismo teclado: uno con W, A, S y D, y el otro con las flechas.
- **Ver la solución.** Paso a paso, con pausa, y se puede seguir jugando desde cualquier punto.
- **Cambiar las fichas.** Números, letras, un paisaje o una imagen tuya. La imagen no sale de tu navegador.

| Contra la IA | Paisaje de 5 × 5 | La web en el celular |
| :---: | :---: | :---: |
| ![Contra la IA](docs/contra-la-ia.png) | ![Paisaje](docs/paisaje.png) | <img src="docs/celular.png" alt="En el celular" width="200"> |

## Cómo resuelve la IA

Un tablero de 4 × 4 tiene más de 10 billones de posiciones posibles, así que no se pueden probar todas. Hay dos solucionadores:

| | La solución más corta | Como una persona |
| --- | --- | --- |
| **Método** | IDA\* con una base de patrones | Coloca fila por fila y termina con un 3 × 3 exacto |
| **Tamaños** | 3 × 3 y 4 × 4 | Todos |
| **Movimientos en 4 × 4** | 52 en promedio | 84 en promedio |

**La base de patrones** guarda, para tres grupos de cinco fichas, cuántos movimientos hacen falta como mínimo para llevarlas a su lugar. Sumar los tres valores da una estimación que nunca se pasa, y con eso IDA\* descarta casi todos los caminos sin perder el mejor.

En 300 tableros de 4 × 4 al azar, la mitad se resolvió en menos de 9 ms, el 95 % en menos de 103 ms y el más difícil tardó 1,5 s. Son tiempos medidos en una laptop con Node.js.

Todo corre en el navegador, en un hilo aparte para que el juego no se congele.

## Correrlo en tu computadora

No hay que instalar dependencias. Solo hace falta un servidor de archivos:

```bash
git clone https://github.com/cesarveraa/rompecabezas.git
cd rompecabezas
python3 -m http.server 8000
```

Después abre <http://localhost:8000>.

Con Node.js 22 o más nuevo:

```bash
npm test                               # pruebas de los solucionadores
node herramientas/generar-patrones.js  # vuelve a crear la base de patrones
```

## Estructura

```text
js/
  tablero.js       reglas del juego y mezcla
  vista.js         dibujo del tablero
  app.js           modos, reloj, pistas y tiempos
  trabajador.js    hilo donde corre la IA
  solucion/        los dos solucionadores y la base de patrones
datos/             base de patrones comprimida (526 KB)
herramientas/      generador de la base
pruebas/           pruebas automáticas
version-android/   la aplicación original de 2024
```

Las pruebas comparan las soluciones de 3 × 3 con las distancias exactas y las de 4 × 4 con tableros publicados cuya solución óptima se conoce.

## Historia

Empezó en 2024 como proyecto de la universidad: una aplicación de Android en Java, con el solucionador en Python dentro del teléfono. Después lo probé también detrás de una API y en C++. En esta versión se agregó el juego web, que funciona sin servidor, el modo completo contra la IA, la solución explicada fila por fila y las pruebas.

La aplicación original se conserva en [`version-android/`](version-android/).

## Límites

- En 5 × 5 no se busca la solución más corta: tardaría demasiado en un navegador.
- Los tiempos se guardan solo en el navegador donde se jugó.
- Se probó en Chrome, en tamaño de escritorio y de celular.

## Contacto

Cesar Vera: [LinkedIn](https://www.linkedin.com/in/cesar-mateo-vera) o [cesar.vera.andrade@gmail.com](mailto:cesar.vera.andrade@gmail.com).

Las tipografías son [Lilita One](https://fonts.google.com/specimen/Lilita+One) y [Nunito](https://fonts.google.com/specimen/Nunito), con licencia SIL Open Font License.

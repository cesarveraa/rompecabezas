# Versión original para Android

La aplicación de la universidad con la que empezó este proyecto, en Java, tal como quedó. La versión actual es [la del navegador](../README.md).

![Menú, solitario y dos jugadores](../docs/version-android.png)

- **Solitario:** letras, números o una foto, con filas y columnas a elección, cronómetro y tiempos guardados.
- **Jugador contra jugador:** por turnos, cada uno con su reloj.
- **Pista y solución en 4 × 4:** el solucionador está en Python y corre dentro de la aplicación con [Chaquopy](https://chaquo.com/chaquopy/), sin internet.
- **Jugador contra IA:** quedó como prototipo y se cierra al abrirlo. Este modo se completó en la versión web.

En `solucionador-cpp/` está la prueba posterior del mismo algoritmo en C++. Se guarda como referencia y no forma parte de la aplicación.

## Compilarla

Hace falta el SDK de Android 34 y Java 17. Se abre esta carpeta en Android Studio, o desde la terminal:

```bash
./gradlew assembleDebug
```

El APK queda en `app/build/outputs/apk/debug/`. Se probó en un emulador con Android 14.

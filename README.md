# Raúlersito Digital — edición local 1.1

Aplicación Android con interfaz y lógica empaquetadas dentro del APK. No requiere conexión a internet para jugar.

## Incluido
- Dominó doble-seis local para 2, 3 o 4 participantes, con modalidad individual o equipos (1+3 contra 2+4), pozo, pases y manos privadas por turno en un único dispositivo.
- Asistente local de dominó. El administrador puede activar/desactivar el control automático exclusivo de Raúlersito.
- Ajedrez local contra un asistente integrado; selección de piezas, movimientos legales básicos, jaque, mate, ahogado y promoción automática a dama.
- Preferencia del asistente guardada localmente.
- WebView bloquea cargas de red y el manifiesto no solicita permiso INTERNET.

## Limitaciones conocidas
- El multijugador incluido es presencial por turnos en el mismo teléfono (hot-seat). La conexión entre teléfonos por Bluetooth o Wi-Fi local aún no está implementada.
- El ajedrez todavía no implementa enroque ni captura al paso. La IA usa evaluación local de material/centro, no un motor de nivel profesional.
- No se incluye cuenta, sincronización, chat ni servicios en la nube.

## Compilar
El workflow de GitHub Actions compila `app/build/outputs/apk/debug/app-debug.apk` y lo publica como artifact `Raulersito-Digital-APK`. GitHub Actions necesita internet para descargar Gradle/Android Gradle Plugin durante la compilación; el APK instalado no necesita internet para jugar.

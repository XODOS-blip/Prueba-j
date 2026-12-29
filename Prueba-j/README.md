# Raúlersito Digital — edición local 1.1

Aplicación Android con interfaz y lógica empaquetadas dentro del APK. No requiere conexión a internet para jugar.

## Incluido
- Dominó doble-seis local para 2, 3 o 4 participantes, con modalidad individual o equipos (1+3 contra 2+4), pozo, pases y manos privadas por turno en un único dispositivo.
- Asistente local de dominó. El administrador puede activar/desactivar el control automático exclusivo de Raúlersito.
- Ajedrez local contra un asistente integrado; selección de piezas, movimientos legales básicos, jaque, mate, ahogado y promoción automática a dama.
- Preferencia del asistente guardada localmente.
- WebView bloquea cargas de red y el manifiesto no solicita permiso INTERNET.

## Entre teléfonos
1. El anfitrión activa su punto de acceso (o todos usan el mismo Wi-Fi), toca "Entre teléfonos" > "Crear sala" y comparte el código.
2. Los demás escriben el código y tocan "Unirse".
3. El anfitrión empieza dominó o ajedrez. Los puestos vacíos los juega la computadora.
Administrador: crea el secreto ADMIN_KEY en GitHub (Settings > Secrets and variables > Actions) antes de compilar. Luego, 5 toques en el título y esa clave.

## Pendiente
Bluetooth, enroque, captura al paso y tablas por repetición o 50 jugadas.

## Termux
    pkg install -y git unzip
    termux-setup-storage
    git clone https://github.com/XODOS-blip/Prueba-j
    unzip -o ~/storage/downloads/raulersito-lan.zip -d Prueba-j
    cd Prueba-j
    git add -A
    git commit -m "Multijugador local"
    git push
GitHub pide un token como contraseña. El APK sale en Actions > ejecución en verde > Artifacts.

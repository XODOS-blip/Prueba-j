# Raúlersito Digital — Android + GitHub Actions

Este proyecto genera un APK Android de prueba automáticamente al hacer `push` a `main`/`master`, o manualmente desde Actions → Build Android APK → Run workflow.

## Descargar el APK
Cuando el workflow termine en verde: GitHub → Actions → ejecución más reciente → Artifacts → `Raulersito-Digital-APK`.

## Importar desde Termux
Descomprime este ZIP, entra a la carpeta y súbelo a tu repositorio:
```bash
pkg update -y
pkg install git unzip -y
unzip raulersito-android-github-actions.zip
cd raulersito-android-github-actions
git init
git branch -M main
git remote add origin https://github.com/XODOS-blip/Prueba-j.git
git add .
git commit -m "Crear app Android y workflow de APK"
git push -u origin main
```
Si el repositorio ya tiene commits, clónalo primero y copia estos archivos dentro de la carpeta clonada para evitar conflictos.

## Qué incluye y límites
- Proyecto Android nativo sencillo con WebView que abre los recursos locales.
- Workflow de GitHub Actions que compila y publica el APK debug como Artifact.
- Botón de IA y motor auxiliar de jugadas legales de dominó.
- Conector opcional a Stockfish para obtener una jugada desde FEN, requiere Internet.

**Transparencia:** el APK y el workflow están configurados para compilar el esqueleto. No es todavía el juego completo ni una IA integrada en una partida real: falta conectar `RaulersitoAI` a la lógica real de turnos/tablero, y probar la compilación en GitHub Actions. El workflow reportará un error si la compilación falla; no se puede prometer “cero errores” sin ejecutarlo en tu repositorio.

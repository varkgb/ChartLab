# Reorganización de js/

## Carpetas
- core/: estado, guardado, audio, archivos, importar y exportar.
- gameplay/: reproducción, dibujo del juego, mecánicas, muerte y scripts.
- chart-editor/: chartear, eventos, auto chart, dificultades, canciones e historial.
- stage-editor/: escena, posiciones, cámara y cinemáticas.
- art-studio/: sprites e iconos.
- ui/: interfaz, menús, idiomas y distribución.

El orden de los <script> en index.html es el mismo de antes. No lo agrupes por carpeta.

## Borrados
revisar.py (raíz y js/), js/index.html, js/sw.js, js/manifest.json, js/dificultades.js, js/utilidades.js, js/reparacion.js.

## Cambios
- «Revisar chart» ahora está en JavaScript: ya no descarga Pyodide ni necesita internet.
- AVISO.md ya no menciona Pyodide.
- gameplay/jugarmod.js se conserva, pero index.html no lo carga (antes tampoco).

## Si usas GitHub
Subir archivos nuevos no borra los viejos: elimina a mano los .js sueltos de js/ y los archivos borrados.

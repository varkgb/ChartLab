# ModLab

**Charter editor y creador de mods y semanas de Friday Night Funkin' desde Android.**

👉 **[Abrir ModLab](https://varkgb.github.io/ModLab)**

## Qué puedes hacer
- Crear y editar charts
- Agregar eventos, textos y movimientos de cámara
- Armar mods y semanas
- Guardar varias canciones
- Personalizar iconos, notas y letras
- Exportar tu mod para Polymod
- Usar el metrónomo y revisar errores del chart
- **Interfaz estilo FNF**: fondo de tablero animado en diagonal y botones con efecto de aplastamiento (squash) optimizados para pulgar en horizontal
- **Modo Global Gratis (Firebase)**: subir mods de la comunidad a Firestore + Storage y descargarlos/instalarlos en la biblioteca local

Hecho para teléfonos Android.

## Configurar Modo Global (Firebase)

1. Crea un proyecto en [Firebase Console](https://console.firebase.google.com/).
2. Activa **Firestore** y **Storage**.
3. En Firestore crea la colección `mods` (las reglas de lectura pueden ser públicas para listar; la escritura según tu preferencia).
4. En Storage permite lectura pública de la carpeta `mods/` (o ajusta las reglas).
5. Copia el objeto `firebaseConfig` de la consola web y pégalo en `js/ui/biblioteca-mods.js` (sustituye los valores `TU_…`).

## Convertir a APK

Este proyecto es una PWA. Para generar un APK nativo se recomienda **Capacitor**:

```bash
npm install -g @capacitor/cli
npm init -y
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init ModLab com.modlab.app --web-dir .
npx cap add android
npx cap sync
npx cap open android
```

Luego abre el proyecto en Android Studio y genera el APK (Build → Build Bundle(s) / APK(s)).

También puedes usar herramientas online de PWA-to-APK o Trusted Web Activity (TWA) con Bubblewrap si prefieres no tocar código nativo.

## ¿Errores o problemas?
Envíame un mensaje privado: **https://x.com/varkgb**

*Proyecto de fans, no oficial.*

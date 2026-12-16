# CaptionThem

[English](#english) · [Español](#español)

## English

[Open CaptionThem](https://gitramonmillan.github.io/CaptionThem/)

> [!NOTE]
> **CaptionThem is under development.**

CaptionThem is a static progressive web app (PWA) that displays live captions using your phone’s microphone. It uses React, TypeScript, and Vite and requires no application server.

### Support the project

If CaptionThem helps you follow conversations, you can [make a voluntary contribution through PayPal](https://paypal.me/ramonmillanh) to support its development. You choose the amount.

### Development

Use Node.js 20.19+ or 22.12+ and npm. The app was tested with Node.js 20.20.2.

```sh
npm ci
npm run dev
```

To build, test, and preview the PWA, install Chrome locally and run the following commands.

```sh
npm run build
npm test
npm run preview -- --host 127.0.0.1
```

The tests simulate speech and intercept the WebSocket connection, so they use no API credits. Open http://127.0.0.1:4173 on the same computer to preview the app.

### Using CaptionThem on your phone

Deploy the contents of `dist/` to a static site served over HTTPS. Open the site in Safari or Chrome, allow microphone access, and tap the center button. You can add the app to your home screen. Accessing a local IP address over plain HTTP prevents mobile microphone access. Keep the page visible during the session. The cached interface can open offline, but speech recognition may require an internet connection.

Web Speech is the default engine. Availability depends on your browser, which may send audio to its recognition service. For group conversations, select Deepgram in Settings (**Configuración**), enter your own API key, and enable speaker identification (**Distinguir hablantes**). Audio goes directly to Deepgram and may incur charges. The app never switches to a paid engine automatically. Speaker labels distinguish voices and may change when people speak at the same time. For Chilean Spanish, the app uses `es-CL` with Web Speech and `es-419` with Deepgram.

Your key stays in memory unless you save it with a password using PBKDF2 and AES-GCM in `localStorage`. Use a project with limited permissions and a spending cap. Encryption cannot protect an unlocked key from malicious scripts. There is no password recovery option. You can delete the key in Settings. Reloading the page clears the transcript. Copy or download the confirmed text from Settings before leaving.

### Pending manual checks

On iPhone and Android, test granting and denying microphone access, pauses, orientation changes, screen locking, and network recovery. Measure how long the first words take to appear with Chilean Spanish speakers. Check Deepgram’s speaker labels with two participants. In the provider’s console, verify the session cost and confirm that billing stops when the session ends.

---

## Español

[Abrir CaptionThem](https://gitramonmillan.github.io/CaptionThem/)

> [!NOTE]
> **CaptionThem está en desarrollo.**

PWA estática para mostrar subtítulos desde el micrófono del teléfono. Usa React, TypeScript y Vite. No requiere servidor de aplicación.

### Apoya el proyecto

Si CaptionThem te ayuda a seguir las conversaciones, puedes [hacer un aporte voluntario por PayPal](https://paypal.me/ramonmillanh) para apoyar su desarrollo. Tú eliges el monto.

### Desarrollo

Usa Node 20.19+ o 22.12+ y npm. La versión probada fue Node 20.20.2.

```sh
npm ci
npm run dev
```

Para generar la PWA y probar la compilación con Chrome instalado localmente:

```sh
npm run build
npm test
npm run preview -- --host 127.0.0.1
```

Las pruebas usan voz simulada y un WebSocket interceptado. No consumen saldo. La vista previa local se abre en http://127.0.0.1:4173 en el mismo computador.

### Uso desde el teléfono

Publica el contenido de dist/ en un sitio estático HTTPS. Abre el sitio en Safari o Chrome, permite el micrófono y toca el botón central. Puedes añadir la app a la pantalla de inicio. Una IP local por HTTP no sirve para el micrófono móvil. Mantén la página visible durante la sesión. La caché permite abrir la interfaz sin conexión, pero el reconocimiento puede requerir Internet.

Web Speech es el motor inicial. Su disponibilidad depende del navegador y puede enviar audio a su servicio de reconocimiento. Para conversaciones grupales selecciona Deepgram en Configuración, introduce tu propia clave y activa Distinguir hablantes. El audio sale hacia Deepgram y puede generar cargos. No hay cambio automático a un motor de pago. Las etiquetas distinguen voces y pueden cambiar cuando se solapan. La interfaz usa es-CL para Web Speech y es-419 para Deepgram.

La clave solo vive en memoria salvo que la guardes con contraseña (PBKDF2 y AES-GCM en localStorage). Usa un proyecto con permisos y gasto limitados. El cifrado no protege una clave desbloqueada frente a scripts maliciosos. No hay recuperación de contraseña. Puedes eliminar la clave en Configuración. La transcripción se pierde al recargar. Copia o descarga el texto confirmado desde Configuración antes de salir.

### Verificación manual pendiente

En iPhone y Android, probar permisos concedidos y rechazados, pausas, cambios de orientación, bloqueo de pantalla y recuperación de red. Comprobar con voces chilenas la demora de las primeras palabras y con dos participantes las etiquetas de Deepgram. Verificar en la consola del proveedor el coste de la sesión y que se detenga al terminar.

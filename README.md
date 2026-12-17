# CaptionThem

[English](#english) · [Español](#español)

## English

[Open CaptionThem](https://gitramonmillan.github.io/CaptionThem/)

> [!NOTE]
> **CaptionThem is under development.**

> [!IMPORTANT]
> **Conversation privacy · Web Speech does not guarantee on-device processing.**
>
> CaptionThem does not save audio recordings or send conversations to a CaptionThem server. The default Web Speech mode requires no API key, but your browser may send audio to an external speech recognition service. If you need audio to stay on your device, this mode cannot guarantee that.
>
> If you select Deepgram, audio goes directly to Deepgram for transcription. CaptionThem keeps the transcript in memory until you clear it or reload the page. Any copies or downloads you make are separate.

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

To clear the transcript, stop listening, tap the eraser beside the rotation button and confirm. The app version appears below the language selector.

### Rotating the screen

Point the phone’s bottom microphone toward the person speaking while keeping the captions upright.

- **Manual (default).** Tap the circular arrow next to Settings to turn the captions and controls 180° without interrupting transcription. Tapping it again reverses the turn. The button also turns off automatic rotation.
- **Automatic.** Enable **Configuración → Giro automático** and allow sensor access if prompted. Tilt the phone slightly so the sensor can detect which end is higher. On a flat surface, the app keeps the last orientation. If the sensor is unavailable, use the arrow.

### Experimental speaker colors for Web Speech

In desktop Chrome 135+, stop listening and enable **Configuración → Web Speech API → Distinguir hablantes (experimental)**. The switch defaults to off and is independent of Deepgram. CaptionThem remembers the switch. Each new listening session starts with empty voice profiles.

When someone speaks again, CaptionThem tries to reuse their color for the whole caption. This feature is unavailable in Safari and Chrome for Android. If the analyzer fails to start, transcription can continue without speaker colors.

The app estimates pitch and brightness locally from the microphone track used by Web Speech. It keeps up to six profiles in memory and stores no audio. The browser may still send speech to its recognition provider. Short, ambiguous or grouped results can remain uncolored. Delayed results, similar voices, changes in pitch and overlapping speech can cause incorrect labels, including in copied or exported text.

To evaluate accuracy, alternate two speakers for 20 phrases, including returns after pauses. Count correct returns, wrong colors and uncolored phrases separately. Repeat with background noise and with speakers of similar pitch.

### Microphone noise suppression

Stop listening, then open **Configuración → Supresión de ruido**. CaptionThem remembers your preference for the next session.

| Setting | When to try it |
| --- | --- |
| **Desactivada** (Off, default) | Try this if quieter voices or people farther from the phone are hard to pick up. |
| **Activada** (On) | Try this when steady background noise interferes with speech. |
| **Automática** (Automatic) | Let the browser choose how to process the audio. |

CaptionThem offers this control with Deepgram on supported devices and with Web Speech in compatible desktop versions of Chrome (135 or later). With Web Speech in Safari or Chrome for Android, the browser manages the filter.

The browser may not apply your preference. While listening, open Settings to check the filter status if the browser reports it. To compare accuracy, repeat the same phrase from the same distance with the filter on and off.

### Pending manual checks

On iPhone and Android, test granting and denying microphone access, pauses, orientation changes, screen locking, and network recovery. Measure how long the first words take to appear with Chilean Spanish speakers. Check Deepgram’s speaker labels with two participants. In the provider’s console, verify the session cost and confirm that billing stops when the session ends.

---

## Español

[Abrir CaptionThem](https://gitramonmillan.github.io/CaptionThem/)

> [!NOTE]
> **CaptionThem está en desarrollo.**

> [!IMPORTANT]
> **Privacidad de las conversaciones · Web Speech no garantiza el procesamiento local.**
>
> CaptionThem no guarda grabaciones de audio ni envía las conversaciones a un servidor propio. El modo predeterminado, Web Speech, funciona sin clave de API, pero el navegador puede enviar el audio a un servicio externo de reconocimiento de voz. Si necesitas que el audio permanezca en tu dispositivo, este modo no ofrece esa garantía.
>
> Si eliges Deepgram, el audio se envía directamente a Deepgram para su transcripción. CaptionThem mantiene el texto en memoria hasta que lo borres o recargues la página. Las copias y descargas que hagas se conservan por separado.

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

Para limpiar la transcripción, detén la escucha, toca la goma de borrar junto al botón de giro y confirma. La versión de la aplicación aparece debajo del selector de idioma.

### Giro de pantalla

Puedes apuntar el micrófono inferior del teléfono hacia quien habla y seguir leyendo los subtítulos al derecho.

- **Manual (predeterminado).** Toca la flecha circular junto a Configuración para girar los subtítulos y los controles 180° sin interrumpir la transcripción. Tócala de nuevo para volver a la posición anterior. El botón también desactiva el giro automático.
- **Automático.** Activa **Configuración → Giro automático** y permite el acceso al sensor si se solicita. Inclina un poco el teléfono para que el sensor detecte qué extremo está más alto. Si lo dejas plano, la app conserva la última orientación. Si el sensor no está disponible, usa la flecha.

### Colores por hablante en Web Speech (experimental)

En Chrome de escritorio 135 o posterior, detén la escucha, abre **Configuración**, selecciona **Web Speech API** y activa **Distinguir hablantes (experimental)**. La opción viene desactivada y es independiente de la de Deepgram. CaptionThem recuerda tu elección. Esta función no está disponible en Safari ni en Chrome para Android.

Cuando alguien vuelve a hablar, CaptionThem intenta aplicar el mismo color a toda su frase. Para ello, estima el tono y el brillo de la voz a partir del audio del micrófono. El análisis se realiza en el dispositivo y mantiene hasta seis perfiles temporales en memoria. Cada sesión comienza sin perfiles. CaptionThem no guarda grabaciones, aunque el navegador puede enviar el audio a su proveedor de reconocimiento.

Si el análisis falla, la transcripción puede continuar sin colores. Las frases breves, ambiguas o agrupadas pueden quedar sin asignar. Las voces similares o superpuestas, los cambios de tono y los retrasos del reconocimiento pueden causar errores de atribución. Revisa las etiquetas antes de compartir el texto copiado o descargado.

Para evaluar la precisión, alternen dos personas durante 20 frases e incluyan pausas. Anoten por separado cuántas veces se conserva el color correcto, se asigna uno equivocado o la frase queda sin color. Repitan con ruido de fondo y con voces de tono similar.

### Supresión de ruido del micrófono

Detén la escucha y abre **Configuración → Supresión de ruido**. CaptionThem recuerda tu preferencia para la próxima sesión.

| Opción | Cuándo probarla |
| --- | --- |
| **Desactivada** (predeterminada) | Si cuesta captar las voces más bajas o alejadas del teléfono. |
| **Activada** | Si un ruido de fondo constante dificulta reconocer las palabras. |
| **Automática** | Si prefieres que el navegador decida cómo procesar el audio. |

CaptionThem ofrece este control con Deepgram en dispositivos compatibles y con Web Speech en versiones compatibles de Chrome de escritorio (135 o posterior). Con Web Speech en Safari o Chrome para Android, el navegador controla el filtro.

El navegador puede no aplicar tu preferencia. Durante la escucha, abre Configuración para consultar el estado del filtro si el navegador lo informa. Para comparar la precisión, repite la misma frase desde la misma distancia con el filtro activado y desactivado.

### Verificación manual pendiente

En iPhone y Android, probar permisos concedidos y rechazados, pausas, cambios de orientación, bloqueo de pantalla y recuperación de red. Comprobar con voces chilenas la demora de las primeras palabras y con dos participantes las etiquetas de Deepgram. Verificar en la consola del proveedor el coste de la sesión y que se detenga al terminar.

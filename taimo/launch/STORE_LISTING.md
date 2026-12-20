# Taimo: fichas de las tiendas (resumen y reglas)

*20 de diciembre de 2026*

Los textos completos, con los caracteres contados, están en:

- `store-listing-es.md` (español): nombre, subtítulo, palabras clave y descripciones para App Store y Google Play.
- `store-listing-en.md` (inglés).
- `app-privacy-labels.md`: etiquetas de privacidad de Apple.
- `google-play.md`: paso a paso de Play Console y respuestas de «Seguridad de los datos».

Este documento recoge **qué se puede y qué no se puede decir**, y los textos que faltaban.

## 1. Reglas para no prometer de más

| No decir | Decir |
|---|---|
| «Funciona con todos los bancos» o «con cualquier tarjeta» | «Lee los avisos de pago de tu banco y de Google Wallet si tu banco los envía» |
| «En iPhone se apunta todo solo» | «En iPhone, los pagos con Apple Pay se apuntan solos con una automatización de Atajos» |
| «Tus datos nunca salen del móvil» | «Tus gastos personales se quedan en tu móvil; solo salen si compartes un grupo o activas tu copia privada en la nube» |
| «Taimo apunta quién ha pagado» | «Taimo apunta lo que cada uno dice haber pagado» (corregido hoy en las dos fichas) |
| «El grupo se sincroniza en todos los móviles» | **Solo cuando el servidor Supabase esté en marcha y probado.** Si se publica antes, hay que quitar esa línea de las dos fichas (línea «Invita por WhatsApp…»). |
| «Seguro», «cifrado de nivel bancario», «certificado» | Nada de eso: no hay certificación. |

## 2. Explicación del acceso a notificaciones (Google Play)

Para las notas a los revisores y la declaración de permisos:

> Taimo is a personal budgeting app. Its core feature is recording card payments automatically without asking for bank credentials. To do that, it uses a NotificationListenerService that the user must enable manually in Android Settings, after an in-app screen explains what it reads.
>
> - It only processes notifications from banking and wallet apps on an in-app list (plus bank SMS that contain card hints). It never opens notifications from messaging, email or social apps, and users can exclude any app.
> - Each notification is parsed on the device to extract amount, merchant and card ending. Notification text is not sent to any server.
> - The feature is optional: the app works with manual entry, receipt photos and bank-statement imports.
> - The user can turn the access off at any time in Android Settings.

Es la misma información que ya muestra la pantalla «Automático» (`src/app/automation.tsx`) antes de abrir los ajustes.

## 3. Respuestas de «Seguridad de los datos» (Google Play)

Resumen. El detalle está en `google-play.md`.

| Pregunta | Respuesta |
|---|---|
| ¿Recoge datos? | Sí: cuenta (correo, si inicias sesión), información financiera (gastos de los grupos compartidos y la copia en la nube), uso de la app (estadísticas, con permiso). |
| ¿Comparte datos con terceros? | No. Supabase y PostHog son encargados del tratamiento, no terceros. |
| ¿Cifrados en tránsito? | Sí (HTTPS). |
| ¿Se pueden borrar? | Sí: «Borrar mi cuenta» en la app y por correo. |
| ¿Opcional? | Sí: la cuenta, la copia, los grupos compartidos y las estadísticas son opcionales. |

Mientras no haya servidor, solo aplicarían las estadísticas (si se activa PostHog). **Rellenar el formulario según lo que lleve la build que se suba.**

## 4. Material gráfico que falta

| Elemento | Estado |
|---|---|
| Icono | `assets/icon.png` (hay que comprobar que exista la versión de 512×512 sin transparencia que pide Google Play). |
| Imagen destacada de Google Play (1024×500) | **Falta.** |
| Capturas de móvil | **Hechas** (20-12-2026): 6 para Google Play (1080 × 1920) y 6 para App Store de 6,7″ (1290 × 2796) en `launch/screenshots/`, con datos de ejemplo. Mejor repetirlas desde un móvil real con la versión final. |
| Vídeo corto (opcional) | Recomendado: pagar con el móvil → el gasto aparece solo. |

## 5. Datos de la ficha que faltan (F)

- Correo de soporte y web de la política de privacidad.
- Nombre del desarrollador (empresa o persona).
- Categoría: Finanzas.
- Público: mayores de 18.
- Clasificación por edades: cuestionario de Google y de Apple (la app no tiene contenido sensible).

# Sacar Taimo en Google Play (solo Android)

Guía paso a paso. Donde pone **Tú**, lo hacéis vosotros. Donde pone **Claude**, lo hago yo.

**Versión 1 sin cuentas ni nube.** La app funciona entera en el móvil: los pagos se apuntan solos, hay presupuestos, pareja, piso y viajes en el propio móvil, y «Paga tu parte» por QR. Sin servidor que mantener ni cuentas de usuario. Así Google no pide el enlace para «borrar mi cuenta» y la política de privacidad es más sencilla. Los grupos compartidos en la nube y las copias de seguridad llegan en la versión 2.

---

## Paso 1 · Cuenta de Google Play (**Tú**, 1–3 días)

1. Entrad en **play.google.com/console** y pagad los **25 $** (una sola vez).
2. Elegid el tipo de cuenta:
   - **Empresa (organización):** recomendada si ya tenéis sociedad. Pide número **D-U-N-S** (gratis, pero tarda días) y **no** exige la prueba obligatoria de 14 días.
   - **Personal:** más rápida, pero Google exige **14 días de prueba cerrada con al menos 12 personas** antes de publicar para todos. Esa prueba es justo la beta, así que no es mala opción.
3. Google verificará la identidad con el DNI o los datos de la empresa. Tarda de horas a pocos días.
4. Invitad a tu socio: **Usuarios y permisos → Invitar → Administrador**.

## Paso 2 · Datos legales (**Tú**, 10 minutos)

Pasadme estos datos y relleno la política de privacidad y las condiciones:
- Nombre legal (empresa o persona) y NIF/CIF.
- Dirección postal.
- Correo de contacto, que puede ser uno de Gmail creado para Taimo.

Yo los publico en una página web y os paso el **enlace de la política de privacidad**, que Google exige.

## Paso 3 · La versión para Google Play (**Claude**)

- Expo crea el archivo para Google Play (**AAB**) firmado. Expo guarda la clave de firma, así que no hay que custodiar nada.
- Antes, cambio la dirección de los QR de «Paga tu parte» a la web nueva (Expo Hosting), porque la de Vercel está pausada. **Tú:** pasadme la dirección que aparece en expo.dev → taimo → **Hosting**.
- Activo la medición de la beta si ya tenéis la clave de PostHog.
- El AAB se descarga desde **expo.dev → taimo → Builds**.

## Paso 4 · Crear la app en Play Console (**Tú**, unos 30 minutos)

**Crear aplicación:**
- Nombre: **Taimo: gastos y presupuesto**
- Idioma: español (España) · App · Gratis

Después, completad el **Panel → Configurar la aplicación** con estas respuestas:

| Sección | Qué poner |
|---|---|
| **Política de privacidad** | El enlace que os paso en el paso 2 |
| **Acceso a la app** | «Todas las funciones están disponibles sin restricciones» (no hay inicio de sesión) |
| **Anuncios** | No contiene anuncios |
| **Clasificación de contenido** | Categoría «Utilidad, productividad, comunicación u otros». Responder **No** a violencia, sexo, drogas, juego con dinero, etc. Sale para todos los públicos |
| **Público objetivo** | 18 años o más |
| **Aplicación de noticias** | No |
| **Seguridad de los datos** | Ver la tabla de abajo |
| **Funciones financieras** | Marcar **«Gestión de finanzas personales / presupuestos»**. **No** marcar préstamos, inversiones, criptomonedas ni pagos |
| **Aplicaciones gubernamentales** | No |
| **Salud** | No |

**Seguridad de los datos** (con la medición de la beta activada):
- ¿Recoge o comparte datos? **Sí**, solo «Actividad en la app → Interacciones en la app».
  - Recogido, **no compartido** con terceros.
  - **Opcional**: el usuario puede decir que no.
  - Para: **Analíticas**.
  - Cifrado en tránsito: **Sí**.
  - El usuario puede pedir que se borren: **Sí**, desactivándolo en Ajustes.
- Los gastos, las notificaciones del banco, las fotos de tickets, los nombres y los datos de cobro **no se recogen**: se procesan solo en el móvil. En Google, «recoger» significa enviarlo fuera del móvil.
- Si se publica **sin** la medición, la respuesta es simplemente **«No recoge datos»**.

**Ficha de Play Store:** copiad los textos del apartado **Google Play** de `launch/store-listing-es.md`, que ya cumplen los límites de caracteres. Hacen falta:
- un icono de 512×512;
- una imagen destacada de 1024×500;
- y al menos 2 capturas del móvil. Sirven las de `launch/recorrido/` (las de Inicio, «Paga tu parte», grupos y resumen son las mejores).

Os preparo el icono y la imagen destacada si me lo pedís.

**Permiso de leer notificaciones:** Google no pide un formulario especial para este permiso, pero sí que la app explique bien antes de pedirlo para qué lo usa. Taimo ya lo hace en la pantalla «Automático».

## Paso 5 · Subir y probar (**Tú** + **Claude**)

1. **Pruebas → Prueba interna → Crear versión → subir el AAB.** La primera vez Google exige subirlo a mano; después lo puedo enviar yo automáticamente.
2. Añadid vuestros correos y los de los primeros probadores. La prueba interna admite hasta 100 personas, está disponible en minutos y no pasa revisión.
3. Cuando os funcione: **Prueba cerrada** con la beta (`launch/beta-300.md`). Con cuenta personal hace falta mantenerla **14 días con 12 o más personas**.
4. **Producción → Crear versión → Enviar a revisión.** La primera revisión suele tardar entre 1 y 7 días.

---

## Lista rápida

- [ ] **Tú:** cuenta de Google Play pagada y verificada
- [ ] **Tú:** datos legales enviados a Claude
- [ ] **Tú:** dirección de Expo Hosting enviada a Claude
- [ ] **Claude:** política de privacidad publicada y enlace enviado
- [ ] **Claude:** QR de «Paga tu parte» apuntando a la web nueva
- [ ] **Claude:** AAB creado en Expo
- [ ] **Tú:** app creada en Play Console y formularios rellenados
- [ ] **Tú:** AAB subido a prueba interna e instalado en vuestros móviles
- [ ] **Todos:** prueba cerrada (beta) y luego producción

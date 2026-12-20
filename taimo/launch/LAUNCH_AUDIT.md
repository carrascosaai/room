# Taimo: auditoría de lanzamiento

*Fecha: 20 de diciembre de 2026. Rama `claude/taimo-design-68o8w0`. Versión 1.0.0.*

Este documento recoge lo que se ha revisado **en el código**, lo que se ha arreglado y lo que sigue pendiente. No da nada por bueno solo porque exista una pantalla: cada punto dice cómo se ha comprobado.

## Gravedad

| Nivel | Qué significa |
|---|---|
| **P0** | Bloquea el lanzamiento: seguridad, pérdida de datos, cálculos de dinero mal hechos. |
| **P1** | Importante: función principal rota, captura poco fiable, sincronización. |
| **P2** | Mejora importante que no bloquea la primera versión. |
| **P3** | Para más adelante. |

---

## 1. Estado de partida (comprobado hoy)

**Tipos y pruebas**
- TypeScript (`npx tsc --noEmit`): **sin errores**.
- Pruebas automáticas (`npx vitest run`): **2380 pasan y 1 se salta**, en 74 archivos.
- Tras los arreglos de hoy: **2383 pasan y 1 se salta**.

**Compilación Android en GitHub Actions**
- Último resultado: **verde** en el commit 84120e1.
- Compila el APK arm64 y lo prueba de principio a fin en un emulador Android 14 (`scripts/android-e2e.sh`).
- Los commits d7dc651 y 4c04567 salen como «cancelled» porque un envío posterior los sustituyó; su código está incluido en 84120e1.

**Pantallas**
- Recorrido automático de **49 rutas**, con datos y con la app vacía (Playwright sobre la versión web).
- Resultado: **0 errores** de JavaScript y ningún texto roto («undefined», «NaN», «Invalid date»).

**Compilación iOS**
- **No comprobada.** Hace falta macOS/EAS con cuenta de Apple.

**Dependencias**
- `npm audit` encuentra 22 avisos en las librerías: 1 crítico, 7 altos y 14 moderados. Detalle en el punto 3.8.

### Estado real de cada parte

| Parte | Estado real |
|---|---|
| Captura automática Android (avisos de banco) | **Operativa.** Probada en emulador (CI) y en un Samsung real. Las reglas tienen cientos de pruebas con avisos reales. |
| Captura iPhone con Apple Pay (Atajos «Transacción») | **Operativa** con la app nativa. Necesita TestFlight o la App Store, que a su vez necesitan la cuenta de Apple. No funciona en Expo Go. |
| Captura iPhone de avisos del banco (iOS 27) | **Parcial.** El atajo de iOS 27 se ha probado en un iPhone real y entrega el texto del aviso. Taimo ya sabe leer ese texto. Falta publicar la acción de Atajos en una app firmada. |
| Apuntar, editar y borrar gastos; carpetas; presupuesto; estadísticas | **Operativo**, solo en el móvil. |
| «Paga tu parte» (QR, página web sin instalar nada) | **Operativo** sin servidor: los datos van en el enlace. |
| Enlace de pago | **Operativo** sin servidor. |
| Grupos en un solo móvil | **Operativo.** |
| **Grupos compartidos entre móviles** | **Implementado, no operativo.** El servidor Supabase no existe todavía. Sin servidor, la app **esconde** los botones de invitar y unirse (`syncConfigured`). |
| **Inicio de sesión (Apple, Google) y copia en la nube** | **Implementado, no operativo.** Depende del mismo servidor y la app **lo esconde** sin él (`authConfigured`). |
| **Borrar cuenta** | **Implementado, no probado contra un servidor real.** |
| Copia en archivo, exportar CSV, importar extractos | **Operativo.** Tiene pruebas automáticas, también con archivos rotos. |
| Lectura de tickets (OCR) | **Operativo en Android** (ML Kit, en el móvil). En iPhone usa Vision de Apple; no probado en un iPhone real. **No funciona en la web.** |
| Widgets | **Operativo en Android.** En iPhone necesita iOS 17 y una build nativa, sin probar en un iPhone real. |
| Bloqueo con Face ID o huella | Implementado con `expo-local-authentication`. **Sin probar en un móvil real.** |
| Estadísticas de beta (PostHog) | Implementado. **Apagado** mientras la compilación no lleve la clave. |

---

## 2. Arreglado hoy

| # | Gravedad | Problema | Solución | Archivos |
|---|---|---|---|---|
| A1 | **P0 (privacidad)** | La copia en la nube prometía no llevar los ingresos, pero sí subía **la nómina** (`salary`), **los Bizum y transferencias recibidos** (`incoming`) y **el saldo de cada cuenta** (`accounts[].balance`). Además, el código decía que el saldo era «solo en el móvil». | `makeCloudBackup` quita esos tres datos. `restoredState` conserva los del móvil al restaurar desde la nube. Tres pruebas nuevas. La copia en archivo sigue llevándolo todo, porque es del usuario. | `src/domain/backup.ts`, `tests/security.test.ts` |
| A2 | **P1 (privacidad)** | «Borrar todos mis datos» borraba los datos de la app, pero no: los pagos pendientes de recoger en Android (podían volver a aparecer al abrir la app), los avisos guardados del modo comprobación ni la sesión de Supabase. | Al borrar también se vacía la cola nativa (`drainPending`), se borran los avisos guardados (`clearMissed`), se apaga el modo comprobación y se cierra la sesión. | `src/app/settings.tsx` |
| A3 | **P1 (claridad)** | En «Paga tu parte», al abrir el aviso de un amigo la app decía «Laura ha pagado 12 € ✅». Taimo **no puede comprobar** un Bizum ni una transferencia. | Ahora dice «Laura dice que te ha pagado 12 €. Compruébalo en tu banco.», en los 20 idiomas. | `src/i18n/locales/*.ts` |
| A4 | **P2 (Google Play)** | El APK pedía el permiso «mostrar sobre otras apps» (`SYSTEM_ALERT_WINDOW`), que Taimo no usa. En una app financiera da mala imagen en la revisión. | Bloqueado en `app.json` (`android.blockedPermissions`). Comprobado generando el proyecto Android con `expo prebuild`. | `app.json` |
| A5 | **P2 (App Store)** | Los textos de permisos de iPhone (cámara, fotos, Face ID) solo estaban en inglés. | Añadidos en español, solo para iPhone (`expo.locales.es` → `ios`). Primero se copiaban también a Android y rompían la comprobación «lint»; corregido, CI en verde (c171699). | `app.json`, `native/locales/es.json` |
| A6 | **P2 (legal)** | La política de privacidad no explicaba lo de A1 ni la copia automática de Android en Google Drive. | Actualizada en español e inglés, con un marcador para decidir sobre `allowBackup`. | `launch/privacy-policy-es.md`, `launch/privacy-policy-en.md` |
| A7 | **P2 (calidad)** | La compatibilidad de las reglas con Android (Java) solo se comprobaba a mano. Una regla válida en JavaScript pero no en Java habría roto el lector de avisos. | Nuevo `scripts/CheckRules.java` en CI, más una comprobación de que el APK no pide `SYSTEM_ALERT_WINDOW`. | `scripts/CheckRules.java`, `.github/workflows/taimo-android.yml` |
| A8 | **P1 (no prometer de más)** | La bienvenida decía «aparece al momento, de cualquier banco», y la pantalla del permiso de Android decía «entiende los avisos de cualquier banco… de cualquier país» y «nada sale de tu móvil». Eso no está probado, y además los grupos y la copia sí salen del móvil. | Ahora dicen «si tu banco te avisa», «más de 100 bancos y carteras» y «el texto de los avisos no sale de tu móvil», en los 20 idiomas. Corregido también «Taimo apunta quién ha pagado» en las fichas de la tienda. | `src/i18n/locales/*.ts`, `launch/store-listing-*.md` |
| A9 | **P2 (rendimiento)** | Cada cambio guardaba todos los datos, uno detrás de otro. Con un historial enorme (20.000 pagos, unos 4 MB), varios cambios seguidos ponían en cola varias escrituras completas. | Ahora, si llegan varios cambios mientras se guarda, solo se escribe el último. Una prueba nueva comprueba que, con 20.000 pagos, todas las cuentas de la app tardan menos de 2 s (en local, menos de 80 ms). | `src/store/persist.ts`, `src/store/store.tsx`, `tests/persist.test.ts`, `tests/perf-big-history.test.ts` |
| A10 | **P2 (soporte)** | Si la app fallaba en el móvil de un probador, no quedaba rastro: solo se veía si la persona pulsaba «Enviar el error» en ese momento, y ese texto podía llevar trozos de datos (por ejemplo, un comercio dentro de un error de lectura). | Nuevo registro de fallos **solo en el móvil** (últimos 10). Antes de guardar se quitan números, texto entre comillas, correos, enlaces y palabras en MAYÚSCULAS (comercios). Nunca se envía solo: va en «Danos tu opinión» si la persona deja «añadir datos del móvil». «Borrar todos mis datos» también lo borra. 8 pruebas. | `src/beta/errorLog.ts`, `src/app/_layout.tsx`, `src/app/opinion.tsx`, `src/app/settings.tsx`, `tests/error-log.test.ts` |
| A11 | **P2 (privacidad)** | Los grupos compartidos se quedaban en el servidor para siempre aunque nadie los usara. | Nueva migración: la función `taimo_purge_inactive_groups` borra los grupos que nadie ha sincronizado en 24 meses (con sus miembros, gastos y pagos), nunca con un plazo menor de 6 meses, y solo la puede ejecutar el servidor. Si el proyecto tiene pg_cron, se programa cada noche. Probada en un Postgres local: borra el grupo viejo, deja el reciente, rechaza plazos cortos, la app no puede ejecutarla y se puede aplicar dos veces. | `supabase/migrations/20261019000000_taimo_purge_inactive_groups.sql` |
| A12 | **P2 (cuentas correctas)** | (1) Al escribir un importe con dos números, como «12,50 € (antes 15,00 €)», los juntaba en 125.015 €. (2) No había límite: «99999999999999999999» se guardaba. (3) En los meses con cambio de hora (marzo y octubre), la media diaria dividía entre 32 días en vez de 31, porque contaba un día como 24 horas exactas. | (1) Solo cuenta el primer número. (2) Más de 999.999.999,99 no se acepta. (3) Nuevo `src/domain/dates.ts` cuenta días de reloj; se usa en estadísticas, asistente, retos, rachas y paga de los niños. 13 pruebas con la hora de Madrid (`tests/dst-dates.test.ts`). | `src/domain/money.ts`, `src/domain/dates.ts`, `src/domain/stats.ts`, `src/domain/assistant.ts`, `src/domain/challenges.ts`, `src/domain/allowance.ts` |

### Intentado y deshecho

- `npm audit fix` cambiaba 142 librerías y mezclaba una versión mayor de `expo-router` (la 58) con el SDK 57.
- Con eso, `npm install` dejaba de funcionar (conflicto de dependencias) y la compilación del proyecto nativo se rompía.
- **Se ha deshecho.** Está explicado en el punto 3.8.

---

## 3. Revisado: lo que está bien y lo que queda

### 3.1 Servidor (Supabase) y control de acceso

**Bien**
- Todas las tablas de grupos tienen el control de acceso por fila (RLS) activado.
- Se han quitado todos los permisos directos sobre las tablas (`revoke all`).
- Solo se accede a través de funciones (`taimo_sync`, `taimo_join`, `taimo_create_group`) que piden el código del grupo.
- El código del grupo tiene **16 caracteres aleatorios (unos 80 bits)**: no se puede adivinar.
- `taimo_sync` limita:
  - tamaños, importes (0 a 1 000 000 €) y filas por llamada;
  - fechas del futuro;
  - escribir en otro grupo (`where t.group_id = v_group_id`).
- `taimo_backups`: cada usuario solo lee y escribe su fila (`auth.uid() = user_id`).
- `taimo_delete_account` borra la copia y el usuario.

**Pendiente**

| Gravedad | Punto |
|---|---|
| **P1** | **El proyecto Supabase no existe.** Las 6 migraciones están probadas en local pero sin aplicar, así que nada de lo que depende del servidor está probado de verdad. Hay que crear un proyecto **propio de Taimo** (no reutilizar otro), aplicar las migraciones y probar invitar, unirse, sincronizar, copia, restaurar y borrar cuenta. |
| **P2** | **Grupos sin dueño.** Cualquiera con el código puede leer y escribir el grupo. Es la decisión de diseño (como Tricount) y está avisada en la migración v4. Un miembro no puede borrar el grupo del servidor. |
| **P2** | ~~Sin plazo de borrado de grupos inactivos.~~ **Preparado (A11).** Falta que Taimo decida el plazo (24 meses por defecto), lo ponga en la política y active pg_cron en Supabase. |
| **P3** | **Sin límite de peticiones por IP** en las funciones públicas. Supabase tiene límites generales; con el tráfico de una beta no es urgente. |

### 3.2 Secretos y configuración

- **No hay claves en el repositorio.** Se buscaron patrones de JWT, claves de PostHog, AWS, claves privadas y `service_role`, y no aparece ninguno.
- Solo existe `.env.example`.
- Todas las claves van en variables `EXPO_PUBLIC_*`:
  - URL de Supabase y su clave pública (anon key). Esa clave pública es visible a propósito y la protege el RLS.
  - Clave de PostHog.
  - Enlaces de la beta.
- No hay `console.log` en `src/`.

**Pendiente (P1).** `runtimeVersion.policy` es `sdkVersion`:
- Una actualización por internet (EAS Update) podría llegar a una versión instalada cuyo código nativo sea más antiguo (por ejemplo, otra versión del módulo de captura). Si la actualización necesita algo que esa versión no tiene, la app falla.
- Antes de la primera versión de tienda hay que cambiarlo a `"fingerprint"` o `"appVersion"`.
- **No se ha cambiado hoy** porque rompería las pruebas con Expo Go que hace Fernando con la rama «beta». Es una decisión a tomar el día que se haga la build de tienda (está en RELEASE_CHECKLIST).

### 3.3 Datos en el móvil

**Bien**
- Los datos se guardan en AsyncStorage, dentro de la zona privada de la app.
- Se guardan en trozos si son grandes. Si no se pueden leer, no se pisan y se apartan (`RESCUE_KEY`).
- Al cargar se limpian los gastos rotos.
- Hay pruebas: `persist.test.ts`, `hydrate-junk.test.ts`, `import-fuzz.test.ts`.

**Pendiente**

| Gravedad | Punto |
|---|---|
| **P2** | **Los datos no van cifrados aparte.** Dependen del cifrado del propio sistema (iPhone con protección de datos; Android 10+ con cifrado de archivos). Es lo habitual en apps de gastos. Cifrarlos con una clave en SecureStore sería una mejora. |
| **P2** | **La sesión de Supabase** se guarda en AsyncStorage, como hace Supabase por defecto en React Native. |
| **Decisión** | **`android:allowBackup="true"`**, el valor por defecto de Expo. Android puede copiar los datos de Taimo en la cuenta de Google del usuario, cifrados. Es útil al cambiar de móvil, pero hay que decidir si se mantiene. Ya está explicado en la política de privacidad. |

### 3.4 Captura Android (`modules/taimo-capture`)

**Bien**
- El lector nunca se cae por un aviso raro: hay un `try/catch` en cada aviso.
- Si Android lo desconecta, pide volver a conectarse (`requestRebind`).
- **Se salta**:
  - los avisos «resumen» de grupo, que duplicarían el pago;
  - los avisos fijos (en curso, música…);
  - las apps privadas (WhatsApp, Telegram…) y las que el usuario ignora. Esos avisos ni se abren.
- Lee el texto largo del aviso (`EXTRA_BIG_TEXT`) o, si no lo hay, el corto.
- Funciona con la app cerrada: los pagos se guardan en una cola (`PendingStore`, hasta 200) y entran al abrir la app.
- Tras reiniciar el móvil, Android vuelve a conectar el lector solo.
- La app avisa si el lector lleva tiempo sin ver nada (`markSeen`) y explica cómo quitar la restricción de batería en Samsung, Xiaomi y Huawei.
- Las reglas están en un único archivo (`taimo_payment_rules.json`) que comparten Kotlin y TypeScript. Las pruebas son cientos de avisos reales en Vitest (CI ejecuta `npm test` en cada envío). La parte Kotlin se comprueba en el emulador (`android-e2e.sh`), y, desde hoy, CI comprueba en cada envío que todas las reglas del JSON funcionan con las expresiones de Java que usa Android (`scripts/CheckRules.java`) y que el APK no pide `SYSTEM_ALERT_WINDOW`.

**Pendiente**

| Gravedad | Punto |
|---|---|
| **P1** | **Pocos móviles reales.** Solo se ha probado en Samsung real y en emulador. Faltan Xiaomi, Huawei, Oppo y Motorola, que cierran apps en segundo plano. Ver TEST_PLAN. |
| **P2** | **Avisos con varios mensajes juntos** (estilo «bandeja de entrada», `EXTRA_TEXT_LINES`) no se leen línea a línea. Ningún banco de la lista los usa para pagos, que se sepa; hay que vigilarlo en la beta. |
| **P2** | **Las reglas no se pueden actualizar sin una versión nueva.** Hoy cambiar el formato de un banco exige publicar la app (o, para la parte JS, una actualización EAS). Un sistema de reglas descargables sería una mejora, pero no hace falta para la versión 1. |

### 3.5 Captura iPhone

**Bien**
- La automatización «Transacción» abre `taimo://capture?...` con importe, comercio y tarjeta.
- Los importes y textos se limitan (`CAPTURE_MAX_AMOUNT`, `CAPTURE_MAX_MERCHANT`, con pruebas en `security.test.ts`).
- Se eliminan los duplicados frente a los avisos del banco (`findDuplicate`).

**Pendiente**

| Gravedad | Punto |
|---|---|
| **P1** | **Nada de la parte iPhone se ha probado en un iPhone real** con una build firmada: Atajos, Siri, widget, Face ID, OCR. Necesita cuenta de Apple Developer y TestFlight. |
| **P1** | **Versión mínima de iOS sin confirmar.** Hay que mirarla en la build (`IPHONEOS_DEPLOYMENT_TARGET` del SDK 57) y ponerla en la ficha. |

### 3.6 Analítica (PostHog)

**Bien**
- Solo envía si hay clave en la compilación **y** el usuario dice que sí.
- No envía importes, comercios ni nombres. Envía qué banco avisó (por ejemplo «bbva»), y eso está declarado en la política.
- `$ip: null` y sin geolocalización. Usa un identificador al azar, que se borra si el usuario retira el permiso.

**Revisión legal (P2).** En las páginas web para invitados («Paga tu parte», enlace de pago) se cuenta la visita **sin pedir permiso**, aunque sin identificador y sin guardar nada en el navegador. Es defendible bajo ePrivacy porque no se guarda nada en el dispositivo, pero lo debe validar un abogado. Si hay dudas, se puede quitar `trackGuest` en una línea.

### 3.7 Enlaces y QR

- Los datos van detrás de «#», así que el navegador no los envía al servidor web.
- Llevan lo que el usuario decide compartir: nombre, importes y su Bizum, IBAN, PayPal o Revolut. Quien tenga el enlace los ve; es lo que se espera.
- Los datos que llegan en un enlace se validan y se limitan (`table-fuzz.test.ts`, `paylink.test.ts`).
- Tras A3, la app **no afirma** que alguien haya pagado: lo marca como «dice que ha pagado».

### 3.8 Dependencias (`npm audit`)

| Gravedad | Punto |
|---|---|
| **P2** | `expo-router` 57 → `query-string` → `decode-uri-component` 0.2.2: un enlace mal formado puede tardar mucho en leerse (denegación de servicio). Solo afectaría a la propia app de quien abre un enlace preparado a propósito. El arreglo real es pasar a la versión de `expo-router` del siguiente SDK de Expo. |
| **P3** | El resto (`cross-spawn`, `node-forge`, `ws`, `zod`, `glob`, `semver`, `terser`…) son **herramientas de compilación** (`@expo/cli`, `@expo/config-plugins`), no van dentro de la app instalada. `cross-spawn` solo afecta a Windows. |

**Pendiente.** Subir al siguiente SDK de Expo cuando salga estable y repetir `npm audit`.

### 3.9 Funciones que dependen de cosas que no existen todavía

La app **ya esconde** todo lo que necesita el servidor si no está configurado:
- Invitar y unirse a grupos: `syncConfigured`.
- Inicio de sesión y copia en la nube: `authConfigured`.

No hay botones visibles que lleven a un servidor inexistente.

La ficha de la tienda (`store-listing-es.md`) **sí** habla de sincronizar grupos. **No se debe publicar** esa frase hasta que el servidor funcione (ver STORE_LISTING.md).

### 3.10 Accesibilidad y experiencia

**Bien**
- Modo sencillo: letra un 18 % más grande y menos opciones.
- Tema oscuro, claro y automático.
- 20 idiomas, comprobados por pruebas (todas las claves presentes y los `{marcadores}` iguales en todos).

**Pendiente**

| Gravedad | Punto |
|---|---|
| **P2** | **Sin revisión con lector de pantalla** (TalkBack, VoiceOver) en un móvil real. En el código: 79 `accessibilityLabel`, y una búsqueda automática no encontró ningún botón de solo icono sin nombre. Falta comprobar el orden de lectura y los gráficos. |
| **P2** | **Traducciones automáticas sin revisar** por nativos (salvo español). |

---

## 4. Resumen de bloqueos para publicar

1. **Cuentas** (decisión y pago de los dueños):
   - Google Play (25 $).
   - Apple Developer (99 €/año).
   - Supabase propio (gratis al empezar).
   - Expo (gratis).
   - PostHog (gratis), opcional.
2. **Datos legales de la empresa** en la política y las condiciones. Hoy son marcadores [ENTRE CORCHETES].
3. **Servidor Supabase** creado y probado de punta a punta. O, si se lanza sin él, **quitar de la ficha** todo lo que dependa de él.
4. **Pruebas en móviles reales**: Android de varias marcas y al menos un iPhone. Ver TEST_PLAN.md.
5. **`runtimeVersion`** cambiado antes de la primera build de tienda.

**Clasificación al cierre de esta auditoría: LISTA PARA BETA (Android).**
- **No** está lista para publicar en tiendas: faltan los puntos 1 a 4.
- La beta de iPhone necesita primero la cuenta de Apple.

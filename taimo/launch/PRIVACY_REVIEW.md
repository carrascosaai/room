# Taimo: revisión de privacidad y seguridad

*20 de diciembre de 2026. Hecha sobre el código. No es asesoramiento legal: los puntos marcados con ⚖️ los tiene que revisar un abogado.*

## 1. Qué datos hay y adónde van

| Dato | Dónde se guarda | ¿Sale del móvil? |
|---|---|---|
| Gastos, carpetas, presupuestos, metas, notas | En el móvil (AsyncStorage) | Solo en la copia en la nube (si inicias sesión) y, si están en un grupo compartido, al servidor del grupo. |
| Lo que ganas al mes, nómina, Bizum y transferencias recibidos, saldos de las cuentas | En el móvil | **No.** Corregido hoy: antes la nómina, los recibidos y los saldos sí iban en la copia en la nube. |
| Texto de los avisos del banco | Solo en el móvil, mientras se procesa. Con el «modo comprobación» encendido se guardan como mucho 15 avisos no entendidos. | No. Solo si el usuario decide mandarlos desde «Danos tu opinión». |
| Registro de fallos de la app | Solo en el móvil, los últimos 10, ya limpios (sin números, comercios, nombres, correos ni enlaces). | No. Solo si el usuario lo manda desde «Danos tu opinión». Se borra con «Borrar todos mis datos». |
| Fotos de tickets | Las elige el usuario. El texto se lee en el móvil (ML Kit o Vision). | No. ⚖️ Google dice que ML Kit puede enviar métricas técnicas anónimas; hay que confirmarlo. |
| Gastos de un grupo compartido, nombres de los miembros, «cómo te pagan» | Servidor Supabase | Sí. Cualquiera con el código del grupo los ve; es la idea de compartir. |
| Cuenta (Apple o Google) | Supabase Auth | Sí, si el usuario inicia sesión. |
| «Paga tu parte» y enlace de pago | Dentro del propio enlace, detrás de «#» | El enlace lo comparte el usuario. El servidor web no recibe la parte de detrás de «#». |
| Estadísticas de uso | PostHog (UE) | Solo con permiso y si la compilación lleva la clave. Sin importes, comercios ni nombres; sí qué banco avisó. |
| Tipos de cambio | Se descargan de jsdelivr, currency-api y open.er-api | La petición no lleva datos del usuario (sí la IP, como cualquier web). |
| Copia automática de Android | Google Drive del usuario, cifrada | Lo hace Android si el usuario la tiene activada (`allowBackup=true`). **Decidir** si se mantiene. |

**Por tanto, no se puede decir «todos tus datos se quedan en el móvil».**

La frase correcta es: *«Tus gastos personales se quedan en tu móvil. Solo salen si compartes un grupo o activas la copia en la nube, y lo que ganas nunca sale»*.

En la app (`settings.privacyText`) y en la ficha de la tienda hay que usar esa frase o una equivalente.

## 2. Comprobaciones hechas

| Punto | Estado |
|---|---|
| Secretos en el repositorio | Ninguno: solo `.env.example`; las claves van en variables de compilación. |
| Comunicación | Todo por HTTPS: Supabase, PostHog, tipos de cambio y web. |
| Control de acceso (RLS) | Tablas de grupos cerradas; solo se usan con funciones que exigen el código del grupo (unos 80 bits, imposible de adivinar). Copia en la nube: cada usuario solo su fila. **Falta probarlo en un servidor real.** |
| Borrar cuenta | La función borra la copia y el usuario. **Los grupos compartidos no se borran** porque son de todos los miembros; la política lo explica. |
| Borrar todos los datos del móvil | Corregido hoy: ahora también vacía lo pendiente del lector de Android, los avisos del modo comprobación y la sesión. |
| Bloqueo de la app | Face ID, huella o código del móvil (`expo-local-authentication`). **Sin probar en un móvil real.** |
| Modo discreto | Oculta las cantidades en el inicio, el widget y los avisos. Tiene pruebas. |
| Lo que lee el lector de Android | Solo apps de banco y cartera de la lista, y SMS con pistas de banco. WhatsApp, Telegram y demás ni se abren (`isPrivate`). |
| Analítica | Solo con permiso, sin IP guardada, con un identificador al azar que se puede borrar. |
| Registros de fallos | No hay `console.log` en el código de la app, ni servicio de registro de errores (como Sentry). Así no se filtran datos, pero tampoco se ven los fallos de los usuarios (ver punto 4). |

## 3. Riesgos que quedan

| Gravedad | Riesgo | Qué hacer |
|---|---|---|
| P1 | El servidor no se ha probado de verdad, así que el RLS y el borrado de cuenta no están comprobados en producción. | Pruebas del punto 2.5 de TEST_PLAN.md antes de abrir los grupos. |
| P2 | Los datos del móvil no van cifrados aparte; dependen del cifrado del sistema. | Opcional: cifrar con una clave en SecureStore. |
| P2 | Los grupos compartidos no tienen dueño: quien tenga el código puede borrar o cambiar gastos. Los cambios son visibles y hay historial de borrados, pero no hay roles. | Aceptable para la versión 1. Explicarlo: «comparte el enlace solo con los del grupo». |
| P2 | ~~No se borran los grupos sin actividad.~~ Preparado: migración `20261019000000_taimo_purge_inactive_groups.sql` (24 meses por defecto). | Decidir el plazo definitivo, escribirlo en la política y activar pg_cron en Supabase. |
| P3 | Sin límite de peticiones propio en el servidor. | Vigilar el uso. |

## 4. Puntos para el abogado ⚖️

1. **Lectura de notificaciones.** Taimo lee el texto de los avisos de apps de banco para detectar pagos. El texto puede incluir datos de terceros (por ejemplo, el nombre de quien te manda un Bizum).
   - Base legal propuesta: la ejecución del servicio que pide el usuario, o su consentimiento expreso al activar el permiso.
   - Todo se procesa en el móvil.
2. **Datos financieros**: no son una «categoría especial» del art. 9 RGPD, pero sí sensibles. Confirmar si hace falta una evaluación de impacto (EIPD).
3. **Estadísticas en las páginas para invitados** sin pedir permiso. Ni cookies ni identificadores: solo «se ha abierto». Confirmar que no hace falta consentimiento (ePrivacy / LSSI art. 22.2). Si hay dudas, se quita.
4. **«Paga para niños»**: la usan los padres y no hay datos del menor más allá de un nombre puesto por el padre. Confirmar la edad mínima (14 años en España, art. 7 LOPDGDD) en las condiciones.
5. **Encargados del tratamiento**: firmar o aceptar los contratos de Supabase, PostHog, Vercel y Expo. Revisar las transferencias a EE. UU.
6. **Conservación y borrado**: plazos de la cuenta, la copia y los grupos.
7. **Responsable del tratamiento, NIF y domicilio**: sin rellenar, porque no hay que inventarlos.

## 5. Derechos del usuario

| Derecho | Cómo se ejerce |
|---|---|
| Acceso y portabilidad | Ajustes → copia en archivo (JSON) o exportar CSV. |
| Borrado | «Borrar todos mis datos» (móvil) y «Borrar mi cuenta» (nube). |
| Rectificación | Editar cualquier gasto. |
| Retirar el permiso de las estadísticas | Ajustes → «Ayudar a mejorar Taimo». |
| Retirar el acceso a los avisos | Ajustes del móvil. |
| Contacto | **Falta el correo de privacidad** en la política. |

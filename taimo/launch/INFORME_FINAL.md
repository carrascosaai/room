# Taimo: informe final de la preparación para el lanzamiento

*20 de diciembre de 2026.* Detalle en LAUNCH_AUDIT.md, TEST_PLAN.md, PRIVACY_REVIEW.md, RELEASE_CHECKLIST.md, STORE_LISTING.md y KNOWN_LIMITATIONS.md.

## 1. Estado inicial

- **Código**
  - Expo SDK 57, TypeScript sin errores, 2380 pruebas pasando.
  - CI de Android en verde: compila y prueba en un emulador.
  - 49 pantallas sin errores.
- **Captura automática**
  - Operativa en Android.
  - En iPhone, solo Apple Pay, y sin probar en una build firmada.
- **Servidor**: grupos compartidos, cuenta y copia en la nube escritos pero **sin servidor**. La app ya los escondía.

## 2. Problemas encontrados

| Gravedad | Problema | Estado |
|---|---|---|
| P0 | La copia en la nube subía la nómina, los Bizum recibidos y los saldos, aunque se prometía lo contrario. | **Corregido** |
| P1 | «Borrar todos mis datos» dejaba pagos pendientes en Android y la sesión iniciada. | **Corregido** |
| P1 | «Paga tu parte» afirmaba «X ha pagado» sin poder comprobarlo. | **Corregido** |
| P1 | Textos que prometían «cualquier banco» y «nada sale del móvil». | **Corregido** |
| P1 | El servidor Supabase no existe. | Pendiente (necesita la cuenta) |
| P1 | Nada de iPhone probado en un móvil real. | Pendiente (necesita la cuenta de Apple) |
| P1 | Pocas marcas de Android probadas. | Pendiente (beta) |
| P1 | `runtimeVersion` podría mandar actualizaciones a versiones con código nativo distinto. | Pendiente, antes de la build de tienda |
| P2 | Permiso `SYSTEM_ALERT_WINDOW` sin usar. | **Corregido** |
| P2 | Permisos de iPhone solo en inglés. | **Corregido** (español) |
| P2 | Reglas de avisos sin comprobar en Java en CI. | **Corregido** |
| P2 | Dependencias con avisos de seguridad, casi todas de herramientas de compilación. | Pendiente (próximo SDK) |
| P2 | Datos del móvil sin cifrado propio; grupos sin dueño ni plazo de borrado; estadísticas de invitados por validar. | Pendiente o decisión |

## 3 y 4. Corregido y archivos modificados

| Archivo | Cambio |
|---|---|
| `src/domain/backup.ts` | Copia en la nube sin dinero que entra ni saldos; se conservan al restaurar. |
| `tests/security.test.ts` | 3 pruebas nuevas. |
| `src/app/settings.tsx` | «Borrar todos mis datos» limpia también lo nativo y la sesión. |
| `src/i18n/locales/*.ts` (20 idiomas) | «Dice que ha pagado»; permiso de Android y bienvenida sin promesas de más. |
| `app.json`, `native/locales/es.json` | Sin `SYSTEM_ALERT_WINDOW`; permisos de iPhone en español. |
| `scripts/CheckRules.java`, `.github/workflows/taimo-android.yml` | Comprobaciones nuevas en CI. |
| `launch/privacy-policy-es.md`, `launch/privacy-policy-en.md` | Copia en la nube y copia automática de Android. |
| `launch/store-listing-es.md`, `launch/store-listing-en.md` | «Lo que cada uno dice haber pagado». |
| `launch/*.md` | 7 documentos nuevos. |
| `CLAUDE.md` | Resumen de la auditoría. |

## 5. Lo que ya funciona (comprobado)

- **Captura en Android**: avisos de banco y carteras, con duplicados, publicidad, Bizum recibidos, cajero, recargas y devoluciones. Comprobado con pruebas, emulador y un Samsung real.
- **Gastos**: apuntar y editar gastos, carpetas, presupuesto, estadísticas e historial.
- **Compartir sin servidor**: «Paga tu parte» y el enlace de pago, en el navegador y sin servidor.
- **Grupos en un solo móvil.**
- **Datos**: copia en archivo, CSV, importar extractos y modo discreto.

## 6. Pendiente

- Servidor (grupos entre móviles, cuenta, copia en la nube, borrar cuenta).
- Todo lo de iPhone en un móvil real.
- Beta con bancos y marcas reales.
- Datos legales.
- Material gráfico de las fichas.

## 7. Pruebas ejecutadas (resultados reales)

| Prueba | Resultado |
|---|---|
| `npx tsc --noEmit` | Sin errores |
| `npx vitest run` | 2383 pasan, 1 se salta (necesita un Supabase local) |
| `java scripts/CheckRules.java` | 16 reglas correctas |
| Recorrido de 49 pantallas (web) | 0 errores |
| `expo prebuild` Android | Correcto; manifiesto revisado |
| CI de Android (compilación + reglas en Java + permisos + emulador) | **Verde** en c171699. Antes falló una vez por un error mío (los textos de permisos de iPhone se copiaban a Android y la comprobación «lint» de Google lo rechazaba); corregido. |
| Compilación de iOS | **No ejecutada** |
| Móviles reales | No ejecutadas en esta sesión |

## 8. Riesgos de seguridad

Ver PRIVACY_REVIEW.md. El principal es que el RLS y el borrado de cuenta no se han probado en un servidor real. No se han encontrado claves en el repositorio.

## 9. Requisitos legales pendientes

- Responsable del tratamiento, NIF, domicilio y correo de privacidad.
- Revisión de un abogado: lectura de avisos, EIPD, estadísticas de invitados, edad mínima, contratos con los encargados, plazos de conservación.
- Condiciones de uso.
- Registro de marca (recomendado).

## 10. Google Play: pendiente

- Cuenta.
- Prueba cerrada de 12 probadores durante 14 días (si la cuenta es personal).
- Fichas y capturas.
- Seguridad de los datos.
- Declaración financiera.
- Clasificación por edades.
- Publicación por fases.

## 11. Apple: pendiente

- Cuenta de Apple Developer.
- TestFlight.
- Pruebas en un iPhone.
- Versión mínima de iOS.
- Ficha, capturas y etiquetas de privacidad.
- Notas para la revisión (Atajos).

## 12. Costes y cuentas

| Servicio | Coste |
|---|---|
| Google Play | 25 $, una vez |
| Apple Developer | 99 €/año |
| Supabase | Gratis al empezar; unos 25 $/mes si crece |
| Expo/EAS | Gratis con límite de builds |
| PostHog | Gratis hasta 1 millón de eventos al mes |
| Dominio y correo | Unos 10–60 €/año |
| Abogado para los textos legales | Según presupuesto |
| Marca en la OEPM | Unos 150 € por clase |

## 13. Lo que bloquea la publicación

1. Cuentas de Google Play y Apple.
2. Datos legales.
3. Servidor creado y probado, o quitar de la ficha lo que depende de él.
4. Pruebas en móviles reales.
5. `runtimeVersion`.

## 14. Plan para terminar

| Semana | Trabajo |
|---|---|
| 1 | Cuentas (F). Servidor Supabase + pruebas del punto 2.5 de TEST_PLAN (C). Datos legales (F). |
| 2 | Build de beta: prueba cerrada en Google Play y TestFlight (C). 12 a 30 probadores (F). |
| 3–4 | Beta: TEST_PLAN completo, ajuste de reglas con los avisos que falten, arreglos (C). Capturas y fichas (F + C). |
| 5 | Revisión de un abogado (F). Envío a las tiendas con publicación por fases (F + C). |

## Clasificación

**LISTA PARA BETA**, solo en Android:

- Se puede dar a probadores con el APK o con la prueba cerrada de Google Play.
- **No** está lista para publicar en las tiendas.
- La beta de iPhone necesita antes la cuenta de Apple.

## Añadido la noche del 20-12-2026

- A9: guardar solo el último cambio; prueba con 20.000 pagos.
- A10: registro de fallos solo en el móvil, limpio de datos, que se manda desde «Danos tu opinión».
- A11: borrado de grupos sin uso en 24 meses (migración probada en un Postgres local; falta decidir el plazo y activar pg_cron).
- A12: importes con dos números, límite de importe y días bien contados con el cambio de hora.
- Capturas de tienda en `launch/screenshots/` y 5 marcas más en su carpeta.
- Pruebas: 2.410 en verde. CI en verde (APK y emulador) en `5987fd1`.
- La clasificación no cambia: **lista para beta (Android)**.

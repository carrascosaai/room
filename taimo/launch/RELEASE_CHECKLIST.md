# Taimo: lista para publicar

*20 de diciembre de 2026.*

- Marca cada casilla solo cuando esté **hecho y comprobado**.
- **(F)** = lo tienen que hacer Fernando o su socio (cuentas, pagos, datos legales).
- **(C)** = lo puede hacer Claude cuando existan las cuentas.
- Detalle paso a paso en `google-play.md` y `launch-checklist.md`.

## Fase A: versión interna

### Cuentas (F)

- [ ] Cuenta de **Google Play Console** (25 $, una vez).
  - Si es **de empresa**: número D-U-N-S.
  - Si es **personal**: Google exige una prueba cerrada con **12 probadores durante 14 días** antes de publicar.
- [ ] Cuenta de **Expo** con el proyecto `taimo` (gratis).
- [ ] Cuenta de **Apple Developer** (99 €/año).
- [ ] Proyecto **Supabase propio** de Taimo, en una región de la UE. Plan gratis para la beta.
- [ ] (Opcional) **PostHog** en la UE, para las estadísticas de la beta.
- [ ] Correo de soporte, por ejemplo `hola@` en un dominio propio.

### Servidor (C, cuando exista el proyecto)

- [ ] Aplicar las 6 migraciones de `supabase/migrations` en orden.
- [ ] Inicio de sesión con Apple y con Google configurado en Supabase Auth.
- [ ] Probar todo el punto 2.5 de TEST_PLAN.md, también la prueba de seguridad con la clave pública.
- [ ] Poner `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY` como secretos de EAS y de GitHub, **nunca** en el código.
- [ ] Si se lanza **sin** servidor: la app ya esconde grupos compartidos y cuenta, pero hay que quitar esas frases de la ficha (ver STORE_LISTING.md).

### Configuración de la build (C)

- [ ] Cambiar `runtimeVersion` a `{"policy": "fingerprint"}` en `app.json`. Así una actualización por internet nunca llega a una versión con código nativo distinto.
- [ ] Decidir `android.allowBackup`: mantenerlo (por defecto) o ponerlo a `false`. Si cambia, actualizar la política de privacidad.
- [x] Perfil `production` en `eas.json`: ya genera AAB para Google Play, con todas las arquitecturas y número de versión automático (`autoIncrement`, versión guardada en EAS).
- [ ] Firma:
  - **Android**: dejar que Google Play guarde la clave de firma (Play App Signing) y EAS la de subida.
  - **iPhone**: EAS crea los certificados y perfiles con la cuenta de Apple.
- [ ] Confirmar la versión mínima de iOS en la build y ponerla en la ficha.
- [ ] `npx tsc --noEmit`, `npx vitest run` y CI en verde en el commit que se publica.

## Fase B: beta cerrada

- [ ] Google Play → prueba **cerrada** con al menos 12 probadores durante 14 días (perfil `beta` de `eas.json`, pista «alpha»).
- [ ] TestFlight con al menos 5 iPhone, incluido uno con iOS 27.
- [ ] Todo el punto 2 de TEST_PLAN.md hecho y apuntado, con al menos 4 marcas de Android y 6 bancos.
- [ ] Revisar los avisos que no se entendieron (modo comprobación) y ajustar las reglas con pruebas nuevas.
- [ ] 0 errores graves abiertos (P0 y P1 de LAUNCH_AUDIT.md).
- [ ] Revisar con TalkBack y VoiceOver; añadir nombres a los botones de solo icono.

## Fase C: publicación

### Legal (F, con un asesor)

- [ ] Rellenar todos los [CORCHETES] de:
  - `privacy-policy-es.md` y `privacy-policy-en.md`;
  - `terms-es.md`.
- [ ] Publicar la política en una dirección web estable.
- [ ] Revisar con un asesor los puntos de PRIVACY_REVIEW.md (lectura de avisos, estadísticas de invitados, menores en «Paga para niños», plazo de borrado de grupos).
- [ ] (Recomendado) Registrar las marcas «Taimo» y «Paga tu parte» (OEPM o EUIPO).

### Google Play (F + C)

- [ ] Ficha (STORE_LISTING.md), icono 512×512, imagen destacada 1024×500 y al menos 4 capturas.
- [ ] Formulario de **seguridad de los datos**.
- [ ] Declaración de **app financiera** (Taimo no da préstamos ni mueve dinero).
- [ ] **Cuestionario de contenido**, con edad +3 o la que salga.
- [ ] **Público objetivo**: mayores de 18. «Paga para niños» la usan los padres.
- [ ] Explicación del **acceso a notificaciones** en la descripción, en la pantalla de la app (ya existe) y en las notas para revisores.
- [ ] Publicación **por fases**: 10 % → 50 % → 100 %, mirando Android vitals entre cada paso.

### App Store (F + C)

- [ ] Ficha, capturas de 6,7″ y 6,1″, y **etiquetas de privacidad** (`app-privacy-labels.md`).
- [ ] Si hay inicio de sesión: **iniciar sesión con Apple** (ya está) y **borrar la cuenta** desde la app (ya está; probarlo).
- [ ] Notas para la revisión explicando el atajo de Atajos, con un vídeo corto.
- [ ] Publicación por fases (7 días).

### Después de publicar

- [ ] Vigilar los cierres inesperados en Play Console y App Store Connect durante 2 semanas.
- [ ] **Plan de vuelta atrás**:
  - Si el fallo está en el JavaScript, publicar con EAS Update la versión anterior (`eas update:republish`).
  - Si está en la parte nativa, detener la publicación por fases y subir la build anterior con el número de versión siguiente.
- [ ] Responder a las reseñas en menos de 48 horas.

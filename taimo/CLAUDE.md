@AGENTS.md

# Taimo — ficha del proyecto

Léela entera antes de tocar nada. Resume las decisiones tomadas con Fernando (fundador) y su socio.
Responde siempre en **español**, claro y sin jerga: los dos no son programadores.

## Qué es

App **gratis** de finanzas personales para España (luego el mundo), Android + iPhone + web.
Objetivo final: **cualquier pago, con cualquier tarjeta o forma de pago, se apunta solo, al instante,
sin conectar el banco** (la gente desconfía de dar sus claves). Además, gastos compartidos fáciles
para pareja, piso, viajes y cenas, pensada para cualquier edad.

## Lo que la hace distinta (no perderlo)

- **Detección de pagos sin banco**
  - Android: lee los avisos del banco y de las carteras (`modules/taimo-capture`, reglas en
    `android/src/main/assets/taimo_payment_rules.json`).
  - iPhone: automatización de Atajos «Transacción» para Apple Pay. Con **iOS 27** se suma
    «Cuando recibo una notificación de [app del banco]» → acción «Registrar aviso del banco
    en Taimo», que cubre también la tarjeta física, online y apps.
  - **Probado en iPhone real con iOS 27 (17-12-2026):** la automatización «Al recibir una notificación de [BBVA, Revolut, Santander]» pasa el título y el texto completos del aviso (variable «Notificación»). Falta enlazarla a Taimo (necesita la app nativa: cuenta Apple Developer).
- **Anuncios del banco no son pagos** (Fernando, 17-12-2026: «no quiero que cualquier notificación de dinero se apunte»). Solo se apunta un aviso que diga que ya has pagado (palabra de pago sin contar «tarjeta» suelta, «en COMERCIO» o importe en negativo); recompensas, ofertas, intereses, renovaciones, etc. van en `notPurchase`. Prueba: `tests/bank-ads.test.ts`.
- **Revisión a fondo (18-12-2026)**, para no deshacerla:
  - Duplicados: el mismo pago avisado por el banco y por Google Wallet/Apple Pay (apps distintas, menos de 45 min) cuenta una vez (`findDuplicate` en `capture.ts`). Android ignora el aviso «resumen» de grupo y el mismo aviso repetido en 10 min (`PendingStore.firstTime`).
  - No son pagos: ofertas para aplazar o financiar, resúmenes («has gastado X € esta semana»), inversiones, cambio de divisa, recargas, movimientos a tu hucha, aviso de fraude, «te he pagado». Pruebas: `tests/notices-*.test.ts`.
  - Gasto a mano y luego el aviso del banco con el mismo importe en menos de 10 min: es el mismo pago (`findDuplicate`).
  - Fecha: si el aviso dice «compra del 31/12» y llega al día siguiente (hasta 7 días), cuenta en su día (`noticeDate`).
  - Avisos en catalán, gallego y euskera («Pagament», «Has pagat», «ordaindu», «EROSKI-n»): `tests/notices-cooficiales.test.ts`.
  - Gastos fijos de grupo el día 29–31: en meses más cortos se apuntan el último día.
  - SMS y apps que no son de banco: además de palabra de pago y «tarjeta», el aviso tiene que traer algo que solo pone un banco (`cardDigits`: «*1234», «terminada en 1234», Apple Pay… o el comercio en mayúsculas). Un SMS de un amigo «he pagado la cena con la tarjeta» no se apunta. Prueba: `tests/notices-sms.test.ts`.
  - Carpetas: una palabra de `categorize.ts` solo cuenta como palabra entera o inicio de palabra (las de `WHOLE_WORD`, solo enteras) y gana la que sale antes en el nombre. Prueba: `tests/categorize-clashes.test.ts`.
  - Nombres genéricos («Pago con tarjeta», «Bizum», nombres de carpeta…) no se aprenden ni mueven otros pagos (`genericMerchant.ts`).
  - Devoluciones («te han devuelto…»), «¿Has hecho tú esta compra?» y operaciones denegadas o anuladas no son gastos: `tests/notices-refunds.test.ts`.
  - Comprobar estafas (`scam.ts`): multas falsas de la DGT, devoluciones falsas de Hacienda y «introduzca su tarjeta» son alarma alta; un aviso de envío normal («tu pedido llega mañana») no. Prueba: `tests/scam-es.test.ts`.
  - Modo discreto: el ojo de la tarjeta del mes oculta las cantidades del inicio, del widget y de las notificaciones (`profile.hideAmounts`, `discreetI18n`; en Android también el aviso «⚡ apuntados», `setDiscreet`).
  - Bizum grande (100 € o más) enviado a alguien a quien nunca habías pagado: el inicio pregunta «¿Lo has comprobado?» (`transfersToCheck` en `scam.ts`, `expense.bizum`).
  - Bizum y transferencias recibidos («Laura te ha enviado 15 €», «Has recibido una transferencia de 25 € de LAURA», «Transferencia recibida de…»; si el concepto dice nómina, va como nómina): Android los guarda aparte (`kind: "incoming"`, regla `incoming` del JSON) y nunca son gastos. Si el nombre encaja con alguien que te debe en un grupo, el inicio propone marcarlo como pagado (`src/domain/incoming.ts`). Prueba: `tests/bizum-incoming.test.ts`.
  - Cajero → monedero (Android y, con el Atajo de avisos, iPhone): un aviso del banco de retirada en cajero (regla `atm`, sin denegadas: `atmNot`) se guarda aparte (`kind: "cash"`, `parseCashWithdrawal` en `incoming.ts`) y, si usas el monedero de efectivo, se suma solo. Lo sacado nunca es un gasto; la comisión del cajero («Comisión: 2,00 €», también en un aviso solo de comisión) sí, y se apunta como «Comisión del cajero» (`atmFee`), que cuenta en «Comisiones del banco». «Sin comisión de 50 €» no es comisión. Prueba: `tests/atm-wallet.test.ts`.
  - Muchos billetes sueltos de metro, bus, tranvía o cercanías (20 o más de 5 € o menos en 30 días, 30 € o más): «Dinero que es tuyo» sugiere mirar un abono mensual (`transitPass` en `moneyback.ts`; no cuenta AVE, taxis ni gimnasios «Metropolitan»). Prueba: `tests/transit-pass.test.ts`.
  - Dos suscripciones para lo mismo (Spotify y Apple Music, dos gimnasios, iCloud y Google One, dos VPN o antivirus): «Dinero que es tuyo» lo avisa con lo que ahorras quedándote con una (la más barata ×12; `overlaps` en `moneyback.ts`, grupos en `SAME_JOB`). YouTube Premium y YouTube Music cuentan como una. Prueba: `tests/overlap.test.ts`.
  - Devoluciones de tiendas («Devolución de 29,99 € en ZARA», «Refund of €29.99 from Amazon», «Amazon te ha devuelto…»; reglas `refund`/`refundNot` del JSON, sin devoluciones de recibos, Hacienda, Bizum ni anuncios): viajan como dinero recibido con `refund: true` y nunca son gastos. Si hay una compra tuya en esa tienda (120 días, igual o mayor, sin grupo ni otra moneda), el inicio pregunta «Zara te ha devuelto 29,99 €. ¿Lo quitamos del gasto de 59,99 €?»; «Sí» le resta el importe (o lo borra si queda en 0) (`refundMatch` en `incoming.ts`, `RefundCheck` en el inicio). Prueba: `tests/refund.test.ts`.
  - Nómina: el aviso «Has recibido tu nómina» (regla `salary`, sin anuncios tipo «domicilia tu nómina»: `salaryNot`) se guarda aparte (`kind: "salary"`, `state.salary`) y nunca es gasto. La tarjeta del mes dice «Desde la nómina del 1 dic: llevas X» durante 40 días (`sinceSalary` en `incoming.ts`). También cuentan sueldo, haberes, paga extra, pensión (INSS), paro (prestación, SEPE, subsidio, IMV) y la nómina en el concepto de una transferencia. No cuentan: lo que tú envías o pagas, aportaciones a planes de pensiones, cuotas de autónomos, el recibo (PDF) de la nómina ni anuncios («cobra antes», «hasta 400 €»). Las mayúsculas con tilde («NÓMINA») van escritas aparte porque Android no las iguala solo. Prueba: `tests/salary.test.ts`.
  - Mover dinero entre tus cuentas no es gasto (Fernando, 20-12-2026: BBVA → tarjeta digital → recarga de Revolut; se gasta al pagar con Revolut). No cuentan: recargas de tu tarjeta (prepago, digital), dinero enviado o traspasado a tu tarjeta o cuenta, y pagos con tarjeta en Revolut, N26, Wise, bunq, Monzo… (regla `notPurchase`). Pero hay quien sí quiere que la recarga sea el gasto (tarjeta del hijo, Revolut no está en el móvil): Android guarda la recarga aparte (regla `topUp`, `kind: "topup"`) y Taimo pregunta **una vez por destino** «¿Taimo apunta también lo que pagas con Revolut?» (tarjeta del inicio `TopUpCheck`, o la pantalla de Apple Pay). «Sí» → la recarga no cuenta; «No» → la recarga se apunta como gasto (carpeta Otros). Se recuerda en `topUpRules` y se cambia en «Tus cuentas» (`src/domain/topup.ts`). Prueba: `tests/own-topup.test.ts`.
  - Comisiones del banco (mantenimiento, tarjeta, descubierto…): «Dinero que es tuyo» suma las del último año en un aviso para reclamarlas (`bankFees` en `moneyback.ts`; «Comisiones Obreras» no cuenta). Prueba: `tests/bank-fees.test.ts`.
  - Avisos reales de Revolut (iPhone de Fernando, 18-12-2026): emojis fuera del nombre del comercio, saldo del Pocket ignorado, anuncios fuera; recargas («se han añadido»), pagos programados («enviaremos») y peticiones («te ha pedido») no son gastos. Pruebas: `tests/notices-revolut-*.test.ts`.
  - Saldo de cada cuenta: si el aviso del pago trae el saldo («Saldo del Pocket EUR: 27,97 €»), se guarda en su cuenta y se ve en «Tus cuentas» (`findBalance` en `notifications.ts`, `accounts[x].balance`). Si el aviso no lo trae, los pagos restan y la nómina, los Bizum recibidos y el cajero suman o restan (`balanceAfter` en `lowBalance.ts`). «Saldo por debajo de 30 €» y el límite de la tarjeta no cuentan. Prueba: `tests/account-balance.test.ts`.
  - «No te llega para lo que viene»: si el saldo de una cuenta (de hace 3 días como mucho) no cubre sus cobros fijos de los próximos 5 días, el inicio avisa antes de que el pago falle (`lowBalances` en `src/domain/lowBalance.ts`). Prueba: `tests/low-balance.test.ts`.
  - Comercios: unas 10700 marcas y tipos de tienda, nombres de tienda en catalán, euskera y gallego, marcas de coche y de ropa, inmobiliarias, suscripciones y apps, comercios de viaje (Portugal, Europa, América), cadenas, bares conocidos, hospitales, colegios, centros comerciales, gasolineras, autopistas, parkings, hoteles, museos, universidades y abreviaturas del extracto («REST.», «CAFET.», «FARM. LDA», «PAPELER.», «GIMN.», «APARC.», «TINTOR.»…). Prueba: `tests/merchants-more.test.ts`.
  - `categorize` usa un índice de las palabras clave (primera palabra y 5 primeras letras): mismo resultado que recorrerlas todas, unas 60 veces más rápido.
  - Datos guardados: en trozos si son grandes (`store/persist.ts`); si no se pueden leer, no se pisan y se guarda aparte (`RESCUE_KEY`); al cargar se limpian los gastos rotos. Lo que llega de otro móvil del grupo también se limpia (`cleanSnapshot` en `sync.ts`).
- **«Paga tu parte»**
  - Quien paga enseña un QR; los demás lo abren en el navegador **sin instalar nada**, marcan lo suyo
    y le pagan con Bizum, IBAN, PayPal o Revolut.
  - «Ya he pagado» se apunta solo en la app de quien pagó.
  - Incluye pagado en efectivo, recordatorio a los que faltan y Bizum en dos toques (número + importe).
  - Competencia: Splitwise «Itemize» (solo EE. UU. y Reino Unido desde el 14-10-2026) y Byll
    (iPhone, España, sin confirmar si los amigos necesitan la app).
  - Ventaja actual: Bizum + sin instalar + cualquier bar. Hay que llegar antes.
- **Otras funciones propias**
  - Enlace de pago sin app.
  - Modo pareja «tuyo/mío/nuestro».
  - «Dinero que es tuyo».
  - Monedero de efectivo.
  - Modo sencillo para mayores.
  - Comprobar estafas.

## Estado (19-10-2026)

- **Código y web**
  - El código está en la rama `claude/taimo-design-68o8w0` del repo `carrascosaai/room`, carpeta `taimo/`.
    **No está en `main`** (pendiente de decidir: juntarlo o pasarlo a un repo propio `taimo`).
  - La web de pruebas es https://room-git-claude-taimo-design-68o8w0-fernandos-projects-70f7d346.vercel.app/taimo
    (se exporta con `scripts/publish-to-room.sh` a `../public/taimo`).
- **Android**
  - GitHub Actions `.github/workflows/taimo-android.yml` compila el APK (solo arm64) en cada push a la rama.
  - Además lo prueba en un emulador Android 14 con `scripts/android-e2e.sh`, con APK x86_64 aparte;
    todo en verde.
  - El APK está en Actions → Artifacts → `taimo-android-apk`, y se reparte por WhatsApp.
- **Probadores**
  - El socio prueba en un Samsung.
  - Problema conocido: en Android 13+ las apps instaladas fuera de Google Play tienen el acceso a
    notificaciones bloqueado («ajuste restringido»). La app explica cómo desbloquearlo:
    Ajustes → Apps → Taimo → ⋮ → «Permitir ajustes restringidos».
  - La solución buena es la prueba interna de Google Play.
- **Pruebas:** `npx vitest run` (unos 1840 tests) y `npx tsc --noEmit`, siempre antes de subir.
- **Textos:** 20 idiomas en `src/i18n/locales/*.ts` (`en.ts` es la base de tipos). Cualquier texto nuevo va en los 20.

## Diseño y estructura (dic. 2026)

- App sencilla, estilo app de banco: dos pestañas, **Pagos** (`src/app/(tabs)/index.tsx`) y **Paga tu parte** (`(tabs)/dividir.tsx`).
- Apuntar/editar gasto: `src/app/gasto.tsx`. Carpetas propias: `carpetas.tsx` y `carpeta.tsx` (con límite al mes opcional). Ajustes sencillos: `ajustes.tsx`; lo demás sigue en «Más opciones» (`settings.tsx`).
- Piezas comunes en `src/ui/kit.tsx` e iconos de línea en `src/ui/Icon.tsx` (sin emojis). Colores en `src/ui/theme.ts` (claro/oscuro/automático).
- Logo: una «t» blanca sobre azul (`assets/logo.svg`); los PNG de iconos se generan desde ese diseño.
- Para volver atrás usar `goBack()` de `src/ui/kit.tsx` (si la pantalla se abrió desde el widget o un aviso, va al inicio).
- Diseño (dic. 2026, 2.ª versión): oscuro por defecto (Fernando no quiere fondo blanco). Tarjeta negra del mes con brillo azul y anillo verde lima (`src/ui/hero.tsx`: `HeroCard`, `QuickActions`, `FoundCard`, `Glow`). Colores `accent` (lima) y `hero` en `theme.ts`.
- «Taimo te encuentra dinero» (`src/domain/moneyback.ts`, pantalla `devuelve.tsx`): cobros repetidos, subidas, devoluciones, vuelos, garantías y, en España, cazador de la Renta (donativos, guardería, estudios, deporte, alquiler). Textos nuevos en el espacio `hm` de los 20 idiomas.
- «¿De quién es?» en cada pago (`gasto.tsx`): Mío / A medias (cuenta la mitad; se recuerda por comercio en `learnedWhose`) / De la empresa (no cuenta, no se recuerda). Al cambiar la carpeta de un pago, Taimo la recuerda para ese comercio sin números de tienda (`merchantKey`) y mueve también los otros pagos de ese comercio.
- «Tus cuentas» (`cuentas.tsx`, desde Ajustes y el inicio): cada aviso guarda la cuenta o tarjeta («BBVA ··1234», `cardEnding`/`accountName` en `notifications.ts`). Dices si cada cuenta es tuya, a medias o de la empresa y se aplica a sus pagos (también a los de antes). Arriba: el mes separado y «Todo junto».
- Comercios de España por carpeta en `src/domain/merchants-es.ts` (marcas primero, luego las palabras genéricas de `categorize.ts`). Una prueba comprueba que cada marca cae en su carpeta.

## Pendiente (de Fernando y su socio)

- Cuenta de **Google Play** (25 $ una vez) y luego **Apple Developer** (99 €/año), mejor a nombre de
  la empresa o de un correo compartido; el otro entra como administrador.
- Datos de la empresa para los textos legales (`launch/privacy-policy-*.md`, `terms-es.md`).
- Proyecto de Supabase (las migraciones están en `supabase/migrations`, probadas en local, sin aplicar).
- Probar con bancos reales (beta con 20–30 personas: `launch/beta-testers.md`).
- Registrar la marca «Taimo» y «Paga tu parte» (OEPM/EUIPO).
- Más adelante:
  - Acuerdo con Visa/Mastercard (o Fidel API) para avisos de cada pago con tarjeta: completaría el iPhone.
  - Solicitud a Apple por la DMA europea.

## Auditoría de lanzamiento (20-12-2026)

- Documentos en `launch/`: `LAUNCH_AUDIT.md` (problemas P0–P3 y lo arreglado), `RELEASE_CHECKLIST.md`, `TEST_PLAN.md`, `PRIVACY_REVIEW.md`, `STORE_LISTING.md` y `KNOWN_LIMITATIONS.md`. Clasificación: **lista para beta (Android)**, no para tiendas.
- La copia en la nube (`makeCloudBackup`) no lleva lo que ganas, la nómina, los Bizum/transferencias recibidos ni los saldos; al restaurarla se quedan los del móvil. Prueba: `tests/security.test.ts`.
- «Borrar todos mis datos» también vacía la cola nativa, el modo comprobación y la sesión.
- No prometer de más: nada de «cualquier banco» ni «nada sale del móvil»; en «Paga tu parte» es «dice que ha pagado» (Taimo no puede comprobar un Bizum).
- CI comprueba las reglas con Java (`scripts/CheckRules.java`) y que el APK no pide `SYSTEM_ALERT_WINDOW`.
- Antes de la primera build de tienda: `runtimeVersion` a `fingerprint` (hoy `sdkVersion` para no romper Expo Go).
- Noche del 20-12-2026 (A9–A12 en `LAUNCH_AUDIT.md`):
  - Guardar: si llegan varios cambios seguidos, solo se escribe el último (`coalescingSaver` en `store/persist.ts`). Prueba de rendimiento con 20.000 pagos: `tests/perf-big-history.test.ts`.
  - Registro de fallos solo en el móvil y limpio de datos (sin números, comercios, nombres, correos ni enlaces): `src/beta/errorLog.ts`. Se manda solo desde «Danos tu opinión»; «Borrar todos mis datos» lo borra.
  - Grupos que nadie sincroniza en 24 meses se borran en el servidor (`supabase/migrations/20261019000000_taimo_purge_inactive_groups.sql`, pg_cron). El plazo lo decide Fernando y va en la política.
  - Importes: solo cuenta el primer número («12,50 € (antes 15,00 €)» = 12,50 €) y más de 999.999.999,99 no se acepta (`parseAmount`).
  - Días: nunca «un día = 24 horas» (falla con el cambio de hora); usar `addDays`, `daysBetween` y `dayCount` de `src/domain/dates.ts`. Prueba con hora de Madrid: `tests/dst-dates.test.ts`.
  - Capturas de tienda en `launch/screenshots/` (datos de ejemplo). En App Store la primera dice «con Apple Pay», no lo mismo que en Android.

## Beta con 300 personas (preparada, diciembre 2026)

- Plan completo: `launch/beta-300.md` (cifras de éxito, olas, mensajes, cuestionario, decisión).
- Medición anónima y con permiso:
  - el código está en `src/beta/stats.ts`, con eventos en `src/domain/betaEvents.ts`;
  - solo se activa si la compilación tiene `EXPO_PUBLIC_POSTHOG_KEY` (secreto de GitHub `TAIMO_POSTHOG_KEY`);
  - nunca envía importes, comercios ni nombres.
- Página para apuntarse: `/taimo/beta` (`src/app/beta.tsx`). Los enlaces de Google Play, TestFlight y el formulario van en `EXPO_PUBLIC_BETA_*` (ver `src/beta/links.ts`).
- Tiendas: `eas.json`, perfil `beta` (Google Play prueba cerrada «alpha» y TestFlight).
- Faltan las cuentas de Fernando: Google Play, PostHog (UE), Expo y Apple.

## Expo (para probar en iPhone con Expo Go)

- Proyecto de Expo «taimo»: `1b976485-3526-48df-910d-377172f6fe70`. GitHub conectado: `carrascosaai/room`, carpeta `taimo`.
- `.eas/workflows/publish-preview-update.yml` publica una actualización (rama «beta») en cada push a `claude/taimo-design-68o8w0`.
- En Expo Go funciona todo menos la captura automática de pagos (módulo nativo propio): eso necesita TestFlight o Google Play.

## Informes (en la raíz del repo, carpeta `reports/`)

- `Competencia Taimo y gancho innovador.md`: competidores y por qué Taimo.
- `Pagos al instante en Taimo.md`: cómo detectar pagos en iPhone y Android, y caminos con Apple, Visa y Mastercard.
- `Funciones que faltan en Taimo.md`: estudio de funciones.
- `Competencia de Paga tu parte.md`: quién más hace «Paga tu parte» (España, Europa, EE. UU.).
- `Estudio de mercado Taimo.md`: el estudio que hizo ChatGPT, analizado.
- `Negocio de Taimo mundo y España.md` (dic. 2026): ¿sigue habiendo negocio? Veredicto: en España sí, con condiciones.

## Cómo trabajar

- Una rama por persona (p. ej. `claude/taimo-socio`), y juntar cuando esté listo. No subir a `main` sin que Fernando lo diga.
- Nada de claves ni contraseñas en el código.
- Explicar los cambios en una frase que entienda cualquiera.

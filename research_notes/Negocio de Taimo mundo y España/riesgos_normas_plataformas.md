# Riesgos regulatorios y de plataforma para Taimo (España, a 13-12-2026)

> Notas de investigación, no asesoramiento jurídico. Lo marcado con **[ABOGADO]** debe revisarlo un profesional.
> Limitación de método: en esta sesión no se pudieron abrir directamente boe.es, bizum.com ni macstories.net (bloqueo de red). Varias afirmaciones vienen de fragmentos de buscador sobre fuentes primarias o secundarias; se indica cuando es así. No se pudo consultar TMview ni EUIPO eSearch en directo.

## 1. Google Play / Android: NotificationListenerService para registrar gastos

### Takeaway
No he encontrado ninguna política de Google Play de 2025-2026 que prohíba leer notificaciones para registrar gastos. Los riesgos reales son técnicos y de sistema: (a) desde Android 15 el sistema oculta a los listeners "no fiables" las notificaciones que considera sensibles (sobre todo OTP/2FA); (b) los "ajustes restringidos" bloquean la concesión del permiso a apps instaladas fuera de tienda; (c) las obligaciones generales de Play sobre datos de usuario y la declaración de funciones financieras.

### Cited Findings
- Android 15 introduce el permiso `RECEIVE_SENSITIVE_NOTIFICATIONS`. Las apps con NotificationListenerService que no lo tienen reciben las notificaciones sensibles con el contenido oculto. Solo pueden tenerlo apps firmadas con certificado de sistema o con ciertos roles — [Android Authority](https://www.androidauthority.com/android-15-sensitive-notifications-3416414); [Android Authority (2FA)](https://androidauthority.com/android-15-two-factor-authentication-codes-3492585)
- Hay comportamiento observado en dispositivos: KDE Connect muestra "Sensitive notification content hidden" tras actualizar a Android 15 — [KDE bug 495146](https://bugs.kde.org/show_bug.cgi?id=495146); [KDE bug 497676](https://bugs.kde.org/show_bug.cgi?id=497676). Microsoft Phone Link / Link to Windows también dejó de recibir notificaciones con códigos 2FA — [Android Authority](https://www.androidauthority.com/phone-link-sensitive-notifications-fix-3540158); [TechRadar](https://www.techradar.com/computing/windows/google-and-microsoft-arent-syncing-up-why-phone-link-might-no-longer-show-you-sensitive-notifications-after-installing-android-15)
- Commit de AOSP "Restrict sensitive notifications from untrusted listeners" — [OmniROM gerrit (espejo AOSP)](https://gerrit.omnirom.org/plugins/gitiles/android_frameworks_base/+/9752502c0e863c613e22690a3969ede161f7814e%5E%21)
- Según una fuente secundaria en chino, la clasificación la hace Android System Intelligence (detección de códigos de autenticación), y los roles de terceros que pueden obtener el permiso son apps acompañantes de reloj o gafas y el launcher por defecto. No lo he verificado con documentación de Google — [juejin.cn](https://juejin.cn/post/7428157656257478682)
- Android 16 además oculta en la pantalla de bloqueo el contenido de notificaciones con OTP en escenarios de riesgo. Esto no afecta a los listeners — [Android Authority](https://www.androidauthority.com/android-16-sensitive-notifications-lock-screen-3501564)
- Ajustes restringidos (Android 13+): bloquean el acceso a Accesibilidad y a Notification Listener en apps instaladas fuera de tienda (sideload). Las apps instaladas con la API de sesión de tienda (Play) están exentas — [Chrome Unboxed](https://chromeunboxed.com/android-13-restricted-setting-feature-blocks-sideloaded-apps-from-notifications/); [Kaspersky](https://kaspersky.com/blog/android-restricted-settings/49991)
- Android 15 amplía estas restricciones y añade el "Enhanced Confirmation Mode" sobre los interruptores de Notification Listener. El usuario aún puede ir a Información de la app > "Permitir ajustes restringidos", con PIN o huella — [Android Authority](https://androidauthority.com/android-15-restricted-settings-sideloading-3481098); [9to5Google](https://9to5google.com/2024/09/12/android-15-sideloaded-apps-restrictions/); [Android Authority ECM](https://www.androidauthority.com/android-15-enhanced-confirmation-mode-3436697)
- Google Play exige el formulario de declaración de permisos para los permisos de alto riesgo o sensibles, y solo para usos de funcionalidad principal. Los cambios de 2026 que encontré afectan a otros permisos: READ_CONTACTS al apuntar a Android 17 (obligatorio desde el 28-10-2026), ubicación (obligatorio desde el 27-01-2027) y registro de llamadas. No encontré cambios sobre el listener de notificaciones — [Play Console Help 16909972](https://support.google.com/googleplay/android-developer/answer/16909972?hl=en); [Play Console Help 9214102](https://support.google.com/googleplay/android-developer/answer/9214102?hl=en); [Policy preview 13986130](https://support.google.com/googleplay/android-developer/answer/13986130)
- Todas las apps publicadas en Play deben completar la declaración de funciones financieras, aunque no ofrezcan ninguna — [Play Console Help 13849271](https://support.google.com/googleplay/android-developer/answer/13849271?hl=en); [Política de servicios financieros 9876821](https://support.google.com/googleplay/android-developer/answer/9876821?hl=en)
- En abril de 2026 Google publicó un post sobre "clearer choice / safer ecosystem". Solo apareció como resultado de búsqueda y no leí su contenido — [Android Developers Blog](https://android-developers.googleblog.com/2026/04/giving-users-clearer-choice-and-everyone-a-safer-more-trusted-app-ecosystem.html?hl=ko)

### Inferences
- Las notificaciones de transacción de tarjeta ("Compra de 12,30 € en MERCADONA") no llevan código OTP. Lo probable es que Android 15+ no las oculte. **Riesgo:** las notificaciones de 3-D Secure o de confirmación de pago con código sí se ocultarían. Eso es incluso deseable, porque reduce la exposición de datos. Hay que probarlo en un Pixel con Android 15/16 y en Samsung con las apps de los principales bancos españoles.
- Hasta donde he podido ver, `BIND_NOTIFICATION_LISTENER_SERVICE` no figura en la lista de permisos que exigen el formulario de declaración de Play. Aun así, la política de Datos de Usuario obliga a mostrar un aviso destacado y pedir consentimiento antes del acceso, a describirlo en la sección de Seguridad de los datos y a tener política de privacidad. Esto es inferencia y hay que confirmarlo en la página de política vigente.
- El riesgo de rechazo en la revisión de Play es moderado. Google desconfía de los listeners porque los usa el malware bancario. Conviene justificar el uso como funcionalidad principal, limitar la lectura a una lista blanca de apps bancarias y mostrar el aviso destacado.
- Distribuir la app fuera de Play (APK) choca con los ajustes restringidos y empeora el onboarding. Por eso Play es casi obligatorio.

### Gaps
- No encontré documentación oficial de Google que liste qué categorías de notificación se consideran "sensibles", ni si en Android 16/17 se ha ampliado a datos bancarios.
- No encontré información sobre cambios de Android 16/17 en los ajustes restringidos ni en el listener.
- No pude leer el texto completo de la política de Play sobre permisos sensibles de 2026.

## 2. Apple: captura con Atajos, disparador de notificaciones en iOS 27, DMA/NFC/FinanceKit

### Takeaway
iOS 27 añade en Atajos una automatización "Notificación" que se dispara cuando una app envía una notificación y pasa su contenido al atajo. Es la vía de captura en iOS sin login bancario, pero hay informes de fiabilidad parcial. La UE obliga a Apple a abrir el NFC para pagos (compromisos de 2024), pero no encontré ninguna decisión de 2026 que abra FinanceKit o los datos de Wallet a terceros en la UE.

### Cited Findings
- iOS 27: nueva automatización "Notification" en Atajos que se activa cuando una app envía una notificación. Admite filtros por título, subtítulo o mensaje y pasa el contenido al atajo — [Apple Support, novedades iOS 27](https://support.apple.com/en-us/149045); [MacRumors](https://www.macrumors.com/guide/ios-27-shortcuts/); [TechRepublic](https://www.techrepublic.com/article/news-ios-27-ai-shortcuts-automations/) (contenido resumido por el buscador)
- Fiabilidad: un hilo en los foros de desarrolladores de Apple (iOS 27.0.1) informa de que la automatización se disparó en 7 de cada 10 notificaciones, sin error visible (FB25255777). Es un único informe — [Apple Developer Forums](https://developer.apple.com/forums/thread/852334). En la beta 1 los filtros fallaban — [derekseaman.com](https://www.derekseaman.com/?p=23421) (según el buscador)
- Ya hay apps de terceros que usan este disparador como lanzador de atajos — [MacStories (sponsor Deflector)](https://www.macstories.net/ios/deflector-turns-ios-27-notification-triggers-into-a-shortcut-launcher/)
- NFC: la Comisión aceptó el 11-07-2024 compromisos vinculantes de Apple durante 10 años (caso AT.40452). Las carteras de terceros pueden usar NFC en modo HCE, gratis y sin pasar por Apple Pay/Wallet — [Comisión Europea IP/24/3706](https://ec.europa.eu/commission/presscorner/api/files/document/print/fin/ip_24_3706/IP_24_3706_EN.pdf); [Decisión AT.40452](https://ec.europa.eu/competition/antitrust/cases1/202428/AT_40452_10155330_9978_4.pdf); [TechCrunch](https://techcrunch.com/2024/07/11/eu-ends-apple-pay-antitrust-probe-with-binding-commitments-to-open-up-contactless-payments/)

### Inferences
- No encontré en las fuentes si el disparador exige confirmación del usuario en cada ejecución o si excluye apps sensibles. Históricamente, Atajos permite que algunas automatizaciones se ejecuten sin preguntar ("Run Immediately"), pero para el disparador de notificación no está verificado. **Hay que probarlo en un dispositivo con iOS 27 y con apps bancarias españolas.**
- Para el App Store: que una app ofrezca acciones de App Intents que el usuario conecta a un atajo personal parece compatible con las Guidelines, porque el usuario configura la automatización y la app no lee notificaciones de otras apps. Aun así se aplican la 5.1.1 (recogida de datos y consentimiento) y la exactitud de las etiquetas de privacidad. Es inferencia y no he revisado el texto vigente de las Guidelines.
- Los compromisos sobre NFC sirven para pagar con el móvil, no para leer transacciones. No resuelven la captura de gastos en iOS.

### Gaps
- No pude abrir la reseña de iOS 27 de MacStories (host bloqueado) para comprobar límites como la confirmación o las apps excluidas.
- No encontré ninguna decisión DMA de 2026 sobre FinanceKit o el acceso a transacciones de Wallet en la UE. FinanceKit para terceros en la UE no está confirmado.
- No revisé el texto actual de las App Review Guidelines (fecha y versión).

## 3. RGPD / AEPD: tratamiento del texto de las notificaciones de pago

### Takeaway
El texto de una notificación bancaria es un dato personal financiero. No es una categoría especial del art. 9 RGPD, pero sí un dato de alto riesgo. Procesarlo solo en el dispositivo reduce mucho el riesgo. Si el texto o las transacciones se envían a servidores, si se perfila el gasto para hacer recomendaciones afiliadas o si se trata a gran escala, es muy probable que haga falta una EIPD (DPIA). **[ABOGADO/DPO]**

### Cited Findings
- La AEPD publicó, con dictamen favorable del CEPD, la lista de tratamientos que siempre requieren evaluación de impacto (art. 35.4 RGPD). Es una lista no exhaustiva que complementa las directrices WP248, e incluye el perfilado y la evaluación de personas — [AEPD nota de prensa](https://www.aepd.es/es/prensa-y-comunicacion/notas-de-prensa/la-aepd-publica-el-listado-de-tratamientos-en-los-que-es); [Lista AEPD art. 35.4 (PDF)](https://WWW.AEPD.ES/documento/listas-dpia-es-35-4.pdf)
- Existe también la lista de tratamientos exentos (art. 35.5), que no exime del resto de obligaciones — [AEPD](https://www.aepd.es/es/prensa-y-comunicacion/notas-de-prensa/la-aepd-publica-el-listado-de-tratamientos-en-los-que-no-es)
- Hay guías de apoyo de la AEPD: "Gestión del riesgo y evaluación de impacto" y una lista de verificación de EIPD — [AEPD evaluaciones de impacto](https://www.aepd.es/derechos-y-deberes/cumple-tus-deberes/medidas-de-cumplimiento/evaluaciones-de-impacto); [Guía análisis de riesgos](https://www.aepd.es/documento/guia-analisis-de-riesgos-rgpd.pdf)

### Inferences
- **Solo en el dispositivo**, sin que el texto salga del teléfono: si Taimo no recibe el dato, puede no ser responsable de ese tratamiento concreto. Hay que confirmar con un abogado si el procesamiento local con código de Taimo convierte igualmente a Taimo en responsable. Aun así se aplica la ePrivacy/LSSI (art. 22.2) al acceder a información del terminal. Probablemente el consentimiento del usuario al activar el permiso cubra esto, pero conviene que lo valide un abogado. **[ABOGADO]**
- **Si hay sincronización en la nube o funciones web** (por ejemplo, reparto de gastos con nombres de amigos e importes), Taimo es responsable del tratamiento. Necesitará base jurídica (ejecución del contrato o consentimiento), minimización (enviar solo importe, comercio y fecha, nunca el texto bruto), cifrado y contratos de encargado (art. 28) con el hosting y los proveedores de IA.
- Las notificaciones pueden incluir datos de terceros (por ejemplo, Bizum recibidos de "Juan Pérez") y comercios que revelan salud, religión u orientación (farmacia, clínica, asociación). Esto es un posible tratamiento indirecto de categorías especiales y es otro argumento para hacer una EIPD y filtrar en el dispositivo.
- Monetizar con afiliados a partir del perfil de gasto equivale a perfilado comercial. Exige transparencia, probablemente consentimiento separado y derecho de oposición, y entra en la lista de la AEPD.

### Gaps
- No pude abrir el PDF de la lista art. 35.4 para citar literalmente si menciona datos financieros.
- No encontré ninguna guía específica de la AEPD sobre apps de finanzas personales ni sobre lectura de notificaciones.

## 4. Pagos: ¿necesita licencia que los amigos paguen por Bizum, PayPal, Revolut o IBAN?

### Takeaway
Si Taimo solo muestra datos de pago del pagador (teléfono para Bizum, enlace PayPal.me o Revolut.me, IBAN) y nunca recibe, custodia ni inicia fondos, lo razonable es que no preste un servicio de pago del Anexo I de la PSD2. Tampoco hace iniciación de pagos (PISP) ni información de cuentas (AISP), porque no accede a cuentas de pago online. Es una inferencia sólida que debe confirmar un abogado. Los riesgos están más en las condiciones de uso de marca y de servicio de Bizum y PayPal que en la licencia.

### Cited Findings
- Según una Q&A de la EBA (2022), recibir y reenviar fondos es servicio de pago (art. 4(3) y Anexo I PSD2) salvo que aplique una exclusión del art. 3 — [EBA Q&A](https://www.eba.europa.eu/single-rule-book-qa/qna/view/publicId/2022_6391) (según el buscador)
- Según otra Q&A de la EBA, la exclusión del art. 3(l) (comunicaciones electrónicas) no aplica si el intermediario no tiene relación contractual directa con el pagador — [EBA Q&A](https://www.eba.europa.eu/single-rule-book-qa/qna/view/publicId/2019_4604) (según el buscador; el ID exacto de la pregunta no está verificado)
- Bizum entre particulares se solicita desde la app del banco con el número de teléfono ("Solicitar dinero"). Los enlaces y QR de cobro de Bizum son para comercios y ONG. Los límites entre particulares son de 0,50 a 1.000 € por operación y 60 operaciones al mes, aunque cada banco puede fijar los suyos — [Openbank](https://www.openbank.es/pagar-con-bizum/hacer-bizum-particulares); [CaixaBank](https://www.caixabank.es/bizum); [Comunidad de Madrid](https://www.comunidad.madrid/servicios/consumo/plataformas-envio-rapido-dinero); [BBVA cobro empresas](https://www.bbva.com/es/es/empresas/guia-para-cobrar-con-bizum-en-tu-negocio-soluciones-de-bbva-para-tienda-fisica-online-y-venta-a-distancia/)
- Bizum tiene normas de marca ("Marca Bizum: marca y tono de voz") en su reglamento. Los fragmentos indexados no muestran su contenido — [Bizum Rules v1.4](https://docs.globalpayments.es/wp-content/uploads/2024/06/BIZUM-RULES_v1.4.pdf). El aviso legal de bizum.com tiene un apartado de usos prohibidos y permitidos que no pude leer — [Bizum Legal Notice](https://bizum.com/es/en/legal-notice)
- PayPal.Me: cada enlace se clasifica como Personal (amigos y familia) o Comercial. Si PayPal detecta cobros por bienes o servicios en un enlace Personal, puede cobrar comisiones retroactivas y reclasificarlo. No se pueden ceder credenciales a terceros para gestionar los enlaces, y está prohibido usarlos para suplantar o incluir datos de otras personas — [PayPal.Me Terms](https://paypal.com/paypalme/pages/terms); [PayPal.Me T&C (BE)](https://www.paypal.com/be/webapps/mpp/ua/paypalme-tnc)
- Acuerdo de usuario de PayPal en español: con una cuenta Personal se puede enviar y solicitar dinero a amigos y familiares — [PayPal ES user agreement](https://qwac.paypal.com/es/legalhub/useragreement-full)
- PayPal ha lanzado "PayPal Links" para pagos personales mediante enlace — [Genbeta](https://www.genbeta.com/actualidad/bizum-tiene-otro-competidor-paypal-lanza-pagos-personales-mediante-enlace-asi-como-funciona/amp)

### Inferences
- **Sin licencia**, siempre que Taimo no toque el dinero, no reciba las credenciales bancarias del usuario y no inicie el pago desde la cuenta del pagador. El flujo "copiar el teléfono y abrir la app del banco" o "abrir el enlace PayPal.me del pagador" es equivalente a mostrar datos de contacto. Si en el futuro Taimo cobrara en una cuenta propia y repartiera el dinero, o iniciara pagos vía API bancaria, sí necesitaría ser entidad de pago o EDE, o actuar como agente o PISP. **[ABOGADO]**
- **Marca Bizum:** como no existe enlace de cobro Bizum para particulares, Taimo no puede crear un "botón Bizum" funcional. Puede mostrar "Págame por Bizum al 6XX…". Usar el logotipo sin autorización puede infringir la marca y las normas de Bizum S.L. Lo recomendable es usar el nombre solo de forma descriptiva (uso nominativo) o pedir autorización. **[ABOGADO]**
- **PayPal:** los usuarios deben usar enlaces Personales para cobrar gastos compartidos entre amigos. Taimo no debe generar enlaces en nombre del usuario ni pedir sus credenciales, solo guardar el enlace que el usuario pega.
- **IBAN:** mostrar el IBAN del pagador a sus amigos es un dato personal. Hace falta consentimiento o configuración explícita y controlar quién ve la página web compartida (no indexable, con caducidad).

### Gaps
- No pude leer el capítulo "Marca Bizum" del reglamento ni el aviso legal de bizum.com.
- No encontré ninguna Q&A de la EBA específica sobre apps de reparto de gastos ni sobre la exclusión de proveedores técnicos del art. 3(j).
- No revisé las condiciones de Revolut.me para enlaces compartidos por terceros.

## 5. PSD3/PSR y FIDA en 2026: ¿ayudan o perjudican?

### Takeaway
PSD3/PSR tienen acuerdo político (noviembre de 2025) y textos finales (abril de 2026), pero a diciembre de 2026 no consta la publicación en el DOUE. La aplicación sería unos 21 meses después de la entrada en vigor, probablemente a finales de 2028. FIDA (open finance más allá de las cuentas de pago) está en vías de retirada: el programa de trabajo de la Comisión para 2027 la incluye entre las propuestas que se retirarán. El open banking seguirá limitado a las cuentas de pago vía PSD2/PSR. Eso refuerza el enfoque de Taimo sin login bancario como alternativa, pero no le da ningún derecho nuevo de acceso a datos.

### Cited Findings
- Acuerdo provisional PSD3/PSR del 27-11-2025 — [Taylor Wessing](https://www.taylorwessing.com/en/insights-and-events/insights/2025/11/eu-lawmakers-strike-a-deal-on-payments-reforms); [Hogan Lovells](https://www.hoganlovells.com/en/publications/final-texts-for-psd3-and-psr-awaited-as-european-parliament-and-council-of-eu-announce-provisional)
- Textos finales publicados el 23-04-2026; el COREPER los respaldó el 22-04-2026 — [Clifford Chance (abr. 2026)](https://www.cliffordchance.com/content/dam/cliffordchance/briefings/2026/04/impact-of-psd3-are-you-ready.pdf); [Consejo ST-8220-2026](https://data.consilium.europa.eu/doc/document/ST-8220-2026-INIT/en/pdf)
- Entrada en vigor a los 20 días de la publicación; la mayoría de requisitos del PSR se aplican a los 21 meses y algunos a los 27 (verificación del beneficiario, reautorización). Las previsiones de publicación varían entre septiembre-octubre de 2026 y finales de 2026, y una fuente sitúa la aplicación práctica a finales de 2028 — [Addleshaw Goddard (sept. 2026)](https://www.addleshawgoddard.com/en/insights/insights-briefings/2026/financial-regulation/financial-regulation-in-the-know-payments-september-2026/psd3-new-era-eu-payment-services-regulation/); [Dudkowiak](https://www.dudkowiak.com/blog/psd3-and-psr-eu-council-publishes-final-texts-when-will-the-new-rules-apply/); [Worldline](https://worldline.com/en/home/main-navigation/resources/blogs/2026/the-scope-and-timeline-are-locked-in-for-psd3-and-psr-what-should-psps-know)
- FIDA: el programa de trabajo de la Comisión para 2027 (adoptado el 4-11-2026) la incluye en el Anexo III de retiradas, con intención de retirarla en un plazo de 6 meses. La retirada formal requiere una decisión aparte. El texto llevaba más de 3 años bloqueado en el trílogo — [Open Banking Tracker](https://www.openbankingtracker.com/blog/state-of-fida-financial-data-access-regulation); [FinTech Weekly](https://www.fintechweekly.com/magazine/articles/fida-withdrawal-open-finance-europe-2026); [MLex](https://www.mlex.com/mlex/financial-services/articles/2545816/eu-commission-to-withdraw-financial-data-access-proposal-draft-shows-update-). Hubo informaciones contradictorias anteriores (la Comisión "mantiene" FIDA) — [Börsen-Zeitung](https://www.boersen-zeitung.de/banken-finanzen/eu-kommission-haelt-doch-an-neuregelung-von-open-finance-fest); [Linklaters](https://financialregulation.linklaters.com/post/102jzyo/its-complicated-the-eus-on-again-off-again-relationship-with-open-finance)
- El pleno de segunda lectura del Parlamento sobre PSD3/PSR estaba previsto, de forma indicativa, para el 14-12-2026 — [Open Banking Tracker](https://www.openbankingtracker.com/blog/state-of-fida-financial-data-access-regulation) (según el buscador)

### Inferences
- **Neutral o ligeramente favorable** para Taimo. El PSR mejorará el open banking de cuentas de pago (paneles de permisos, prohibición de obstáculos). Si en el futuro Taimo quisiera conectarse a bancos vía agregadores con licencia AISP (Tink, GoCardless…), sería más fiable, pero eso ya no sería "sin login bancario". Sin FIDA no hay acceso regulado a datos de tarjetas de crédito, inversiones ni seguros.
- Las normas antifraude del PSR (verificación del beneficiario, responsabilidad por suplantación) no afectan a Taimo mientras no sea proveedor de servicios de pago.

### Gaps
- No he confirmado la publicación de PSD3/PSR en el DOUE ni la fecha exacta. Hay que comprobarlo en EUR-Lex.
- No he confirmado la decisión formal de retirada de FIDA.

## 6. Protección del consumidor y publicidad financiera con afiliados (España)

### Takeaway
La norma principal no es la Orden ETD/699/2020 (crédito revolving), sino la Orden EHA/1718/2010 y la Circular 4/2020 del Banco de España sobre publicidad de productos bancarios. Estas obligan sobre todo a las entidades anunciantes, que responden también de la publicidad que terceros hacen por su cuenta. Un afiliado como Taimo heredará esas exigencias por contrato (claridad, TAE, ejemplo representativo). Además se aplican la normativa general de publicidad y consumo y la DSA/LSSI.

### Cited Findings
- Orden ETD/699/2020: regulación del crédito revolving. Modifica la Orden EHA/1718/2010 (ejemplo representativo en la publicidad de revolving), la CIR y la Orden EHA/2899/2011 — [BOE ELI](https://www.boe.es/eli/es/o/2020/07/24/etd699); [INAP](https://laadministracionaldia.inap.es/noticia.asp?id=1266207)
- El Tribunal Supremo (STS 519/2025, de 6-05-2025) anuló los artículos 1 y 2 de esa orden por defecto de procedimiento (falta de audiencia pública). El artículo 3 no quedó afectado. Una orden publicada en el BOE de 29-05-2026 vuelve a aprobar el contenido anulado — [BOE-A-2026-11586](https://www.boe.es/boe/dias/2026/05/29/pdfs/BOE-A-2026-11586.pdf) (contenido no leído en directo, según el buscador)
- Circular 4/2020 del Banco de España (en vigor desde el 15-10-2020): se aplica a las entidades españolas y a las extranjeras que hagan publicidad bancaria en España, e impone la notificación de inicio de actividad publicitaria — [BOE Circular 4/2020](https://www.boe.es/eli/es/cir/2020/06/26/4/con); [vLex](https://vlex.es/vid/circular-4-2020-26-846219999)

### Inferences
- Taimo, como afiliado que recomienda cuentas, tarjetas o préstamos, no es entidad supervisada. Aun así: (1) la entidad le exigirá cumplir la Circular 4/2020 (mensajes claros y equilibrados, TAE y coste destacados, advertencias). (2) La Ley General de Publicidad y la normativa de prácticas comerciales desleales (TRLGDCU, Ley 3/1991) obligan a identificar el contenido patrocinado. Un ranking presentado como "mejor tarjeta" con comisión oculta puede ser publicidad engañosa. (3) Si recomienda productos de crédito de forma personalizada, debe evitar parecer intermediario de crédito (Ley 5/2019 o Ley 16/2011 / Directiva CCD2, con transposición antes del 20-11-2025 y aplicación desde el 20-11-2026), ni asesor financiero. Los productos de inversión entran en MiFID/CNMV. **[ABOGADO]**
- La política de Google Play sobre servicios financieros y préstamos personales se aplica si la app promociona préstamos. Hay que declararlo en la declaración de funciones financieras.

### Gaps
- No pude abrir la Circular 4/2020 (BOE bloqueado) para citar las normas sobre publicidad por terceros, influencers o medios digitales.
- No verifiqué el estado de la transposición española de la Directiva CCD2 (UE) 2023/2225.

## 7. Marca "Taimo" (EUIPO / OEPM, clases 9 y 36)

### Takeaway
No he podido verificarlo. La búsqueda web no devolvió ningún registro "TAIMO" en EUIPO, pero eso no prueba que no exista. Hay que consultar TMview, EUIPO eSearch Plus y el localizador de la OEPM antes de lanzar. **[ABOGADO/agente de PI]**

### Cited Findings
- La búsqueda "EUIPO trademark TAIMO" no devolvió ningún registro TAIMO, solo marcas parecidas no relacionadas (TAIBI, DASBO) — [TrademarkElite TAIBI](https://www.trademarkelite.com/europe/trademark/trademark-detail/019000690/TAIBI)

### Inferences
- Taimo es un nombre corto y existen marcas fonéticamente cercanas (por ejemplo TAIBI). Conviene una búsqueda de anterioridades en las clases 9 (software), 36 (servicios financieros) y 42 (SaaS), y valorar presentar la solicitud en EUIPO (unos 850 € la primera clase, dato de conocimiento general no verificado aquí) y/o en la OEPM.

### Gaps
- No tuve acceso a TMview, EUIPO eSearch ni OEPM. Queda pendiente la verificación directa.

## Resumen de riesgos y mitigaciones (síntesis de lo anterior)
- **Bloqueante potencial (Android):** rechazo de Play o cambios futuros de Android que oculten más notificaciones. *Mitigación:* lista blanca de apps bancarias, aviso destacado, procesamiento en el dispositivo, entrada manual o por OCR de respaldo, y pruebas en Android 15/16/17 con bancos españoles.
- **Riesgo medio (iOS):** fiabilidad del disparador de Atajos en iOS 27 y posibles confirmaciones. *Mitigación:* deduplicación y conciliación, y entrada rápida manual.
- **Riesgo medio (RGPD):** si se envían datos al servidor o se perfila para afiliados. *Mitigación:* EIPD, minimización, consentimiento separado para la publicidad personalizada, y DPO o asesor.
- **Riesgo bajo (licencia de pagos):** solo mientras Taimo no toque fondos ni inicie pagos. *Mitigación:* no custodiar dinero y pedir un dictamen breve de un abogado.
- **Riesgo de marca de terceros:** logotipos de Bizum, PayPal y Revolut. *Mitigación:* uso nominativo y solicitud de autorización.
- **Riesgo de publicidad financiera:** afiliados. *Mitigación:* etiquetar "patrocinado", mostrar la TAE, no presentarse como asesor ni intermediario de crédito.
- **Marca propia:** verificar y registrar "Taimo".

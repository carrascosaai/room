# Taimo: todo lo que hace, en qué móviles funciona y qué falta para lanzarla

*Documento de evaluación. Fecha: 20 de diciembre de 2026 (2.ª versión, después de una auditoría completa de lanzamiento).*

---

## 0. Instrucciones para la inteligencia artificial que lee esto

Eres un evaluador externo. Te paso la descripción completa y honesta de una app que todavía no está publicada. Quiero tu opinión sincera, sin halagos. Por favor:

1. **Valora el estado actual** de la app del 1 al 10, separando producto, técnica, diseño, privacidad y negocio.
2. **Di qué falta, sin falta, para publicarla** en Google Play y en la App Store de Apple (legal, tiendas, técnica, soporte).
3. **Señala riesgos** que puedan hacer que Google o Apple la rechacen, o que los usuarios la desinstalen la primera semana.
4. **Di qué sobra**: funciones que añaden complejidad y poco valor y convendría esconder o quitar en la primera versión.
5. **Compara con la competencia** (Fintonic, Splitwise, Tricount, Wallet de BudgetBakers, Monefy, Spendee, YNAB, Emma…). ¿Por qué alguien la descargaría en vez de esas?
6. **Propón un orden de trabajo** para las próximas 4–8 semanas, para un equipo de 2 personas que no son programadores y que trabajan con una IA que programa.
7. Si algo de este documento te parece poco claro o contradictorio, dilo.
8. Ya se ha hecho una auditoría de lanzamiento (sección 6 bis). Di si la clasificación final («lista para beta en Android, no para tiendas») te parece correcta y qué se ha pasado por alto.

Contesta en español.

---

## 1. Qué es Taimo, en una frase

Una app **gratis** de finanzas personales que **apunta sola cada pago que haces, sin pedirte las claves del banco**, y que además sirve para **repartir gastos** con tu pareja, el piso, los viajes o una cena. Está pensada primero para España y luego para el resto del mundo, y para gente de cualquier edad.

### La idea que la hace distinta

- La mayoría de apps de este tipo, como Fintonic, Emma o la antigua Mint, piden **conectar tu banco**: les das tus claves o un permiso de acceso por la normativa europea PSD2. Mucha gente desconfía de eso.
- Otras apps, como Monefy, Spendee en su versión gratis o Splitwise, obligan a **apuntar cada gasto a mano**, y la gente lo abandona en pocas semanas.
- Taimo apunta solo **sin conectar el banco**:
  - **En Android**, lee los avisos (notificaciones) que el banco ya te manda al pagar.
  - **En iPhone**, usa una automatización del propio iPhone (la app Atajos) que se activa al pagar con Apple Pay.
- Nada de lo personal sale del móvil, salvo lo que tú decides compartir en un grupo o en una copia de seguridad.

### Quién la hace

- Fernando (fundador) y un socio. Ninguno de los dos es programador.
- El código lo escribe una IA (Claude) siguiendo sus decisiones.

### Fase actual

- Desarrollo muy avanzado, todavía **no publicada** en ninguna tienda.
- La versión Android se instala a mano (un archivo APK que se reparte por WhatsApp entre probadores).
- Hay una versión web de prueba.

---

## 2. En qué dispositivos funciona y en cuáles no

### 2.1 Android

| Aspecto | Detalle |
|---|---|
| Versión mínima | **Android 7.0** (nivel de API 24) o superior. |
| Tipo de dispositivo | Móviles. No está pensada para tabletas, aunque en Android se puede instalar. |
| Procesador | El APK de pruebas solo se genera para **arm64**, que cubre prácticamente todos los móviles de los últimos 7–8 años. Los móviles antiguos de 32 bits (armeabi-v7a) **no** reciben el APK de pruebas. Desde Google Play se generaría un paquete para todos. |
| Captura automática de pagos | **Sí, completa**: cualquier pago (tarjeta física, móvil, online, dentro de apps) **siempre que el banco o la cartera mande un aviso** al móvil. |
| Marcas probadas | Emulador Android 14 en las pruebas automáticas. Samsung real (el socio). |
| Problema conocido | Desde **Android 13**, una app instalada fuera de Google Play tiene bloqueado el permiso de leer notificaciones («ajuste restringido»). La app explica cómo desbloquearlo: Ajustes → Apps → Taimo → ⋮ → «Permitir ajustes restringidos». Una vez en Google Play, este problema desaparece. |
| Riesgos por marca | Algunas marcas (Xiaomi, Huawei, Oppo, Realme, a veces Samsung) cierran las apps en segundo plano para ahorrar batería y pueden cortar la lectura de avisos. No se ha probado a fondo en esas marcas. |
| Huawei sin Google | Los móviles Huawei sin servicios de Google no tienen Google Play. La app funcionaría instalada a mano, pero no hay versión en la tienda de Huawei (AppGallery). |

### 2.2 iPhone

| Aspecto | Detalle |
|---|---|
| Versión mínima | **Por confirmar.** La versión de Expo que usa la app (SDK 57) exige un iOS reciente; probablemente **iOS 16 o superior**. Los widgets de la pantalla de inicio necesitan **iOS 17**. |
| iPad | **No** soportado como app de iPad (`supportsTablet: false`). Se abriría como app de iPhone ampliada. |
| Captura automática hoy | **Solo pagos con Apple Pay** (pagar acercando el iPhone o el Apple Watch), mediante la automatización «Transacción» de la app Atajos de Apple. Al pagar, el iPhone abre Taimo con el importe, el comercio y la tarjeta. |
| Lo que no se captura hoy en iPhone | Pagos con la **tarjeta física**, compras **online** con el número de la tarjeta, pagos dentro de apps que no usen Apple Pay, recibos domiciliados, Bizum. Apple no deja a ninguna app leer los avisos de otras apps. |
| Con iOS 27 | Apple ha añadido en Atajos la automatización «Al recibir una notificación de [app]». **Probado en un iPhone real con iOS 27** (17-12-2026): con BBVA, Revolut y Santander pasa el título y el texto completos del aviso. Con eso Taimo cubriría también la tarjeta física, las compras online y las apps, igual que en Android. **Falta** publicar la app nativa con la acción «Registrar aviso del banco en Taimo», y eso exige la cuenta de Apple Developer (99 €/año). |
| Siri | Comando «Apunta…» para añadir un gasto con la voz (App Intents). |
| Expo Go | Se puede probar la app en un iPhone con Expo Go, pero **sin captura automática** (necesita el módulo nativo propio, es decir, TestFlight o la App Store). |
| Configuración del atajo | El usuario tiene que crear él la automatización en Atajos. Taimo trae instrucciones paso a paso, pero son varios toques y es el punto donde más gente puede abandonar. |

### 2.3 Web

- Hay una **versión web** de la app, útil para pruebas, que se publica en Vercel.
- **No captura pagos** y guarda los datos en el navegador.
- Las páginas **«Paga tu parte»** y **«Enlace de pago»** funcionan en **cualquier navegador de cualquier móvil**, sin instalar nada. Es clave: los amigos que pagan su parte no necesitan Taimo.

### 2.4 Relojes, tabletas y ordenadores

- **Apple Watch**: si pagas con Apple Pay desde el reloj, el iPhone lo detecta igual. No hay app propia para el reloj.
- **Wear OS**: sin app propia.
- **Tabletas**: no optimizadas.
- **Ordenador**: solo la versión web.

---

## 3. Con qué bancos, tarjetas y formas de pago funciona

### 3.1 Cómo funciona la detección en Android

Taimo tiene una lista de **101 apps de banco y cartera de todo el mundo**. Cuando una de ellas muestra un aviso, Taimo lo lee y decide si es **un pago que ya has hecho**. Si no está seguro, no lo apunta.

**Importante: qué está probado de verdad y qué no**
- **Con avisos reales sacados de un móvil**: BBVA, Revolut y Santander.
- **Con textos de ejemplo** escritos a partir de los formatos conocidos, no de un móvil: el resto de bancos de esta lista.
- Que un banco esté en la lista **no garantiza** que funcione; hay que confirmarlo con probadores en la beta. La app ya no promete «cualquier banco».

**España**
- BBVA, Santander, CaixaBank, imagin, ING, Openbank, Sabadell, Bankinter, Kutxabank, Unicaja, ABANCA, EVO.

**Carteras y bancos digitales**
- Carteras del móvil: Google Wallet, Samsung Wallet.
- PayPal, Klarna, Curve.
- Revolut, N26, Wise, bunq, Monzo, Starling, Lydia.

**Europa**
- Italia: Satispay, Postepay.
- Portugal: MB Way.
- Nórdicos: Vipps (Noruega), Swish (Suecia), MobilePay (Dinamarca).
- Polonia: PKO (IKO), mBank, ING.
- Reino Unido: Lloyds, HSBC, Barclays, NatWest.
- Francia: Crédit Agricole, BNP Paribas, Boursorama, Société Générale, LCL, Fortuneo.
- Alemania: Sparkasse, Commerzbank, Deutsche Bank, DKB, comdirect, ING-DiBa, Volksbanken.
- Italia (bancos): Intesa Sanpaolo.
- Portugal (bancos): Caixa Geral.
- Países Bajos: ABN AMRO, ING, Rabobank.
- Turquía: Garanti, Akbank, Yapı Kredi, İşbank, Ziraat.

**América**
- EE. UU.:
  - Pagos: Venmo, Cash App, Zelle.
  - Bancos: Chase, Wells Fargo, Bank of America, Capital One, Amex, Citi, Discover, USAA, Chime.
- Canadá: TD, RBC, BMO, CIBC.
- Latinoamérica: Nubank, Mercado Pago, Banco Inter, Itaú, Banco do Brasil, Bradesco, PicPay, BBVA México.

**Asia, Oceanía y África**
- India: Paytm, PhonePe, Google Pay, BHIM, ICICI, SBI, HDFC, Axis.
- Resto de Asia: Alipay (China), PayPay (Japón), KakaoPay (Corea), GCash (Filipinas).
- Australia: CommBank, NAB, Westpac, ANZ.
- África: M-Pesa (Kenia).

**SMS del banco**
- También se leen, pero con más exigencia. Además de la palabra de pago, el SMS tiene que traer algo que solo pone un banco: los últimos dígitos de la tarjeta («*1234», «terminada en 1234»), «Apple Pay» o el comercio en mayúsculas.
- Así, un SMS de un amigo que diga «he pagado la cena con la tarjeta» **no** se apunta.

### 3.2 Tarjetas

- **Funciona con cualquier tarjeta** (Visa, Mastercard, American Express, débito, crédito, prepago, virtual), siempre que:
  - **Android**: el banco de esa tarjeta mande un aviso al móvil al pagar.
  - **iPhone hoy**: la tarjeta esté en Apple Wallet y pagues con Apple Pay.
- Taimo guarda de qué cuenta o tarjeta viene cada pago («BBVA ··1234») y lo muestra en «Tus cuentas».

### 3.3 Qué NO detecta (en ningún móvil)

- **Pagos en efectivo**: se apuntan a mano. Sí se detecta cuando **sacas del cajero**: el dinero va a un «monedero de efectivo» y no cuenta como gasto.
- **Bancos que no mandan avisos**, o que mandan avisos sin el importe.
- **Recibos domiciliados** de los que el banco no avisa.
- Pagos de una app que el usuario tiene con los **avisos desactivados**.
- **En iPhone**, hasta que salga la app nativa con iOS 27: todo lo que no sea Apple Pay.
- Pagos de **tarjetas de empresa** que no están en el móvil del usuario.

### 3.4 Qué NO se apunta como gasto aunque llegue un aviso (decidido a propósito)

Fernando: «no quiero que cualquier notificación de dinero se apunte». Solo se apunta un aviso que diga que **ya has pagado**.

**Avisos que no son pagos**
- Anuncios y ofertas del banco: recompensas, intereses, renovaciones, «aplaza tu compra», «financia en 3 meses».
- Resúmenes («has gastado X € esta semana»).
- Inversiones, cambio de divisa, movimientos a tu hucha.
- Avisos de fraude, «¿Has hecho tú esta compra?», operaciones **denegadas o anuladas**.

**Dinero que entra**
- **Bizum y transferencias recibidas** («Laura te ha enviado 15 €»). Se guardan aparte. Si la persona te debía dinero en un grupo, Taimo propone marcarlo como pagado.
- **Nómina**, pensión, paro, paga extra. Se guarda aparte y la tarjeta del mes muestra «Desde la nómina del 1 dic: llevas X».
- **Devoluciones de tiendas** («Zara te ha devuelto 29,99 €»). Si hay una compra en esa tienda, Taimo pregunta si la resta del gasto.

**Dinero que mueves tú**
- **Retiradas de cajero**: van al monedero de efectivo. La **comisión del cajero** sí se apunta como gasto.
- **Recargas entre tus propias cuentas** (por ejemplo BBVA → tarjeta digital → Revolut):
  - Por defecto no son gasto; el gasto real es cuando pagas con Revolut.
  - Como hay quien sí quiere contar la recarga como gasto (la tarjeta de un hijo, o no tiene Revolut en el móvil), Taimo **pregunta una vez por destino**: «¿Taimo apunta también lo que pagas con Revolut?».
  - «Sí»: la recarga no cuenta. «No»: la recarga se apunta como gasto.
  - Se puede cambiar en «Tus cuentas».
- **Peticiones de dinero** («te ha pedido») y **pagos programados** («enviaremos»).

### 3.5 Otras reglas de detección

- **Duplicados**: el mismo pago avisado por el banco y por Google Wallet o Apple Pay en menos de 45 minutos cuenta una vez. Un gasto apuntado a mano y luego avisado por el banco con el mismo importe en menos de 10 minutos, también.
- **Fecha**: si el aviso dice «compra del 31/12» y llega días después (hasta 7), cuenta en su día.
- **Idiomas de los avisos**: español, catalán, gallego, euskera, inglés y los demás idiomas de la app. Se reconocen símbolos y códigos de 155 monedas.
- **Saldo**: si el aviso trae el saldo («Saldo: 27,97 €»), se guarda en su cuenta. Si no, se estima sumando y restando.
- **«No te llega para lo que viene»**: si el saldo de una cuenta no cubre sus cobros fijos de los próximos 5 días, la app avisa antes de que el pago falle.
- **Importe raro**: si un importe parece tener un cero de más, la app avisa (sin impedir guardarlo).
- **Revisión**: los gastos que Taimo apuntó solo aparecen para revisar uno a uno (carpeta, de quién es) si el usuario quiere.

---

## 4. Todas las funciones

### 4.1 Pantallas principales

La app tiene dos pestañas, al estilo de una app de banco:

1. **Pagos** (inicio):
   - Tarjeta negra del mes: lo gastado, lo que queda del presupuesto y un anillo de progreso.
   - Botones rápidos y la lista de pagos.
   - Tarjetas de aviso cuando hace falta: devolución encontrada, recarga a confirmar, Bizum grande a comprobar, saldo bajo, nómina.
2. **Paga tu parte**: repartir cuentas y grupos.

El resto está en «Ajustes» y «Más opciones».

### 4.2 Apuntar y organizar gastos

- **Apuntar a mano**: importe, comercio, carpeta, fecha, nota, moneda, foto del ticket.
- **Foto del ticket con lectura automática (OCR)**:
  - En Android usa ML Kit de Google, dentro del móvil.
  - Busca «Total», «Importe», «A pagar» y la fecha.
- **Carpetas** (categorías):
  - Comer fuera, súper, transporte, casa, ocio, compras, salud, etc.
  - **Carpetas propias** con **límite al mes** opcional.
- **Clasificación automática por comercio**:
  - Unas **10 800 marcas y tipos de comercio**: cadenas, bares, gasolineras, autopistas, parkings, hoteles, hospitales, colegios, universidades, museos, suscripciones y apps.
  - Comercios de Portugal, Europa y América.
  - Nombres en catalán, euskera y gallego.
  - Abreviaturas del extracto («REST.», «FARM. LDA», «GIMN.»…).
- **Aprende de ti**: si cambias la carpeta de un comercio, lo recuerda y mueve también los pagos anteriores de ese comercio. Los nombres genéricos («Pago con tarjeta», «Bizum») no se aprenden.
- **«¿De quién es?»** en cada pago:
  - **Mío**.
  - **A medias**: cuenta la mitad y se recuerda por comercio.
  - **De la empresa**: no cuenta en tu gasto.
- **«Tus cuentas»**:
  - Cada cuenta o tarjeta detectada, con su saldo.
  - Puedes marcar una cuenta entera como tuya, a medias o de la empresa.
  - Reglas de las recargas.
- **Monedero de efectivo**:
  - Lo sacado del cajero se suma y lo pagado en efectivo se resta.
  - «¿Te cuadra?» para recontar.
- **Historial** con búsqueda.

### 4.3 Presupuesto y control

- **Presupuesto del mes** y **lo que puedes gastar hoy** (lo que queda dividido entre los días que faltan).
- **Sobrante**: lo que no gastas en una carpeta con límite pasa al mes siguiente (o resta si te pasas).
- **Estadísticas**:
  - Por carpeta, por mes y en un mapa de calor por días.
  - Previsión de cómo acabará el mes.
- **Resumen mensual** y **«Tu año en Taimo»** (tu mejor mes, tus comercios, etc.).
- **Hábitos «hormiga»**: pequeños gastos repetidos (cafés, etc.) y **cuántas horas de trabajo te cuestan**, calculadas con tus ingresos y tus horas.
- **Calendario de próximos cobros**: suscripciones detectadas y gastos fijos de los grupos.
- **Suscripciones**: lista de cobros repetidos detectados.

### 4.4 «Taimo te encuentra dinero» (Dinero que es tuyo)

- **Cobros repetidos** y **subidas de precio** en suscripciones.
- **Dos suscripciones para lo mismo**: Spotify y Apple Music, dos gimnasios, iCloud y Google One, dos VPN. Calcula lo que ahorras quedándote con una.
- **Comisiones del banco** del último año, para reclamarlas.
- **Muchos billetes sueltos de metro o bus**: sugiere mirar un abono mensual.
- **Devoluciones pendientes**, **vuelos** (posibles reclamaciones) y **garantías**.
- **Cazador de la Renta** (España): donativos, guardería, estudios, deporte y alquiler que podrían desgravar.

### 4.5 Gastos compartidos (grupos)

- **Tipos de grupo**: pareja, piso, viaje y otro.
- **Modo pareja** «tuyo / mío / nuestro».
- **Reparto**:
  - A partes iguales (con los céntimos exactos), por pesos o por importes.
  - Gastos fijos que se repiten cada mes. Si caen el día 29–31, en meses más cortos se apuntan el último día.
  - **Bote común**.
- **Presupuesto y moneda** del grupo. **Viajes con varias monedas**: cada gasto en su moneda, con su cambio.
- **Saldos**: quién debe a quién, con el mínimo de pagos para quedar a cero.
- **Estadísticas del grupo**: quién ha pagado más y gasto por día en los viajes.
- **Modo viaje**: si estás de viaje con un grupo, tus pagos en el extranjero se proponen para el grupo.
- **Invitar por enlace**:
  - Los grupos se sincronizan entre móviles con un servidor (Supabase), con inicio de sesión con Apple o Google.
  - **Solo viajan los gastos del grupo**; los personales nunca salen del móvil.
  - **Ojo: el servidor todavía no está creado.** Las tablas están escritas y probadas en local, pero sin desplegar, así que la sincronización de grupos aún no funciona de verdad.

### 4.6 «Paga tu parte» (la función estrella para captar usuarios)

1. Quien paga la cuenta de un bar o restaurante **hace una foto del ticket**. Taimo lee las líneas.
2. Enseña un **QR**.
3. Los amigos lo abren **en el navegador, sin instalar nada**, tocan lo que han tomado y ven su parte.
4. Pagan con **Bizum** (en dos toques: número + importe), **IBAN**, **PayPal** o **Revolut**, o marcan **«pagado en efectivo»**.
5. Mandan un aviso por WhatsApp. Al abrirlo, Taimo apunta lo que esa persona **dice** que ha pagado («Laura dice que te ha pagado 12 €. Compruébalo en tu banco»), porque Taimo no puede comprobar un Bizum ni una transferencia. En el presupuesto de quien pagó **solo cuenta lo suyo**.
6. Hay **recordatorio** para los que faltan.

Todo viaja dentro del QR y de los enlaces: **no hace falta servidor ni cuenta**.

Competencia directa:
- Splitwise «Itemize», solo en EE. UU. y Reino Unido.
- Byll, en iPhone en España; no está confirmado si los amigos necesitan la app.

Ventaja actual de Taimo: Bizum + sin instalar + en cualquier bar.

### 4.7 Enlace de pago

- Para cobrar a alguien sin que instale nada.
- Los datos van en el propio enlace (después de «#»), así que no pasan por ningún servidor.
- Se paga con Bizum, PayPal, Revolut o IBAN.

### 4.8 Seguridad y estafas

- **«Antes de pagar, comprueba»**: pegas un mensaje sospechoso y Taimo busca señales de estafa:
  - el «hijo en apuros» por WhatsApp;
  - SMS falso del banco;
  - multas falsas de la DGT;
  - devoluciones falsas de Hacienda;
  - tasas de paquetes;
  - inversiones milagro.
  
  Todo se analiza en el móvil.
- **Bizum grande** (100 € o más) a alguien a quien nunca habías pagado: el inicio pregunta «¿Lo has comprobado?».
- **Bloqueo de la app** con Face ID, huella o código del móvil.
- **Modo discreto**: oculta las cantidades en el inicio, el widget y las notificaciones.

### 4.9 Ahorro y motivación

- **Metas de ahorro** con huchas.
- **Retos semanales**:
  - 7 días sin gastar en una carpeta;
  - gastar menos que la semana anterior;
  - 3 días sin gastar.
  
  Con rachas.
- **Lista de deseos** con la **regla de las 48 horas**: espera dos días antes de comprar un capricho.
- **Paga para niños**: huchas de mentira con tres botes (gastar 70 %, ahorrar 20 %, dar 10 %, ajustable) y paga semanal automática, sin dinero real.

### 4.10 Asistente

- Respondes preguntas como «¿cuánto gasté en comer fuera en noviembre?».
- Funciona **sin internet**, en el propio móvil, sin inteligencia artificial en la nube.
- Entiende **8 idiomas**: español, inglés, francés, alemán, italiano, portugués, catalán y neerlandés.
- Es un sistema de frases y reglas, no un modelo de lenguaje, así que entiende preguntas típicas pero no cualquier cosa.

### 4.11 Monedas

- **Conversor** con 155 monedas.
- Los tipos de cambio se descargan de fuentes públicas gratuitas (currency-api, open.er-api) y, sin internet, se usan tipos guardados.
- Moneda propia configurable. Los gastos en otras monedas se pasan a la tuya.

### 4.12 Datos: copias, importar y exportar

- **Copia de seguridad en un archivo**: todo, menos los datos de la cuenta de inicio de sesión.
- **Copia en la nube** (Supabase). No lleva la cuenta ni el dinero que entra: ni lo que ganas, ni la nómina, ni los Bizum o transferencias recibidos, ni el saldo de las cuentas. Al restaurarla, esos datos se quedan los del móvil. Depende del servidor, que aún no existe.
- **Exportar a CSV**, con «;» para Excel en España.
- **Importar extractos del banco** de cualquier país: CSV en cualquier idioma, OFX/QFX, QIF, CAMT.053 (SEPA) y MT940. Solo se importan los gastos.
- **Protección de datos guardados**:
  - Se guardan en trozos si son grandes.
  - Si no se pueden leer, no se pisan.
  - Al cargar se limpian los gastos rotos.
- **Borrar la cuenta**: preparado en el servidor (borra la copia y el usuario; los grupos compartidos no, porque son de todos los miembros).
- **Borrar todos mis datos** del móvil: borra también los pagos que la parte de Android aún no había pasado a la app, los avisos guardados del modo comprobación y la sesión iniciada.

### 4.13 Otros

- **Widgets** en la pantalla de inicio, en Android y en iPhone (iOS 17+).
- **Accesos rápidos** al mantener pulsado el icono.
- **Notificaciones locales**: recordatorios y avisos de Taimo, generados en el móvil.
- **Modo sencillo** para personas mayores: menos opciones y letra más grande.
- **20 idiomas**:
  - Lenguas de España: español, catalán, gallego, euskera.
  - Resto de Europa: inglés, francés, alemán, italiano, portugués, neerlandés, polaco, rumano, checo, griego, sueco, danés, noruego, finlandés, ucraniano y turco.
- **Diseño oscuro por defecto** (Fernando no quiere fondo blanco). También hay tema claro y automático.
- Iconos de línea propios en lugar de emojis.
- **Opinión y beta**:
  - Página para apuntarse a la beta.
  - Formulario de opinión.
  - **Medición anónima** con PostHog (servidores en la UE), solo si el usuario da permiso y solo si la compilación lleva la clave. **Nunca** envía importes, comercios ni nombres.

---

## 5. Privacidad (cómo se tratan los datos)

**Lo que se queda en el móvil**
- Los gastos personales (salvo que actives la copia en la nube).
- Lo que ganas, la nómina, los Bizum recibidos y los saldos: **nunca salen**, tampoco en la copia en la nube.
- El texto de los avisos del banco.

**Lo que sale del móvil, y solo si el usuario lo usa**
1. Los **gastos de un grupo** compartido, para sincronizarlos con los demás miembros.
2. La **copia en la nube**, sin cuenta, sin dinero que entra y sin saldos.
3. Las **estadísticas anónimas** de la beta, con permiso.
4. La descarga de **tipos de cambio**, que no lleva datos del usuario.
5. La **copia automática de Android** en Google Drive, si el usuario la tiene activada en su móvil (la hace Android, no Taimo; está pendiente decidir si se desactiva).

Por eso la app ya **no** dice «nada sale del móvil», sino que el texto de los avisos no sale del móvil.

**Lo que nunca hace**
- Pedir las claves del banco.
- Tener acceso a la cuenta bancaria ni poder mover dinero.

**Lectura de notificaciones (Android)**
- Solo procesa avisos de las apps de banco y cartera de la lista, más los SMS bancarios con las pistas descritas.
- **No lee WhatsApp ni otras apps privadas**: es una decisión expresa de Fernando.

**Textos legales**
- Hay borradores de política de privacidad (español e inglés), condiciones de uso y las etiquetas de privacidad de Apple.
- **Faltan los datos de la empresa** (nombre, NIF, dirección, correo de contacto).

---

## 6. Estado técnico

**Tecnología**
- Expo SDK 57, React Native 0.86, TypeScript y Expo Router.
- Un solo código para Android, iPhone y web.

**Partes nativas propias**
- Módulo `taimo-capture`, con dos partes:
  - Android: lector de notificaciones y lectura de texto en fotos con ML Kit.
  - iPhone: integración con Atajos, Siri y widget.
- Las reglas de detección están en un archivo común (JSON) que usan a la vez la parte Android (Kotlin) y la parte común (TypeScript).

**Pruebas**
- **2 383 pruebas automáticas** (Vitest). Cubren la detección de avisos reales de bancos españoles (BBVA, Revolut, Santander…), anuncios, devoluciones, nómina, cajero, recargas, estafas, comercios y repartos.
- Comprobación de tipos (TypeScript) sin errores.

**Compilación continua (GitHub Actions)**, en verde en el último cambio
- Cada cambio pasa las pruebas y compila el APK de Android.
- Comprueba que todas las reglas de detección funcionan también con las expresiones de Java que usa Android.
- Comprueba que el APK no pide el permiso «mostrar sobre otras apps» (se ha quitado porque no se usaba).
- Lo instala en un **emulador Android 14** y comprueba que la captura funciona de principio a fin.
- La compilación de **iPhone no se ha hecho nunca**: necesita la cuenta de Apple.

**Otros**
- **Actualizaciones sin pasar por la tienda** (Expo EAS Update), preparadas para la rama de pruebas.
- **Servidor**: Supabase. Seis migraciones escritas (grupos, copias, pagos, seguridad, borrar cuenta), probadas en local, **sin aplicar** porque el proyecto aún no está creado.
- **Inicio de sesión**: Apple y Google, preparado; depende de Supabase.

---

## 6 bis. Auditoría de lanzamiento (20-12-2026)

Se ha revisado todo el código pensando en publicar: seguridad, privacidad, servidor, captura, pantallas, permisos, dependencias y textos legales. Los resultados están en `launch/LAUNCH_AUDIT.md`, `RELEASE_CHECKLIST.md`, `TEST_PLAN.md`, `PRIVACY_REVIEW.md`, `STORE_LISTING.md`, `KNOWN_LIMITATIONS.md` e `INFORME_FINAL.md`.

### Fallos encontrados y corregidos

| Gravedad | Fallo | Arreglo |
|---|---|---|
| Grave (privacidad) | La copia en la nube prometía no llevar los ingresos, pero subía la nómina, los Bizum recibidos y los saldos. | Ya no los sube. Tres pruebas nuevas. |
| Importante | «Borrar todos mis datos» dejaba pagos pendientes en Android (podían reaparecer) y la sesión iniciada. | Ahora lo borra todo. |
| Importante | «Paga tu parte» decía «X ha pagado» sin poder comprobarlo. | Ahora dice «X dice que te ha pagado… Compruébalo en tu banco», en 20 idiomas. |
| Importante | La bienvenida y la pantalla del permiso prometían «cualquier banco, de cualquier país» y «nada sale del móvil». | Ahora: «si tu banco te avisa», «más de 100 bancos y carteras», «el texto de los avisos no sale de tu móvil». También en las fichas de la tienda. |
| Menor | El APK pedía «mostrar sobre otras apps» sin usarlo. | Quitado. |
| Menor | Los permisos de iPhone (cámara, fotos, Face ID) solo estaban en inglés. | Añadidos en español. |
| Menor | La compatibilidad de las reglas con Android solo se comprobaba a mano. | Ahora se comprueba en cada compilación. |

### Comprobado y correcto

- **No hay claves ni contraseñas** en el código.
- **Servidor**: las tablas de los grupos están cerradas; solo se accede con el código del grupo (16 caracteres al azar, imposible de adivinar). La copia en la nube solo la puede leer su dueño. Falta probarlo en un servidor real.
- **Sin servidor configurado**, la app **esconde** los grupos compartidos, el inicio de sesión y la copia en la nube: no hay botones que lleven a algo que no funciona.
- **Las 49 pantallas** se abren sin errores, con datos y vacías.
- **Accesibilidad en el código**: no se ha encontrado ningún botón de solo icono sin nombre para el lector de pantalla (falta probar con TalkBack y VoiceOver).

### Pendiente técnico que salió en la auditoría

- **Antes de la primera versión de tienda**: cambiar cómo se marcan las actualizaciones por internet (`runtimeVersion` a `fingerprint`). Así una actualización nunca llega a una versión con una parte nativa distinta. No se ha cambiado aún para no romper las pruebas en iPhone con Expo Go.
- **Decidir** si se mantiene la copia automática de Android en Google Drive (`allowBackup`).
- **Avisos de seguridad de algunas librerías** (`npm audit`): casi todos de herramientas de compilación, que no van dentro de la app. Uno afecta a la lectura de enlaces (un enlace preparado a propósito podría colgar la app); se arregla al pasar al siguiente SDK de Expo. Se intentó una actualización automática y rompía la instalación; se deshizo.
- **Datos del móvil sin cifrado propio**: dependen del cifrado del sistema (lo normal en estas apps).
- **Grupos sin dueño**: cualquiera con el código puede cambiar el grupo (como en Tricount), y no hay plazo de borrado de grupos inactivos.

### Para el abogado

- Lectura de notificaciones: base legal y si hace falta una evaluación de impacto.
- Estadísticas anónimas en las páginas web de invitados, sin pedir permiso (no se guarda nada en su navegador).
- Edad mínima.
- Contratos con Supabase, PostHog, Vercel y Expo.
- Plazos de conservación de los datos.

### Clasificación tras la auditoría

**LISTA PARA BETA, solo en Android.** No está lista para publicar en las tiendas. La beta de iPhone necesita la cuenta de Apple.

---

## 7. Lo que falta para lanzar (lista honesta)

### 7.1 Imprescindible

1. **Cuenta de Google Play Console** (25 $, pago único).
   - Si es **personal**: Google exige una **prueba cerrada con al menos 12 probadores durante 14 días** antes de poder publicar.
   - Si es **de empresa**: hace falta un número **D-U-N-S**.
2. **Declaraciones en Google Play**:
   - Formulario de **seguridad de los datos**.
   - Declaración de **app financiera**.
   - Justificación del permiso de **acceso a notificaciones** (Google lo revisa con lupa; hay que explicar bien por qué es la función central y que no se usa para otra cosa). **Es el mayor riesgo de rechazo.**
3. **Cuenta de Apple Developer** (99 €/año), necesaria para:
   - TestFlight y App Store;
   - la acción de Atajos de iOS 27, que da la captura completa en iPhone;
   - el inicio de sesión con Apple.
4. **Datos de la empresa** en la política de privacidad y las condiciones.
5. **Crear el proyecto de Supabase** y aplicar las migraciones. Sin él no funcionan los grupos compartidos entre móviles, la copia en la nube ni el inicio de sesión.
6. **Beta con bancos reales**: 20–30 personas primero (plan para 300 preparado). Así se comprueban los avisos de bancos que todavía no se han visto en real, y las marcas de móvil que cortan apps en segundo plano.
7. **Fichas de las tiendas**:
   - Textos (borradores en `launch/store-listing-es.md` y `-en.md`).
   - Capturas de pantalla, icono, vídeo corto.
8. **Correo de soporte** y una página web sencilla con la política de privacidad.
9. **Pruebas en móviles reales** con el plan de `launch/TEST_PLAN.md`: al menos 4 marcas de Android (Samsung, Xiaomi, Pixel o Motorola, Oppo) y 6 bancos, y al menos un iPhone por TestFlight.
10. **Cambiar `runtimeVersion`** antes de la primera versión de tienda (ver 6 bis).
11. **Revisión de un abogado** de los puntos de 6 bis.

### 7.2 Muy recomendable

- Registrar las marcas **«Taimo»** y **«Paga tu parte»** (OEPM o EUIPO).
- Probar en Xiaomi, Huawei, Oppo y Motorola, y añadir instrucciones de «no cerrar en segundo plano» para cada marca.
- Decidir si el código pasa a un repositorio propio (hoy está en una rama de otro proyecto, `carrascosaai/room`).
- Medir con la beta: cuántos usuarios activan la captura, cuántos pagos se apuntan solos frente a a mano, y cuántos siguen a los 30 días.

### 7.3 Más adelante

- Acuerdo con **Visa/Mastercard** o con un proveedor como **Fidel API** para recibir un aviso de cada pago con tarjeta. Completaría el iPhone sin depender de Atajos.
- Solicitud a **Apple** amparándose en la **DMA** europea para tener más acceso.
- Versión para tabletas, Apple Watch o Wear OS.
- Modelo de negocio: hoy es gratis, sin anuncios ni plan de pago definido.

---

## 8. Limitaciones y puntos débiles conocidos

1. **iPhone**: hasta publicar la app nativa con iOS 27, solo se capturan pagos con Apple Pay, y el usuario tiene que configurar él mismo un Atajo.
2. **Android fuera de Google Play**: el «ajuste restringido» confunde a los probadores.
3. **Depende de los avisos del banco**: si el banco no avisa, o el usuario los tiene desactivados, no hay captura. Si un banco cambia el texto de sus avisos, puede dejar de reconocerse hasta actualizar las reglas, aunque las reglas se pueden actualizar sin pasar por la tienda.
4. **Detección por palabras, no por IA**: muy probada con avisos reales, pero puede fallar con formatos raros. Está diseñada para equivocarse hacia el lado de «no apuntar» antes que apuntar algo falso.
5. **Recargas entre cuentas**: la primera vez hay que contestar una pregunta por cada destino (Revolut, N26…).
6. **Grupos compartidos sin servidor todavía**. «Paga tu parte» y el enlace de pago sí funcionan sin servidor.
7. **Asistente limitado** a preguntas típicas; no es un chat de IA.
8. **Muchas funciones**: puede abrumar. La app intenta esconder lo avanzado en «Más opciones», pero conviene valorar qué enseñar en la primera versión.
9. **Traducciones**: los 20 idiomas están, pero muchos son traducción automática y no los ha revisado un nativo. En algunos idiomas se dice «categoría» donde en español se dice «carpeta».
10. **Pruebas en móviles reales**: pocas hasta ahora (un Samsung y un iPhone con iOS 27). El resto son pruebas automáticas y en emulador. Solo tres bancos (BBVA, Revolut, Santander) se han probado con avisos reales.
11. **«Paga tu parte» no comprueba pagos**: apunta lo que cada amigo dice haber pagado.
12. **Nada del iPhone se ha probado con la app instalada de verdad** (Atajos, Siri, widget, Face ID, lectura de tickets): falta TestFlight.
13. **Equipo**: dos personas no programadoras; el mantenimiento depende de trabajar con una IA.

---

## 9. Preguntas abiertas para el evaluador

- ¿Debe salir primero **solo en Android** (donde la captura es completa) y el iPhone después, o a la vez?
- ¿Es buena idea **lanzar con «Paga tu parte»** como gancho principal (viral: cada cena trae amigos que la ven sin instalar) y la captura automática como segundo argumento?
- ¿Qué funciones esconderías en la versión 1.0?
- ¿Qué riesgo real ves de que Google rechace el permiso de leer notificaciones, y cómo lo presentarías?
- ¿Qué modelo de negocio recomendarías sin traicionar el «gratis y sin dar las claves del banco»?
- ¿Qué mediciones son imprescindibles en la beta para decidir si seguir?
- ¿Desactivarías la copia automática de Android en Google Drive en una app de finanzas?
- ¿Lanzarías la primera versión sin servidor (sin grupos compartidos entre móviles) para salir antes, o esperarías a tenerlo?

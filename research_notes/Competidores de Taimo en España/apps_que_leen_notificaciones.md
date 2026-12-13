# Apps que registran pagos automáticamente sin conectar el banco (notificaciones / SMS / Atajos) — competidores directos de Taimo en España

> Notas de investigación, 2026-12-13. Limitación importante: WebFetch no pudo abrir varios dominios en esta sesión (dinerioapp.es, netoapp.es y budgetingapps.org fallaron por DNS / red), así que gran parte de los datos vienen de los resúmenes de buscador con la URL de origen y no de leer la página entera. Casi todas las afirmaciones de funciones salen de la web o la ficha del propio desarrollador (marketing) y no las ha verificado un tercero. No he podido obtener número de descargas ni valoraciones de Google Play España de ninguna app: todo lo que sea "descargas/rating" queda como laguna.

## 1. Apps Android que leen notificaciones o SMS para registrar gastos (y si sirven en España)

### Takeaway
Sí hay competidores directos de Taimo en Android que funcionan desde España. Los más claros son **Bluecoins** (lector de notificaciones push y SMS, consolidado y global), **uRekoin** (italiano, lee notificaciones de bancos europeos, en local), **Olik Split** (combina lectura de notificaciones con reparto de gastos en grupo, el solapamiento más fuerte con Taimo si Taimo también hace parejas/grupos), **Cashew** (escaneo de notificaciones/SMS, pero semimanual) y una larga cola de apps genéricas "Auto Capture" (Expense Tracker: Auto Capture, Exp Tracker, Stuno, Monetari, Bucktrack, myMoney, GrowCash). Las apps grandes y conocidas (Money Lover, Wallet by BudgetBakers, Spendee, Monefy, Money Manager, 1Money) **no** tienen, según lo que encontré, lectura automática de notificaciones: o son manuales o usan conexión bancaria de pago. Axio/Walnut lee SMS pero está centrada en India. No encontré ninguna fuente que confirme compatibilidad explícita con BBVA, Santander, CaixaBank, ING, Sabadell, Revolut, N26 o Bizum en ninguna de ellas.

### Cited Findings

**Contexto: bancos españoles que envían notificaciones (la materia prima)**
- BBVA, Evo Banco, N26, Revolut, Imagin, ING, Santander, Bankinter, Sabadell y Abanca permiten activar notificaciones de gasto en sus apps — [HelpMyCash](https://www.helpmycash.com/blog/dia-del-ahorro-7-funciones-de-la-app-de-tu-banco-que-te-ayudan-a-ahorrar-y-que-desconocias/)
- El Banco de España recomienda activar avisos de la entidad por cada movimiento con tarjeta (push o SMS; no todos los bancos ofrecen SMS tras cada pago) — [Que.es](https://www.que.es/2024/11/01/banco-de-espana-avisa-decir-pago-con-tarjeta/)
- En foros de Samsung hay usuarios que dicen que algunas apps bancarias (por ejemplo Santander) no les envían notificaciones al sistema, lo que rompería cualquier lector de notificaciones — [Samsung Community ES](https://eu.community.samsung.com/t5/app-servicios/problema-app-banco-santander/m-p/9174803/highlight/true); [Samsung Community ES (2)](https://eu.community.samsung.com/t5/otros-galaxy-s-series/no-me-llegan-las-notificaciones-de-la-app-de-banco/td-p/4557983)

**Bluecoins (Android; global)**
- Lee las notificaciones push de apps bancarias y los SMS del banco mediante el *notification listener* de Android, sin pedir login bancario. Se configura en Ajustes → Notificaciones → Push y hay que añadir a mano cada app bancaria (no lee todas las apps) — [Bluecoins guide](https://www.bluecoinsapp.com/banking-notification-support-v8/)
- Cuéntamo la incluye entre las apps usables en España sin login bancario y la cita como la que lee notificaciones del banco en Android — [Cuéntamo](https://cuentamo.com/en/budgeting-apps-without-bank-linking)
- Sin verificar: precio actual, idioma español, descargas y valoración en Play España, y si reconoce los formatos de los bancos españoles. No encontré función de reparto en grupo ni en pareja.

**uRekoin (desarrollador italiano; Android; iOS vía Atajos)**
- La ficha de Google Play dice que "intercepta" las notificaciones push de las apps bancarias sin acceder nunca a la cuenta, lee los pagos del banco o del wallet, reconoce el comercio y te dice cuánto puedes gastar hoy. Menciona que lee notificaciones de bancos europeos — [Google Play (es_MX)](https://play.google.com/store/apps/details?id=com.zebbb.app&hl=es_MX); [Google Play (es_UY)](https://play.google.com/store/apps/details?id=com.zebbb.app&hl=es_UY)
- La web (en italiano) la presenta como "la app que registra los gastos sola, sin acceso a tu cuenta"; la FAQ dice que la base de datos es local y que no hay nube — [urekoin.app](https://urekoin.app/); [FAQ](https://urekoin.app/faq/)
- Hay datos en conflicto: la web italiana dice que está en App Store desde el 5-nov-2026 (iOS 16+) y que en iPhone funciona con un atajo; la FAQ y una reseña de terceros hablan solo de Android. La reseña también avisa de que la ficha de *data safety* de Play menciona que puede compartir IDs de dispositivo, lo que choca con "nada sale del dispositivo" — [urekoin.app](https://urekoin.app/); [budgetingapps.org](https://budgetingapps.org/apps/urekoin) (solo a través del resumen del buscador; no pude abrir la página)
- La ficha en Play tiene versión en español ("uRekoin: Gastos y Presupuesto") — [Google Play](https://play.google.com/store/apps/details?id=com.zebbb.app&hl=es_UY)
- Sin verificar: la lista concreta de bancos compatibles (la web dice que la publica, pero no la pude leer), el precio, las descargas y la valoración.

**Olik Split (Android + iOS; reparto de gastos)**
- Según su página de soporte oficial, en Android lee las notificaciones push de la app bancaria, detecta la transacción, la procesa en local sin enviarla a ningún servidor y propone un gasto que confirmas o descartas con un toque — [Olik Split Support](https://oliksplit.app/support)
- Es una app de **reparto de cuentas y gastos compartidos** ("Split Bills & Tabs"): avisa cuando alguien añade un gasto o cuando toca saldar cuentas, y además tiene gastos recurrentes y alertas de presupuesto al 80 % — [Google Play](https://play.google.com/store/apps/details?id=com.olikbobik.fairwise&hl=en); [App Store](https://apps.apple.com/us/app/olik-split-split-bills-tabs/id6760901691); [Support](https://oliksplit.app/support)
- Sin verificar: idioma español, precio, descargas, bancos españoles, y si en iOS tiene algo equivalente (Atajos).

**Cashew (Android + iOS; open source)**
- Su FAQ incluye "Notification (and SMS) Scanning": permite crear una transacción a partir de la notificación o SMS de otra app — [Cashew FAQ](https://cashewapp.web.app/faq.html)
- Un *feature request* en GitHub dice que la función solo va con la app en primer plano y que hay que confirmar a mano; se cerró como "not planned", así que el guardado automático en segundo plano probablemente no exista — [GitHub issue #205](https://github.com/jameskokoska/Cashew/issues/205)
- Una comparativa de terceros la clasifica como manual / importación CSV (contradice en parte la FAQ) — [Moonproduct](https://www.moonproduct.tech/insights/best-expense-tracker-app-india/)

**Expense Tracker: Auto Capture (Android; ai.expensetracker)**
- Convierte en gastos categorizados las alertas de pago de bancos, tarjetas de crédito y débito y apps de wallet; no requiere login bancario, lee solo las apps que el usuario elige y funciona sin conexión — [Google Play (es_US)](https://play.google.com/store/apps/details?id=ai.expensetracker&hl=es_US)
- Sale en búsquedas en español sobre "control de gastos automático notificaciones" — [Google Play](https://play.google.com/store/apps/details?id=ai.expensetracker&hl=es_US)
- Sin verificar: desarrollador, precio, descargas y compatibilidad con bancos españoles o Bizum.

**Otras apps Android de lectura de notificaciones/SMS (cola larga, poco contrastadas)**
- **Exp Tracker** (com.ak.exptracker): lee alertas de débito de los bancos que eliges, permite categorizar desde la propia notificación y guarda los datos en el dispositivo — [Google Play](https://play.google.com/store/apps/details?id=com.ak.exptracker&hl=es_MX)
- **Stuno: Auto Expense Tracker**: registro automático desde notificaciones y funcionamiento offline tras la configuración — [Google Play](https://play.google.com/store/apps/details?id=com.autoexpenseledger.tracker)
- **Monetari**: "Automatic expense tracking, without a bank login"; usa el permiso de *notification listener*; solo Android, porque iOS no deja leer notificaciones — [monetari.app](https://www.monetari.app/)
- **Bucktrack**: "expenses recorded the moment you pay"; el usuario elige qué apps bancarias o wallets puede leer — [bucktrack.app](https://bucktrack.app/)
- **myMoney (Icedtea Labs)**: dice que no necesita lista de bancos soportados y que lee notificaciones en cualquier idioma — [mymoney.icedtealabs.com](https://mymoney.icedtealabs.com/)
- **ChiGon: Expense Tracker** (desarrollador vietnamita, por el package): aparece en las búsquedas de *auto-tracking*; el mecanismo no está verificado — [Google Play](https://play.google.com/store/apps/details?id=com.hdpsolution.quanlychitieu&hl=en_US)
- **GrowCash**: lee SMS (con consentimiento) para identificar avisos de bancos y wallets; dice no subir datos a servidores. Los SMS son poco útiles en España, donde los avisos van sobre todo por push — [Google Play](https://play.google.com/store/apps/details?id=com.record.grow.mdtmac.spend&hl=en_US)
- **Auto Expense Tracker** (proyecto indie) — [gauravkumarit8.github.io](https://gauravkumarit8.github.io/)
- **Chip (México)** detecta movimientos desde notificaciones bancarias compatibles, solo en el plan Premium; **Fini (México)** dice que solo lee el aviso que ya te manda el banco. Las dos están orientadas a México y no he verificado si están en las tiendas españolas — [chipapp.mx](https://chipapp.mx/); [finiapp.mx](https://finiapp.mx/en/)
- Proyectos open source / hobby de lectura de notificaciones (no son competidores comerciales): **MisGastos** (Android, en español, escucha notificaciones del banco y extrae el importe) — [GitHub](https://github.com/rubensr91/MisGastos); **expense-tracker** de eliasss3990 (100 % local) — [GitHub](https://github.com/eliasss3990/expense-tracker)

**Apps grandes que NO leen notificaciones (según lo encontrado)**
- **Money Lover**: la conexión bancaria es una suscripción mensual aparte ("Linked Wallet"); no encontré lectura de notificaciones — [AlternativeTo](https://alternativeto.net/software/money-lover/?p=11)
- **Wallet by BudgetBakers**: sincronización bancaria en planes de pago; no encontré lectura de notificaciones — [AlternativeTo](https://alternativeto.net/software/money-lover/?p=11) (búsqueda poco concluyente)
- **Money Manager (Realbyte) y Monefy**: entrada manual o importación, sin conexión bancaria ni registro automático por SMS — [Moonproduct](https://www.moonproduct.tech/insights/best-expense-tracker-app-india/)
- **Spendee**: fuentes contradictorias. Una dice que conecta bancos y que el SMS es solo entrada manual; otra la pone entre las apps que escanean SMS. Cuéntamo dice que conecta bancos solo en Premium — [Moonproduct](https://www.moonproduct.tech/insights/best-expense-tracker-app-india/); [Cuéntamo](https://cuentamo.com/en/budgeting-apps-without-bank-linking)
- **Axio (antes Walnut)**: lee automáticamente los SMS bancarios, pero está centrada en India (UPI) y vende préstamos — [Moonproduct](https://www.moonproduct.tech/insights/best-expense-tracker-app-india/); [Resourcedock](https://resourcedock.com/finance-loans/best-expense-tracker-apps-for-upi-payments-in-india)
- **1Money**: sin resultados sobre registro automático.
- **Sumant**: web app *mobile-first* con presupuestos y escaneo de tickets, PRO a 19,99 € de pago único; no encontré lectura de notificaciones — [Cuéntamo](https://cuentamo.com/en/budgeting-apps-without-bank-linking)
- **Cashual, Aurio, Margen, Money Pro**: Cuéntamo las lista como usables en España sin login bancario; no encontré que lean notificaciones — [Cuéntamo](https://cuentamo.com/en/budgeting-apps-without-bank-linking)
- **Chipinfy** no es una app de gastos personales: es un sistema balear para pagar la cuenta del restaurante por persona — [Majorca Daily Bulletin](https://www.majorcadailybulletin.com/news/did-you-know/2026/03/06/140715/balearic-startup-creates-smart-way-split-restaurant-bills-everyone-pays-exactly-what-they-ordered.html)

### Inferences
- El competidor más directo en Android para "registro automático por notificación + reparto de gastos" parece ser **Olik Split**. Para "registro automático gratis y en local" son **Bluecoins** y **uRekoin**. Ninguna fuente muestra que alguna de ellas sea española ni que esté optimizada para los formatos de BBVA, CaixaBank o Bizum, y ahí puede estar el hueco de Taimo.
- Las apps líderes por volumen (Money Lover, Wallet, Spendee, Monefy) no compiten de frente en esta promesa: o se apuntan los gastos a mano o la conexión bancaria es de pago.
- Muchas de las apps "Auto Capture" parecen clones genéricos internacionales (a menudo de India o Asia, por el package) sin localización española; su fiabilidad con los bancos españoles es dudosa.
- La lectura de SMS (GrowCash, Axio) tiene poco valor en España, donde los bancos avisan sobre todo por push.

### Gaps
- Descargas, valoraciones y precio en Google Play España de cada app: no pude abrir las fichas, y los resúmenes del buscador no daban esas cifras.
- Compatibilidad confirmada con BBVA, Santander, CaixaBank, ING, Sabadell, Revolut, N26 y Bizum: ninguna fuente lo detalla para ninguna app.
- Búsquedas en Reddit (r/SpainFIRE, r/spain) y Forocoches: no salió ningún hilo relevante.
- No encontré ninguna app indie española de Android que lea notificaciones aparte de proyectos de GitHub.
- Taimo no aparece indexado en el buscador ("Taimo app", "Taimo startup"), así que no he podido verificar sus propias afirmaciones ni compararlo con fuentes.

## 2. Apps de iPhone que usan Atajos (automatización "Transacción"/"Wallet" o disparador de notificaciones) para registrar Apple Pay sin conectar el banco

### Takeaway
En iOS ninguna app puede leer las notificaciones de otra app. La única vía es la automatización de Atajos "Transacción" (iOS 17+, que en iOS 26 pasa a llamarse "Wallet"), que solo capta los pagos con Apple Pay de las tarjetas seleccionadas. Los competidores españoles directos aquí son **Dinerio** (Apple Pay y Google Wallet, de pago, unos 3–4 €/mes) y **Neto** (función automática con Apple Pay solo en PRO: 1,99 €/semana o 49,99 €/año). También hay muchas apps internacionales que se pueden descargar en España (Finny, uRekoin para iOS, Flick, CashJot, Fetch, HeyJerni, ExpensePad, WalletLog, WalletPal). Casi todas cobran por la función automática.

### Cited Findings
- **Mecanismo**: Atajos → Automatización → Transacción (en iOS 26 aparece como "Wallet"), eligiendo tarjetas y "Ejecutar inmediatamente". Pasa a la acción el comercio, el importe y la tarjeta. No importa compras anteriores ni registra reembolsos, y para probarlo hay que hacer un pago real — [Moneko](https://moneko.io/blogs/how-to-automatically-log-apple-pay-transactions-iphone-shortcuts); [CashJot](https://www.cashjot.com/blog/apple-pay-expense-tracking); [WalletPal guide](https://walletpalapp.github.io/apple-pay-expense-tracker-shortcuts.html); [Moneyfetch](https://moneyfetch.app/apple-pay-expense-tracking-shortcut/)
- Hay recetas open source que combinan disparadores de Wallet y de **notificación** en Atajos — [GitHub domstijn](https://github.com/domstijn/apple-pay-offline-expense-logger). (No he verificado si existe de verdad un disparador de "notificación de app" en iOS 26/27 ni qué alcance tiene.)
- Monetari dice que en iPhone no se puede leer notificaciones, así que su registro automático es solo para Android — [monetari.app](https://www.monetari.app/)
- **Dinerio** (española, dinerioapp.es): registra el gasto al pagar con Apple Pay o Google Wallet, también desde el Apple Watch, sin acceso al banco. La app se abre con el importe, el comercio y la categoría ya rellenos y solo hay que confirmar. Tiene además Siri y doble toque. En Android el flujo es una notificación que abre el formulario. Precio con fuentes en conflicto: 14 días gratis y luego 2,99 €/mes o 99,99 € de pago único, frente a 3,99 €/mes o 2,99 €/mes en plan anual — [dinerioapp.es registro automático](https://dinerioapp.es/registro-automatico-gastos/); [App Store](https://apps.apple.com/ar/app/dinerio/id6761762454); [Piggy](https://piggy.com.ar/guias/mejores-apps-controlar-gastos-espana/); [Cuéntamo](https://cuentamo.com/en/budgeting-apps-without-bank-linking)
- **Neto** (española, netoapp.es): el registro automático con Apple Pay es PRO. Se configura en Atajos con "Pago con Cartera → Neto (silencioso)" y el gasto va a la cuenta principal con una categoría deducida del comercio. PRO cuesta 1,99 €/semana o 49,99 €/año; una comparativa da 59,99 €/año en Android. El doble toque y los widgets son gratis — [Neto guía](https://netoapp.es/en/how-to-use-neto/); [Cuéntamo](https://cuentamo.com/en/budgeting-apps-without-bank-linking)
- **Finny: AI Money Tracker** (iOS): "Tap to Track" (Apple Pay) es Pro, a 1,99 $/mes o 17,99 $/año con 3 días de prueba. Su web anuncia un "Notification Log" que convierte los avisos de pago del banco en apuntes sin login bancario. Tiene un post sobre apps de presupuesto en español — [App Store](https://apps.apple.com/pw/app/finny-ai-money-tracker/id6736472735); [getfinny.app](https://getfinny.app/); [Finny blog español](https://getfinny.app/blog/budgeting-apps-in-spanish-2026)
- **uRekoin iOS**: según su web, en App Store desde el 5-nov-2026 y funciona con un atajo (no verificado; contradice la FAQ) — [urekoin.app](https://urekoin.app/)
- Otras apps de destino para la automatización: WalletLog (open source), Flick, CashJot, Fetch/Moneyfetch, HeyJerni, ExpensePad y WalletPal — [GitHub wallet-log](https://github.com/ddiaz-daniel/wallet-log); [HeyJerni](https://www.heyjerni.com/apple-pay-expense-tracker); [ExpensePad App Store](https://apps.apple.com/lb/app/expensepad-spending-tracker/id6504459640); [Moneyfetch](https://moneyfetch.app/apple-pay-expense-tracking-shortcut/)
- **NIVO** (solo iPhone): registra compras desde los SMS del banco, no desde notificaciones; se probó con mensajes de ejemplo — [nivuapp.online](https://www.nivuapp.online/)
- **Finvot** (App Store MX): registra movimientos desde los correos de notificación bancaria y de Apple Pay (es otra vía sin login bancario) — [App Store MX](https://apps.apple.com/mx/app/finvot/id6757373431)

### Inferences
- En iOS la promesa de "cualquier pago con tarjeta" no es posible solo con Atajos: se escapan los pagos con tarjeta física, los online y Bizum. Esa es una limitación estructural para Taimo y para todos sus competidores.
- Dinerio y Neto son los rivales españoles más claros en iOS, pero los dos cobran (al menos por la función automática en el caso de Neto). Un Taimo gratis se diferencia en precio.
- Finny tiene contenido en español y precio bajo, y es un competidor internacional relevante.

### Gaps
- No he podido confirmar el disparador de notificaciones de "iOS 27": ninguna fuente lo documenta.
- Disponibilidad, precio en euros y valoraciones en la App Store de España de Finny, Flick, CashJot, ExpensePad, HeyJerni y Moneyfetch.
- Si alguna de estas apps capta Bizum: ninguna fuente lo menciona (Bizum no pasa por Wallet, así que la automatización no lo vería).

## 3. Búsquedas en español, Reddit, foros y blogs tecnológicos españoles (2025–2026)

### Takeaway
Las comparativas en español de 2026 las escriben sobre todo competidores (Dinerio, Neto, Cuéntamo, Piggy, Finny), y destacan Dinerio y Neto como apps sin conexión bancaria con registro automático vía Apple Pay. Los medios generalistas (Andro4all, Edenred, Top Inversión) siguen centrados en Fintonic y en apps manuales. No encontré ningún hilo de Reddit ni de Forocoches ni artículos de Xataka o Genbeta sobre apps que lean notificaciones del banco, y tampoco ninguna mención de Taimo.

### Cited Findings
- Cuéntamo (comparativa de 2026, revisada en septiembre-octubre de 2026 con fichas públicas) lista como apps usables en España sin login bancario: Cuéntamo, Aurio, Sumant, Neto, Margen, Dinerio, Cashual, Bluecoins, Money Pro, Monefy y Money Manager — [Cuéntamo](https://cuentamo.com/en/budgeting-apps-without-bank-linking); también tiene una lista de 11 alternativas a Fintonic — [Cuéntamo Fintonic alternatives](https://cuentamo.com/en/fintonic-alternatives)
- Comparativas en español de 2026 hechas por competidores: [Dinerio blog](https://dinerioapp.es/blog/mejores-apps-controlar-gastos/), [Neto blog](https://netoapp.es/blog/mejores-apps-control-gastos/), [Piggy](https://piggy.com.ar/guias/mejores-apps-controlar-gastos-espana/) (Piggy registra por WhatsApp o foto de ticket y no se conecta a bancos españoles), [Expense Voice](https://expensevoice.app/blog/mejores-apps-de-finanzas-personales), [Budgetwise](https://www.salazarsdevs.com/es/apps/budgetwise) (manual, sin cuenta)
- Fintonic sigue siendo la referencia de open banking (PSD2) en España según los blogs generalistas — [Andro4all](https://andro4all.com/aplicaciones/apps-control-gastos-finanzas); [Top Inversión](https://topinversion.com/apps-control-gastos/); [Edenred](https://www.edenred.es/blog/mejores-aplicaciones-de-control-de-gastos-personales/)
- Las búsquedas de Taimo ("Taimo app finanzas", "Taimo startup España") no devolvieron resultados relevantes; lo único parecido es "TAIMONE" en la App Store de México, que no tiene relación aparente — [App Store MX](https://apps.apple.com/mx/app/taimone/id6744595988)

### Inferences
- Que el tema no aparezca en Reddit, Forocoches ni Xataka/Genbeta indica que el registro automático sin banco aún es un nicho en España, que hoy se disputan sobre todo apps indie que hacen SEO con comparativas propias.

### Gaps
- No pude abrir los blogs de Dinerio y Neto (bloqueo de red), así que faltan las listas completas de esas comparativas.
- No hay datos de Reddit (r/SpainFIRE, r/spain, r/PersonalFinanceES) ni de Forocoches: las búsquedas no devolvieron hilos.
- No encontré artículos de Xataka, Genbeta, Applesfera ni Computer Hoy de 2025–2026 sobre este tipo de apps.

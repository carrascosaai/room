# Beta de Taimo con 300 personas

Plan para saber en **6 semanas** si Taimo tiene negocio, con cifras y no con impresiones.
Basado en el informe «Negocio de Taimo mundo y España» (diciembre 2026).

---

## 1. Qué queremos saber (y qué cifra decide)

| Pregunta | Cómo se mide | ✅ Buena señal | ❌ Señal de parar o cambiar |
|---|---|---|---|
| ¿La gente vuelve? | De cada 100 que la instalan, cuántos la abren en la semana 4 | **15 o más** (20 = muy buena) | menos de 8 |
| ¿Detecta bien los pagos? | Pagos apuntados solos ÷ pagos que la persona dice que hizo con tarjeta | **9 de cada 10 en Android**, 8 de 10 en iPhone | menos de 7 de 10 |
| ¿Dan el permiso de notificaciones? | Cuántos lo activan tras la explicación | **6 de cada 10** o más | menos de 4 |
| ¿«Paga tu parte» trae gente? | Invitados que marcan su parte · que avisan «ya he pagado» · que instalan Taimo | **70 %** · **50 %** · **10 %** | casi nadie instala |
| ¿Se recomienda sola? | Usuarios nuevos que llegan por cada usuario activo al mes | **0,3** o más | menos de 0,1 |
| ¿Pagarían algo? | En el cuestionario: «¿pagarías 2,99 €/mes por X?» | **5 %** o más dice que sí | — |
| ¿La echarían de menos? | «¿Cómo te sentirías si Taimo desapareciera?» → «muy decepcionado» | **40 %** o más | menos de 20 % |

Todo esto se mide solo en la app (ver apartado 5), salvo las dos últimas, que salen del cuestionario final.

---

## 2. Quiénes (300 personas)

- **Móvil:** unas 210 con **Android** y unas 90 con **iPhone**. Es el 70/30 de España. Del iPhone necesitamos saber sobre todo si funciona lo de iOS 27.
- **Bancos:** que haya al menos **15 personas de cada uno** de estos: BBVA, Santander, CaixaBank/imagin, Sabadell, ING, Openbank, Unicaja, Kutxabank/Abanca, Revolut y N26. Así sabremos con qué bancos falla.
- **Edades:** la mayoría de 20 a 40 años, pero que unas **40 tengan más de 50** (para probar el «Modo sencillo»).
- **Situaciones:** que haya **parejas**, **pisos compartidos** y **grupos de amigos que cenan juntos**. Invitad a grupos enteros: así «Paga tu parte» se prueba de verdad.
- **Restaurantes (opcional pero muy útil):** 3–5 bares donde vais a menudo. Que el camarero diga «¿os dividís la cuenta? Probad esto», con un cartelito con el QR de la página de la beta.

---

## 3. Calendario

| Semana | Qué pasa | Personas |
|---|---|---|
| **0** (preparación) | Ver apartado 7: cuentas, medición, enlaces. Probar vosotros dos todo de principio a fin | 2 |
| **1** | **Ola 1**: amigos cercanos. Arreglamos lo que falle cada día | 30 |
| **2** | **Ola 2**: amigos de amigos, familia, compañeros | +120 = 150 |
| **3** | **Ola 3**: grupos de WhatsApp, redes, bares | +150 = 300 |
| **4–5** | Uso normal. Mensaje de ánimo a mitad. Arreglos semanales | 300 |
| **6** | Cuestionario final y decisión | — |

Ir por olas evita que 300 personas se encuentren el mismo fallo a la vez.

---

## 4. Cómo se apuntan e instalan

1. Les mandáis el enlace de la página de la beta: **`…/taimo/beta`** (en la web de siempre). Ahí explica qué es, qué les pedimos y tiene los botones para apuntarse e instalar.
2. **Android:** prueba cerrada de **Google Play**. Con eso no aparece el bloqueo de «ajuste restringido» y se actualiza sola.
3. **iPhone:** **TestFlight**, la app de Apple para probar apps antes de que salgan. Admite hasta 10.000 personas con un enlace.
4. **Mientras no estén las tiendas:** Android con el APK por WhatsApp (con el aviso del ajuste restringido) e iPhone con la versión web.

---

## 5. Qué mide la app (anónimo y con permiso)

La primera vez que abren Taimo se les pregunta **«¿Nos ayudas a mejorar Taimo?»**. Si dicen que no, no se envía nada, y pueden cambiarlo en Ajustes.

**Qué se envía:** solo el nombre de lo que ha pasado y datos que no identifican a nadie. **Nunca** importes, comercios, nombres, teléfonos ni notas. El identificador es un número al azar de esa instalación.

| Evento | Qué significa |
|---|---|
| `app_open` | Ha abierto la app (como mucho una vez cada 30 min). **Sirve para medir cuántos vuelven** |
| `onboarding_done` | Ha terminado la bienvenida |
| `notif_access` | Si ha dado el permiso de notificaciones (y si le salió el «ajuste restringido») |
| `capture_auto` | Un pago se ha apuntado solo: por dónde (Android, Apple Pay, aviso del banco en iPhone) y **de qué app del banco** |
| `expense_manual` | Ha apuntado un gasto a mano |
| `mesa_created` | Ha creado una mesa de «Paga tu parte» (nº de platos y personas) |
| `mesa_opened` | Un invitado ha abierto la mesa en el navegador |
| `mesa_notify` | Un invitado ha avisado «ya he pagado» (o «en efectivo») |
| `mesa_claim_applied` | A quien pagó le ha llegado el aviso y se ha apuntado |
| `guest_get_app` | Un invitado ha tocado «Consigue Taimo» |
| `pay_opened` / `pay_paid` | Alguien ha abierto un enlace de pago / ha avisado de que pagó |
| `group_created`, `group_joined`, `debt_settled`, `budget_set`… | Uso de grupos y presupuestos |
| `beta_page_opened`, `beta_click` | Visitas a la página de la beta y clics en apuntarse o instalar |

Los invitados que abren una mesa o un enlace de pago **no** dan permiso porque no tienen Taimo. Por eso de ellos **no se guarda nada en su navegador** y solo se cuenta que ha pasado, sin seguirles.

**Dónde se ven las cifras: PostHog** (servidores en la UE, gratis hasta 1 millón de eventos al mes; la beta usará muchos menos). Paneles a crear el primer día:
- **Retención:** de los que hicieron `onboarding_done`, cuántos hacen `app_open` en las semanas 1, 2, 3 y 4.
- **Pagos por banco:** `capture_auto` por `bank`. Si un banco tiene pocos, falla con ese banco.
- **Embudo de «Paga tu parte»:** `mesa_created` → `mesa_opened` → `mesa_notify` → `mesa_claim_applied` → `guest_get_app`.
- **Permiso:** `notif_access` con `granted` sí o no, y cuántos con `sideload`.

Lo que no se puede medir solo (cuántos pagos se escaparon) lo sacamos del botón «Enviar a Taimo» de «¿Funciona?» y de una pregunta del cuestionario.

---

## 6. Mensajes listos para copiar

**Invitación (WhatsApp):**
> ¡Hola! Estamos lanzando **Taimo**, una app gratis que apunta sola tus pagos con tarjeta **sin conectar el banco**, y que en las cenas hace que cada uno pague lo suyo por Bizum en un momento.
> Buscamos 300 personas que la prueben 4 semanas. ¿Te apuntas? 👉 [enlace /taimo/beta]

**Bienvenida (al instalar):**
> ¡Gracias por probar Taimo! 🙌 Dos cosas para empezar:
> 1) Entra en **Automático** y actívalo (2 minutos). Si el interruptor sale en gris, la app te explica cómo desbloquearlo.
> 2) La próxima vez que salgáis a cenar, paga tú y prueba **«Paga tu parte»**.
> Si algo falla: Ajustes → **«Danos tu opinión»**.

**Día 3 (a quien no ha activado lo automático):**
> ¿Qué tal con Taimo? Si aún no has activado que apunte tus pagos solo, es lo mejor de la app: **Automático → Activar**. ¿Te ayudo?

**Mitad (semana 3):**
> ¡Vais genial! Una petición: esta semana usad **«Paga tu parte»** en alguna cena y contadnos qué tal. Y si un pago no se apuntó solo, mandadlo con **«Enviar a Taimo»** (en Automático → ¿Funciona?).

**Final (semana 6):**
> Última cosa y os dejamos en paz 😄: 10 preguntas, 2 minutos 👉 [enlace al cuestionario]. ¡Gracias de verdad!

**Cuestionario final:** las 10 preguntas de `beta-testers.md`, más:
- «¿Pagarías 2,99 €/mes por que Taimo te avisara antes de pasarte de presupuesto y te dijera dónde ahorrar?» (Sí / Quizá / No)
- «¿Le has recomendado Taimo a alguien? ¿A cuántos?»

---

## 7. Lo que tenéis que hacer vosotros (semana 0)

Por orden de importancia:

1. **Google Play** (25 $ una vez): crear la cuenta, mejor a nombre de la empresa o de un correo compartido. Si es una cuenta personal, Google exige 14 días de prueba cerrada con al menos 12 personas antes de publicar para todos. **Esta beta sirve justo para eso.**
2. **PostHog** (gratis): crear cuenta en **eu.posthog.com** y un proyecto «Taimo».
   - En los ajustes del proyecto, activar **«Discard client IP data»**, para no guardar ni la IP.
   - Copiar la **clave del proyecto** (empieza por `phc_`; es pública, no es una contraseña).
   - Guardarla en GitHub: repo → Settings → Secrets and variables → Actions → New secret → nombre **`TAIMO_POSTHOG_KEY`**.
   - O pasármela y la configuro yo.
3. **Expo** (gratis): crear cuenta en **expo.dev**. Con ella preparo la versión para las tiendas (Google Play y TestFlight). Expo guarda las claves de firma, así que no hay que custodiar nada.
4. **Formulario para apuntarse** (Google Forms, gratis) con estas preguntas:
   - nombre;
   - correo (el de Google, para la prueba de Google Play);
   - Android o iPhone;
   - banco principal;
   - edad (rango);
   - si vive en pareja o piso compartido;
   - si quiere invitar a su grupo de amigos.

   Pasadme el enlace y lo pongo en la página de la beta.
5. **Apple Developer** (99 €/año) para TestFlight. Si preferís esperar, los de iPhone pueden probar la web en la primera ola.
6. **Grupo de WhatsApp «Probadores de Taimo»**, en modo comunidad para que solo escribáis vosotros: avisos de versiones nuevas y recordatorios.

Cuando tengáis 1, 2 y 3, en un día dejo la beta lista en Google Play con la medición activada.

---

## 8. Cada semana durante la beta

- **Lunes:** revisar los paneles de PostHog (retención, pagos por banco, embudo de la mesa).
- **Todos los días (5 min):** leer lo que llega por «Danos tu opinión» y «Enviar a Taimo».
- **Viernes:** versión nueva con los arreglos y mensaje al grupo con lo que se ha mejorado. La gente se implica más si ve que se le hace caso.

---

## 9. Decisión (semana 6)

- **Si se cumplen las cifras de la tabla del apartado 1** (sobre todo: 15 de cada 100 siguen al mes y «Paga tu parte» trae gente): publicar para todos, pedir el préstamo de ENISA y hablar con fondos pre-seed **con estos datos**.
- **Si la retención está entre 8 y 15:** mirar qué hacen distinto los que se quedan y reforzar eso. Hacer otra ronda de 4 semanas.
- **Si menos de 8 de cada 100 siguen y casi nadie instala desde una mesa:** parar o cambiar de enfoque. Por ejemplo, centrarse solo en «Paga tu parte» o venderlo a bares o bancos.

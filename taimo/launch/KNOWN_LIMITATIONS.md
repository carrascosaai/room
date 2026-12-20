# Taimo: limitaciones conocidas (versión 1.0)

*20 de diciembre de 2026. Esto se le puede contar a los probadores y a los usuarios tal cual. No se debe anunciar una compatibilidad que no esté probada.*

## Captura automática de pagos

### Android (7.0 o superior)

- **Solo se apunta lo que el banco avisa.** Si tu banco no manda una notificación al pagar, o las tienes desactivadas, Taimo no lo ve.
- **Reconoce los avisos de 101 apps de banco y cartera**, pero solo algunas se han probado con avisos reales:
  - **Probadas con avisos reales de un móvil**: BBVA, Revolut y Santander.
  - **Probadas con textos de ejemplo** escritos a partir de los formatos publicados, no de un móvil: el resto de bancos españoles (CaixaBank, ING, imagin, Openbank, Sabadell, Bankinter…), N26, Google Wallet y los bancos de otros países.
  - **No se puede prometer que funcione con un banco** hasta que un probador lo confirme en la beta.
- **Fabricantes que cierran apps** (Xiaomi, Huawei, Oppo, a veces Samsung) pueden parar el lector. La solución es poner la batería de Taimo en «Sin restricciones».
- **Instalado fuera de Google Play** (APK de prueba), en Android 13 o superior hay que permitir los «ajustes restringidos» antes de activar el acceso a los avisos.
- Si un banco cambia el texto de sus avisos, puede dejar de reconocerse hasta que se actualicen las reglas.

### iPhone

- **Hoy solo Apple Pay.** Se hace con la automatización «Transacción» de Atajos, que el usuario tiene que crear una vez.
- **No se apuntan solos**:
  - pagos con la tarjeta física;
  - compras online con el número de la tarjeta;
  - recibos domiciliados;
  - Bizum.
  
  Esos pagos se pueden apuntar a mano, pegando el aviso del banco o importando el extracto.
- **iOS 27** permite un atajo «al recibir una notificación de [banco]» que cubriría también la tarjeta física. Necesita la app publicada en la App Store o TestFlight.
- **iPad** no está soportado como app propia.
- **Versión mínima de iOS: por confirmar en la primera build.** Los widgets necesitan iOS 17.

### En los dos

- El efectivo se apunta a mano. Lo que sacas del cajero sí se detecta y va al monedero.
- Cuando no está segura, Taimo prefiere **no apuntar** un aviso antes que apuntar algo falso. Puede faltar algún pago con un formato raro.
- La primera vez que pasas dinero a otra cuenta tuya (Revolut, N26…), Taimo pregunta una vez cómo contarlo.

## Funciones

- **Grupos compartidos entre móviles, inicio de sesión y copia en la nube**: **no disponibles hasta que esté el servidor.** Mientras tanto la app los esconde. Los grupos funcionan en un solo móvil, y «Paga tu parte» y los enlaces de pago funcionan sin servidor.
- **«Paga tu parte»**: Taimo **no puede comprobar** que alguien te haya hecho un Bizum o una transferencia. Apunta lo que esa persona **dice** que ha pagado; compruébalo en tu banco.
- **Lectura de tickets**: funciona en el móvil, no en la versión web. Los tickets arrugados o con poca luz pueden leerse mal: revisa el total.
- **Asistente**: responde preguntas típicas sobre tus gastos («¿cuánto gasté en comer fuera?») en 8 idiomas. No es un chat de inteligencia artificial.
- **Tipos de cambio**: se descargan una vez al día. Sin internet se usan los últimos guardados o unos de reserva.
- **Idiomas**: 20, pero solo el español está revisado por una persona nativa.
- **Accesibilidad**: sin revisar a fondo con TalkBack ni VoiceOver.
- **Tabletas, relojes y ordenador**: sin app propia (en el ordenador, la versión web, sin captura).

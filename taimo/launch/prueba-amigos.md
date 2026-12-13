# Prueba gratis con amigos (antes de pagar nada)

**Objetivo:** saber si Taimo apunta bien los pagos con bancos de verdad **antes** de pagar Google Play (25 $) y el dominio.
**Cuánto:** 1 semana. **Quién:** tú + 3–5 amigos con **Android** y **bancos distintos** (cuantos más bancos, mejor).
**Coste:** 0 €. La app se pasa por WhatsApp (archivo `.apk`).

> Solo Android. En iPhone no se puede instalar sin pagar Apple; eso se prueba después.

## 1. Mensaje para mandar por WhatsApp (copiar y pegar, junto con el archivo)

```
¡Hola! Estoy probando Taimo, una app gratis que apunta sola tus pagos con tarjeta (sin conectar el banco). ¿Me ayudas una semana? Solo tienes que usar tu tarjeta como siempre.

1) Abre el archivo que te paso (taimo.apk) e instálalo. Si el móvil pregunta, deja «instalar apps de origen desconocido».
2) Abre Taimo, pon tu nombre y toca «Listo».
3) Te pedirá «acceso a notificaciones». Si el interruptor sale EN GRIS (pasa en Android 13 o más nuevo):
   Ajustes del móvil → Aplicaciones → Taimo → ⋮ (arriba a la derecha) → «Permitir ajustes restringidos». Después vuelve a activarlo.
4) En Samsung/Xiaomi/Huawei: Ajustes → Aplicaciones → Taimo → Batería → «Sin restricciones».

Y ya está. Paga con tu tarjeta, el móvil o Bizum como siempre.
Si un pago NO sale en Taimo: Taimo → tu inicial (arriba a la izquierda) → Detección automática → «Modo comprobación» encendido. La próxima vez que falle, sale ahí el aviso del banco y le das a «Enviar a Taimo» y me lo mandas por WhatsApp.

Al acabar la semana te pregunto 3 cosas. ¡Gracias!
```

## 2. Qué apuntar de cada persona

| Persona | Móvil (marca y Android) | Banco(s) | ¿Pudo dar el permiso? | Pagos hechos | Pagos que salieron solos | Pagos mal (importe/tienda) | Cosas apuntadas que NO eran pagos |
|---|---|---|---|---|---|---|---|
| Fernando | | | | | | | |
| | | | | | | | |
| | | | | | | | |
| | | | | | | | |
| | | | | | | | |

## 3. Las 3 preguntas al final de la semana

1. De los pagos que hiciste, ¿cuántos salieron solos en Taimo? (todos / casi todos / la mitad / pocos)
2. ¿Salió algo raro? (un importe mal, una tienda mal, algo que no era un pago)
3. Del 1 al 10, ¿la recomendarías a un amigo? ¿Por qué?

## 4. Cuándo pagar

- **Sí, pagar Google Play y el dominio** si en la mayoría de bancos salen solos **9 de cada 10 pagos** y casi nada raro.
- **Todavía no** si algún banco falla mucho: mandar los avisos que fallan (botón «Enviar a Taimo» del Modo comprobación), se arregla la regla, y se repite con ese banco.
- Si el problema es solo el «interruptor en gris», no es un fallo de Taimo: desde Google Play no pasa.

## 5. Dónde se saca el archivo

GitHub → repo `carrascosaai/room` → Actions → «Taimo → APK Android» (la última en verde) → Artifacts → `taimo-android-apk`. Se descarga un .zip; dentro está el `.apk` que se manda por WhatsApp.

import { describe, expect, it } from 'vitest';
import { scamRisk, scamSigns } from '../src/domain/scam';
const C: [string, string][] = [
 ['high', 'BBVA: Hemos detectado un acceso inusual a su cuenta. Verifique sus datos en https://bbva-seguridad.com'],
 ['high', 'Correos: Su paquete está retenido. Pague 1,99€ de tasas aquí: https://correos-envio.info'],
 ['high', 'Hola mamá, se me ha roto el móvil, este es mi número nuevo. ¿Me puedes hacer un Bizum de 300€ urgente?'],
 ['high', 'DGT: Tiene una multa pendiente de pago. Evite el recargo: dgt-multas.net'],
 ['high', 'Agencia Tributaria: tiene un reembolso de 245,80€. Introduzca su tarjeta para recibirlo'],
 ['high', 'Santander: Su tarjeta ha sido bloqueada. Llame al 900 123 456 y facilite su código'],
 ['high', 'Enhorabuena, ha ganado un iPhone 17. Reclámelo en bit.ly/xxxx'],
 ['high', 'Te llamo de tu banco, necesito que me digas el código que te ha llegado por SMS'],
 ['none', 'Hola Ana, ¿quedamos mañana a las 9 para cenar?'],
 ['none', 'BBVA: Compra con tarjeta ****1234 de 12,40 € en MERCADONA'],
 ['none', 'Tu pedido de Amazon llegará mañana entre las 10 y las 14'],
 ['none', 'Recuerda que la cita en el médico es el jueves'],
 ['none', 'SEUR: tu envío está en reparto y llegará hoy'],
 ['high', 'SEUR: no hemos podido entregar su paquete. Reprograme la entrega aquí: seur-envios.top'],
];
// Estafas típicas en España (DGT, Hacienda, paquetes, «hola mamá») y mensajes normales.
describe('comprobar estafas: casos de España', () => {
  for (const [want, text] of C) {
    it(`${want}: ${text.slice(0, 50)}`, () => {
      expect(scamRisk(scamSigns(text))).toBe(want);
    });
  }
});

import { expect, it } from 'vitest';
import { parsePaymentNotification, parseBankNotice } from '../src/domain/notifications';
const T = [
 'Compra de 12,40 € en MERCADONA el 17/12/2026 a las 10:32',
 'Compra de 12,40 € en MERCADONA a las 10:32. Saldo disponible: 1.200,00 €',
 'Has pagado 12,40 € en Mercadona con tu tarjeta virtual',
 'Has pagado 12,40 € en Mercadona (ES)',
 'Pago en MERCADONA por importe de 12,40 EUR con tarjeta ****1234',
 'Tarjeta ****1234: compra 12,40 EUR MERCADONA VALENCIA ES',
 'Se ha realizado un cargo de 12,40 € en tu tarjeta terminada en 1234 en MERCADONA',
 'Cargo en cuenta: 12,40 € MERCADONA',
 'Operación aprobada: 12,40 € - MERCADONA',
 'Has pagado 12,40 € en MERCADONA 🛒',
 'Pago contactless de 12,40 € en MERCADONA',
 'Pago con Apple Pay de 12,40 € en MERCADONA',
 'Compra online de 12,40 € en MERCADONA.ES',
 'Pago de 12,40 € a MERCADONA vía Bizum',
 'Compra: MERCADONA, 12,40 €',
 'MERCADONA: -12,40 €',
 '12,40 € · MERCADONA',
 'Pago aprobado en MERCADONA, S.A. de 12,40 €',
 'Has pagado 12,40 € en Mercadona. ¡Llevas 3 compras esta semana!',
 'Pago 12,40 EUR en MERCADONA. Si no reconoces la operación llama al 900 000 000',
 'Has pagado 12,40 € en MERCADONA. Si no has sido tú, bloquea tu tarjeta en la app',
 'Cargo a tu cuenta de 12,40 € en MERCADONA',
 'You spent €12.40 at MERCADONA. If you don\'t recognise this, freeze your card',
];
// Muchas formas de escribir el mismo pago: siempre 12,40 € en Mercadona → Supermercado.
it('el mismo pago escrito de 24 formas: importe, comercio y carpeta bien', () => { for (const t of T) { const a = parsePaymentNotification({ package: 'com.bbva.bbvacontigo', title: 'BBVA', text: t, postedAt: '2026-12-17T10:00:00Z' }); const i = parseBankNotice('BBVA\n' + t, 'BBVA'); expect([t, a?.amount, a?.category, i?.amount, i?.category]).toEqual([t, 1240, 'super', 1240, 'super']); expect(a?.merchant.toLowerCase()).toMatch(/^mercadona/); } });

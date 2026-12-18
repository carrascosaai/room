import { expect, it } from 'vitest';
// SMS: los de amigos que hablan de pagar no son tus gastos; los del banco (con los números de la tarjeta), sí.
import { parsePaymentNotification } from '../src/domain/notifications';
const S = (title: string, text: string) => parsePaymentNotification({ package: 'com.google.android.apps.messaging', title, text, postedAt: '2026-12-17T10:00:00Z' })?.amount ?? null;
const C: [string, string, number | null][] = [
    ['Ana', 'He pagado 30 € de la cena con la tarjeta', null],
    ['Ana', 'Ya he pagado la compra con tarjeta, 45,20 €', null],
    ['Mamá', 'Te he pagado con tarjeta 20 €', null],
    ['+34 600 111 222', 'Pagado 12 € con la tarjeta del super', null],
    ['Santander', 'Santander: Compra con tarjeta ****1234 por 12,40 EUR en MERCADONA', 1240],
    ['BBVA', 'Pago con tarjeta *1234 de 12,40 EUR en MERCADONA', 1240],
    ['Unicaja', 'Compra con su tarjeta terminada en 1234 de 12,40 EUR en MERCADONA', 1240],
    ['CaixaBank', 'Compra 12,40 EUR tarj. 1234 MERCADONA', 1240],
    ['217171', 'Ha realizado un pago con tarjeta 4567 por importe de 12,40 EUR en MERCADONA', 1240],
];
it.each(C)('%s: %s', (t, x, want) => expect(S(t, x)).toBe(want));

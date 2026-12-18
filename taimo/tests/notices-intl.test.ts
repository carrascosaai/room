import { expect, it } from 'vitest';
// Avisos en inglés, alemán, francés, italiano y portugués (Revolut, N26, Wise en otro idioma).
import { parseBankNotice, parsePaymentNotification } from '../src/domain/notifications';
const P = (pkg: string, title: string, text: string) => parsePaymentNotification({ package: pkg, title, text, postedAt: '2026-12-17T10:00:00Z' });
const C: [string, string, string, number | null][] = [
 ['com.revolut.revolut','Revolut','You spent €12.40 at Mercadona',1240],
 ['com.revolut.revolut','Mercadona','€12.40 · Card payment',1240],
 ['com.revolut.revolut','Revolut','Paid €12.40 at MERCADONA',1240],
 ['com.revolut.revolut','Revolut','💳 €12.40 at Mercadona',1240],
 ['com.revolut.revolut','Revolut','You received €20.00 from Ana',null],
 ['com.revolut.revolut','Revolut','Your €12.40 payment at Uber was declined',null],
 ['com.revolut.revolut','Revolut','Get 3 months of Premium for free',null],
 ['com.revolut.revolut','Revolut','Earn 3.25% AER on your savings',null],
 ['com.revolut.revolut','Revolut','You exchanged €100.00 to $108.20',null],
 ['com.revolut.revolut','Revolut','Refund of €12.40 from Amazon',null],
 ['com.revolut.revolut','Revolut','Your card ending 1234 was charged €9.99 by Netflix',999],
 ['de.number26.android','N26','Kartenzahlung: 12,40 € bei REWE',1240],
 ['de.number26.android','N26','Du hast 12,40 € bei REWE bezahlt',1240],
 ['de.number26.android','N26','Gutschrift: 50,00 € von Max',null],
 ['com.revolut.revolut','Revolut','Paiement de 12,40 € chez Carrefour',1240],
 ['com.revolut.revolut','Revolut','Pagamento di 12,40 € presso Esselunga',1240],
 ['com.revolut.revolut','Revolut','Pagamento de 12,40 € em Continente',1240],
 ['com.revolut.revolut','Revolut','Compraste 12,40 € en Mercadona',1240],
 ['com.transferwise.android','Wise','You spent 12.40 EUR at MERCADONA',1240],
 ['com.transferwise.android','Wise','You received 100 EUR',null],
 ['com.bbva.bbvacontigo','BBVA','Pago con tarjeta: -12,40 € MERCADONA',1240],
 ['com.revolut.revolut','Revolut','Invite friends and earn €50',null],
 ['com.revolut.revolut','Revolut','Your Revolut Premium plan renews on 1 Jan (€7.99)',null],
 ['com.revolut.revolut','Revolut','Spent €320 this week, 20% more than usual',null],
 ['com.revolut.revolut','Revolut','Has gastado 320 € esta semana',null],
 ['com.bbva.bbvacontigo','BBVA','Llevas gastado 410,00 € este mes',null],
];
it.each(C)('%s · %s · %s', (pkg, t, x, want) => {
  expect(P(pkg, t, x)?.amount ?? null).toBe(want);
  expect(parseBankNotice(`${t}\n${x}`, t)?.amount ?? null).toBe(want);
});

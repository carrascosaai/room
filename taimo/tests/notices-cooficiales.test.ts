import { expect, it } from 'vitest';
// Avisos en catalán, gallego y euskera (CaixaBank, ABANCA, Kutxabank).
import { parseBankNotice, parsePaymentNotification } from '../src/domain/notifications';
const P = (pkg: string, t: string, x: string) => parsePaymentNotification({ package: pkg, title: t, text: x, postedAt: '2026-12-17T10:00:00Z' })?.amount ?? null;
const C: [string, string, string, number | null][] = [
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Pagament de 12,40 € a MERCADONA amb la targeta ··1234',1240],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Compra amb targeta de 12,40 € a MERCADONA',1240],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Has pagat 12,40 € a MERCADONA',1240],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Has rebut 50,00 € de Joan',null],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Aconsegueix 20 € de regal amb la nova targeta',null],
 ['com.abanca.bancamovil','ABANCA','Pagaches 12,40 € en GADIS coa túa tarxeta',1240],
 ['com.abanca.bancamovil','ABANCA','Compra con tarxeta de 12,40 € en GADIS',1240],
 ['com.kutxabank.android','Kutxabank','12,40 € ordaindu dituzu EROSKI-n',1240],
 ['com.kutxabank.android','Kutxabank','Erosketa txartelarekin: 12,40 € EROSKI',1240],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank',"T'han pagat 20,00 € per Bizum",null],
];
const M = (pkg: string, t: string, x: string) => parsePaymentNotification({ package: pkg, title: t, text: x, postedAt: '2026-12-17T10:00:00Z' })?.merchant;
it.each(C)('%s · %s · %s', (pkg, t, x, want) => {
  expect(P(pkg, t, x)).toBe(want);
  expect(parseBankNotice(`${t}\n${x}`, t)?.amount ?? null).toBe(want);
  if (want) expect(M(pkg, t, x)).toMatch(/MERCADONA|GADIS|EROSKI/);
});

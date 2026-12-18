import { expect, it } from 'vitest';
import { parseBankNotice, parsePaymentNotification } from '../src/domain/notifications';
const P = (pkg: string, title: string, text: string) => parsePaymentNotification({ package: pkg, title, text, postedAt: '2026-12-17T10:00:00Z' });
const C: [string, string, string, number, string][] = [
 ['com.bbva.bbvacontigo','BBVA','Pago con tarjeta de 23,45 € en SUPERMERCADOS DEZA SL CORDOBA ES',2345,'super'],
 ['com.bbva.bbvacontigo','BBVA','Compra en MERCADONA, S.A. 4567 por 41,20 €',4120,'super'],
 ['es.bancosantander.apps','Santander','Compra de 12,99 € en AMZN Mktp ES*2K3J4',1299,'compras'],
 ['es.bancosantander.apps','Santander','Compra de 3,60 € en CAFETERIA LA ESQUINA',360,'comer'],
 ['es.bancosantander.apps','Santander','Compra de 15,00 € en GASOLINERA REPSOL 1234',1500,'transporte'],
 ['es.bancosantander.apps','Santander','Compra de 60,00 € en BP OIL ESPANA',6000,'transporte'],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Compra de 8,40 EUR en PANADERIA HNOS GARCIA',840,'comer'],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Compra de 22,00 EUR en FARMACIA LDO PEREZ',2200,'salud'],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Compra de 35,00 EUR en DECATHLON CORDOBA',3500,'deporte'],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Compra de 49,95 EUR en ZARA HOME',4995,'casa'],
 ['es.lacaixa.mobile.android.newwapicon','CaixaBank','Compra de 29,95 EUR en ZARA',2995,'compras'],
 ['com.revolut.revolut','Revolut','Has pagado 11,90 € en Uber Eats',1190,'comer'],
 ['com.revolut.revolut','Revolut','Has pagado 7,30 € en Uber',730,'transporte'],
 ['com.revolut.revolut','Revolut','Has pagado 2,40 € en EMT Madrid',240,'transporte'],
 ['com.revolut.revolut','Revolut','Has pagado 9,99 € en Spotify',999,'suscripciones'],
 ['com.revolut.revolut','Revolut','Has pagado 4,50 € en Glovo',450,'comer'],
 ['com.revolut.revolut','Revolut','Has pagado 18,00 € en Cines Yelmo',1800,'ocio'],
 ['com.revolut.revolut','Revolut','Has pagado 32,00 € en Peluquería Ana',3200,'compras'],
 ['com.revolut.revolut','Revolut','Has pagado 55,00 € en Clínica Dental Sonrisa',5500,'salud'],
 ['com.revolut.revolut','Revolut','Has pagado 6,00 € en Lotería Nacional Admón 5',600,'ocio'],
 ['com.revolut.revolut','Revolut','Has pagado 3,20 € en Pastelería La Mallorquina',320,'comer'],
 ['com.revolut.revolut','Revolut','Has pagado 13,50 € en Bar Media Luna',1350,'comer'],
 ['com.revolut.revolut','Revolut','Has pagado 14,95 € en Mediamarkt',1495,'compras'],
 ['com.revolut.revolut','Revolut','Has pagado 19,00 € en Gimnasio Dia a Dia',1900,'deporte'],
 ['com.revolut.revolut','Revolut','Has pagado 2,10 € en Estanco nº 3',210,'compras'],
 ['com.revolut.revolut','Revolut','Has pagado 44,00 € en Leroy Merlin',4400,'casa'],
 ['com.revolut.revolut','Revolut','Has pagado 9,00 € en Parking Saba',900,'transporte'],
 ['com.revolut.revolut','Revolut','Has pagado 120,00 € en Iberia',12000,'transporte'],
 ['com.revolut.revolut','Revolut','Has pagado 23,00 € en Carnicería Paco',2300,'super'],
 ['com.revolut.revolut','Revolut','Has pagado 5,80 € en Frutería Mari',580,'super'],
 ['com.revolut.revolut','Revolut','Has pagado 7,00 € en Kiosko Media',700,'compras'],
 ['com.revolut.revolut','Revolut','Has pagado 3,00 € en Dia',300,'super'],
 ['com.revolut.revolut','Revolut','Has pagado 3,00 € en Diario El País',300,'suscripciones'],
];
// Avisos reales de bancos españoles: importe, comercio y carpeta.
it('cada pago va a su carpeta (bancos españoles, Android e iPhone)', () => {
  let bad = 0;
  for (const [pkg, title, text, amt, cat] of C) {
    const a = P(pkg, title, text);
    const i = parseBankNotice(`${title}\n${text}`, title);
    for (const [k, r] of [['and', a], ['ios', i]] as const) {
      if (!r || r.amount !== amt || r.category !== cat) { bad++; console.log(`${k} ${r?.amount} ${r?.merchant} ${r?.category} (quiero ${cat}) | ${text}`); }
    }
  }
  expect(bad).toBe(0);
});

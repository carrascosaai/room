import { expect, it } from 'vitest';
import { categorize } from '../src/domain/categorize';
const C: [string, string][] = [
 ['CAFETERIA LA ESQUINA','comer'],['COMIDAS CASERAS PACO','comer'],['MERCADONA L HOSPITALET','super'],['BURGER KING AEROPUERTO MAD','comer'],
 ['Amelia','otros'],['INFORMACION Y TURISMO','otros'],['COBRADOR DEL FRAC','otros'],['TRANSPORTES GARCIA','transporte'],
 ['SUPERDRY','compras'],['RENTACAR MALAGA','transporte'],['GENERALITAT DE CATALUNYA','otros'],['HOSPITAL QUIRONSALUD','salud'],
 ['HM HOSPITALES','salud'],['COCINAS SANTOS','casa'],['BILLAR CLUB','ocio'],['LAVADORAS PEPE','casa'],['RESTAURANTE DANTESCO','comer'],
 ['AMZN Mktp ES','compras'],['AMAZON PRIME','suscripciones'],['UBER EATS','comer'],['UBER BV','transporte'],['ZARA HOME','casa'],['ZARA','compras'],
 ['CAFETERIA HOSPITAL REINA SOFIA','comer'],['PARKING HOSPITAL','transporte'],['FARMACIA AEROPUERTO','salud'],
 ['SUPERMERCADOS DEZA','super'],['SUPERSOL','super'],['SUPERCOR','super'],['HIPERCOR','super'],['DIA','super'],['DIARIO DE CORDOBA','otros'],
 ['BAR BARCELONA','comer'],['MEDIA MARKT','compras'],['MEDIAMARKT','compras'],['ELCORTEINGLES','compras'],['EL CORTE INGLES','compras'],
 ['LEROY MERLIN','casa'],['IKEA','casa'],['PRIMARK','compras'],['DECATHLON','deporte'],['NETFLIX.COM','suscripciones'],
 ['GLOVO','comer'],['JUST EAT','comer'],['TELEPIZZA','comer'],['MCDONALDS','comer'],['RENFE VIAJEROS','transporte'],['CABIFY','transporte'],
 ['ENDESA ENERGIA','casa'],['IBERDROLA','casa'],['MOVISTAR','casa'],['VODAFONE','casa'],['MAPFRE','casa'],['CORREOS','compras'],
 ['ESTANCO 5','compras'],['PELUQUERIA DAMAS ANA','compras'],['PANADERIA','comer'],['PASTELERIA','comer'],['CARNICERIA','super'],
 ['GIMNASIO','deporte'],['CLINICA DENTAL','salud'],['OPTICA','salud'],['LIBRERIA','estudios'],['ACADEMIA DE INGLES','estudios'],
 ['AUTOESCUELA','transporte'],['CINE','ocio'],['TEATRO','ocio'],['HOTEL','ocio'],['FERRETERIA','casa'],['FLORISTERIA','compras'],
 ['VETERINARIO','salud'],['TIENDA DE ANIMALES','compras'],['KIWOKO','compras'],['TIENDANIMAL','compras'],['GASOLINERA','transporte'],
 ['BP OIL','transporte'],['SHELL','transporte'],['MASTERCARD','otros'],['MASTER EN MARKETING','estudios'],['ESQUI BAQUEIRA','deporte'],
 ['APPLE.COM/BILL','suscripciones'],['GOOGLE *YouTubePremium','suscripciones'],['SPOTIFY','suscripciones'],['DISNEY PLUS','suscripciones'],
 ['LOTERIAS Y APUESTAS','ocio'],['ONCE','ocio'],['FARMACIA','salud'],['PARAFARMACIA','salud'],['DROGUERIA','casa'],
 ['FRUTERIA','super'],['PESCADERIA','super'],['CHURRERIA','comer'],['HELADERIA','comer'],['KEBAB','comer'],['PIZZERIA','comer'],
 ['ALCAMPO','super'],['LIDL','super'],['ALDI','super'],['CARREFOUR EXPRESS','super'],['EROSKI','super'],['CONSUM','super'],['COVIRAN','super'],
 ['SPAR','super'],['BM SUPERMERCADOS','super'],['AHORRAMAS','super'],['GADIS','super'],['FROIZ','super'],['BONPREU','super'],['CONDIS','super'],
 ['MAS Y MAS','super'],['HIPERDINO','super'],['SUPERDINO','super'],['MERCADONA','super'],['COSTCO','super'],['MAKRO','super'],
];
// Choques de nombres: la marca va primero y una palabra no vale si está metida en otra
// («comidas» ≠ Midas, «Amelia» ≠ Meliá, «esquina» ≠ esquí, «L'Hospitalet» ≠ hospital).
it('comercios de España en su carpeta, sin choques de nombres', () => { let bad=0; for (const [m, c] of C) { const g = categorize(m); if (g !== c) { bad++; console.log('MAL', m, '→', g, '(quiero', c+')'); } } expect(bad).toBe(0); });

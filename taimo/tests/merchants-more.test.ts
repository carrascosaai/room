import { describe, expect, it } from 'vitest';
import { categorize } from '../src/domain/categorize';

// Más comercios de España (diciembre 2026) y nombres con apóstrofo.
describe('más comercios de España', () => {
  const cases: [string, string][] = [
    ["Papa John's", 'comer'], ["Carl's Jr.", 'comer'], ["Tony Roma's", 'comer'], ["Ben & Jerry's", 'comer'],
    ["Levi's", 'compras'], ["Women's Secret", 'compras'], ['Marks & Spencer', 'compras'],
    ['Mercado de San Miguel', 'comer'], ['TGI Fridays', 'comer'], ['Krispy Kreme', 'comer'],
    ['Zunder', 'transporte'], ['Ionity', 'transporte'], ['Easypark', 'transporte'], ['Ferry Baleares', 'transporte'],
    ['Civitatis', 'ocio'], ['Euromillones', 'ocio'], ['Zoo de Madrid', 'ocio'],
    ['Claude.ai', 'suscripciones'], ['Headspace', 'suscripciones'],
    ['Dentix', 'salud'], ['Clinica Baviera', 'salud'], ['Naturhouse', 'salud'],
    ['Vaughan', 'estudios'], ['Ironhack', 'estudios'], ['Superprof', 'estudios'],
    ['Cecotec', 'casa'], ['Lycamobile', 'casa'], ['Fibra Optica', 'casa'], ['Plantas Vivero', 'casa'],
    ['Back Market', 'compras'], ['Pepco', 'compras'], ['Smyths Toys', 'compras'],
    ['Escuela de Surf', 'deporte'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));

  // Palabras sueltas que NO deben mover nada: nombres de bar, calles, apellidos.
  const untouched: [string, string][] = [
    ['Casa Paco', 'otros'], ['Bazar Chino Hong', 'compras'], ['El Corte Inglés', 'compras'],
    ['Corte Ingles Castellana', 'otros'], ['Mutua Madrileña', 'casa'], ['Correos Express', 'compras'],
  ];
  for (const [m, cat] of untouched) it(`${m} sigue en ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Así salen muchos comercios en el aviso de la tarjeta: abreviados y con prefijos de TPV.
describe('nombres abreviados del extracto', () => {
  const cases: [string, string][] = [
    ['REST. CASA PEPE', 'comer'], ['CAFET. LUNA', 'comer'], ['CERVEC. EL GRIFO', 'comer'], ['PANAD. LA ESPIGA', 'comer'],
    ['FRUT. MARI', 'super'], ['CARNIC. JOSE', 'super'], ['ALIM. HERMANOS', 'super'],
    ['PELUQ. ANA', 'compras'], ['FERRET. LOPEZ', 'casa'], ['SEUR', 'compras'], ['HBOMAX', 'suscripciones'],
    ['SUMUP *BAR PACO', 'comer'], ['UBER *EATS', 'comer'], ['UBER *TRIP', 'transporte'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

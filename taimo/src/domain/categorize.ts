import { CHAINS_ES } from './merchants-es';
import type { CategoryId } from './types';

/** "  MERCADONA, S.A.  " -> "mercadona s a" */
export function normalizeMerchant(merchant: string): string {
  return merchant
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * Clave para recordar un comercio: sin números de tienda, ciudad con código, etc.
 * «MERCADONA 4521» y «MERCADONA 0890» → «mercadona». Si solo hay números, se deja igual.
 */
export function merchantKey(merchant: string): string {
  const key = normalizeMerchant(merchant);
  const words = key.split(' ').filter((w) => w && !/\d/.test(w));
  return words.length ? words.join(' ') : key;
}

// Palabras clave de comercios habituales en España y en el mundo, y palabras
// genéricas («cena», «dinner», «Miete»…) en varios idiomas. El orden importa: gana la
// primera regla que coincide (p. ej. "amazon prime" antes que "amazon").
const RULES: [CategoryId, string[]][] = [
  ['suscripciones', ['netflix', 'spotify', 'hbo', 'max com', 'disney', 'amazon prime', 'prime video', 'apple com bill', 'icloud', 'youtube premium', 'dazn', 'movistar plus', 'filmin', 'chatgpt', 'openai', 'subscription', 'suscripcion', 'abonnement', 'apple music', 'game pass', 'playstation plus', 'ps plus', 'microsoft 365', 'office 365', 'adobe', 'dropbox', 'google one', 'crunchyroll', 'paramount', 'peacock', 'hulu', 'audible', 'kindle unlimited', 'patreon', 'twitch', 'deezer', 'tidal', 'canva', 'notion']],
  ['super', ['mercadona', 'carrefour', 'lidl', 'aldi', 'dia ', 'supermercado', 'eroski', 'alcampo', 'hipercor', 'consum', 'bonpreu', 'condis', 'caprabo', 'ahorramas', 'gadis', 'froiz', 'masymas', 'spar', 'hiper', 'coviran', 'supersol', 'hiperdino', 'lupa', 'family cash', 'cash fresh', 'bonarea', 'bon area', 'el arbol', 'plusfresc', 'ametller', 'veritas', 'sorli', 'keisy', 'supeco', 'unide', 'tu super', 'sabeco', 'super ', 'superm', 'hipermercado', 'ultramarinos', 'frutas', 'verduras', 'pescaderia', 'charcuteria', 'herboristeria', 'alimentos', 'aliment', 'bm supermercados', 'simply', 'supermarket', 'grocery', 'groceries', 'supermarche', 'supermarkt', 'supermercato', 'alimentacion', 'fruteria', 'carniceria', 'tesco', 'sainsbury', 'asda', 'morrisons', 'waitrose', 'walmart', 'costco', 'kroger', 'whole foods', 'trader joe', 'safeway', 'publix', 'rewe', 'edeka', 'penny', 'netto', 'kaufland', 'auchan', 'leclerc', 'intermarche', 'monoprix', 'franprix', 'esselunga', 'conad', 'pingo doce', 'continente', 'albert heijn', 'jumbo', 'ica', 'rema', 'k market', 's market', 'prisma', 'biedronka', 'zabka', 'lewiatan', 'billa', 'migros', 'denner', '7 eleven', 'seven eleven', 'family mart', 'familymart', 'lawson', 'oxxo', 'soriana', 'chedraui', 'pao de acucar', 'dmart', 'big bazaar', 'tesco lotus', 'пятерочка', 'магнит', 'перекресток', 'сильпо', 'атб', 'novus', 'セブンイレブン', 'ファミリーマート', 'ローソン']],
  ['comer', ['mcdonald', 'burger king', 'telepizza', 'domino', 'kfc', 'glovo', 'just eat', 'uber eats', 'restaurante', 'restaurant', 'bar ', 'cafe', 'cafeteria', 'starbucks', 'taberna', 'pizzeria', 'kebab', 'sushi', 'foster', 'goiko', 'vips', '100 montaditos', 'tgb', 'five guys', 'rodilla', 'panaderia', 'pasteleria', 'cena', 'comida', 'almuerzo', 'desayuno', 'merienda', 'tapas', 'menu', 'dinner', 'lunch', 'breakfast', 'brunch', 'coffee', 'kaffee', 'caffe', 'diner', 'bistro', 'brasserie', 'trattoria', 'osteria', 'ristorante', 'pizza', 'burger', 'ramen', 'noodle', 'deliveroo', 'doordash', 'grubhub', 'wolt', 'foodpanda', 'swiggy', 'zomato', 'rappi', 'ifood', 'lieferando', 'thuisbezorgd', 'chipotle', 'subway', 'taco bell', 'wendy', 'pret', 'costa coffee', 'tim hortons', 'dunkin', 'ichiran', 'yoshinoya', 'matsuya', 'sukiya', 'restoran', 'ресторан', 'кафе', 'кофе', 'ラーメン', 'カフェ', '레스토랑', '카페']],
  ['transporte', ['transport', 'renfe', 'metro', 'emt', 'tmb', 'cabify', 'uber', 'bolt', 'freenow', 'free now', 'repsol', 'cepsa', 'moeve', 'galp', 'shell', 'bp ', 'gasolinera', 'parking', 'aparcamiento', 'ouigo', 'iryo', 'alsa', 'vueling', 'ryanair', 'iberia', 'blablacar', 'bicing', 'autopista', 'taxi', 'bus', 'train', 'tren', 'gasolina', 'gas station', 'fuel', 'petrol', 'tankstelle', 'essence', 'carburant', 'benzina', 'combustivel', 'lyft', 'grab', 'didi', 'ola cabs', 'sncf', 'deutsche bahn', 'db bahn', 'trenitalia', 'italo', 'flixbus', 'suica', 'pasmo', 'oyster', 'tfl', 'mta', 'peaje', 'toll', 'easyjet', 'lufthansa', 'air france', 'klm', 'wizz', 'emirates', 'такси', 'метро']],
  ['deporte', ['decathlon', 'gimnasio', 'gym', 'basic fit', 'altafit', 'mcfit', 'anytime fitness', 'synergym', 'go fit', 'padel', 'playtomic', 'sprinter', 'forum sport', 'nike', 'adidas', 'fitness', 'yoga', 'pilates', 'crossfit', 'sport', 'gimnas']],
  ['ocio', ['cine', 'cinesa', 'yelmo', 'kinepolis', 'ticketmaster', 'entradas', 'eventbrite', 'fever', 'steam', 'playstation', 'nintendo', 'xbox', 'teatro', 'museo', 'concierto', 'discoteca', 'bowling', 'real madrid', 'fc barcelona', 'atletico', 'laliga', 'estadio', 'cinema', 'movie', 'kino', 'concert', 'tickets', 'museum', 'theater', 'theatre', 'escape room', 'karaoke', 'кино']],
  ['estudios', ['libreria', 'casa del libro', 'udemy', 'coursera', 'domestika', 'universidad', 'academia', 'matricula', 'fnac', 'papeleria', 'copisteria', 'course', 'curso', 'school', 'escuela', 'colegio', 'university', 'books', 'libros', 'book', 'duolingo', 'babbel']],
  ['salud', ['farmacia', 'clinica', 'dentista', 'hospital', 'optica', 'fisioterapia', 'sanitas', 'adeslas', 'dkv', 'pharmacy', 'apotheke', 'pharmacie', 'apotek', 'apteka', 'lekarna', 'doctor', 'medico', 'dentist', 'clinic', 'cvs', 'walgreens', 'boots', 'аптека', '薬局']],
  ['casa', ['ikea', 'leroy merlin', 'bricomart', 'iberdrola', 'endesa', 'naturgy', 'holaluz', 'movistar', 'vodafone', 'orange', 'digi', 'masmovil', 'lowi', 'simyo', 'pepephone', 'canal de isabel', 'aguas', 'alquiler', 'comunidad', 'rent', 'renta', 'miete', 'loyer', 'affitto', 'aluguel', 'huur', 'hyra', 'electricity', 'luz', 'agua', 'water', 'internet', 'wifi', 'home depot', 'lowes', 'b q', 'obi', 'bauhaus', 'hornbach', 'castorama', 'brico', 'аренда']],
  ['compras', ['zara', 'primark', 'pull bear', 'bershka', 'stradivarius', 'mango', 'h m', 'el corte ingles', 'amazon', 'aliexpress', 'shein', 'mediamarkt', 'pccomponentes', 'apple store', 'sephora', 'druni', 'primor', 'shop', 'store', 'tienda', 'mall', 'uniqlo', 'target', 'best buy', 'ebay', 'etsy', 'zalando', 'otto', 'temu', 'h&m', 'muji', 'daiso', 'don quijote', 'ozon', 'wildberries', 'rakuten', 'mercadolibre', 'mercado libre', 'flipkart', 'myntra']],
];

// Las palabras clave pasan por la misma normalización que el comercio (tildes, katakana…).
// Primero las marcas de España (más concretas), después las palabras genéricas.
let normalized: [CategoryId, string[]][] | null = null;
/**
 * Palabras que solo valen enteras: como principio de otra palabra significan otra
 * cosa («superior», «esquina», «rentacar», «Mastercard», «cocinas», «caseras»,
 * «dinero», «billar», «próximo», «lavadoras», «Generalitat», «L'Hospitalet»).
 */
const WHOLE_WORD = new Set(['super', 'esqui', 'renta', 'master', 'cocina', 'caser', 'diner', 'billa', 'proxim', 'unide', 'lavado', 'generali', 'hospital', 'apple']);
const normalizedRules = () => (normalized ??= [...CHAINS_ES, ...RULES].map(([cat, words]) => [cat, words.map(normalizeMerchant).filter(Boolean)]));

/**
 * Devuelve la categoría más probable para un comercio. Primero mira lo que el
 * usuario ya corrigió antes (`learned`), después las reglas por palabra clave.
 */
export function categorize(
  merchant: string,
  learned: Record<string, CategoryId> = {},
): CategoryId {
  const key = normalizeMerchant(merchant);
  if (!key) return 'otros';
  if (learned[key]) return learned[key];
  const short = merchantKey(merchant);
  if (learned[short]) return learned[short];
  // «BAR PACO VALENCIA» cuando ya sabías que «BAR PACO» es Comer: vale el nombre más largo que lo empieza.
  let prefix = '';
  for (const k in learned) {
    if (k.length >= 5 && k.length > prefix.length && short.startsWith(`${k} `)) prefix = k;
  }
  if (prefix) return learned[prefix];
  // Espacios alrededor para que palabras cortas ("bar ", "dia ") no coincidan
  // dentro de otras ("barcelona", "diario"). Las largas valen también al principio
  // de una palabra («SUPERMERCADOSDEZA», «MERCADONAVALENCIA»), pero nunca en medio:
  // «comidas» no es el taller Midas, ni «Amelia» el hotel Meliá, ni «esquina» el esquí.
  // Gana la palabra que sale antes en el nombre (la marca suele ir primero:
  // «MERCADONA L'HOSPITALET», «BURGER KING AEROPUERTO»); a igualdad, la más larga
  // («uber eats» antes que «uber») y después el orden de las reglas.
  // «Apple Pay» a secas es la forma de pago, no un comercio.
  if (/^(?:apple|google|samsung) (?:pay|wallet)$/.test(key)) return 'otros';
  // «APPLE PAY MERCADONA»: la forma de pago delante no dice nada del comercio.
  const shop = key.replace(/^(?:apple|google|samsung) pay\s+(?=\S)/, '');
  const padded = ` ${shop} `;
  const starts = ` ${shop}`;
  let best: { cat: CategoryId; pos: number; len: number } | null = null;
  for (const [cat, keywords] of normalizedRules()) {
    for (const k of keywords) {
      let pos = padded.indexOf(` ${k} `);
      if (pos < 0 && k.length > 4 && !WHOLE_WORD.has(k)) pos = starts.indexOf(` ${k}`);
      if (pos < 0) continue;
      if (!best || pos < best.pos || (pos === best.pos && k.length > best.len)) best = { cat, pos, len: k.length };
    }
  }
  if (best) return best.cat;
  return 'otros';
}

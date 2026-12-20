import { CHAINS_ES } from './merchants-es';
import type { CategoryId } from './types';

/** "  MERCADONA, S.A.  " -> "mercadona s a" */
export function normalizeMerchant(merchant: string): string {
  return merchant
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    // «MOVISTAR+», «DISNEY+», «CANAL+»: el «+» de la marca se lee «plus».
    .replace(/(\p{L})\+(?=$|[^\p{L}\p{N}])/gu, '$1 plus')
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
 * «dinero», «billar», «próximo», «lavadoras», «Generalitat», «L'Hospitalet», «Pollos El Campero»).
 */
const WHOLE_WORD = new Set(['super', 'esqui', 'renta', 'master', 'cocina', 'caser', 'diner', 'billa', 'proxim', 'unide', 'lavado', 'generali', 'hospital', 'apple', 'camper', 'train', 'action', 'barcelo']);
const normalizedRules = () => (normalized ??= [...CHAINS_ES, ...RULES].map(([cat, words]) => [cat, words.map(normalizeMerchant).filter(Boolean)]));

/**
 * Índice de las palabras clave para no recorrer las ~8000 en cada comercio:
 * por la primera palabra de la clave (coincidencia entera) y, para las de una
 * sola palabra de 5 letras o más, por sus 5 primeras letras (coincidencia al
 * principio de una palabra). Da exactamente el mismo resultado que mirarlas todas.
 */
type Entry = { cat: CategoryId; k: string; order: number; prefixOk: boolean };
let index: { exact: Map<string, Entry[]>; pre5: Map<string, Entry[]> } | null = null;
function ruleIndex() {
  if (index) return index;
  const exact = new Map<string, Entry[]>();
  const pre5 = new Map<string, Entry[]>();
  const add = (m: Map<string, Entry[]>, key: string, e: Entry) => {
    const list = m.get(key);
    if (list) list.push(e);
    else m.set(key, [e]);
  };
  let order = 0;
  for (const [cat, keywords] of normalizedRules()) {
    for (const k of keywords) {
      const e: Entry = { cat, k, order: order++, prefixOk: k.length > 4 && !WHOLE_WORD.has(k) };
      const sp = k.indexOf(' ');
      if (sp < 0 && e.prefixOk) add(pre5, k.slice(0, 5), e);
      else add(exact, sp < 0 ? k : k.slice(0, sp), e);
    }
  }
  return (index = { exact, pre5 });
}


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
  // Para cada clave: dónde sale entera por primera vez y dónde empieza una palabra.
  const { exact, pre5 } = ruleIndex();
  const seen = new Map<Entry, { whole: number; start: number }>();
  let off = 0;
  for (const w of shop.split(' ')) {
    const cands = [...(exact.get(w) ?? []), ...(w.length >= 5 ? pre5.get(w.slice(0, 5)) ?? [] : [])];
    for (const e of cands) {
      let s = seen.get(e);
      if (!s) seen.set(e, (s = { whole: -1, start: -1 }));
      if (s.whole < 0 && padded.startsWith(` ${e.k} `, off)) s.whole = off;
      if (s.start < 0 && e.prefixOk && starts.startsWith(` ${e.k}`, off)) s.start = off;
    }
    off += w.length + 1;
  }
  let best: { e: Entry; pos: number } | null = null;
  for (const [e, s] of seen) {
    const pos = s.whole >= 0 ? s.whole : s.start;
    if (pos < 0) continue;
    if (!best || pos < best.pos || (pos === best.pos && (e.k.length > best.e.k.length || (e.k.length === best.e.k.length && e.order < best.e.order)))) best = { e, pos };
  }
  if (best) return best.e.cat;
  return 'otros';
}

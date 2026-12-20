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

// Lote 2 de comercios de España (diciembre 2026).
describe('lote 2 de comercios de España', () => {
  const cases: [string, string][] = [
    ['CARREFOUR CITY SOL', 'super'], ['Supermercados Trujillo', 'super'], ['Familia Martinez', 'super'], ['Mercado de la Boqueria', 'super'], ['Cash Recio', 'super'], ['Aliprox', 'super'],
    ['Pans & Company', 'comer'], ['Sobrino de Botin', 'comer'], ['Pollo Campero', 'comer'], ['Amorino Gelato', 'comer'], ['Too Good To Go', 'comer'], ['Granier Pa', 'comer'], ['Horno San Onofre', 'comer'],
    ['WAYLET REPSOL', 'transporte'], ['Petrolis Independents', 'transporte'], ['Metro de Granada', 'transporte'], ['Lurraldebus', 'transporte'], ['Euskotren', 'transporte'], ['Carglass', 'transporte'], ['Radio Teletaxi', 'transporte'],
    ['Aquaservice', 'casa'], ['Canal de Isabel II', 'casa'], ['Gesternova', 'casa'], ['Verdecora', 'casa'], ['Pressto', 'casa'], ['Pikolin', 'casa'], ['SegurCaixa Adeslas', 'casa'], ['Cadena 88', 'casa'],
    ['Audika', 'salud'], ['Synlab', 'salud'], ['IVI RMA', 'salud'], ['Clinica Eugin', 'salud'], ['Buencoco', 'salud'], ['Cottet', 'salud'],
    ['Euroinnova', 'estudios'], ['Libreria Laie', 'estudios'], ['Universidad Complutense', 'estudios'], ['Livensa Living', 'estudios'],
    ['Tiffosi', 'compras'], ['Pisamonas', 'compras'], ['Perfumerias Julia', 'compras'], ['Mr Wonderful', 'compras'], ['Hiperbebe', 'compras'],
    ['Oasys Mini Hollywood', 'ocio'], ['Terra Natura', 'ocio'], ['CosmoCaixa', 'ocio'], ['WiZink Center', 'ocio'], ['Lopesan Hotels', 'ocio'], ['TuLotero', 'ocio'], ['Instant Gaming', 'ocio'],
    ['Dreamfit', 'deporte'], ['Snap Fitness', 'deporte'], ['Estacion de esqui La Molina', 'deporte'], ['Barrabes', 'deporte'],
    ['Uber One', 'suscripciones'], ['Glovo Prime', 'suscripciones'], ['Mubi', 'suscripciones'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 3 de comercios de España (diciembre 2026).
describe('lote 3 de comercios de España', () => {
  const cases: [string, string][] = [
    ['Supermercats Pujol', 'super'], ['Guissona', 'super'], ['Jamoneria Paco', 'super'], ['Alimentacion Latina', 'super'],
    ['Chocolateria San Gines', 'comer'], ['Casa Labra', 'comer'], ['Botafumeiro', 'comer'], ['Bubble Tea House', 'comer'], ['Chatime', 'comer'], ['Irish Pub Dublin', 'comer'], ['Cocteleria Mojito', 'comer'],
    ['Aerobus Barcelona', 'transporte'], ['Cicar', 'transporte'], ['Ubeeqo', 'transporte'], ['Gasolinera Plenoil 23', 'transporte'], ['Tasa DGT', 'transporte'],
    ['Tecnocasa', 'casa'], ['Seguro de vida', 'casa'], ['VidaCaixa', 'casa'], ['Heymondo', 'casa'], ['Saltoki', 'casa'], ['Bigmat', 'casa'],
    ['Hospital La Paz', 'salud'], ['Farmacia Lda Perez', 'salud'], ['Osakidetza', 'salud'], ['Insparya', 'salud'], ['Residencia de mayores', 'salud'],
    ['Conservatorio Profesional', 'estudios'], ['Le Cordon Bleu', 'estudios'], ['CEIP San Jose', 'estudios'], ['Viaje fin de curso', 'estudios'],
    ['Mister Minit', 'compras'], ['Ribes Casals', 'compras'], ['Compro Oro', 'compras'], ['The Style Outlets', 'compras'], ['Tienda Movistar', 'compras'],
    ['Cuevas del Drach', 'ocio'], ['Teleferico del Teide', 'ocio'], ['City Sightseeing', 'ocio'], ['Loteria de Navidad', 'ocio'], ['Real Alcazar', 'ocio'],
    ['Piscina municipal', 'deporte'], ['Club Nautico de Vigo', 'deporte'], ['Licencia de pesca', 'deporte'], ['Armeria', 'deporte'], ['Rocodromo de Leon', 'deporte'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 4 de comercios de España (diciembre 2026).
describe('lote 4 de comercios de España', () => {
  const cases: [string, string][] = [
    ['Froiz', 'super'], ['Supermercados Lupa', 'super'], ['Mercado Central de Valencia', 'super'], ['Lavinia', 'super'],
    ['Casa Montana', 'comer'], ['Honest Greens', 'comer'], ['Grosso Napoletano', 'comer'], ['Horchateria Santa Catalina', 'comer'], ['Dunkin Donuts', 'comer'],
    ['EESS REPSOL 1234', 'transporte'], ['Ballenoil', 'transporte'], ['Parking Saba Atocha', 'transporte'], ['Metrovalencia', 'transporte'], ['Binter Canarias', 'transporte'], ['Norauto', 'transporte'],
    ['Curenergia', 'casa'], ['Emasesa', 'casa'], ['Comunidad de propietarios', 'casa'], ['Idealista', 'casa'], ['Verisure', 'casa'], ['Lavanderia autoservicio', 'casa'],
    ['Quironsalud', 'salud'], ['Clinica dental Sonrisa', 'salud'], ['Multiopticas', 'salud'], ['Fisioterapia Lopez', 'salud'], ['Laboratorios Echevarne', 'salud'],
    ['Universidad de Sevilla', 'estudios'], ['IES Ramon y Cajal', 'estudios'], ['Autoescola Pujol', 'estudios'], ['Kumon', 'estudios'], ['Escuela infantil Los Pitufos', 'estudios'],
    ['Druni', 'compras'], ['Barberia Paco', 'compras'], ['Jugueteria Poly', 'compras'], ['Estanco n 5', 'compras'], ['Dona Manolita', 'ocio'], ['Administracion de loterias 7', 'ocio'],
    ['Teatro Real', 'ocio'], ['Museo del Prado', 'ocio'], ['Parador de Cuenca', 'ocio'], ['PortAventura', 'ocio'], ['Ticketmaster', 'ocio'], ['Steam games', 'ocio'],
    ['Basic Fit', 'deporte'], ['Playtomic', 'deporte'], ['Baqueira Beret', 'deporte'], ['Club Nautico', 'deporte'], ['Rockthesport', 'deporte'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 5 de comercios (diciembre 2026).
describe('lote 5 de comercios de España', () => {
  const cases: [string, string][] = [
    ['Mitele Plus', 'suscripciones'], ['NordVPN', 'suscripciones'], ['Strava', 'suscripciones'], ['Tinder Gold', 'suscripciones'], ['Discord Nitro', 'suscripciones'], ['HelloFresh', 'suscripciones'], ['GeForce Now', 'suscripciones'],
    ['Rodilla', 'comer'], ['Taco Bell', 'comer'], ['Llaollao', 'comer'], ['Pulperia A Garnacha', 'comer'], ['Guachinche Juan', 'comer'], ['Trattoria Roma', 'comer'],
    ['Fruteria Manoli', 'super'], ['Carniceria Hermanos Garcia', 'super'], ['Tienda latina', 'super'],
    ['Pronovias', 'compras'], ['Casa de Diego', 'compras'], ['Norma Comics', 'compras'], ['Sunglass Hut', 'compras'],
    ['Placas solares', 'casa'], ['Ascensores Orona', 'casa'], ['Cerrajero 24 horas', 'casa'], ['Colegio Mayor', 'estudios'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 6: de viaje fuera de España (diciembre 2026).
describe('lote 6: comercios de viaje', () => {
  const cases: [string, string][] = [
    ['TESCO EXPRESS LONDON', 'super'], ['Pingo Doce Lisboa', 'super'], ['Albert Heijn', 'super'], ['Carrefour Market FR', 'super'],
    ['Pret A Manger', 'comer'], ['Pasteis de Belem', 'comer'], ['Nandos', 'comer'], ['Vapiano', 'comer'],
    ['SNCF Connect', 'transporte'], ['Transport for London', 'transporte'], ['Deutsche Bahn', 'transporte'], ['Eurowings', 'transporte'], ['Via Verde', 'transporte'],
    ['Musee du Louvre', 'ocio'], ['Disneyland Paris', 'ocio'], ['Premier Inn', 'ocio'], ['Hostelworld', 'ocio'], ['Oceanario de Lisboa', 'ocio'],
    ['Galeries Lafayette', 'compras'], ['Harrods', 'compras'], ['McArthurGlen', 'compras'],
    ['Pharmacie de la Gare', 'salud'], ['Doctolib', 'salud'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 7 (diciembre 2026).
describe('lote 7: marcas, inmobiliarias y productos de la tierra', () => {
  const cases: [string, string][] = [
    ['Toyota Madrid Taller', 'transporte'], ['Peugeot Concesionario', 'transporte'], ['Neumaticos Andres', 'transporte'], ['OcasionPlus', 'transporte'], ['Curso de recuperacion de puntos', 'transporte'],
    ['Pikolinos', 'compras'], ['Freshly Cosmetics', 'compras'], ['Lladro', 'compras'], ['Nespresso Boutique', 'compras'], ['Le Creuset', 'compras'],
    ['New Balance', 'deporte'], ['Hoka', 'deporte'],
    ['Century 21', 'casa'], ['Engel Volkers', 'casa'], ['Habitissimo', 'casa'], ['Vaillant', 'casa'], ['Karcher', 'casa'],
    ['Enrique Tomas', 'super'], ['Cinco Jotas', 'super'], ['Mantecados de Estepa', 'super'], ['Cestas de Navidad', 'super'],
    ['Viena Capellanes', 'comer'], ['Bunoleria', 'comer'], ['Salon de celebraciones', 'comer'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 8: nombres en catalán, euskera y gallego (diciembre 2026).
describe('lote 8: catalán, euskera y gallego', () => {
  const cases: [string, string][] = [
    ['Harategia Mikel', 'super'], ['Okindegia Txomin', 'super'], ['Peixeria Rosa', 'super'], ['Queviures Montse', 'super'],
    ['Sagardotegia Petritegi', 'comer'], ['Kafetegia Zuri', 'comer'], ['Xeaderia Italia', 'comer'],
    ['Ileapaindegia Ane', 'compras'], ['Liburudenda Elkar', 'compras'], ['Perruqueria Marta', 'compras'], ['Papereria Pons', 'compras'], ['Zapataria Lema', 'compras'],
    ['Bugaderia Neta', 'casa'], ['Serralleria Puig', 'casa'], ['Ferraxeria Otero', 'casa'],
    ['Farmazia Etxeberria', 'salud'], ['Botika Zabala', 'salud'],
    ['Ikastola Txantxiku', 'estudios'], ['Euskaltegia AEK', 'estudios'], ['Colexio Peleteiro', 'estudios'], ['Llar d infants', 'estudios'],
    ['Kiroldegia Anoeta', 'deporte'], ['Poliesportiu Municipal', 'deporte'], ['Ximnasio Atlantico', 'deporte'],
    ['Benzinera Petrocat', 'transporte'], ['Aparcament Municipal', 'transporte'], ['Aparcadoiro Praza', 'transporte'], ['Aparkalekua Bilbao', 'transporte'],
    ['Zinemak Golem', 'ocio'], ['Antzokia Arriaga', 'ocio'], ['Casa de pages Mas Pla', 'ocio'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 9: tipos de tienda que caían en «Otros» (diciembre 2026).
describe('lote 9: tipos de tienda y servicio', () => {
  const cases: [string, string][] = [
    ['Abaceria Paco', 'super'], ['Hueveria La Granja', 'super'], ['Salazones Garcia', 'super'],
    ['Asadero Los Pollos', 'comer'], ['Bodegon Andaluz', 'comer'], ['Espeteria El Moreno', 'comer'], ['Bar de copas Luna', 'comer'],
    ['Sastreria Lopez', 'compras'], ['Copia de llaves Express', 'compras'], ['Reparacion de calzado Juan', 'compras'],
    ['Mamparas Lux', 'casa'], ['Alquiler de maquinaria Sur', 'casa'], ['Pladur y reformas', 'casa'],
    ['Podologa Ana Ruiz', 'salud'], ['Protesico dental Gil', 'salud'], ['Centro de mayores San Jose', 'salud'],
    ['Clases de piano Clara', 'estudios'], ['Academia de dibujo Arte', 'estudios'], ['Socorrismo curso', 'estudios'],
    ['Alquiler de pista padel', 'deporte'], ['Myprotein', 'deporte'], ['Futbol sala Los Leones', 'deporte'], ['Club de ajedrez', 'deporte'],
    ['Alquiler de furgonetas Sur', 'transporte'], ['Autocaravanas Ruiz', 'transporte'], ['Carroceria Hermanos', 'transporte'], ['Billete de tren', 'transporte'],
    ['Videoclub Star', 'ocio'], ['Castillos hinchables Pepe', 'ocio'], ['Feria de abril caseta', 'ocio'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 10: abreviaturas del extracto del banco (diciembre 2026).
describe('lote 10: abreviaturas del extracto', () => {
  const cases: [string, string][] = [
    ['CHARCUT. ANA', 'super'], ['FRUTER. ANA', 'super'], ['MERC. MUNICIPAL', 'super'],
    ['RTE. EL PUERTO', 'comer'], ['HELAD. ITALIA', 'comer'], ['TABERN. PACO', 'comer'], ['CONFIT. LA', 'comer'],
    ['FARM. LDA GARCIA', 'salud'], ['FCIA. LOPEZ', 'salud'], ['OPT. VISION', 'salud'], ['HOSP. SAN JUAN', 'salud'], ['CLIN. VET. GATO', 'salud'],
    ['JOYER. SUR', 'compras'], ['ZAPAT. LOPEZ', 'compras'], ['FLORIST. ROSA', 'compras'], ['KIOSC. ANA', 'compras'], ['ESTET. BELLA', 'compras'],
    ['DROGUER. SUR', 'casa'], ['TINTOR. ANA', 'casa'], ['MUEBL. PEPE', 'casa'], ['LAVANDER. SUR', 'casa'],
    ['ACAD. INGLES', 'estudios'], ['COLEG. SANTA ANA', 'estudios'], ['PAPELER. ANA', 'estudios'], ['LIBR. CERVANTES', 'estudios'], ['ESC. INFANTIL', 'estudios'],
    ['GIMN. SUR', 'deporte'], ['POLID. MUNICIPAL', 'deporte'], ['PISC. MUNICIPAL', 'deporte'],
    ['GASOL. SUR', 'transporte'], ['APARC. CENTRO', 'transporte'], ['NEUM. SUR', 'transporte'], ['TALL. RUIZ', 'transporte'], ['AUTOESC. PEPE', 'transporte'],
    ['HTL. PLAZA', 'ocio'], ['TEATR. REAL', 'ocio'], ['ADM. LOT. 12', 'ocio'], ['APTOS. MAR', 'ocio'],
    ['INFORMACION Y TURISMO', 'otros'], ['La Fontana', 'otros'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 11: compras por internet tal como salen en el extracto (diciembre 2026).
describe('lote 11: compras por internet en el extracto', () => {
  const cases: [string, string][] = [
    ['AMZN Mktp ES*2K4L', 'compras'], ['PAYPAL *VINTED', 'compras'], ['KLARNA*ZALANDO', 'compras'], ['TEMU.COM', 'compras'],
    ['GOOGLE *YouTube', 'suscripciones'], ['APPLE.COM/BILL', 'suscripciones'], ['OPENAI *CHATGPT SUBSCR', 'suscripciones'], ['GOOGLE*CLOUD', 'suscripciones'], ['MSFT *<E0400', 'suscripciones'],
    ['EA *ORIGIN', 'ocio'], ['STEAMGAMES.COM 4259522985', 'ocio'], ['AIRBNB * HMABC123', 'ocio'],
    ['SUMUP *BAR PEPE', 'comer'], ['ZETTLE_*CAFE LUNA', 'comer'], ['SQ *TACO SHOP', 'comer'], ['UBER * EATS PENDING', 'comer'],
    ['BOLT.EU/O/2312', 'transporte'], ['WWW.RENFE.COM', 'transporte'], ['CABIFY*TRIP', 'transporte'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 12: huecos con nombres normales; las ONG van a «Otros» (diciembre 2026).
describe('lote 12: huecos y ONG', () => {
  const cases: [string, string][] = [
    ['Panificadora San Juan', 'comer'], ['Gastrotaberna', 'comer'], ['Hosteleria Andaluza SL', 'comer'],
    ['Vinos y cavas', 'super'], ['Automocion Sur', 'transporte'], ['Imprenta Graficas Sur', 'compras'], ['CTT Express', 'compras'], ['Correduria de seguros', 'casa'],
    ['Medicos Sin Fronteras', 'otros'], ['Cruz Roja', 'otros'], ['Caritas', 'otros'], ['Parroquia San Juan', 'otros'], ['Donativo', 'otros'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 13 (diciembre 2026): «Camper» solo como palabra entera.
describe('lote 13: huecos y Camper', () => {
  const cases: [string, string][] = [
    ['Pollos El Campero', 'comer'], ['Huevos Camperos', 'super'], ['Camper', 'compras'], ['Camper Van Rental', 'transporte'],
    ['El Tapeo', 'comer'], ['Birreria Roma', 'comer'], ['PdPaola', 'compras'], ['Majorica', 'compras'], ['Motorola', 'compras'],
    ['BBVA', 'otros'], ['Revolut', 'otros'], ['Cetelem', 'otros'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 14 (diciembre 2026): tipos de local que faltaban; «train» solo como palabra entera.
describe('lote 14: tipos de local y «train»', () => {
  const cases: [string, string][] = [
    ['La Trainera', 'comer'], ['Teteria Marroqui', 'comer'], ['Izakaya Tokio', 'comer'], ['Bar de Pintxos', 'comer'],
    ['Amazon Fresh', 'super'], ['Ecomarket', 'super'], ['PC Componentes', 'compras'], ['Drugstore', 'compras'], ['New Yorker', 'compras'],
    ['Todo para el hogar', 'casa'], ['Wallbox', 'transporte'], ['Patinetes Electricos', 'transporte'], ['Hotel Riu', 'ocio'],
    ['Muay Thai Club', 'deporte'], ['AMPA Colegio', 'estudios'], ['Protesis Dental', 'salud'], ['Halal Kebab', 'comer'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 15 (diciembre 2026): marcas del índice público de OpenStreetMap, revisadas a mano.
describe('lote 15: marcas de OpenStreetMap', () => {
  const cases: [string, string][] = [
    ['Caja Rural de Navarra', 'otros'], ['Laboral Kutxa', 'otros'], ['Le Pain Quotidien', 'comer'], ['Wingstop', 'comer'], ['Buenas Migas', 'comer'],
    ['Superspar', 'super'], ['Coaliment', 'super'], ['Fastned', 'transporte'], ['Bizkaibizi', 'transporte'], ['Megarama', 'ocio'],
    ['Silken Hoteles', 'ocio'], ['Hyatt Regency', 'ocio'], ['Hunkemoller', 'compras'], ['Marypaz', 'compras'], ['Equivalenza', 'compras'],
    ['Maxcolchon', 'casa'], ['BoConcept', 'casa'], ['Mrs Sporty', 'deporte'], ['Quironprevencion', 'salud'],
    ['Barcelona', 'otros'], ['Calle Vidal', 'otros'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 16 (diciembre 2026): transporte de cada ciudad, salud pública y mutuas, aguas.
describe('lote 16: transporte urbano, salud pública y aguas', () => {
  const cases: [string, string][] = [
    ['Bizkaibus', 'transporte'], ['Euskotren Trena', 'transporte'], ['Villavesas', 'transporte'], ['Metro de Tenerife', 'transporte'], ['Renfe Avant', 'transporte'],
    ['Servicio Madrileno de Salud', 'salud'], ['Korian', 'salud'], ['Activa Mutua', 'salud'], ['Taigua', 'casa'], ['Emivasa', 'casa'],
    ['Little Caesars', 'comer'], ['Western Union', 'otros'], ['Club Med', 'ocio'], ['Ted Baker', 'compras'], ['Petit Casino', 'super'],
    ['La Plana', 'otros'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 17 (diciembre 2026): «+» de las marcas, bocatas, casas de comidas, fibra.
describe('lote 17: «+», bocatas, fibra y casas de comidas', () => {
  const cases: [string, string][] = [
    ['MOVISTAR+', 'suscripciones'], ['DISNEY+', 'suscripciones'], ['CANAL+', 'suscripciones'], ['Movistar', 'casa'],
    ['VIPSMART', 'comer'], ['BOCAT. EL TUNEL', 'comer'], ['El Bocata', 'comer'], ['Casa Ciriaco', 'comer'], ['La Tasca', 'comer'],
    ['Supermercados Dialprix', 'super'], ['Jamones y Embutidos', 'super'], ['Movistar Fibra', 'casa'], ['Digi Fibra', 'casa'],
    ['Fondation Maeght', 'otros'], ['Ventanas Lopez', 'casa'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

// Lote 18 (diciembre 2026): ensaimadas, forns, guachinches y mercados de abastos.
describe('lote 18: ensaimadas, forns y guachinches', () => {
  const cases: [string, string][] = [
    ['ENSAIMADAS CAN JOAN', 'comer'], ['FORN SANT FRANCESC', 'comer'], ['Guachinche La Higuera', 'comer'], ['Mercados de Abastos', 'super'],
    ['Fornells Hotel', 'ocio'],
  ];
  for (const [m, cat] of cases) it(`${m} → ${cat}`, () => expect(categorize(m)).toBe(cat));
});

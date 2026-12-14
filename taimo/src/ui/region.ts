const SPAIN_ZONES = ['Europe/Madrid', 'Atlantic/Canary', 'Africa/Ceuta'];
const SPAIN_LANGS = ['es', 'ca', 'gl', 'eu'];

/** ¿Vive en España? (para avisos de la Renta). Por la zona horaria del móvil, o euros + idioma de España. */
export function livesInSpain(currency: string, lang: string): boolean {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
    if (SPAIN_ZONES.includes(tz)) return true;
  } catch {
    // Sin Intl: seguimos con la moneda y el idioma.
  }
  return currency === 'EUR' && SPAIN_LANGS.includes(lang.slice(0, 2));
}

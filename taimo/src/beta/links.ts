/**
 * Enlaces de la beta (se ponen al compilar la web; vacíos = «muy pronto»).
 * - Android: enlace de la prueba cerrada de Google Play.
 * - iPhone: enlace público de TestFlight.
 * - Apuntarse: formulario (Google Forms, Tally…) para pedir plaza.
 */
export const BETA_ANDROID_URL = process.env.EXPO_PUBLIC_BETA_ANDROID_URL ?? '';
export const BETA_IOS_URL = process.env.EXPO_PUBLIC_BETA_IOS_URL ?? '';
export const BETA_FORM_URL = process.env.EXPO_PUBLIC_BETA_FORM_URL ?? '';

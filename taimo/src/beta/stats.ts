import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import type { BetaProps } from '@/domain/betaEvents';

import { setBetaSink } from './bus';

/**
 * Estadísticas de la beta, anónimas y solo con permiso.
 *
 * - Solo se envían si la compilación tiene clave (EXPO_PUBLIC_POSTHOG_KEY) y la
 *   persona ha dicho que sí. Sin clave o sin permiso, no sale nada del móvil.
 * - Se manda el nombre de lo que ha pasado («capture_auto», «mesa_created»…)
 *   y datos que no identifican a nadie. Nunca importes, comercios, nombres,
 *   teléfonos ni notas.
 * - El id es un número al azar de esta instalación (no la cuenta ni el móvil).
 */

const KEY = process.env.EXPO_PUBLIC_POSTHOG_KEY ?? '';
const HOST = (process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://eu.i.posthog.com').replace(/\/+$/, '');
const BUILD = (process.env.EXPO_PUBLIC_BUILD ?? '').slice(0, 12);
const CONSENT_KEY = 'taimo:stats';
const INSTALL_KEY = 'taimo:install-id';

/** ¿Esta compilación mide la beta? (sin clave, ni se pregunta). */
export const statsAvailable = KEY.length > 0;

export type Consent = 'yes' | 'no' | null;

let consent: Consent = null;
let installId: string | null = null;
let loaded: Promise<void> | null = null;
const listeners = new Set<(c: Consent) => void>();

function randomId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

function load(): Promise<void> {
  if (!loaded) {
    loaded = (async () => {
      try {
        const [c, id] = await Promise.all([AsyncStorage.getItem(CONSENT_KEY), AsyncStorage.getItem(INSTALL_KEY)]);
        consent = c === 'yes' || c === 'no' ? c : null;
        installId = id && /^[a-z0-9]{8,32}$/.test(id) ? id : null;
      } catch {
        // Sin almacenamiento: no se mide nada.
      }
    })();
  }
  return loaded;
}

export async function setStatsConsent(value: 'yes' | 'no'): Promise<void> {
  await load();
  consent = value;
  if (value === 'yes' && !installId) {
    installId = randomId();
    await AsyncStorage.setItem(INSTALL_KEY, installId).catch(() => {});
  }
  if (value === 'no') {
    // Al decir que no se olvida el id: si un día vuelve a decir que sí, cuenta como nuevo.
    installId = null;
    await AsyncStorage.removeItem(INSTALL_KEY).catch(() => {});
  }
  await AsyncStorage.setItem(CONSENT_KEY, value).catch(() => {});
  listeners.forEach((l) => l(consent));
}

/** Para mostrar la pregunta o el interruptor: null = aún no ha contestado. */
export function useStatsConsent(): Consent {
  const [value, setValue] = useState<Consent>(consent);
  useEffect(() => {
    let alive = true;
    load().then(() => alive && setValue(consent));
    listeners.add(setValue);
    return () => {
      alive = false;
      listeners.delete(setValue);
    };
  }, []);
  return value;
}

function send(event: string, distinctId: string, props: BetaProps, personProfile: boolean): void {
  const body = {
    api_key: KEY,
    event,
    distinct_id: distinctId,
    timestamp: new Date().toISOString(),
    properties: {
      ...props,
      platform: Platform.OS,
      os_version: String(Platform.Version ?? ''),
      app_version: Constants.expoConfig?.version ?? '?',
      build: BUILD,
      // Sin IP ni geolocalización en PostHog.
      $ip: null,
      $geoip_disable: true,
      ...(personProfile ? {} : { $process_person_profile: false }),
    },
  };
  fetch(`${HOST}/i/v0/e/`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => {});
}

/** Algo ha pasado en la app (solo si hay clave y permiso). */
export function track(event: string, props: BetaProps = {}): void {
  if (!statsAvailable) return;
  load().then(() => {
    if (consent !== 'yes' || !installId) return;
    send(event, installId, props, true);
  });
}

/**
 * Páginas web para invitados (la mesa de «Paga tu parte», el enlace de pago):
 * quien las abre no tiene Taimo ni ha dado permiso, así que no se guarda nada
 * en su navegador ni se le sigue: solo se cuenta que ha pasado, sin id fijo.
 */
export function trackGuest(event: string, props: BetaProps = {}): void {
  if (!statsAvailable) return;
  send(event, `guest-${randomId()}`, props, false);
}

let lastOpen = 0;
/** «Ha abierto la app» como mucho una vez cada 30 minutos (para medir cuántos vuelven). */
export function trackOpen(): void {
  const now = Date.now();
  if (now - lastOpen < 30 * 60 * 1000) return;
  lastOpen = now;
  track('app_open');
}

// Lo que pasa en el almacén (pagos detectados, mesas…) llega aquí.
setBetaSink(track);

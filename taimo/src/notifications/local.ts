import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { monthRecap } from '@/domain/insights';
import type { AppState } from '@/domain/types';
import type { I18n } from '@/i18n';
import { weeklySummaryText } from '@/ui/messages';

const WEEKLY_ID = 'taimo-weekly-summary';
const NIGHTLY_ID = 'taimo-nightly';
const MONTHLY_ID = 'taimo-monthly-recap';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

/**
 * Programa (o actualiza) el resumen de los domingos a las 20:00. Se reprograma
 * cada vez que se abre la app para que lleve los números al día.
 */
export async function scheduleWeeklySummary(state: Pick<AppState, 'expenses' | 'groups' | 'budgets'>, i18n: I18n) {
  if (Platform.OS === 'web') return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  await Notifications.cancelScheduledNotificationAsync(WEEKLY_ID).catch(() => {});
  await Notifications.scheduleNotificationAsync({
    identifier: WEEKLY_ID,
    content: { title: i18n.t('notif.weeklyTitle'), body: weeklySummaryText(i18n, state) },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 1, hour: 20, minute: 0 },
  });
}

/**
 * El día 1 a las 10:00, el resumen del mes que acaba de terminar: «Tu noviembre
 * en Taimo — Gastaste 640 €. Donde más: Supermercado (210 €)». Se reprograma al
 * abrir la app y al apuntar gastos, para que lleve los números al día. Al
 * tocarlo se abre el resumen completo.
 */
export async function scheduleMonthlyRecap(state: AppState, i18n: I18n, now: Date = new Date()) {
  if (Platform.OS === 'web') return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  await Notifications.cancelScheduledNotificationAsync(MONTHLY_ID).catch(() => {});
  const r = monthRecap(state, now, now);
  if (r.count === 0) return;
  const month = i18n.date(r.month, { month: 'long' });
  const parts = [i18n.t('recap.spent', { amount: i18n.money(r.spent) })];
  if (r.top) parts.push(i18n.t('recap.top', { category: i18n.t(`cat.${r.top.category}`), amount: i18n.money(r.top.total) }));
  const key = `${r.month.getFullYear()}-${String(r.month.getMonth() + 1).padStart(2, '0')}`;
  await Notifications.scheduleNotificationAsync({
    identifier: MONTHLY_ID,
    content: { title: i18n.t('recap.title', { month }), body: parts.join('. '), data: { url: `/recap?month=${key}` } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(now.getFullYear(), now.getMonth() + 1, 1, 10, 0) },
  });
}

/** Aviso inmediato (p. ej. "Te has pasado en Comer fuera") si hay permiso. */
export async function notifyNow(title: string, body: string) {
  if (Platform.OS === 'web') return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null });
}

const SUB_PREFIX = 'taimo-sub-';

/**
 * Un aviso a las 10:00 del día antes de cada cobro de suscripción: «Mañana te
 * cobran Netflix (12,99 €). ¿Lo sigues usando?». Se reprograma al abrir la app.
 */
export async function scheduleSubscriptionAlerts(subs: { merchant: string; monthly: number; next: Date }[], i18n: I18n) {
  if (Platform.OS === 'web') return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled.filter((n) => n.identifier.startsWith(SUB_PREFIX)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  const now = Date.now();
  for (const s of subs) {
    const when = new Date(s.next);
    when.setDate(when.getDate() - 1);
    when.setHours(10, 0, 0, 0);
    if (when.getTime() <= now || when.getTime() - now > 40 * 86_400_000) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: `${SUB_PREFIX}${s.merchant.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      content: {
        title: i18n.t('subx.title', { merchant: s.merchant }),
        body: i18n.t('subx.body', { amount: i18n.money(s.monthly) }),
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
    });
  }
}

/** A las 48 horas de apuntar un capricho: «¿Sigues queriendo las zapatillas?». */
export async function scheduleWishReminder(wish: { id: string; name: string; amount: number; createdAt: string }, i18n: I18n) {
  if (Platform.OS === 'web') return;
  if (!(await ensureNotificationPermission())) return;
  const when = new Date(new Date(wish.createdAt).getTime() + 48 * 3_600_000);
  await Notifications.scheduleNotificationAsync({
    identifier: `taimo-wish-${wish.id}`,
    content: { title: i18n.t('wish.notifTitle', { name: wish.name }), body: i18n.t('wish.notifBody', { amount: i18n.money(wish.amount) }), data: { url: '/wishlist' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
  });
}

/**
 * iPhone no ve los pagos con la tarjeta de plástico: un aviso cada noche a las
 * 21:30 para apuntarlos en un toque (abre «Añadir gasto»).
 */
export async function scheduleNightlyReminder(on: boolean, i18n: I18n) {
  if (Platform.OS === 'web') return;
  await Notifications.cancelScheduledNotificationAsync(NIGHTLY_ID).catch(() => {});
  if (!on) return;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return;
  await Notifications.scheduleNotificationAsync({
    identifier: NIGHTLY_ID,
    content: { title: i18n.t('nightly.title'), body: i18n.t('nightly.body'), data: { url: '/gasto' } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 21, minute: 30 },
  });
}

/**
 * Al tocar un aviso con `data.url`, abre esa pantalla. También si la app estaba
 * cerrada: el toque que la ha abierto se lee al arrancar.
 */
export function onNotificationOpen(open: (url: string) => void): () => void {
  if (Platform.OS === 'web') return () => {};
  let lastId: string | null = null;
  const handle = (r: Notifications.NotificationResponse | null) => {
    if (!r) return;
    // El mismo toque puede llegar por las dos vías: solo se abre una vez.
    const id = `${r.notification.request.identifier}|${r.notification.date}`;
    if (id === lastId) return;
    lastId = id;
    const url = r.notification.request.content.data?.url;
    if (typeof url === 'string' && url.startsWith('/')) open(url);
  };
  let active = true;
  Notifications.getLastNotificationResponseAsync()
    .then((r) => {
      if (active) handle(r);
      // Que no se vuelva a abrir la próxima vez que se monte.
      return Notifications.clearLastNotificationResponseAsync();
    })
    .catch(() => {});
  const sub = Notifications.addNotificationResponseReceivedListener(handle);
  return () => {
    active = false;
    sub.remove();
  };
}

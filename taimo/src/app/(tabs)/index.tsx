import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { AppState as RNAppState, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hasNotificationAccess, nativeCaptureAvailable } from 'taimo-capture';

import { BetaAsk } from '@/beta/BetaAsk';
import { homeOf, myShare } from '@/domain/budget';
import { allCategories } from '@/domain/categories';
import { detectSubscriptions } from '@/domain/insights';
import type { CategoryId, Expense } from '@/domain/types';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';
import { Button, useFontScale } from '@/ui/components';
import { Icon } from '@/ui/Icon';
import { BigAmount, IconButton, ListGroup, ListRow, SectionLabel, TxRow } from '@/ui/kit';
import { colors, radius, space } from '@/ui/theme';

const PAGE = 60;

/** ¿Está funcionando la detección automática? (null: no aplica, p. ej. en la web). */
function useAutoCapture(): boolean | null {
  const [on, setOn] = useState<boolean | null>(() => (Platform.OS === 'android' && nativeCaptureAvailable ? hasNotificationAccess() : null));
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android' || !nativeCaptureAvailable) return;
      setOn(hasNotificationAccess());
      const sub = RNAppState.addEventListener('change', (s) => s === 'active' && setOn(hasNotificationAccess()));
      return () => sub.remove();
    }, []),
  );
  return on;
}

const monthOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

/**
 * Inicio: lo gastado en el mes, si la detección automática está activa, tus
 * carpetas y la lista de pagos por días. Nada más.
 */
export default function Home() {
  const { state } = useStore();
  const i18n = useI18n();
  const { t, money, date } = i18n;
  const fs = useFontScale();
  const auto = useAutoCapture();
  const [offset, setOffset] = useState(0);
  const [folder, setFolder] = useState<CategoryId | null>(null);
  const [limit, setLimit] = useState(PAGE);

  const now = new Date();
  const monthDate = new Date(now.getFullYear(), now.getMonth() - offset, 1);
  const month = monthOf(monthDate);
  const home = homeOf(state);
  const cost = useCallback((e: Expense) => myShare(e, state.groups, home), [state.groups, home]);

  // De más nuevo a más antiguo, aunque un pago se apunte tarde o con otro día.
  const inMonth = useMemo(
    () => state.expenses.filter((e) => monthOf(new Date(e.date)) === month).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [state.expenses, month],
  );
  const total = inMonth.reduce((s, e) => s + cost(e), 0);
  const byFolder = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of inMonth) m.set(e.category, (m.get(e.category) ?? 0) + cost(e));
    return m;
  }, [inMonth, cost]);
  // Carpetas con gastos este mes primero (de más a menos); luego las propias vacías.
  const chips = allCategories()
    .filter((c) => byFolder.has(c.id) || c.id.startsWith('f_'))
    .sort((a, b) => (byFolder.get(b.id) ?? 0) - (byFolder.get(a.id) ?? 0));
  const shown = folder ? inMonth.filter((e) => e.category === folder) : inMonth;
  const days = useMemo(() => {
    const out: { key: string; items: Expense[]; sum: number }[] = [];
    for (const e of shown.slice(0, limit)) {
      const key = new Date(e.date).toDateString();
      let d = out[out.length - 1];
      if (!d || d.key !== key) out.push((d = { key, items: [], sum: 0 }));
      d.items.push(e);
      d.sum += cost(e);
    }
    return out;
  }, [shown, limit, cost]);

  const dayLabel = (key: string) => {
    const d = new Date(key);
    const diff = Math.round((new Date(now.toDateString()).getTime() - d.getTime()) / 86400000);
    if (diff === 0) return t('s2.today');
    if (diff === 1) return t('s2.yesterday');
    const s = date(d, { weekday: 'long', day: 'numeric', month: 'long' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  };
  const monthName = date(monthDate, offset > 10 ? { month: 'long', year: 'numeric' } : { month: 'long' });
  const initial = (state.profile.name || 'T').trim().charAt(0).toUpperCase();
  const folderTotal = folder ? byFolder.get(folder) ?? 0 : total;
  // Límite de la carpeta elegida (si tiene); solo en el mes actual.
  const budget = folder && offset === 0 ? state.budgets[folder] ?? 0 : 0;
  const overIds = new Set(offset === 0 ? Object.entries(state.budgets).filter(([id, b]) => b && (byFolder.get(id) ?? 0) > b).map(([id]) => id) : []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 120, gap: space.lg }}>
        {/* Cabecera: perfil y ajustes a la izquierda, añadir a la derecha */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('s2.settings')}
            onPress={() => router.push('/ajustes')}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, opacity: pressed ? 0.6 : 1, minHeight: 44 })}
          >
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: fs(15) }}>{initial}</Text>
            </View>
          </Pressable>
          <IconButton icon="plus" label={t('s2.add')} variant="primary" size={38} onPress={() => router.push('/gasto')} />
        </View>

        {/* Total del mes, con flechas para ver meses anteriores */}
        <View style={{ gap: space.xs }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, marginLeft: -space.sm }}>
            <IconButton icon="chevronLeft" label={t('s2.prevMonth')} variant="plain" size={28} onPress={() => { setOffset(offset + 1); setLimit(PAGE); }} />
            <Text style={{ color: colors.textMuted, fontSize: fs(15), fontWeight: '500' }}>
              {folder ? `${t(`cat.${folder}`)} · ${monthName}` : t('s2.spentIn', { month: monthName })}
            </Text>
            {offset > 0 ? <IconButton icon="chevronRight" label={t('s2.nextMonth')} variant="plain" size={28} onPress={() => { setOffset(offset - 1); setLimit(PAGE); }} /> : null}
          </View>
          <BigAmount text={money(folderTotal)} size={46} />
          {budget ? (
            <View style={{ gap: space.sm, marginTop: space.xs }}>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: colors.surfaceAlt, overflow: 'hidden' }}>
                <View style={{ width: `${Math.min(100, (folderTotal / budget) * 100)}%`, height: '100%', borderRadius: 3, backgroundColor: folderTotal > budget ? colors.danger : folderTotal >= budget * 0.8 ? colors.warning : colors.primary }} />
              </View>
              <Text style={{ color: folderTotal > budget ? colors.danger : colors.textMuted, fontSize: fs(14) }}>
                {folderTotal > budget ? t('s2.over', { amount: money(folderTotal - budget), budget: money(budget) }) : t('s2.left', { amount: money(budget - folderTotal), budget: money(budget) })}
              </Text>
            </View>
          ) : null}
        </View>

        <AutoStatus on={auto} />

        {/* Carpetas: tocar filtra la lista; la última crea una nueva */}
        {state.expenses.length || state.folders?.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingRight: space.lg }} style={{ marginHorizontal: -space.lg, paddingLeft: space.lg }}>
            <FolderChip label={t('s2.all')} selected={!folder} onPress={() => setFolder(null)} />
            {chips.map((c) => (
              <FolderChip
                key={c.id}
                label={t(`cat.${c.id}`)}
                amount={byFolder.has(c.id) ? money(byFolder.get(c.id)!) : undefined}
                color={overIds.has(c.id) ? colors.danger : c.color}
                icon={c.icon}
                selected={folder === c.id}
                onPress={() => setFolder(folder === c.id ? null : c.id)}
              />
            ))}
            <FolderChip label={t('s2.folders')} icon="folder" onPress={() => router.push('/carpetas')} />
          </ScrollView>
        ) : null}

        {/* Suscripciones encontradas solas: lo que suman al mes y al año */}
        {offset === 0 && !folder ? <SubscriptionsRow /> : null}

        <BetaAsk />

        {/* Pagos por días */}
        {days.length === 0 ? (
          <EmptyState month={offset > 0 || !!folder} />
        ) : (
          days.map((d) => (
            <View key={d.key} style={{ gap: space.md }}>
              <SectionLabel right={<Text style={{ color: colors.textMuted, fontSize: fs(14) }}>−{money(d.sum)}</Text>}>{dayLabel(d.key)}</SectionLabel>
              <ListGroup>
                {d.items.map((e) => (
                  <TxRow key={e.id} expense={e} />
                ))}
              </ListGroup>
            </View>
          ))
        )}
        {shown.length > limit ? <Button label={t('s2.more')} variant="secondary" onPress={() => setLimit(limit + PAGE)} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function SubscriptionsRow() {
  const { state } = useStore();
  const { t, money } = useI18n();
  const subs = useMemo(() => detectSubscriptions(state.expenses), [state.expenses]);
  if (!subs.length) return null;
  const monthly = subs.reduce((s, x) => s + x.monthly, 0);
  return (
    <ListGroup>
      <ListRow
        icon="repeat"
        iconColor="#7C3AED"
        title={`${t('ins.subsTitle')} · ${subs.length}`}
        subtitle={t('ins.subsTotal', { month: money(monthly), year: money(monthly * 12) })}
        onPress={() => router.push('/suscripciones')}
      />
    </ListGroup>
  );
}

function FolderChip({ label, amount, icon, color, selected, onPress }: { label: string; amount?: string; icon?: Parameters<typeof Icon>[0]['name']; color?: string; selected?: boolean; onPress: () => void }) {
  const fs = useFontScale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={amount ? `${label}, ${amount}` : label}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        minHeight: 40,
        borderRadius: radius.pill,
        backgroundColor: selected ? colors.text : colors.surface,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {icon ? <Icon name={icon} size={16} color={selected ? colors.bg : color ?? colors.textMuted} /> : null}
      <Text style={{ color: selected ? colors.bg : colors.text, fontSize: fs(14.5), fontWeight: '600' }}>{label}</Text>
      {amount ? <Text style={{ color: selected ? colors.bg : colors.textMuted, fontSize: fs(14), opacity: selected ? 0.8 : 1 }}>{amount}</Text> : null}
    </Pressable>
  );
}

/** Pastilla de estado: verde si los pagos se apuntan solos, ámbar si falta el permiso. */
function AutoStatus({ on }: { on: boolean | null }) {
  const { t } = useI18n();
  const fs = useFontScale();
  if (on === null && Platform.OS !== 'ios') return null;
  const ok = on === true;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/automation')}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        padding: space.md,
        paddingHorizontal: space.lg,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: ok ? `${colors.success}22` : `${colors.warning}22`, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="zap" size={18} color={ok ? colors.success : colors.warning} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: colors.text, fontSize: fs(15), fontWeight: '600' }}>{ok ? t('s2.autoOn') : Platform.OS === 'ios' ? t('s2.autoIos') : t('s2.autoOff')}</Text>
        <Text style={{ color: colors.textMuted, fontSize: fs(13) }}>{ok ? t('s2.autoOnText') : t('s2.autoOffText')}</Text>
      </View>
      <Icon name="chevronRight" size={18} color={colors.textFaint} />
    </Pressable>
  );
}

function EmptyState({ month }: { month: boolean }) {
  const { t } = useI18n();
  const fs = useFontScale();
  return (
    <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xxl, paddingHorizontal: space.lg }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={month ? 'search' : 'card'} size={24} color={colors.textMuted} />
      </View>
      <Text style={{ color: colors.text, fontSize: fs(17), fontWeight: '600', textAlign: 'center' }}>{month ? t('s2.emptyMonth') : t('s2.emptyTitle')}</Text>
      {month ? null : <Text style={{ color: colors.textMuted, fontSize: fs(14.5), textAlign: 'center', lineHeight: fs(20) }}>{t('s2.emptyText')}</Text>}
      {month ? null : (
        <View style={{ alignSelf: 'stretch' }}>
          <Button label={t('s2.addFirst')} variant="secondary" onPress={() => router.push('/gasto')} />
        </View>
      )}
    </View>
  );
}


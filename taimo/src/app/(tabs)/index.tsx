import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { AppState as RNAppState, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { hasNotificationAccess, nativeCaptureAvailable } from 'taimo-capture';

import { BetaAsk } from '@/beta/BetaAsk';
import { homeOf, monthSummary, myShare } from '@/domain/budget';
import { allCategories } from '@/domain/categories';
import { detectSubscriptions } from '@/domain/insights';
import { findMoneyBack, foundTotal } from '@/domain/moneyback';
import { incomingMatch, refundMatch, sinceSalary } from '@/domain/incoming';
import { tidyMerchant } from '@/domain/notifications';
import { lowBalances } from '@/domain/lowBalance';
import { transfersToCheck } from '@/domain/scam';
import { seesPaymentsFrom, topUpLabel } from '@/domain/topup';
import type { CategoryId, Expense } from '@/domain/types';
import { useI18n, discreetI18n } from '@/i18n';
import { newId, useStore } from '@/store/store';
import { Button, useFontScale } from '@/ui/components';
import { Icon } from '@/ui/Icon';
import { FoundCard, HeroCard, moneyBackTitle, plainText, QuickActions } from '@/ui/hero';
import { FolderChip, IconButton, ListGroup, ListRow, SectionLabel, TxRow } from '@/ui/kit';
import { livesInSpain } from '@/ui/region';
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
/** Lo que se ve en vez de una cantidad en modo discreto. */
const hideMoney = (_cents: number) => '••••';

export default function Home() {
  const { state, dispatch } = useStore();
  const i18n = useI18n();
  const { t, date } = i18n;
  // Modo discreto: «••••» en vez de cantidades; se cambia con el ojo de la tarjeta.
  const hidden = !!state.profile.hideAmounts;
  const money = hidden ? hideMoney : i18n.money;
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
  // «Desde la nómina»: lo gastado desde que el banco avisó de la nómina (hasta 40 días).
  const pay = useMemo(
    () => sinceSalary(state.salary, (from) => {
      const t0 = new Date(from).getTime();
      return state.expenses.reduce((sum, e) => (new Date(e.date).getTime() >= t0 ? sum + cost(e) : sum), 0);
    }),
    [state.salary, state.expenses, cost],
  );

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
  const summary = monthSummary(state);
  // Límite que se ve en la tarjeta: el de la carpeta elegida, o el total del mes (solo el mes actual).
  const limitNow = folder ? budget : offset === 0 ? summary.budget : 0;
  const spain = livesInSpain(state.profile.currency, i18n.lang);
  const found = useMemo(() => findMoneyBack(state, new Date(), { spain }), [state, spain]);
  const foundMoney = foundTotal(found);
  const foundFirst = found.length ? moneyBackTitle(found[0], i18n) : '';
  const overIds = new Set(offset === 0 ? Object.entries(state.budgets).filter(([id, b]) => b && (byFolder.get(id) ?? 0) > b).map(([id]) => id) : []);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: space.lg, paddingBottom: 120, gap: space.lg }}>
        {/* Cabecera: tu inicial y saludo (abre Ajustes) y, a la derecha, Ajustes */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('s2.settings')}
            onPress={() => router.push('/ajustes')}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.md, opacity: pressed ? 0.6 : 1, minHeight: 44, flexShrink: 1 })}
          >
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colors.onPrimary, fontWeight: '800', fontSize: fs(16) }}>{initial}</Text>
            </View>
            <Text numberOfLines={1} style={{ color: colors.text, fontSize: fs(18), fontWeight: '700', flexShrink: 1 }}>
              {plainText(state.profile.name ? t('home.hello', { name: state.profile.name }) : t('home.helloAnon'))}
            </Text>
          </Pressable>
          <IconButton icon="sliders" label={t('s2.settings')} variant="soft" size={40} onPress={() => router.push('/ajustes')} />
        </View>

        {/* La tarjeta del mes: lo gastado, el anillo del límite y lo que puedes gastar hoy */}
        <HeroCard
          top={
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, marginLeft: -space.sm, marginBottom: -space.sm }}>
              <MonthArrow icon="chevronLeft" label={t('s2.prevMonth')} onPress={() => { setOffset(offset + 1); setLimit(PAGE); }} />
              <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: fs(14.5), fontWeight: '600' }}>
                {folder ? `${t(`cat.${folder}`)} · ${monthName}` : t('s2.spentIn', { month: monthName })}
              </Text>
              {offset > 0 ? <MonthArrow icon="chevronRight" label={t('s2.nextMonth')} onPress={() => { setOffset(offset - 1); setLimit(PAGE); }} /> : null}
            </View>
          }
          label={null}
          amount={money(folderTotal)}
          hidden={hidden}
          onToggleHide={() => dispatch({ type: 'setHideAmounts', on: !hidden })}
          hideLabel={hidden ? t('hm.showAmounts') : t('hm.hideAmounts')}
          progress={limitNow ? folderTotal / limitNow : null}
          ringLabel={limitNow ? t('hm.ofBudget', { budget: money(limitNow), left: money(Math.max(0, limitNow - folderTotal)) }) : undefined}
          sub={[limitNow ? (folderTotal > limitNow ? t('hm.overBudget', { amount: money(folderTotal - limitNow), budget: money(limitNow) }) : t('hm.ofBudget', { budget: money(limitNow), left: money(limitNow - folderTotal) })) : '', pay && offset === 0 && !folder ? t('hm.sinceSalary', { date: i18n.date(pay.date, { day: 'numeric', month: 'short' }), amount: money(pay.spent) }) : ''].filter(Boolean).join('\n') || undefined}
          footer={offset === 0 && !folder ? (summary.budget > 0 ? (summary.remaining > 0 ? t('hm.canSpend', { amount: money(summary.dailyAllowance) }) : t('hm.overBudget', { amount: money(-summary.remaining), budget: money(summary.budget) })) : t('hm.setLimit')) : undefined}
          footerRight={offset === 0 && !folder && summary.budget > 0 && summary.remaining > 0 ? t('hm.daysLeft', { count: summary.daysLeft }) : undefined}
          onFooterPress={offset === 0 && !folder && summary.budget <= 0 ? () => router.push('/carpetas') : undefined}
        />

        {offset === 0 && !folder ? (
          <QuickActions
            items={[
              { icon: 'plus', label: t('hm.qaAdd'), onPress: () => router.push('/gasto'), strong: true },
              { icon: 'users', label: t('hm.qaSplit'), onPress: () => router.push('/mesa-nueva') },
              { icon: 'camera', label: t('hm.qaTicket'), onPress: () => router.push('/mesa-nueva?scan=1') },
              { icon: 'folder', label: t('hm.qaFolders'), onPress: () => router.push('/carpetas') },
            ]}
          />
        ) : null}

        {/* «Taimo te ha encontrado…»: dinero a tu favor */}
        {offset === 0 && !folder && found.length ? (
          <FoundCard
            title={t('hm.foundTitle', { count: found.length })}
            subtitle={foundMoney > 0 ? `${money(foundMoney)} · ${foundFirst}` : foundFirst}
            onPress={() => router.push('/devuelve')}
          />
        ) : null}

        {offset === 0 && !folder ? <LowBalanceCard /> : null}
        {offset === 0 && !folder ? <TransferCheck /> : null}
        {offset === 0 && !folder ? <IncomingCheck /> : null}
        {offset === 0 && !folder ? <RefundCheck /> : null}
        {offset === 0 && !folder ? <TopUpCheck /> : null}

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
            <FolderChip label={t('wh.accountsTitle')} icon="card" onPress={() => router.push('/cuentas')} />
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
              <SectionLabel right={<Text style={{ color: colors.textMuted, fontSize: fs(14) }}>{hidden ? money(d.sum) : `−${money(d.sum)}`}</Text>}>{dayLabel(d.key)}</SectionLabel>
              <ListGroup>
                {d.items.map((e) => (
                  <TxRow key={e.id} expense={e} hidden={hidden} />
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

function MonthArrow({ icon, label, onPress }: { icon: 'chevronLeft' | 'chevronRight'; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={8} style={({ pressed }) => ({ width: 36, height: 36, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
      <Icon name={icon} size={18} color="rgba(255,255,255,0.75)" />
    </Pressable>
  );
}

/** «¿Has comprobado este Bizum?»: mucho dinero a alguien a quien nunca habías pagado. */
/** «Revolut: no te llega para lo que viene» (saldo del último aviso frente a los cobros fijos de esa cuenta). */
function LowBalanceCard() {
  const { state, dispatch } = useStore();
  const i18n = useI18n();
  const fs = useFontScale();
  const low = useMemo(() => lowBalances(state)[0], [state.expenses, state.accounts, state.checkedTransfers]);
  if (!low) return null;
  const money = state.profile.hideAmounts ? () => '••••' : i18n.money;
  return (
    <View style={{ padding: space.lg, gap: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: `${colors.warning}66` }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: `${colors.warning}22`, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="wallet" size={20} color={colors.warning} />
        </View>
        <Text style={{ flex: 1, color: colors.text, fontSize: fs(16), fontWeight: '700' }}>{i18n.t('hm.lowTitle', { account: low.account })}</Text>
      </View>
      <Text style={{ color: colors.textMuted, fontSize: fs(14.5), lineHeight: fs(20) }}>
        {i18n.t('hm.lowBody', { balance: money(low.balance), date: i18n.date(low.date, { day: 'numeric', month: 'long' }), names: low.names.join(', '), due: money(low.due) })}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => dispatch({ type: 'checkTransfer', id: low.id })}
        style={({ pressed }) => ({ minHeight: 44, borderRadius: 22, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}
      >
        <Text style={{ color: colors.text, fontSize: fs(15), fontWeight: '600' }}>{i18n.t('hm.lowOk')}</Text>
      </Pressable>
    </View>
  );
}

function TransferCheck() {
  const { state, dispatch } = useStore();
  const i18n = useI18n();
  const fs = useFontScale();
  const e = useMemo(() => transfersToCheck(state.expenses, state.checkedTransfers)[0], [state.expenses, state.checkedTransfers]);
  if (!e) return null;
  return (
    <View style={{ padding: space.lg, gap: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: `${colors.warning}66` }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: `${colors.warning}22`, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="lock" size={20} color={colors.warning} />
        </View>
        <Text style={{ flex: 1, color: colors.text, fontSize: fs(16), fontWeight: '700' }}>{i18n.t('hm.bizumTitle')}</Text>
      </View>
      <Text style={{ color: colors.textMuted, fontSize: fs(14.5), lineHeight: fs(20) }}>
        {i18n.t('hm.bizumBody', { amount: i18n.money(e.amount), name: e.merchant })}
      </Text>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/comprueba')}
          style={({ pressed }) => ({ flex: 1, minHeight: 44, borderRadius: 22, backgroundColor: colors.warning, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}
        >
          <Text style={{ color: colors.bg, fontSize: fs(15), fontWeight: '700' }}>{i18n.t('hm.bizumCheck')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => dispatch({ type: 'checkTransfer', id: e.id })}
          style={({ pressed }) => ({ flex: 1, minHeight: 44, borderRadius: 22, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}
        >
          <Text style={{ color: colors.text, fontSize: fs(15), fontWeight: '600' }}>{i18n.t('hm.bizumKnown')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** «Laura te ha mandado 25 € por Bizum: ¿es lo que te debía en «Piso»?» */
function IncomingCheck() {
  const { state, dispatch } = useStore();
  const i18n = discreetI18n(useI18n(), !!state.profile.hideAmounts);
  const fs = useFontScale();
  const match = useMemo(() => incomingMatch(state), [state]);
  if (!match) return null;
  const settle = () => {
    dispatch({
      type: 'addSettlement',
      settlement: { id: newId(), groupId: match.group.id, from: match.member.id, to: match.me.id, amount: match.amount, date: new Date().toISOString() },
    });
    dispatch({ type: 'checkTransfer', id: match.incoming.id });
  };
  return (
    <View style={{ padding: space.lg, gap: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: `${colors.accent}55` }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="users" size={20} color={colors.onAccent} />
        </View>
        <Text style={{ flex: 1, color: colors.text, fontSize: fs(16), fontWeight: '700' }}>
          {i18n.t(match.incoming.bizum ? 'hm.bizumInTitle' : 'hm.moneyInTitle', { name: match.incoming.from, amount: i18n.money(match.incoming.amount) })}
        </Text>
      </View>
      <Text style={{ color: colors.textMuted, fontSize: fs(14.5), lineHeight: fs(20) }}>{i18n.t('hm.bizumInBody', { group: match.group.name })}</Text>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Pressable
          accessibilityRole="button"
          onPress={settle}
          style={({ pressed }) => ({ flex: 1, minHeight: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}
        >
          <Text style={{ color: colors.onAccent, fontSize: fs(15), fontWeight: '700' }}>{i18n.t('hm.bizumInYes')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => dispatch({ type: 'checkTransfer', id: match.incoming.id })}
          style={({ pressed }) => ({ flex: 1, minHeight: 44, borderRadius: 22, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}
        >
          <Text style={{ color: colors.text, fontSize: fs(15), fontWeight: '600' }}>{i18n.t('hm.bizumInNo')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** «Has pasado 50 € a Revolut. ¿Taimo apunta también lo que pagas con Revolut?» (una vez por destino). */
function TopUpCheck() {
  const { state, dispatch } = useStore();
  const i18n = discreetI18n(useI18n(), !!state.profile.hideAmounts);
  const fs = useFontScale();
  const pending = state.topUps?.[0];
  if (!pending) return null;
  const name = pending.key === 'card' ? i18n.t('hm.topUpOwnCard') : topUpLabel(pending.key, pending.name);
  const total = (state.topUps ?? []).filter((x) => x.key === pending.key).reduce((s, x) => s + x.amount, 0);
  const seen = seesPaymentsFrom(state.expenses, pending.key);
  const answer = (choice: 'track' | 'spend') =>
    dispatch({ type: 'answerTopUp', key: pending.key, choice, label: pending.key === 'card' ? i18n.t('hm.topUpCardExpense') : name, name: pending.name });
  const btn = (primary: boolean) => ({ pressed }: { pressed: boolean }) => ({
    minHeight: 44, paddingHorizontal: space.md, borderRadius: 22, backgroundColor: primary ? colors.accent : colors.surfaceAlt, alignItems: 'center' as const, justifyContent: 'center' as const, opacity: pressed ? 0.75 : 1,
  });
  return (
    <View style={{ padding: space.lg, gap: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: `${colors.accent}55` }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="repeat" size={20} color={colors.onAccent} />
        </View>
        <Text style={{ flex: 1, color: colors.text, fontSize: fs(16), fontWeight: '700' }}>{i18n.t('hm.topUpTitle', { amount: i18n.money(total), name })}</Text>
      </View>
      <Text style={{ color: colors.textMuted, fontSize: fs(14.5), lineHeight: fs(20) }}>
        {i18n.t('hm.topUpBody', { name })}
        {seen ? ` ${i18n.t('hm.topUpSeen', { name })}` : ''}
      </Text>
      <View style={{ gap: space.sm }}>
        <Pressable accessibilityRole="button" onPress={() => answer('track')} style={btn(seen)}>
          <Text style={{ color: seen ? colors.onAccent : colors.text, fontSize: fs(15), fontWeight: '700' }}>{i18n.t('hm.topUpTrack')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => answer('spend')} style={btn(false)}>
          <Text style={{ color: colors.text, fontSize: fs(15), fontWeight: '700' }}>{i18n.t('hm.topUpSpend')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function RefundCheck() {
  const { state, dispatch } = useStore();
  const i18n = discreetI18n(useI18n(), !!state.profile.hideAmounts);
  const fs = useFontScale();
  const match = useMemo(() => refundMatch(state), [state]);
  if (!match) return null;
  const { refund, expense } = match;
  const apply = () => {
    const left = expense.amount - refund.amount;
    if (left <= 0) dispatch({ type: 'deleteExpense', id: expense.id });
    else dispatch({ type: 'updateExpense', expense: { ...expense, amount: left } });
    dispatch({ type: 'checkTransfer', id: refund.id });
  };
  return (
    <View style={{ padding: space.lg, gap: space.md, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: `${colors.accent}55` }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="card" size={20} color={colors.onAccent} />
        </View>
        <Text style={{ flex: 1, color: colors.text, fontSize: fs(16), fontWeight: '700' }}>
          {i18n.t('hm.refundTitle', { shop: tidyMerchant(refund.from), amount: i18n.money(refund.amount) })}
        </Text>
      </View>
      <Text style={{ color: colors.textMuted, fontSize: fs(14.5), lineHeight: fs(20) }}>
        {i18n.t('hm.refundBody', { paid: i18n.money(expense.amount), date: i18n.date(expense.date, { day: 'numeric', month: 'short' }) })}
      </Text>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <Pressable
          accessibilityRole="button"
          onPress={apply}
          style={({ pressed }) => ({ flex: 1, minHeight: 44, borderRadius: 22, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}
        >
          <Text style={{ color: colors.onAccent, fontSize: fs(15), fontWeight: '700' }}>{i18n.t('hm.refundYes')}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => dispatch({ type: 'checkTransfer', id: refund.id })}
          style={({ pressed }) => ({ flex: 1, minHeight: 44, borderRadius: 22, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}
        >
          <Text style={{ color: colors.text, fontSize: fs(15), fontWeight: '600' }}>{i18n.t('hm.refundNo')}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function SubscriptionsRow() {
  const { state } = useStore();
  const i18n = useI18n();
  const { t } = i18n;
  const money = state.profile.hideAmounts ? hideMoney : i18n.money;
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


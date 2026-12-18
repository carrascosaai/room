import * as Clipboard from 'expo-clipboard';
import * as Linking from 'expo-linking';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { parseAmount } from '@/domain/money';
import { findMoneyBack, foundTotal, isTaxKind, recoveredTotal, type MoneyBack } from '@/domain/moneyback';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';
import { Button, Input, useFontScale } from '@/ui/components';
import { confirm } from '@/ui/confirm';
import { HeroCard, moneyBackText, plainText } from '@/ui/hero';
import { Icon, type IconName } from '@/ui/Icon';
import { Header } from '@/ui/kit';
import { livesInSpain } from '@/ui/region';
import { colors, radius, space } from '@/ui/theme';

const ICON: Record<MoneyBack['kind'], IconName> = {
  double: 'repeat',
  priceUp: 'zap',
  newSub: 'bell',
  returnWindow: 'bag',
  flight: 'plane',
  warranty: 'check',
  bankFee: 'card',
  overlap: 'repeat',
  transitPass: 'ticket',
  taxDonation: 'heart',
  taxNursery: 'baby',
  taxSchool: 'graduation',
  taxSport: 'activity',
  taxRent: 'home',
};

const RENTA_WEB = 'https://sede.agenciatributaria.gob.es/Sede/Renta.html';

const plain = plainText;

/**
 * «Dinero que es tuyo»: cobros repetidos, suscripciones que suben o que acaban
 * de empezar a cobrar, plazos para devolver, vuelos, garantías y, en España,
 * lo que puede desgravar en la Renta. Arriba, lo que Taimo ha encontrado.
 */
export default function Devuelve() {
  const { state, dispatch } = useStore();
  const i18n = useI18n();
  const { t, money, date } = i18n;
  const fs = useFontScale();
  const [note, setNote] = useState<string | null>(null);
  // Vuelo: cuánto te han pagado de verdad (lo escribe la persona; no nos lo inventamos).
  const [paidFor, setPaidFor] = useState<string | null>(null);
  const [paidText, setPaidText] = useState('');
  const items = findMoneyBack(state, new Date(), { spain: livesInSpain(state.profile.currency, i18n.lang) });
  const saved = recoveredTotal(state);
  const found = foundTotal(items);
  const search = (q: string) => Linking.openURL(`https://www.google.com/search?q=${encodeURIComponent(q)}`).catch(() => {});

  const text = (m: MoneyBack) => moneyBackText(m, i18n);

  async function copyClaim(m: MoneyBack) {
    const e = state.expenses.find((x) => x.id === m.expenseId);
    const message = t('back.claimMessage', { merchant: m.merchant, amount: money(m.amount), date: e ? date(e.date, { day: 'numeric', month: 'long' }) : '' });
    await Clipboard.setStringAsync(message).catch(() => {});
    setNote(t('back.claimCopied'));
  }

  const recovered = (m: MoneyBack, amount = m.amount) => dispatch({ type: 'moneyBackRecovered', id: m.id, amount });
  const dismiss = (m: MoneyBack) => dispatch({ type: 'moneyBackDismiss', id: m.id });

  /** Cobro repetido devuelto: se quita el cobro de más para que el presupuesto cuadre. */
  function doubleRefunded(m: MoneyBack) {
    const e = m.expenseId ? state.expenses.find((x) => x.id === m.expenseId) : undefined;
    if (!e) return recovered(m);
    confirm(t('fixa.refundConfirm', { merchant: m.merchant, amount: money(m.amount) }), t('common.cancel'), t('fixa.refundOk'), () => {
      recovered(m);
      dispatch({ type: 'deleteExpense', id: e.id });
      setNote(t('fixa.refundDone', { amount: money(m.amount) }));
    });
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ paddingHorizontal: space.lg }}>
        <Header back title={t('back.title')} />
      </View>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: space.xxl }}>
        <HeroCard
          label={items.length ? t('hm.foundTitle', { count: items.length }) : t('back.title')}
          amount={money(found)}
          sub={saved.total > 0 ? t('hm.foundRecovered', { amount: money(saved.total) }) : t('back.desc')}
          progress={null}
        />

        {note ? (
          <View style={{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, borderWidth: 1, borderColor: `${colors.success}55` }}>
            <Text style={{ color: colors.success, fontSize: fs(15.5) }}>{note}</Text>
          </View>
        ) : null}

        {items.length === 0 ? (
          <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xl, paddingHorizontal: space.lg }}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="search" size={24} color={colors.textMuted} />
            </View>
            <Text style={{ color: colors.textMuted, fontSize: fs(15), textAlign: 'center', lineHeight: fs(21) }}>{t('back.empty')}</Text>
          </View>
        ) : null}

        {items.map((m) => {
          const { title, body } = text(m);
          const warn = m.kind === 'double';
          return (
            <View key={m.id} style={{ backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, gap: space.md, borderWidth: 1, borderColor: warn ? `${colors.warning}88` : colors.border }}>
              <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
                <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: warn ? `${colors.warning}22` : `${colors.accent}22`, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={ICON[m.kind]} size={20} color={warn ? colors.warning : colors.accent} />
                </View>
                <View style={{ flex: 1, gap: space.xs }}>
                  <Text style={{ color: colors.text, fontSize: fs(16.5), fontWeight: '700' }}>{title}</Text>
                  <Text style={{ color: colors.textMuted, fontSize: fs(14.5), lineHeight: fs(21) }}>{body}</Text>
                </View>
              </View>
              {m.kind === 'double' ? (
                <>
                  <Button label={plain(t('back.copyClaim'))} onPress={() => copyClaim(m)} />
                  <Button label={plain(t('back.gotIt'))} variant="secondary" onPress={() => doubleRefunded(m)} />
                </>
              ) : null}
              {m.kind === 'priceUp' || m.kind === 'newSub' || m.kind === 'overlap' ? (
                <>
                  <Button label={t('back.howCancel')} onPress={() => search(t('back.searchCancel', { merchant: m.merchant }))} />
                  <Button label={plain(t('back.cancelled'))} variant="secondary" onPress={() => recovered(m)} />
                </>
              ) : null}
              {m.kind === 'bankFee' ? (
                <>
                  <Button label={t('back.howClaim')} onPress={() => search(t('back.searchFee', { merchant: m.merchant }))} />
                  <Button label={plain(t('back.feeBack'))} variant="secondary" onPress={() => recovered(m)} />
                </>
              ) : null}
              {m.kind === 'transitPass' ? (
                <Button label={t('back.passSearch')} onPress={() => search(t('back.searchPass', { merchant: m.merchant }))} />
              ) : null}
              {m.kind === 'returnWindow' ? <Button label={plain(t('back.returned'))} variant="secondary" onPress={() => recovered(m)} /> : null}
              {m.kind === 'flight' ? (
                <>
                  <Button label={t('back.howClaim')} onPress={() => search(t('back.searchFlight', { merchant: m.merchant }))} />
                  {paidFor === m.id ? (
                    <>
                      <Input label={t('misc.flightHowMuch')} keyboardType="decimal-pad" placeholder={money(0)} value={paidText} onChangeText={setPaidText} />
                      <Button
                        label={t('common.save')}
                        onPress={() => {
                          recovered(m, parseAmount(paidText) ?? 0);
                          setPaidFor(null);
                          setPaidText('');
                        }}
                      />
                    </>
                  ) : (
                    <Button label={plain(t('back.flightPaid'))} variant="secondary" onPress={() => setPaidFor(m.id)} />
                  )}
                </>
              ) : null}
              {isTaxKind(m.kind) ? <Button label={t('hm.taxCheck')} variant="secondary" onPress={() => Linking.openURL(RENTA_WEB).catch(() => {})} /> : null}
              <Button label={m.kind === 'warranty' || isTaxKind(m.kind) ? t('back.hide') : t('back.notIssue')} variant="ghost" onPress={() => dismiss(m)} />
            </View>
          );
        })}
        {items.some((m) => isTaxKind(m.kind)) ? <Text style={{ color: colors.textFaint, fontSize: fs(13), textAlign: 'center', lineHeight: fs(18) }}>{t('hm.taxNote')}</Text> : null}
        <View style={{ flexDirection: 'row', gap: space.sm, justifyContent: 'center', alignItems: 'center' }}>
          <Icon name="lock" size={14} color={colors.textFaint} />
          <Text style={{ color: colors.textFaint, fontSize: fs(13), textAlign: 'center', flexShrink: 1 }}>{plain(t('back.privacy'))}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

import { Stack } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { knownAccounts, ownerTotals } from '@/domain/budget';
import { topUpLabel } from '@/domain/topup';
import type { Whose } from '@/domain/types';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';
import { useFontScale } from '@/ui/components';
import { Icon } from '@/ui/Icon';
import { Header, ListGroup, SectionLabel } from '@/ui/kit';
import { colors, radius, space } from '@/ui/theme';

const OWNERS: (Whose | undefined)[] = [undefined, 'half', 'work'];

/**
 * Tus cuentas y tarjetas: di de quién es cada una (tuya, a medias o de la
 * empresa) y Taimo lo aplica solo a cada pago que llegue de ella. Arriba, lo
 * del mes separado y todo junto.
 */
export default function Cuentas() {
  const { state, dispatch } = useStore();
  const { t, money, date } = useI18n();
  const fs = useFontScale();
  const month = new Date().toISOString().slice(0, 7);
  const totals = useMemo(() => ownerTotals(state.expenses, month), [state.expenses, month]);
  const accounts = useMemo(() => knownAccounts(state), [state.expenses, state.accounts]);
  const topUps = Object.entries(state.topUpRules ?? {});
  const ownerLabel = (w: Whose | undefined) => t(w === 'half' ? 'wh.half' : w === 'work' ? 'wh.work' : 'wh.mine');

  const rows: [string, string, string?][] = [
    [t('wh.mine'), money(totals.mine)],
    [t('wh.half'), money(totals.halfTotal), totals.halfTotal ? t('wh.yourPart', { amount: money(totals.halfMine) }) : undefined],
    [t('wh.work'), money(totals.work)],
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ paddingHorizontal: space.lg }}>
        <Header back title={t('wh.accountsTitle')} />
      </View>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.xl, paddingBottom: space.xxl }}>
        <View style={{ backgroundColor: colors.hero, borderRadius: 28, padding: space.lg, gap: space.md, borderWidth: 1, borderColor: colors.border }}>
          <Text style={{ color: '#A7ADBB', fontSize: fs(14), fontWeight: '600' }}>{t('wh.thisMonth')}</Text>
          {rows.map(([label, value, sub]) => (
            <View key={label} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View>
                <Text style={{ color: '#FFFFFF', fontSize: fs(16), fontWeight: '600' }}>{label}</Text>
                {sub ? <Text style={{ color: '#A7ADBB', fontSize: fs(13) }}>{sub}</Text> : null}
              </View>
              <Text style={{ color: '#FFFFFF', fontSize: fs(17), fontWeight: '700' }}>{value}</Text>
            </View>
          ))}
          <View style={{ height: 1, backgroundColor: '#23262E' }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ color: colors.accent, fontSize: fs(16), fontWeight: '700' }}>{t('wh.allTogether')}</Text>
            <Text style={{ color: colors.accent, fontSize: fs(20), fontWeight: '800' }}>{money(totals.all)}</Text>
          </View>
        </View>

        <View style={{ gap: space.md }}>
          <SectionLabel>{t('wh.yourAccounts')}</SectionLabel>
          {accounts.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: fs(14.5), lineHeight: 21 }}>{t('wh.noAccounts')}</Text>
          ) : (
            <ListGroup>
              {accounts.map((a) => (
                <View key={a.name} style={{ padding: space.lg, gap: space.sm }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="card" size={18} color={colors.text} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.text, fontSize: fs(16), fontWeight: '600' }} numberOfLines={1}>{a.name}</Text>
                      <Text style={{ color: colors.textMuted, fontSize: fs(13) }}>{t('s2.folderCount', { count: a.count })}</Text>
                      {a.balance && Number.isInteger(a.balance.amount) ? (
                        <Text style={{ color: a.balance.amount < 0 ? colors.danger : colors.accent, fontSize: fs(13.5), fontWeight: '600' }}>
                          {t('wh.balanceLine', { amount: state.profile.hideAmounts ? '••••' : money(a.balance.amount), date: date(a.balance.date, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) })}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                    {OWNERS.map((w) => {
                      const sel = a.whose === w;
                      return (
                        <Pressable
                          key={w ?? 'mine'}
                          accessibilityRole="button"
                          accessibilityState={{ selected: sel }}
                          onPress={() => dispatch({ type: 'setAccountWhose', account: a.name, whose: w })}
                          style={({ pressed }) => ({ paddingHorizontal: 14, minHeight: 38, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: sel ? colors.text : colors.surfaceAlt, opacity: pressed ? 0.7 : 1 })}
                        >
                          <Text style={{ color: sel ? colors.bg : colors.text, fontSize: fs(14), fontWeight: '600' }}>{ownerLabel(w)}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </ListGroup>
          )}
          <Text style={{ color: colors.textMuted, fontSize: fs(13.5), lineHeight: 20 }}>{t('wh.accountsHelp')}</Text>
        </View>

        {topUps.length ? (
          <View style={{ gap: space.md }}>
            <SectionLabel>{t('hm.topUpRulesTitle')}</SectionLabel>
            <ListGroup>
              {topUps.map(([key, rule]) => (
                <View key={key} style={{ padding: space.lg, gap: space.sm }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                    <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="repeat" size={18} color={colors.text} />
                    </View>
                    <Text style={{ flex: 1, color: colors.text, fontSize: fs(16), fontWeight: '600' }} numberOfLines={1}>
                      {key === 'card' ? t('hm.topUpOwnCard').replace(/^\p{Ll}/u, (c) => c.toUpperCase()) : topUpLabel(key, rule.name)}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
                    {(['track', 'spend'] as const).map((c) => {
                      const sel = rule.choice === c;
                      return (
                        <Pressable
                          key={c}
                          accessibilityRole="button"
                          accessibilityState={{ selected: sel }}
                          onPress={() => dispatch({ type: 'setTopUpRule', key, choice: c })}
                          style={({ pressed }) => ({ paddingHorizontal: 14, minHeight: 38, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: sel ? colors.text : colors.surfaceAlt, opacity: pressed ? 0.7 : 1 })}
                        >
                          <Text style={{ color: sel ? colors.bg : colors.text, fontSize: fs(14), fontWeight: '600' }}>{t(c === 'track' ? 'hm.topUpTrackShort' : 'hm.topUpSpendShort')}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </ListGroup>
            <Text style={{ color: colors.textMuted, fontSize: fs(13.5), lineHeight: 20 }}>{t('hm.topUpRulesHint')}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

import { Stack } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { detectSubscriptions, nextCharge } from '@/domain/insights';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';
import { CategoryBadge, useFontScale } from '@/ui/components';
import { BigAmount, Header, ListGroup, ListRow } from '@/ui/kit';
import { colors, space } from '@/ui/theme';

/**
 * Tus suscripciones: cobros que se repiten cada mes (Netflix, Spotify, gimnasio,
 * móvil…), sacados solos de tus pagos. Cuánto suman al mes y al año, y cuándo
 * llega el próximo cobro de cada una.
 */
export default function Suscripciones() {
  const { state } = useStore();
  const { t, money, date } = useI18n();
  const fs = useFontScale();
  const subs = useMemo(() => detectSubscriptions(state.expenses), [state.expenses]);
  const monthly = subs.reduce((s, x) => s + x.monthly, 0);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ paddingHorizontal: space.lg }}>
        <Header back title={t('ins.subsTitle')} />
      </View>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.xl, paddingBottom: space.xxl }}>
        <View style={{ gap: space.xs }}>
          <BigAmount text={money(monthly)} size={40} />
          <Text style={{ color: colors.textMuted, fontSize: fs(15) }}>{t('ins.subsTotal', { month: money(monthly), year: money(monthly * 12) })}</Text>
        </View>
        <Text style={{ color: colors.textMuted, fontSize: fs(15), lineHeight: fs(21) }}>{t('ins.subsHint')}</Text>
        {subs.length ? (
          <ListGroup>
            {subs.map((s) => (
              <ListRow
                key={s.merchant}
                leading={<CategoryBadge id={s.category} size={40} />}
                title={s.merchant}
                subtitle={t('subx.next', { date: date(nextCharge(s), { day: 'numeric', month: 'short' }) })}
                value={t('ins.subsMonthly', { amount: money(s.monthly) })}
              />
            ))}
          </ListGroup>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

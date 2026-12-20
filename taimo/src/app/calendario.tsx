import { Stack } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { chargesWithin, leftAfterCharges, upcomingCharges } from '@/domain/calendar';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';
import { Card, CategoryBadge, Empty, useFontScale } from '@/ui/components';
import { BigAmount, Header, ListGroup, ListRow } from '@/ui/kit';
import { colors, space } from '@/ui/theme';

const DAY = 86_400_000;

/**
 * Calendario de recibos: lo que te van a cobrar en los próximos 30 días
 * (suscripciones que Taimo ha visto repetirse y tu parte de los gastos fijos
 * de tus grupos) y cuánto te quedará del mes después de pagarlo.
 */
export default function Calendario() {
  const { state } = useStore();
  const { t, money, date } = useI18n();
  const fs = useFontScale();
  const today = new Date();
  const charges = upcomingCharges(state, today, 30);
  const total = chargesWithin(charges, today, 30).total;
  const after = leftAfterCharges(state, charges, today);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();

  function when(iso: string): string {
    const d = new Date(iso);
    const days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() - start) / DAY);
    if (days === 0) return t('cal.today');
    if (days === 1) return t('cal.tomorrow');
    return t('cal.inDays', { count: days });
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ paddingHorizontal: space.lg }}>
        <Header back title={t('cal.title')} />
      </View>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.xl, paddingBottom: space.xxl }}>
        <View style={{ gap: space.xs }}>
          <Text style={{ color: colors.textMuted, fontSize: fs(15) }}>{t('cal.intro')}</Text>
          <BigAmount text={money(total)} size={40} />
          {after !== null && charges.length > 0 ? (
            <Text style={{ color: after < 0 ? colors.danger : colors.textMuted, fontSize: fs(15), lineHeight: fs(21) }}>
              {after >= 0 ? t('cal.leftAfter', { amount: money(after) }) : t('cal.leftAfterOver', { amount: money(-after) })}
            </Text>
          ) : null}
        </View>

        {charges.length === 0 ? (
          <Card>
            <Empty emoji="📅" text={t('cal.empty')} />
          </Card>
        ) : (
          <ListGroup>
            {charges.map((c) => (
              <ListRow
                key={c.id}
                leading={
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                    <View style={{ width: 40, alignItems: 'center' }}>
                      <Text style={{ color: colors.text, fontSize: fs(20), fontWeight: '700' }}>{new Date(c.date).getDate()}</Text>
                      <Text style={{ color: colors.textMuted, fontSize: fs(12.5) }}>{date(c.date, { month: 'short' })}</Text>
                    </View>
                    <CategoryBadge id={c.category} size={36} />
                  </View>
                }
                title={c.name}
                subtitle={`${when(c.date)} · ${c.kind === 'group' ? t('cal.group', { group: c.group ?? '' }) : t('cal.monthly')}`}
                value={money(c.amount)}
                valueColor={colors.text}
              />
            ))}
          </ListGroup>
        )}
        <Text style={{ color: colors.textFaint, fontSize: fs(13.5), textAlign: 'center', lineHeight: fs(19) }}>{t('cal.note')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

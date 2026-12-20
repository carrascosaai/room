import * as Clipboard from 'expo-clipboard';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, ScrollView, Share, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { category } from '@/domain/categories';
import { monthRecap } from '@/domain/insights';
import { changePct, changeText } from '@/domain/stats';
import { isRecapSeason } from '@/domain/yearRecap';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';
import { Button, CategoryBadge, Muted, Notice } from '@/ui/components';
import type { IconName } from '@/ui/Icon';
import { BigAmount, Header, ListGroup, ListRow } from '@/ui/kit';
import { colors, space } from '@/ui/theme';

/** «Tu octubre en Taimo»: el resumen del mes para verlo y compartirlo. */
export default function Recap() {
  const { month: param } = useLocalSearchParams<{ month?: string }>();
  const { state } = useStore();
  const i18n = useI18n();
  const { t, money, date } = i18n;
  const [copied, setCopied] = useState(false);
  const [y, m] = (param ?? '').split('-').map(Number);
  const month = y && m ? new Date(y, m - 1, 1) : new Date();
  const r = monthRecap(state, month);
  const monthName = date(r.month, { month: 'long' });
  const change = changePct(r.spent, r.previous || null);
  const dm = (d: Date) => date(d, { day: 'numeric', month: 'short' });

  // Cada línea lleva un emoji (para el texto que se comparte) y un icono (para la pantalla).
  const lines: { emoji: string; icon: IconName; text: string; top?: boolean }[] = [
    ...(change !== null
      ? [
          {
            emoji: change > 0 ? '📈' : '📉',
            icon: 'activity' as IconName,
            // Mes sin terminar: contra los mismos días del anterior («frente a 1–14 sept»), como en Resumen.
            text: r.partial
              ? t('ins.vsRange', { change: changeText(r.spent, r.previous || null, money)!, range: `${dm(r.previousRange.start)}–${dm(new Date(r.previousRange.end.getTime() - 1))}` })
              : t('recap.vs', { change: changeText(r.spent, r.previous || null, money)! }),
          },
        ]
      : []),
    ...(r.top ? [{ emoji: category(r.top.category).emoji, icon: 'folder' as IconName, top: true, text: t('recap.top', { category: t(`cat.${r.top.category}`), amount: money(r.top.total) }) }] : []),
    ...(r.biggestDay ? [{ emoji: '📅', icon: 'list' as IconName, text: t('recap.day', { date: date(r.biggestDay.date, { weekday: 'long', day: 'numeric' }), amount: money(r.biggestDay.total) }) }] : []),
    // Hasta que no acaba el mes no se celebra: se dice lo que queda.
    ...(r.budget > 0
      ? [r.spent <= r.budget
          ? r.partial
            ? { emoji: '💰', icon: 'check' as IconName, text: t('fixa.budgetLeftSoFar', { amount: money(r.budget - r.spent) }) }
            : { emoji: '🏆', icon: 'check' as IconName, text: t('recap.under', { amount: money(r.budget - r.spent) }) }
          : r.partial
            ? { emoji: '⚠️', icon: 'info' as IconName, text: t('fixa.budgetOverSoFar', { amount: money(r.spent - r.budget) }) }
            : { emoji: '⚠️', icon: 'info' as IconName, text: t('recap.over', { amount: money(r.spent - r.budget) }) }]
      : []),
    ...(r.shared > 0 ? [{ emoji: '👥', icon: 'users' as IconName, text: t('recap.shared', { amount: money(r.shared) }) }] : []),
    { emoji: '🧾', icon: 'receipt' as IconName, text: t('recap.count', { count: r.count }) },
    ...(r.auto > 0 ? [{ emoji: '📲', icon: 'zap' as IconName, text: t('recap.auto', { count: r.auto }) }] : []),
  ];
  const title = t('recap.title', { month: monthName });

  async function share() {
    const message = [title, '', `💸 ${t('recap.spent', { amount: money(r.spent) })}`, ...lines.map((l) => `${l.emoji} ${l.text}`), '', t('pay.madeWith')].join('\n');
    if (Platform.OS === 'web') {
      await Clipboard.setStringAsync(message).catch(() => {});
      setCopied(true);
    } else await Share.share({ message });
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ paddingHorizontal: space.lg }}>
        <Header back title={title} />
      </View>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.xl, paddingBottom: space.xxl }}>
        <View style={{ gap: space.xs }}>
          <Text style={{ color: colors.textMuted, fontSize: 15 }}>{t('s2.spentIn', { month: monthName })}</Text>
          <BigAmount text={money(r.spent)} />
        </View>
        {r.count > 0 ? (
          <ListGroup>
            {lines.map((l) => (
              <ListRow key={l.text} icon={l.icon} leading={l.top && r.top ? <CategoryBadge id={r.top.category} size={36} /> : undefined} title={l.text} titleLines={3} />
            ))}
          </ListGroup>
        ) : (
          <Muted>{t('home.empty')}</Muted>
        )}
        <Button label={t('recap.share')} onPress={() => share().catch(() => {})} />
        {copied ? <Notice text={t('fixa.messageCopied')} /> : null}
        {/* En diciembre y enero, el resumen del año entero está a un toque. */}
        {isRecapSeason() ? <Button label={t('year.moreTitle')} variant="secondary" onPress={() => router.push('/tu-ano')} /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

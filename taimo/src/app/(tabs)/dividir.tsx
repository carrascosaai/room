import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { billTotal, tableUnpaid } from '@/domain/table';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';
import { Button, useFontScale } from '@/ui/components';
import { Icon, type IconName } from '@/ui/Icon';
import { Glow } from '@/ui/hero';
import { Header, ListGroup, ListRow, SectionLabel } from '@/ui/kit';
import { colors, radius, space } from '@/ui/theme';

/**
 * «Paga tu parte»: haces una foto al ticket, enseñas un QR y cada amigo, sin
 * instalar nada, marca lo suyo y te paga por Bizum. Aquí empiezas una y ves las últimas.
 */
export default function Dividir() {
  const { state } = useStore();
  const { t, moneyIn, date } = useI18n();
  const fs = useFontScale();
  const tables = state.groups
    .filter((g) => g.table)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 20);
  const shared = state.groups.filter((g) => !g.table);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 120 }}>
        <Header title={t('s2.splitTitle')} />

        <View style={{ backgroundColor: colors.surface, borderRadius: 28, padding: space.xl, gap: space.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
          <Glow />
          <View style={{ gap: space.md }}>
            <Step icon="camera" title={t('s2.step1')} text={t('s2.step1Text')} />
            <Step icon="qr" title={t('s2.step2')} text={t('s2.step2Text')} />
            <Step icon="check" title={t('s2.step3')} text={t('s2.step3Text')} />
          </View>
          <Button label={t('s2.scanTicket')} onPress={() => router.push({ pathname: '/mesa-nueva', params: { scan: '1' } })} />
          <Button label={t('s2.noTicket')} variant="ghost" onPress={() => router.push('/mesa-nueva')} />
        </View>

        {tables.length ? (
          <>
            <SectionLabel>{t('s2.recentSplits')}</SectionLabel>
            <ListGroup>
              {tables.map((g) => {
                const left = tableUnpaid(g, state.settlements);
                return (
                  <ListRow
                    key={g.id}
                    icon="receipt"
                    title={g.table!.m || g.name}
                    subtitle={`${date(g.createdAt, { day: 'numeric', month: 'short' })} · ${left ? t('s2.pending', { count: left }) : t('s2.allPaid')}`}
                    value={moneyIn(billTotal(g.table!), g.table!.c)}
                    valueColor={left ? colors.text : colors.success}
                    onPress={() => router.push({ pathname: '/mesa-nueva', params: { groupId: g.id } })}
                  />
                );
              })}
            </ListGroup>
          </>
        ) : null}
        {/* Gastos compartidos de siempre: pareja, piso, viaje (quién debe a quién). */}
        <SectionLabel>{t('s2.sharedTitle')}</SectionLabel>
        <ListGroup>
          {shared.map((g) => (
            <ListRow key={g.id} icon={g.kind === 'trip' ? 'plane' : g.kind === 'couple' ? 'heart' : g.kind === 'flat' ? 'home' : 'users'} title={g.name} subtitle={t('s2.members', { count: g.members.length })} onPress={() => router.push({ pathname: '/group/[id]', params: { id: g.id } })} />
          ))}
          <ListRow icon="plus" title={t('s2.newShared')} subtitle={shared.length ? undefined : t('s2.newSharedText')} onPress={() => router.push('/group/new')} />
        </ListGroup>

        {!state.profile.payment?.bizum && !state.profile.payment?.iban && !state.profile.payment?.paypal && !state.profile.payment?.revolut ? (
          <ListGroup>
            <ListRow icon="cash" title={t('s2.howPaid')} subtitle={t('s2.howPaidText')} onPress={() => router.push('/ajustes')} />
          </ListGroup>
        ) : null}
        <Text style={{ color: colors.textFaint, fontSize: fs(13), textAlign: 'center', paddingHorizontal: space.lg }}>{t('s2.splitFoot')}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Step({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  const fs = useFontScale();
  return (
    <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={20} color={colors.primary} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: colors.text, fontSize: fs(15.5), fontWeight: '600' }}>{title}</Text>
        <Text style={{ color: colors.textMuted, fontSize: fs(13.5), lineHeight: fs(18) }}>{text}</Text>
      </View>
    </View>
  );
}

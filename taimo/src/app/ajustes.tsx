import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { canLock, unlock } from '@/auth/lock';
import { BetaSetting } from '@/beta/BetaAsk';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';
import { useFontScale } from '@/ui/components';
import { Header, ListGroup, ListRow, SectionLabel } from '@/ui/kit';
import { colors, radius, space } from '@/ui/theme';

/** Ajustes sencillos: tu nombre, cómo te pagan, la detección automática y poco más. */
export default function Ajustes() {
  const { state, dispatch } = useStore();
  const [lockMessage, setLockMessage] = useState<string | null>(null);
  async function toggleLock() {
    setLockMessage(null);
    if (state.profile.lock) {
      // Para quitarlo, también hay que demostrar que eres tú.
      if (await unlock(t('lock.reason'))) dispatch({ type: 'setLock', lock: false });
      return;
    }
    if (!(await canLock())) {
      setLockMessage(t('lock.unavailable'));
      return;
    }
    if (await unlock(t('lock.reason'))) dispatch({ type: 'setLock', lock: true });
  }
  const { t } = useI18n();
  const fs = useFontScale();
  const [name, setName] = useState(state.profile.name ?? '');
  const [pay, setPay] = useState(state.profile.payment ?? {});
  const savePay = () => dispatch({ type: 'setPayment', payment: Object.fromEntries(Object.entries(pay).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v])) });
  const field = { backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: space.lg, minHeight: 52, color: colors.text, fontSize: fs(16) } as const;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 80 }} keyboardShouldPersistTaps="handled">
        <Header back title={t('s2.settings')} />

        <SectionLabel>{t('s2.yourName')}</SectionLabel>
        <TextInput
          value={name}
          onChangeText={setName}
          onBlur={() => dispatch({ type: 'setProfileName', name: name.trim() })}
          placeholder={t('s2.yourNamePh')}
          placeholderTextColor={colors.textFaint}
          autoCapitalize="words"
          maxLength={40}
          accessibilityLabel={t('s2.yourName')}
          style={field}
        />

        <SectionLabel>{t('s2.payments')}</SectionLabel>
        <ListGroup>
          <ListRow icon="zap" title={t('s2.autoTitle')} subtitle={Platform.OS === 'ios' ? t('s2.autoIos') : t('s2.autoSub')} onPress={() => router.push('/automation')} />
          <ListRow icon="folder" title={t('s2.folders')} subtitle={t('s2.foldersSub')} onPress={() => router.push('/carpetas')} />
          <ListRow icon="card" title={t('wh.accountsTitle')} subtitle={t('wh.accountsSub')} onPress={() => router.push('/cuentas')} />
        </ListGroup>

        {/* Que nadie que coja tu móvil vea tu dinero. */}
        {Platform.OS !== 'web' ? (
          <ListGroup>
            <ListRow
              icon="lock"
              title={t('lock.title')}
              subtitle={lockMessage ?? t('lock.text')}
              chevron={false}
              onPress={() => toggleLock().catch(() => {})}
              trailing={<Switch accessibilityLabel={t('lock.title')} value={!!state.profile.lock} onValueChange={() => toggleLock().catch(() => {})} trackColor={{ true: colors.primary, false: colors.border }} />}
            />
          </ListGroup>
        ) : null}

        <SectionLabel>{t('s2.howPaid')}</SectionLabel>
        <Text style={{ color: colors.textMuted, fontSize: fs(13.5), marginTop: -space.sm, paddingHorizontal: space.xs }}>{t('s2.howPaidText')}</Text>
        <View style={{ gap: space.sm }}>
          <TextInput value={pay.bizum ?? ''} onChangeText={(v) => setPay((p) => ({ ...p, bizum: v }))} onBlur={savePay} keyboardType="phone-pad" placeholder={`${t('pay.bizum')} · 600 000 000`} placeholderTextColor={colors.textFaint} accessibilityLabel={t('pay.bizum')} style={field} />
          <TextInput value={pay.iban ?? ''} onChangeText={(v) => setPay((p) => ({ ...p, iban: v }))} onBlur={savePay} autoCapitalize="characters" autoCorrect={false} placeholder={`${t('pay.iban')} · ES00 0000…`} placeholderTextColor={colors.textFaint} accessibilityLabel={t('pay.iban')} style={field} />
          <TextInput value={pay.paypal ?? ''} onChangeText={(v) => setPay((p) => ({ ...p, paypal: v }))} onBlur={savePay} autoCapitalize="none" autoCorrect={false} placeholder={`${t('pay.paypal')} · paypal.me/…`} placeholderTextColor={colors.textFaint} accessibilityLabel={t('pay.paypal')} style={field} />
          <TextInput value={pay.revolut ?? ''} onChangeText={(v) => setPay((p) => ({ ...p, revolut: v }))} onBlur={savePay} autoCapitalize="none" autoCorrect={false} placeholder={`${t('pay.revolut')} · @…`} placeholderTextColor={colors.textFaint} accessibilityLabel={t('pay.revolut')} style={field} />
        </View>

        <SectionLabel>{t('s2.app')}</SectionLabel>
        <ListGroup>
          <ListRow icon="globe" title={t('s2.language')} onPress={() => router.push('/language')} />
          <View style={{ paddingHorizontal: space.lg, paddingVertical: space.md, gap: space.sm }}>
            <Text style={{ color: colors.text, fontSize: fs(16), fontWeight: '500' }}>{t('s2.theme')}</Text>
            <View style={{ flexDirection: 'row', backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: 3 }}>
              {(['auto', 'light', 'dark'] as const).map((m) => {
                const sel = (state.profile.theme ?? 'dark') === m;
                return (
                  <Pressable
                    key={m}
                    accessibilityRole="button"
                    accessibilityState={{ selected: sel }}
                    onPress={() => dispatch({ type: 'setTheme', theme: m })}
                    style={{ flex: 1, minHeight: 40, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? colors.surface : 'transparent' }}
                  >
                    <Text style={{ color: sel ? colors.text : colors.textMuted, fontSize: fs(14.5), fontWeight: '600' }}>{t(m === 'auto' ? 's2.themeAuto' : m === 'light' ? 's2.themeLight' : 's2.themeDark')}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          <ListRow icon="message" title={t('s2.feedback')} onPress={() => router.push('/opinion')} />
          <ListRow icon="sliders" title={t('s2.moreOptions')} subtitle={t('s2.moreOptionsSub')} onPress={() => router.push('/settings')} />
        </ListGroup>

        <BetaSetting />

        <Text style={{ color: colors.textFaint, fontSize: fs(12.5), textAlign: 'center' }}>
          Taimo{process.env.EXPO_PUBLIC_BUILD ? ` · ${process.env.EXPO_PUBLIC_BUILD}` : ''}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

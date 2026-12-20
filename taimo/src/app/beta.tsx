import * as Linking from 'expo-linking';
import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { Text, View } from 'react-native';

import { BETA_ANDROID_URL, BETA_FORM_URL, BETA_IOS_URL } from '@/beta/links';
import { trackGuest } from '@/beta/stats';
import { useI18n } from '@/i18n';
import { BigButton, Button, Card, H2, Muted, Row, Screen, IconText } from '@/ui/components';
import { colors, space } from '@/ui/theme';

const STEPS = ['beta2.step1', 'beta2.step2', 'beta2.step3', 'beta2.step4'] as const;

/** «Únete a la beta»: qué es, a qué te comprometes y cómo instalarla. Pensada para compartir por WhatsApp. */
export default function Beta() {
  const { t } = useI18n();
  useEffect(() => trackGuest('beta_page_opened'), []);
  const open = (url: string, what: string) => {
    trackGuest('beta_click', { what });
    Linking.openURL(url).catch(() => {});
  };
  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      <Text style={{ fontSize: 52, textAlign: 'center' }}>🧪</Text>
      <Text style={{ color: colors.text, fontSize: 28, fontWeight: '700', textAlign: 'center' }}>{t('beta2.title')}</Text>
      <Text style={{ color: colors.text, fontSize: 18, lineHeight: 26, textAlign: 'center' }}>{t('beta2.pitch')}</Text>

      <Card>
        <H2>{t('beta2.whatTitle')}</H2>
        {['beta2.what1', 'beta2.what2', 'beta2.what3'].map((k) => (
          <Text key={k} style={{ color: colors.text, fontSize: 17, lineHeight: 24 }}>
            {t(k as 'beta2.what1')}
          </Text>
        ))}
      </Card>

      <Card>
        <H2>{t('beta2.askTitle')}</H2>
        {STEPS.map((k, i) => (
          <Row key={k} style={{ alignItems: 'flex-start' }}>
            <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colors.onPrimary, fontWeight: '700' }}>{i + 1}</Text>
            </View>
            <Text style={{ color: colors.text, flex: 1, fontSize: 16, lineHeight: 22 }}>{t(k)}</Text>
          </Row>
        ))}
      </Card>

      {BETA_FORM_URL ? <BigButton emoji="✋" label={t('beta2.join')} onPress={() => open(BETA_FORM_URL, 'form')} /> : null}
      <View style={{ gap: space.sm }}>
        {BETA_ANDROID_URL ? <Button label={`🤖 ${t('beta2.android')}`} variant="secondary" onPress={() => open(BETA_ANDROID_URL, 'android')} /> : null}
        {BETA_IOS_URL ? <Button label={`🍏 ${t('beta2.iphone')}`} variant="secondary" onPress={() => open(BETA_IOS_URL, 'ios')} /> : null}
        {!BETA_FORM_URL && !BETA_ANDROID_URL && !BETA_IOS_URL ? <Muted style={{ textAlign: 'center' }}>{t('beta2.soon')}</Muted> : null}
      </View>

      <Card>
        <IconText style={{ color: colors.text, fontSize: 15, lineHeight: 22 }}>🔒 {t('beta2.privacy')}</IconText>
      </Card>
      <Button label={t('beta2.tryWeb')} variant="ghost" onPress={() => router.replace('/')} />
    </Screen>
  );
}

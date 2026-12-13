import { Switch, Text, View } from 'react-native';

import { useI18n } from '@/i18n';
import { Button, Card, Muted, Row } from '@/ui/components';
import { colors, space } from '@/ui/theme';

import { setStatsConsent, statsAvailable, useStatsConsent } from './stats';

/** Inicio: una sola vez, «¿Nos ayudas a mejorar Taimo?» (solo en compilaciones de la beta). */
export function BetaAsk() {
  const { t } = useI18n();
  const consent = useStatsConsent();
  if (!statsAvailable || consent !== null) return null;
  return (
    <Card style={{ borderColor: colors.primary, borderWidth: 1.5 }}>
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800' }}>🧪 {t('beta.askTitle')}</Text>
      <Text style={{ color: colors.text, fontSize: 16, lineHeight: 23 }}>{t('beta.askText')}</Text>
      <Row style={{ gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button label={t('beta.yes')} onPress={() => setStatsConsent('yes')} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label={t('beta.no')} variant="secondary" onPress={() => setStatsConsent('no')} />
        </View>
      </Row>
    </Card>
  );
}

/** Ajustes: el mismo permiso, para cambiarlo cuando quieras. */
export function BetaSetting() {
  const { t } = useI18n();
  const consent = useStatsConsent();
  if (!statsAvailable) return null;
  return (
    <Card>
      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>🧪 {t('beta.setting')}</Text>
          <Muted>{t('beta.settingText')}</Muted>
        </View>
        <Switch
          accessibilityLabel={t('beta.setting')}
          value={consent === 'yes'}
          onValueChange={(on) => setStatsConsent(on ? 'yes' : 'no')}
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </Row>
    </Card>
  );
}

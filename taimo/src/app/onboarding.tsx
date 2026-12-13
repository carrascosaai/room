import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { authConfigured, downloadBackup, type SignedIn } from '@/auth/auth';
import { readBackup } from '@/domain/backup';
import { CATEGORIES } from '@/domain/categories';
import { parseAmount } from '@/domain/money';
import type { AppState, CategoryId } from '@/domain/types';
import { rateBetween } from '@/fx/fx';
import { deviceCurrency, LANGUAGES, useI18n, type CurrencyCode } from '@/i18n';
import { useStore } from '@/store/store';
import { AuthButtons } from '@/ui/AuthButtons';
import { Button, Card, CategoryBadge, Input, Muted, Row, Screen, Title } from '@/ui/components';
import { confirm } from '@/ui/confirm';
import { CurrencyButton, CurrencyPicker } from '@/ui/CurrencyPicker';
import { Icon, type IconName } from '@/ui/Icon';
import { colors, radius, space } from '@/ui/theme';

// (Ya no se piden presupuestos al empezar: la app arranca sin límites.)
const SUGGESTED: Partial<Record<CategoryId, number>> = {
  super: 200,
  comer: 100,
  ocio: 80,
  transporte: 50,
  deporte: 30,
  suscripciones: 25,
  compras: 60,
};

/**
 * Sugerencia en la moneda elegida: el importe en euros convertido con los tipos
 * de cambio guardados y redondeado a 2 cifras (200 € -> 32 000 ¥, 220 $…).
 * Si no hay tipo de cambio para esa moneda, se deja en blanco.
 */
function suggestedFor(category: CategoryId, currency: string): string {
  const eur = SUGGESTED[category];
  if (!eur) return '';
  const rate = rateBetween('EUR', currency);
  if (!rate) return '';
  return String(Number((eur * rate).toPrecision(2)));
}

function LanguageChip() {
  const { lang } = useI18n();
  const l = LANGUAGES.find((x) => x.code === lang)!;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/language')}
      style={{
        alignSelf: 'flex-end',
        flexDirection: 'row',
        gap: 6,
        alignItems: 'center',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: radius.pill,
        backgroundColor: colors.surfaceAlt,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    >
      <Text style={{ fontSize: 16 }}>{l.flag || '🌐'}</Text>
      <Text style={{ color: colors.text, fontSize: 15 }}>{l.name}</Text>
      <Text style={{ color: colors.textMuted }}>▾</Text>
    </Pressable>
  );
}

export default function Onboarding() {
  const { dispatch } = useStore();
  const { t, locale, currencyName, date } = useI18n();
  const [step, setStep] = useState<'welcome' | 'account' | 'name' | 'budget'>('welcome');
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(deviceCurrency());
  const [picking, setPicking] = useState(false);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(CATEGORIES.map((c) => [c.id, suggestedFor(c.id, currency)])),
  );
  // Los importes que la persona ya ha cambiado no se tocan al cambiar de moneda.
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  function changeCurrency(code: CurrencyCode) {
    setCurrency(code);
    setValues((prev) => Object.fromEntries(CATEGORIES.map((c) => [c.id, touched[c.id] ? prev[c.id] : suggestedFor(c.id, code)])));
  }

  const budgets: AppState['budgets'] = {};
  for (const c of CATEGORIES) {
    const cents = parseAmount(values[c.id]);
    if (cents) budgets[c.id] = cents;
  }
  const total = Object.values(budgets).reduce<number>((a, b) => a + (b ?? 0), 0);
  const totalLabel = new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: 0 }).format(total / 100);

  async function afterSignIn(result: SignedIn) {
    // Si ya tenía una copia (otro móvil), la recuperamos y listo.
    const backup = await downloadBackup().catch(() => null);
    if (backup) {
      dispatch({ type: 'restoreBackup', state: backup.data });
      router.replace('/');
      return;
    }
    if (result.name) setName(result.name);
    setStep('name');
  }

  // Sin cuentas configuradas, el paso de «Entrar con Apple/Google» sobra.
  const afterWelcome = authConfigured ? 'account' : 'name';
  const [restoreMessage, setRestoreMessage] = useState<string | null>(null);

  /** «Recuperar una copia»: elige el archivo de copia que guardaste y lo trae todo. */
  async function restoreFromFile() {
    setRestoreMessage(null);
    let backup: ReturnType<typeof readBackup> = null;
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: ['application/json', '*/*'], copyToCacheDirectory: true });
      if (picked.canceled) return;
      const asset = picked.assets[0];
      const text = Platform.OS === 'web' ? await (await fetch(asset.uri)).text() : await new File(asset.uri).text();
      backup = readBackup(text);
    } catch {
      backup = null;
    }
    if (!backup) {
      setRestoreMessage(t('backup.invalid'));
      return;
    }
    const restored = backup;
    const exported = new Date(restored.exportedAt);
    const when = Number.isNaN(exported.getTime()) ? t('common.unknown') : date(exported, { dateStyle: 'medium' });
    confirm(t('backup.confirm', { date: when }), t('common.cancel'), t('backup.import'), () => {
      dispatch({ type: 'restoreBackup', state: { ...restored.state, onboarded: true } });
      router.replace('/');
    });
  }

  if (step === 'welcome') {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right', 'bottom']}>
        {/* El texto se desplaza; el botón queda siempre abajo, a la vista, en cualquier móvil y tamaño de letra. */}
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.xl }}>
          <LanguageChip />
          <Image source={require('../../assets/splash-icon.png')} style={{ width: 72, height: 72, borderRadius: 18 }} accessibilityLabel="Taimo" />
          <View style={{ gap: space.sm }}>
            <Title>{t('s2.welcomeTitle')}</Title>
            <Text style={{ color: colors.textMuted, fontSize: 16, lineHeight: 23 }}>{t('s2.welcomeText')}</Text>
          </View>
          <View style={{ gap: space.lg }}>
            <Feature icon="zap" title={t('s2.f1')} text={t('s2.f1Text')} />
            <Feature icon="receipt" title={t('s2.f2')} text={t('s2.f2Text')} />
            <Feature icon="folder" title={t('s2.f3')} text={t('s2.f3Text')} />
            <Feature icon="lock" title={t('s2.f4')} text={t('s2.f4Text')} />
          </View>
          {restoreMessage ? <Text style={{ color: colors.warning, fontSize: 16, textAlign: 'center' }}>{restoreMessage}</Text> : null}
        </ScrollView>
        <View style={{ paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: space.md, gap: space.xs, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg }}>
          <Button label={t('onboarding.start')} onPress={() => setStep(afterWelcome)} />
          {/* Para quien cambia de móvil y guardó una copia. */}
          <Button label={t('fixa.restoreCopy')} variant="ghost" onPress={() => restoreFromFile().catch(() => setRestoreMessage(t('backup.invalid')))} />
        </View>
      </SafeAreaView>
    );
  }

  if (step === 'account') {
    return (
      <Screen>
        <View style={{ minHeight: 560, justifyContent: 'center', gap: space.xl }}>
          <Title>{t('auth.title')}</Title>
          <Muted style={{ fontSize: 16, lineHeight: 22 }}>{t('auth.text')}</Muted>
          <AuthButtons onSignedIn={afterSignIn} />
          <Button label={t('auth.skip')} variant="ghost" onPress={() => setStep('name')} />
          <Button label={t('common.back')} variant="ghost" onPress={() => setStep('welcome')} />
        </View>
      </Screen>
    );
  }

  const finish = () => {
    dispatch({ type: 'completeOnboarding', name: name.trim(), budgets: {}, currency });
    // En Android lo siguiente es activar la detección automática.
    router.replace(Platform.OS === 'android' ? '/automation' : '/');
  };

  return (
    <Screen>
      <View style={{ gap: space.sm, paddingTop: space.xl }}>
        <Title>{t('onboarding.nameTitle')}</Title>
        <Muted>{t('s2.nameWhy')}</Muted>
      </View>
      <Input placeholder={t('onboarding.namePlaceholder')} value={name} onChangeText={setName} autoFocus autoCapitalize="words" />
      <View style={{ gap: space.sm }}>
        <Muted>{t('onboarding.currency')}</Muted>
        <Row>
          <CurrencyButton value={currency} onPress={() => setPicking(true)} />
          <Muted style={{ flex: 1 }}>{currencyName(currency)}</Muted>
        </Row>
      </View>
      <Button label={t('onboarding.finish')} disabled={!name.trim()} onPress={finish} />
      <Button label={t('common.back')} variant="ghost" onPress={() => setStep(authConfigured ? 'account' : 'welcome')} />
      <CurrencyPicker visible={picking} value={currency} onClose={() => setPicking(false)} onSelect={setCurrency} />
    </Screen>
  );
}

function Feature({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={20} color={colors.primary} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{title}</Text>
        <Text style={{ color: colors.textMuted, fontSize: 14.5, lineHeight: 20 }}>{text}</Text>
      </View>
    </View>
  );
}

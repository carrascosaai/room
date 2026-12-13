import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import * as QuickActions from 'expo-quick-actions';
import { useQuickActionRouting } from 'expo-quick-actions/router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';
import { useFontScale } from '@/ui/components';
import { Icon, type IconName } from '@/ui/Icon';
import { colors } from '@/ui/theme';

function icon(name: IconName) {
  return ({ focused }: { focused: boolean }) => <Icon name={name} size={24} color={focused ? colors.primary : colors.textFaint} />;
}

export default function TabsLayout() {
  const { state } = useStore();
  const { t } = useI18n();
  const fs = useFontScale();
  // Accesos rápidos del icono (mantener pulsado): «Apuntar gasto», «Escanear ticket»…
  useQuickActionRouting();
  useEffect(() => {
    QuickActions.setItems([
      { id: 'add', title: t('qa.add'), icon: Platform.OS === 'ios' ? 'symbol:plus.circle' : undefined, params: { href: '/gasto' } },
      { id: 'scan', title: t('s2.scanTicket'), icon: Platform.OS === 'ios' ? 'symbol:camera' : undefined, params: { href: '/mesa-nueva?scan=1' } },
    ]).catch(() => {});
  }, [t]);
  if (!state.onboarded) return <Redirect href="/onboarding" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border, height: 74, paddingTop: 8, paddingBottom: 14 },
        tabBarLabelStyle: { fontSize: fs(12.5), fontWeight: '600' },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      {/* Solo dos cosas: tus pagos y «Paga tu parte». Lo demás sigue en Ajustes → Más opciones. */}
      <Tabs.Screen name="index" options={{ title: t('s2.tabPayments'), tabBarIcon: icon('card') }} />
      <Tabs.Screen name="dividir" options={{ title: t('s2.tabSplit'), tabBarIcon: icon('receipt') }} />
      <Tabs.Screen name="groups" options={{ href: null }} />
      <Tabs.Screen name="stats" options={{ href: null }} />
      <Tabs.Screen name="more" options={{ href: null }} />
    </Tabs>
  );
}

import { router, Stack } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { homeOf, myShare } from '@/domain/budget';
import { CATEGORIES, category, MAX_FOLDERS } from '@/domain/categories';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';
import { Button, useFontScale } from '@/ui/components';
import { Header, ListGroup, ListRow, SectionLabel } from '@/ui/kit';
import { colors, space } from '@/ui/theme';

/** Tus carpetas: las propias (se pueden editar) y las de serie, con lo gastado este mes. */
export default function Carpetas() {
  const { state } = useStore();
  const { t, money } = useI18n();
  const fs = useFontScale();
  const month = new Date().toISOString().slice(0, 7);
  const totals = useMemo(() => {
    const m = new Map<string, { sum: number; count: number }>();
    const home = homeOf(state);
    for (const e of state.expenses) {
      const cur = m.get(e.category) ?? { sum: 0, count: 0 };
      cur.count += 1;
      if (e.date.slice(0, 7) === month) cur.sum += myShare(e, state.groups, home);
      m.set(e.category, cur);
    }
    return m;
  }, [state.expenses, state.groups, month]);
  const own = state.folders ?? [];
  // A la derecha solo lo gastado este mes (no se corta el nombre); el límite va debajo,
  // en rojo si te has pasado.
  const limitOf = (id: string) => state.budgets[id as keyof typeof state.budgets] ?? 0;
  const spentOf = (id: string) => totals.get(id)?.sum ?? 0;
  const sub = (id: string) => {
    const count = t('s2.folderCount', { count: totals.get(id)?.count ?? 0 });
    const limit = limitOf(id);
    if (!limit) return count;
    const spent = spentOf(id);
    return `${count} · ${spent > limit ? t('s2.folderOver', { amount: money(spent - limit) }) : t('s2.folderLeft', { left: money(limit - spent), budget: money(limit) })}`;
  };
  const val = (id: string) => (spentOf(id) ? money(spentOf(id)) : undefined);
  const valColor = (id: string) => (limitOf(id) && spentOf(id) > limitOf(id) ? colors.danger : undefined);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right']}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: 80 }}>
        <Header back title={t('s2.folders')} />
        <Text style={{ color: colors.textMuted, fontSize: fs(14.5), lineHeight: fs(20) }}>{t('s2.foldersIntro')}</Text>

        <SectionLabel>{t('s2.myFolders')}</SectionLabel>
        {own.length ? (
          <ListGroup>
            {own.map((f) => (
              <ListRow key={f.id} icon={category(f.id).icon} iconColor={f.color} title={f.label} subtitle={sub(f.id)} value={val(f.id)} valueColor={valColor(f.id)} titleLines={2} onPress={() => router.push({ pathname: '/carpeta', params: { id: f.id } })} />
            ))}
          </ListGroup>
        ) : (
          <Text style={{ color: colors.textMuted, fontSize: fs(14.5), paddingHorizontal: space.xs }}>{t('s2.noFolders')}</Text>
        )}
        {own.length < MAX_FOLDERS ? <Button label={t('s2.newFolder')} variant="secondary" onPress={() => router.push('/carpeta')} /> : null}

        <SectionLabel>{t('s2.builtinFolders')}</SectionLabel>
        <ListGroup>
          {CATEGORIES.map((c) => (
            <ListRow key={c.id} icon={c.icon} iconColor={c.color} title={t(`cat.${c.id}`)} subtitle={sub(c.id)} value={val(c.id)} valueColor={valColor(c.id)} titleLines={2} onPress={() => router.push({ pathname: '/carpeta', params: { id: c.id } })} />
          ))}
        </ListGroup>
      </ScrollView>
    </SafeAreaView>
  );
}

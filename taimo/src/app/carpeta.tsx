import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { category, FOLDER_COLORS, FOLDER_ICONS, isBuiltinCategory } from '@/domain/categories';
import { currencyDecimals, parseAmount } from '@/domain/money';
import type { Folder } from '@/domain/types';
import { useI18n } from '@/i18n';
import { newId, useStore } from '@/store/store';
import { Button, useFontScale } from '@/ui/components';
import { confirm } from '@/ui/confirm';
import { Icon, type IconName } from '@/ui/Icon';
import { Header, goBack } from '@/ui/kit';
import { colors, radius, space } from '@/ui/theme';

/** Crear o editar una carpeta propia: nombre, icono y color. Al borrarla, lo de dentro pasa a «Otros». */
export default function Carpeta() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { state, dispatch } = useStore();
  const { t } = useI18n();
  const fs = useFontScale();
  const editing = state.folders?.find((f) => f.id === id);
  // Las carpetas de Taimo no se renombran: solo se les pone (o quita) un límite.
  const builtin = isBuiltinCategory(id) ? category(id) : undefined;
  const budgetOf = (key?: string) => (key ? state.budgets[key as keyof typeof state.budgets] ?? 0 : 0);
  const initialLimit = budgetOf(editing?.id ?? builtin?.id);
  const [limitText, setLimitText] = useState(initialLimit ? (initialLimit / 100).toFixed(currencyDecimals(state.profile.currency)).replace(/[.,]00$/, '') : '');
  const [label, setLabel] = useState(editing?.label ?? '');
  const [icon, setIcon] = useState<IconName>((editing?.icon as IconName) ?? 'folder');
  const [color, setColor] = useState(editing?.color ?? FOLDER_COLORS[(state.folders?.length ?? 0) % FOLDER_COLORS.length]);
  const count = editing ? state.expenses.filter((e) => e.category === editing.id).length : 0;

  const save = () => {
    const limit = parseAmount(limitText) ?? 0;
    if (builtin) {
      dispatch({ type: 'setBudget', category: builtin.id, amount: limit });
      goBack('/carpetas');
      return;
    }
    const name = label.trim();
    if (!name) return;
    let folderId: Folder['id'];
    if (editing) {
      folderId = editing.id;
      dispatch({ type: 'updateFolder', id: editing.id, changes: { label: name, icon, color } });
    } else {
      folderId = `f_${newId().replace(/[^A-Za-z0-9]/g, '').slice(-12)}`;
      dispatch({ type: 'addFolder', folder: { id: folderId, label: name, icon, color } });
    }
    if (limit !== initialLimit) dispatch({ type: 'setBudget', category: folderId, amount: limit });
    goBack('/carpetas');
  };

  const limitField = (
    <View style={{ gap: space.sm }}>
      <Text style={{ color: colors.textMuted, fontSize: fs(14), fontWeight: '600' }}>{t('s2.limit')}</Text>
      <TextInput
        value={limitText}
        onChangeText={(v) => setLimitText(v.replace(/[^0-9.,]/g, '').slice(0, 10))}
        keyboardType="decimal-pad"
        placeholder={t('s2.limitPh')}
        placeholderTextColor={colors.textFaint}
        accessibilityLabel={t('s2.limit')}
        style={{ backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: space.lg, minHeight: 52, color: colors.text, fontSize: fs(16) }}
      />
      <Text style={{ color: colors.textMuted, fontSize: fs(13) }}>{t('s2.limitHelp')}</Text>
    </View>
  );

  if (builtin) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right', 'bottom']}>
        <Stack.Screen options={{ headerShown: false }} />
        <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.xl, paddingBottom: space.xxl }} keyboardShouldPersistTaps="handled">
          <Header back title={t(`cat.${builtin.id}`)} />
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: `${builtin.color}22`, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={builtin.icon} size={34} color={builtin.color} />
            </View>
          </View>
          {limitField}
          <Button label={t('common.save')} onPress={save} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  const remove = () => {
    if (!editing) return;
    confirm(t('s2.deleteFolderConfirm', { count }), t('common.cancel'), t('common.delete'), () => {
      dispatch({ type: 'deleteFolder', id: editing.id });
      goBack('/carpetas');
    });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.xl, paddingBottom: space.xxl }} keyboardShouldPersistTaps="handled">
        <Header back title={editing ? t('s2.editFolder') : t('s2.newFolder')} />

        <View style={{ alignItems: 'center', gap: space.md }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: `${color}22`, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} size={34} color={color} />
          </View>
          <TextInput
            value={label}
            onChangeText={setLabel}
            autoFocus={!editing}
            maxLength={32}
            placeholder={t('s2.folderNamePh')}
            placeholderTextColor={colors.textFaint}
            accessibilityLabel={t('s2.folderName')}
            style={{ alignSelf: 'stretch', textAlign: 'center', backgroundColor: colors.surface, borderRadius: radius.md, minHeight: 52, color: colors.text, fontSize: fs(18), fontWeight: '600' }}
          />
        </View>

        <View style={{ gap: space.sm }}>
          <Text style={{ color: colors.textMuted, fontSize: fs(14), fontWeight: '600' }}>{t('s2.color')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
            {FOLDER_COLORS.map((c) => (
              <Pressable key={c} accessibilityRole="button" accessibilityState={{ selected: c === color }} accessibilityLabel={c} onPress={() => setColor(c)} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c, borderWidth: 3, borderColor: c === color ? colors.text : 'transparent' }} />
            ))}
          </View>
        </View>

        <View style={{ gap: space.sm }}>
          <Text style={{ color: colors.textMuted, fontSize: fs(14), fontWeight: '600' }}>{t('s2.icon')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {FOLDER_ICONS.map((name) => {
              const sel = name === icon;
              return (
                <Pressable
                  key={name}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel }}
                  accessibilityLabel={name}
                  onPress={() => setIcon(name)}
                  style={{ width: 48, height: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? `${color}22` : colors.surface, borderWidth: 1.5, borderColor: sel ? color : 'transparent' }}
                >
                  <Icon name={name} size={22} color={sel ? color : colors.textMuted} />
                </Pressable>
              );
            })}
          </View>
        </View>

        {limitField}

        <View style={{ gap: space.sm }}>
          <Button label={t('common.save')} onPress={save} disabled={!label.trim()} />
          {editing ? <Button label={t('s2.deleteFolder')} variant="danger" onPress={remove} /> : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

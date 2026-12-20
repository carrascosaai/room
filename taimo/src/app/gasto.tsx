import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { allCategories, category, FOLDER_COLORS, MAX_FOLDERS } from '@/domain/categories';
import { categorize } from '@/domain/categorize';
import { currencyDecimals, parseAmount } from '@/domain/money';
import type { CategoryId, Expense, Whose } from '@/domain/types';
import { useI18n } from '@/i18n';
import { relativeTime } from '@/i18n/core';
import { newId, useStore } from '@/store/store';
import { Button, useFontScale } from '@/ui/components';
import { confirm } from '@/ui/confirm';
import { Icon } from '@/ui/Icon';
import { Header, goBack } from '@/ui/kit';
import { toast } from '@/ui/Toast';
import { colors, radius, space } from '@/ui/theme';

/**
 * Apuntar o editar un gasto, sin complicaciones: importe, concepto, carpeta y
 * día. Si cambias la carpeta de un pago, Taimo lo recuerda para ese comercio.
 * (Los gastos de un grupo o en otra moneda se editan en /add.)
 */
export default function Gasto() {
  const params = useLocalSearchParams<{ id?: string; folder?: string; amount?: string; merchant?: string }>();
  const { state, dispatch } = useStore();
  const i18n = useI18n();
  const { t, locale } = i18n;
  const fs = useFontScale();
  const editing = params.id ? state.expenses.find((e) => e.id === params.id) : undefined;
  const currency = state.profile.currency;
  const sep = (1.5).toLocaleString(locale).includes(',') ? ',' : '.';
  const symbol = useMemo(() => {
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency }).formatToParts(0).find((p) => p.type === 'currency')?.value ?? currency;
    } catch {
      return currency;
    }
  }, [locale, currency]);
  const fmt = (c: number) => (c / 100).toFixed(currencyDecimals(currency)).replace('.', sep);

  const [amountText, setAmountText] = useState(editing ? fmt(editing.amount) : Number(params.amount) > 0 ? fmt(Number(params.amount)) : '');
  const [merchant, setMerchant] = useState(editing?.merchant ?? params.merchant ?? '');
  const initialFolder = editing?.category ?? (params.folder && category(params.folder as CategoryId).id === params.folder ? (params.folder as CategoryId) : undefined);
  const [folder, setFolder] = useState<CategoryId | undefined>(initialFolder);
  // Al editar, si el pago es de esta semana se marca su día («Hoy», «Ayer»…); si es más antiguo, se deja su fecha.
  const [dayOffset, setDayOffset] = useState<number | null>(() => {
    if (!editing) return 0;
    const d = new Date(editing.date);
    const today = new Date();
    const n = Math.round((new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86_400_000);
    return n >= 0 && n < 7 ? n : null;
  });
  const [dayTouched, setDayTouched] = useState(false);
  const [whose, setWhose] = useState<Whose | undefined>(editing?.whose);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const amountRef = useRef<TextInput>(null);

  // Mientras no elijas carpeta, se propone sola según el concepto («Mercadona» → Supermercado).
  const suggested = useMemo(() => categorize(merchant, state.learnedCategories), [merchant, state.learnedCategories]);
  const chosen: CategoryId = folder ?? (merchant.trim() ? suggested : 'otros');
  const amount = parseAmount(amountText);
  const valid = !!amount && amount > 0;
  const folders = allCategories();
  const auto = editing && (editing.source === 'notificacion' || editing.source === 'applepay');

  const days = useMemo(() => {
    return Array.from({ length: 7 }, (_, n) => {
      const d = new Date();
      d.setDate(d.getDate() - n);
      const label = n < 2 ? relativeTime(locale, -n, 'day') ?? t(n === 0 ? 's2.today' : 's2.yesterday') : i18n.date(d, { weekday: 'short', day: 'numeric' });
      return { n, label: label.charAt(0).toUpperCase() + label.slice(1) };
    });
  }, [locale]);

  const dateFor = (n: number) => {
    const d = new Date();
    if (n > 0) {
      d.setDate(d.getDate() - n);
      d.setHours(12, 0, 0, 0);
    }
    return d.toISOString();
  };

  const save = () => {
    if (!valid) {
      amountRef.current?.focus();
      return;
    }
    const name = merchant.trim() || t(`cat.${chosen}`);
    if (editing) {
      const next: Expense = {
        ...editing,
        amount: amount!,
        merchant: name,
        category: chosen,
        date: !dayTouched || dayOffset === null ? editing.date : dateFor(dayOffset),
      };
      if (whose) next.whose = whose;
      else delete next.whose;
      dispatch({ type: 'updateExpense', expense: next });
      if (editing.category !== chosen && editing.merchant) toast(t('s2.learned', { merchant: editing.merchant, folder: t(`cat.${chosen}`) }));
    } else {
      dispatch({
        type: 'addExpense',
        expense: { id: newId(), amount: amount!, merchant: name, category: chosen, date: dateFor(dayOffset ?? 0), source: 'manual', reviewed: true, ...(whose ? { whose } : {}) },
      });
    }
    goBack();
  };

  const remove = () => {
    if (!editing) return;
    confirm(t('s2.deleteConfirm'), t('common.cancel'), t('common.delete'), () => {
      dispatch({ type: 'deleteExpense', id: editing.id });
      goBack();
    });
  };

  const createFolder = () => {
    const label = newName.trim();
    if (!label) return;
    const id = `f_${newId().replace(/[^A-Za-z0-9]/g, '').slice(-12)}` as const;
    const color = FOLDER_COLORS[(state.folders?.length ?? 0) % FOLDER_COLORS.length];
    dispatch({ type: 'addFolder', folder: { id, label, icon: 'folder', color } });
    setFolder(id);
    setNewName('');
    setCreating(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={['top', 'left', 'right', 'bottom']}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ paddingHorizontal: space.lg }}>
        <Header back title={editing ? t('s2.editTitle') : t('s2.addTitle')} />
      </View>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.xl, paddingBottom: space.xxl }} keyboardShouldPersistTaps="handled">
        {/* Importe grande, como en una app de banco */}
        <View style={{ alignItems: 'center', gap: space.xs, paddingVertical: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center' }}>
            <TextInput
              ref={amountRef}
              value={amountText}
              onChangeText={(v) => setAmountText(v.replace(/[^0-9.,]/g, '').slice(0, 12))}
              placeholder={`0${sep}00`}
              placeholderTextColor={colors.textFaint}
              keyboardType="decimal-pad"
              autoFocus={!editing}
              accessibilityLabel={t('s2.amount')}
              // El ancho sigue a lo escrito, para que el símbolo (€, $…) quede pegado al número.
              style={{ color: colors.text, fontSize: fs(52), fontWeight: '700', letterSpacing: -1.5, width: Math.max(2, (amountText || `0${sep}00`).length) * fs(52) * 0.6 + 6, textAlign: 'center', padding: 0, ...({ outlineStyle: 'none' } as object) }}
            />
            <Text style={{ color: colors.textMuted, fontSize: fs(28), fontWeight: '600', marginLeft: 6 }}>{symbol}</Text>
          </View>
          {auto ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Icon name="zap" size={14} color={colors.primary} />
              <Text style={{ color: colors.textMuted, fontSize: fs(13.5) }}>{editing?.account || editing?.app ? t('s2.autoFrom', { app: editing.account ?? editing.app ?? '' }) : t('s2.autoSaved')}</Text>
            </View>
          ) : null}
        </View>

        <View style={{ gap: space.sm }}>
          <Label>{t('s2.concept')}</Label>
          <TextInput
            value={merchant}
            onChangeText={setMerchant}
            placeholder={t('s2.conceptPh')}
            placeholderTextColor={colors.textFaint}
            maxLength={60}
            returnKeyType="done"
            style={{ backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: space.lg, minHeight: 52, color: colors.text, fontSize: fs(16) }}
          />
        </View>

        <View style={{ gap: space.sm }}>
          <Label>{t('s2.folder')}</Label>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {folders.map((c) => {
              const sel = chosen === c.id;
              return (
                <Pressable
                  key={c.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: sel }}
                  onPress={() => setFolder(c.id)}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 12,
                    minHeight: 40,
                    borderRadius: radius.pill,
                    backgroundColor: sel ? `${c.color}22` : colors.surface,
                    borderWidth: 1.5,
                    borderColor: sel ? c.color : 'transparent',
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <Icon name={c.icon} size={16} color={c.color} />
                  <Text style={{ color: colors.text, fontSize: fs(14.5), fontWeight: sel ? '600' : '500' }}>{t(`cat.${c.id}`)}</Text>
                </Pressable>
              );
            })}
            {(state.folders?.length ?? 0) < MAX_FOLDERS ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setCreating(!creating)}
                style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, minHeight: 40, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.border, borderStyle: 'dashed', opacity: pressed ? 0.7 : 1 })}
              >
                <Icon name="plus" size={16} color={colors.textMuted} />
                <Text style={{ color: colors.textMuted, fontSize: fs(14.5), fontWeight: '500' }}>{t('s2.newFolder')}</Text>
              </Pressable>
            ) : null}
          </View>
          {creating ? (
            <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
              <TextInput
                value={newName}
                onChangeText={setNewName}
                autoFocus
                maxLength={32}
                placeholder={t('s2.folderNamePh')}
                placeholderTextColor={colors.textFaint}
                onSubmitEditing={createFolder}
                returnKeyType="done"
                style={{ flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, paddingHorizontal: space.lg, minHeight: 48, color: colors.text, fontSize: fs(16) }}
              />
              <Pressable accessibilityRole="button" onPress={createFolder} disabled={!newName.trim()} style={{ backgroundColor: newName.trim() ? colors.primary : colors.surfaceAlt, borderRadius: radius.md, paddingHorizontal: space.lg, minHeight: 48, justifyContent: 'center' }}>
                <Text style={{ color: newName.trim() ? colors.onPrimary : colors.textFaint, fontWeight: '600', fontSize: fs(15) }}>{t('s2.create')}</Text>
              </Pressable>
            </View>
          ) : null}
          {editing && editing.merchant && folder && folder !== editing.category ? (
            <Text style={{ color: colors.textMuted, fontSize: fs(13.5) }}>{t('s2.willLearn', { merchant: editing.merchant })}</Text>
          ) : null}
        </View>

        {editing?.groupId ? null : (
          <View style={{ gap: space.sm }}>
            <Label>{t('wh.title')}</Label>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {([undefined, 'half', 'work'] as const).map((w) => (
                <DayChip key={w ?? 'mine'} label={t(w === 'half' ? 'wh.half' : w === 'work' ? 'wh.work' : 'wh.mine')} selected={whose === w} onPress={() => setWhose(w)} />
              ))}
            </View>
            {whose ? (
              <Text style={{ color: colors.textMuted, fontSize: fs(13.5) }}>
                {whose === 'half'
                  ? t('wh.halfHint', { amount: i18n.money(Math.round((amount ?? 0) / 2)), merchant: merchant.trim() || t(`cat.${chosen}`) })
                  : t('wh.workHint')}
              </Text>
            ) : null}
          </View>
        )}

        <View style={{ gap: space.sm }}>
          <Label>{t('s2.day')}</Label>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }}>
            {editing && dayOffset === null ? (
              <DayChip label={i18n.date(editing.date, { day: 'numeric', month: 'short' })} selected onPress={() => {}} />
            ) : null}
            {days.map((d) => (
              <DayChip key={d.n} label={d.label} selected={dayOffset === d.n} onPress={() => {
                  setDayOffset(d.n);
                  setDayTouched(true);
                }} />
            ))}
          </ScrollView>
        </View>

        <View style={{ gap: space.sm }}>
          <Button label={t('common.save')} onPress={save} disabled={!valid} />
          {editing ? <Button label={t('s2.delete')} variant="danger" onPress={remove} /> : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Label({ children }: { children: string }) {
  const fs = useFontScale();
  return <Text style={{ color: colors.textMuted, fontSize: fs(14), fontWeight: '600', paddingHorizontal: space.xs }}>{children}</Text>;
}

function DayChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const fs = useFontScale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({ paddingHorizontal: 14, minHeight: 40, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: selected ? colors.text : colors.surface, opacity: pressed ? 0.7 : 1 })}
    >
      <Text style={{ color: selected ? colors.bg : colors.text, fontSize: fs(14.5), fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

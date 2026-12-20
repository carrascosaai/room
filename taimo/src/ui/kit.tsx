import { router } from 'expo-router';
import { Children, Fragment, type ReactNode } from 'react';
import { Pressable, Text, View, type ViewStyle } from 'react-native';

import { homeOf, myShare } from '@/domain/budget';
import { category } from '@/domain/categories';
import type { Expense } from '@/domain/types';
import { useI18n } from '@/i18n';
import { useStore } from '@/store/store';

import { CategoryBadge, useFontScale } from './components';
import { Icon, type IconName } from './Icon';
import { colors, radius, space } from './theme';

/** Volver atrás; si la pantalla se abrió directamente (widget, aviso, enlace), ir al inicio. */
export function goBack(fallback: '/' | '/carpetas' = '/') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

/**
 * Piezas del diseño de Taimo: cabecera, botones redondos con icono, listas en
 * tarjeta con separadores finos y la fila de un gasto. Sobrio, sin emojis.
 */

export function IconButton({
  icon,
  label,
  onPress,
  variant = 'soft',
  size = 40,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  variant?: 'soft' | 'primary' | 'plain';
  size?: number;
}) {
  const bg = variant === 'primary' ? colors.primary : variant === 'soft' ? colors.surfaceAlt : 'transparent';
  const fg = variant === 'primary' ? colors.onPrimary : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        width: Math.max(size, 44),
        height: Math.max(size, 44),
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={Math.round(size * 0.5)} color={fg} />
      </View>
    </Pressable>
  );
}

/** Cabecera de pantalla: botón atrás (o lo que se pase a la izquierda), título y acción a la derecha. */
export function Header({ title, left, right, back = false }: { title?: string; left?: ReactNode; right?: ReactNode; back?: boolean }) {
  const fs = useFontScale();
  const { t } = useI18n();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: space.sm }}>
      {back ? (
        <IconButton icon="arrowLeft" label={t('common.back')} variant="plain" onPress={() => goBack()} />
      ) : (
        left
      )}
      <Text accessibilityRole="header" numberOfLines={1} style={{ flex: 1, color: colors.text, fontSize: fs(back ? 18 : 26), fontWeight: '700', letterSpacing: back ? 0 : -0.4 }}>
        {title}
      </Text>
      {right}
    </View>
  );
}

/** Etiqueta pequeña encima de una lista («Hoy», «Carpetas»…). */
export function SectionLabel({ children, right }: { children: ReactNode; right?: ReactNode }) {
  const fs = useFontScale();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.xs, marginBottom: -space.sm }}>
      <Text style={{ color: colors.textMuted, fontSize: fs(14), fontWeight: '600' }}>{children}</Text>
      {right}
    </View>
  );
}

/** Tarjeta con filas separadas por una línea fina (como los ajustes del móvil). */
export function ListGroup({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const items = Children.toArray(children).filter(Boolean);
  return (
    <View style={[{ backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' }, style]}>
      {items.map((child, i) => (
        <Fragment key={i}>
          {i > 0 ? <View style={{ height: 1, backgroundColor: colors.border, marginLeft: 64 }} /> : null}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

export function ListRow({
  icon,
  iconColor,
  leading,
  title,
  subtitle,
  value,
  valueColor,
  onPress,
  chevron = !!onPress,
  destructive,
  trailing,
  titleLines = 1,
}: {
  icon?: IconName;
  iconColor?: string;
  leading?: ReactNode;
  title: string;
  subtitle?: string;
  value?: string;
  valueColor?: string;
  onPress?: () => void;
  chevron?: boolean;
  destructive?: boolean;
  trailing?: ReactNode;
  /** Líneas del título antes de cortarlo con «…» (1 en listas; más en frases largas). */
  titleLines?: number;
}) {
  const fs = useFontScale();
  const tint = destructive ? colors.danger : iconColor ?? colors.text;
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: 12, minHeight: 60 }}>
      {leading ??
        (icon ? (
          <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: iconColor ? `${iconColor}22` : colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={icon} size={19} color={tint} />
          </View>
        ) : null)}
      <View style={{ flex: 1, gap: 2 }}>
        <Text numberOfLines={titleLines} style={{ color: destructive ? colors.danger : colors.text, fontSize: fs(16), fontWeight: '500' }}>{title}</Text>
        {subtitle ? <Text numberOfLines={3} style={{ color: colors.textMuted, fontSize: fs(13.5) }}>{subtitle}</Text> : null}
      </View>
      {value ? <Text style={{ color: valueColor ?? colors.textMuted, fontSize: fs(15), fontWeight: '500' }}>{value}</Text> : null}
      {trailing}
      {chevron ? <Icon name="chevronRight" size={18} color={colors.textFaint} /> : null}
    </View>
  );
  if (!onPress) return body;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[title, subtitle, value].filter(Boolean).join(', ')} onPress={onPress} style={({ pressed }) => ({ backgroundColor: pressed ? colors.surfaceAlt : 'transparent' })}>
      {body}
    </Pressable>
  );
}

/** Importe con los céntimos más pequeños («1.234» grande, «,56 €» pequeño). */
export function BigAmount({ text, size = 44, color = colors.text }: { text: string; size?: number; color?: string }) {
  const fs = useFontScale();
  const m = text.match(/^(.*?\d)([.,]\d{2})(\D*)$/);
  const [whole, cents, tail] = m ? [m[1], m[2], m[3]] : [text, '', ''];
  return (
    <Text accessibilityLabel={text} numberOfLines={1} adjustsFontSizeToFit style={{ color, fontSize: fs(size), fontWeight: '700', letterSpacing: -1 }}>
      {whole}
      <Text style={{ fontSize: fs(size * 0.55), letterSpacing: -0.4 }}>{cents}{tail}</Text>
    </Text>
  );
}

/** Abre un gasto: el editor sencillo, o el completo si es de un grupo o en otra moneda. */
export function openExpense(e: Expense) {
  if (e.groupId || e.original) router.push({ pathname: '/add', params: { id: e.id } });
  else router.push({ pathname: '/gasto', params: { id: e.id } });
}

/** Una fila de gasto: icono de la carpeta, comercio, carpeta · hora, importe. */
export function TxRow({ expense, hidden }: { expense: Expense; /** Modo discreto: sin cantidades. */ hidden?: boolean }) {
  const i18n = useI18n();
  const { state } = useStore();
  const fs = useFontScale();
  const auto = expense.source === 'notificacion' || expense.source === 'applepay';
  const amount = myShare(expense, state.groups, homeOf(state));
  const folder = i18n.t(`cat.${expense.category}`);
  const time = i18n.date(expense.date, { hour: '2-digit', minute: '2-digit' });
  const group = expense.groupId ? state.groups.find((g) => g.id === expense.groupId) : undefined;
  const show = (c: number) => (hidden ? '••••' : i18n.money(c));
  const whose = !group && expense.whose ? (expense.whose === 'half' ? i18n.t('wh.halfTag', { amount: show(expense.amount) }) : i18n.t('wh.workTag')) : null;
  const sub = [folder, group ? group.name : null, whose, time].filter(Boolean).join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hidden ? `${expense.merchant}, ${folder}` : `${expense.merchant}, ${i18n.money(amount)}, ${folder}`}
      onPress={() => openExpense(expense)}
      style={({ pressed }) => ({ backgroundColor: pressed ? colors.surfaceAlt : 'transparent' })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: 11, minHeight: 62 }}>
        <View>
          <CategoryBadge id={expense.category} size={40} />
          {auto ? (
            <View style={{ position: 'absolute', right: -3, bottom: -3, width: 18, height: 18, borderRadius: 9, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="zap" size={11} color={colors.primary} stroke={2.4} />
            </View>
          ) : null}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text numberOfLines={1} style={{ color: colors.text, fontSize: fs(16), fontWeight: '500' }}>{expense.merchant || folder}</Text>
          <Text numberOfLines={1} style={{ color: colors.textMuted, fontSize: fs(13.5) }}>{sub}</Text>
        </View>
        {/* De la empresa: no cuenta, así que se ve el importe tachado y en gris (no «−0,00 €»). */}
        {expense.whose === 'work' && !group && amount === 0 ? (
          <Text style={{ color: colors.textFaint, fontSize: fs(16), fontWeight: '600', textDecorationLine: 'line-through' }}>{hidden ? '••••' : i18n.money(expense.amount)}</Text>
        ) : (
          <Text style={{ color: colors.text, fontSize: fs(16), fontWeight: '600' }}>{hidden ? '••••' : `−${i18n.money(amount)}`}</Text>
        )}
      </View>
    </Pressable>
  );
}

/** Color del icono de una carpeta (para usar fuera de CategoryBadge). */
export const folderColor = (id: Expense['category']) => category(id).color;

/** Pastilla de carpeta para filtrar (icono de línea, nombre y, si hay, el importe). */
export function FolderChip({ label, amount, icon, color, selected, onPress }: { label: string; amount?: string; icon?: Parameters<typeof Icon>[0]['name']; color?: string; selected?: boolean; onPress: () => void }) {
  const fs = useFontScale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      accessibilityLabel={amount ? `${label}, ${amount}` : label}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 14,
        minHeight: 40,
        borderRadius: radius.pill,
        backgroundColor: selected ? colors.text : colors.surface,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      {icon ? <Icon name={icon} size={16} color={selected ? colors.bg : color ?? colors.textMuted} /> : null}
      <Text style={{ color: selected ? colors.bg : colors.text, fontSize: fs(14.5), fontWeight: '600' }}>{label}</Text>
      {amount ? <Text style={{ color: selected ? colors.bg : colors.textMuted, fontSize: fs(14), opacity: selected ? 0.8 : 1 }}>{amount}</Text> : null}
    </Pressable>
  );
}

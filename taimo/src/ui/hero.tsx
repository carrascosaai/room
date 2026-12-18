import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { isTaxKind, type MoneyBack } from '@/domain/moneyback';
import type { I18n, TKey } from '@/i18n';

import { useFontScale } from './components';
import { Icon, type IconName } from './Icon';
import { BigAmount } from './kit';
import { colors, radius, space } from './theme';

/**
 * Piezas grandes del inicio: la tarjeta negra del mes (con un brillo azul y el
 * anillo verde de lo que llevas del límite), los botones redondos de acciones
 * rápidas y la tarjeta de «dinero encontrado».
 */

/** Anillo de progreso: verde hasta el 80 %, ámbar hasta el 100 %, rojo si te pasas. */
export function Ring({ progress, size = 84, label }: { progress: number; size?: number; label: string }) {
  const fs = useFontScale();
  const stroke = Math.round(size * 0.11);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  const tint = progress > 1 ? colors.danger : progress >= 0.8 ? colors.warning : colors.accent;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={label}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.10)" strokeWidth={stroke} fill="none" />
        {p > 0 ? (
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={tint}
            strokeWidth={stroke}
            fill="none"
            strokeLinecap="round"
            strokeDasharray={`${c * p} ${c}`}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        ) : null}
      </Svg>
      <Text style={{ color: '#FFFFFF', fontSize: fs(size * 0.2), fontWeight: '800' }}>{Math.round(progress * 100)}%</Text>
    </View>
  );
}

/** Fondo de la tarjeta: negro con un brillo azul arriba a la derecha y otro verde muy suave abajo. */
export function Glow() {
  return (
    <Svg style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} width="100%" height="100%" preserveAspectRatio="none">
      <Defs>
        <RadialGradient id="blue" cx="92%" cy="0%" rx="75%" ry="90%">
          <Stop offset="0" stopColor="#3B6BFF" stopOpacity="0.55" />
          <Stop offset="1" stopColor="#3B6BFF" stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="lime" cx="0%" cy="100%" rx="60%" ry="70%">
          <Stop offset="0" stopColor="#C6F24E" stopOpacity="0.12" />
          <Stop offset="1" stopColor="#C6F24E" stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#blue)" />
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#lime)" />
    </Svg>
  );
}

export function HeroCard({
  label,
  amount,
  sub,
  progress,
  ringLabel,
  footer,
  footerRight,
  onFooterPress,
  top,
  hidden,
  onToggleHide,
  hideLabel,
}: {
  label: ReactNode;
  amount: string;
  sub?: string;
  /** null: sin límite (sin anillo). */
  progress: number | null;
  ringLabel?: string;
  footer?: string;
  footerRight?: string;
  onFooterPress?: () => void;
  top?: ReactNode;
  /** Modo discreto: el ojo de arriba a la derecha oculta o enseña las cantidades. */
  hidden?: boolean;
  onToggleHide?: () => void;
  hideLabel?: string;
}) {
  const fs = useFontScale();
  return (
    <View style={{ borderRadius: 28, backgroundColor: colors.hero, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)' }}>
      <Glow />
      <View style={{ padding: space.xl, paddingBottom: space.lg, gap: space.lg }}>
        {top || onToggleHide ? (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>{top}</View>
            {onToggleHide ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={hideLabel}
                onPress={onToggleHide}
                hitSlop={8}
                style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: -space.sm, marginTop: -space.sm, opacity: pressed ? 0.6 : 1 })}
              >
                <Icon name={hidden ? 'eyeOff' : 'eye'} size={20} color="rgba(255,255,255,0.75)" />
              </Pressable>
            ) : null}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ flex: 1, gap: 4 }}>
            {typeof label === 'string' ? <Text style={{ color: 'rgba(255,255,255,0.68)', fontSize: fs(14), fontWeight: '600' }}>{label}</Text> : label}
            <BigAmount text={amount} size={42} color="#FFFFFF" />
            {sub ? <Text style={{ color: 'rgba(255,255,255,0.68)', fontSize: fs(13.5) }}>{sub}</Text> : null}
          </View>
          {progress !== null ? <Ring progress={progress} label={ringLabel ?? ''} /> : null}
        </View>
        {footer ? (
          <Pressable
            accessibilityRole={onFooterPress ? 'button' : undefined}
            disabled={!onFooterPress}
            onPress={onFooterPress}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, opacity: pressed ? 0.7 : 1 })}
          >
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.accent }} />
            <Text style={{ flex: 1, color: '#FFFFFF', fontSize: fs(14.5), fontWeight: '700' }} numberOfLines={2}>{footer}</Text>
            {footerRight ? <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: fs(13) }}>{footerRight}</Text> : null}
            {onFooterPress ? <Icon name="chevronRight" size={16} color="rgba(255,255,255,0.6)" /> : null}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

/** Fila de botones redondos (Apuntar, Paga tu parte, Carpetas…). */
export function QuickActions({ items }: { items: { icon: IconName; label: string; onPress: () => void; strong?: boolean }[] }) {
  const fs = useFontScale();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {items.map((a) => (
        <Pressable
          key={a.label}
          accessibilityRole="button"
          accessibilityLabel={a.label}
          onPress={a.onPress}
          style={({ pressed }) => ({ flex: 1, alignItems: 'center', gap: space.sm, opacity: pressed ? 0.6 : 1 })}
        >
          <View style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: a.strong ? colors.primary : colors.surfaceAlt, borderWidth: a.strong ? 0 : 1, borderColor: colors.border }}>
            <Icon name={a.icon} size={22} color={a.strong ? colors.onPrimary : colors.text} />
          </View>
          <Text numberOfLines={1} style={{ color: colors.text, fontSize: fs(12.5), fontWeight: '600' }}>{a.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** «Taimo te ha encontrado X»: lleva a «Dinero que es tuyo». */
export function FoundCard({ title, subtitle, onPress }: { title: string; subtitle: string; onPress: () => void }) {
  const fs = useFontScale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${subtitle}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        padding: space.lg,
        borderRadius: radius.lg,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: `${colors.accent}55`,
        opacity: pressed ? 0.75 : 1,
      })}
    >
      <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="wallet" size={22} color={colors.onAccent} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: colors.text, fontSize: fs(16), fontWeight: '700' }}>{title}</Text>
        <Text style={{ color: colors.textMuted, fontSize: fs(13.5) }} numberOfLines={2}>{subtitle}</Text>
      </View>
      <Icon name="chevronRight" size={18} color={colors.textFaint} />
    </Pressable>
  );
}

/** Quita el emoji del principio de un texto («✅ Hecho» → «Hecho»; «Hola, Ana 👋» → «Hola, Ana»). */
export const plainText = (s: string) => s.replace(/^[\p{Extended_Pictographic}\u2600-\u27BF\uFE0F\s]+/u, '').replace(/[\s\uFE0F]*\p{Extended_Pictographic}[\uFE0F]*$/u, '');

/** Título y explicación de algo que Taimo ha encontrado. */
export function moneyBackText(m: MoneyBack, i18n: I18n): { title: string; body: string } {
  const { t, money, date } = i18n;
  const day = (iso?: string) => (iso ? date(`${iso}T12:00:00`, { day: 'numeric', month: 'long', year: 'numeric' }) : '');
  const v = { merchant: m.merchant, amount: money(m.amount), date: day(m.until), before: money(m.before ?? 0), now: money(m.now ?? 0), monthly: money(m.now ?? Math.round(m.amount / 12)), paid: money(m.paid ?? 0), year: String(m.year ?? ''), count: String(m.count ?? 0) };
  if (isTaxKind(m.kind)) return { title: t(`hm.${m.kind}Title` as TKey, v), body: t(`hm.${m.kind}Text` as TKey, v) };
  // Un primer cobro grande (anual): sin «al mes» ni «al año» inventados.
  if (m.kind === 'newSub' && m.yearly) return { title: t('back.newSubTitle', v), body: t('misc.newSubYearText', v) };
  return { title: t(`back.${m.kind}Title` as TKey, v), body: t(`back.${m.kind}Text` as TKey, v) };
}

export const moneyBackTitle = (m: MoneyBack, i18n: I18n) => moneyBackText(m, i18n).title;

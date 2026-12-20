import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { category } from '@/domain/categories';
import type { CategoryId } from '@/domain/types';
import { useStore } from '@/store/store';

import { Icon, type IconName } from './Icon';
import { applyFontScale, colors, font, fs, radius, scheme, space } from './theme';

/**
 * Letra del modo sencillo: aplica la escala (más grande si está activado) y
 * devuelve `fs` para calcular tamaños. Úsalo en cualquier pantalla con textos propios.
 */
export function useFontScale() {
  const { state } = useStore();
  applyFontScale(!!state.profile.simple);
  return fs;
}

export function Screen({ children, scroll = true, padded = true }: { children: ReactNode; scroll?: boolean; padded?: boolean }) {
  const content = <View style={[padded && st().padded, { gap: space.lg }]}>{children}</View>;
  return (
    <SafeAreaView style={st().screen} edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView contentContainerStyle={{ paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
          {content}
        </ScrollView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[st().card, style]}>{children}</View>;
}

export function Title({ children }: { children: ReactNode }) {
  useFontScale();
  return <Text style={font.title}>{children}</Text>;
}

export function H2({ children }: { children: ReactNode }) {
  const fs = useFontScale();
  const { icon, text } = splitIcon(children);
  if (!icon) return <Text style={font.h2}>{children}</Text>;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <Icon name={icon} size={fs(20)} color={colors.primary} stroke={2.1} />
      <Text style={[font.h2, { flexShrink: 1 }]}>{text}</Text>
    </View>
  );
}

export function Muted({ children, style }: { children: ReactNode; style?: object }) {
  useFontScale();
  return <Text style={[font.small, style]}>{children}</Text>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
}) {
  const fs = useFontScale();
  const { icon, text } = splitIcon(label);
  const textColor = disabled ? colors.textFaint : variant === 'primary' ? colors.onPrimary : variant === 'ghost' ? colors.primary : variant === 'danger' ? colors.danger : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={typeof text === 'string' ? text : label}
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        st().button,
        variant === 'primary' && { backgroundColor: colors.primary },
        variant === 'secondary' && { backgroundColor: colors.surfaceAlt },
        variant === 'ghost' && { backgroundColor: 'transparent' },
        variant === 'danger' && { backgroundColor: 'transparent', borderColor: colors.danger, borderWidth: 1 },
        pressed && !disabled && { opacity: 0.8 },
        // Desactivado: gris y sin color, para que se note también en modo oscuro.
        disabled && { backgroundColor: variant === 'ghost' ? 'transparent' : colors.surfaceAlt, borderColor: colors.border, borderWidth: variant === 'ghost' ? 0 : 1, opacity: 0.7 },
      ]}
    >
      {icon ? <Icon name={icon} size={fs(18)} color={textColor} stroke={2.2} /> : null}
      <Text
        style={[
          st().buttonText,
          { fontSize: fs(16), flexShrink: 1 },
          variant === 'primary' && { color: colors.onPrimary },
          variant === 'ghost' && { color: colors.primary },
          variant === 'danger' && { color: colors.danger },
          disabled && { color: colors.textFaint },
        ]}
      >
        {text}
      </Text>
    </Pressable>
  );
}

/** Texto que empieza por un emoji conocido («🔔 Avisos»): el emoji se dibuja como icono de línea del mismo color. */
export function IconText({ children, style, iconColor }: { children: ReactNode; style?: TextStyle | TextStyle[]; iconColor?: string }) {
  const f = useFontScale();
  const { icon, text } = splitIcon(children);
  if (!icon) return <Text style={style}>{children}</Text>;
  const flat = StyleSheet.flatten(style) ?? {};
  const size = Math.round((flat.fontSize ?? f(16)) * 1.1);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
      <View style={{ paddingTop: Math.max(0, ((flat.lineHeight ?? size * 1.3) - size) / 2) }}>
        <Icon name={icon} size={size} color={iconColor ?? (flat.color as string) ?? colors.text} stroke={2.1} />
      </View>
      <Text style={[flat, { flexShrink: 1, textAlign: flat.textAlign === 'center' ? 'left' : flat.textAlign }]}>{text}</Text>
    </View>
  );
}

/** Botón grande y claro para las acciones principales (Inicio). */
// Los emojis de los botones grandes se ven como iconos de línea, como en el resto de la app.
// (Los que no están aquí, como el emoji de un grupo, se dejan tal cual.)
const BUTTON_ICONS: Record<string, IconName> = {
  '✅': 'check', '✓': 'check', '✋': 'x', '🅿️': 'car', '🏧': 'card', '🏷️': 'folder', '💬': 'message',
  '💳': 'card', '💶': 'cash', '📤': 'share', '🤔': 'search', '🚫': 'x', '📷': 'camera',
  '🛡️': 'shield', '🔎': 'search', '🔍': 'search', '🔒': 'lock', '🏦': 'bank', '🐷': 'wallet', '🐜': 'coffee',
  '📉': 'trendDown', '📈': 'trendUp', '📋': 'copy', '➕': 'plus', '🍽️': 'utensils', '🛍️': 'bag', '🎁': 'gift',
  '🎯': 'target', '🔔': 'bell', '⚠️': 'alert', '🤖': 'phone', '🍏': 'phone', '📅': 'calendar', '🤝': 'users', '✨': 'zap', '⚡': 'zap', '⚙️': 'sliders', '🧾': 'receipt', '👍': 'check', '🧘': 'heart', '⏳': 'info',
};

/** Separa un emoji conocido al principio del texto («💬 Opinión») para dibujarlo como icono de línea. */
export function splitIcon(children: ReactNode): { icon?: IconName; text: ReactNode } {
  const parts = Array.isArray(children) ? children : [children];
  if (!parts.every((p) => typeof p === 'string' || typeof p === 'number')) return { text: children };
  const full = parts.join('');
  const m = /^(\S+)\s+([\s\S]*)$/u.exec(full);
  if (m && BUTTON_ICONS[m[1]]) return { icon: BUTTON_ICONS[m[1]], text: m[2] };
  return { text: children };
}

export function BigButton({ label, emoji, onPress, variant = 'primary' }: { label: string; emoji?: string; onPress: () => void; variant?: 'primary' | 'secondary' }) {
  const primary = variant === 'primary';
  const fs = useFontScale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.sm,
        minHeight: fs(primary ? 56 : 52),
        borderRadius: radius.pill,
        paddingHorizontal: space.lg,
        backgroundColor: primary ? colors.primary : colors.surfaceAlt,
        borderWidth: 0,
        borderColor: colors.border,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {emoji && BUTTON_ICONS[emoji] ? (
        <Icon name={BUTTON_ICONS[emoji]} size={fs(20)} color={primary ? colors.onPrimary : colors.text} stroke={2.2} />
      ) : emoji ? (
        <Text style={{ fontSize: fs(primary ? 26 : 22), color: primary ? colors.onPrimary : colors.text, fontWeight: '700' }}>{emoji}</Text>
      ) : null}
      <Text style={{ flexShrink: 1, textAlign: 'center', fontSize: fs(17), fontWeight: '600', color: primary ? colors.onPrimary : colors.text }}>{label}</Text>
    </Pressable>
  );
}

export function Input(props: TextInputProps & { label?: string }) {
  const { label, style, ...rest } = props;
  const fs = useFontScale();
  return (
    <View style={{ gap: space.xs }}>
      {label ? <Muted>{label}</Muted> : null}
      {/* Sin etiqueta propia, el lector de pantalla lee la etiqueta visible o el ejemplo. */}
      <TextInput
        placeholderTextColor={colors.textFaint}
        style={[st().input, { fontSize: fs(17) }, style]}
        {...rest}
        accessibilityLabel={rest.accessibilityLabel ?? label ?? rest.placeholder}
      />
    </View>
  );
}

/** `alerts` colorea en ámbar/rojo al acercarse o pasar del límite; desactívalo para barras comparativas. */
export function ProgressBar({ progress, color = colors.primary, alerts = true }: { progress: number; color?: string; alerts?: boolean }) {
  const pct = Math.max(0, Math.min(1, progress)) * 100;
  const barColor = !alerts ? color : progress > 1 ? colors.danger : progress >= 0.8 ? colors.warning : color;
  return (
    <View style={st().track}>
      <View style={[st().fill, { width: `${pct}%`, backgroundColor: barColor }]} />
    </View>
  );
}

export function CategoryBadge({ id, size = 40 }: { id: CategoryId; size?: number }) {
  const c = category(id);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: `${c.color}22`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={c.icon} size={Math.round(size * 0.5)} color={c.color} />
    </View>
  );
}

export function Chip({ label, selected, onPress, icon, iconColor }: { label: string; selected?: boolean; onPress: () => void; icon?: IconName; iconColor?: string }) {
  const fs = useFontScale();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={[st().chip, icon && { flexDirection: 'row', alignItems: 'center', gap: 6 }, selected && { backgroundColor: colors.text, borderColor: colors.text }]}
    >
      {icon ? <Icon name={icon} size={fs(16)} color={selected ? colors.bg : iconColor ?? colors.text} /> : null}
      <Text style={{ color: selected ? colors.bg : colors.text, fontSize: fs(15), fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space.md }, style]}>{children}</View>;
}

const EMPTY_ICONS: Record<string, IconName> = {
  '📭': 'list', '🔍': 'search', '📅': 'calendar', '👥': 'users', '👛': 'wallet', '🐷': 'wallet', '🎉': 'check', '🤷': 'info', '🔗': 'info',
};

export function Empty({ emoji, text }: { emoji: string; text: string }) {
  const fs = useFontScale();
  const icon = EMPTY_ICONS[emoji] ?? BUTTON_ICONS[emoji];
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.xl, gap: space.sm }}>
      {icon ? (
        <View style={{ width: fs(64), height: fs(64), borderRadius: fs(32), backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center', marginBottom: space.xs }}>
          <Icon name={icon} size={fs(28)} color={colors.textMuted} />
        </View>
      ) : (
        <Text style={{ fontSize: fs(36) }}>{emoji}</Text>
      )}
      <Muted style={{ textAlign: 'center' }}>{text}</Muted>
    </View>
  );
}

/**
 * Aviso corto que aparece unos segundos (p. ej. «Hecho · Deshacer» o «Mensaje copiado»).
 * Se lee en voz alta con el lector de pantalla.
 */
export function Notice({ text, actionLabel, onAction, tone = 'success' }: { text: string; actionLabel?: string; onAction?: () => void; tone?: 'success' | 'warning' }) {
  const color = tone === 'warning' ? colors.warning : colors.primary;
  const fs = useFontScale();
  return (
    <View
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: colors.primarySoft, borderColor: color, borderWidth: 1, borderRadius: radius.md, padding: space.md }}
    >
      <Text style={{ flex: 1, color: colors.text, fontSize: fs(16), fontWeight: '600' }}>{text}</Text>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', paddingHorizontal: space.sm }}>
          <Text style={{ color, fontSize: fs(17), fontWeight: '700', textDecorationLine: 'underline' }}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Estilos rehechos cuando cambia el tema (claro/oscuro). */
let cached: { scheme: string; styles: ReturnType<typeof makeStyles> } | null = null;
function st() {
  if (!cached || cached.scheme !== scheme()) cached = { scheme: scheme(), styles: makeStyles() };
  return cached.styles;
}

const makeStyles = () => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  padded: { padding: space.lg },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
  },
  button: {
    borderRadius: radius.pill,
    paddingVertical: 14,
    paddingHorizontal: space.xl,
    minHeight: 52,
    flexDirection: 'row',
    gap: space.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: colors.text, fontSize: 16, fontWeight: '600', textAlign: 'center' },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: 15,
    minHeight: 52,
    color: colors.text,
    fontSize: 17,
    borderWidth: 1,
    borderColor: colors.border,
  },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: radius.pill,
    borderWidth: 0,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
});

import * as Linking from 'expo-linking';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, Share, Text, View } from 'react-native';

import { claimAmount, claimLink, decodeBill, newDinerId, sharedPart } from '@/domain/table';
import { useI18n } from '@/i18n';
import { trackGuest } from '@/beta/stats';
import { webBase } from '@/sync/api';
import { BigButton, Button, Card, Empty, H2, Input, Muted, Row, Screen, IconText } from '@/ui/components';
import { PayButtons } from '@/ui/PayButtons';
import { HomeButton } from '@/ui/HomeButton';
import { colors, radius, space } from '@/ui/theme';

/** Teléfono de Bizum → número para abrir el chat de WhatsApp de quien pagó. */
function whatsappNumber(bizum?: string): string | null {
  const d = (bizum ?? '').replace(/[^\d+]/g, '').replace(/^00/, '+');
  if (/^[67]\d{8}$/.test(d)) return `34${d}`;
  if (/^\+\d{8,15}$/.test(d)) return d.slice(1);
  return null;
}

/**
 * Id al azar de este comensal para esta mesa. En el navegador se guarda, así
 * que si vuelve a mandar el aviso se actualiza en vez de salir dos veces.
 */
function dinerId(billId: string): string {
  const key = `taimo-mesa-${billId}`;
  try {
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem(key);
      if (saved && /^[a-z0-9]{4,24}$/.test(saved)) return saved;
      const id = newDinerId();
      localStorage.setItem(key, id);
      return id;
    }
  } catch {
    // Sin almacenamiento (modo privado…): vale un id nuevo.
  }
  return newDinerId();
}

/**
 * «Paga tu parte» para quien está en la mesa: se abre al escanear el QR, en el
 * navegador y sin tener Taimo. Toca lo que has tomado, paga y avisa.
 */
export default function Mesa() {
  const params = useLocalSearchParams<{ d?: string }>();
  const { t, moneyIn } = useI18n();
  const bill = useMemo(() => {
    const hash = Platform.OS === 'web' && typeof window !== 'undefined' ? window.location.hash : '';
    return decodeBill(hash.length > 1 ? hash : params.d ?? '');
  }, [params.d]);
  const [name, setName] = useState('');
  const [picked, setPicked] = useState<number[]>([]);
  const [sent, setSent] = useState(false);
  const diner = useMemo(() => (bill ? dinerId(bill.id) : ''), [bill?.id]);

  // Beta: cuántas mesas se abren (sin guardar nada en el navegador del invitado).
  useEffect(() => {
    if (bill) trackGuest('mesa_opened', { web: Platform.OS === 'web', items: bill.i.length, people: bill.n, bizum: !!bill.p.bizum });
  }, [bill?.id]);

  if (!bill) {
    return (
      <Screen>
        <Stack.Screen options={{ headerShown: false }} />
        <Empty emoji="🔗" text={t('plink.broken')} />
        <Button label={t('mesa.goTaimo')} variant="secondary" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const money = (c: number) => moneyIn(c, bill.c);
  const shared = new Set(bill.s ?? []);
  const total = bill.i.reduce((s, [, a]) => s + a, 0) + (bill.x ?? 0);
  const onlyTotal = bill.i.length === 0 || bill.i.every((_, i) => shared.has(i));
  const amount = claimAmount(bill, picked);
  const toggle = (i: number) => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]));
  const ready = name.trim().length > 0 && amount > 0;

  async function notify(cash = false) {
    const link = claimLink(webBase(), { b: bill!.id, w: name.trim(), i: picked, a: amount, u: diner, ...(cash ? { k: 'cash' as const } : {}) });
    // Sin nombre del sitio, la frase va sin «de …» (nada de «de 🍽️»).
    const message = cash
      ? t('mesa2.sentCash', { name: bill!.t, amount: money(amount), link })
      : bill!.m
        ? t('mesa.sentMessage', { name: bill!.t, amount: money(amount), place: bill!.m, link })
        : t('fixa.sentMessageNoPlace', { name: bill!.t, amount: money(amount), link });
    setSent(true);
    trackGuest('mesa_notify', { web: Platform.OS === 'web', cash, items: picked.length });
    if (Platform.OS !== 'web') {
      await Share.share({ message });
      return;
    }
    const phone = whatsappNumber(bill!.p.bizum);
    await Linking.openURL(`https://wa.me/${phone ?? ''}?text=${encodeURIComponent(message)}`);
  }

  return (
    <Screen>
      <Stack.Screen options={{ headerShown: false }} />
      {Platform.OS !== 'web' ? <HomeButton /> : null}
      <Text style={{ fontSize: 48, textAlign: 'center' }}>🍽️</Text>
      <Text style={{ color: colors.text, fontSize: 26, fontWeight: '700', textAlign: 'center' }}>{t('mesa.title')}</Text>
      <Muted style={{ textAlign: 'center', fontSize: 17 }}>
        {bill.m ? t('mesa.paidBy', { name: bill.t, amount: money(total), place: bill.m }) : t('fixa.paidByNoPlace', { name: bill.t, amount: money(total) })}
      </Muted>

      <Input label={t('mesa.who')} placeholder={t('mesa.whoPlaceholder')} value={name} onChangeText={setName} autoCapitalize="words" />

      {onlyTotal ? (
        <Card>
          <Text style={{ color: colors.text, fontSize: 18 }}>{t('mesa.equal', { count: bill.n, amount: money(sharedPart(bill)) })}</Text>
        </Card>
      ) : (
        <Card>
          <H2>{t('mesa.tapYours')}</H2>
          {bill.i.map(([item, price], i) =>
            shared.has(i) ? null : (
              <Pressable
                key={i}
                onPress={() => toggle(i)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: picked.includes(i) }}
                // El lector ya dice si está marcado: sin leer «✅»/«⬜».
                accessibilityLabel={`${item}, ${money(price)}`}
                style={{
                  minHeight: 56,
                  borderRadius: radius.md,
                  borderWidth: 2,
                  borderColor: picked.includes(i) ? colors.primary : colors.border,
                  backgroundColor: picked.includes(i) ? colors.primarySoft : colors.surface,
                  paddingHorizontal: space.md,
                  justifyContent: 'center',
                }}
              >
                <Row style={{ justifyContent: 'space-between' }}>
                  <Text style={{ color: colors.text, fontSize: 18, flex: 1 }} numberOfLines={2}>
                    {picked.includes(i) ? '✅ ' : '⬜ '}
                    {item}
                  </Text>
                  <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>{money(price)}</Text>
                </Row>
              </Pressable>
            ),
          )}
          {/* Lo que no son platos (servicio, pan, propina), en su propia línea. */}
          {(bill.x ?? 0) > 0 ? (
            <IconText style={{ color: colors.text, fontSize: 17 }}>🧾 {t('fixa.extraLine', { amount: money(bill.x ?? 0), each: money(Math.round((bill.x ?? 0) / bill.n)) })}</IconText>
          ) : null}
          {sharedPart(bill) > 0 ? (
            <Muted style={{ fontSize: 16 }}>
              🤝 {t('mesa.shared', { count: bill.n, amount: money(sharedPart(bill)) })}
              {bill.s?.length ? `: ${bill.s.map((i) => bill.i[i][0]).join(', ')}` : ''}
            </Muted>
          ) : null}
        </Card>
      )}

      <Card style={{ backgroundColor: colors.primarySoft, borderColor: colors.primaryDark, alignItems: 'center' }}>
        <Text style={{ color: colors.textMuted, fontSize: 18 }}>{t('mesa.yourPart')}</Text>
        <Text style={{ color: colors.text, fontSize: 48, fontWeight: '700' }} adjustsFontSizeToFit numberOfLines={1} accessibilityRole="header">
          {money(amount)}
        </Text>
      </Card>

      {amount > 0 ? (
        <View style={{ gap: space.sm }}>
          <H2>{t('mesa.pay', { name: bill.t })}</H2>
          {/* Aviso contra estafas: el enlace lo puede haber hecho cualquiera (igual que en «pay»). */}
          <View
            accessibilityRole="alert"
            style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start', backgroundColor: colors.surface, borderColor: colors.warning, borderWidth: 1.5, borderRadius: radius.md, padding: space.md }}
          >
            <Text style={{ fontSize: 20 }}>🛡️</Text>
            <Text style={{ color: colors.text, fontSize: 17, lineHeight: 24, flex: 1 }}>{t('plink.verify', { name: bill.t })}</Text>
          </View>
          <PayButtons name={bill.t} pay={bill.p} amount={amount} currency={bill.c} />
        </View>
      ) : null}

      {sent ? (
        <Card>
          <Text style={{ color: colors.success, fontSize: 18, textAlign: 'center' }}>{t('mesa.done', { name: bill.t })}</Text>
        </Card>
      ) : null}
      <BigButton emoji="✅" label={t('mesa.notify', { name: bill.t })} onPress={() => (ready ? notify() : undefined)} variant={ready ? 'primary' : 'secondary'} />
      {ready ? <Button label={`💵 ${t('mesa2.iPaidCash', { name: bill.t })}`} variant="ghost" onPress={() => notify(true)} /> : null}
      {!ready ? <Muted style={{ textAlign: 'center' }}>{name.trim() ? t('mesa.pickSomething') : t('mesa.needName')}</Muted> : null}

      {Platform.OS === 'web' ? (
        <Card>
          <Text style={{ color: colors.text, fontSize: 16, lineHeight: 22 }}>💚 {t('plink.footer')}</Text>
          <Button
            label={t('plink.getApp')}
            variant="ghost"
            onPress={() => {
              trackGuest('guest_get_app', { from: 'mesa' });
              router.replace('/');
            }}
          />
        </Card>
      ) : null}
    </Screen>
  );
}

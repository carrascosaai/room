import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';

import { categoryStatus } from '@/domain/budget';
import { parseCaptureParams, type CapturePayload } from '@/domain/capture';
import { topUpDecision, topUpLabel } from '@/domain/topup';
import type { Expense } from '@/domain/types';
import { useI18n } from '@/i18n';
import { expenseFromCapture, reducer, useStore } from '@/store/store';
import { Button, Card, CategoryBadge, Muted, Row, Screen, Title } from '@/ui/components';
import { purchaseMessage } from '@/ui/messages';
import { Icon } from '@/ui/Icon';
import { colors, space } from '@/ui/theme';

/**
 * Destino del enlace `taimo://capture?amount=…&merchant=…&card=…` que abre el
 * Atajo de iOS (disparador "Transacción" de Wallet) justo después de pagar.
 * Registra el gasto y enseña cuánto te queda en esa categoría.
 */
export default function Capture() {
  const params = useLocalSearchParams<Record<string, string>>();
  const { state, dispatch } = useStore();
  const i18n = useI18n();
  const { t, money } = i18n;
  const [result, setResult] = useState<{ expense: Expense; duplicate: boolean; message: string } | null>(null);
  const [error, setError] = useState(false);
  const [topUp, setTopUp] = useState<CapturePayload | null>(null);
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const payload = parseCaptureParams(params, state.learnedCategories, new Date(), t('capture.defaultMerchant'), state.profile.currency);
    if (!payload) {
      setError(true);
      return;
    }
    // Recargar tu Revolut (o similar): según lo que respondiste para ese destino (o se pregunta).
    if (payload.topUp) {
      const key = payload.topUpKey ?? 'card';
      if (topUpDecision(state.topUpRules, key) !== 'spend') {
        setTopUp(payload);
        return;
      }
      payload.category = 'otros';
      payload.topUp = undefined;
    }
    let next = state;
    if (payload.balance !== undefined && payload.account) {
      const action = { type: 'setAccountBalance', account: payload.account, amount: payload.balance, date: payload.date } as const;
      dispatch(action);
      next = reducer(next, action);
    }
    const { expense, duplicate } = expenseFromCapture(next, payload);
    if (!duplicate) {
      const action = { type: 'addExpense', expense } as const;
      dispatch(action);
      next = reducer(next, action);
    }
    setResult({ expense, duplicate, message: purchaseMessage(i18n, categoryStatus(next, expense.category)) });
  }, [params, state, dispatch, i18n, t]);

  if (error) {
    return (
      <Screen>
        <Title>{t('capture.errorTitle')}</Title>
        <Muted>{t('capture.errorText')}</Muted>
        <Button label={t('capture.addManually')} onPress={() => router.replace('/gasto')} />
        <Button label={t('capture.howTo')} variant="secondary" onPress={() => router.replace('/automation')} />
      </Screen>
    );
  }

  if (topUp) {
    const key = topUp.topUpKey ?? 'card';
    const name = key === 'card' ? t('hm.topUpOwnCard') : topUpLabel(key, topUp.merchant);
    const known = topUpDecision(state.topUpRules, key) === 'track';
    const answer = (choice: 'track' | 'spend') => {
      dispatch({ type: 'answerTopUp', key, choice, label: key === 'card' ? t('hm.topUpCardExpense') : name, ...(topUpLabel(key) === key && key !== 'card' ? { name: topUp.merchant } : {}) });
      if (choice === 'spend') {
        const { expense, duplicate } = expenseFromCapture(state, { ...topUp, topUp: undefined, category: 'otros', merchant: key === 'card' ? t('hm.topUpCardExpense') : name });
        if (!duplicate) dispatch({ type: 'addExpense', expense });
      }
      router.replace('/');
    };
    return (
      <Screen>
        <View style={{ alignItems: 'center', gap: space.md, paddingTop: space.xl }}>
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="repeat" size={32} color={colors.primary} />
          </View>
          <Text style={{ color: colors.text, fontSize: 44, fontWeight: '700' }}>{money(topUp.amount)}</Text>
          <Text style={{ color: colors.text, fontSize: 20, fontWeight: '700', textAlign: 'center' }}>{t('capture.topUpTitle', { name })}</Text>
          <Muted style={{ textAlign: 'center' }}>{known ? `${t('capture.topUpText', { name })} ${t('hm.topUpRemember', { name })}` : t('hm.topUpBody', { name })}</Muted>
        </View>
        {known ? (
          <Button label={t('capture.ok')} onPress={() => router.replace('/')} />
        ) : (
          <>
            <Button label={t('hm.topUpTrack')} onPress={() => answer('track')} />
            <Button label={t('hm.topUpSpend')} variant="secondary" onPress={() => answer('spend')} />
          </>
        )}
      </Screen>
    );
  }

  if (!result) return <Screen>{null}</Screen>;
  const { expense } = result;

  return (
    <Screen>
      <View style={{ alignItems: 'center', gap: space.md, paddingTop: space.xl }}>
        <Text style={{ fontSize: 48 }}>⚡</Text>
        <Muted>{result.duplicate ? t('capture.duplicate') : t('capture.auto')}</Muted>
        <Text style={{ color: colors.text, fontSize: 44, fontWeight: '700' }}>{money(expense.amount)}</Text>
        <Text style={{ color: colors.textMuted, fontSize: 17 }}>{expense.merchant}</Text>
      </View>
      <Card>
        <Row>
          <CategoryBadge id={expense.category} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{t(`cat.${expense.category}`)}</Text>
            <Muted>{result.message}</Muted>
          </View>
        </Row>
      </Card>
      <Button label={t('capture.ok')} onPress={() => router.replace('/')} />
      {result.duplicate ? null : (
        // El enlace lo puede abrir cualquier app: si no era tuyo, se quita en un toque.
        <Button
          label={t('quick.undo')}
          variant="secondary"
          onPress={() => {
            dispatch({ type: 'deleteExpense', id: expense.id });
            router.replace('/');
          }}
        />
      )}
      <Button
        label={t('capture.change')}
        variant="secondary"
        onPress={() => router.replace({ pathname: expense.original ? '/add' : '/gasto', params: { id: expense.id } })}
      />
    </Screen>
  );
}

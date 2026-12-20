import { useCallback, useEffect, useRef } from 'react';
import { AppState as RNAppState, Platform } from 'react-native';

import { drainPending, rebindListener, reportMissed } from 'taimo-capture';

import { categoryStatus } from '@/domain/budget';
import { parseCaptureParams, pendingKind, type CapturePayload } from '@/domain/capture';
import { budgetCrossings } from '@/domain/insights';
import { atmFee, parseCashWithdrawal, parseIncoming, parseSalary } from '@/domain/incoming';
import { parseQuickAdd, quickExpense } from '@/domain/smart';
import { parseTopUp, topUpDecision, topUpExpense, topUpLabel, type PendingTopUp } from '@/domain/topup';
import { FALLBACK } from '@/fx/fx';
import { PAYMENT_APPS, parseBankNotice, parsePaymentNotification, type RawNotification } from '@/domain/notifications';
import { balanceAfter } from '@/domain/lowBalance';
import { discreetI18n, type I18n } from '@/i18n';
import { notifyNow } from '@/notifications/local';
import { expenseFromCapture, newId, reducer, useStore } from '@/store/store';
import { purchaseMessage } from '@/ui/messages';

/**
 * Convierte en gastos los pagos que el móvil ha guardado mientras Taimo estaba
 * cerrado: en iPhone los deja la acción "Log payment in Taimo" de Atajos, en
 * Android el lector de notificaciones. Se ejecuta al abrir la app y al volver.
 */
/** Nombre del banco de un aviso de Android (como en «Tus cuentas»). */
function androidBank(item: { package?: string; title?: string }): string | undefined {
  return (item.package && PAYMENT_APPS[item.package]) || item.title?.trim().slice(0, 32) || undefined;
}

export function useNativeCaptures(i18n: I18n, onCaptured?: (count: number) => void) {
  const defaultMerchant = i18n.t('capture.defaultMerchant');
  const { state, dispatch } = useStore();
  const stateRef = useRef(state);
  stateRef.current = state;

  const drain = useCallback(() => {
    const items = drainPending();
    if (items.length === 0) return;
    const before = stateRef.current;
    let current = before;
    let added = 0;
    // Nómina, Bizum recibido o cajero: el saldo de esa cuenta cambia aunque no sea un pago.
    const bump = (bank: string | undefined, text: string, delta: number, date: string) => {
      const r = balanceAfter(current.accounts, bank, text, delta, date, current.profile.currency);
      if (!r) return;
      const action = { type: 'setAccountBalance', account: r.account, amount: r.amount, date } as const;
      dispatch(action);
      current = reducer(current, action);
    };
    // La comisión del cajero («Comisión: 2,00 €») sí es un gasto (una vez, aunque el aviso llegue dos veces).
    const addAtmFee = (raw: { title?: string; text?: string }, bank: string | undefined, app: string | undefined, date: string) => {
      const fee = atmFee(raw, current.profile.currency);
      if (!fee) return;
      const merchant = i18n.t('misc.atmFee');
      const t = new Date(date).getTime();
      if (current.expenses.some((e) => e.merchant === merchant && e.amount === fee && Math.abs(new Date(e.date).getTime() - t) < 600_000)) return;
      const expense = { id: newId(), amount: fee, merchant, category: 'otros' as const, date, source: 'notificacion' as const, ...(app ? { app } : {}), ...(bank ? { account: bank } : {}) };
      const action = { type: 'addExpense', expense } as const;
      dispatch(action);
      current = reducer(current, action);
      bump(bank, `${raw.title ?? ''}\n${raw.text ?? ''}`, -fee, date);
      added++;
    };
    // Dinero a otra cuenta tuya: según lo que respondiste para ese destino, es gasto, no lo es o se pregunta.
    const topUp = (t: PendingTopUp) => {
      const decision = topUpDecision(current.topUpRules, t.key);
      if (decision === 'track') return;
      const action =
        decision === 'spend'
          ? ({ type: 'addExpense', expense: topUpExpense(t, t.key === 'card' ? i18n.t('hm.topUpCardExpense') : topUpLabel(t.key, t.name)) } as const)
          : ({ type: 'addTopUp', topUp: t } as const);
      dispatch(action);
      current = reducer(current, action);
      if (decision === 'spend') added++;
    };
    for (const item of items) {
      const kind = pendingKind(item, Platform.OS);
      if (kind === 'topup') {
        const t = parseTopUp(item as { title?: string; text?: string; postedAt?: string }, newId(), current.profile.currency);
        if (t) {
          topUp({ ...t, app: item.package });
          bump(androidBank(item), `${item.title ?? ''}\n${item.text ?? ''}`, -t.amount, t.date);
        }
        continue;
      }
      // Siri: «50 euros en comida» (sobre todo pagos en efectivo).
      if (kind === 'siri') {
        const q = parseQuickAdd(item.text, current);
        if (!q) continue;
        const when = item.date ? new Date(item.date) : new Date();
        const expense = quickExpense(q, current, current.fx ?? FALLBACK, {
          id: newId(),
          now: Number.isNaN(when.getTime()) ? new Date() : when,
          fallbackMerchant: i18n.t(`cat.${q.category}`),
          note: '🎙️ Siri',
        });
        const action = { type: 'addExpense', expense } as const;
        dispatch(action);
        current = reducer(current, action);
        added++;
        continue;
      }
      // Bizum que te han mandado: no es un gasto; se guarda para saldar deudas de grupo.
      if (kind === 'incoming') {
        const inc = parseIncoming(item as { title?: string; text?: string; postedAt?: string }, newId(), current.profile.currency);
        if (inc) {
          const action = { type: 'addIncoming', incoming: inc } as const;
          dispatch(action);
          current = reducer(current, action);
          bump(androidBank(item), `${item.title ?? ''}\n${item.text ?? ''}`, inc.amount, inc.date);
        }
        continue;
      }
      // La nómina: no es un gasto; se guarda para enseñar lo gastado desde que cobraste.
      if (kind === 'salary') {
        const pay = parseSalary(item as { title?: string; text?: string; postedAt?: string }, current.profile.currency);
        if (pay) {
          const action = { type: 'setSalary', salary: pay } as const;
          dispatch(action);
          current = reducer(current, action);
          bump(androidBank(item), `${item.title ?? ''}\n${item.text ?? ''}`, pay.amount, pay.date);
        }
        continue;
      }
      // Dinero sacado del cajero: al monedero, solo si ya usas el monedero de efectivo.
      if (kind === 'cash') {
        const got = parseCashWithdrawal(item as { title?: string; text?: string; postedAt?: string }, current.profile.currency);
        addAtmFee(item as { title?: string; text?: string }, androidBank(item), item.package, (item as { postedAt?: string }).postedAt ?? new Date().toISOString());
        if (got) bump(androidBank(item), `${item.title ?? ''}\n${item.text ?? ''}`, -got.amount, got.date);
        const w = current.cash ? got : null;
        if (w) {
          const action = { type: 'cashWithdraw', id: newId(), amount: w.amount, date: w.date } as const;
          dispatch(action);
          current = reducer(current, action);
        }
        continue;
      }
      let payload: CapturePayload | null;
      if (kind === 'banknotice') {
        const when = item.date ? new Date(item.date) : new Date();
        payload = parseBankNotice(item.text ?? '', item.app ?? '', {
          learned: current.learnedCategories,
          home: current.profile.currency,
          defaultMerchant,
          postedAt: Number.isNaN(when.getTime()) ? undefined : when.toISOString(),
        });
        // iPhone: un aviso que no es un pago puede ser un Bizum recibido o dinero sacado del cajero (igual que en Android).
        if (!payload) {
          const raw = { text: item.text ?? '', postedAt: Number.isNaN(when.getTime()) ? undefined : when.toISOString() };
          const tu = parseTopUp(raw, newId(), current.profile.currency);
          if (tu) {
            topUp({ ...tu, app: item.app ? `ios:${item.app}` : undefined });
            bump(item.app, raw.text, -tu.amount, tu.date);
            continue;
          }
          const pay = parseSalary(raw, current.profile.currency);
          if (pay) {
            const action = { type: 'setSalary', salary: pay } as const;
            dispatch(action);
            current = reducer(current, action);
            bump(item.app, raw.text, pay.amount, pay.date);
            continue;
          }
          const inc = parseIncoming(raw, newId(), current.profile.currency);
          const w0 = inc ? null : parseCashWithdrawal(raw, current.profile.currency);
          // El Atajo a veces se dispara dos veces: el mismo importe en 10 minutos es la misma retirada.
          const w = current.cash && w0 && !(current.cash?.withdrawals ?? []).some((x) => x.amount === w0.amount && Math.abs(new Date(x.date).getTime() - new Date(w0.date).getTime()) < 600_000) ? w0 : null;
          if (!inc && (!w0 || !current.cash || w)) addAtmFee(raw, item.app, item.app ? `ios:${item.app}` : undefined, raw.postedAt ?? new Date().toISOString());
          if (inc) bump(item.app, raw.text, inc.amount, inc.date);
          else if (w0 && (!current.cash || w)) bump(item.app, raw.text, -w0.amount, w0.date);
          const action = inc ? ({ type: 'addIncoming', incoming: inc } as const) : w ? ({ type: 'cashWithdraw', id: newId(), amount: w.amount, date: w.date } as const) : null;
          if (action) {
            dispatch(action);
            current = reducer(current, action);
          }
          continue;
        }
      } else if (kind === 'notification') {
        payload = parsePaymentNotification(item as unknown as RawNotification, {
          learned: current.learnedCategories,
          home: current.profile.currency,
          defaultMerchant,
          ignored: current.ignoredApps,
        });
      } else {
        const when = item.date ? new Date(item.date) : new Date();
        payload = parseCaptureParams(item, current.learnedCategories, Number.isNaN(when.getTime()) ? new Date() : when, defaultMerchant, current.profile.currency);
      }
      // Recargar tu Revolut (o similar) desde otro banco: se decide según el destino.
      if (payload?.topUp) {
        topUp({ id: newId(), amount: payload.amount, date: payload.date, key: payload.topUpKey ?? 'card', ...(payload.topUpKey && payload.topUpKey !== 'card' && topUpLabel(payload.topUpKey) === payload.topUpKey ? { name: payload.merchant } : {}) });
        continue;
      }
      if (!payload) {
        // Para la pantalla «¿Funciona?» (solo se guarda si el modo comprobación está encendido).
        if (kind === 'notification') reportMissed(item);
        continue;
      }
      // El saldo que trae el aviso («Saldo: 27,97 €») se guarda en su cuenta.
      if (payload.balance !== undefined && payload.account) {
        const action = { type: 'setAccountBalance', account: payload.account, amount: payload.balance, date: payload.date } as const;
        dispatch(action);
        current = reducer(current, action);
      }
      const { expense, duplicate } = expenseFromCapture(current, payload);
      if (duplicate) continue;
      const action = { type: 'addExpense', expense } as const;
      dispatch(action);
      current = reducer(current, action);
      added++;
      // Sin saldo en el aviso: se resta el pago del último saldo conocido de esa cuenta.
      const known = payload.account ? current.accounts?.[payload.account]?.balance : undefined;
      if (payload.balance === undefined && known && payload.account && (payload.currency ?? current.profile.currency) === current.profile.currency && new Date(known.date).getTime() < new Date(expense.date).getTime()) {
        const b = { type: 'setAccountBalance', account: payload.account, amount: known.amount - payload.amount, date: expense.date } as const;
        dispatch(b);
        current = reducer(current, b);
      }
    }
    if (added === 0) return;
    onCaptured?.(added);
    // Si estos pagos te han hecho llegar al 80 % o pasarte en alguna categoría, avisa.
    for (const alert of budgetCrossings(before, current)) {
      notifyNow('Taimo', purchaseMessage(discreetI18n(i18n, current.profile.hideAmounts), categoryStatus(current, alert.category))).catch(() => {});
    }
  }, [dispatch, onCaptured, defaultMerchant, i18n]);

  useEffect(() => {
    // Por si Samsung, Xiaomi… han desconectado el lector mientras Taimo estaba cerrado.
    if (Platform.OS === 'android') rebindListener();
    drain();
    const sub = RNAppState.addEventListener('change', (s) => {
      if (s === 'active') drain();
    });
    return () => sub.remove();
  }, [drain]);
}

import AsyncStorage from '@react-native-async-storage/async-storage';

import { loadChunked, saveChunked } from './persist';
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';

import { emitBeta } from '@/beta/bus';
import { eventForAction } from '@/domain/betaEvents';

import { rebaseKid, sanitizeKids, type Kid, type KidMove } from '@/domain/allowance';
import { restoredState } from '@/domain/backup';
import { adjusted, withWithdrawal, type CashWallet } from '@/domain/cash';
import { addIncoming, MAX_INCOMING, type IncomingTransfer, type Salary } from '@/domain/incoming';
import { MAX_TOPUPS, topUpExpense, type PendingTopUp, type TopUpChoice } from '@/domain/topup';
import { findDuplicate, type CapturePayload } from '@/domain/capture';
import type { Challenge } from '@/domain/challenges';
import type { Wish } from '@/domain/habits';
import { merchantKey, normalizeMerchant } from '@/domain/categorize';
import { isGenericMerchant } from '@/domain/genericMerchant';
import { withRollover } from '@/domain/rollover';
import { isAutomatic } from '@/domain/review';
import { isRecurringInstanceId, withRecurringSkipped } from '@/domain/groupInsights';
import { changeGroupCurrency, groupExpenseToPersonal } from '@/domain/currencyChange';
import { applySnapshot, groupFromSnapshot, type GroupSnapshot } from '@/domain/sync';
import { applyTableClaim, startTable, type TableBill, type TableClaim } from '@/domain/table';
import type { AppState, CategoryId, Cents, Expense, Folder, Goal, Group, Member, PaymentInfo, Settlement, Tombstone, Whose } from '@/domain/types';
import { isBuiltinCategory, MAX_FOLDERS, sanitizeFolder, setCustomFolders } from '@/domain/categories';
import { FALLBACK, rateBetween } from '@/fx/fx';

const STORAGE_KEY = 'taimo:state:v1';
/** Repuesto si la clave normal no se puede leer (así no se pisa lo que había). */
const RESCUE_KEY = 'taimo:state:v1:rescue';

/** Los gastos siempre van del más reciente al más antiguo (sort estable: empates quedan igual). */
const byDate = (list: Expense[]) => [...list].sort((a, b) => b.date.localeCompare(a.date));

export const initialState: AppState = {
  version: 1,
  onboarded: false,
  profile: { name: '', currency: 'EUR', language: 'auto' },
  budgets: {},
  expenses: [],
  groups: [],
  settlements: [],
  learnedCategories: {},
  tombstones: [],
};

export function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export type Action =
  | { type: 'hydrate'; state: AppState }
  | { type: 'completeOnboarding'; name: string; budgets: AppState['budgets']; currency?: string }
  | { type: 'setProfileName'; name: string }
  | { type: 'setPayment'; payment: PaymentInfo }
  | { type: 'setLock'; lock: boolean }
  | { type: 'setTheme'; theme: 'auto' | 'light' | 'dark' }
  | { type: 'addGoal'; goal: Goal }
  | { type: 'saveToGoal'; id: string; amount: Cents; leftoverMonth?: string }
  | { type: 'deleteGoal'; id: string }
  | { type: 'toggleIgnoredApp'; app: string }
  | { type: 'dismissTrip'; ids: string[] }
  | { type: 'startChallenge'; challenge: Challenge }
  | { type: 'removeChallenge'; id: string }
  | { type: 'addWish'; wish: Wish }
  | { type: 'decideWish'; id: string; outcome: 'bought' | 'skipped' }
  | { type: 'removeWish'; id: string }
  | { type: 'setIncome'; income?: { monthly: Cents; hoursPerWeek: number } }
  | { type: 'setLanguage'; language: NonNullable<AppState['profile']['language']> }
  | { type: 'setCurrency'; currency: string }
  | { type: 'setAccount'; account: AppState['profile']['account'] }
  | { type: 'restoreBackup'; state: AppState }
  | { type: 'setBudget'; category: CategoryId; amount: Cents }
  | { type: 'addExpense'; expense: Expense }
  | { type: 'updateExpense'; expense: Expense }
  | { type: 'setAccountWhose'; account: string; whose?: Whose }
  | { type: 'deleteExpense'; id: string }
  | { type: 'addGroup'; group: Group }
  | { type: 'updateGroup'; groupId: string; changes: Partial<Omit<Group, 'id' | 'members' | 'remote'>> }
  | { type: 'setFx'; fx: NonNullable<AppState['fx']> }
  | { type: 'useCurrency'; currency: string }
  | { type: 'addMember'; groupId: string; member: Member }
  | { type: 'deleteGroup'; id: string }
  | { type: 'addSettlement'; settlement: Settlement }
  | { type: 'deleteSettlement'; id: string }
  /** «Paga tu parte»: convierte el gasto (nuevo o ya apuntado) en una mesa con QR. */
  | { type: 'createTable'; bill: TableBill; expense: Expense; meId: string }
  /** Aviso «ya he pagado» de un comensal. */
  | { type: 'tableClaim'; claim: TableClaim }
  /** «Taimo te devuelve dinero»: «no es nada» o «ya lo he recuperado». */
  | { type: 'setNightly'; on: boolean }
  | { type: 'setSimple'; on: boolean }
  | { type: 'setHideAmounts'; on: boolean }
  /** «¿Has comprobado este Bizum?»: ya lo has mirado (o es de confianza). */
  | { type: 'checkTransfer'; id: string }
  /** Bizum recibido (aviso del banco). */
  | { type: 'addIncoming'; incoming: IncomingTransfer }
  | { type: 'addTopUp'; topUp: PendingTopUp }
  | { type: 'answerTopUp'; key: string; choice: TopUpChoice; label: string; name?: string }
  | { type: 'setTopUpRule'; key: string; choice: TopUpChoice | null }
  | { type: 'setSalary'; salary: Salary }
  | { type: 'setAccountBalance'; account: string; amount: Cents; date: string }
  | { type: 'setTrusted'; trusted?: { name: string; phone: string } }
  | { type: 'moneyBackDismiss'; id: string }
  | { type: 'moneyBackRecovered'; id: string; amount: Cents }
  | { type: 'importExpenses'; expenses: Expense[] }
  | { type: 'setGroupRemote'; groupId: string; code: string }
  | { type: 'applySnapshot'; groupId: string; snapshot: GroupSnapshot; syncStartedAt: string }
  | { type: 'joinGroup'; snapshot: GroupSnapshot; meMemberId: string; newMemberName?: string }
  /** Monedero: «Saqué dinero del cajero» (no es un gasto). */
  | { type: 'cashWithdraw'; id: string; amount: Cents; date?: string }
  | { type: 'cashRemoveWithdrawal'; id: string }
  /** Monedero: «¿Te cuadra?» — lo que hay ahora de verdad. */
  | { type: 'cashAdjust'; balance: Cents }
  /** Revisión rápida: «Bien» (sin cambios). */
  | { type: 'markReviewed'; ids: string[] }
  /** Sobrante: lo que sobra (o te pasas) en esta categoría pasa al mes siguiente. */
  | { type: 'setRollover'; category: CategoryId; on: boolean }
  /** Racha: «hoy no he gastado nada» (YYYY-MM-DD). */
  | { type: 'checkIn'; day: string }
  /** Paga para niños. */
  | { type: 'addKid'; kid: Kid }
  | { type: 'updateKid'; id: string; changes: Partial<Pick<Kid, 'name' | 'emoji' | 'amount' | 'weekday' | 'split' | 'goal'>> }
  | { type: 'deleteKid'; id: string }
  | { type: 'kidMove'; kidId: string; move: KidMove }
  | { type: 'removeKidMove'; kidId: string; moveId: string }
  | { type: 'addFolder'; folder: Folder }
  | { type: 'updateFolder'; id: Folder['id']; changes: Partial<Omit<Folder, 'id'>> }
  | { type: 'deleteFolder'; id: Folder['id'] }
  | { type: 'reset' };

const now = () => new Date().toISOString();

function learn(state: AppState, merchant: string, category: CategoryId): AppState['learnedCategories'] {
  const key = merchantKey(merchant);
  if (!key || isGenericMerchant(merchant)) return state.learnedCategories;
  // Se guarda sin números de tienda («Mercadona 4521» → «mercadona»): vale para todas sus tiendas.
  const learned = { ...state.learnedCategories, [key]: category };
  const full = normalizeMerchant(merchant);
  if (full !== key) delete learned[full];
  return learned;
}

/**
 * «A medias» se recuerda por comercio (la luz, el agua, el alquiler…). «De la empresa» no:
 * que un pedido de Amazon sea del trabajo no significa que lo sean todos.
 */
function learnWhose(state: AppState, merchant: string, whose: Expense['whose']): AppState['learnedWhose'] {
  const key = merchantKey(merchant);
  if (!key || isGenericMerchant(merchant)) return state.learnedWhose;
  const next = { ...(state.learnedWhose ?? {}) };
  if (whose === 'half') next[key] = 'half';
  else delete next[key];
  return next;
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'hydrate':
      return migrate(action.state);
    case 'completeOnboarding':
      return {
        ...state,
        onboarded: true,
        profile: { ...state.profile, name: action.name, currency: action.currency ?? state.profile.currency },
        budgets: action.budgets,
      };
    case 'setProfileName':
      return { ...state, profile: { ...state.profile, name: action.name } };
    case 'addGoal':
      return { ...state, goals: [...(state.goals ?? []), action.goal] };
    case 'saveToGoal':
      return {
        ...state,
        goals: (state.goals ?? []).map((g) => (g.id === action.id ? { ...g, saved: Math.max(0, g.saved + action.amount) } : g)),
        leftoverMonth: action.leftoverMonth ?? state.leftoverMonth,
      };
    case 'startChallenge':
      return { ...state, challenges: [action.challenge, ...(state.challenges ?? [])].slice(0, 30) };
    case 'addWish':
      return { ...state, wishes: [action.wish, ...(state.wishes ?? [])] };
    case 'decideWish':
      return {
        ...state,
        wishes: (state.wishes ?? []).map((w) => (w.id === action.id ? { ...w, outcome: action.outcome, decidedAt: now() } : w)),
      };
    case 'removeWish':
      return { ...state, wishes: (state.wishes ?? []).filter((w) => w.id !== action.id) };
    case 'setIncome':
      return { ...state, profile: { ...state.profile, income: action.income } };
    case 'removeChallenge':
      return { ...state, challenges: (state.challenges ?? []).filter((c) => c.id !== action.id) };
    case 'dismissTrip':
      return { ...state, tripDismissed: [...(state.tripDismissed ?? []), ...action.ids].slice(-500) };
    case 'toggleIgnoredApp': {
      const ignored = state.ignoredApps ?? [];
      return { ...state, ignoredApps: ignored.includes(action.app) ? ignored.filter((a) => a !== action.app) : [...ignored, action.app] };
    }
    case 'deleteGoal':
      return { ...state, goals: (state.goals ?? []).filter((g) => g.id !== action.id) };
    case 'setTheme':
      return { ...state, profile: { ...state.profile, theme: action.theme } };
    case 'setSimple':
      return { ...state, profile: { ...state.profile, simple: action.on } };
    case 'addIncoming':
      return { ...state, incoming: addIncoming(state.incoming, action.incoming) };
    case 'addTopUp':
      if ((state.topUps ?? []).some((x) => x.id === action.topUp.id)) return state;
      return { ...state, topUps: [...(state.topUps ?? []), action.topUp].slice(-MAX_TOPUPS) };
    case 'answerTopUp': {
      // La respuesta vale para todas las recargas pendientes a ese destino.
      const mine = (state.topUps ?? []).filter((x) => x.key === action.key);
      const ids = new Set(state.expenses.map((e) => e.id));
      const added = action.choice === 'spend' ? mine.filter((x) => !ids.has(x.id)).map((x) => topUpExpense(x, action.label)) : [];
      return {
        ...state,
        expenses: added.length ? [...state.expenses, ...added] : state.expenses,
        topUps: (state.topUps ?? []).filter((x) => x.key !== action.key),
        topUpRules: { ...state.topUpRules, [action.key]: { choice: action.choice, ...(action.name ? { name: action.name } : {}) } },
      };
    }
    case 'setTopUpRule': {
      const rules = { ...state.topUpRules };
      if (action.choice) rules[action.key] = { ...rules[action.key], choice: action.choice };
      else delete rules[action.key];
      return { ...state, topUpRules: rules };
    }
    case 'setAccountBalance': {
      // El último aviso manda (uno viejo que llega tarde no pisa el saldo nuevo).
      const prev = state.accounts?.[action.account];
      const t = new Date(action.date).getTime();
      if (!action.account || !Number.isInteger(action.amount) || Number.isNaN(t)) return state;
      if (prev?.balance && new Date(prev.balance.date).getTime() > t) return state;
      return { ...state, accounts: { ...(state.accounts ?? {}), [action.account]: { ...(prev ?? {}), balance: { amount: action.amount, date: action.date } } } };
    }
    case 'setSalary':
      // Solo la más reciente (un aviso viejo que llega tarde no pisa la nueva).
      if (!(action.salary.amount > 0) || Number.isNaN(new Date(action.salary.date).getTime()) || (state.salary && new Date(state.salary.date).getTime() >= new Date(action.salary.date).getTime())) return state;
      return { ...state, salary: action.salary };
    case 'checkTransfer':
      return { ...state, checkedTransfers: [...(state.checkedTransfers ?? []).filter((x) => x !== action.id), action.id].slice(-200) };
    case 'setHideAmounts':
      return { ...state, profile: { ...state.profile, hideAmounts: action.on } };
    case 'setTrusted':
      return { ...state, profile: { ...state.profile, trusted: action.trusted } };
    case 'setNightly':
      return { ...state, profile: { ...state.profile, nightly: action.on } };
    case 'setLock':
      return { ...state, profile: { ...state.profile, lock: action.lock } };
    case 'setPayment':
      return { ...state, profile: { ...state.profile, payment: action.payment, paymentAt: now() } };
    case 'setLanguage':
      return { ...state, profile: { ...state.profile, language: action.language } };
    case 'setCurrency': {
      const old = state.profile.currency;
      if (!action.currency || action.currency === old) return state;
      // Los gastos personales no se convierten (se quedan con su número), pero los grupos
      // sin moneda propia llevaban las cuentas en la tuya: les fijamos la de antes para
      // que sus importes no cambien de moneda de golpe.
      const stamp = now();
      return {
        ...state,
        profile: { ...state.profile, currency: action.currency },
        groups: state.groups.map((g) => (g.currency || !old ? g : { ...g, currency: old, updatedAt: stamp })),
      };
    }
    case 'setAccount':
      return { ...state, profile: { ...state.profile, account: action.account } };
    case 'restoreBackup':
      // La copia manda, pero la cuenta y el bloqueo son de este móvil (nunca se importan).
      return migrate(restoredState(state, action.state));
    case 'setBudget':
      return { ...state, budgets: { ...state.budgets, [action.category]: action.amount } };
    case 'addExpense':
      return { ...state, expenses: byDate([{ ...action.expense, updatedAt: now() }, ...state.expenses]) };
    case 'importExpenses': {
      const known = new Set(state.expenses.map((e) => e.id));
      const fresh = action.expenses.filter((e) => !known.has(e.id)).map((e) => ({ ...e, updatedAt: e.updatedAt ?? now() }));
      return { ...state, expenses: [...fresh, ...state.expenses].sort((a, b) => b.date.localeCompare(a.date)) };
    }
    case 'setAccountWhose': {
      const stamp = now();
      const info = { ...(state.accounts?.[action.account] ?? {}) };
      if (action.whose) info.whose = action.whose;
      else delete info.whose;
      const accounts = { ...(state.accounts ?? {}), [action.account]: info };
      const next = { ...state, accounts };
      // Los pagos que ya salieron de esa cuenta pasan a ser de quien digas.
      const expenses = state.expenses.map((e) => {
        if (e.account !== action.account || e.groupId) return e;
        const { whose: _old, ...rest } = e;
        const w = whoseFor(next, e.merchant, e.account).whose;
        return w ? { ...rest, whose: w, updatedAt: stamp } : { ...rest, updatedAt: stamp };
      });
      return { ...next, expenses };
    }
    case 'updateExpense': {
      const prev = state.expenses.find((e) => e.id === action.expense.id);
      // Si el usuario cambia la categoría, la recordamos para ese comercio.
      const learnedCategories =
        prev && prev.category !== action.expense.category
          ? learn(state, action.expense.merchant, action.expense.category)
          : state.learnedCategories;
      const stamp = now();
      // Un gasto automático que editas a mano ya está revisado (y lo revisado no se olvida al editar).
      const reviewed = action.expense.reviewed ?? (prev?.reviewed || (prev && isAutomatic(prev) ? true : undefined));
      let next: Expense = { ...action.expense, updatedAt: stamp, ...(reviewed ? { reviewed } : {}) };
      let tombstones = state.tombstones;
      let groups = state.groups;
      const moved = prev?.groupId && prev.groupId !== action.expense.groupId ? prev.groupId : undefined;
      if (moved) {
        const oldGroup = state.groups.find((g) => g.id === moved);
        // Sale de un grupo compartido: hay que borrarlo allí o volverá en la siguiente sincronización.
        if (oldGroup?.remote) tombstones = [...tombstones, { kind: 'expense', id: prev!.id, groupId: moved, deletedAt: stamp }];
        // Un fijo que se saca del grupo no debe volver a crearse este mes.
        if (oldGroup && isRecurringInstanceId(prev!.id)) {
          groups = groups.map((g) => (g.id === moved ? { ...g, recurringSkipped: withRecurringSkipped(g, prev!.id), updatedAt: stamp } : g));
        }
        // Al pasar a otro grupo es un gasto nuevo allí (el id viejo queda borrado en el otro).
        if (action.expense.groupId) next = { ...next, id: newId() };
      }
      // Los demás pagos del mismo comercio que estaban en la carpeta de antes se mueven también.
      // Sin comercio de verdad («Pago con tarjeta», el banco…) no se toca ningún otro pago.
      const key = isGenericMerchant(action.expense.merchant) ? '' : merchantKey(action.expense.merchant);
      const moveCat = prev && prev.category !== action.expense.category && !action.expense.groupId && key ? prev.category : undefined;
      const whoseChanged = prev && (prev.whose ?? null) !== (action.expense.whose ?? null);
      const learnedWhose = whoseChanged ? learnWhose(state, action.expense.merchant, action.expense.whose) : state.learnedWhose;
      // «A medias» (o dejar de estarlo) también se aplica a los otros pagos de ese comercio.
      const spreadWhose = whoseChanged && action.expense.whose !== 'work' && prev?.whose !== 'work' && !action.expense.groupId && key;
      const expenses = state.expenses.map((e) => {
        if (e.id === action.expense.id) return next;
        if (!key || e.groupId || merchantKey(e.merchant) !== key) return e;
        let other = e;
        if (moveCat && e.category === moveCat) other = { ...other, category: action.expense.category, updatedAt: stamp };
        if (spreadWhose && e.whose !== 'work' && e.whose !== action.expense.whose) {
          const { whose: _old, ...rest } = other;
          other = action.expense.whose ? { ...rest, whose: action.expense.whose, updatedAt: stamp } : { ...rest, updatedAt: stamp };
        }
        return other;
      });
      return {
        ...state,
        learnedCategories,
        learnedWhose,
        groups,
        tombstones,
        expenses: byDate(expenses),
      };
    }
    case 'deleteExpense': {
      const target = state.expenses.find((e) => e.id === action.id);
      const shared = target?.groupId && state.groups.some((g) => g.id === target.groupId && g.remote);
      // Si es un gasto fijo de un mes, lo recordamos para no volver a crearlo solo.
      const skip = target?.groupId && isRecurringInstanceId(target.id) ? target.groupId : undefined;
      const stamp = now();
      return {
        ...state,
        groups: skip
          ? state.groups.map((g) => (g.id === skip ? { ...g, recurringSkipped: withRecurringSkipped(g, target!.id), updatedAt: stamp } : g))
          : state.groups,
        expenses: state.expenses.filter((e) => e.id !== action.id),
        // En un grupo compartido hay que avisar a los demás de que se ha borrado.
        tombstones: shared
          ? [...state.tombstones, { kind: 'expense', id: action.id, groupId: target!.groupId!, deletedAt: now() }]
          : state.tombstones,
      };
    }
    case 'addGroup':
      return { ...state, groups: [...state.groups, { ...action.group, updatedAt: action.group.updatedAt ?? now() }] };
    case 'updateGroup': {
      const group = state.groups.find((g) => g.id === action.groupId);
      if (!group) return state;
      const from = group.currency ?? state.profile.currency;
      const to = action.changes.currency ?? state.profile.currency;
      if ('currency' in action.changes && from && to && from !== to) {
        // Cambiar la moneda del grupo convierte lo apuntado (no solo cambia la etiqueta).
        const converted = changeGroupCurrency(state, group, from, to, action.changes);
        if (converted) return converted;
      }
      // Sin tipo de cambio no se puede convertir: mejor no cambiar la moneda que reetiquetar importes.
      const { currency: _c, ...rest } = action.changes;
      const changes = 'currency' in action.changes && from !== to ? rest : action.changes;
      return {
        ...state,
        groups: state.groups.map((g) => (g.id === action.groupId ? { ...g, ...changes, updatedAt: now() } : g)),
      };
    }
    case 'setFx':
      return { ...state, fx: action.fx };
    case 'useCurrency': {
      // Las últimas monedas usadas, la más reciente primero (máx. 6).
      const list = [action.currency, ...(state.recentCurrencies ?? []).filter((c) => c !== action.currency)].slice(0, 6);
      return { ...state, recentCurrencies: list };
    }
    case 'addMember':
      return {
        ...state,
        groups: state.groups.map((g) =>
          g.id === action.groupId
            ? { ...g, ...withMemberWeight(g, action.member.id), members: [...g.members, { ...action.member, updatedAt: now() }] }
            : g,
        ),
      };
    case 'deleteGroup': {
      const group = state.groups.find((g) => g.id === action.id);
      // De los gastos del grupo se queda solo lo que me tocaba pagar a mí, ya en mi moneda,
      // como gasto personal (para no perder el histórico). Lo que no era mío se va.
      const kept: Expense[] = [];
      for (const e of state.expenses) {
        if (e.groupId !== action.id) kept.push(e);
        else if (group) {
          const personal = groupExpenseToPersonal(e, group, state.profile.currency, state.fx ?? FALLBACK);
          if (personal) kept.push(personal);
        }
      }
      return {
        ...state,
        groups: state.groups.filter((g) => g.id !== action.id),
        expenses: kept,
        settlements: state.settlements.filter((s) => s.groupId !== action.id),
        tombstones: state.tombstones.filter((t) => t.groupId !== action.id),
      };
    }
    case 'addSettlement':
      return { ...state, settlements: [...state.settlements, { ...action.settlement, updatedAt: now() }] };
    case 'deleteSettlement': {
      const target = state.settlements.find((s) => s.id === action.id);
      if (!target) return state;
      const shared = state.groups.some((g) => g.id === target.groupId && g.remote);
      const tomb: Tombstone = { kind: 'settlement', id: target.id, groupId: target.groupId, deletedAt: now() };
      return {
        ...state,
        settlements: state.settlements.filter((s) => s.id !== action.id),
        // En un grupo compartido hay que avisar a los demás de que se ha deshecho.
        tombstones: shared ? [...state.tombstones, tomb] : state.tombstones,
      };
    }
    case 'createTable': {
      const withExpense = state.expenses.some((e) => e.id === action.expense.id) ? state : { ...state, expenses: [action.expense, ...state.expenses] };
      return startTable(withExpense, action.expense.id, action.bill, action.meId)?.state ?? state;
    }
    case 'tableClaim':
      return applyTableClaim(state, action.claim).state;
    case 'moneyBackDismiss': {
      const mb = state.moneyBack ?? { dismissed: [], recovered: [] };
      return { ...state, moneyBack: { ...mb, dismissed: [...mb.dismissed.filter((x) => x !== action.id), action.id].slice(-500) } };
    }
    case 'moneyBackRecovered': {
      const mb = state.moneyBack ?? { dismissed: [], recovered: [] };
      return { ...state, moneyBack: { ...mb, recovered: [...mb.recovered.filter((r) => r.id !== action.id), { id: action.id, amount: action.amount, date: now() }] } };
    }
    case 'setGroupRemote':
      return {
        ...state,
        groups: state.groups.map((g) => (g.id === action.groupId ? { ...g, remote: { code: action.code } } : g)),
      };
    case 'applySnapshot':
      return applySnapshot(state, action.groupId, action.snapshot, action.syncStartedAt);
    case 'joinGroup': {
      if (state.groups.some((g) => g.id === action.snapshot.group.id)) return state;
      const { group } = groupFromSnapshot(action.snapshot, action.meMemberId);
      if (action.newMemberName) {
        Object.assign(group, withMemberWeight(group, action.meMemberId));
        group.members.push({ id: action.meMemberId, name: action.newMemberName, isMe: true, claimed: true, updatedAt: now() });
      }
      const withGroup = { ...state, groups: [...state.groups, group] };
      // Trae los gastos y pagos que ya tenía el grupo.
      return applySnapshot(withGroup, group.id, action.snapshot, '1970-01-01T00:00:00.000Z');
    }
    case 'cashWithdraw':
      if (!(action.amount > 0)) return state;
      return { ...state, cash: withWithdrawal(state.cash, { id: action.id, amount: action.amount, date: action.date ?? now() }, now()) };
    case 'cashRemoveWithdrawal':
      if (!state.cash) return state;
      return { ...state, cash: { ...state.cash, withdrawals: state.cash.withdrawals.filter((w) => w.id !== action.id), updatedAt: now() } };
    case 'cashAdjust':
      return { ...state, cash: adjusted(state.cash, action.balance, now()) };
    case 'markReviewed': {
      const ids = new Set(action.ids);
      return { ...state, expenses: state.expenses.map((e) => (ids.has(e.id) ? { ...e, reviewed: true } : e)) };
    }
    case 'setRollover':
      return { ...state, rollover: withRollover(state.rollover, action.category, action.on) };
    case 'checkIn': {
      const list = state.checkins ?? [];
      if (!/^\d{4}-\d{2}-\d{2}$/.test(action.day) || list.includes(action.day)) return state;
      return { ...state, checkins: [...list, action.day].sort().slice(-800) };
    }
    case 'addKid':
      return { ...state, kids: [...(state.kids ?? []), action.kid] };
    case 'updateKid':
      return {
        ...state,
        kids: (state.kids ?? []).map((k) => {
          if (k.id !== action.id) return k;
          // Cambiar la paga no toca lo ya cobrado (se guarda como saldo).
          const { amount, weekday, split, ...rest } = action.changes;
          return { ...rebaseKid(k, { amount, weekday, split }, new Date(), newId), ...rest };
        }),
      };
    case 'deleteKid':
      return { ...state, kids: (state.kids ?? []).filter((k) => k.id !== action.id) };
    case 'kidMove':
      if (!Number.isFinite(action.move.amount) || action.move.amount === 0) return state;
      return { ...state, kids: (state.kids ?? []).map((k) => (k.id === action.kidId ? { ...k, moves: [...k.moves, action.move].slice(-1000) } : k)) };
    case 'removeKidMove':
      return {
        ...state,
        kids: (state.kids ?? []).map((k) => (k.id === action.kidId ? { ...k, moves: k.moves.filter((m) => m.id !== action.moveId) } : k)),
      };
    case 'addFolder': {
      const folder = sanitizeFolder(action.folder);
      const list = state.folders ?? [];
      if (!folder || list.some((f) => f.id === folder.id) || list.length >= MAX_FOLDERS) return state;
      const folders = [...list, folder];
      setCustomFolders(folders);
      return { ...state, folders };
    }
    case 'updateFolder': {
      const folders = (state.folders ?? []).map((f) => (f.id === action.id ? (sanitizeFolder({ ...f, ...action.changes, id: f.id }) ?? f) : f));
      setCustomFolders(folders);
      return { ...state, folders };
    }
    case 'deleteFolder': {
      // Lo que había dentro pasa a «Otros»; el resto de referencias a la carpeta se olvidan.
      const folders = (state.folders ?? []).filter((f) => f.id !== action.id);
      setCustomFolders(folders);
      const stamp = now();
      const learnedCategories = Object.fromEntries(Object.entries(state.learnedCategories).filter(([, c]) => c !== action.id));
      const budgets = { ...state.budgets };
      delete budgets[action.id];
      return {
        ...state,
        folders,
        learnedCategories,
        budgets,
        expenses: state.expenses.map((e) => (e.category === action.id ? { ...e, category: 'otros', updatedAt: stamp } : e)),
      };
    }
    case 'reset':
      setCustomFolders([]);
      return { ...initialState };
  }
}

/**
 * Peso de reparto para un miembro nuevo cuando el grupo ya usa pesos: la media de los
 * que hay (redondeada, mínimo 1). Así no se queda con 1 frente a 60/40 ni con 0.
 */
function withMemberWeight(g: Group, memberId: string): Partial<Group> {
  if (!g.weights || g.weights[memberId] !== undefined) return {};
  const values = Object.values(g.weights).filter((w) => w > 0);
  const avg = values.length ? Math.max(1, Math.round(values.reduce((a, b) => a + b, 0) / values.length)) : 1;
  return { weights: { ...g.weights, [memberId]: avg }, updatedAt: now() };
}

/** Pone al día un estado guardado por una versión anterior (campos que faltan). */
export function migrate(saved: Partial<AppState> | null | undefined): AppState {
  const s = (saved ?? {}) as Partial<AppState>;
  const arr = <T,>(v: T[] | undefined): T[] => (Array.isArray(v) ? v : []);
  const folders = migrateFolders(s.folders);
  const folderIds = new Set((folders ?? []).map((f) => f.id as string));
  return {
    ...initialState,
    ...s,
    profile: { ...initialState.profile, ...(s.profile ?? {}), currency: s.profile?.currency || 'EUR' },
    budgets: s.budgets && typeof s.budgets === 'object' ? s.budgets : {},
    // Un solo gasto roto (copia antigua, almacenamiento dañado…) no puede tumbar la app.
    expenses: arr(s.expenses).map((e) => sanitizeExpense(e, folderIds)).filter((e): e is Expense => !!e),
    groups: arr(s.groups).filter((g) => g && typeof g === 'object' && typeof g.id === 'string').map((g) => ({ ...g, emoji: typeof g.emoji === 'string' && g.emoji ? g.emoji : '👥', name: typeof g.name === 'string' ? g.name : '', members: arr(g.members) })),
    settlements: arr(s.settlements),
    tombstones: arr(s.tombstones),
    learnedCategories: s.learnedCategories && typeof s.learnedCategories === 'object' ? s.learnedCategories : {},
    learnedWhose: s.learnedWhose && typeof s.learnedWhose === 'object' && !Array.isArray(s.learnedWhose) ? s.learnedWhose : undefined,
    accounts: s.accounts && typeof s.accounts === 'object' && !Array.isArray(s.accounts) ? s.accounts : undefined,
    cash: migrateCash(s.cash),
    rollover: s.rollover && typeof s.rollover === 'object' && !Array.isArray(s.rollover) ? s.rollover : undefined,
    checkins: Array.isArray(s.checkins) ? s.checkins.filter((d) => typeof d === 'string') : undefined,
    kids: sanitizeKids(s.kids),
    salary: s.salary && Number.isInteger(s.salary.amount) && s.salary.amount > 0 && typeof s.salary.date === 'string' && !Number.isNaN(new Date(s.salary.date).getTime()) ? { amount: s.salary.amount, date: s.salary.date } : undefined,
    incoming: Array.isArray(s.incoming) ? s.incoming.filter((x) => x && typeof x.id === 'string' && typeof x.from === 'string' && Number.isInteger(x.amount) && x.amount > 0 && typeof x.date === 'string').slice(-MAX_INCOMING) : undefined,
    topUps: Array.isArray(s.topUps) ? s.topUps.filter((x) => x && typeof x.id === 'string' && typeof x.key === 'string' && Number.isInteger(x.amount) && x.amount > 0 && typeof x.date === 'string').slice(-MAX_TOPUPS) : undefined,
    topUpRules: s.topUpRules && typeof s.topUpRules === 'object' && !Array.isArray(s.topUpRules) ? Object.fromEntries(Object.entries(s.topUpRules).filter(([, v]) => v && (v.choice === 'track' || v.choice === 'spend'))) : undefined,
    checkedTransfers: Array.isArray(s.checkedTransfers) ? s.checkedTransfers.filter((x) => typeof x === 'string').slice(-200) : undefined,
    folders,
  };
}

/** Un gasto guardado, arreglado si se puede (o null si no tiene sentido): importe, fecha y carpeta válidos. */
function sanitizeExpense(raw: unknown, folderIds: Set<string>): Expense | null {
  if (!raw || typeof raw !== 'object') return null;
  const e = raw as Expense;
  if (typeof e.id !== 'string' || !e.id) return null;
  if (typeof e.amount !== 'number' || !Number.isFinite(e.amount)) return null;
  if (typeof e.date !== 'string' || Number.isNaN(new Date(e.date).getTime())) return null;
  const out: Expense = {
    ...e,
    amount: Math.min(Math.round(Math.abs(e.amount)), 100_000_000_000),
    merchant: typeof e.merchant === 'string' ? e.merchant : '',
    category: isBuiltinCategory(e.category) || folderIds.has(e.category as string) ? e.category : 'otros',
  };
  if (out.whose !== undefined && out.whose !== 'half' && out.whose !== 'work') delete out.whose;
  if (out.account !== undefined && typeof out.account !== 'string') delete out.account;
  if (out.shares !== undefined && (!out.shares || typeof out.shares !== 'object')) delete out.shares;
  return out;
}

function migrateFolders(raw: unknown): Folder[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const seen = new Set<string>();
  const list = raw.map(sanitizeFolder).filter((f): f is Folder => !!f && !seen.has(f.id) && !!seen.add(f.id)).slice(0, MAX_FOLDERS);
  setCustomFolders(list);
  return list;
}

function migrateCash(c: CashWallet | undefined): CashWallet | undefined {
  if (!c || typeof c !== 'object') return undefined;
  return {
    base: Number.isFinite(c.base) ? c.base : 0,
    since: typeof c.since === 'string' ? c.since : '1970-01-01T00:00:00.000Z',
    withdrawals: Array.isArray(c.withdrawals) ? c.withdrawals.filter((w) => w && Number.isFinite(w.amount) && typeof w.date === 'string') : [],
    updatedAt: typeof c.updatedAt === 'string' ? c.updatedAt : new Date().toISOString(),
  };
}

/** Crea el gasto a partir de una captura, o devuelve el que ya existía si es un duplicado. */
/** De quién es un pago nuevo: manda la cuenta (si le dijiste de quién es) y si no, lo que recuerda del comercio. */
function whoseFor(state: AppState, merchant: string, account?: string): { whose?: Whose } {
  const byAccount = account ? state.accounts?.[account]?.whose : undefined;
  if (byAccount) return { whose: byAccount };
  return state.learnedWhose?.[merchantKey(merchant)] === 'half' ? { whose: 'half' } : {};
}

export function expenseFromCapture(state: AppState, payload: CapturePayload): { expense: Expense; duplicate: boolean } {
  const dup = findDuplicate(state.expenses, payload);
  if (dup) return { expense: dup, duplicate: true };
  // Pagado en otra moneda (de viaje, compras online): se guarda en la tuya con el cambio del día.
  const home = state.profile.currency;
  const foreign = payload.currency && payload.currency !== home ? payload.currency : null;
  const rate = foreign ? rateBetween(foreign, home, state.fx ?? FALLBACK) : null;
  return {
    duplicate: false,
    expense: {
      id: newId(),
      amount: foreign && rate ? Math.round(payload.amount * rate) : payload.amount,
      merchant: payload.merchant,
      category: payload.category,
      date: payload.date,
      source: payload.source,
      note: payload.card ? `💳 ${payload.card}` : undefined,
      original: foreign && rate ? { amount: payload.amount, currency: foreign, rate } : undefined,
      app: payload.app,
      ...(payload.account ? { account: payload.account } : {}),
      ...(payload.bizum ? { bizum: true } : {}),
      ...whoseFor(state, payload.merchant, payload.account),
    },
  };
}

interface StoreValue {
  state: AppState;
  dispatch: (action: Action) => void;
  ready: boolean;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [ready, setReady] = useState(false);
  const hydrated = useRef(false);
  /** Dónde se guarda: la clave normal, o una de repuesto si la normal no se pudo leer. */
  const saveKey = useRef(STORAGE_KEY);
  const saving = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    (async () => {
      // Si los datos guardados no se pueden leer (dañados, demasiado grandes…), NO se
      // pisan: se deja la copia tal cual y se sigue guardando aparte, para no perder nada.
      for (const key of [STORAGE_KEY, RESCUE_KEY]) {
        try {
          const raw = await loadChunked(AsyncStorage, key);
          if (raw) dispatch({ type: 'hydrate', state: JSON.parse(raw) as AppState });
          saveKey.current = key;
          return;
        } catch {
          saveKey.current = RESCUE_KEY;
        }
      }
    })().finally(() => {
      hydrated.current = true;
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    // Se guarda en orden (una escritura tras otra) para que dos guardados seguidos no se mezclen.
    const json = JSON.stringify(state);
    saving.current = saving.current.then(() => saveChunked(AsyncStorage, saveKey.current, json)).catch(() => {});
  }, [state]);

  // Beta: cada acción que importa se cuenta (anónimo y solo con permiso; ver src/beta/stats.ts).
  const trackedDispatch = useCallback((action: Action) => {
    dispatch(action);
    const ev = eventForAction(action as unknown as { type: string });
    if (ev) emitBeta(ev.event, ev.props);
  }, []);

  // Las carpetas propias, a mano para category() y las traducciones «cat.f_…».
  setCustomFolders(state.folders);
  const value = useMemo(() => ({ state, dispatch: trackedDispatch, ready }), [state, ready, trackedDispatch]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore debe usarse dentro de <StoreProvider>');
  return ctx;
}

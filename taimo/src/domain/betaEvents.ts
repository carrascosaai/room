/**
 * Qué acciones de la app cuentan como «algo ha pasado» para medir la beta.
 * Solo nombres de evento y datos que no identifican a nadie: nunca importes,
 * comercios, nombres, teléfonos ni notas. Función pura para poder probarla.
 */

/** Lo que se envía de cada evento: tipo de cosa, nunca contenido. */
export type BetaProps = Record<string, string | number | boolean>;
export interface BetaEvent {
  event: string;
  props?: BetaProps;
}

interface ActionLike {
  type: string;
  [key: string]: unknown;
}

/** Quita lo que pudiera identificar a alguien del id de la app que avisó del pago. */
function bankId(app: unknown): string {
  if (typeof app !== 'string' || !app) return 'unknown';
  // «ios:BBVA» (aviso del banco en iPhone) o un paquete de Android («com.bbva.bbvacontigo»): ninguno es personal.
  return app.slice(0, 64);
}

export function eventForAction(action: ActionLike): BetaEvent | null {
  switch (action.type) {
    case 'completeOnboarding':
      return { event: 'onboarding_done' };
    case 'addExpense': {
      const e = action.expense as { source?: string; app?: string; groupId?: string } | undefined;
      if (!e) return null;
      if (e.source === 'notificacion') return { event: 'capture_auto', props: { via: e.app?.startsWith('ios:') ? 'ios_bank' : 'android', bank: bankId(e.app) } };
      if (e.source === 'applepay') return { event: 'capture_auto', props: { via: 'apple_pay', bank: 'apple_pay' } };
      return { event: 'expense_manual', props: { group: !!e.groupId } };
    }
    case 'importExpenses':
      return { event: 'csv_import', props: { count: Array.isArray(action.expenses) ? action.expenses.length : 0 } };
    case 'addGroup':
      return { event: 'group_created' };
    case 'joinGroup':
      return { event: 'group_joined' };
    case 'createTable': {
      const bill = action.bill as { i?: unknown[]; n?: number } | undefined;
      return { event: 'mesa_created', props: { items: bill?.i?.length ?? 0, people: bill?.n ?? 0 } };
    }
    case 'tableClaim': {
      const claim = action.claim as { k?: string } | undefined;
      return { event: 'mesa_claim_applied', props: { cash: claim?.k === 'cash' } };
    }
    case 'addSettlement':
      return { event: 'debt_settled' };
    case 'setBudget':
      return { event: 'budget_set' };
    case 'cashWithdraw':
      return { event: 'cash_withdraw' };
    default:
      return null;
  }
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo } from 'react';
import { Platform } from 'react-native';
import { setWidgetData } from 'taimo-capture';

import type { AppState } from '@/domain/types';
import type { I18n } from '@/i18n';

import { widgetData } from './data';

/** Mantiene al día los widgets (iPhone y Android) cada vez que cambian tus gastos. */
export function useWidgetSync(state: AppState, i18n: I18n) {
  // Lo que se ve en el widget (sin la hora): si cambia cualquier pago del mes, el límite,
  // el idioma, el modo discreto o el día, se vuelve a dibujar.
  const data = useMemo(() => (state.onboarded && Platform.OS !== 'web' ? widgetData(state, i18n) : null), [state, i18n]);
  const key = data ? JSON.stringify({ ...data, updatedAt: data.updatedAt.slice(0, 10) }) : '';
  useEffect(() => {
    if (!data) return;
    const json = JSON.stringify(data);
    if (Platform.OS === 'ios') {
      setWidgetData(json);
      return;
    }
    // Android: se guarda para cuando el sistema pida dibujarlo y se redibuja ya.
    AsyncStorage.setItem('taimo:widget', json).catch(() => {});
    const { requestWidgetUpdate } = require('react-native-android-widget') as typeof import('react-native-android-widget');
    const { TaimoAndroidWidget, WIDGET_NAME } = require('./android') as typeof import('./android');
    requestWidgetUpdate({ widgetName: WIDGET_NAME, renderWidget: () => TaimoAndroidWidget({ data }) }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

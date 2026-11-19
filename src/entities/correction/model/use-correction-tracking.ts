import { useEffect, useState } from 'react';

import {
  getCorrectionTracking,
  getUnconfirmedCorrection,
  removeCorrectionTracking,
  removeUnconfirmedCorrection,
  saveCorrectionTracking,
  subscribeCorrectionTracking,
} from './correction-tracking-store';
import type { CorrectionTracking, UnconfirmedCorrection } from './types';

interface TrackingState {
  analysisId: string | null;
  tracking: CorrectionTracking | null;
  unconfirmed: UnconfirmedCorrection | null;
}

export interface CorrectionTrackingHandle {
  tracking: CorrectionTracking | null;
  /** Envío sin respuesta confirmada: bloquea un reenvío hasta comprobar el servidor. */
  unconfirmed: UnconfirmedCorrection | null;
  /** false mientras se lee AsyncStorage: hasta entonces no se sabe si hay un trabajo en curso. */
  isLoaded: boolean;
  save: (tracking: CorrectionTracking) => Promise<void>;
  remove: () => Promise<void>;
  removeUnconfirmed: () => Promise<void>;
}

const EMPTY_STATE: TrackingState = { analysisId: null, tracking: null, unconfirmed: null };

/** Lee y mantiene sincronizado el seguimiento persistido de un análisis (modelo: use-analysis-link). */
export function useCorrectionTracking(analysisId?: string | null): CorrectionTrackingHandle {
  const [state, setState] = useState<TrackingState>(EMPTY_STATE);

  useEffect(() => {
    if (!analysisId) {
      return;
    }

    let active = true;

    const load = () => {
      void Promise.all([
        getCorrectionTracking(analysisId),
        getUnconfirmedCorrection(analysisId),
      ]).then(([tracking, unconfirmed]) => {
        if (active) {
          setState({ analysisId, tracking, unconfirmed });
        }
      });
    };

    load();
    const unsubscribe = subscribeCorrectionTracking((changedId) => {
      if (changedId === analysisId) {
        load();
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [analysisId]);

  const isLoaded = Boolean(analysisId) && state.analysisId === analysisId;

  return {
    tracking: isLoaded ? state.tracking : null,
    unconfirmed: isLoaded ? state.unconfirmed : null,
    isLoaded,
    save: saveCorrectionTracking,
    remove: async () => {
      if (analysisId) {
        await removeCorrectionTracking(analysisId);
      }
    },
    removeUnconfirmed: async () => {
      if (analysisId) {
        await removeUnconfirmedCorrection(analysisId);
      }
    },
  };
}

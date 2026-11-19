import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { getLastProjectId } from './last-project-preference';

interface LastProjectState {
  ownerKey: string | null;
  projectId: string | null;
}

const EMPTY_STATE: LastProjectState = { ownerKey: null, projectId: null };

/**
 * ID del último proyecto abierto por la cuenta indicada. Se relee cada vez que la
 * pantalla recibe el foco y se descarta mientras el valor cargado pertenezca a
 * otra cuenta, para no mostrar nunca la preferencia de un usuario anterior.
 */
export function useLastProjectId(ownerKey?: string | null): string | null {
  const [state, setState] = useState<LastProjectState>(EMPTY_STATE);

  useFocusEffect(
    useCallback(() => {
      if (!ownerKey) {
        setState(EMPTY_STATE);
        return undefined;
      }

      let active = true;

      void getLastProjectId(ownerKey).then((stored) => {
        if (active) {
          setState({ ownerKey, projectId: stored });
        }
      });

      return () => {
        active = false;
      };
    }, [ownerKey]),
  );

  return state.ownerKey === ownerKey ? state.projectId : null;
}

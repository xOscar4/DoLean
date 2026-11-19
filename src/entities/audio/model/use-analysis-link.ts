import { useEffect, useState } from 'react';

import { getAnalysisLink, subscribeAnalysisLinks } from './analysis-link-store';
import type { AnalysisLink } from './types';

interface LinkState {
  audioFileId: string | null;
  link: AnalysisLink | null;
}

export function useAnalysisLink(audioFileId?: string | null): AnalysisLink | null {
  const [state, setState] = useState<LinkState>({ audioFileId: null, link: null });

  useEffect(() => {
    if (!audioFileId) {
      return;
    }

    let active = true;

    const load = () => {
      void getAnalysisLink(audioFileId).then((value) => {
        if (active) {
          setState({ audioFileId, link: value });
        }
      });
    };

    load();
    const unsubscribe = subscribeAnalysisLinks(load);

    return () => {
      active = false;
      unsubscribe();
    };
  }, [audioFileId]);

  if (!audioFileId || state.audioFileId !== audioFileId) {
    return null;
  }

  return state.link;
}

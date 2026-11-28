import { useQuery } from '@tanstack/react-query';

import { fetchProfile } from '../api';
import { profileKeys } from './query-keys';

export function useProfileQuery() {
  return useQuery({
    queryKey: profileKeys.me(),
    queryFn: ({ signal }) => fetchProfile(signal),
    staleTime: 30_000,
  });
}

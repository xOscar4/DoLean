import { useQuery } from '@tanstack/react-query';

import { fetchProfile, fetchStorageUsage } from '../api';
import { profileKeys } from './query-keys';

export function useProfileQuery() {
  return useQuery({
    queryKey: profileKeys.me(),
    queryFn: ({ signal }) => fetchProfile(signal),
    staleTime: 30_000,
  });
}

export function useStorageUsageQuery() {
  return useQuery({
    queryKey: profileKeys.storage(),
    queryFn: ({ signal }) => fetchStorageUsage(signal),
    staleTime: 0,
  });
}

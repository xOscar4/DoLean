import { Redirect } from 'expo-router';

import { useAuth } from '@/entities/user';

export default function IndexRoute() {
  const { status } = useAuth();

  if (status === 'authenticated') {
    return <Redirect href="/dashboard" />;
  }

  return <Redirect href="/login" />;
}

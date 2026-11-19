import { Avatar } from '@/shared/ui';

import type { AuthUser } from '../model/types';

interface UserAvatarProps {
  user: AuthUser | null;
  size?: number;
}

export function UserAvatar({ user, size = 44 }: UserAvatarProps) {
  return <Avatar size={size} value={user?.email} />;
}

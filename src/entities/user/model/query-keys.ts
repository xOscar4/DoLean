export const profileKeys = {
  all: ['profile'] as const,
  me: () => [...profileKeys.all, 'me'] as const,
  storage: () => [...profileKeys.all, 'storage'] as const,
};

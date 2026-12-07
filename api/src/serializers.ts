import type { PublicUser, UserRecord } from './types';

export function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    username: user.username,
    name: user.name,
    createdAt: user.createdAt,
  };
}

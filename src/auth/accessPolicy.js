export const ACCESS_ROLES = Object.freeze({ admin: 'admin', member: 'member' });

/** Never derive roles from user metadata, query parameters, or email domains. */
export function resolveAccess(user, row) {
  if (!user || !row || row.user_id !== user.id || row.status !== 'active') {
    return 'none';
  }
  return row.role === ACCESS_ROLES.admin || row.role === ACCESS_ROLES.member
    ? row.role
    : 'none';
}

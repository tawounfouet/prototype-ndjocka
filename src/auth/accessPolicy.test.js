import { describe, expect, it } from 'vitest';
import { resolveAccess } from './accessPolicy';

const user = { id: 'auth-user-1', email: 'membre@example.test' };

describe('access control', () => {
  it('denies access without authenticated identity', () => {
    expect(resolveAccess(null, { user_id: user.id, status: 'active', role: 'admin' })).toBe('none');
  });
  it('denies users without a membership', () => {
    expect(resolveAccess(user, null)).toBe('none');
  });
  it('denies roles belonging to another user', () => {
    expect(resolveAccess(user, { user_id: 'other', status: 'active', role: 'admin' })).toBe('none');
  });
  it('denies pending and suspended memberships', () => {
    for (const status of ['pending', 'suspended']) {
      expect(resolveAccess(user, { user_id: user.id, status, role: 'admin' })).toBe('none');
    }
  });
  it('grants only a recognized active role', () => {
    expect(resolveAccess(user, { user_id: user.id, status: 'active', role: 'admin' })).toBe('admin');
    expect(resolveAccess(user, { user_id: user.id, status: 'active', role: 'member' })).toBe('member');
    expect(resolveAccess(user, { user_id: user.id, status: 'active', role: 'superuser' })).toBe('none');
  });
});

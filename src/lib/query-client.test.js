import { beforeEach, describe, expect, it } from 'vitest';
import { useAuthStore } from '@store';
import { queryClient } from './query-client';

describe('query cache and the signed-in account', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: { id: 'a' }, isAuthenticated: true });
    queryClient.setQueryData(['private'], 'secret');
  });

  it('is emptied when the account signs out', () => {
    useAuthStore.setState({ user: null, isAuthenticated: false });
    expect(queryClient.getQueryData(['private'])).toBeUndefined();
  });

  it('is emptied when another account takes over', () => {
    useAuthStore.setState({ user: { id: 'b' } });
    expect(queryClient.getQueryData(['private'])).toBeUndefined();
  });

  it('is kept when the same account is refreshed', () => {
    useAuthStore.setState({ user: { id: 'a', first_name: 'New' } });
    expect(queryClient.getQueryData(['private'])).toBe('secret');
  });
});

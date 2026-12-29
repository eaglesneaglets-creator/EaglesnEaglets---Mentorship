import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAuthStore } from '@store';
import { useInactivityTimeout } from './useInactivityTimeout';

describe('useInactivityTimeout', () => {
  let logout;
  let setItem;

  beforeEach(() => {
    vi.useFakeTimers();
    logout = vi.fn().mockResolvedValue();
    useAuthStore.setState({ isAuthenticated: true, logout });
    setItem = vi.spyOn(Storage.prototype, 'setItem');
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  const broadcasts = () => setItem.mock.calls.filter(([key]) => key === 'lastActivity').length;
  const start = () => renderHook(() => useInactivityTimeout({ timeoutMs: 60_000, warningMs: 10_000 }));

  it('stays silent while idle, so other open tabs can time out', () => {
    start();
    act(() => vi.advanceTimersByTime(59_000));
    expect(broadcasts()).toBe(0);
    act(() => vi.advanceTimersByTime(2_000));
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('tells other tabs about real activity and is kept alive by theirs', () => {
    start();
    act(() => vi.advanceTimersByTime(40_000));
    act(() => window.dispatchEvent(new Event('mousemove')));
    expect(broadcasts()).toBe(1);
    act(() => vi.advanceTimersByTime(40_000));
    act(() => window.dispatchEvent(new StorageEvent('storage', { key: 'lastActivity' })));
    act(() => vi.advanceTimersByTime(40_000));
    expect(logout).not.toHaveBeenCalled();
  });
});

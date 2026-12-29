import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

/**
 * Reconnect behaviour: an auth rejection (4001) must refresh the token and
 * retry, not stop retrying for the life of the page. The token half is pinned
 * in api/tokenManager.test.js.
 */

const mockRefresh = vi.fn();
vi.mock('@api', () => ({
  refreshAccessToken: (...a) => mockRefresh(...a),
}));

const { useWebSocket } = await import('./useWebSocket');

/** Minimal WebSocket double we can drive from the test. */
class FakeWS {
  static instances = [];
  constructor(url) {
    this.url = url;
    this.readyState = 0;
    FakeWS.instances.push(this);
  }
  close() { this.readyState = 3; }
  open() { this.readyState = 1; this.onopen?.(); }
  fail(code) { this.readyState = 3; this.onclose?.({ code }); }
}

beforeEach(() => {
  vi.clearAllMocks();
  FakeWS.instances = [];
  vi.stubGlobal('WebSocket', FakeWS);
  mockRefresh.mockResolvedValue('new-token-abc');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const opts = { path: 'ws/notifications/', token: 'stale-token' };

describe('useWebSocket auth recovery', () => {
  it('puts the token in the connection URL', () => {
    renderHook(() => useWebSocket(opts));
    expect(FakeWS.instances[0].url).toContain('?token=stale-token');
  });

  it('attempts a silent token refresh when the server rejects with 4001', async () => {
    renderHook(() => useWebSocket(opts));
    await act(async () => { FakeWS.instances[0].fail(4001); });

    await waitFor(() => expect(mockRefresh).toHaveBeenCalledTimes(1));
  });

  it('only refreshes once per connection generation', async () => {
    // A token the server keeps rejecting must not loop refresh <-> connect.
    const { result } = renderHook(() => useWebSocket(opts));
    await act(async () => { FakeWS.instances[0].fail(4001); });
    await waitFor(() => expect(mockRefresh).toHaveBeenCalledTimes(1));

    await act(async () => { FakeWS.instances[0].fail(4001); });
    expect(mockRefresh).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe('closed');
  });

  it('re-arms the refresh after a successful connection', async () => {
    renderHook(() => useWebSocket(opts));
    await act(async () => { FakeWS.instances[0].fail(4001); });
    await waitFor(() => expect(mockRefresh).toHaveBeenCalledTimes(1));

    // Connection recovers, then the new token later expires too.
    await act(async () => { FakeWS.instances[0].open(); });
    await act(async () => { FakeWS.instances[0].fail(4001); });

    await waitFor(() => expect(mockRefresh).toHaveBeenCalledTimes(2));
  });

  it('does NOT retry on 4003 (not a participant) — that is permanent', async () => {
    renderHook(() => useWebSocket(opts));
    await act(async () => { FakeWS.instances[0].fail(4003); });

    expect(mockRefresh).not.toHaveBeenCalled();
    expect(FakeWS.instances).toHaveLength(1);
  });

  it('does NOT retry on 4004 (no active program) — also permanent', async () => {
    renderHook(() => useWebSocket(opts));
    await act(async () => { FakeWS.instances[0].fail(4004); });

    expect(mockRefresh).not.toHaveBeenCalled();
    expect(FakeWS.instances).toHaveLength(1);
  });

  it('gives up quietly if the refresh itself fails (session really is gone)', async () => {
    mockRefresh.mockRejectedValue(new Error('session_expired'));
    const { result } = renderHook(() => useWebSocket(opts));
    await act(async () => { FakeWS.instances[0].fail(4001); });

    await waitFor(() => expect(result.current.status).toBe('closed'));
  });
});

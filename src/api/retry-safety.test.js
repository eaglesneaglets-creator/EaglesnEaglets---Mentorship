import { afterEach, describe, expect, it, vi } from 'vitest';
import { apiClient, tokenManager } from './index';

const json = (status, body) => ({
  ok: status < 400, status, headers: { get: () => 'application/json' }, json: async () => body,
});

const failWith = (outcome) => {
  const spy = vi.fn(async (url) => {
    if (url.endsWith('/auth/csrf/')) return json(200, { csrf_token: 't' });
    if (outcome instanceof Error) throw outcome;
    return outcome;
  });
  globalThis.fetch = spy;
  return () => spy.mock.calls.filter(([url]) => !url.endsWith('/auth/csrf/')).length;
};

describe('apiClient retries', () => {
  afterEach(() => {
    tokenManager.clearTokens();
    vi.restoreAllMocks();
  });

  const outcomes = [['a network failure', new TypeError('Failed to fetch')], ['a 502', json(502, {})]];

  it.each(outcomes)('never resends a write after %s', async (_name, outcome) => {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      const sent = failWith(outcome);
      await expect(apiClient.request('/donations/initiate/', { method, retryDelay: 0, skipAuth: true })).rejects.toThrow();
      expect(sent()).toBe(1);
    }
  });

  it.each(outcomes)('still retries a read after %s', async (_name, outcome) => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const sent = failWith(outcome);
    await expect(apiClient.request('/nests/', { retryDelay: 0, skipAuth: true })).rejects.toThrow();
    expect(sent()).toBe(2);
  });
});

import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { apiClient, tokenManager } from './index';

const json = (status, body = {}) => ({
  ok: status < 400, status, headers: { get: () => 'application/json' }, json: async () => body,
});
const logout = vi.fn();

beforeEach(() => {
  logout.mockClear();
  window.addEventListener('auth:logout', logout);
  tokenManager.setTokens('old');
});
afterEach(() => {
  window.removeEventListener('auth:logout', logout);
  tokenManager.clearTokens();
});

it.each([
  [429, 0], [503, 0], [401, 1],
])('when the refresh endpoint answers %i, sign-outs = %i', async (status, signOuts) => {
  globalThis.fetch = vi.fn(async (url) => {
    if (url.endsWith('/auth/csrf/')) return json(200, { csrf_token: 't' });
    return json(url.endsWith('/auth/token/refresh/') ? status : 401);
  });
  await expect(apiClient.request('/auth/me/', { retries: 0 })).rejects.toThrow();
  expect(logout).toHaveBeenCalledTimes(signOuts);
  expect(tokenManager.getAccessToken()).toBe(signOuts ? null : 'old');
});

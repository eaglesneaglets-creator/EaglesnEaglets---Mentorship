import { afterEach, expect, it, vi } from 'vitest';
import { apiClient } from './index';

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });

it.each([[undefined, 'POST'], [{ method: 'PATCH' }, 'PATCH']])('uploads with options %o as %s', async (options, method) => {
  globalThis.fetch = vi.fn(async () => ({
    ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({}),
  }));
  await apiClient.upload('/store/products/1/', new FormData(), options);
  expect(globalThis.fetch).toHaveBeenLastCalledWith(
    expect.stringContaining('/store/products/1/'), expect.objectContaining({ method })
  );
});

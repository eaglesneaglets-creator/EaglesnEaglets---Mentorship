import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { refreshAccessToken } from '../../../../api';
import { API_DOCS_URL, openApiDocs } from '../api-docs';

vi.mock('../../../../api', () => ({
  apiClient: { baseURL: 'https://api.example.test/api/v1' },
  refreshAccessToken: vi.fn(),
}));

const click = (extra = {}) => ({ preventDefault: vi.fn(), ...extra });

describe('openApiDocs', () => {
  let tab;

  beforeEach(() => {
    tab = { opener: window, location: { href: '' } };
    vi.spyOn(window, 'open').mockReturnValue(tab);
    refreshAccessToken.mockResolvedValue('token');
  });

  afterEach(() => vi.restoreAllMocks());

  it('points at the docs of the same API', () => {
    expect(API_DOCS_URL).toBe('https://api.example.test/api/docs/');
  });

  it('renews the sign-in before loading the page', async () => {
    let renewed;
    refreshAccessToken.mockReturnValue(new Promise((resolve) => { renewed = resolve; }));
    const event = click();
    const done = openApiDocs(event);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(tab.location.href).toBe('');
    renewed('token');
    await done;
    expect(tab.location.href).toBe(API_DOCS_URL);
    expect(tab.opener).toBeNull();
  });

  it('still opens the page when renewing fails', async () => {
    refreshAccessToken.mockRejectedValue(new Error('offline'));
    await openApiDocs(click());
    expect(tab.location.href).toBe(API_DOCS_URL);
  });

  it('leaves the plain link to the browser when the tab is blocked or a key is held', async () => {
    const held = click({ ctrlKey: true });
    await openApiDocs(held);
    expect(window.open).not.toHaveBeenCalled();
    window.open.mockReturnValue(null);
    const blocked = click();
    await openApiDocs(blocked);
    expect(held.preventDefault).not.toHaveBeenCalled();
    expect(blocked.preventDefault).not.toHaveBeenCalled();
  });
});

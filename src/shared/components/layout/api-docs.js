import { apiClient, refreshAccessToken } from '../../../api';

export const API_DOCS_URL = apiClient.baseURL.replace(/\/v1\/?$/, '/docs/');

/**
 * Open the API docs in a new tab with a fresh sign-in. The docs page belongs to
 * the back end and cannot renew an expired session itself.
 */
export async function openApiDocs(event) {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;

  // Opened before the await: browsers block tabs that do not directly follow a click.
  const tab = window.open('', '_blank');
  if (!tab) return;
  event.preventDefault();
  tab.opener = null;

  await refreshAccessToken().catch(() => {});
  tab.location.href = API_DOCS_URL;
}

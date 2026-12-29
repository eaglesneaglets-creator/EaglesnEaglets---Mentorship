import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useAuthStore } from '@store';
import { FeatureLockGuard } from './FeatureLockGuard';

it('loads the access status itself on a direct visit instead of spinning forever', async () => {
  const refreshAccessStatus = vi.fn(async () => useAuthStore.setState({ accessStatus: { locked_features: [] } }));
  useAuthStore.setState({ user: { id: '1', role: 'eaglet' }, accessStatus: null, refreshAccessStatus });
  render(<FeatureLockGuard featureKey="messages"><p>my messages</p></FeatureLockGuard>);
  expect(await screen.findByText('my messages')).toBeTruthy();
  expect(refreshAccessStatus).toHaveBeenCalledTimes(1);
});

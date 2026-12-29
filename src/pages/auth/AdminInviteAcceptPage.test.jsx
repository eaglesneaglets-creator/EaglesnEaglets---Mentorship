import { StrictMode } from 'react';
import { expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider, useMutation } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const { store, acceptInvite } = vi.hoisted(() => ({
  store: { user: { id: 1, email: 'a@test.com' }, isAuthenticated: true, logout: () => {}, refreshAccessStatus: () => {} },
  acceptInvite: vi.fn(async () => ({ success: true })),
}));
vi.mock('@store', () => ({ useAuthStore: (select) => (select ? select(store) : store) }));
vi.mock('@modules/admin-role/hooks/useAdminRole', () => ({
  useAcceptInvite: () => useMutation({ mutationFn: acceptInvite }),
}));

import AdminInviteAcceptPage from './AdminInviteAcceptPage';

it('finishes even when the page is remounted while the invite is processed', async () => {
  render(
    <StrictMode>
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/admin-role/accept/tok']}>
          <Routes><Route path="/admin-role/accept/:token" element={<AdminInviteAcceptPage />} /></Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </StrictMode>
  );
  expect(await screen.findByRole('heading', { name: /admin|welcome|accepted/i })).toBeInTheDocument();
  expect(screen.queryByText(/Processing invite/)).toBeNull();
  expect(acceptInvite).toHaveBeenCalledTimes(1);
});

import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { useAuthStore } from '@store';
import { profileService } from '../../../modules/profile/services/profile-service';
import MenteeKycPage from '../../../pages/profile/MenteeKycPage';
import PendingApprovalPage from '../../../pages/profile/PendingApprovalPage';
import AuthGuard from './AuthGuard';

// The browser still remembers the status from before the admin approved. This
// used to bounce between the dashboard and the profile pages forever.
it.each([undefined, 'draft', 'submitted', 'requires_changes'])(
  'a newly approved member with remembered status "%s" reaches the dashboard', async (remembered) => {
    useAuthStore.setState({
      isAuthenticated: true, isLoading: false,
      user: { id: '1', role: 'eaglet', full_name: 'Eli', kyc_status: remembered },
    });
    vi.spyOn(profileService, 'getMenteeProfile').mockResolvedValue({ success: true, data: { status: 'approved' } });

    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route element={<AuthGuard />}>
              <Route path="/dashboard" element={<p>the dashboard</p>} />
              <Route path="/mentee-profile" element={<MenteeKycPage />} />
              <Route path="/pending-approval" element={<PendingApprovalPage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('the dashboard')).toBeTruthy();
    expect(useAuthStore.getState().user.kyc_status).toBe('approved');
  },
);

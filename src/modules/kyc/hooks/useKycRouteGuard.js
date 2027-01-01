import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@store';
import { profileService } from '../../profile/services/profile-service';

/**
 * Guard for the KYC form routes: once a profile is submitted, Back must not
 * re-open a stale form.
 *   submitted | under_review  → /pending-approval
 *   approved                  → /dashboard
 *   draft | rejected | requires_changes → stay (editing allowed)
 *
 * Deliberately NOT a logout: pressing Back is normal behaviour and should
 * never cost a session.
 */
export function useKycRouteGuard(role) {
  const { data, isLoading } = useQuery({
    queryKey: ['kyc-status', role],
    queryFn: async () => {
      const res = role === 'mentor'
        ? await profileService.getMentorProfile()
        : await profileService.getMenteeProfile();
      return res.data || res;
    },
    staleTime: 30_000,
  });

  const status = data?.status ?? null;
  const storedStatus = useAuthStore((s) => s.user?.kyc_status);
  const syncKycStatus = useAuthStore((s) => s.syncKycStatus);
  useEffect(() => { syncKycStatus(status); }, [status, syncKycStatus]);

  // Wait for the store: AuthGuard would bounce a stale status straight back here.
  const redirectTo = status !== storedStatus ? null
    : status === 'approved' ? '/dashboard'
      : (status === 'submitted' || status === 'under_review') ? '/pending-approval'
        : null;

  return { isLoading: isLoading || (!!status && status !== storedStatus), status, redirectTo, profile: data };
}

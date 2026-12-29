/**
 * Shows a one-time welcome toast when /auth/me/ reports
 * `admin_request.first_admin_session`, then clears the local guard so later
 * fetches don't repeat it.
 */

import { useEffect, useRef } from 'react';
import { useAuthStore } from '@store';
import { toast } from '@shared/components/ui/toast-utils';

export default function useFirstAdminSessionReveal() {
  const user = useAuthStore((s) => s.user);
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    if (!user?.admin_request?.first_admin_session) return;
    firedRef.current = true;
    toast.success(
      'Welcome to the admin team. Use the role switcher in the sidebar to jump back to mentor view anytime.',
      { duration: 6000 },
    );
  }, [user?.admin_request?.first_admin_session]);
}

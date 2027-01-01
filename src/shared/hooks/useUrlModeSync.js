/**
 * Flips a stacked admin's role mode to match the URL, so a pasted `/admin/*`
 * link works while in mentor mode (and vice versa). A no-op for single-role
 * users.
 */

import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useIsStackedAdmin, useCurrentMode, useSetCurrentMode, useAuthStore } from '@store';

const ADMIN_PREFIX = '/admin';

export default function useUrlModeSync() {
  const { pathname } = useLocation();
  const isStacked = useIsStackedAdmin();
  const currentMode = useCurrentMode();
  const setCurrentMode = useSetCurrentMode();
  const role = useAuthStore((s) => s.user?.role);

  useEffect(() => {
    if (!isStacked) return;
    const inAdminRoute =
      pathname === ADMIN_PREFIX || pathname.startsWith(`${ADMIN_PREFIX}/`);
    const nonAdminMode = role === 'eaglet' ? 'mentee' : 'mentor';
    if (inAdminRoute && currentMode !== 'admin') {
      setCurrentMode('admin');
    } else if (!inAdminRoute && currentMode === 'admin') {
      // Only flip back when we land on a route that's clearly non-admin
      // (e.g. /dashboard, /eagle/*, /eaglet/*, /settings/*). Public routes like
      // /admin-role/accept/:token are NOT under /admin/ so they don't trigger.
      setCurrentMode(nonAdminMode);
    }
  }, [pathname, isStacked, currentMode, setCurrentMode, role]);
}

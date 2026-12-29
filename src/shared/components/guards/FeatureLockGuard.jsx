/**
 * FeatureLockGuard — wraps an eaglet route. When the feature is locked
 * (mentee without active program), renders the underlying children with a
 * blurred backdrop and overlays a non-dismissable LockedFeatureModal on top.
 *
 * Plan 14.5-02: blur + non-dismissable modal pattern. Mentees see the page
 * shape but cannot interact until they enroll in a program.
 *
 * Eagles + admins always pass through unchanged.
 */

import { useEffect } from 'react';
import PropTypes from 'prop-types';
import { useAuthStore } from '@store';
import { useFeatureLock } from '@hooks/useFeatureLock';
import { LockedFeatureModal } from '@shared/components/feature-lock/LockedFeatureModal';

export function FeatureLockGuard({ featureKey, children }) {
  const { isLocked, isChecking } = useFeatureLock(featureKey);
  const refreshAccessStatus = useAuthStore((s) => s.refreshAccessStatus);

  // On a direct visit or page refresh nothing else loads the access status: the
  // layout that normally does is one of the children withheld below.
  useEffect(() => {
    if (isChecking) refreshAccessStatus({ force: true });
  }, [isChecking, refreshAccessStatus]);

  // While /auth/me/ is in flight: render a neutral loader, NOT the lock modal.
  // Prevents the modal flash for users who actually have access (bug from
  // pre-fix where isLocked defaulted true during the loading window).
  // Children are intentionally NOT rendered here either — that would
  // re-introduce the original 403-prone unlocked-render race.
  if (isChecking) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Checking access"
        className="min-h-[60vh] flex items-center justify-center"
      >
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!isLocked) return children;

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none select-none filter blur-sm"
      >
        {children}
      </div>
      <LockedFeatureModal open featureKey={featureKey} />
    </>
  );
}

FeatureLockGuard.propTypes = {
  featureKey: PropTypes.oneOf(['assignments', 'messages', 'resources', 'leaderboard']).isRequired,
  children: PropTypes.node.isRequired,
};

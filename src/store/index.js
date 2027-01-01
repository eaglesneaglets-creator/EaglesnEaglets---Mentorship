/**
 * Global State Store
 * Using Zustand for client-side state management
 */

export {
  useAuthStore,
  useHasActiveProgram,
  useActiveProgram,
  usePendingProgramRequest,
  useMenteeLevel,
  useLockedFeatures,
  useMentorEligibility,
  useMentorApplicationStatus,
  useMentorApplicationEligible,
  useCurrentMode,
  useSetCurrentMode,
  useIsStackedAdmin,
} from './auth-store';

import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@store';
import { getKYCRedirectPath } from '../../../shared/utils/getKYCRedirectPath';

// Routes that should be accessible even when KYC is not approved.
// SECURITY: Store routes (/store/cart, /store/orders) are NOT exempt —
// purchasing requires KYC approval. Order creation is also blocked at the
// backend level; this guard provides defence-in-depth on the frontend.
const KYC_EXEMPT_ROUTES = [
  '/mentor-profile',
  '/mentee-profile',
  '/complete-profile',
  '/pending-approval',
  '/kyc',
  '/kyc/pending',
];

const AuthGuard = () => {
  const { isAuthenticated, isLoading, user } = useAuthStore();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const isKycExemptRoute = KYC_EXEMPT_ROUTES.some(route =>
    location.pathname.startsWith(route)
  );

  // Admin users bypass KYC checks
  if (user?.role === 'admin') {
    return <Outlet />;
  }

  if (!isKycExemptRoute && user) {
    const kycStatus = user.kyc_status;

    if (kycStatus !== 'approved') {
      const redirectTo = getKYCRedirectPath(user);
      // Avoid redirect loop: only redirect if target is different from current path
      if (redirectTo !== location.pathname) {
        return <Navigate to={redirectTo} replace />;
      }
    }
  }

  return <Outlet />;
};

export default AuthGuard;

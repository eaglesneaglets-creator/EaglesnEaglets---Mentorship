/**
 * Where to send a user, from their role and KYC status. Shared by AuthGuard,
 * GuestGuard and GoogleCallbackPage.
 *
 * @param {Object} user - The user object from auth store
 * @returns {string} The path to redirect to
 */
export const getKYCRedirectPath = (user) => {
    if (user?.role === 'admin' || user?.is_staff || user?.is_superuser) {
        return '/admin/dashboard';
    }

    const kycStatus = user?.kyc_status;

    if (!kycStatus || kycStatus === 'draft') {
        if (user?.role === 'eagle') return '/mentor-profile';
        if (user?.role === 'eaglet') return '/mentee-profile';
    }

    if (kycStatus === 'submitted' || kycStatus === 'under_review') {
        return '/pending-approval';
    }

    if (kycStatus === 'requires_changes') {
        if (user?.role === 'eagle') return '/mentor-profile';
        if (user?.role === 'eaglet') return '/mentee-profile';
    }

    // KYC rejected — redirect to pending approval (shows rejection message)
    if (kycStatus === 'rejected') {
        return '/pending-approval';
    }

    if (user?.role === 'eagle') return '/eagle/dashboard';
    if (user?.role === 'eaglet') return '/eaglet/dashboard';

    return '/dashboard';
};

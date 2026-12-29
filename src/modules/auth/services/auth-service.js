import { apiClient } from '@api';

export const authService = {
  register: (data, options = {}) =>
    apiClient.post('/auth/register/', data, { skipAuth: true, ...options }),

  login: (email, password) =>
    apiClient.post('/auth/login/', { email, password }, { skipAuth: true }),

  getGoogleAuthUrl: (role) =>
    apiClient.get(
      role ? `/auth/google/login/?role=${role}` : '/auth/google/login/',
      { skipAuth: true },
    ),

  /**
   * Handle Google OAuth callback
   * @param {string} code - Authorization code from Google
   * @param {string} state - OAuth state parameter (contains nonce + role, base64-encoded)
   */
  googleCallback: (code, state) =>
    apiClient.post('/auth/google/callback/', { code, state }, { skipAuth: true }),

  /**
   * Logout user — backend blacklists refresh token from httpOnly cookie.
   */
  logout: () =>
    apiClient.post('/auth/logout/', {}),

  /**
   * Refresh access token — relies on httpOnly refresh_token cookie.
   * Prefer importing refreshAccessToken() from api/index.js directly.
   */
  refreshToken: () =>
    apiClient.post('/auth/token/refresh/', {}, { skipAuth: true }),

  verifyEmail: (token) =>
    apiClient.post('/auth/email/verify/', { token }, { skipAuth: true }),

  resendVerification: (email) =>
    apiClient.post('/auth/email/resend/', { email }, { skipAuth: true }),

  requestPasswordReset: (email) =>
    apiClient.post('/auth/password/reset/', { email }, { skipAuth: true }),

  confirmPasswordReset: (token, newPassword, newPasswordConfirm) =>
    apiClient.post('/auth/password/reset/confirm/', {
      token,
      new_password: newPassword,
      new_password_confirm: newPasswordConfirm,
    }, { skipAuth: true }),

  changePassword: (oldPassword, newPassword, newPasswordConfirm) => {
    const payload = {
      new_password: newPassword,
      new_password_confirm: newPasswordConfirm,
    };
    if (oldPassword !== undefined && oldPassword !== null) {
      payload.old_password = oldPassword;
    }
    return apiClient.post('/auth/password/change/', payload);
  },

  getCurrentUser: () =>
    apiClient.get('/auth/me/'),

  updateProfile: (data) =>
    apiClient.patch('/auth/me/', data),

  /**
   * Request email change. Verification link sent to NEW email; notice to OLD.
   */
  requestEmailChange: (newEmail, currentPassword) =>
    apiClient.post('/auth/email/change/request/', {
      new_email: newEmail,
      current_password: currentPassword,
    }),

  /**
   * Confirm email change via tokenized link. Public — does not require auth.
   */
  confirmEmailChange: (token) =>
    apiClient.get(`/auth/email/change/confirm/${token}/`, { skipAuth: true }),

  deleteAccount: (currentPassword) =>
    apiClient.post('/auth/account/delete/', {
      current_password: currentPassword,
    }),
};

export const eagletProfileService = {
  getProfile: () =>
    apiClient.get('/auth/eaglet/profile/'),

  updateProfile: (data) =>
    apiClient.patch('/auth/eaglet/profile/', data),

  completeOnboarding: (data) =>
    apiClient.post('/auth/eaglet/onboarding/', data),

  skipOnboarding: () =>
    apiClient.post('/auth/eaglet/onboarding/skip/'),
};


export const adminService = {
  getStats: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiClient.get(`/auth/admin/stats/${query ? `?${query}` : ''}`);
  },

  getKYCList: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return apiClient.get(`/auth/admin/kyc/${query ? `?${query}` : ''}`);
  },

  getKYCDetail: (kycId, role = 'mentor') =>
    apiClient.get(`/auth/admin/kyc/${kycId}/?role=${role}`),

  approveKYC: (kycId, role, data = {}) =>
    apiClient.post(`/auth/admin/kyc/${kycId}/approve/`, { ...data, role }),

  rejectKYC: (kycId, role, data) =>
    apiClient.post(`/auth/admin/kyc/${kycId}/reject/`, { ...data, role }),

  requestKYCChanges: (kycId, role, data) =>
    apiClient.post(`/auth/admin/kyc/${kycId}/request-changes/`, { ...data, role }),

  addKYCNote: (kycId, role, note) =>
    apiClient.post(`/auth/admin/kyc/${kycId}/notes/`, { note, role }),

  getUsers: (params = {}) => {
    const query = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([, v]) => v != null && v !== '' && v !== 'all'))
    ).toString();
    return apiClient.get(`/auth/admin/users/${query ? `?${query}` : ''}`);
  },

  suspendUser: (userId, reason) =>
    apiClient.post(`/auth/admin/users/${userId}/suspend/`, { reason }),

  reactivateUser: (userId) =>
    apiClient.post(`/auth/admin/users/${userId}/reactivate/`),
};

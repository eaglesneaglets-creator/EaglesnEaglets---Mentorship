import { apiClient } from '@api';
import { compressImage } from '@shared/utils/compress-image';

export const profileService = {
  getMentorProfile: () =>
    apiClient.get('/auth/mentor-profile/'),

  updateMentorProfile: (data) =>
    apiClient.patch('/auth/mentor-profile/', data),

  getMenteeProfile: () =>
    apiClient.get('/auth/mentee-profile/'),

  updateMenteeProfile: (data) =>
    apiClient.patch('/auth/mentee-profile/', data),

  submitProfile: () =>
    apiClient.post('/auth/profile/submit/'),

  /**
   * Upload the KYC display picture.
   *
   * The backend BLOCKS this once `kyc.status` is approved/submitted/under_review.
   * For the editable profile avatar use `uploadAvatar()` below.
   * @param {File} file - Image file to upload
   */
  uploadPicture: async (file) => {
    // Downscale first: phone photos are 3-8 MB, over the server's size cap.
    const compressed = await compressImage(file);
    const formData = new FormData();
    formData.append('file', compressed);
    return apiClient.upload('/auth/upload/picture/', formData);
  },

  /**
   * Upload the profile avatar. Unlike `uploadPicture` above there is no KYC gate,
   * so the photo can be changed at any time.
   * @param {File} file - Image file (jpg/png/webp)
   */
  uploadAvatar: async (file) => {
    const compressed = await compressImage(file);
    const formData = new FormData();
    formData.append('avatar', compressed);
    return apiClient.upload('/auth/me/avatar/', formData);
  },

  /**
   * Remove the profile avatar.
   * The returned `avatar_url` may be a fallback (e.g. the KYC photo) rather
   * than null — the server decides, the client just renders what comes back.
   */
  removeAvatar: () => apiClient.delete('/auth/me/avatar/'),

  uploadCV: (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return apiClient.upload('/auth/upload/cv/', formData);
  },

  /**
   * Upload a mentor's ID document (stored privately; only admins can open it)
   * @param {File} file - PDF, JPG or PNG
   */
  uploadGovernmentId: (file) => {
    const formData = new FormData();
    formData.append('government_id', file);
    return apiClient.upload('/auth/kyc/upload/government-id/', formData);
  },

  getAvailability: () =>
    apiClient.get('/auth/me/availability/'),

  /** Add a new availability slot — { day_of_week, start_time, end_time } */
  addAvailabilitySlot: (slot) =>
    apiClient.post('/auth/me/availability/', slot),

  removeAvailabilitySlot: (slotId) =>
    apiClient.delete(`/auth/me/availability/${slotId}/`),
};

const MENTORSHIP_TYPES = [
  { value: 'career_growth', label: 'Career Growth' },
  { value: 'leadership', label: 'Leadership Development' },
  { value: 'entrepreneurship', label: 'Entrepreneurship' },
  { value: 'technology', label: 'Technology Skills' },
  { value: 'personal_development', label: 'Personal Development' },
  { value: 'spirituality', label: 'Spirituality' },
];

const MARITAL_STATUS_OPTIONS = [
  { value: 'single', label: 'Single' },
  { value: 'married', label: 'Married' },
  { value: 'divorced', label: 'Divorced' },
  { value: 'widowed', label: 'Widowed' },
];

const EMPLOYMENT_STATUS_OPTIONS = [
  { value: 'employed', label: 'Employed' },
  { value: 'self_employed', label: 'Self-Employed' },
  { value: 'student', label: 'Student' },
  { value: 'unemployed', label: 'Unemployed' },
];

const COUNTRY_OPTIONS = [
  { value: 'GH', label: 'Ghana' },
  { value: 'NG', label: 'Nigeria' },
  { value: 'KE', label: 'Kenya' },
  { value: 'ZA', label: 'South Africa' },
  { value: 'TZ', label: 'Tanzania' },
  { value: 'UG', label: 'Uganda' },
  { value: 'RW', label: 'Rwanda' },
  { value: 'ET', label: 'Ethiopia' },
  { value: 'US', label: 'United States' },
  { value: 'GB', label: 'United Kingdom' },
  { value: 'CA', label: 'Canada' },
  { value: 'OTHER', label: 'Other' },
];

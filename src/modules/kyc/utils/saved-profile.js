const FORM_FIELDS = [
  'national_id_number', 'marital_status', 'phone_number', 'employment_status', 'linkedin_url',
  'mentorship_types', 'location', 'profile_description', 'country', 'city', 'bio',
];

/**
 * KycFlow props for someone returning to their profile (changes requested, or
 * rejected and reapplying): what they already sent, and what the admin asked for.
 */
export const savedProfileProps = (profile, user, role) => {
  const saved = {};
  for (const field of FORM_FIELDS) {
    const belongsToRole = role === 'mentor'
      ? !['country', 'city', 'bio'].includes(field)
      : field !== 'profile_description';
    if (belongsToRole && profile?.[field]) saved[field] = profile[field];
  }
  return {
    defaultValues: {
      full_name: user?.full_name || '',
      phone_number: user?.phone_number || '',
      ...saved,
    },
    initialPictureUrl: profile?.display_picture || null,
    hasSavedCv: !!profile?.cv,
    feedback: ['requires_changes', 'rejected'].includes(profile?.status)
      ? profile.rejection_reason || ''
      : '',
  };
};

import { render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { useAuthStore } from '@store';
import { profileService } from '../../modules/profile/services/profile-service';
import MentorKycPage from './MentorKycPage';

let flow;
vi.mock('../../modules/kyc/KycFlow', () => ({ default: (props) => { flow = props; return null; } }));
vi.mock('../../modules/kyc/hooks/useKycRouteGuard', () => ({
  useKycRouteGuard: () => ({ isLoading: false, redirectTo: null }),
}));

beforeEach(() => {
  useAuthStore.setState({ user: { full_name: 'Mary Mentor', phone_number: '+233241234567' } });
  for (const method of ['uploadPicture', 'uploadCV', 'uploadGovernmentId', 'updateMentorProfile', 'submitProfile']) {
    vi.spyOn(profileService, method).mockResolvedValue({ success: true });
  }
  render(<MemoryRouter><MentorKycPage /></MemoryRouter>);
});

it('uploads the attached ID document before submitting', async () => {
  await waitFor(() => expect(flow).toBeTruthy());
  const idDoc = new File(['x'], 'id.pdf', { type: 'application/pdf' });
  await flow.onSubmit({ mentorship_types: [] }, { idDoc });
  expect(profileService.uploadGovernmentId).toHaveBeenCalledWith(idDoc);
  expect(profileService.uploadGovernmentId.mock.invocationCallOrder[0])
    .toBeLessThan(profileService.submitProfile.mock.invocationCallOrder[0]);
});

it('starts with the phone number given at registration', () => {
  expect(flow.defaultValues.phone_number).toBe('+233241234567');
});

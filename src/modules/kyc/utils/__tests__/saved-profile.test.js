import { describe, expect, it } from 'vitest';
import { savedProfileProps } from '../saved-profile';

const user = { full_name: 'Eli Mentee', phone_number: '+1' };

describe('savedProfileProps', () => {
  it('brings back sent answers and the requested changes', () => {
    const props = savedProfileProps({
      status: 'requires_changes', rejection_reason: 'Add your city', city: 'Accra', bio: 'b',
      phone_number: '+2', display_picture: 'p.png', cv: null, linkedin_url: '',
    }, user, 'mentee');
    expect(props).toEqual({
      defaultValues: { full_name: 'Eli Mentee', phone_number: '+2', city: 'Accra', bio: 'b' },
      initialPictureUrl: 'p.png', hasSavedCv: false, feedback: 'Add your city',
    });
  });

  it('shows no feedback on a first application', () => {
    const props = savedProfileProps({ status: 'draft', rejection_reason: '' }, user, 'mentor');
    expect(props.feedback).toBe('');
    expect(props.defaultValues).toEqual({ full_name: 'Eli Mentee', phone_number: '+1' });
  });
});

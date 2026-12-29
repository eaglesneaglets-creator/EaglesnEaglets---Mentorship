import { expect, it, vi } from 'vitest';

vi.mock('@api', () => ({ apiClient: { get: vi.fn() } }));

import { apiClient } from '@api';
import adminNestService from './admin-nest-service';

it('lists only approved mentors from the admin user list', async () => {
  apiClient.get.mockResolvedValue({
    success: true,
    data: {
      users: [{ id: 'a', kyc_status: 'approved' }, { id: 'b', kyc_status: 'draft' }],
      pagination: { total: 2 },
    },
  });
  expect(await adminNestService.listAssignableMentors('Mar')).toEqual([{ id: 'a', kyc_status: 'approved' }]);
  expect(apiClient.get).toHaveBeenCalledWith('/auth/admin/users/?role=eagle&per_page=100&search=Mar');
});

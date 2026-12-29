import { beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('../services/donation-service', () => ({
  default: { getAdminStats: vi.fn(), getAdminDonations: vi.fn(), getCampaigns: vi.fn() },
}));
vi.mock('@utils/csv', async (original) => ({ ...(await original()), downloadCSV: vi.fn() }));

import { downloadCSV } from '@utils/csv';
import donationService from '../services/donation-service';
import DonationAnalytics from '../components/DonationAnalytics';

const donation = (id) => ({
  id, donor_name: `Donor ${id}`, campaign_title: 'Books', amount: '20.00', phone_number: '233',
  frequency: 'once', status: 'success', created_at: '2026-12-01T10:00:00Z',
});

beforeEach(() => {
  vi.clearAllMocks();
  donationService.getCampaigns.mockResolvedValue({ data: [] });
  donationService.getAdminStats.mockResolvedValue({
    data: { total_raised: 60, monthly_raised: 60, total_donations: 3, donor_count: 2, trend: { monthly: [], yearly: [] } },
  });
  donationService.getAdminDonations.mockImplementation(async ({ page }) => ({
    data: [donation(page)], meta: { pagination: { count: 2, total_pages: 2 } },
  }));
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <DonationAnalytics />
    </QueryClientProvider>
  );
});

it('shows the number of donors and no invented growth', async () => {
  const card = (await screen.findByText('Donors')).parentElement;
  expect(card).toHaveTextContent('2');
  expect(document.body).not.toHaveTextContent('%');
});

it('filters the list', async () => {
  fireEvent.click(await screen.findByRole('button', { name: 'Failed' }));
  fireEvent.change(screen.getByLabelText('Date Range'), { target: { value: '30' } });
  await waitFor(() => expect(donationService.getAdminDonations).toHaveBeenLastCalledWith(
    { days: '30', min_amount: '', status: 'failed', page: 1 }
  ));
});

it('exports every page, not only the visible one', async () => {
  await screen.findByText('Donor 1');
  fireEvent.click(screen.getByRole('button', { name: /export csv/i }));
  await waitFor(() => expect(downloadCSV).toHaveBeenCalled());
  expect(downloadCSV.mock.calls[0][2].map((row) => row[0])).toEqual(['Donor 1', 'Donor 2']);
});

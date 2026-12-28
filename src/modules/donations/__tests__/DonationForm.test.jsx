import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('../services/donation-service', () => ({
  default: { initiateDonation: vi.fn(), getDonationStatus: vi.fn(), checkDonationStatus: vi.fn() },
}));
vi.mock('@store', () => ({ useAuthStore: (select) => select({ isAuthenticated: true }) }));

import donationService from '../services/donation-service';
import DonationForm from '../components/DonationForm';

const tick = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

beforeEach(async () => {
  vi.useFakeTimers();
  donationService.initiateDonation.mockResolvedValue({ data: { donation_id: 'd1', reference: 'DON-1' } });
  donationService.getDonationStatus.mockResolvedValue({ data: { status: 'pending', amount: '50.00' } });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DonationForm campaignId="c1" />
    </QueryClientProvider>
  );
  fireEvent.change(screen.getByPlaceholderText('Your name'), { target: { value: 'Ama' } });
  fireEvent.change(screen.getByPlaceholderText('024XXXXXXX'), { target: { value: '0244000000' } });
  fireEvent.click(screen.getByRole('button', { name: /donate ghs 50/i }));
  await tick(100);
});

afterEach(() => vi.useRealTimers());

it('accepts the payment as soon as Hubtel confirms it', async () => {
  donationService.checkDonationStatus.mockResolvedValue({ data: { status: 'success' } });
  fireEvent.click(screen.getByRole('button', { name: /completed payment/i }));
  await tick(500);
  expect(screen.queryByText(/not yet received/i)).toBeNull();
  expect(screen.queryByText('Check Your Phone')).toBeNull();
});

it('does not call an unknown outcome a failure', async () => {
  await tick(4 * 60 * 1000 + 100);
  expect(screen.getByText('Payment Not Confirmed Yet')).toBeInTheDocument();
  expect(screen.getByText(/do not pay again/i)).toBeInTheDocument();
  expect(screen.getByText(/DON-1/)).toBeInTheDocument();
});

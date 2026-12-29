import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';

vi.mock('../services/store-service', () => ({ default: { initializePayment: vi.fn() } }));

import StoreService from '../services/store-service';
import { usePayment } from './usePayment';

const assign = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal('location', { ...window.location, assign });
});
afterEach(() => vi.unstubAllGlobals());

it('opens the payment page the backend created', async () => {
  StoreService.initializePayment.mockResolvedValue({
    data: { authorization_url: 'https://checkout.paystack.com/abc', reference: 'r' },
  });
  const { result } = renderHook(() => usePayment({ id: 'o1' }));
  await act(() => result.current.startPayment());

  expect(StoreService.initializePayment).toHaveBeenCalledWith('o1');
  expect(assign).toHaveBeenCalledWith('https://checkout.paystack.com/abc');
  expect(document.querySelector('script[src*="paystack"]')).toBeNull();
});

it('shows the reason and lets the customer retry when payment cannot start', async () => {
  StoreService.initializePayment.mockRejectedValue(new Error('Order was cancelled.'));
  const { result } = renderHook(() => usePayment({ id: 'o1' }));
  await act(() => result.current.startPayment());

  expect(result.current).toMatchObject({ error: 'Order was cancelled.', isInitializing: false });
  expect(assign).not.toHaveBeenCalled();
});

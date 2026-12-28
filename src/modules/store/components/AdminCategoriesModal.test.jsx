import { expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('../services/store-service', () => ({
  default: { getAllCategories: vi.fn(async () => ({ data: [{ id: 'c1', name: 'Books', is_active: true }] })), saveCategory: vi.fn(async () => ({})) },
}));

import StoreService from '../services/store-service';
import AdminCategoriesModal from './AdminCategoriesModal';

it('adds, renames and hides categories', async () => {
  render(<QueryClientProvider client={new QueryClient()}><AdminCategoriesModal onClose={() => {}} /></QueryClientProvider>);
  fireEvent.change(await screen.findByLabelText('Name of Books'), { target: { value: 'Study Books' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(StoreService.saveCategory.mock.lastCall[0]).toEqual({ id: 'c1', name: 'Study Books' }));

  await waitFor(() => expect(screen.getByRole('button', { name: 'Hide' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Hide' }));
  await waitFor(() => expect(StoreService.saveCategory.mock.lastCall[0]).toEqual({ id: 'c1', is_active: false }));

  fireEvent.change(screen.getByLabelText('New category name'), { target: { value: ' Wear ' } });
  await waitFor(() => expect(screen.getByRole('button', { name: 'Add' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Add' }));
  await waitFor(() => expect(StoreService.saveCategory.mock.lastCall[0]).toEqual({ name: 'Wear' }));
});

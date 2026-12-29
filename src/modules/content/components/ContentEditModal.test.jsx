import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import ContentEditModal from './ContentEditModal';

const realFetch = globalThis.fetch;
beforeEach(() => {
  globalThis.fetch = vi.fn(async () => ({
    ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ success: true }),
  }));
});
afterEach(() => { globalThis.fetch = realFetch; });

it('really sends the edited values, and can publish a draft', async () => {
  const module = { id: 'm1', title: 'Old', description: '', difficulty: 'beginner', is_published: false, visibility: 'nest_only' };
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ContentEditModal isOpen onClose={() => {}} module={module} />
    </QueryClientProvider>
  );
  fireEvent.change(screen.getByDisplayValue('Old'), { target: { value: 'New' } });
  fireEvent.click(screen.getByLabelText('Published'));
  fireEvent.change(screen.getByLabelText('Visibility'), { target: { value: 'all_mentees' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

  const sent = () => globalThis.fetch.mock.calls.find(([, options]) => options?.method === 'PATCH');
  await waitFor(() => expect(sent()).toBeDefined());
  expect(sent()[0]).toContain('/content/modules/m1/');
  expect(Object.fromEntries(sent()[1].body)).toMatchObject({
    title: 'New', is_published: 'true', visibility: 'all_mentees',
  });
});

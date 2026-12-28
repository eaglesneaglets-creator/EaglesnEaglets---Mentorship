import { beforeEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('../services/nest-service', () => ({
  NestService: { getEvents: vi.fn(), createEvent: vi.fn(), updateEvent: vi.fn(), cancelEvent: vi.fn(), attendEvent: vi.fn() },
}));

import { NestService } from '../services/nest-service';
import NestEvents from './NestEvents';

const HOUR = 60 * 60 * 1000;
const event = (id, hours, extra = {}) => ({
  id, title: `Event ${id}`, event_type: 'session', description: '', meeting_link: '', attended_by_me: false,
  event_date: new Date(Date.now() + hours * HOUR).toISOString(), ...extra,
});
const show = (events, props) => {
  NestService.getEvents.mockResolvedValue({ data: events });
  render(<QueryClientProvider client={new QueryClient()}><NestEvents nestId="n1" {...props} /></QueryClientProvider>);
};

beforeEach(() => {
  vi.clearAllMocks();
  for (const name of ['createEvent', 'updateEvent', 'cancelEvent', 'attendEvent']) NestService[name].mockResolvedValue({});
});

it('lets the mentor create an event', async () => {
  show([], { isOwner: true });
  fireEvent.click(await screen.findByRole('button', { name: /new event/i }));
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Kickoff' } });
  fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: '2030-01-02T10:30' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save event' }));
  await waitFor(() => expect(NestService.createEvent).toHaveBeenCalledWith('n1', expect.objectContaining({
    title: 'Kickoff', event_date: new Date('2030-01-02T10:30').toISOString(),
  })));
});

it('does not resend an unchanged date when editing', async () => {
  show([event('1', 5)], { isOwner: true });
  fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Renamed' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save event' }));
  await waitFor(() => expect(NestService.updateEvent).toHaveBeenCalled());
  const [, id, data] = NestService.updateEvent.mock.calls[0];
  expect(id).toBe('1');
  expect(data.title).toBe('Renamed');
  expect(data).not.toHaveProperty('event_date');
});

it('asks before cancelling', async () => {
  show([event('1', 5)], { isOwner: true });
  fireEvent.click(await screen.findByRole('button', { name: 'Cancel event' }));
  expect(NestService.cancelEvent).not.toHaveBeenCalled();
  fireEvent.click(await screen.findByRole('button', { name: 'Cancel event' }));
  await waitFor(() => expect(NestService.cancelEvent).toHaveBeenCalledWith('n1', '1'));
});

it('lets a mentee attend only once the event is starting, and never manage it', async () => {
  show([event('1', -1), event('2', 5)]);
  expect(await screen.findAllByRole('button', { name: 'I attended' })).toHaveLength(1);
  expect(screen.queryByRole('button', { name: /edit|cancel|new event/i })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'I attended' }));
  await waitFor(() => expect(NestService.attendEvent).toHaveBeenCalledWith('n1', '1'));
});

it('shows every event on request and ignores unsafe links', async () => {
  show([1, 2, 3, 4].map((n) => event(String(n), n, { meeting_link: 'javascript:alert(1)' })));
  await screen.findByText('Event 1');
  expect(screen.queryByText('Event 4')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'View all 4 events' }));
  expect(screen.getByText('Event 4')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /join/i })).toBeNull();
});

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
// eslint-disable-next-line no-restricted-imports -- mocked below
import { toast as sonnerToast } from 'sonner';
import { useWebSocket } from '@hooks/useWebSocket';
import { useNotificationSocket } from './useNotifications';

vi.mock('@hooks/useWebSocket', () => ({ useWebSocket: vi.fn(() => ({ status: 'open' })) }));
// Mock the library, not our wrapper: calling the wrapper wrongly was the bug.
vi.mock('sonner', () => ({ toast: vi.fn() }));

const setup = () => {
    const client = new QueryClient();
    client.setQueryData(['notifications', 'unread'], { data: { count: 2 } });
    renderHook(() => useNotificationSocket(), {
        wrapper: ({ children }) => (
            <QueryClientProvider client={client}>{children}</QueryClientProvider>
        ),
    });
    return { client, push: useWebSocket.mock.lastCall[0].onMessage };
};

describe('useNotificationSocket', () => {
    beforeEach(() => vi.clearAllMocks());

    it('shows a notification in the shape the backend sends', () => {
        const { client, push } = setup();
        push({ id: '1', notification_type: 'general', title: 'New request to join', message: 'm' });
        expect(sonnerToast).toHaveBeenCalledWith('New request to join', expect.anything());
        expect(client.getQueryData(['notifications', 'unread']).data.count).toBe(3);
    });

    it('refreshes chat counts without a toast when a message arrives', async () => {
        const { client, push } = setup();
        client.setQueryData(['chat', 'conversations'], { data: [] });
        push({ event: 'chat.unread', conversation: 'c1' });
        await vi.waitFor(() =>
            expect(client.getQueryState(['chat', 'conversations']).isInvalidated).toBe(true));
        expect(sonnerToast).not.toHaveBeenCalled();
    });
});

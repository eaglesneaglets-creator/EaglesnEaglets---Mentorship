import { useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from '@shared/components/ui/toast-utils';
import NotificationService from '../services/notification-service';
import { useWebSocket } from '@hooks/useWebSocket';
import { useAuthStore } from '@store';
import { refreshUnreadChats } from '@modules/chat/hooks/useChat';

const notificationKeys = {
    all: ['notifications'],
    list: () => [...notificationKeys.all, 'list'],
    unread: () => [...notificationKeys.all, 'unread'],
};

export const useNotifications = (params, { enabled = true } = {}) => {
    return useQuery({
        queryKey: [...notificationKeys.list(), params],
        queryFn: () => NotificationService.getNotifications(params),
        enabled,
    });
};

export const useUnreadCount = ({ enabled = true } = {}) => {
    return useQuery({
        queryKey: notificationKeys.unread(),
        queryFn: () => NotificationService.getUnreadCount(),
        enabled,
    });
};

export const useMarkAsRead = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id) => NotificationService.markAsRead(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: notificationKeys.all });
        },
    });
};

export const useMarkAllAsRead = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => NotificationService.markAllAsRead(),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: notificationKeys.all });
        },
    });
};

/**
 * useNotificationSocket — connects to ws/notifications/ and handles incoming push notifications.
 *
 * On each push:
 *   1. Increments unread count in React Query cache (instant badge update)
 *   2. Invalidates notifications list so it refetches on next open
 *   3. Shows a toast
 *
 * Mount this ONCE in DashboardLayout.
 */
export const useNotificationSocket = ({ enabled: externalEnabled = true } = {}) => {
    const queryClient = useQueryClient();
    const { user, accessToken } = useAuthStore();

    const onMessage = useCallback((data) => {
        if (data?.event === 'chat.unread') {
            refreshUnreadChats(queryClient, data.conversation);
            return;
        }

        // The consumer sends the notification itself, not wrapped in `data`.
        const notification = data;
        if (!notification?.title) return;

        queryClient.setQueryData(notificationKeys.unread(), (old) => {
            if (!old) return old;
            const current = old?.data?.count ?? old?.data ?? 0;
            if (old?.data?.count !== undefined) {
                return { ...old, data: { ...old.data, count: current + 1 } };
            }
            return old;
        });

        queryClient.invalidateQueries({ queryKey: notificationKeys.list() });

        if (notification.notification_type === 'points_awarded') {
            queryClient.invalidateQueries({ queryKey: ['points', 'leaderboard'] });
        }

        toast.info(notification.title, {
            icon: '🔔',
            duration: 4000,
        });
    }, [queryClient]);

    const { status, retryCount } = useWebSocket({
        path: 'ws/notifications/',
        onMessage,
        token: accessToken,
        enabled: externalEnabled && !!user && !!accessToken,
    });

    return { status, retryCount };
};

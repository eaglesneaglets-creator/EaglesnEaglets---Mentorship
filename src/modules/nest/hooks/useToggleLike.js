// src/modules/nest/hooks/useToggleLike.js
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@api';
import { nestKeys } from './useNests';
import { toast } from '@shared/components/ui/toast-utils';

/**
 * Optimistically toggles a like on a post.
 * Updates the nest feed and any searched version of it.
 * On success, syncs likes_count from the server response (authoritative count).
 * On error, rolls back to the pre-mutation snapshot.
 */
export const useToggleLike = (postId, nestId) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => apiClient.post(`/nests/${nestId}/posts/${postId}/like/`),

    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: nestKeys.posts(nestId) });
      const previousPosts = queryClient.getQueriesData({ queryKey: nestKeys.posts(nestId) });

      queryClient.setQueriesData({ queryKey: nestKeys.posts(nestId) }, (old) => {
        if (!old?.data) return old;
        return {
          ...old,
          data: old.data.map((post) => {
            if (post.id !== postId) return post;
            const nowLiked = !post.liked_by_me;
            return {
              ...post,
              liked_by_me: nowLiked,
              likes_count: post.likes_count + (nowLiked ? 1 : -1),
            };
          }),
        };
      });

      return { previousPosts };
    },

    onSuccess: (data) => {
      // Sync authoritative count from server — prevents drift from concurrent likes
      queryClient.setQueriesData({ queryKey: nestKeys.posts(nestId) }, (old) => {
        if (!old?.data) return old;
        return {
          ...old,
          data: old.data.map((post) => {
            if (post.id !== postId) return post;
            return { ...post, liked_by_me: data.liked, likes_count: data.likes_count };
          }),
        };
      });
    },

    onError: (_err, _vars, context) => {
      for (const [key, data] of context?.previousPosts ?? []) {
        queryClient.setQueryData(key, data);
      }
      toast.error('Could not update like. Please try again.');
    },
  });
};

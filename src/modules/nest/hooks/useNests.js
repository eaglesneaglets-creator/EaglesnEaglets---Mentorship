import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { NestService } from '../services/nest-service';

export const nestKeys = {
    all: ['nests'],
    lists: () => [...nestKeys.all, 'list'],
    list: (filters) => [...nestKeys.lists(), { filters }],
    joined: () => [...nestKeys.all, 'joined'],
    owned: () => [...nestKeys.all, 'owned'],
    /** @deprecated kept so legacy invalidations still hit the joined cache. */
    my: () => [...nestKeys.all, 'joined'],
    myRequests: () => [...nestKeys.all, 'my-requests'],
    details: () => [...nestKeys.all, 'detail'],
    detail: (id) => [...nestKeys.details(), id],
    members: (id) => [...nestKeys.detail(id), 'members'],
    requests: (id) => [...nestKeys.detail(id), 'requests'],
    posts: (id) => [...nestKeys.detail(id), 'posts'],
    events: (id) => [...nestKeys.detail(id), 'events'],
};

// ------------------------------------------------------------------
// Queries
// ------------------------------------------------------------------

export const useNests = (filters = {}) => {
    return useQuery({
        queryKey: nestKeys.list(filters),
        queryFn: () => NestService.getNests(filters),
    });
};

/** Nests the current user is an active member of (eaglet POV). */
export const useJoinedNests = () => {
    return useQuery({
        queryKey: nestKeys.joined(),
        queryFn: () => NestService.getJoinedNests(),
    });
};

/** Nests the current user owns as the eagle (mentor POV). */
export const useOwnedNests = () => {
    return useQuery({
        queryKey: nestKeys.owned(),
        queryFn: () => NestService.getOwnedNests(),
    });
};

export const useNestDetail = (id) => {
    return useQuery({
        queryKey: nestKeys.detail(id),
        queryFn: () => NestService.getNest(id),
        enabled: !!id,
    });
};

export const useNestMembers = (id, filters = {}) => {
    return useQuery({
        queryKey: nestKeys.members(id),
        queryFn: () => NestService.getMembers(id, filters),
        enabled: !!id,
    });
};

export const useMyRequests = (filters = {}) => {
    return useQuery({
        queryKey: [...nestKeys.myRequests(), { filters }],
        queryFn: () => NestService.getMyRequests(filters),
    });
};

export const useNestRequests = (id, filters = {}) => {
    return useQuery({
        queryKey: nestKeys.requests(id),
        queryFn: () => NestService.getRequests(id, filters),
        enabled: !!id,
    });
};

export const useNestPosts = (id, filters = {}) => {
    return useQuery({
        // Filtered lists sit under the plain key, so invalidating it refreshes them too.
        queryKey: Object.keys(filters).length ? [...nestKeys.posts(id), filters] : nestKeys.posts(id),
        queryFn: () => NestService.getPosts(id, filters),
        placeholderData: (previous) => previous,
        enabled: !!id,
    });
};

export const useNestEvents = (id, filters = {}) => {
    return useQuery({
        queryKey: nestKeys.events(id),
        queryFn: () => NestService.getEvents(id, filters),
        enabled: !!id,
    });
};

// ------------------------------------------------------------------
// Mutations
// ------------------------------------------------------------------

const useEventMutation = (nestId, mutationFn) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: nestKeys.events(nestId) });
            queryClient.invalidateQueries({ queryKey: ['analytics'] }); // "Upcoming sessions"
        },
    });
};

/** Creates an event, or changes it when `id` is given. */
export const useSaveEvent = (nestId) => useEventMutation(nestId, ({ id, data }) =>
    id ? NestService.updateEvent(nestId, id, data) : NestService.createEvent(nestId, data));

export const useCancelEvent = (nestId) =>
    useEventMutation(nestId, (id) => NestService.cancelEvent(nestId, id));

export const useAttendEvent = (nestId) =>
    useEventMutation(nestId, (id) => NestService.attendEvent(nestId, id));

export const useUpdateNest = (id) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data) => NestService.updateNest(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: nestKeys.detail(id) });
            queryClient.invalidateQueries({ queryKey: nestKeys.lists() });
            queryClient.invalidateQueries({ queryKey: nestKeys.my() });
        },
    });
};

// Plan 14.5-02: program-enrollment-aware join.
export const useEnrollNest = (id) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (message) => NestService.enrollInNest(id, message),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: nestKeys.my() });
            queryClient.invalidateQueries({ queryKey: nestKeys.detail(id) });
            queryClient.invalidateQueries({ queryKey: ['program-enrollments'] });
        },
    });
};

export const useRespondToRequest = (nestId) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ requestId, status }) =>
            NestService.updateRequestStatus(nestId, requestId, status),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: nestKeys.requests(nestId) });
            queryClient.invalidateQueries({ queryKey: nestKeys.members(nestId) });
        },
    });
};

export const useCreatePost = (nestId) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data) => NestService.createPost(nestId, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: nestKeys.posts(nestId) });
        },
    });
};

// Note: useRemoveMember was removed (2026-07-28) — never exported, and no
// mentor-side remove-member UI exists. Admin removal is handled separately by
// useAdminNests/adminNestService (Phase 27). NestService.removeMember and its
// backend endpoint remain available if a mentor-side flow is ever built.

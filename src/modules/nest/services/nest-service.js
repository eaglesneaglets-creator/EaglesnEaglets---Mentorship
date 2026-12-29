import { apiClient } from '@api';

export const NestService = {
    getNests: (params = {}) => {
        const query = Object.keys(params).length ? `?${new URLSearchParams(params)}` : '';
        return apiClient.get(`/nests/${query}`);
    },

    getNest: (id) => apiClient.get(`/nests/${id}/`),

    createNest: (data) => apiClient.post('/nests/', data),

    updateNest: (id, data) => apiClient.patch(`/nests/${id}/`, data),

    // Audience-specific listings. Names match the BE endpoints so the
    // intent is unambiguous (avoids the old /nests/my/ ambiguity where
    // mentors and mentees called the same URL expecting different data).
    getJoinedNests: () => apiClient.get('/nests/joined/'), // eaglet POV
    getOwnedNests: () => apiClient.get('/nests/owned/'),   // mentor POV

    /** @deprecated Use getJoinedNests() (eaglet) or getOwnedNests() (mentor). */
    getMyNests: () => apiClient.get('/nests/joined/'),

    getMembers: (nestId, params = {}) => {
        const query = Object.keys(params).length ? `?${new URLSearchParams(params)}` : '';
        return apiClient.get(`/nests/${nestId}/members/${query}`);
    },

    removeMember: (nestId, memberId) =>
        apiClient.delete(`/nests/${nestId}/members/${memberId}/`),

    // /nests/my-requests/ returns legacy MentorshipRequest rows; enrollments live
    // under /program-enrollments/my-requests/.
    getMyRequests: (params = {}) => {
        const query = Object.keys(params).length ? `?${new URLSearchParams(params)}` : '';
        return apiClient.get(`/program-enrollments/my-requests/${query}`);
    },

    getRequests: (nestId, params = {}) => {
        const query = Object.keys(params).length ? `?${new URLSearchParams(params)}` : '';
        return apiClient.get(`/nests/${nestId}/requests/${query}`);
    },

    requestToJoin: (nestId, message) =>
        apiClient.post(`/nests/${nestId}/requests/`, { message }),

    // Creates a pending ProgramEnrollment, unlike requestToJoin, which creates a
    // legacy MentorshipRequest.
    enrollInNest: (nestId, message) =>
        apiClient.post(`/nests/${nestId}/enroll/`, { message }),

    updateRequestStatus: (nestId, requestId, status) =>
        apiClient.patch(`/nests/${nestId}/requests/${requestId}/`, { action: status }),

    getPosts: (nestId, params = {}) => {
        const query = Object.keys(params).length ? `?${new URLSearchParams(params)}` : '';
        return apiClient.get(`/nests/${nestId}/posts/${query}`);
    },

    createPost: (nestId, data) =>
        apiClient.post(`/nests/${nestId}/posts/`, data),

    getEvents: (nestId, params = {}) => {
        const query = Object.keys(params).length ? `?${new URLSearchParams(params)}` : '';
        return apiClient.get(`/nests/${nestId}/events/${query}`);
    },

    createEvent: (nestId, data) => apiClient.post(`/nests/${nestId}/events/`, data),
    updateEvent: (nestId, id, data) => apiClient.patch(`/nests/${nestId}/events/${id}/`, data),
    cancelEvent: (nestId, id) => apiClient.delete(`/nests/${nestId}/events/${id}/`),
    attendEvent: (nestId, id) => apiClient.post(`/nests/${nestId}/events/${id}/attend/`),
};

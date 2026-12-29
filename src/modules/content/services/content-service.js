import { apiClient } from '@api';

const ContentService = {
    // --- Modules ---
    getModules: (params) => {
        // Clean params to avoid ?nest=undefined
        const cleanParams = Object.fromEntries(
            Object.entries(params || {}).filter(([, v]) => v != null && v !== 'undefined')
        );
        const query = Object.keys(cleanParams).length ? `?${new URLSearchParams(cleanParams)}` : '';
        return apiClient.get(`/content/modules/${query}`);
    },
    /** Every page of getModules, as one list. */
    getAllModules: async (params) => {
        const load = (page) => ContentService.getModules({ ...params, page_size: 100, page });
        const first = await load(1);
        const pages = first.meta?.pagination?.total_pages || 1;
        const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, index) => load(index + 2)));
        return [first, ...rest].flatMap((response) => response.data);
    },
    getModuleDetail: (id) => apiClient.get(`/content/modules/${id}/`),
    createModule: (data) =>
        data instanceof FormData
            ? apiClient.upload('/content/modules/', data)
            : apiClient.post('/content/modules/', data),
    updateModule: (id, data) => apiClient.patch(`/content/modules/${id}/`, data),
    deleteModule: (id) => apiClient.delete(`/content/modules/${id}/`),

    // --- Content Items ---
    /** Direct link to a lesson's file; with download, the browser saves it. */
    getItemFile: (moduleId, itemId, download = false) =>
        apiClient.get(`/content/modules/${moduleId}/items/${itemId}/file/${download ? '?download=1' : ''}`),
    reorderItems: (moduleId, items) => apiClient.post(`/content/modules/${moduleId}/reorder/`, { items }),
    createItem: (moduleId, formData) => apiClient.upload(`/content/modules/${moduleId}/items/`, formData),
    updateItem: (moduleId, itemId, formData) => apiClient.upload(`/content/modules/${moduleId}/items/${itemId}/`, formData, { method: 'PATCH' }),
    deleteItem: (moduleId, itemId) => apiClient.delete(`/content/modules/${moduleId}/items/${itemId}/`),

    // --- Assignments ---
    getAssignments: (params) => {
        const query = params ? `?${new URLSearchParams(params)}` : '';
        return apiClient.get(`/content/assignments/${query}`);
    },
    getAssignmentDetail: (id) => apiClient.get(`/content/assignments/${id}/`),
    createAssignment: (data) => apiClient.post('/content/assignments/', data),
    updateAssignment: (id, data) => apiClient.patch(`/content/assignments/${id}/`, data),
    submitAssignment: (id, formData) => apiClient.upload(`/content/assignments/${id}/submit/`, formData),
    getSubmissions: (params) => {
        const query = params ? `?${new URLSearchParams(params)}` : '';
        return apiClient.get(`/content/assignments/submissions/${query}`);
    },
    gradeSubmission: (assignmentId, submissionId, data) =>
        apiClient.patch(`/content/assignments/${assignmentId}/grade/${submissionId}/`, data),

    // --- Progress ---
    updateProgress: (itemId, data) => apiClient.patch(`/content/progress/${itemId}/`, data),
};

export default ContentService;

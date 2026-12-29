import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import ContentService from '../services/content-service';
import { toast } from '@shared/components/ui/toast-utils';
import { analyticsKeys } from '../../analytics/hooks/useAnalytics';

export const contentKeys = {
    all: ['content'],
    modules: () => [...contentKeys.all, 'modules'],
    moduleDetail: (id) => [...contentKeys.modules(), id],
    assignments: () => [...contentKeys.all, 'assignments'],
    assignmentDetail: (id) => [...contentKeys.assignments(), id],

    submissions: (params) => [...contentKeys.assignments(), 'submissions', params],
};

// --- Modules Hooks ---

/** Every matching course, for the pages that search and filter in the browser. */
export const useAllModules = (params) => {
    return useQuery({
        queryKey: [...contentKeys.modules(), 'all', params],
        queryFn: () => ContentService.getAllModules(params),
    });
};

export const useModuleDetail = (id) => {
    return useQuery({
        queryKey: contentKeys.moduleDetail(id),
        queryFn: () => ContentService.getModuleDetail(id),
        enabled: !!id,
    });
};

export const useCreateModule = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data) => ContentService.createModule(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: contentKeys.modules() });
            toast.success('Course created');
        },
        onError: (error) => {
            toast.error(error.message || 'Could not create the course.');
        }
    });
};

export const useUpdateModule = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }) => ContentService.updateModule(id, data),
        onSuccess: (_, { quiet }) => {
            queryClient.invalidateQueries({ queryKey: contentKeys.modules() });
            if (!quiet) toast.success('Changes saved');
        },
        onError: (error) => {
            toast.error(error.message || 'Could not save the changes.');
        }
    });
};

export const useDeleteModule = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id) => ContentService.deleteModule(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: contentKeys.modules() });
            toast.success('Course deleted');
        },
        onError: (error) => {
            toast.error(error.message || 'Could not delete the course.');
        }
    });
};

// --- Lesson hooks ---

/** Change the lessons of a course: `run` gets the arguments of mutate(). */
const useLessonChange = (run, failed) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: run,
        onSettled: () => queryClient.invalidateQueries({ queryKey: contentKeys.modules() }),
        onError: (error) => toast.error(error.message || failed),
    });
};

/** mutate({ itemId, data }): adds a lesson, or changes the one with itemId. */
export const useSaveLesson = (moduleId) => useLessonChange(
    ({ itemId, data }) => (itemId
        ? ContentService.updateItem(moduleId, itemId, data)
        : ContentService.createItem(moduleId, data)),
    'Could not save the lesson.',
);

export const useDeleteLesson = (moduleId) => useLessonChange(
    (itemId) => ContentService.deleteItem(moduleId, itemId),
    'Could not delete the lesson.',
);

export const useReorderLessons = (moduleId) => useLessonChange(
    (itemIds) => ContentService.reorderItems(moduleId, itemIds),
    'Could not change the order.',
);

/** Short-lived direct link to a lesson's file, for the PDF reader. */
export const useLessonFile = (moduleId, itemId, enabled = true) => {
    return useQuery({
        queryKey: [...contentKeys.all, 'file', moduleId, itemId],
        queryFn: () => ContentService.getItemFile(moduleId, itemId),
        enabled: enabled && !!itemId,
        staleTime: 45 * 60 * 1000, // the link works for an hour
        gcTime: 45 * 60 * 1000,
        refetchOnWindowFocus: false,
        select: (response) => response?.data?.url,
    });
};

// --- Progress hooks ---

/** Save how far the reader is in a lesson: mutate({ itemId, data }). */
export const useUpdateProgress = (moduleId) => {
    const queryClient = useQueryClient();
    const detailKey = contentKeys.moduleDetail(moduleId);
    return useMutation({
        mutationFn: ({ itemId, data }) => ContentService.updateProgress(itemId, data),
        onSuccess: (_, { itemId, data }) => {
            const percentage = data.progress_percentage;
            const before = queryClient.getQueryData(detailKey)?.data?.items
                ?.find((item) => item.id === itemId)?.progress?.percentage ?? 0;
            const reached = (mark) => percentage >= mark && before < mark;

            queryClient.setQueryData(detailKey, (old) => old?.data?.items ? {
                ...old,
                data: {
                    ...old.data,
                    items: old.data.items.map((item) => (item.id !== itemId || item.progress?.status === 'completed' ? item : {
                        ...item,
                        progress: {
                            status: percentage >= 100 ? 'completed' : 'in_progress',
                            percentage: Math.max(percentage, item.progress?.percentage ?? 0),
                            seconds: Math.max(data.watch_duration_seconds ?? 0, item.progress?.seconds ?? 0),
                        },
                    })),
                },
            } : old);

            // Halfway opens the quiz and done opens the next lesson. The saves in
            // between only mark the lists as old: they reload when next shown.
            const refetchType = reached(50) || reached(100) ? 'active' : 'none';
            queryClient.invalidateQueries({ queryKey: contentKeys.modules(), refetchType });
            if (reached(100)) {
                queryClient.invalidateQueries({ queryKey: analyticsKeys.eagletDashboard() });
                queryClient.invalidateQueries({ queryKey: ['points'] });
            }
        },
        onError: (error) => toast.error(error?.message || 'Could not save your progress.'),
    });
};

// --- Assignment Hooks ---

export const useAssignmentDetail = (id) => {
    return useQuery({
        queryKey: contentKeys.assignmentDetail(id),
        queryFn: () => ContentService.getAssignmentDetail(id),
        enabled: !!id,
    });
};

export const useSubmitAssignment = (assignmentId) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (formData) => ContentService.submitAssignment(assignmentId, formData),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: contentKeys.assignments() });
            queryClient.invalidateQueries({ queryKey: contentKeys.assignmentDetail(assignmentId) });
            queryClient.invalidateQueries({ queryKey: contentKeys.modules() });
            queryClient.invalidateQueries({ queryKey: analyticsKeys.eagletDashboard() });
            queryClient.invalidateQueries({ queryKey: ['points'] });
            toast.success('Assignment submitted successfully');
        },
        onError: (error) => {
            toast.error(error.response?.data?.detail || 'Failed to submit assignment');
        }
    });
};

export const useSubmissions = (params) => {
    return useQuery({
        queryKey: contentKeys.submissions(params),
        queryFn: () => ContentService.getSubmissions(params),
    });
};

export const useGradeSubmission = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ assignmentId, submissionId, data }) =>
            ContentService.gradeSubmission(assignmentId, submissionId, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: contentKeys.assignments() });
            queryClient.invalidateQueries({ queryKey: ['points'] });
            queryClient.invalidateQueries({ queryKey: contentKeys.submissions() });
            toast.success('Submission graded successfully');
        },
        onError: (error) => {
            toast.error(error.response?.data?.detail || 'Failed to grade submission');
        }
    });
};

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@api';
import { toast } from '@shared/components/ui/toast-utils';
import { contentKeys } from './useContent';

const quizKeys = {
    quiz: (moduleId) => [...contentKeys.moduleDetail(moduleId), 'quiz'],
    attempts: (moduleId) => [...contentKeys.moduleDetail(moduleId), 'quiz', 'attempts'],
};

// --- Eagle hooks ---

export const useGetQuiz = (moduleId, options) => {
    return useQuery({
        queryKey: quizKeys.quiz(moduleId),
        queryFn: () => apiClient.get(`/content/modules/${moduleId}/quiz/`),
        enabled: !!moduleId,
        ...options,
    });
};

export const useCreateQuiz = (moduleId) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data) => apiClient.post(`/content/modules/${moduleId}/quiz/`, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: quizKeys.quiz(moduleId) });
            queryClient.invalidateQueries({ queryKey: contentKeys.modules() });
            toast.success('Quiz saved');
        },
        onError: (error) => {
            toast.error(error.message || 'Could not save the quiz.');
        },
    });
};

export const useDeleteQuiz = (moduleId) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: () => apiClient.delete(`/content/modules/${moduleId}/quiz/`),
        onSuccess: () => {
            queryClient.removeQueries({ queryKey: quizKeys.quiz(moduleId) });
            queryClient.invalidateQueries({ queryKey: contentKeys.modules() });
            toast.success('Quiz removed');
        },
        onError: (error) => toast.error(error.message || 'Could not remove the quiz.'),
    });
};

// --- Eaglet hooks ---

export const useSubmitAttempt = (moduleId) => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (answers) =>
            apiClient.post(`/content/modules/${moduleId}/quiz/attempt/`, { answers }),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: contentKeys.modules() });
            queryClient.invalidateQueries({ queryKey: ['points'] });
        },
        onError: (error) => {
            toast.error(error.message || 'Could not send your answers.');
        },
    });
};

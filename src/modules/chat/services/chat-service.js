import { apiClient } from '@api';

const ChatService = {
    getConversations: () => apiClient.get('/chat/conversations/'),

    createDM: (userId) =>
        apiClient.post('/chat/conversations/dm/', { user_id: userId }),

    getMessages: (conversationId, before = null) => {
        const query = before ? `?before=${before}` : '';
        return apiClient.get(`/chat/conversations/${conversationId}/messages/${query}`);
    },

    markRead: (conversationId) =>
        apiClient.post(`/chat/conversations/${conversationId}/read/`, {}),

    getNestConversation: (nestId) =>
        apiClient.get(`/chat/nest/${nestId}/conversation/`),

    getContacts: () => apiClient.get('/chat/contacts/'),
};

export default ChatService;

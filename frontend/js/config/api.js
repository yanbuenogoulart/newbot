const API_CONFIG = {
    BASE_URL: 'http://localhost:5000/api',
    SOCKET_URL: 'http://localhost:5000',
    ENDPOINTS: {
        HEALTH: '/health',
        CONFIG: {
            GET: '/config',
            UPDATE: '/config',
            TREE: '/config/tree'
        },
        MESSAGES: {
            SEND: '/messages/send',
            BATCH: '/messages/batch',
            STOP: '/messages/stop',
            STATUS: '/messages/status'
        },
        CONVERSATIONS: {
            LIST: '/conversations',
            END: '/conversations/end',
            END_ALL: '/conversations/end-all'
        },
        HISTORY: {
            LIST: '/history',
            SEARCH: '/history/search',
            STATS: '/history/stats'
        }
    }
};

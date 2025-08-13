class ApiService {
    constructor() {
        this.baseURL = 'http://localhost:5000/api';
    }

    async request(url, options = {}) {
        const fullUrl = this.baseURL + url;
        
        try {
            showLoading();
            
            const response = await fetch(fullUrl, {
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                ...options
            });

            hideLoading();

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            hideLoading();
            showToast(`Erro: ${error.message}`, 'error');
            throw error;
        }
    }

    async get(url) {
        return this.request(url, { method: 'GET' });
    }

    async post(url, data) {
        return this.request(url, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    // Configuration endpoints
    async getConfiguration() {
        return this.get('/config');
    }

    async updateConfiguration(config) {
        return this.post('/config', config);
    }

    // Message endpoints
    async sendBatchMessages(numbers, message, accountIds, media = null) {
        const formData = new FormData();
        formData.append('numbers', JSON.stringify(numbers));
        formData.append('message', message);
        formData.append('accountIds', JSON.stringify(accountIds));
        if (media) {
            formData.append('media', media);
        }

        const response = await fetch(`${this.baseURL}/messages/batch`, {
            method: 'POST',
            body: formData
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    }

    async getWhatsAppStatus() {
        return this.get('/messages/status');
    }

    // History endpoints
    async getMessageHistory(params = {}) {
        const queryString = new URLSearchParams(params).toString();
        const url = `/history${queryString ? '?' + queryString : ''}`;
        return this.get(url);
    }

    async getHistoryStats() {
        return this.get('/history/stats');
    }

    // ACCOUNTS ENDPOINTS - ADICIONE ESTAS FUNÇÕES
    async getAccounts() {
        return this.get('/accounts');
    }

    async createAccount(accountId, accountName) {
        return this.post('/accounts', { accountId, accountName });
    }

    async deleteAccount(accountId) {
        const response = await fetch(`${this.baseURL}/accounts/${accountId}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        return await response.json();
    }

    async getAccountStatus(accountId) {
        return this.get(`/accounts/${accountId}/status`);
    }

    // Health check
    async getHealth() {
        return this.get('/health');
    }
}

// Global instance
const apiService = new ApiService();

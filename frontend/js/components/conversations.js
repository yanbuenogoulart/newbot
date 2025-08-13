class ConversationsComponent {
    constructor() {
        this.conversations = [];
        this.refreshInterval = null;
        this.init();
    }

    init() {
        this.loadConversations();
        this.setupEventListeners();
        this.startAutoRefresh();
    }

    setupEventListeners() {
        document.getElementById('refreshConversations').addEventListener('click', () => {
            this.refresh();
        });

        document.getElementById('endAllConversations').addEventListener('click', () => {
            this.endAllConversations();
        });
    }

    async loadConversations() {
        try {
            const conversations = await apiService.getActiveConversations();
            this.conversations = conversations;
            this.renderConversations();
            this.updateStats();
        } catch (error) {
            showToast('Erro ao carregar conversas', 'error');
        }
    }

    renderConversations() {
        const container = document.getElementById('conversationsList');
        
        if (this.conversations.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-comments"></i>
                    <h3>Nenhuma conversa ativa</h3>
                    <p>As conversas aparecerão aqui quando iniciadas</p>
                </div>
            `;
            return;
        }

        let html = '';
        this.conversations.forEach(conversation => {
            const duration = this.calculateDuration(conversation.started_at);
            const lastInteraction = this.calculateLastInteraction(conversation.last_interaction);
            
            html += `
                <div class="conversation-item" data-phone="${conversation.phone_number}">
                    <div class="conversation-header">
                        <div class="conversation-info">
                            <h4>${this.formatPhoneNumber(conversation.phone_number)}</h4>
                            <span class="conversation-status ${conversation.is_active ? 'active' : 'inactive'}">
                                ${conversation.is_active ? 'Ativa' : 'Inativa'}
                            </span>
                        </div>
                        <div class="conversation-actions">
                            <button class="btn btn-sm btn-secondary view-conversation" data-phone="${conversation.phone_number}">
                                <i class="fas fa-eye"></i> Ver
                            </button>
                            <button class="btn btn-sm btn-danger end-conversation" data-phone="${conversation.phone_number}">
                                <i class="fas fa-times"></i> Encerrar
                            </button>
                        </div>
                    </div>
                    <div class="conversation-details">
                        <div class="detail-item">
                            <i class="fas fa-play"></i>
                            <span>Iniciada: ${formatDate(conversation.started_at)}</span>
                        </div>
                        <div class="detail-item">
                            <i class="fas fa-clock"></i>
                            <span>Duração: ${duration}</span>
                        </div>
                        <div class="detail-item">
                            <i class="fas fa-message"></i>
                            <span>Última interação: ${lastInteraction}</span>
                        </div>
                        <div class="detail-item">
                            <i class="fas fa-sitemap"></i>
                            <span>Nó atual: ${conversation.current_node || 'root'}</span>
                        </div>
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html;
        this.setupConversationActions();
    }

    setupConversationActions() {
        // View conversation
        document.querySelectorAll('.view-conversation').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const phoneNumber = e.target.dataset.phone;
                this.viewConversation(phoneNumber);
            });
        });

        // End conversation
        document.querySelectorAll('.end-conversation').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const phoneNumber = e.target.dataset.phone;
                this.endConversation(phoneNumber);
            });
        });
    }

    async updateStats() {
        try {
            const stats = await apiService.getConversationStats();
            document.getElementById('totalConversations').textContent = stats.totalActive || 0;
            document.getElementById('averageResponseTime').textContent = stats.averageResponseTime || '0s';
            
            // Update sidebar counter
            document.getElementById('conversationCount').textContent = stats.totalActive || 0;
        } catch (error) {
            console.error('Erro ao atualizar estatísticas:', error);
        }
    }

    async endConversation(phoneNumber) {
        if (!confirm(`Tem certeza que deseja encerrar a conversa com ${this.formatPhoneNumber(phoneNumber)}?`)) {
            return;
        }

        try {
            await apiService.endConversation(phoneNumber);
            showToast('Conversa encerrada com sucesso', 'success');
            this.refresh();
        } catch (error) {
            showToast('Erro ao encerrar conversa', 'error');
        }
    }

    async endAllConversations() {
        if (!confirm('Tem certeza que deseja encerrar TODAS as conversas ativas?')) {
            return;
        }

        try {
            await apiService.endAllConversations();
            showToast('Todas as conversas foram encerradas', 'success');
            this.refresh();
        } catch (error) {
            showToast('Erro ao encerrar conversas', 'error');
        }
    }

    viewConversation(phoneNumber) {
        // This could open a modal with conversation details
        // For now, just show basic info
        const conversation = this.conversations.find(c => c.phone_number === phoneNumber);
        if (conversation) {
            const info = `
                Número: ${this.formatPhoneNumber(phoneNumber)}
                Status: ${conversation.is_active ? 'Ativa' : 'Inativa'}
                Iniciada: ${formatDate(conversation.started_at)}
                Última interação: ${formatDate(conversation.last_interaction)}
                Nó atual: ${conversation.current_node || 'root'}
            `;
            alert(info);
        }
    }

    refresh() {
        this.loadConversations();
    }

    startAutoRefresh() {
        // Refresh every 30 seconds
        this.refreshInterval = setInterval(() => {
            this.loadConversations();
        }, 30000);
    }

    stopAutoRefresh() {
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
            this.refreshInterval = null;
        }
    }

    calculateDuration(startDate) {
        const start = new Date(startDate);
        const now = new Date();
        const diff = now - start;
        
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        
        if (hours > 0) {
            return `${hours}h ${minutes}m`;
        }
        return `${minutes}m`;
    }

    calculateLastInteraction(lastDate) {
        const last = new Date(lastDate);
        const now = new Date();
        const diff = now - last;
        
        const minutes = Math.floor(diff / (1000 * 60));
        
        if (minutes < 1) {
            return 'Agora mesmo';
        } else if (minutes < 60) {
            return `${minutes}m atrás`;
        } else {
            const hours = Math.floor(minutes / 60);
            return `${hours}h atrás`;
        }
    }

    formatPhoneNumber(number) {
        // Format: +55 (47) 99999-9999
        if (number.length === 13) {
            return `+${number.substr(0, 2)} (${number.substr(2, 2)}) ${number.substr(4, 5)}-${number.substr(9)}`;
        }
        return number;
    }

    destroy() {
        this.stopAutoRefresh();
    }
}

// Initialize component and make it globally available
window.conversationsComponent = new ConversationsComponent();

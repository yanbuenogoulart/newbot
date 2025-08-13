class HistoryComponent {
    constructor() {
        this.messageHistory = [];
        this.currentPage = 1;
        this.totalPages = 1;
        this.itemsPerPage = 50;
        this.currentFilters = {
            phoneNumber: '',
            date: '',
            status: ''
        };
        this.init();
    }

    init() {
        this.loadHistory();
        this.loadStats();
        this.setupEventListeners();
    }

    setupEventListeners() {
        document.getElementById('refreshHistory').addEventListener('click', () => {
            this.refresh();
        });

        document.getElementById('searchNumber').addEventListener('input', debounce((e) => {
            this.currentFilters.phoneNumber = e.target.value;
            this.currentPage = 1;
            this.loadHistory();
        }, 500));

        // Add filter event listeners if you add more filters later
    }

    async loadHistory() {
        try {
            const params = {
                page: this.currentPage,
                limit: this.itemsPerPage,
                ...this.currentFilters
            };

            // Remove empty filters
            Object.keys(params).forEach(key => {
                if (!params[key]) delete params[key];
            });

            const response = await apiService.getMessageHistory(params);
            this.messageHistory = response.messages;
            this.totalPages = response.pagination.pages;
            
            this.renderHistory();
            this.renderPagination(response.pagination);
        } catch (error) {
            showToast('Erro ao carregar histórico', 'error');
        }
    }

    async loadStats() {
        try {
            const stats = await apiService.getHistoryStats();
            document.getElementById('totalSentNumbers').textContent = stats.totalSent || 0;
            document.getElementById('todaySentNumbers').textContent = stats.todaySent || 0;
        } catch (error) {
            console.error('Erro ao carregar estatísticas:', error);
        }
    }

    renderHistory() {
        const tbody = document.getElementById('historyTableBody');
        
        if (this.messageHistory.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="empty-state-row">
                        <div class="empty-state">
                            <i class="fas fa-history"></i>
                            <h3>Nenhum histórico encontrado</h3>
                            <p>O histórico de mensagens aparecerá aqui</p>
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        let html = '';
        this.messageHistory.forEach(message => {
            const statusClass = this.getStatusClass(message.status);
            const statusIcon = this.getStatusIcon(message.status);
            
            html += `
                <tr class="history-row">
                    <td>
                        <div class="phone-number">
                            ${this.formatPhoneNumber(message.phone_number)}
                            <button class="btn-icon copy-number" data-number="${message.phone_number}" title="Copiar número">
                                <i class="fas fa-copy"></i>
                            </button>
                        </div>
                    </td>
                    <td>
                        <div class="date-time">
                            <div class="date">${this.formatDate(message.sent_at)}</div>
                            <div class="time">${this.formatTime(message.sent_at)}</div>
                        </div>
                    </td>
                    <td>
                        <span class="status-badge status-${statusClass}">
                            <i class="${statusIcon}"></i>
                            ${message.status}
                        </span>
                    </td>
                    <td>
                        <div class="message-content">
                            <div class="message-text">${this.truncateMessage(message.message_content)}</div>
                            ${message.media_path ? '<i class="fas fa-paperclip" title="Contém mídia"></i>' : ''}
                        </div>
                    </td>
                    <td>
                        <div class="action-buttons">
                            <button class="btn btn-sm btn-secondary view-message" data-message-id="${message.id}" title="Ver mensagem completa">
                                <i class="fas fa-eye"></i>
                            </button>
                            <button class="btn btn-sm btn-info resend-message" data-number="${message.phone_number}" data-message="${message.message_content}" title="Reenviar">
                                <i class="fas fa-redo"></i>
                            </button>
                            ${message.media_path ? `<button class="btn btn-sm btn-success download-media" data-media="${message.media_path}" title="Download mídia"><i class="fas fa-download"></i></button>` : ''}
                        </div>
                    </td>
                </tr>
            `;
        });
        
        tbody.innerHTML = html;
        this.setupHistoryActions();
    }

    renderPagination(pagination) {
        const container = document.getElementById('historyPagination');
        
        if (pagination.pages <= 1) {
            container.innerHTML = '';
            return;
        }

        let html = '<div class="pagination-controls">';
        
        // Previous button
        html += `
            <button class="btn btn-secondary pagination-btn" 
                    data-page="${pagination.page - 1}" 
                    ${pagination.page <= 1 ? 'disabled' : ''}>
                <i class="fas fa-chevron-left"></i> Anterior
            </button>
        `;
        
        // Page numbers
        const startPage = Math.max(1, pagination.page - 2);
        const endPage = Math.min(pagination.pages, pagination.page + 2);
        
        if (startPage > 1) {
            html += `<button class="btn btn-secondary pagination-btn" data-page="1">1</button>`;
            if (startPage > 2) {
                html += `<span class="pagination-dots">...</span>`;
            }
        }
        
        for (let i = startPage; i <= endPage; i++) {
            html += `
                <button class="btn pagination-btn ${i === pagination.page ? 'btn-primary' : 'btn-secondary'}" 
                        data-page="${i}">
                    ${i}
                </button>
            `;
        }
        
        if (endPage < pagination.pages) {
            if (endPage < pagination.pages - 1) {
                html += `<span class="pagination-dots">...</span>`;
            }
            html += `<button class="btn btn-secondary pagination-btn" data-page="${pagination.pages}">${pagination.pages}</button>`;
        }
        
        // Next button
        html += `
            <button class="btn btn-secondary pagination-btn" 
                    data-page="${pagination.page + 1}" 
                    ${pagination.page >= pagination.pages ? 'disabled' : ''}>
                Próxima <i class="fas fa-chevron-right"></i>
            </button>
        `;
        
        html += '</div>';
        
        // Page info
        html += `
            <div class="pagination-info">
                Mostrando ${((pagination.page - 1) * pagination.limit) + 1} - ${Math.min(pagination.page * pagination.limit, pagination.total)} de ${pagination.total} registros
            </div>
        `;
        
        container.innerHTML = html;
        this.setupPaginationActions();
    }

    setupHistoryActions() {
        // Copy number
        document.querySelectorAll('.copy-number').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const number = e.target.dataset.number;
                copyToClipboard(this.formatPhoneNumber(number));
            });
        });

        // View message
        document.querySelectorAll('.view-message').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const messageId = e.target.dataset.messageId;
                this.viewMessage(messageId);
            });
        });

        // Resend message
        document.querySelectorAll('.resend-message').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const number = e.target.dataset.number;
                const message = e.target.dataset.message;
                this.resendMessage(number, message);
            });
        });

        // Download media
        document.querySelectorAll('.download-media').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const mediaPath = e.target.dataset.media;
                this.downloadMedia(mediaPath);
            });
        });
    }

    setupPaginationActions() {
        document.querySelectorAll('.pagination-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                if (btn.disabled) return;
                
                const page = parseInt(e.target.dataset.page);
                if (page && page !== this.currentPage) {
                    this.currentPage = page;
                    this.loadHistory();
                }
            });
        });
    }

    viewMessage(messageId) {
        const message = this.messageHistory.find(m => m.id == messageId);
        if (message) {
            const modal = this.createMessageModal(message);
            document.body.appendChild(modal);
            modal.classList.add('active');
        }
    }

    createMessageModal(message) {
        const modal = document.createElement('div');
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Detalhes da Mensagem</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="message-details">
                        <div class="detail-row">
                            <strong>Número:</strong> ${this.formatPhoneNumber(message.phone_number)}
                        </div>
                        <div class="detail-row">
                            <strong>Data/Hora:</strong> ${formatDate(message.sent_at)}
                        </div>
                        <div class="detail-row">
                            <strong>Status:</strong> 
                            <span class="status-badge status-${this.getStatusClass(message.status)}">
                                ${message.status}
                            </span>
                        </div>
                        <div class="detail-row">
                            <strong>Mensagem:</strong>
                            <div class="message-full-text">${sanitizeHTML(message.message_content)}</div>
                        </div>
                        ${message.media_path ? `
                            <div class="detail-row">
                                <strong>Mídia:</strong> 
                                <button class="btn btn-secondary" onclick="window.open('${message.media_path}', '_blank')">
                                    <i class="fas fa-external-link-alt"></i> Abrir mídia
                                </button>
                            </div>
                        ` : ''}
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary modal-close-btn">Fechar</button>
                </div>
            </div>
        `;

        // Add close events
        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });
        
        modal.querySelector('.modal-close-btn').addEventListener('click', () => {
            modal.remove();
        });

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });

        return modal;
    }

    async resendMessage(number, message) {
        if (confirm(`Reenviar mensagem para ${this.formatPhoneNumber(number)}?`)) {
            try {
                await apiService.sendMessage(number, message);
                showToast('Mensagem reenviada com sucesso', 'success');
            } catch (error) {
                showToast('Erro ao reenviar mensagem', 'error');
            }
        }
    }

    downloadMedia(mediaPath) {
        window.open(mediaPath, '_blank');
    }

    getStatusClass(status) {
        const classes = {
            sent: 'success',
            delivered: 'success',
            read: 'success',
            failed: 'error',
            pending: 'warning'
        };
        return classes[status] || 'secondary';
    }

    getStatusIcon(status) {
        const icons = {
            sent: 'fas fa-check',
            delivered: 'fas fa-check-double',
            read: 'fas fa-eye',
            failed: 'fas fa-times',
            pending: 'fas fa-clock'
        };
        return icons[status] || 'fas fa-question';
    }

    formatPhoneNumber(number) {
        if (number.length >= 10) {
            return number.replace(/(\d{2})(\d{2})(\d{4,5})(\d{4})/, '+$1 ($2) $3-$4');
        }
        return number;
    }

    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('pt-BR');
    }

    formatTime(dateString) {
        return new Date(dateString).toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    truncateMessage(message, maxLength = 100) {
        if (message.length <= maxLength) return sanitizeHTML(message);
        return sanitizeHTML(message.substring(0, maxLength)) + '...';
    }

    refresh() {
        this.currentPage = 1;
        this.loadHistory();
        this.loadStats();
    }
}

// Initialize component
const historyComponent = new HistoryComponent();

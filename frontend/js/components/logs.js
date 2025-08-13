class LogsComponent {
    constructor() {
        this.logs = [];
        this.filteredLogs = [];
        this.currentFilters = {
            level: 'all',
            date: null
        };
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadLogs();
    }

    setupEventListeners() {
        document.getElementById('clearLogs').addEventListener('click', () => {
            this.clearLogs();
        });

        document.getElementById('exportLogs').addEventListener('click', () => {
            this.exportLogs();
        });

        document.getElementById('logLevel').addEventListener('change', (e) => {
            this.currentFilters.level = e.target.value;
            this.applyFilters();
        });

        document.getElementById('logDate').addEventListener('change', (e) => {
            this.currentFilters.date = e.target.value;
            this.applyFilters();
        });
    }

    loadLogs() {
        // For now, we'll start with empty logs
        // In a real implementation, you might load from localStorage or an API
        this.logs = this.getStoredLogs();
        this.applyFilters();
    }

    getStoredLogs() {
        try {
            return JSON.parse(localStorage.getItem('whatsapp_logs') || '[]');
        } catch {
            return [];
        }
    }

    saveLogsToStorage() {
        try {
            // Keep only last 1000 logs
            const logsToSave = this.logs.slice(-1000);
            localStorage.setItem('whatsapp_logs', JSON.stringify(logsToSave));
        } catch (error) {
            console.error('Erro ao salvar logs:', error);
        }
    }

    addLog(level, message, data = null) {
        const logEntry = {
            id: generateId(),
            timestamp: new Date().toISOString(),
            level: level,
            message: message,
            data: data
        };

        this.logs.push(logEntry);
        this.saveLogsToStorage();
        this.applyFilters();

        // Auto-scroll to bottom if user is viewing logs
        const logsList = document.getElementById('logsList');
        if (logsList && logsList.scrollTop >= logsList.scrollHeight - logsList.clientHeight - 100) {
            setTimeout(() => {
                logsList.scrollTop = logsList.scrollHeight;
            }, 100);
        }
    }

    applyFilters() {
        this.filteredLogs = this.logs.filter(log => {
            // Level filter
            if (this.currentFilters.level !== 'all' && log.level !== this.currentFilters.level) {
                return false;
            }

            // Date filter
            if (this.currentFilters.date) {
                const logDate = new Date(log.timestamp).toISOString().split('T')[0];
                if (logDate !== this.currentFilters.date) {
                    return false;
                }
            }

            return true;
        });

        this.renderLogs();
    }

    renderLogs() {
        const container = document.getElementById('logsList');
        
        if (this.filteredLogs.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-list-alt"></i>
                    <h3>Nenhum log encontrado</h3>
                    <p>Os logs de atividade aparecerão aqui</p>
                </div>
            `;
            return;
        }

        let html = '<div class="logs-list-container">';
        
        // Reverse to show newest first
        this.filteredLogs.slice().reverse().forEach(log => {
            const icon = this.getLogIcon(log.level);
            const time = formatTime(log.timestamp);
            const date = formatDate(log.timestamp);
            
            html += `
                <div class="log-entry log-${log.level}" data-log-id="${log.id}">
                    <div class="log-header">
                        <div class="log-info">
                            <i class="${icon}"></i>
                            <span class="log-level">${log.level.toUpperCase()}</span>
                            <span class="log-time" title="${date}">${time}</span>
                        </div>
                        <button class="btn-icon copy-log" data-log-id="${log.id}" title="Copiar log">
                            <i class="fas fa-copy"></i>
                        </button>
                    </div>
                    <div class="log-message">${sanitizeHTML(log.message)}</div>
                    ${log.data ? `<div class="log-data">${this.formatLogData(log.data)}</div>` : ''}
                </div>
            `;
        });
        
        html += '</div>';
        container.innerHTML = html;
        
        this.setupLogActions();
    }

    setupLogActions() {
        document.querySelectorAll('.copy-log').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const logId = e.target.dataset.logId;
                this.copyLog(logId);
            });
        });
    }

    getLogIcon(level) {
        const icons = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        };
        return icons[level] || icons.info;
    }

    formatLogData(data) {
        if (typeof data === 'object') {
            return `<pre>${JSON.stringify(data, null, 2)}</pre>`;
        }
        return sanitizeHTML(data.toString());
    }

    copyLog(logId) {
        const log = this.logs.find(l => l.id === logId);
        if (log) {
            const text = `[${formatDate(log.timestamp)}] ${log.level.toUpperCase()}: ${log.message}`;
            copyToClipboard(text);
        }
    }

    clearLogs() {
        if (confirm('Tem certeza que deseja limpar todos os logs?')) {
            this.logs = [];
            this.saveLogsToStorage();
            this.applyFilters();
            showToast('Logs limpos com sucesso', 'success');
        }
    }

    exportLogs() {
        if (this.filteredLogs.length === 0) {
            showToast('Nenhum log para exportar', 'warning');
            return;
        }

        const exportData = {
            exported_at: new Date().toISOString(),
            filters: this.currentFilters,
            logs: this.filteredLogs
        };

        const filename = `logs_whatsapp_${new Date().toISOString().split('T')[0]}.json`;
        downloadJSON(exportData, filename);
        showToast('Logs exportados com sucesso', 'success');
    }

    // Public methods for adding logs from other components
    logInfo(message, data = null) {
        this.addLog('info', message, data);
    }

    logSuccess(message, data = null) {
        this.addLog('success', message, data);
    }

    logWarning(message, data = null) {
        this.addLog('warning', message, data);
    }

    logError(message, data = null) {
        this.addLog('error', message, data);
    }
}

// Initialize component and make it globally available
window.logsComponent = new LogsComponent();

// Global function to add log entries
function addLogEntry(entry) {
    if (window.logsComponent) {
        window.logsComponent.addLog(entry.level, entry.message, entry.data);
    }
}

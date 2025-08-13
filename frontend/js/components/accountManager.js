class AccountManagerComponent {
    constructor() {
        this.accounts = [];
        this.selectedAccounts = new Set();
        this.init();
    }

    init() {
        console.log('AccountManagerComponent inicializado');
        this.setupEventListeners();
        this.loadAccounts();
    }

    setupEventListeners() {
        console.log('Configurando event listeners do AccountManager');
        
        // Adicionar nova conta - evento principal
        document.addEventListener('click', (e) => {
            if (e.target.id === 'addAccount' || e.target.closest('#addAccount')) {
                console.log('Botão Nova Conta clicado');
                this.showAddAccountModal();
            }
            
            if (e.target.id === 'addFirstAccount' || e.target.closest('#addFirstAccount')) {
                console.log('Botão Adicionar Primeira Conta clicado');
                this.showAddAccountModal();
            }
            
            if (e.target.id === 'refreshAccounts' || e.target.closest('#refreshAccounts')) {
                console.log('Botão Atualizar clicado');
                this.loadAccounts();
            }
        });

        // Atualizar lista de contas
        const refreshBtn = document.getElementById('refreshAccounts');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                console.log('Refresh accounts clicked');
                this.loadAccounts();
            });
        }
    }

    async loadAccounts() {
        try {
            console.log('Carregando contas...');
            showLoading('Carregando contas...');
            
            const accounts = await apiService.getAccounts();
            console.log('Contas carregadas:', accounts);
            
            this.accounts = accounts;
            this.renderAccounts();
            this.updateStats();
            hideLoading();
        } catch (error) {
            console.error('Erro ao carregar contas:', error);
            showToast('Erro ao carregar contas: ' + error.message, 'error');
            hideLoading();
        }
    }

    renderAccounts() {
        const container = document.getElementById('accountsList');
        if (!container) {
            console.error('Container accountsList não encontrado!');
            return;
        }

        console.log('Renderizando contas:', this.accounts);

        if (this.accounts.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-user-plus"></i>
                    <h3>Nenhuma conta configurada</h3>
                    <p>Adicione contas do WhatsApp para começar</p>
                    <button class="btn btn-primary" id="addFirstAccount">
                        <i class="fas fa-plus"></i> Adicionar Primeira Conta
                    </button>
                </div>
            `;
            return;
        }

        let html = '<div class="accounts-grid">';
        
        this.accounts.forEach(account => {
            const statusIcon = this.getStatusIcon(account.status);
            const statusClass = this.getStatusClass(account.status);
            
            html += `
                <div class="account-card ${statusClass}" data-account-id="${account.id}">
                    <div class="account-header">
                        <div class="account-info">
                            <h4>${account.name}</h4>
                            <span class="account-id">${account.id}</span>
                        </div>
                        <div class="account-actions">
                            <button class="btn-icon view-qr" data-account-id="${account.id}" ${!account.qrCode ? 'disabled' : ''}>
                                <i class="fas fa-qrcode"></i>
                            </button>
                            <button class="btn-icon remove-account" data-account-id="${account.id}">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                    
                    <div class="account-status">
                        <i class="${statusIcon}"></i>
                        <span>${this.getStatusText(account.status)}</span>
                    </div>
                    
                    <div class="account-selection">
                        <label class="checkbox-container">
                            <input type="checkbox" class="account-checkbox" 
                                   data-account-id="${account.id}" 
                                   ${account.status === 'ready' ? '' : 'disabled'}
                                   ${this.selectedAccounts.has(account.id) ? 'checked' : ''}>
                            <span class="checkmark"></span>
                            Usar para disparos
                        </label>
                    </div>
                    
                    <div class="account-meta">
                        <small>Criada: ${new Date(account.createdAt).toLocaleDateString('pt-BR')}</small>
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
        container.innerHTML = html;
        
        this.setupAccountActions();
    }

    updateStats() {
        const totalElement = document.getElementById('totalAccounts');
        const connectedElement = document.getElementById('connectedAccounts');
        
        if (totalElement) {
            totalElement.textContent = this.accounts.length;
        }
        
        if (connectedElement) {
            const connected = this.accounts.filter(acc => acc.status === 'ready').length;
            connectedElement.textContent = connected;
        }
    }

    setupAccountActions() {
        // Event delegation para ações das contas
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('view-qr') || e.target.closest('.view-qr')) {
                const btn = e.target.closest('.view-qr');
                const accountId = btn.dataset.accountId;
                this.showQRModal(accountId);
            }
            
            if (e.target.classList.contains('remove-account') || e.target.closest('.remove-account')) {
                const btn = e.target.closest('.remove-account');
                const accountId = btn.dataset.accountId;
                this.removeAccount(accountId);
            }
        });

        // Checkboxes para seleção de contas
        document.querySelectorAll('.account-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                const accountId = e.target.dataset.accountId;
                if (e.target.checked) {
                    this.selectedAccounts.add(accountId);
                } else {
                    this.selectedAccounts.delete(accountId);
                }
                this.updateSelectedAccountsDisplay();
            });
        });
    }

    showAddAccountModal() {
        console.log('Abrindo modal de adicionar conta');
        
        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Adicionar Nova Conta</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label for="newAccountId">ID da Conta</label>
                        <input type="text" id="newAccountId" placeholder="ex: conta1, whatsapp_vendas">
                        <small>Use apenas letras, números, _ e -</small>
                    </div>
                    <div class="form-group">
                        <label for="newAccountName">Nome da Conta</label>
                        <input type="text" id="newAccountName" placeholder="ex: WhatsApp Vendas">
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary cancel-add">Cancelar</button>
                    <button class="btn btn-primary confirm-add">Criar Conta</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Event listeners do modal
        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });

        modal.querySelector('.cancel-add').addEventListener('click', () => {
            modal.remove();
        });

        modal.querySelector('.confirm-add').addEventListener('click', async () => {
            const accountId = modal.querySelector('#newAccountId').value.trim();
            const accountName = modal.querySelector('#newAccountName').value.trim();

            if (!accountId || !accountName) {
                showToast('Todos os campos são obrigatórios', 'error');
                return;
            }

            // Validar ID
            const idRegex = /^[a-zA-Z0-9_-]+$/;
            if (!idRegex.test(accountId)) {
                showToast('ID inválido. Use apenas letras, números, _ e -', 'error');
                return;
            }

            await this.createAccount(accountId, accountName);
            modal.remove();
        });

        // Fechar modal clicando fora
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.remove();
            }
        });
    }

    async createAccount(accountId, accountName) {
        try {
            console.log('Criando conta:', accountId, accountName);
            showLoading('Criando conta...');
            
            const result = await apiService.createAccount(accountId, accountName);
            console.log('Conta criada:', result);

            showToast('Conta criada! Aguarde o QR Code aparecer.', 'success');
            this.loadAccounts();
            hideLoading();
        } catch (error) {
            console.error('Erro ao criar conta:', error);
            showToast('Erro ao criar conta: ' + error.message, 'error');
            hideLoading();
        }
    }

    async removeAccount(accountId) {
        const account = this.accounts.find(acc => acc.id === accountId);
        if (!confirm(`Tem certeza que deseja remover a conta "${account?.name || accountId}"?`)) {
            return;
        }

        try {
            showLoading('Removendo conta...');
            
            await apiService.deleteAccount(accountId);
            showToast('Conta removida com sucesso', 'success');
            this.selectedAccounts.delete(accountId);
            this.loadAccounts();
            hideLoading();
        } catch (error) {
            console.error('Erro ao remover conta:', error);
            showToast('Erro ao remover conta: ' + error.message, 'error');
            hideLoading();
        }
    }

    showQRModal(accountId) {
        const account = this.accounts.find(acc => acc.id === accountId);
        if (!account || !account.qrCode) {
            showToast('QR Code não disponível para esta conta', 'warning');
            return;
        }

        const modal = document.createElement('div');
        modal.className = 'modal active';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>QR Code - ${account.name}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="qr-container">
                        <img src="${account.qrCode}" alt="QR Code" class="qr-image-large">
                        <p class="qr-instructions">
                            1. Abra o WhatsApp no seu celular<br>
                            2. Toque em Menu ou Configurações e selecione WhatsApp Web<br>
                            3. Aponte seu celular para esta tela para capturar o código
                        </p>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        modal.querySelector('.modal-close').addEventListener('click', () => {
            modal.remove();
        });
    }

    updateSelectedAccountsDisplay() {
        const count = this.selectedAccounts.size;
        const display = document.getElementById('selectedAccountsCount');
        if (display) {
            display.textContent = count;
        }
    }

    getStatusIcon(status) {
        const icons = {
            connecting: 'fas fa-spinner fa-spin',
            qr_code: 'fas fa-qrcode',
            authenticated: 'fas fa-check',
            ready: 'fas fa-check-circle',
            disconnected: 'fas fa-times-circle',
            auth_failure: 'fas fa-exclamation-triangle'
        };
        return icons[status] || 'fas fa-question-circle';
    }

    getStatusClass(status) {
        const classes = {
            connecting: 'status-connecting',
            qr_code: 'status-qr',
            authenticated: 'status-authenticated',
            ready: 'status-ready',
            disconnected: 'status-disconnected',
            auth_failure: 'status-error'
        };
        return classes[status] || 'status-unknown';
    }

    getStatusText(status) {
        const texts = {
            connecting: 'Conectando...',
            qr_code: 'Aguardando QR Code',
            authenticated: 'Autenticado',
            ready: 'Conectado',
            disconnected: 'Desconectado',
            auth_failure: 'Erro na Autenticação'
        };
        return texts[status] || 'Status Desconhecido';
    }

    getSelectedAccounts() {
        return Array.from(this.selectedAccounts);
    }

    hasSelectedAccounts() {
        return this.selectedAccounts.size > 0;
    }
}

// Initialize component when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('Inicializando AccountManagerComponent');
    window.accountManagerComponent = new AccountManagerComponent();
});

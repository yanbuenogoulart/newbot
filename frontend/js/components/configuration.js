class ConfigurationComponent {
    constructor() {
        this.currentConfig = {};
        this.init();
    }

    init() {
        this.loadConfiguration();
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Save configuration
        document.getElementById('saveConfig').addEventListener('click', () => {
            this.saveConfiguration();
        });

        // Format numbers
        document.getElementById('formatNumbers').addEventListener('click', () => {
            this.formatNumbers();
        });

        // Validate numbers
        document.getElementById('validateNumbers').addEventListener('click', () => {
            this.validateNumbers();
        });

        // Send batch
        document.getElementById('sendBatch').addEventListener('click', () => {
            this.sendBatchMessages();
        });

        // Number list change
        document.getElementById('numberList').addEventListener('input', debounce(() => {
            this.updateNumberStats();
        }, 500));

        // Auto response toggle
        document.getElementById('autoResponseActive').addEventListener('change', (e) => {
            this.toggleAutoResponse(e.target.checked);
        });

        // Stop auto response
        document.getElementById('stopAutoResponse').addEventListener('click', () => {
            this.stopAutoResponse();
        });
    }

    async loadConfiguration() {
        try {
            const config = await apiService.getConfiguration();
            this.currentConfig = config;
            this.populateForm(config);
        } catch (error) {
            showToast('Erro ao carregar configuração', 'error');
        }
    }

    populateForm(config) {
        document.getElementById('countryCode').value = config.country_code || '55';
        document.getElementById('batchSize').value = config.batch_size || 10;
        document.getElementById('batchInterval').value = config.batch_interval || 5;
        document.getElementById('messageInterval').value = config.message_interval || 3;
        document.getElementById('ignoreDuplicates').checked = config.ignore_duplicates || false;
        document.getElementById('autoResponseActive').checked = config.auto_response_active || false;
    }

    async saveConfiguration() {
        try {
            const config = {
                country_code: document.getElementById('countryCode').value,
                batch_size: parseInt(document.getElementById('batchSize').value),
                batch_interval: parseInt(document.getElementById('batchInterval').value),
                message_interval: parseInt(document.getElementById('messageInterval').value),
                ignore_duplicates: document.getElementById('ignoreDuplicates').checked,
                auto_response_active: document.getElementById('autoResponseActive').checked
            };

            // Validate configuration
            if (!this.validateConfiguration(config)) {
                return;
            }

            await apiService.updateConfiguration(config);
            this.currentConfig = config;
            showToast('Configuração salva com sucesso!', 'success');
        } catch (error) {
            showToast('Erro ao salvar configuração', 'error');
        }
    }

    validateConfiguration(config) {
        if (!config.country_code || config.country_code.length < 1) {
            showToast('Código do país é obrigatório', 'error');
            return false;
        }

        if (config.batch_size < 1 || config.batch_size > 100) {
            showToast('Tamanho do lote deve ser entre 1 e 100', 'error');
            return false;
        }

        if (config.batch_interval < 1) {
            showToast('Intervalo do lote deve ser maior que 0', 'error');
            return false;
        }

        if (config.message_interval < 1) {
            showToast('Intervalo da mensagem deve ser maior que 0', 'error');
            return false;
        }

        return true;
    }

    formatNumbers() {
        const numberList = document.getElementById('numberList');
        const countryCode = document.getElementById('countryCode').value;

        const results = validateAndFormatNumbers(numberList.value, countryCode);
        numberList.value = results.formatted.join('\n');

        this.updateNumberStats();
        showToast(`${results.formatted.length} números formatados`, 'success');
    }

    validateNumbers() {
        const numberList = document.getElementById('numberList');
        const countryCode = document.getElementById('countryCode').value;

        const results = validateAndFormatNumbers(numberList.value, countryCode);

        if (results.invalid.length > 0) {
            showToast(`${results.invalid.length} números inválidos encontrados`, 'warning');
        } else {
            showToast('Todos os números são válidos!', 'success');
        }

        this.updateNumberStats();
    }

    updateNumberStats() {
        const numberList = document.getElementById('numberList');
        const countryCode = document.getElementById('countryCode').value;

        const results = validateAndFormatNumbers(numberList.value, countryCode);

        document.getElementById('totalNumbers').textContent = results.valid.length + results.invalid.length;
        document.getElementById('validNumbers').textContent = results.valid.length;
        document.getElementById('invalidNumbers').textContent = results.invalid.length;
    }

    async sendBatchMessages() {
        try {
            const numberList = document.getElementById('numberList').value;
            const message = document.getElementById('messageContent').value;
            const mediaFile = document.getElementById('messageMedia').files[0];

            if (!numberList.trim()) {
                showToast('Lista de números é obrigatória', 'error');
                return;
            }

            if (!message.trim()) {
                showToast('Mensagem é obrigatória', 'error');
                return;
            }

            const countryCode = document.getElementById('countryCode').value;
            const results = validateAndFormatNumbers(numberList, countryCode);

            if (results.valid.length === 0) {
                showToast('Nenhum número válido encontrado', 'error');
                return;
            }

            const response = await apiService.sendBatchMessages(results.valid, message, mediaFile);
            showToast(`Envio iniciado para ${results.valid.length} números`, 'success');

            // Clear form
            document.getElementById('messageContent').value = '';
            document.getElementById('messageMedia').value = '';

        } catch (error) {
            showToast('Erro ao enviar mensagens', 'error');
        }
    }

    async toggleAutoResponse(active) {
        try {
            const config = { ...this.currentConfig, auto_response_active: active };
            await apiService.updateConfiguration(config);
            this.currentConfig = config;

            const status = active ? 'ativada' : 'desativada';
            showToast(`Resposta automática ${status}`, 'info');
        } catch (error) {
            showToast('Erro ao alterar resposta automática', 'error');
            // Revert checkbox
            document.getElementById('autoResponseActive').checked = !active;
        }
    }
    // Adicionar no método sendBatchMessages
    async sendBatchMessages() {
        try {
            const numberList = document.getElementById('numberList').value;
            const message = document.getElementById('messageContent').value;
            const mediaFile = document.getElementById('messageMedia').files[0];

            // Verificar contas selecionadas
            if (!window.accountManagerComponent.hasSelectedAccounts()) {
                showToast('Selecione pelo menos uma conta para envio', 'error');
                return;
            }

            const selectedAccounts = window.accountManagerComponent.getSelectedAccounts();

            if (!numberList.trim()) {
                showToast('Lista de números é obrigatória', 'error');
                return;
            }

            if (!message.trim()) {
                showToast('Mensagem é obrigatória', 'error');
                return;
            }

            const countryCode = document.getElementById('countryCode').value;
            const results = validateAndFormatNumbers(numberList, countryCode);

            if (results.valid.length === 0) {
                showToast('Nenhum número válido encontrado', 'error');
                return;
            }

            // Criar FormData
            const formData = new FormData();
            formData.append('numbers', JSON.stringify(results.valid));
            formData.append('message', message);
            formData.append('accountIds', JSON.stringify(selectedAccounts));
            if (mediaFile) {
                formData.append('media', mediaFile);
            }

            const response = await fetch('http://localhost:5000/api/messages/batch', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || 'Erro ao enviar mensagens');
            }

            showToast(`Envio iniciado para ${results.valid.length} números usando ${selectedAccounts.length} conta(s)`, 'success');

            // Clear form
            document.getElementById('messageContent').value = '';
            document.getElementById('messageMedia').value = '';

        } catch (error) {
            showToast('Erro ao enviar mensagens: ' + error.message, 'error');
        }
    }

    async stopAutoResponse() {
        try {
            await this.toggleAutoResponse(false);
            document.getElementById('autoResponseActive').checked = false;
        } catch (error) {
            showToast('Erro ao parar resposta automática', 'error');
        }
    }
}

// Initialize component
const configurationComponent = new ConfigurationComponent();

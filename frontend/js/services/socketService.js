class SocketService {
    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.reconnectAttempts = 0;
        this.maxReconnectAttempts = 5;
    }

    connect() {
        this.socket = io('http://localhost:5000');
        this.setupEventHandlers();
    }

    setupEventHandlers() {
        this.socket.on('connect', () => {
            console.log('Socket conectado');
            this.isConnected = true;
            this.reconnectAttempts = 0;
            this.updateConnectionStatus('connected');
        });

        this.socket.on('disconnect', () => {
            console.log('Socket desconectado');
            this.isConnected = false;
            this.updateConnectionStatus('disconnected');
            this.attemptReconnect();
        });

        // WhatsApp events
        this.socket.on('qr', (qrCode) => {
            this.showQRCode(qrCode);
        });

        this.socket.on('ready', (data) => {
            this.updateConnectionStatus('connected');
            this.hideQRCode();
            showToast('WhatsApp conectado com sucesso!', 'success');
        });

        this.socket.on('authenticated', () => {
            showToast('WhatsApp autenticado!', 'success');
        });

        this.socket.on('auth_failure', (msg) => {
            showToast(`Falha na autenticação: ${msg}`, 'error');
        });

        this.socket.on('disconnected', (reason) => {
            this.updateConnectionStatus('disconnected');
            showToast(`WhatsApp desconectado: ${reason}`, 'warning');
        });

        // Message events
        this.socket.on('message_sent', (data) => {
            this.handleMessageSent(data);
        });

        this.socket.on('batch_complete', (data) => {
            showToast(`Lote ${data.batchNumber} enviado!`, 'info');
        });

        this.socket.on('message_processed', (data) => {
            this.handleMessageProcessed(data);
        });

        // Conversation events
        this.socket.on('conversation_ended', (data) => {
            this.handleConversationEnded(data);
        });

        this.socket.on('all_conversations_ended', (data) => {
            showToast(`${data.count} conversas encerradas`, 'info');
            this.refreshConversations();
        });
    }

    updateConnectionStatus(status) {
        const indicator = document.getElementById('statusIndicator');
        const text = document.getElementById('statusText');
        
        if (status === 'connected') {
            indicator.classList.add('connected');
            text.textContent = 'Conectado';
        } else {
            indicator.classList.remove('connected');
            text.textContent = 'Desconectado';
        }
    }

    showQRCode(qrCode) {
        const qrContainer = document.getElementById('qrContainer');
        qrContainer.innerHTML = `<img src="${qrCode}" alt="QR Code" class="qr-image">`;
        
        const modal = document.getElementById('qrModal');
        modal.classList.add('active');
    }

    hideQRCode() {
        const modal = document.getElementById('qrModal');
        modal.classList.remove('active');
    }

    handleMessageSent(data) {
        const logEntry = {
            timestamp: new Date().toISOString(),
            level: data.status === 'sent' ? 'success' : 'error',
            message: `Mensagem ${data.status} para ${data.number}`
        };
        
        addLogEntry(logEntry);
    }

    handleMessageProcessed(data) {
        showToast(`Resposta automática enviada para ${data.phoneNumber}`, 'info');
        this.refreshConversations();
    }

    handleConversationEnded(data) {
        showToast(`Conversa com ${data.phoneNumber} encerrada`, 'info');
        this.refreshConversations();
    }

    refreshConversations() {
        // Trigger refresh of conversations component
        if (window.conversationsComponent) {
            window.conversationsComponent.refresh();
        }
    }

    attemptReconnect() {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
            this.reconnectAttempts++;
            setTimeout(() => {
                console.log(`Tentativa de reconexão ${this.reconnectAttempts}`);
                this.socket.connect();
            }, 2000 * this.reconnectAttempts);
        } else {
            showToast('Falha ao reconectar. Recarregue a página.', 'error');
        }
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
        }
    }
}

// Global instance
const socketService = new SocketService();

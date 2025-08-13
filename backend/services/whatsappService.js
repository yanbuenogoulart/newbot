const { Client, MessageMedia, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const logger = require('../utils/logger');
const messageService = require('./messageService');

class WhatsAppMultiService {
    constructor() {
        this.clients = new Map(); // Map de clientId -> client instance
        this.qrCodes = new Map(); // Map de clientId -> qr code
        this.clientStatus = new Map(); // Map de clientId -> status
        this.io = null;
    }

    initialize(io) {
        this.io = io;
        logger.info('WhatsApp Multi Service inicializado');
    }

    async createSession(accountId, accountName) {
        if (this.clients.has(accountId)) {
            throw new Error('Sessão já existe para este ID');
        }

        logger.info(`Criando nova sessão: ${accountId} - ${accountName}`);

        const client = new Client({
            authStrategy: new LocalAuth({
                clientId: accountId,
                dataPath: './sessions'
            }),
            puppeteer: {
                headless: true,
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-accelerated-2d-canvas',
                    '--no-first-run',
                    '--no-zygote',
                    '--disable-gpu'
                ]
            },
            webVersionCache: {
                type: 'remote',
                remotePath: 'https://raw.githubusercontent.com/wppconnect-team/wa-version/main/html/2.2410.1.html'
            }
        });

        this.clients.set(accountId, client);
        this.clientStatus.set(accountId, {
            id: accountId,
            name: accountName,
            status: 'connecting',
            isReady: false,
            createdAt: new Date().toISOString()
        });

        this.setupClientEvents(client, accountId);
        await client.initialize();

        return {
            accountId,
            status: 'initialized',
            message: 'Sessão criada. Aguarde o QR Code.'
        };
    }

    setupClientEvents(client, accountId) {
        client.on('qr', async (qr) => {
            logger.info(`QR Code gerado para ${accountId}`);
            try {
                const qrCodeData = await qrcode.toDataURL(qr);
                this.qrCodes.set(accountId, qrCodeData);
                
                // Atualizar status
                this.clientStatus.set(accountId, {
                    ...this.clientStatus.get(accountId),
                    status: 'qr_code',
                    qrCode: qrCodeData
                });

                if (this.io) {
                    this.io.emit('qr_code', { accountId, qrCode: qrCodeData });
                }
            } catch (err) {
                logger.error(`Erro ao gerar QR code para ${accountId}:`, err);
            }
        });

        client.on('ready', () => {
            logger.info(`WhatsApp conectado para ${accountId}`);
            
            this.clientStatus.set(accountId, {
                ...this.clientStatus.get(accountId),
                status: 'ready',
                isReady: true
            });

            this.qrCodes.delete(accountId); // Remove QR code após conectar

            if (this.io) {
                this.io.emit('client_ready', { accountId, status: 'ready' });
            }
        });

        client.on('authenticated', () => {
            logger.info(`WhatsApp autenticado para ${accountId}`);
            
            this.clientStatus.set(accountId, {
                ...this.clientStatus.get(accountId),
                status: 'authenticated'
            });

            if (this.io) {
                this.io.emit('client_authenticated', { accountId });
            }
        });

        client.on('auth_failure', (msg) => {
            logger.error(`Falha na autenticação para ${accountId}:`, msg);
            
            this.clientStatus.set(accountId, {
                ...this.clientStatus.get(accountId),
                status: 'auth_failure',
                error: msg
            });

            if (this.io) {
                this.io.emit('auth_failure', { accountId, error: msg });
            }
        });

        client.on('disconnected', (reason) => {
            logger.warn(`WhatsApp desconectado para ${accountId}:`, reason);
            
            this.clientStatus.set(accountId, {
                ...this.clientStatus.get(accountId),
                status: 'disconnected',
                isReady: false
            });

            if (this.io) {
                this.io.emit('client_disconnected', { accountId, reason });
            }
        });

        client.on('message_create', async (message) => {
            if (!message.fromMe) {
                await messageService.handleIncomingMessage(message, client, this.io, accountId);
            }
        });
    }

    async destroySession(accountId) {
        const client = this.clients.get(accountId);
        if (!client) {
            throw new Error('Sessão não encontrada');
        }

        try {
            await client.destroy();
            this.clients.delete(accountId);
            this.clientStatus.delete(accountId);
            this.qrCodes.delete(accountId);
            
            logger.info(`Sessão ${accountId} removida com sucesso`);
            
            if (this.io) {
                this.io.emit('session_destroyed', { accountId });
            }

            return { success: true, message: 'Sessão removida com sucesso' };
        } catch (error) {
            logger.error(`Erro ao remover sessão ${accountId}:`, error);
            throw error;
        }
    }

    getAllSessions() {
        const sessions = [];
        for (const [accountId, status] of this.clientStatus) {
            sessions.push({
                ...status,
                qrCode: this.qrCodes.get(accountId) || null
            });
        }
        return sessions;
    }

    getSessionStatus(accountId) {
        const status = this.clientStatus.get(accountId);
        if (!status) {
            return null;
        }

        return {
            ...status,
            qrCode: this.qrCodes.get(accountId) || null
        };
    }

    async sendMessage(accountId, number, message, media = null) {
        const client = this.clients.get(accountId);
        if (!client) {
            throw new Error('Sessão não encontrada');
        }

        const status = this.clientStatus.get(accountId);
        if (!status || !status.isReady) {
            throw new Error('WhatsApp não está conectado para esta sessão');
        }

        try {
            const chatId = `${number}@c.us`;
            let messageData = message;

            if (media) {
                const mediaMessage = MessageMedia.fromFilePath(media);
                await client.sendMessage(chatId, mediaMessage, { caption: message });
            } else {
                await client.sendMessage(chatId, messageData);
            }

            logger.info(`Mensagem enviada de ${accountId} para ${number}`);
            return { success: true, accountId, number };
        } catch (error) {
            logger.error(`Erro ao enviar mensagem de ${accountId} para ${number}:`, error);
            return { success: false, accountId, number, error: error.message };
        }
    }

    async sendBatchMessages(accountIds, numbers, message, media = null, config = {}) {
        const results = [];
        const batchId = Date.now().toString();
        
        const batchSize = config.batchSize || 10;
        const batchInterval = config.batchInterval || 5;
        const messageInterval = config.messageInterval || 3;

        // Filtrar apenas contas ativas
        const activeAccounts = accountIds.filter(accountId => {
            const status = this.clientStatus.get(accountId);
            return status && status.isReady;
        });

        if (activeAccounts.length === 0) {
            throw new Error('Nenhuma conta ativa selecionada');
        }

        let accountIndex = 0;

        for (let i = 0; i < numbers.length; i += batchSize) {
            const batch = numbers.slice(i, i + batchSize);
            
            for (const number of batch) {
                // Rodiziar entre as contas ativas
                const accountId = activeAccounts[accountIndex % activeAccounts.length];
                accountIndex++;

                try {
                    const result = await this.sendMessage(accountId, number, message, media);
                    results.push({ ...result, batchId });
                    
                    if (this.io) {
                        this.io.emit('message_sent', { 
                            accountId, 
                            number, 
                            status: result.success ? 'sent' : 'failed' 
                        });
                    }
                    
                    // Intervalo entre mensagens
                    if (batch.indexOf(number) < batch.length - 1) {
                        await this.delay(messageInterval * 1000);
                    }
                } catch (error) {
                    results.push({ 
                        success: false, 
                        accountId, 
                        number, 
                        error: error.message, 
                        batchId 
                    });
                }
            }

            // Intervalo entre lotes
            if (i + batchSize < numbers.length) {
                if (this.io) {
                    this.io.emit('batch_complete', { 
                        batchNumber: Math.floor(i / batchSize) + 1 
                    });
                }
                await this.delay(batchInterval * 60 * 1000);
            }
        }

        return results;
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    // Restaurar sessões salvas ao inicializar
    async restoreSessions() {
        const fs = require('fs');
        const path = require('path');

        try {
            const sessionsDir = path.join(__dirname, '../sessions');
            if (fs.existsSync(sessionsDir)) {
                const sessionDirs = fs.readdirSync(sessionsDir)
                    .filter(dir => dir.startsWith('session-'))
                    .map(dir => dir.replace('session-', ''));

                logger.info(`Encontradas ${sessionDirs.length} sessões salvas`);

                for (const accountId of sessionDirs) {
                    try {
                        await this.createSession(accountId, `Conta ${accountId}`);
                        logger.info(`Sessão ${accountId} restaurada`);
                    } catch (error) {
                        logger.error(`Erro ao restaurar sessão ${accountId}:`, error);
                    }
                }
            }
        } catch (error) {
            logger.error('Erro ao restaurar sessões:', error);
        }
    }
}

module.exports = new WhatsAppMultiService();

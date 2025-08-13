// Main application initialization and coordination

class WhatsAppAutomationApp {
    constructor() {
        this.currentSection = 'configuration';
        this.init();
    }

    init() {
        this.setupNavigation();
        this.initializeComponents();
        this.connectToSocket();
        this.loadInitialData();
    }

    setupNavigation() {
        // Sidebar navigation
        document.querySelectorAll('.menu-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const section = e.currentTarget.dataset.section;
                this.navigateToSection(section);
            });
        });
    }

    navigateToSection(sectionName) {
        // Update active menu item
        document.querySelectorAll('.menu-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-section="${sectionName}"]`).classList.add('active');

        // Update active content section
        document.querySelectorAll('.content-section').forEach(section => {
            section.classList.remove('active');
        });
        document.getElementById(sectionName).classList.add('active');

        this.currentSection = sectionName;

        // Load section-specific data
        this.loadSectionData(sectionName);
    }

    initializeComponents() {
        // Components are already initialized in their respective files
        // This is where you could add any cross-component coordination
        
        // Set up global error handling
        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
            showToast('Erro inesperado: ' + event.reason.message, 'error');
        });

        window.addEventListener('error', (event) => {
            console.error('JavaScript error:', event.error);
            showToast('Erro na aplicação', 'error');
        });
    }

    connectToSocket() {
        socketService.connect();
    }

    async loadInitialData() {
        try {
            // Load WhatsApp status
            await this.checkWhatsAppStatus();
            
            // Load any other initial data needed
            this.loadSectionData(this.currentSection);
        } catch (error) {
            console.error('Erro ao carregar dados iniciais:', error);
        }
    }

    async checkWhatsAppStatus() {
        try {
            const status = await apiService.getWhatsAppStatus();
            this.updateConnectionStatus(status.isReady);
        } catch (error) {
            console.error('Erro ao verificar status do WhatsApp:', error);
            this.updateConnectionStatus(false);
        }
    }

    updateConnectionStatus(isConnected) {
        const indicator = document.getElementById('statusIndicator');
        const text = document.getElementById('statusText');
        
        if (isConnected) {
            indicator.classList.add('connected');
            text.textContent = 'Conectado';
        } else {
            indicator.classList.remove('connected');
            text.textContent = 'Desconectado';
        }
    }

    loadSectionData(sectionName) {
        switch (sectionName) {
            case 'configuration':
                // Configuration component handles its own loading
                break;
            case 'active-conversations':
                if (window.conversationsComponent) {
                    window.conversationsComponent.refresh();
                }
                break;
            case 'logs':
                // Logs component handles its own loading
                break;
            case 'history':
                if (window.historyComponent) {
                    window.historyComponent.refresh();
                }
                break;
        }
    }

    // Global methods that can be called from anywhere
    showConnectionModal() {
        const modal = document.getElementById('qrModal');
        modal.classList.add('active');
    }

    hideConnectionModal() {
        const modal = document.getElementById('qrModal');
        modal.classList.remove('active');
    }
}

// CSS for toasts (add to components.css)
const toastCSS = `
.toast-container {
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 10001;
    max-width: 400px;
}

.toast {
    background: var(--secondary-color);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius);
    padding: 1rem;
    margin-bottom: 10px;
    display: flex;
    align-items: center;
    gap: 10px;
    box-shadow: var(--shadow);
    transform: translateX(100%);
    opacity: 0;
    transition: all 0.3s ease;
}

.toast.show {
    transform: translateX(0);
    opacity: 1;
}

.toast-success {
    border-left: 4px solid var(--success-color);
}

.toast-error {
    border-left: 4px solid var(--danger-color);
}

.toast-warning {
    border-left: 4px solid var(--warning-color);
}

.toast-info {
    border-left: 4px solid var(--info-color);
}

.toast i {
    font-size: 1.2rem;
}

.toast-success i {
    color: var(--success-color);
}

.toast-error i {
    color: var(--danger-color);
}

.toast-warning i {
    color: var(--warning-color);
}

.toast-info i {
    color: var(--info-color);
}

.toast span {
    flex: 1;
    color: var(--text-primary);
}

.toast-close {
    background: none;
    border: none;
    color: var(--text-muted);
    font-size: 1.2rem;
    cursor: pointer;
    padding: 0;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.toast-close:hover {
    color: var(--text-primary);
}
`;

// Add toast CSS to head
const style = document.createElement('style');
style.textContent = toastCSS;
document.head.appendChild(style);

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    window.app = new WhatsAppAutomationApp();
});

// Global utility functions available everywhere
window.showToast = showToast;
window.showLoading = showLoading;
window.hideLoading = hideLoading;
window.formatPhoneNumber = formatPhoneNumber;
window.validatePhoneNumber = validatePhoneNumber;
window.copyToClipboard = copyToClipboard;

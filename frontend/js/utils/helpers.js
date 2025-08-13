// Utility functions for the application

// Loading overlay
function showLoading(text = 'Processando...') {
    let overlay = document.getElementById('loadingOverlay');
    
    // Criar overlay se não existir
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'loadingOverlay';
        overlay.className = 'loading-overlay';
        overlay.innerHTML = `
            <div class="spinner"></div>
            <p id="loadingText">Processando...</p>
        `;
        document.body.appendChild(overlay);
    }
    
    const loadingText = document.getElementById('loadingText');
    if (loadingText) {
        loadingText.textContent = text;
    }
    
    overlay.classList.add('active');
    console.log('Loading shown:', text);
}

function hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.remove('active');
        console.log('Loading hidden');
    } else {
        console.warn('Loading overlay not found');
    }
}

// Toast notifications
function showToast(message, type = 'info', duration = 5000) {
    let container = document.getElementById('toastContainer');
    
    // Create container if it doesn't exist
    if (!container) {
        container = document.createElement('div');
        container.id = 'toastContainer';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    const icon = getToastIcon(type);
    toast.innerHTML = `
        <i class="${icon}"></i>
        <span>${message}</span>
        <button class="toast-close">&times;</button>
    `;
    
    container.appendChild(toast);
    
    // Show toast
    setTimeout(() => {
        if (toast.parentNode) {
            toast.classList.add('show');
        }
    }, 100);
    
    // Function to safely remove toast
    function removeToast() {
        if (toast && toast.parentNode === container) {
            try {
                container.removeChild(toast);
            } catch (error) {
                console.warn('Toast element already removed:', error);
            }
        }
    }
    
    // Auto remove
    const autoRemoveTimeout = setTimeout(() => {
        if (toast && toast.parentNode === container) {
            toast.classList.remove('show');
            setTimeout(removeToast, 300);
        }
    }, duration);
    
    // Manual close
    const closeBtn = toast.querySelector('.toast-close');
    if (closeBtn) {
        closeBtn.addEventListener('click', () => {
            clearTimeout(autoRemoveTimeout);
            if (toast && toast.parentNode === container) {
                toast.classList.remove('show');
                setTimeout(removeToast, 300);
            }
        });
    }
}

function getToastIcon(type) {
    const icons = {
        success: 'fas fa-check-circle',
        error: 'fas fa-exclamation-circle',
        warning: 'fas fa-exclamation-triangle',
        info: 'fas fa-info-circle'
    };
    return icons[type] || icons.info;
}

// Debounce function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Phone number formatting - VERSÃO CORRIGIDA
function formatPhoneNumber(number, countryCode = '55') {
    // Remove all non-numeric characters
    let cleaned = number.replace(/\D/g, '');
    
    // Remove country code if present
    if (cleaned.startsWith(countryCode)) {
        cleaned = cleaned.substring(countryCode.length);
    }
    
    // Remove leading zeros
    cleaned = cleaned.replace(/^0+/, '');
    
    // Se é um número de 8 dígitos de celular (antigo), adiciona o 9
    if (cleaned.length === 10) {
        // Extrai código de área (2 dígitos) e número (8 dígitos)
        const areaCode = cleaned.substring(0, 2);
        const phoneNumber = cleaned.substring(2);
        
        // Se o número não começa com 9 e parece ser celular, adiciona o 9
        if (!phoneNumber.startsWith('9') && (phoneNumber.startsWith('6') || phoneNumber.startsWith('7') || phoneNumber.startsWith('8') || phoneNumber.startsWith('9'))) {
            cleaned = areaCode + '9' + phoneNumber;
        }
    }
    
    // Add country code back
    return countryCode + cleaned;
}

// VALIDAÇÃO CORRIGIDA
function validatePhoneNumber(number) {
    const cleaned = number.replace(/\D/g, '');
    
    // Números brasileiros podem ter:
    // - 12 dígitos: 55 + 2 (área) + 8 (fixo) = telefone fixo
    // - 13 dígitos: 55 + 2 (área) + 9 (celular) = celular
    // - Sem código do país: 10 ou 11 dígitos
    
    if (cleaned.startsWith('55')) {
        // Com código do país (55)
        const withoutCountry = cleaned.substring(2);
        return withoutCountry.length === 10 || withoutCountry.length === 11;
    } else {
        // Sem código do país
        return cleaned.length === 10 || cleaned.length === 11;
    }
}

// FUNÇÃO DE VALIDAÇÃO E FORMATAÇÃO CORRIGIDA
function validateAndFormatNumbers(numbersText, countryCode = '55') {
    const lines = numbersText.split('\n').filter(line => line.trim());
    const results = {
        valid: [],
        invalid: [],
        formatted: []
    };

    lines.forEach(line => {
        const cleaned = line.trim();
        if (!cleaned) return;

        try {
            // Limpa o número
            let numberOnly = cleaned.replace(/\D/g, '');
            
            // Remove código do país se presente
            if (numberOnly.startsWith(countryCode)) {
                numberOnly = numberOnly.substring(countryCode.length);
            }
            
            // Remove zeros à esquerda
            numberOnly = numberOnly.replace(/^0+/, '');
            
            // Aplica correções para números brasileiros
            if (numberOnly.length === 10) {
                const areaCode = numberOnly.substring(0, 2);
                const phoneNumber = numberOnly.substring(2);
                
                // Se parece ser celular mas não tem o 9, adiciona
                if (!phoneNumber.startsWith('9') && phoneNumber.match(/^[6-9]/)) {
                    numberOnly = areaCode + '9' + phoneNumber;
                }
            }
            
            // Valida o número final
            const fullNumber = countryCode + numberOnly;
            
            // Validação mais flexível
            if (numberOnly.length === 10 || numberOnly.length === 11) {
                // Verifica se código de área é válido (11-99)
                const areaCodeNum = parseInt(numberOnly.substring(0, 2));
                if (areaCodeNum >= 11 && areaCodeNum <= 99) {
                    results.valid.push(fullNumber);
                    results.formatted.push(fullNumber);
                } else {
                    results.invalid.push(cleaned);
                }
            } else {
                results.invalid.push(cleaned);
            }
        } catch (error) {
            results.invalid.push(cleaned);
        }
    });

    return results;
}


function validatePhoneNumber(number) {
    const cleaned = number.replace(/\D/g, '');
    // Brazilian phone numbers: 10 or 11 digits after country code
    return cleaned.length >= 12 && cleaned.length <= 13;
}

// Phone number validation and formatting
function validateAndFormatNumbers(numbersText, countryCode = '55') {
    const lines = numbersText.split('\n').filter(line => line.trim());
    const results = {
        valid: [],
        invalid: [],
        formatted: []
    };

    lines.forEach(line => {
        const cleaned = line.trim();
        if (!cleaned) return;

        try {
            const formatted = formatPhoneNumber(cleaned, countryCode);
            if (validatePhoneNumber(countryCode + formatted)) {
                results.valid.push(formatted);
                results.formatted.push(formatted);
            } else {
                results.invalid.push(cleaned);
            }
        } catch (error) {
            results.invalid.push(cleaned);
        }
    });

    return results;
}

// Date formatting
function formatDate(date) {
    return new Date(date).toLocaleString('pt-BR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatTime(date) {
    return new Date(date).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit'
    });
}

// File handling
function downloadJSON(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function readJSONFile(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = e => {
            try {
                const json = JSON.parse(e.target.result);
                resolve(json);
            } catch (error) {
                reject(new Error('Arquivo JSON inválido'));
            }
        };
        reader.onerror = () => reject(new Error('Erro ao ler arquivo'));
        reader.readAsText(file);
    });
}

// Generate unique ID
function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

// Format file size
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Sanitize HTML
function sanitizeHTML(str) {
    if (!str) return '';
    const temp = document.createElement('div');
    temp.textContent = str;
    return temp.innerHTML;
}

// Copy to clipboard
async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        showToast('Copiado para a área de transferência', 'success');
    } catch (err) {
        // Fallback for older browsers
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
            document.execCommand('copy');
            showToast('Copiado para a área de transferência', 'success');
        } catch (err) {
            console.error('Erro ao copiar:', err);
            showToast('Erro ao copiar texto', 'error');
        }
        
        document.body.removeChild(textArea);
    }
}

// Element existence checker
function elementExists(selector) {
    return document.querySelector(selector) !== null;
}

// Safe element getter
function safeGetElement(selector) {
    const element = document.querySelector(selector);
    if (!element) {
        console.warn(`Element not found: ${selector}`);
    }
    return element;
}

// Wait for element to exist
function waitForElement(selector, timeout = 5000) {
    return new Promise((resolve, reject) => {
        const element = document.querySelector(selector);
        if (element) {
            resolve(element);
            return;
        }

        const observer = new MutationObserver(() => {
            const element = document.querySelector(selector);
            if (element) {
                observer.disconnect();
                resolve(element);
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

        setTimeout(() => {
            observer.disconnect();
            reject(new Error(`Element ${selector} not found within ${timeout}ms`));
        }, timeout);
    });
}

// Throttle function
function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

// Local storage helpers
function setLocalStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error('Error saving to localStorage:', error);
        return false;
    }
}

function getLocalStorage(key, defaultValue = null) {
    try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
        console.error('Error reading from localStorage:', error);
        return defaultValue;
    }
}

function removeLocalStorage(key) {
    try {
        localStorage.removeItem(key);
        return true;
    } catch (error) {
        console.error('Error removing from localStorage:', error);
        return false;
    }
}

// URL helpers
function getQueryParam(param) {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get(param);
}

function updateQueryParam(param, value) {
    const url = new URL(window.location);
    url.searchParams.set(param, value);
    window.history.pushState({}, '', url);
}

// Number formatting
function formatCurrency(value, currency = 'BRL') {
    return new Intl.NumberFormat('pt-BR', {
        style: 'currency',
        currency: currency
    }).format(value);
}

function formatNumber(value, decimals = 0) {
    return new Intl.NumberFormat('pt-BR', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    }).format(value);
}

// Array helpers
function removeDuplicates(array) {
    return [...new Set(array)];
}

function shuffleArray(array) {
    const newArray = [...array];
    for (let i = newArray.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
    }
    return newArray;
}

// String helpers
function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

function truncateText(text, maxLength = 100, suffix = '...') {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - suffix.length) + suffix;
}

// Device detection
function isMobile() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

function isTablet() {
    return /iPad|Android|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) && window.innerWidth >= 768;
}

// Performance helpers
function performanceNow() {
    return performance.now();
}

function measureTime(label, func) {
    const start = performance.now();
    const result = func();
    const end = performance.now();
    console.log(`${label}: ${end - start} milliseconds`);
    return result;
}

// Export functions for global use (if needed)
window.showToast = showToast;
window.showLoading = showLoading;
window.hideLoading = hideLoading;
window.debounce = debounce;
window.formatPhoneNumber = formatPhoneNumber;
window.validatePhoneNumber = validatePhoneNumber;
window.validateAndFormatNumbers = validateAndFormatNumbers;
window.copyToClipboard = copyToClipboard;
window.sanitizeHTML = sanitizeHTML;
window.generateId = generateId;
window.formatDate = formatDate;
window.formatTime = formatTime;
window.downloadJSON = downloadJSON;
window.readJSONFile = readJSONFile;
window.throttle = throttle;
window.elementExists = elementExists;
window.safeGetElement = safeGetElement;
window.waitForElement = waitForElement;

// Validation utilities

class Validators {
    static required(value) {
        return value !== null && value !== undefined && value.toString().trim() !== '';
    }

    static phoneNumber(number) {
        const cleaned = number.replace(/\D/g, '');
        return cleaned.length >= 10 && cleaned.length <= 13;
    }

    static email(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    static minLength(value, min) {
        return value && value.length >= min;
    }

    static maxLength(value, max) {
        return value && value.length <= max;
    }

    static numeric(value) {
        return !isNaN(value) && !isNaN(parseFloat(value));
    }

    static positiveInteger(value) {
        return Number.isInteger(Number(value)) && Number(value) > 0;
    }

    static fileSize(file, maxSizeMB) {
        return file.size <= maxSizeMB * 1024 * 1024;
    }

    static fileType(file, allowedTypes) {
        return allowedTypes.includes(file.type);
    }
}

// Form validation helper
class FormValidator {
    constructor(form) {
        this.form = form;
        this.errors = {};
    }

    addRule(fieldName, validator, errorMessage) {
        const field = this.form.querySelector(`[name="${fieldName}"]`);
        if (!field) return;

        const value = field.value;
        if (!validator(value)) {
            this.errors[fieldName] = errorMessage;
            this.showFieldError(field, errorMessage);
        } else {
            this.clearFieldError(field);
        }
    }

    showFieldError(field, message) {
        this.clearFieldError(field);
        field.classList.add('error');
        
        const errorDiv = document.createElement('div');
        errorDiv.className = 'field-error';
        errorDiv.textContent = message;
        
        field.parentNode.appendChild(errorDiv);
    }

    clearFieldError(field) {
        field.classList.remove('error');
        const existingError = field.parentNode.querySelector('.field-error');
        if (existingError) {
            existingError.remove();
        }
    }

    isValid() {
        return Object.keys(this.errors).length === 0;
    }

    getErrors() {
        return this.errors;
    }

    clearAllErrors() {
        this.errors = {};
        this.form.querySelectorAll('.error').forEach(field => {
            this.clearFieldError(field);
        });
    }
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

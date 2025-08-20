const moment = require('moment');

// Date formatting utilities
const dateUtils = {
    formatDate: (date, format = 'YYYY-MM-DD') => moment(date).format(format),
    formatDateTime: (date) => moment(date).format('YYYY-MM-DD HH:mm:ss'),
    formatRelative: (date) => moment(date).fromNow(),
    isValidDate: (date) => moment(date).isValid(),
    addDays: (date, days) => moment(date).add(days, 'days').toDate(),
    startOfDay: (date) => moment(date).startOf('day').toDate(),
    endOfDay: (date) => moment(date).endOf('day').toDate()
};

// Form validation utilities
const validateUtils = {
    isRequired: (value) => {
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === 'number') return true;
        if (typeof value === 'boolean') return true;
        return value !== null && value !== undefined && value.trim() !== '';
    },
    
    isEmail: (email) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(String(email).toLowerCase());
    },
    
    isPhone: (phone) => {
        const re = /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/;
        return re.test(String(phone));
    },
    
    isURL: (url) => {
        try {
            new URL(url);
            return true;
        } catch {
            return false;
        }
    },
    
    isNumeric: (value) => !isNaN(parseFloat(value)) && isFinite(value),
    
    isLength: (value, { min, max }) => {
        const length = String(value).length;
        if (min && length < min) return false;
        if (max && length > max) return false;
        return true;
    },
    
    matches: (value, pattern) => {
        if (typeof pattern === 'string') {
            return value === pattern;
        }
        return pattern.test(String(value));
    }
};

// Number formatting utilities
const numberUtils = {
    formatCurrency: (value, currency = 'USD', locale = 'en-US') => {
        return new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: currency
        }).format(value);
    },
    
    formatNumber: (value, decimals = 0, locale = 'en-US') => {
        return new Intl.NumberFormat(locale, {
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        }).format(value);
    },
    
    formatPercentage: (value, decimals = 0, locale = 'en-US') => {
        return new Intl.NumberFormat(locale, {
            style: 'percent',
            minimumFractionDigits: decimals,
            maximumFractionDigits: decimals
        }).format(value);
    }
};

// String utilities
const stringUtils = {
    capitalize: (str) => str.charAt(0).toUpperCase() + str.slice(1),
    
    truncate: (str, length, ending = '...') => {
        if (str.length > length) {
            return str.substring(0, length - ending.length) + ending;
        }
        return str;
    },
    
    slugify: (str) => {
        return str
            .toLowerCase()
            .replace(/[^\w\s-]/g, '')
            .replace(/[\s_-]+/g, '-')
            .replace(/^-+|-+$/g, '');
    },
    
    generateUUID: () => {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            const v = c === 'x' ? r : (r & 0x3) | 0x8;
            return v.toString(16);
        });
    }
};

// File utilities
const fileUtils = {
    getFileExtension: (filename) => {
        return filename.slice((filename.lastIndexOf('.') - 1 >>> 0) + 2);
    },
    
    formatFileSize: (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    },
    
    isAllowedFileType: (filename, allowedTypes) => {
        const ext = fileUtils.getFileExtension(filename).toLowerCase();
        return allowedTypes.includes(ext);
    }
};

// Cookie utilities
const cookieUtils = {
    setCookie: (name, value, days = 1) => {
        const date = new Date();
        date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
        const expires = `expires=${date.toUTCString()}`;
        document.cookie = `${name}=${value};${expires};path=/`;
    },
    
    getCookie: (name) => {
        const cookies = document.cookie.split(';');
        for (let cookie of cookies) {
            const [cookieName, cookieValue] = cookie.split('=').map(c => c.trim());
            if (cookieName === name) return cookieValue;
        }
        return null;
    },
    
    deleteCookie: (name) => {
        document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/`;
    }
};

// Storage utilities
const storageUtils = {
    setItem: (key, value, storage = 'local') => {
        const serializedValue = JSON.stringify(value);
        if (storage === 'local') {
            localStorage.setItem(key, serializedValue);
        } else {
            sessionStorage.setItem(key, serializedValue);
        }
    },
    
    getItem: (key, storage = 'local') => {
        try {
            const value = storage === 'local' 
                ? localStorage.getItem(key) 
                : sessionStorage.getItem(key);
            return value ? JSON.parse(value) : null;
        } catch {
            return null;
        }
    },
    
    removeItem: (key, storage = 'local') => {
        if (storage === 'local') {
            localStorage.removeItem(key);
        } else {
            sessionStorage.removeItem(key);
        }
    },
    
    clear: (storage = 'local') => {
        if (storage === 'local') {
            localStorage.clear();
        } else {
            sessionStorage.clear();
        }
    }
};

module.exports = {
    dateUtils,
    validateUtils,
    numberUtils,
    stringUtils,
    fileUtils,
    cookieUtils,
    storageUtils
};

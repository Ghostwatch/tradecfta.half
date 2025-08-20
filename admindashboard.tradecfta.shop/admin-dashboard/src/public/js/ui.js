// Global UI handling and error management
document.addEventListener('DOMContentLoaded', () => {
    initializeUI();
    setupErrorHandling();
    setupFormValidation();
    setupNotifications();
});

// Initialize UI components
function initializeUI() {
    // Initialize tooltips
    const tooltips = document.querySelectorAll('[data-bs-toggle="tooltip"]');
    tooltips.forEach(tooltip => {
        new bootstrap.Tooltip(tooltip);
    });

    // Initialize popovers
    const popovers = document.querySelectorAll('[data-bs-toggle="popover"]');
    popovers.forEach(popover => {
        new bootstrap.Popover(popover);
    });

    // Initialize select2 dropdowns
    if (typeof $.fn.select2 !== 'undefined') {
        $('.select2').select2({
            theme: 'bootstrap-5'
        });
    }

    // Add loading indicator for buttons
    document.querySelectorAll('.btn').forEach(button => {
        button.addEventListener('click', function(e) {
            if (this.getAttribute('data-loading-text')) {
                const originalText = this.innerHTML;
                this.disabled = true;
                this.innerHTML = `
                    <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                    ${this.getAttribute('data-loading-text')}
                `;
                // Reset after 3 seconds if not handled by specific logic
                setTimeout(() => {
                    if (this.disabled) {
                        this.disabled = false;
                        this.innerHTML = originalText;
                    }
                }, 3000);
            }
        });
    });
}

// Setup error handling
function setupErrorHandling() {
    window.addEventListener('error', function(e) {
        console.error('Global error:', e.error);
        showErrorNotification('An unexpected error occurred. Please try again.');
    });

    window.addEventListener('unhandledrejection', function(e) {
        console.error('Unhandled promise rejection:', e.reason);
        showErrorNotification('Failed to complete the operation. Please try again.');
    });
}

// Setup form validation
function setupFormValidation() {
    document.querySelectorAll('form').forEach(form => {
        form.addEventListener('submit', function(e) {
            if (!this.checkValidity()) {
                e.preventDefault();
                e.stopPropagation();
            }
            this.classList.add('was-validated');
        });
    });
}

// Setup notifications system
function setupNotifications() {
    // Create notifications container
    const notificationsContainer = document.createElement('div');
    notificationsContainer.className = 'notifications-container';
    document.body.appendChild(notificationsContainer);
}

// Show success notification
function showSuccessNotification(message) {
    showNotification(message, 'success');
}

// Show error notification
function showErrorNotification(message) {
    showNotification(message, 'danger');
}

// Show notification
function showNotification(message, type = 'info') {
    const container = document.querySelector('.notifications-container');
    const notification = document.createElement('div');
    notification.className = `alert alert-${type} alert-dismissible fade show`;
    notification.role = 'alert';
    
    // Add icon based on type
    let icon = 'info';
    if (type === 'success') icon = 'check_circle';
    if (type === 'danger') icon = 'error';
    if (type === 'warning') icon = 'warning';

    notification.innerHTML = `
        <i class="material-icons">${icon}</i>
        <span>${message}</span>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;

    container.appendChild(notification);

    // Auto-remove after 5 seconds
    setTimeout(() => {
        notification.remove();
    }, 5000);
}

// Show loading overlay
function showLoading(message = 'Loading...') {
    const overlay = document.createElement('div');
    overlay.className = 'loading-overlay';
    overlay.innerHTML = `
        <div class="loading-content">
            <div class="loading-spinner"></div>
            <div class="loading-message">${message}</div>
        </div>
    `;
    document.body.appendChild(overlay);
}

// Hide loading overlay
function hideLoading() {
    const overlay = document.querySelector('.loading-overlay');
    if (overlay) {
        overlay.remove();
    }
}

// Format currency
function formatCurrency(value, currency = 'USD') {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency
    }).format(value);
}

// Format date
function formatDate(date, format = 'long') {
    const d = new Date(date);
    if (format === 'long') {
        return d.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
    return d.toLocaleDateString('en-US');
}

// Handle API errors
function handleApiError(error) {
    console.error('API Error:', error);
    
    if (error.response) {
        // Server responded with an error
        if (error.response.status === 404) {
            window.location.href = '/404';
        } else if (error.response.status === 403) {
            window.location.href = '/403';
        } else if (error.response.status === 500) {
            window.location.href = '/500';
        } else {
            showErrorNotification(error.response.data.message || 'An error occurred while processing your request');
        }
    } else if (error.request) {
        // Request was made but no response received
        showErrorNotification('Unable to connect to the server. Please check your internet connection.');
    } else {
        // Error in request setup
        showErrorNotification('An error occurred while setting up the request.');
    }
}

// Export functions for use in other modules
window.ui = {
    showSuccessNotification,
    showErrorNotification,
    showNotification,
    showLoading,
    hideLoading,
    formatCurrency,
    formatDate,
    handleApiError
};

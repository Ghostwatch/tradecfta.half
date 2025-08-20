// Profile Management
class ProfileManager {
    constructor() {
        this.initializeProfile();
        this.setupEventListeners();
        this.setupImageUpload();
    }

    initializeProfile() {
        // Initialize form validation
        this.initializeFormValidation();
        
        // Initialize password strength meter
        this.initializePasswordStrength();
        
        // Set up preferences
        this.loadPreferences();
    }

    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.profile-nav-item').forEach(tab => {
            tab.addEventListener('click', (e) => this.switchTab(e.target));
        });

        // Form submissions
        this.setupFormSubmissions();
    }

    // Switch between profile tabs
    switchTab(tabElement) {
        const targetTab = tabElement.closest('.profile-nav-item');
        const tabId = targetTab.getAttribute('data-tab');

        // Update active states
        document.querySelectorAll('.profile-nav-item').forEach(tab => {
            tab.classList.remove('active');
        });
        targetTab.classList.add('active');

        // Show selected tab content
        document.querySelectorAll('.profile-tab').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabId).classList.add('active');
    }

    // Initialize form validation
    initializeFormValidation() {
        const forms = document.querySelectorAll('.needs-validation');
        
        forms.forEach(form => {
            form.addEventListener('submit', (e) => {
                if (!form.checkValidity()) {
                    e.preventDefault();
                    e.stopPropagation();
                }
                form.classList.add('was-validated');
            });
        });
    }

    // Setup image upload
    setupImageUpload() {
        const avatarInput = document.getElementById('avatarInput');
        if (avatarInput) {
            avatarInput.addEventListener('change', async (e) => {
                const file = e.target.files[0];
                if (file) {
                    if (file.size > 5242880) { // 5MB
                        window.ui.showErrorNotification('Image file size must be less than 5MB');
                        return;
                    }

                    try {
                        const formData = new FormData();
                        formData.append('avatar', file);

                        const response = await fetch('/api/profile/avatar', {
                            method: 'POST',
                            body: formData
                        });

                        const data = await response.json();

                        if (response.ok) {
                            document.getElementById('profileImage').src = data.url;
                            window.ui.showSuccessNotification('Profile picture updated successfully');
                        } else {
                            throw new Error(data.message);
                        }
                    } catch (error) {
                        window.ui.showErrorNotification(error.message);
                    }
                }
            });
        }
    }

    // Setup form submissions
    setupFormSubmissions() {
        // Profile form
        const profileForm = document.getElementById('profileForm');
        if (profileForm) {
            profileForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.updateProfile(profileForm);
            });
        }

        // Password form
        const passwordForm = document.getElementById('passwordForm');
        if (passwordForm) {
            passwordForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.updatePassword(passwordForm);
            });
        }

        // Preferences form
        const preferencesForm = document.getElementById('preferencesForm');
        if (preferencesForm) {
            preferencesForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.updatePreferences(preferencesForm);
            });
        }
    }

    // Update profile
    async updateProfile(form) {
        try {
            const formData = new FormData(form);
            const response = await fetch('/api/profile', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(Object.fromEntries(formData))
            });

            const data = await response.json();

            if (response.ok) {
                window.ui.showSuccessNotification('Profile updated successfully');
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    // Update password
    async updatePassword(form) {
        const newPassword = form.querySelector('#newPassword').value;
        const confirmPassword = form.querySelector('#confirmPassword').value;

        if (newPassword !== confirmPassword) {
            window.ui.showErrorNotification('Passwords do not match');
            return;
        }

        try {
            const formData = new FormData(form);
            const response = await fetch('/api/profile/password', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(Object.fromEntries(formData))
            });

            const data = await response.json();

            if (response.ok) {
                form.reset();
                window.ui.showSuccessNotification('Password updated successfully');
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    // Initialize password strength meter
    initializePasswordStrength() {
        const passwordInput = document.getElementById('newPassword');
        const strengthMeter = document.querySelector('.password-strength');

        if (passwordInput && strengthMeter) {
            passwordInput.addEventListener('input', () => {
                const password = passwordInput.value;
                const strength = this.calculatePasswordStrength(password);
                this.updatePasswordStrength(strengthMeter, strength);
            });
        }
    }

    // Calculate password strength
    calculatePasswordStrength(password) {
        let strength = 0;

        // Length
        if (password.length >= 8) strength += 1;
        if (password.length >= 12) strength += 1;

        // Characters
        if (/[a-z]/.test(password)) strength += 1;
        if (/[A-Z]/.test(password)) strength += 1;
        if (/[0-9]/.test(password)) strength += 1;
        if (/[^a-zA-Z0-9]/.test(password)) strength += 1;

        return strength;
    }

    // Update password strength indicator
    updatePasswordStrength(meter, strength) {
        meter.className = 'password-strength';
        
        if (strength >= 6) {
            meter.classList.add('very-strong');
        } else if (strength >= 4) {
            meter.classList.add('strong');
        } else if (strength >= 2) {
            meter.classList.add('medium');
        } else if (strength >= 1) {
            meter.classList.add('weak');
        }
    }

    // Load user preferences
    loadPreferences() {
        const theme = localStorage.getItem('theme') || 'system';
        const themeSelect = document.getElementById('theme');
        if (themeSelect) {
            themeSelect.value = theme;
        }

        // Load notification preferences
        const notifications = JSON.parse(localStorage.getItem('notifications') || '{}');
        Object.entries(notifications).forEach(([key, value]) => {
            const checkbox = document.getElementById(`${key}Notifications`);
            if (checkbox) {
                checkbox.checked = value;
            }
        });
    }

    // Update preferences
    async updatePreferences(form) {
        try {
            const theme = form.querySelector('#theme').value;
            localStorage.setItem('theme', theme);
            this.applyTheme(theme);

            // Save notification preferences
            const notifications = {
                email: form.querySelector('#emailNotifications').checked,
                browser: form.querySelector('#browserNotifications').checked,
                sound: form.querySelector('#soundNotifications').checked
            };
            localStorage.setItem('notifications', JSON.stringify(notifications));

            // Update on server
            const response = await fetch('/api/profile/preferences', {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    theme,
                    notifications,
                    language: form.querySelector('#language').value
                })
            });

            const data = await response.json();

            if (response.ok) {
                window.ui.showSuccessNotification('Preferences updated successfully');
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    // Apply theme
    applyTheme(theme) {
        if (theme === 'system') {
            document.documentElement.removeAttribute('data-theme');
        } else {
            document.documentElement.setAttribute('data-theme', theme);
        }
    }

    // Setup 2FA
    async setup2FA() {
        try {
            const response = await fetch('/api/profile/2fa/setup');
            const data = await response.json();

            if (response.ok) {
                // Display QR code
                document.getElementById('qrCode').innerHTML = data.qrCode;
                document.getElementById('backupCode').value = data.backupCode;

                // Show modal
                const modal = new bootstrap.Modal(document.getElementById('setup2FAModal'));
                modal.show();
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    // Copy backup code
    copyBackupCode() {
        const backupCode = document.getElementById('backupCode');
        backupCode.select();
        document.execCommand('copy');
        window.ui.showSuccessNotification('Backup code copied to clipboard');
    }

    // Terminate session
    async terminateSession(sessionId) {
        try {
            const response = await fetch(`/api/profile/sessions/${sessionId}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                window.ui.showSuccessNotification('Session terminated successfully');
                // Remove session from table
                document.querySelector(`tr[data-session-id="${sessionId}"]`).remove();
            } else {
                const data = await response.json();
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }
}

// Initialize Profile Management
document.addEventListener('DOMContentLoaded', () => {
    window.profileManager = new ProfileManager();
});

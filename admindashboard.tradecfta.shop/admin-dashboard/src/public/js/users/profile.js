// User Profile Management
class UserProfileManager {
    constructor() {
        this.initializeProfile();
        this.setupEventListeners();
    }

    initializeProfile() {
        this.initializePhotoUpload();
        this.initializeFormValidation();
        this.initializePasswordStrengthMeter();
        this.initialize2FA();
    }

    setupEventListeners() {
        // Personal Info Form
        document.getElementById('personalInfoForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handlePersonalInfoSubmit(e.target);
        });

        // Company Info Form
        document.getElementById('companyInfoForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleCompanyInfoSubmit(e.target);
        });

        // Change Password Form
        document.getElementById('changePasswordForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handlePasswordChange(e.target);
        });

        // Preferences Form
        document.getElementById('preferencesForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handlePreferencesSubmit(e.target);
        });

        // Security Questions Form
        document.getElementById('securityQuestionsForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSecurityQuestionsSubmit(e.target);
        });

        // Notification Settings Form
        document.getElementById('notificationSettingsForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleNotificationSettingsSubmit(e.target);
        });
    }

    // Photo Upload Handling
    initializePhotoUpload() {
        const photoInput = document.querySelector('input[name="profilePhoto"]');
        const previewContainer = document.getElementById('photoPreview');

        if (photoInput && previewContainer) {
            photoInput.addEventListener('change', (e) => {
                const file = e.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = (e) => {
                        previewContainer.innerHTML = `
                            <img src="${e.target.result}" alt="Preview" 
                                style="max-width: 200px; height: auto; border-radius: 50%;">
                        `;
                    };
                    reader.readAsDataURL(file);
                }
            });
        }
    }

    // Form Validation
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

    // Password Strength Meter
    initializePasswordStrengthMeter() {
        const passwordInput = document.querySelector('input[name="newPassword"]');
        if (passwordInput) {
            passwordInput.addEventListener('input', (e) => {
                const strength = this.calculatePasswordStrength(e.target.value);
                this.updatePasswordStrengthIndicator(strength);
            });
        }
    }

    calculatePasswordStrength(password) {
        let strength = 0;
        
        // Length check
        if (password.length >= 8) strength += 1;
        if (password.length >= 12) strength += 1;

        // Character type checks
        if (/[A-Z]/.test(password)) strength += 1;
        if (/[a-z]/.test(password)) strength += 1;
        if (/[0-9]/.test(password)) strength += 1;
        if (/[^A-Za-z0-9]/.test(password)) strength += 1;

        return strength;
    }

    updatePasswordStrengthIndicator(strength) {
        const indicator = document.getElementById('passwordStrength');
        if (!indicator) return;

        const strengthLevels = ['Very Weak', 'Weak', 'Medium', 'Strong', 'Very Strong'];
        const strengthColors = ['#ff4444', '#ffbb33', '#ffeb3b', '#00C851', '#007E33'];

        indicator.style.width = `${(strength / 6) * 100}%`;
        indicator.style.backgroundColor = strengthColors[Math.min(strength - 1, 4)];
        indicator.textContent = strengthLevels[Math.min(strength - 1, 4)];
    }

    // 2FA Management
    initialize2FA() {
        const toggle2FABtn = document.querySelector('[onclick="toggle2FA()"]');
        if (toggle2FABtn) {
            toggle2FABtn.onclick = () => this.handle2FAToggle();
        }
    }

    async handle2FAToggle() {
        try {
            const response = await fetch('/api/users/2fa/toggle', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();

            if (data.success) {
                if (data.enabled) {
                    // Show QR code setup modal
                    this.show2FASetupModal(data.qrCode, data.secret);
                } else {
                    window.ui.showSuccessNotification('Two-factor authentication disabled successfully');
                    location.reload();
                }
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    show2FASetupModal(qrCode, secret) {
        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.id = '2faSetupModal';
        modal.innerHTML = `
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Set Up Two-Factor Authentication</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <p>Scan this QR code with your authenticator app:</p>
                        <div class="text-center mb-3">
                            <img src="${qrCode}" alt="2FA QR Code">
                        </div>
                        <p>Or enter this code manually:</p>
                        <div class="input-group mb-3">
                            <input type="text" class="form-control" value="${secret}" readonly>
                            <button class="btn btn-outline-secondary" type="button" onclick="navigator.clipboard.writeText('${secret}')">
                                <i class="material-icons">content_copy</i>
                            </button>
                        </div>
                        <form id="2faVerificationForm">
                            <div class="mb-3">
                                <label class="form-label">Enter the verification code:</label>
                                <input type="text" class="form-control" name="verificationCode" required pattern="[0-9]{6}">
                            </div>
                            <button type="submit" class="btn btn-primary">Verify and Enable 2FA</button>
                        </form>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        const modalInstance = new bootstrap.Modal(modal);
        modalInstance.show();

        // Handle verification
        document.getElementById('2faVerificationForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            await this.verify2FASetup(e.target, modalInstance);
        });
    }

    async verify2FASetup(form, modal) {
        try {
            const code = form.verificationCode.value;
            const response = await fetch('/api/users/2fa/verify', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ code })
            });

            const data = await response.json();

            if (data.success) {
                window.ui.showSuccessNotification('Two-factor authentication enabled successfully');
                modal.hide();
                location.reload();
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    // Form Submission Handlers
    async handlePersonalInfoSubmit(form) {
        try {
            const formData = new FormData(form);
            const response = await fetch('/api/users/profile', {
                method: 'PUT',
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                window.ui.showSuccessNotification('Personal information updated successfully');
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    async handleCompanyInfoSubmit(form) {
        try {
            const formData = new FormData(form);
            const response = await fetch('/api/users/company', {
                method: 'PUT',
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                window.ui.showSuccessNotification('Company information updated successfully');
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    async handlePasswordChange(form) {
        try {
            const formData = new FormData(form);
            const response = await fetch('/api/users/password', {
                method: 'PUT',
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                window.ui.showSuccessNotification('Password changed successfully');
                form.reset();
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    async handlePreferencesSubmit(form) {
        try {
            const formData = new FormData(form);
            const response = await fetch('/api/users/preferences', {
                method: 'PUT',
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                window.ui.showSuccessNotification('Preferences updated successfully');
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    async handleSecurityQuestionsSubmit(form) {
        try {
            const formData = new FormData(form);
            const response = await fetch('/api/users/security-questions', {
                method: 'PUT',
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                window.ui.showSuccessNotification('Security questions updated successfully');
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    async handleNotificationSettingsSubmit(form) {
        try {
            const formData = new FormData(form);
            const response = await fetch('/api/users/notification-settings', {
                method: 'PUT',
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                window.ui.showSuccessNotification('Notification settings updated successfully');
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    // API Key Management
    async generateNewApiKey() {
        try {
            const keyName = await this.promptForKeyName();
            if (!keyName) return;

            const response = await fetch('/api/users/api-keys', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ keyName })
            });

            const data = await response.json();

            if (data.success) {
                this.showApiKeyModal(data.key);
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    promptForKeyName() {
        return new Promise((resolve) => {
            const modal = document.createElement('div');
            modal.className = 'modal fade';
            modal.innerHTML = `
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">New API Key</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="mb-3">
                                <label class="form-label">Key Name</label>
                                <input type="text" class="form-control" id="apiKeyName" required>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancel</button>
                            <button type="button" class="btn btn-primary" id="confirmKeyName">Generate</button>
                        </div>
                    </div>
                </div>
            `;

            document.body.appendChild(modal);
            const modalInstance = new bootstrap.Modal(modal);
            modalInstance.show();

            const input = modal.querySelector('#apiKeyName');
            const confirmBtn = modal.querySelector('#confirmKeyName');

            confirmBtn.onclick = () => {
                const name = input.value.trim();
                if (name) {
                    modalInstance.hide();
                    modal.remove();
                    resolve(name);
                }
            };

            modal.addEventListener('hidden.bs.modal', () => {
                modal.remove();
                resolve(null);
            });
        });
    }

    showApiKeyModal(key) {
        const modal = document.createElement('div');
        modal.className = 'modal fade';
        modal.innerHTML = `
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Your New API Key</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <div class="alert alert-warning">
                            <i class="material-icons">warning</i>
                            Make sure to copy your API key now. You won't be able to see it again!
                        </div>
                        <div class="input-group mb-3">
                            <input type="text" class="form-control" value="${key}" readonly>
                            <button class="btn btn-outline-secondary" type="button" onclick="navigator.clipboard.writeText('${key}')">
                                <i class="material-icons">content_copy</i>
                            </button>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-primary" data-bs-dismiss="modal">Done</button>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        const modalInstance = new bootstrap.Modal(modal);
        modalInstance.show();

        modal.addEventListener('hidden.bs.modal', () => {
            modal.remove();
            location.reload();
        });
    }

    async revokeApiKey(keyId) {
        if (!confirm('Are you sure you want to revoke this API key? This action cannot be undone.')) {
            return;
        }

        try {
            const response = await fetch(`/api/users/api-keys/${keyId}`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (data.success) {
                window.ui.showSuccessNotification('API key revoked successfully');
                location.reload();
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    // Device Management
    async removeDevice(deviceId) {
        if (!confirm('Are you sure you want to remove this device? You may need to re-authenticate on it.')) {
            return;
        }

        try {
            const response = await fetch(`/api/users/devices/${deviceId}`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (data.success) {
                window.ui.showSuccessNotification('Device removed successfully');
                location.reload();
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }
}

// Initialize User Profile Management
document.addEventListener('DOMContentLoaded', () => {
    window.userProfileManager = new UserProfileManager();
});

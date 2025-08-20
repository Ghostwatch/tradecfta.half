import { checkDatabaseConnections } from '../../utils/dbStatus';

// Authentication and Security Management
class AuthManager {
  constructor() {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.init());
    } else {
      this.init();
    }
  }

  init() {
    this.initializeAuth();
    this.setupEventListeners();
  }

  initializeAuth() {
    this.initializeFormValidation();
  }

  setupEventListeners() {
    // Tab switching
    document.querySelectorAll('.auth-tab').forEach((tab) => {
      tab.addEventListener('click', (e) => {
        e.preventDefault();
        this.switchTab(e.target);
      });
    });

    // Password visibility toggle
    document.querySelectorAll('.password-toggle').forEach((toggle) => {
      toggle.addEventListener('click', (e) => {
        e.preventDefault();
        this.togglePassword(e);
      });
    });

    // Back to login button
    const backBtn = document.querySelector('.back-to-login');
    if (backBtn) {
      backBtn.addEventListener('click', (e) => {
        e.preventDefault();
        this.switchTab(document.querySelector('[data-tab="login"]'));
      });
    }

    // Form submissions
    this.setupFormSubmissions();
  }

  switchTab(tabElement) {
    document.querySelectorAll('.auth-tab').forEach((tab) => {
      tab.classList.remove('active');
    });
    document.querySelectorAll('.auth-form').forEach((form) => {
      form.classList.remove('active');
    });

    tabElement.classList.add('active');

    const formId = tabElement.getAttribute('data-tab') === 'login' ? 'loginForm' : 'forgotForm';
    const form = document.getElementById(formId);
    if (form) {
      form.classList.add('active');
    }
  }

  togglePassword(event) {
    const button = event.currentTarget;
    const passwordField = button.closest('.password-field');
    const input = passwordField.querySelector('input');
    const icon = button.querySelector('i');

    if (input.type === 'password') {
      input.type = 'text';
      icon.textContent = 'visibility';
    } else {
      input.type = 'password';
      icon.textContent = 'visibility_off';
    }
  }

  initializeFormValidation() {
    const forms = document.querySelectorAll('.auth-form');
    forms.forEach((form) => {
      form.addEventListener('submit', (e) => {
        if (!form.checkValidity()) {
          e.preventDefault();
          e.stopPropagation();
        }
        form.classList.add('was-validated');
      });
    });
  }

  setupFormSubmissions() {
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleLogin(loginForm);
      });
    }

    const forgotForm = document.getElementById('forgotForm');
    if (forgotForm) {
      forgotForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await this.handleForgotPassword(forgotForm);
      });
    }
  }

  async handleLogin(form) {
    const submitBtn = form.querySelector('.btn-auth-submit');
    const originalText = submitBtn.innerHTML;
    
    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `
        <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
        Checking database status...
      `;

      // First check database connections
      try {
        const dbConnected = await checkDatabaseConnections();
        if (!dbConnected) {
          throw new Error('Unable to connect to all required services. Please try again later.');
        }
      } catch (dbError) {
        console.error('Database connection check failed:', dbError);
        throw new Error('Unable to verify database connections. Please try again later.');
      }

      submitBtn.innerHTML = `
        <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
        Signing in...
      `;

      const formData = new FormData(form);
      const data = Object.fromEntries(formData);

      const response = await fetch('http://localhost:3710/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (response.ok) {
        // Reset failed attempts on successful login
        localStorage.removeItem('failedLoginAttempts');
        submitBtn.classList.add('success');
        localStorage.setItem('token', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 500);
      } else {
        throw new Error(result.message || 'Invalid credentials');
      }
    } catch (error) {
      console.error('Login error:', error);
      submitBtn.classList.add('error');
      
      // Increment failed login attempts
      const failedAttempts = (parseInt(localStorage.getItem('failedLoginAttempts'), 10) || 0) + 1;
      localStorage.setItem('failedLoginAttempts', failedAttempts);
      
      // Show error with refresh warning if too many attempts
      if (failedAttempts >= 3) {
        this.showError(`${error.message}\nToo many failed attempts. Page will refresh in 5 seconds...`);
        setTimeout(() => {
          localStorage.removeItem('failedLoginAttempts');
          window.location.reload();
        }, 5000);
      } else {
        this.showError(error.message);
      }
      
      setTimeout(() => {
        submitBtn.classList.remove('error');
      }, 3000);
    } finally {
      if (!submitBtn.classList.contains('success')) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalText;
      }
    }
  }

  async handleForgotPassword(form) {
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    
    try {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `
        <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
        Sending...
      `;

      const formData = new FormData(form);
      const data = Object.fromEntries(formData);

      const response = await fetch('/auth/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (response.ok) {
        this.showSuccess('Password reset link sent. Please check your email.');
        form.reset();
      } else {
        throw new Error(result.message || 'Failed to send reset link');
      }
    } catch (error) {
      console.error('Forgot password error:', error);
      this.showError(error.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    }
  }

  showError(message) {
    alert(message);
  }

  showSuccess(message) {
    alert(message);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const authManager = new AuthManager();
  window.authManager = authManager;
});

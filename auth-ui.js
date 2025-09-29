import { authService } from './firebase-config.js';
const authModalHTML = `
<div class="auth-modal" id="authModal">
    <div class="auth-modal-overlay" id="authModalOverlay"></div>
    <div class="auth-modal-content">
        <div class="auth-modal-header">
            <h2 id="authModalTitle">Sign In</h2>
            <button class="auth-modal-close" id="authModalClose">
                <i data-lucide="x"></i>
            </button>
        </div>
        <div class="auth-modal-body">
            <form id="authForm">
                <div class="auth-form-group">
                    <label for="authEmail">Email</label>
                    <input type="email" id="authEmail" required>
                </div>
                <div class="auth-form-group">
                    <label for="authPassword">Password</label>
                    <input type="password" id="authPassword" required>
                </div>
                <div class="auth-form-group">
                    <button type="submit" class="auth-submit-btn" id="authSubmitBtn">
                        <span id="authSubmitText">Sign In</span>
                        <div class="auth-loading-spinner" id="authLoadingSpinner" style="display: none;">
                            <i data-lucide="loader-2"></i>
                        </div>
                    </button>
                </div>
                <div class="auth-error" id="authError" style="display: none;"></div>
            </form>
            <div class="auth-divider">
                <span>or</span>
            </div>
            <button type="button" class="google-sign-in-btn" id="googleSignInBtn">
                <svg class="google-icon" viewBox="0 0 24 24" width="20" height="20">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google
            </button>
            <div class="auth-switch">
                <span id="authSwitchText">Don't have an account?</span>
                <button type="button" class="auth-switch-btn" id="authSwitchBtn">Sign Up</button>
            </div>
        </div>
    </div>
</div>
`;

const userMenuHTML = `
<div class="user-menu" id="userMenu">
    <button class="user-menu-trigger" id="userMenuTrigger">
        <div class="user-avatar">
            <i data-lucide="user"></i>
        </div>
        <span id="userEmail">user@example.com</span>
        <div class="signed-in-indicator">
            <i data-lucide="check-circle"></i>
        </div>
        <i data-lucide="chevron-down"></i>
    </button>
    <div class="user-menu-dropdown" id="userMenuDropdown">
        <div class="user-menu-item" id="profileBtn">
            <i data-lucide="user"></i>
            <span>My Profile</span>
        </div>
        <div class="user-menu-item">
            <i data-lucide="heart"></i>
            <span>My Favorites</span>
        </div>
        <div class="user-menu-item">
            <i data-lucide="pin"></i>
            <span>My Pinned Games</span>
        </div>
        <div class="user-menu-divider"></div>
        <div class="user-menu-item" id="signOutBtn">
            <i data-lucide="log-out"></i>
            <span>Sign Out</span>
        </div>
    </div>
</div>
`;

const signInButtonHTML = `
<button class="sign-in-btn" id="signInBtn">
    <i data-lucide="user"></i>
    Sign In
</button>
`;

class AuthUI {
    constructor() {
        this.isSignUpMode = false;
        this.currentUser = null;
        this.callbacks = {
            onSignIn: [],
            onSignOut: []
        };
        
        this.init();
    }

    init() {
        this.injectStyles();
        this.createAuthElements();
        this.bindEvents();
        this.setupAuthStateListener();
    }

    injectStyles() {
        const styles = `
        <style>
        .auth-modal {
            display: none;
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            z-index: 10000;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .auth-modal.show {
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .auth-modal-overlay {
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.7);
            backdrop-filter: blur(4px);
        }

        .auth-modal-content {
            position: relative;
            background: var(--surface, #1f1d2e);
            border-radius: 12px;
            width: 90%;
            max-width: 400px;
            box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3);
            border: 1px solid var(--highlight-med, #403d52);
        }

        .auth-modal-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 24px 24px 16px;
            border-bottom: 1px solid var(--highlight-med, #403d52);
        }

        .auth-modal-header h2 {
            margin: 0;
            color: var(--text, #e0def4);
            font-size: 1.5rem;
            font-weight: 600;
        }

        .auth-modal-close {
            background: none;
            border: none;
            color: var(--muted, #6e6a86);
            cursor: pointer;
            padding: 4px;
            border-radius: 6px;
            transition: all 0.2s;
        }

        .auth-modal-close:hover {
            background: var(--highlight-low, #26233a);
            color: var(--text, #e0def4);
        }

        .auth-modal-body {
            padding: 24px;
        }

        .auth-form-group {
            margin-bottom: 20px;
        }

        .auth-form-group label {
            display: block;
            margin-bottom: 8px;
            color: var(--text, #e0def4);
            font-weight: 500;
        }

        .auth-form-group input {
            width: 100%;
            padding: 12px 16px;
            background: var(--overlay, #26233a);
            border: 1px solid var(--highlight-med, #403d52);
            border-radius: 8px;
            color: var(--text, #e0def4);
            font-size: 14px;
            transition: border-color 0.2s;
            box-sizing: border-box;
        }

        .auth-form-group input:focus {
            outline: none;
            border-color: var(--rose, #eb6f92);
        }

        .auth-submit-btn {
            width: 100%;
            padding: 12px;
            background: var(--rose, #eb6f92);
            border: none;
            border-radius: 8px;
            color: white;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
        }

        .auth-submit-btn:hover:not(:disabled) {
            background: var(--love, #eb6f92);
            transform: translateY(-1px);
        }

        .auth-submit-btn:disabled {
            opacity: 0.6;
            cursor: not-allowed;
        }

        .auth-loading-spinner {
            animation: spin 1s linear infinite;
        }

        @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }

        .auth-error {
            background: rgba(239, 68, 68, 0.1);
            border: 1px solid rgba(239, 68, 68, 0.3);
            color: #fca5a5;
            padding: 12px;
            border-radius: 8px;
            font-size: 14px;
            margin-top: 16px;
        }

        .auth-switch {
            text-align: center;
            margin-top: 24px;
            padding-top: 20px;
            border-top: 1px solid var(--highlight-med, #403d52);
        }

        .auth-switch span {
            color: var(--muted, #6e6a86);
            margin-right: 8px;
        }

        .auth-switch-btn {
            background: none;
            border: none;
            color: var(--rose, #eb6f92);
            cursor: pointer;
            font-weight: 600;
            text-decoration: underline;
        }

        .auth-switch-btn:hover {
            color: var(--love, #eb6f92);
        }

        .auth-divider {
            text-align: center;
            margin: 20px 0;
            position: relative;
        }

        .auth-divider::before {
            content: '';
            position: absolute;
            top: 50%;
            left: 0;
            right: 0;
            height: 1px;
            background: var(--highlight-med, #403d52);
        }

        .auth-divider span {
            background: var(--surface, #1f1d2e);
            color: var(--muted, #6e6a86);
            padding: 0 16px;
            font-size: 14px;
        }

        .google-sign-in-btn {
            width: 100%;
            padding: 12px;
            background: white;
            border: 1px solid #dadce0;
            border-radius: 8px;
            color: #3c4043;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 12px;
            margin-bottom: 16px;
        }

        .google-sign-in-btn:hover {
            background: #f8f9fa;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }

        .google-icon {
            flex-shrink: 0;
        }

        .user-menu {
            position: relative;
            display: inline-block;
        }

        .user-menu-trigger {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 16px;
            background: var(--surface, #1f1d2e);
            border: 1px solid var(--highlight-med, #403d52);
            border-radius: 8px;
            color: var(--text, #e0def4);
            cursor: pointer;
            transition: all 0.2s;
        }

        .user-menu-trigger:hover {
            background: var(--overlay, #26233a);
            border-color: var(--rose, #eb6f92);
        }

        .user-avatar {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            background: var(--rose, #eb6f92);
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 16px;
        }

        .signed-in-indicator {
            width: 20px;
            height: 20px;
            border-radius: 50%;
            background: var(--foam, #9ccfd8);
            display: flex;
            align-items: center;
            justify-content: center;
            color: var(--base, #191724);
            font-size: 12px;
            margin-left: auto;
            margin-right: 4px;
        }

        .user-menu-dropdown {
            position: absolute;
            top: 100%;
            right: 0;
            margin-top: 8px;
            background: var(--surface, #1f1d2e);
            border: 1px solid var(--highlight-med, #403d52);
            border-radius: 8px;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3);
            min-width: 200px;
            opacity: 0;
            visibility: hidden;
            transform: translateY(-10px);
            transition: all 0.2s;
            z-index: 1000;
        }

        .user-menu.open .user-menu-dropdown {
            opacity: 1;
            visibility: visible;
            transform: translateY(0);
        }

        .user-menu-item {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px 16px;
            color: var(--text, #e0def4);
            cursor: pointer;
            transition: background 0.2s;
        }

        .user-menu-item:hover {
            background: var(--overlay, #26233a);
        }

        .user-menu-divider {
            height: 1px;
            background: var(--highlight-med, #403d52);
            margin: 4px 0;
        }

        .sign-in-btn {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 16px;
            background: var(--rose, #eb6f92);
            border: none;
            border-radius: 8px;
            color: white;
            cursor: pointer;
            font-weight: 600;
            transition: all 0.2s;
        }

        .sign-in-btn:hover {
            background: var(--love, #eb6f92);
            transform: translateY(-1px);
        }

        .auth-required-btn {
            position: absolute;
            top: 8px;
            right: 8px;
            background: rgba(0, 0, 0, 0.7);
            border: 1px solid var(--muted, #6e6a86);
            color: var(--muted, #6e6a86);
            width: 32px;
            height: 32px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.3s ease;
            opacity: 0.6;
        }

        .auth-required-btn:hover {
            background: var(--rose, #eb6f92);
            border-color: var(--rose, #eb6f92);
            color: white;
            opacity: 1;
            transform: scale(1.1);
        }

        .auth-required-btn:first-of-type {
            right: 48px;
        }

        .control-btn.auth-required {
            opacity: 0.5;
            border-color: var(--muted, #6e6a86);
            color: var(--muted, #6e6a86);
        }

        .control-btn.auth-required:hover {
            opacity: 1;
            border-color: var(--rose, #eb6f92);
            color: var(--rose, #eb6f92);
        }

        .play-info {
            position: absolute;
            bottom: 8px;
            left: 8px;
            right: 8px;
            background: rgba(0, 0, 0, 0.8);
            border-radius: 4px;
            padding: 4px 8px;
            font-size: 12px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .play-time {
            color: var(--subtle, #908caa);
        }

        .play-count {
            color: var(--rose, #eb6f92);
            font-weight: 500;
        }

        .auth-required-message {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 40px 20px;
            text-align: center;
            background: var(--overlay, #26233a);
            border-radius: 12px;
            margin: 20px 0;
        }

        .auth-required-message .icon {
            font-size: 48px;
            color: var(--muted, #6e6a86);
            margin-bottom: 16px;
        }

        .auth-required-message h3 {
            color: var(--text, #e0def4);
            margin-bottom: 8px;
        }

        .auth-required-message p {
            color: var(--muted, #6e6a86);
            margin-bottom: 20px;
        }
        </style>
        `;
        
        document.head.insertAdjacentHTML('beforeend', styles);
    }

    createAuthElements() {
        document.body.insertAdjacentHTML('beforeend', authModalHTML);
        
        if (window.lucide) {
            lucide.createIcons();
        }
    }

    bindEvents() {
        const modal = document.getElementById('authModal');
        const overlay = document.getElementById('authModalOverlay');
        const closeBtn = document.getElementById('authModalClose');
        const form = document.getElementById('authForm');
        const switchBtn = document.getElementById('authSwitchBtn');

        overlay.addEventListener('click', () => this.hideModal());
        closeBtn.addEventListener('click', () => this.hideModal());
        
        form.addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        switchBtn.addEventListener('click', () => this.toggleMode());

        const googleSignInBtn = document.getElementById('googleSignInBtn');
        googleSignInBtn.addEventListener('click', () => this.handleGoogleSignIn());

        const emailInput = document.getElementById('authEmail');
        const passwordInput = document.getElementById('authPassword');
        
        emailInput.addEventListener('blur', () => this.validateEmailInput());
        passwordInput.addEventListener('input', () => this.validatePasswordInput());

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal.classList.contains('show')) {
                this.hideModal();
            }
        });
    }

    setupAuthStateListener() {
        authService.onAuthStateChange((user) => {
            this.currentUser = user;
            this.updateUI();
            
            if (user) {
                this.callbacks.onSignIn.forEach(callback => callback(user));
            } else {
                this.callbacks.onSignOut.forEach(callback => callback());
            }
        });
    }

    updateUI() {
    }

    showModal(isSignUp = false) {
        this.isSignUpMode = isSignUp;
        this.updateModalMode();
        document.getElementById('authModal').classList.add('show');
        document.getElementById('authEmail').focus();
    }

    hideModal() {
        document.getElementById('authModal').classList.remove('show');
        this.clearForm();
        this.hideError();
    }

    toggleMode() {
        this.isSignUpMode = !this.isSignUpMode;
        this.updateModalMode();
        this.clearForm();
        this.hideError();
    }

    updateModalMode() {
        const title = document.getElementById('authModalTitle');
        const submitText = document.getElementById('authSubmitText');
        const switchText = document.getElementById('authSwitchText');
        const switchBtn = document.getElementById('authSwitchBtn');
        const googleBtn = document.getElementById('googleSignInBtn');

        if (this.isSignUpMode) {
            title.textContent = 'Create Account';
            submitText.textContent = 'Sign Up';
            switchText.textContent = 'Already have an account?';
            switchBtn.textContent = 'Sign In';
            googleBtn.innerHTML = `
                <svg class="google-icon" viewBox="0 0 24 24" width="20" height="20">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Sign up with Google
            `;
        } else {
            title.textContent = 'Sign In';
            submitText.textContent = 'Sign In';
            switchText.textContent = "Don't have an account?";
            switchBtn.textContent = 'Sign Up';
            googleBtn.innerHTML = `
                <svg class="google-icon" viewBox="0 0 24 24" width="20" height="20">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google
            `;
        }
    }

    async handleFormSubmit(e) {
        e.preventDefault();
        
        const email = document.getElementById('authEmail').value.trim();
        const password = document.getElementById('authPassword').value;
        
        if (!this.validateEmail(email)) {
            this.showError('Please enter a valid email address');
            return;
        }

        if (password.length < 6) {
            this.showError('Password must be at least 6 characters long');
            return;
        }
        
        this.showLoading(true);
        this.hideError();

        let result;
        if (this.isSignUpMode) {
            result = await authService.signUp(email, password);
        } else {
            result = await authService.signIn(email, password);
        }

        this.showLoading(false);

        if (result.success) {
            this.hideModal();
        } else {
            this.showError(result.error);
        }
    }

    async handleGoogleSignIn() {
        this.showLoading(true);
        this.hideError();

        const result = await authService.signInWithGoogle();

        this.showLoading(false);

        if (result.success) {
            this.hideModal();
        } else {
            this.showError(result.error);
        }
    }

    validateEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    validateEmailInput() {
        const emailInput = document.getElementById('authEmail');
        const email = emailInput.value.trim();
        
        if (email && !this.validateEmail(email)) {
            emailInput.style.borderColor = '#ef4444';
            this.showError('Please enter a valid email address');
        } else {
            emailInput.style.borderColor = '';
            this.hideError();
        }
    }

    validatePasswordInput() {
        const passwordInput = document.getElementById('authPassword');
        const password = passwordInput.value;
        
        if (password && password.length < 6) {
            passwordInput.style.borderColor = '#ef4444';
        } else {
            passwordInput.style.borderColor = '';
        }
    }

    showLoading(show) {
        const submitBtn = document.getElementById('authSubmitBtn');
        const submitText = document.getElementById('authSubmitText');
        const spinner = document.getElementById('authLoadingSpinner');

        submitBtn.disabled = show;
        submitText.style.display = show ? 'none' : 'block';
        spinner.style.display = show ? 'block' : 'none';

        if (window.lucide && show) {
            lucide.createIcons();
        }
    }

    showError(message) {
        const errorEl = document.getElementById('authError');
        errorEl.textContent = message;
        errorEl.style.display = 'block';
    }

    hideError() {
        document.getElementById('authError').style.display = 'none';
    }

    clearForm() {
        document.getElementById('authEmail').value = '';
        document.getElementById('authPassword').value = '';
    }

    createSignInButton(container) {
        container.innerHTML = signInButtonHTML;
        const btn = container.querySelector('#signInBtn');
        btn.addEventListener('click', () => this.showModal(false));
        
        if (window.lucide) {
            lucide.createIcons();
        }
        
        return btn;
    }

    createUserMenu(container) {
        container.innerHTML = userMenuHTML;
        
        const trigger = container.querySelector('#userMenuTrigger');
        const dropdown = container.querySelector('#userMenuDropdown');
        const userMenu = container.querySelector('#userMenu');
        const signOutBtn = container.querySelector('#signOutBtn');
        const profileBtn = container.querySelector('#profileBtn');
        const userEmail = container.querySelector('#userEmail');
        const userAvatar = container.querySelector('.user-avatar');

        if (this.currentUser) {
            userEmail.textContent = this.currentUser.email;
            
            if (this.currentUser.photoURL) {
                userAvatar.innerHTML = `<img src="${this.currentUser.photoURL}" alt="Profile" style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover;">`;
            }
        }

        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            userMenu.classList.toggle('open');
        });

        document.addEventListener('click', () => {
            userMenu.classList.remove('open');
        });

        signOutBtn.addEventListener('click', async () => {
            await authService.signOut();
            userMenu.classList.remove('open');
        });

        profileBtn.addEventListener('click', () => {
            window.location.href = 'profile.html';
        });

        if (window.lucide) {
            lucide.createIcons();
        }

        return userMenu;
    }

    createAuthRequiredMessage(container, feature = 'this feature') {
        container.innerHTML = `
            <div class="auth-required-message">
                <div class="icon">
                    <i data-lucide="lock"></i>
                </div>
                <h3>Sign In Required</h3>
                <p>You need to sign in to use ${feature}</p>
                <button class="sign-in-btn" id="authRequiredSignIn">
                    <i data-lucide="user"></i>
                    Sign In
                </button>
            </div>
        `;

        const btn = container.querySelector('#authRequiredSignIn');
        btn.addEventListener('click', () => this.showModal(false));

        if (window.lucide) {
            lucide.createIcons();
        }
    }

    onSignIn(callback) {
        this.callbacks.onSignIn.push(callback);
    }

    onSignOut(callback) {
        this.callbacks.onSignOut.push(callback);
    }

    isSignedIn() {
        return authService.isSignedIn();
    }

    getCurrentUser() {
        return authService.getCurrentUser();
    }

    async signOut() {
        return await authService.signOut();
    }
}

export const authUI = new AuthUI();

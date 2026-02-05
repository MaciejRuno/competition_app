import * as apiClient from './apiClient';

const AUTH_KEY = 'registered_user';

// Event listeners for auth state changes
const authStateListeners = new Set();

// Track if storage event listener is initialized
let storageListenerInitialized = false;

/**
 * Initialize storage event listener for cross-tab synchronization
 * @private
 */
const initStorageListener = () => {
    if (typeof window === 'undefined' || storageListenerInitialized) return;
    
    window.addEventListener('storage', (event) => {
        if (event.key === AUTH_KEY) {
            // Auth state changed in another tab
            const user = event.newValue ? JSON.parse(event.newValue) : null;
            authStateListeners.forEach(callback => {
                try {
                    callback(user);
                } catch (error) {
                    console.error('Auth state change listener error:', error);
                }
            });
        }
    });
    
    storageListenerInitialized = true;
};

/**
 * AuthService - Handles user registration, login, and session management
 * Allows users to reserve nicknames for use across competitions
 */
class AuthService {
    static BASE_URL = '/auth';

    /**
     * Subscribe to auth state changes
     * @param {Function} callback - Called when auth state changes
     * @returns {Function} Unsubscribe function
     */
    static onAuthStateChange(callback) {
        initStorageListener();
        authStateListeners.add(callback);
        return () => authStateListeners.delete(callback);
    }

    /**
     * Notify all listeners of auth state change
     * @private
     */
    static _notifyAuthStateChange() {
        const user = this.getCurrentUser();
        authStateListeners.forEach(callback => {
            try {
                callback(user);
            } catch (error) {
                console.error('Auth state change listener error:', error);
            }
        });
    }

    /**
     * Register a new user to reserve a nickname
     * @param {string} nickname - Desired nickname
     * @param {string} password - User password
     * @param {string} email - Optional email
     * @returns {Promise<Object>} Registration result with user data
     */
    static async register(nickname, password, email = null) {
        try {
            const data = await apiClient.post(`${this.BASE_URL}/register`, {
                nickname,
                password,
                email
            });

            // Store user in session
            if (data.user) {
                this.setCurrentUser(data.user);
                this._notifyAuthStateChange();
            }

            return data;
        } catch (error) {
            console.error('Registration error:', error);
            throw error;
        }
    }

    /**
     * Login with nickname and password
     * @param {string} nickname - User nickname
     * @param {string} password - User password
     * @returns {Promise<Object>} Login result with user data
     */
    static async login(nickname, password) {
        try {
            const data = await apiClient.post(`${this.BASE_URL}/login`, {
                nickname,
                password
            });

            // Store user in session
            if (data.user) {
                this.setCurrentUser(data.user);
                this._notifyAuthStateChange();
            }

            return data;
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        }
    }

    /**
     * Logout the current user
     */
    static logout() {
        localStorage.removeItem(AUTH_KEY);
        this._notifyAuthStateChange();
    }

    /**
     * Get the current logged-in user
     * @returns {Object|null} Current user or null if not logged in
     */
    static getCurrentUser() {
        try {
            const userJson = localStorage.getItem(AUTH_KEY);
            return userJson ? JSON.parse(userJson) : null;
        } catch {
            return null;
        }
    }

    /**
     * Set the current user in local storage
     * @param {Object} user - User data
     */
    static setCurrentUser(user) {
        localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    }

    /**
     * Check if a nickname is registered
     * @param {string} nickname - Nickname to check
     * @returns {Promise<Object>} Check result
     */
    static async checkNickname(nickname) {
        try {
            const data = await apiClient.get(`${this.BASE_URL}/check/${encodeURIComponent(nickname)}`);
            return data;
        } catch (error) {
            console.error('Check nickname error:', error);
            throw error;
        }
    }

    /**
     * Verify credentials for a reserved nickname
     * Used when joining a competition with a reserved nickname
     * @param {string} nickname - User nickname
     * @param {string} password - User password
     * @returns {Promise<Object>} Verification result
     */
    static async verifyCredentials(nickname, password) {
        try {
            const data = await apiClient.post(`${this.BASE_URL}/verify`, {
                nickname,
                password
            });
            return data;
        } catch (error) {
            console.error('Verify credentials error:', error);
            throw error;
        }
    }

    /**
     * Check if user is logged in
     * @returns {boolean}
     */
    static isLoggedIn() {
        return this.getCurrentUser() !== null;
    }

    /**
     * Get the current user's nickname
     * @returns {string|null}
     */
    static getCurrentNickname() {
        const user = this.getCurrentUser();
        return user ? user.nickname : null;
    }
}

export default AuthService;

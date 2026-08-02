/**
 * Auth Utility
 * Handles token management, API requests, and authentication checks
 */

const API_BASE = '/api';

class Auth {
    static getToken() {
        return localStorage.getItem('token');
    }

    static getUser() {
        const userStr = localStorage.getItem('user');
        return userStr ? JSON.parse(userStr) : null;
    }

    static checkAuth(requiredRole = null) {
        const token = this.getToken();
        const user = this.getUser();

        if (!token || !user) {
            window.location.href = '/index.html';
            return false;
        }

        if (requiredRole && user.role !== requiredRole) {
            alert('Access Denied: You do not have permission to view this page.');
            this.redirectBasedOnRole(user.role);
            return false;
        }
        
        return user;
    }

    static redirectBasedOnRole(role) {
        switch (role) {
            case 'admin':
                window.location.href = '/admin-dashboard.html';
                break;
            case 'doctor':
                window.location.href = '/doctor-dashboard.html';
                break;
            case 'patient':
                window.location.href = '/patient-dashboard.html';
                break;
            default:
                window.location.href = '/index.html';
        }
    }

    static logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/index.html';
    }

    static async fetchAPI(endpoint, options = {}) {
        const token = this.getToken();
        
        const headers = {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetch(`${API_BASE}${endpoint}`, {
                ...options,
                headers
            });

            // Handle Unauthorized (token expired)
            if (response.status === 401) {
                alert('Session expired. Please login again.');
                this.logout();
                return null;
            }

            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Something went wrong');
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    static populateUserInfo() {
        const user = this.getUser();
        if (!user) return;
        
        const nameEls = document.querySelectorAll('.user-name');
        const roleEls = document.querySelectorAll('.user-role');
        const avatarEls = document.querySelectorAll('.avatar');

        nameEls.forEach(el => el.textContent = user.name);
        roleEls.forEach(el => el.textContent = user.role);
        avatarEls.forEach(el => el.textContent = user.name.charAt(0).toUpperCase());
    }
}

// Global logout handler
document.addEventListener('DOMContentLoaded', () => {
    const logoutBtns = document.querySelectorAll('.logout-btn');
    logoutBtns.forEach(btn => {
        btn.addEventListener('click', () => Auth.logout());
    });
});

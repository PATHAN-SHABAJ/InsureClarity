import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json'
    }
});

// Add auth token to every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Handle auth errors globally
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            if (window.location.pathname !== '/') {
                window.location.href = '/';
            }
        }
        return Promise.reject(error);
    }
);

// Auth API
export const authAPI = {
    register: (data) => api.post('/auth/register', data),
    login: (data) => api.post('/auth/login', data),
    getMe: () => api.get('/auth/me')
};

// Policy API
export const policyAPI = {
    upload: (formData) => api.post('/policies/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    }),
    getAll: () => api.get('/policies'),
    getOne: (id) => api.get(`/policies/${id}`),
    getFileUrl: (id) => `${API_BASE_URL}/policies/${id}/file`
};

// Admin API
export const adminAPI = {
    getPolicies: () => api.get('/admin/policies'),
    getUsers: () => api.get('/admin/users'),
    getPolicy: (id) => api.get(`/admin/policies/${id}`),
    deletePolicy: (id) => api.delete(`/admin/policies/${id}`),
    regenerateSummary: (id) => api.post(`/admin/policies/${id}/regenerate`),
    getStats: () => api.get('/admin/stats')
};

export default api;

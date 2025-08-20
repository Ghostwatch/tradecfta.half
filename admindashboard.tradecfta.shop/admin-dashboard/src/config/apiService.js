const axios = require('axios');
const createError = require('http-errors');
const logger = require('../utils/logger');

// Create axios instances for each microservice
const createApiService = (baseURL) => {
    const instance = axios.create({
        baseURL,
        timeout: 10000,
        headers: {
            'Content-Type': 'application/json'
        }
    });

    // Request interceptor
    instance.interceptors.request.use(
        (config) => {
            // Get token from cookie or localStorage
            const token = document.cookie.replace(/(?:(?:^|.*;\s*)authToken\s*=\s*([^;]*).*$)|^.*$/, "$1");
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
            return config;
        },
        (error) => {
            return Promise.reject(error);
        }
    );

    // Response interceptor
    instance.interceptors.response.use(
        (response) => response,
        async (error) => {
            const originalRequest = error.config;

            // Handle token expiration
            if (error.response.status === 401 && !originalRequest._retry) {
                originalRequest._retry = true;

                try {
                    // Attempt to refresh token
                    const response = await axios.post('/auth/refresh-token');
                    const { token } = response.data;

                    // Update token in cookie
                    document.cookie = `authToken=${token}; path=/; max-age=86400`;

                    // Retry original request
                    originalRequest.headers.Authorization = `Bearer ${token}`;
                    return instance(originalRequest);
                } catch (refreshError) {
                    // Redirect to login if refresh fails
                    window.location.href = '/auth/login';
                    return Promise.reject(refreshError);
                }
            }

            // Handle other errors
            return Promise.reject(error);
        }
    );

    return instance;
};

// Create API service instances
const apiServices = {
    users: createApiService(process.env.USERS_API_URL),
    blog: createApiService(process.env.BLOG_API_URL),
    manufacturers: createApiService(process.env.MANUFACTURERS_API_URL),
    orders: createApiService(process.env.ORDERS_API_URL),
    ads: createApiService(process.env.ADS_API_URL),
    logistics: createApiService(process.env.LOGISTICS_API_URL)
};

// Error handler utility
const handleApiError = (error) => {
    if (error.response) {
        // Server responded with error
        const { status, data } = error.response;
        
        switch (status) {
            case 400:
                return {
                    type: 'ValidationError',
                    message: data.message || 'Invalid input data',
                    errors: data.errors
                };
            case 401:
                return {
                    type: 'AuthenticationError',
                    message: 'Authentication required'
                };
            case 403:
                return {
                    type: 'AuthorizationError',
                    message: 'Access denied'
                };
            case 404:
                return {
                    type: 'NotFoundError',
                    message: data.message || 'Resource not found'
                };
            case 429:
                return {
                    type: 'RateLimitError',
                    message: 'Too many requests'
                };
            default:
                return {
                    type: 'ServerError',
                    message: 'Internal server error'
                };
        }
    } else if (error.request) {
        // Request made but no response
        return {
            type: 'NetworkError',
            message: 'Network error occurred'
        };
    } else {
        // Error setting up request
        return {
            type: 'SetupError',
            message: error.message
        };
    }
};

// Response formatter utility
const formatApiResponse = (response) => {
    return {
        success: true,
        data: response.data,
        meta: response.headers['x-pagination'] ? JSON.parse(response.headers['x-pagination']) : null
    };
};

module.exports = {
    apiServices,
    handleApiError,
    formatApiResponse
};

// User API Interface

/**
 * @typedef {Object} User
 * @property {string} id - The unique identifier for the user
 * @property {string} firstName - User's first name
 * @property {string} lastName - User's last name
 * @property {string} email - User's email address
 * @property {string} phoneNumber - User's phone number (optional)
 * @property {('user'|'admin'|'vendor')} role - User's role in the system
 * @property {('active'|'inactive'|'suspended')} status - User's status
 * @property {boolean} emailVerified - Whether the user's email is verified
 * @property {string} lastLoginAt - Timestamp of user's last login
 * @property {string} createdAt - Timestamp when the user was created
 * @property {string} updatedAt - Timestamp when the user was last updated
 */

/**
 * @typedef {Object} Pagination
 * @property {number} total - Total number of items
 * @property {number} page - Current page number
 * @property {number} limit - Items per page
 * @property {number} pages - Total number of pages
 */

/**
 * @typedef {Object} UsersResponse
 * @property {User[]} items - Array of users
 * @property {Pagination} pagination - Pagination information
 */

/**
 * Get all users
 * @route GET /api/users
 * @param {Object} params - Query parameters
 * @param {number} [params.page=1] - Page number
 * @param {number} [params.limit=10] - Items per page
 * @param {string} [params.search] - Search term
 * @param {('user'|'admin'|'vendor')} [params.role] - Filter by role
 * @param {('active'|'inactive'|'suspended')} [params.status] - Filter by status
 * @returns {Promise<UsersResponse>} Users list with pagination
 */
async function getUsers(params = {}) {
    const response = await fetch('/api/users?' + new URLSearchParams(params));
    if (!response.ok) throw new Error('Failed to fetch users');
    return response.json();
}

/**
 * Get user by ID
 * @route GET /api/users/{id}
 * @param {string} id - User ID
 * @returns {Promise<User>} User details
 */
async function getUser(id) {
    const response = await fetch(`/api/users/${id}`);
    if (!response.ok) throw new Error('Failed to fetch user');
    return response.json();
}

/**
 * Create new user
 * @route POST /api/users
 * @param {Object} userData - User data
 * @param {string} userData.firstName - User's first name
 * @param {string} userData.lastName - User's last name
 * @param {string} userData.email - User's email address
 * @param {string} [userData.phoneNumber] - User's phone number
 * @param {string} userData.password - User's password
 * @param {('user'|'admin'|'vendor')} userData.role - User's role
 * @param {('active'|'inactive'|'suspended')} userData.status - User's status
 * @returns {Promise<{message: string, userId: string}>} Creation confirmation
 */
async function createUser(userData) {
    const response = await fetch('/api/users', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(userData)
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create user');
    }
    return response.json();
}

/**
 * Update user
 * @route PUT /api/users/{id}
 * @param {string} id - User ID
 * @param {Object} updates - User data to update
 * @param {string} [updates.firstName] - User's first name
 * @param {string} [updates.lastName] - User's last name
 * @param {string} [updates.email] - User's email address
 * @param {string} [updates.phoneNumber] - User's phone number
 * @param {('user'|'admin'|'vendor')} [updates.role] - User's role
 * @param {('active'|'inactive'|'suspended')} [updates.status] - User's status
 * @returns {Promise<{message: string, userId: string}>} Update confirmation
 */
async function updateUser(id, updates) {
    const response = await fetch(`/api/users/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(updates)
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update user');
    }
    return response.json();
}

/**
 * Delete user
 * @route DELETE /api/users/{id}
 * @param {string} id - User ID
 * @returns {Promise<{message: string, userId: string}>} Deletion confirmation
 */
async function deleteUser(id) {
    const response = await fetch(`/api/users/${id}`, {
        method: 'DELETE'
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to delete user');
    }
    return response.json();
}

/**
 * Reset user's password
 * @route POST /api/users/{id}/reset-password
 * @param {string} id - User ID
 * @param {Object} data - Password data
 * @param {string} data.newPassword - New password
 * @returns {Promise<{message: string, userId: string}>} Reset confirmation
 */
async function resetUserPassword(id, { newPassword }) {
    const response = await fetch(`/api/users/${id}/reset-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ newPassword })
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to reset password');
    }
    return response.json();
}

/**
 * Verify user's email
 * @route POST /api/users/{id}/verify-email
 * @param {string} id - User ID
 * @returns {Promise<{message: string, userId: string}>} Verification confirmation
 */
async function verifyUserEmail(id) {
    const response = await fetch(`/api/users/${id}/verify-email`, {
        method: 'POST'
    });
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to verify email');
    }
    return response.json();
}

// Export all functions
export {
    getUsers,
    getUser,
    createUser,
    updateUser,
    deleteUser,
    resetUserPassword,
    verifyUserEmail
};

// Users List Management JavaScript

document.addEventListener('DOMContentLoaded', () => {
    initializeUsersManagement();
    setupEventListeners();
});

// Initialize Users Management
function initializeUsersManagement() {
    initializeSelect2();
    initializeDataTable();
}

// Setup Event Listeners
function setupEventListeners() {
    // Filter form submission
    document.getElementById('userFilters').addEventListener('submit', (e) => {
        e.preventDefault();
        applyFilters();
    });

    // Auto-filter on select changes
    document.querySelectorAll('#userFilters select').forEach(select => {
        select.addEventListener('change', () => {
            applyFilters();
        });
    });

    // Search input with debounce
    const searchInput = document.querySelector('#userFilters input[name="search"]');
    let debounceTimer;
    searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            applyFilters();
        }, 500);
    });
}

// Initialize Select2 for Enhanced Dropdowns
function initializeSelect2() {
    if (typeof $.fn.select2 !== 'undefined') {
        $('#userFilters select').select2({
            width: '100%'
        });
    }
}

// Initialize DataTable
function initializeDataTable() {
    if (typeof $.fn.DataTable !== 'undefined') {
        $('.table').DataTable({
            serverSide: true,
            processing: true,
            ajax: {
                url: '/api/users',
                data: function (d) {
                    const filters = new FormData(document.getElementById('userFilters'));
                    for (let [key, value] of filters.entries()) {
                        d[key] = value;
                    }
                }
            }
        });
    }
}

// Apply Filters
async function applyFilters() {
    const filters = new FormData(document.getElementById('userFilters'));
    const queryString = new URLSearchParams(filters).toString();
    
    try {
        const response = await fetch(`/api/users?${queryString}`);
        const data = await response.json();
        
        if (data.success) {
            updateUsersDisplay(data.users);
            updatePagination(data.pagination);
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error applying filters:', error);
        showErrorNotification('Failed to apply filters');
    }
}

// View User Details
async function viewUser(userId) {
    try {
        const response = await fetch(`/api/users/${userId}`);
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('userDetails').innerHTML = generateUserDetailsHTML(data.user);
            new bootstrap.Modal(document.getElementById('userDetailsModal')).show();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error viewing user:', error);
        showErrorNotification('Failed to load user details');
    }
}

// Edit User
function editUser(userId) {
    window.location.href = `/users/edit/${userId}`;
}

// Toggle User Status
async function toggleUserStatus(userId) {
    if (!confirm('Are you sure you want to change this user\'s status?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/users/${userId}/toggle-status`, {
            method: 'POST'
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('User status updated successfully');
            applyFilters(); // Refresh the display
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error toggling user status:', error);
        showErrorNotification('Failed to update user status');
    }
}

// Save User
async function saveUser() {
    const form = document.getElementById('addUserForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const formData = new FormData(form);
    try {
        const response = await fetch('/api/users', {
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('User added successfully');
            bootstrap.Modal.getInstance(document.getElementById('addUserModal')).hide();
            form.reset();
            applyFilters(); // Refresh the display
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error saving user:', error);
        showErrorNotification('Failed to save user');
    }
}

// Export Users
function exportUsers() {
    const filters = new FormData(document.getElementById('userFilters'));
    const queryString = new URLSearchParams(filters).toString();
    window.location.href = `/api/users/export?${queryString}`;
}

// Generate User Details HTML
function generateUserDetailsHTML(user) {
    return `
        <div class="user-details">
            <div class="row">
                <div class="col-md-4">
                    <div class="text-center mb-4">
                        <img src="${user.profile_picture_url}" class="rounded-circle img-thumbnail" width="150" height="150" alt="${user.display_name}">
                        <h5 class="mt-3 mb-1">${user.display_name}</h5>
                        <p class="text-muted">${user.user_type}</p>
                    </div>
                    <div class="info-group">
                        <h6>Contact Information</h6>
                        <p><i class="material-icons">email</i> ${user.email_address}</p>
                        <p><i class="material-icons">phone</i> ${user.primary_phone || 'N/A'}</p>
                        <p><i class="material-icons">language</i> ${user.website_url || 'N/A'}</p>
                    </div>
                </div>
                <div class="col-md-8">
                    <div class="info-group mb-4">
                        <h6>Company Information</h6>
                        <table class="table table-sm">
                            <tr>
                                <th>Company Name</th>
                                <td>${user.company_name || 'N/A'}</td>
                            </tr>
                            <tr>
                                <th>Registration Number</th>
                                <td>${user.company_registration_number || 'N/A'}</td>
                            </tr>
                            <tr>
                                <th>Industry Type</th>
                                <td>${user.industry_type || 'N/A'}</td>
                            </tr>
                            <tr>
                                <th>Company Size</th>
                                <td>${user.company_size || 'N/A'}</td>
                            </tr>
                        </table>
                    </div>
                    <div class="info-group mb-4">
                        <h6>Account Information</h6>
                        <table class="table table-sm">
                            <tr>
                                <th>Account Status</th>
                                <td><span class="badge bg-${user.statusColor}">${user.account_status}</span></td>
                            </tr>
                            <tr>
                                <th>Email Verified</th>
                                <td>${user.email_verified ? '<i class="material-icons text-success">check_circle</i> Yes' : '<i class="material-icons text-warning">pending</i> No'}</td>
                            </tr>
                            <tr>
                                <th>Join Date</th>
                                <td>${formatDate(user.created_at)}</td>
                            </tr>
                            <tr>
                                <th>Last Login</th>
                                <td>${formatDate(user.last_login_at)}</td>
                            </tr>
                        </table>
                    </div>
                    <div class="info-group">
                        <h6>Business Address</h6>
                        <p>${user.business_address || 'N/A'}</p>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Format Date Helper
function formatDate(dateString) {
    if (!dateString) return 'Never';
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
}

// Show Success Notification
function showSuccessNotification(message) {
    Toastify({
        text: message,
        duration: 3000,
        gravity: "top",
        position: 'right',
        backgroundColor: "#4caf50",
        stopOnFocus: true
    }).showToast();
}

// Show Error Notification
function showErrorNotification(message) {
    Toastify({
        text: message,
        duration: 3000,
        gravity: "top",
        position: 'right',
        backgroundColor: "#f44336",
        stopOnFocus: true
    }).showToast();
}

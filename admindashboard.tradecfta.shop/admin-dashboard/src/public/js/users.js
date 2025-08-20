// Users Management JavaScript

document.addEventListener('DOMContentLoaded', () => {
    initializeUserManagement();
    setupEventListeners();
});

// Initialize User Management
function initializeUserManagement() {
    // Initialize any third-party plugins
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

    // Search input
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
                    // Add filter parameters
                    const filters = new FormData(document.getElementById('userFilters'));
                    for (let [key, value] of filters.entries()) {
                        d[key] = value;
                    }
                }
            },
            columns: [
                { data: 'id' },
                { data: 'name' },
                { data: 'type' },
                { data: 'email' },
                { data: 'country' },
                { data: 'status' },
                { data: 'joinedDate' },
                { data: null, orderable: false }
            ],
            columnDefs: [{
                targets: -1,
                render: function (data, type, row) {
                    return `
                        <div class="btn-group">
                            <button class="btn btn-sm btn-outline-primary" onclick="viewUser('${row.id}')">
                                <i class="material-icons">visibility</i>
                            </button>
                            <button class="btn btn-sm btn-outline-success" onclick="editUser('${row.id}')">
                                <i class="material-icons">edit</i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger" onclick="deleteUser('${row.id}')">
                                <i class="material-icons">delete</i>
                            </button>
                        </div>
                    `;
                }
            }]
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
            updateUsersTable(data.users);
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

// Delete User
async function deleteUser(userId) {
    if (!confirm('Are you sure you want to delete this user?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/users/${userId}`, {
            method: 'DELETE'
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('User deleted successfully');
            applyFilters(); // Refresh the table
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error deleting user:', error);
        showErrorNotification('Failed to delete user');
    }
}

// Save New User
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
            applyFilters(); // Refresh the table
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
        <div class="user-profile">
            <div class="text-center mb-4">
                <img src="${user.avatar}" class="rounded-circle mb-2" width="128">
                <h4>${user.name}</h4>
                <span class="badge bg-${user.typeColor}">${user.type}</span>
            </div>
            
            <div class="row g-3">
                <div class="col-md-6">
                    <label class="fw-bold">Email</label>
                    <p>${user.email}</p>
                </div>
                <div class="col-md-6">
                    <label class="fw-bold">Phone</label>
                    <p>${user.phone || 'N/A'}</p>
                </div>
                <div class="col-md-6">
                    <label class="fw-bold">Country</label>
                    <p>${user.country}</p>
                </div>
                <div class="col-md-6">
                    <label class="fw-bold">Status</label>
                    <p><span class="badge bg-${user.statusColor}">${user.status}</span></p>
                </div>
                <div class="col-12">
                    <label class="fw-bold">Address</label>
                    <p>${user.address || 'N/A'}</p>
                </div>
                <div class="col-md-6">
                    <label class="fw-bold">Joined Date</label>
                    <p>${formatDate(user.joinedDate)}</p>
                </div>
                <div class="col-md-6">
                    <label class="fw-bold">Last Login</label>
                    <p>${formatDate(user.lastLogin)}</p>
                </div>
            </div>

            <hr>

            <div class="row g-3">
                <div class="col-md-4">
                    <div class="card">
                        <div class="card-body text-center">
                            <h5>${user.stats.orders}</h5>
                            <p class="mb-0">Total Orders</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card">
                        <div class="card-body text-center">
                            <h5>${formatCurrency(user.stats.totalSpent)}</h5>
                            <p class="mb-0">Total Spent</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card">
                        <div class="card-body text-center">
                            <h5>${user.stats.reviews}</h5>
                            <p class="mb-0">Reviews</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Utility Functions
function formatDate(date) {
    return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
}

function formatCurrency(value) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(value);
}

function showSuccessNotification(message) {
    // Implement your preferred notification system
    alert(message);
}

function showErrorNotification(message) {
    // Implement your preferred notification system
    alert(message);
}

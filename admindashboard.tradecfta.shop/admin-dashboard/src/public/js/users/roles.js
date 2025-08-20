// Role Management
class RoleManager {
    constructor() {
        this.selectedRoleId = null;
        this.selectedUsers = new Map();
        this.initializeRoleManagement();
        this.setupEventListeners();
    }

    initializeRoleManagement() {
        this.initializeSearchUsers();
        this.initializeFormValidation();
        
        // Set initial selected role if any
        const selectedRole = document.querySelector('.role-list .list-group-item.active');
        if (selectedRole) {
            this.selectedRoleId = selectedRole.dataset.roleId;
        }
    }

    setupEventListeners() {
        // Add Role Form
        document.getElementById('addRoleForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleAddRole(e.target);
        });

        // Role Permissions Form
        document.getElementById('rolePermissionsForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleSavePermissions(e.target);
        });

        // Add User to Role Form
        document.getElementById('addUserToRoleForm')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleAddUsersToRole(e.target);
        });

        // Search input for users
        document.getElementById('userSearch')?.addEventListener('input', this.debounce((e) => {
            this.searchUsers(e.target.value);
        }, 300));
    }

    // Initialize user search functionality
    initializeSearchUsers() {
        const searchInput = document.getElementById('userSearch');
        const searchResults = document.getElementById('userSearchResults');
        const selectedUsersContainer = document.getElementById('selectedUsers');

        if (searchResults) {
            searchResults.addEventListener('click', (e) => {
                const userItem = e.target.closest('.list-group-item');
                if (userItem) {
                    const userId = userItem.dataset.userId;
                    const userName = userItem.textContent.trim();
                    this.addSelectedUser(userId, userName);
                    searchInput.value = '';
                    searchResults.innerHTML = '';
                }
            });
        }
    }

    // Form validation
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

    // Handle selecting a role
    async selectRole(roleId) {
        try {
            this.selectedRoleId = roleId;
            
            // Update UI to show selected role
            document.querySelectorAll('.role-list .list-group-item').forEach(item => {
                item.classList.remove('active');
                if (item.dataset.roleId === roleId) {
                    item.classList.add('active');
                }
            });

            // Fetch and display role details
            await this.loadRoleDetails(roleId);
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    // Load role details
    async loadRoleDetails(roleId) {
        try {
            const response = await fetch(`/api/roles/${roleId}`);
            const data = await response.json();

            if (data.success) {
                this.updateRoleDetails(data.role);
                this.updatePermissions(data.role.permissions);
                this.updateRoleUsers(data.role.users);
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification('Failed to load role details');
        }
    }

    // Update role details in UI
    updateRoleDetails(role) {
        const header = document.querySelector('.card-header h5');
        if (header) {
            header.innerHTML = `
                ${role.name} Permissions
                ${role.is_system_role ? '<span class="badge bg-primary">System Role</span>' : ''}
            `;
        }

        const description = document.querySelector('.card-header p');
        if (description) {
            description.textContent = role.description;
        }
    }

    // Update permissions display
    updatePermissions(permissions) {
        permissions.forEach(permission => {
            const checkbox = document.querySelector(`input[name="permissions"][value="${permission.id}"]`);
            if (checkbox) {
                checkbox.checked = permission.granted;
            }
        });

        this.updateGroupCheckboxes();
    }

    // Update role users display
    updateRoleUsers(users) {
        const tbody = document.querySelector('.table tbody');
        if (tbody) {
            tbody.innerHTML = users.map(user => `
                <tr>
                    <td>
                        <div class="d-flex align-items-center">
                            <img src="${user.profile_picture_url}" alt="" class="rounded-circle me-2" width="32">
                            <div>
                                <h6 class="mb-0">${user.name}</h6>
                                <small class="text-muted">${user.username}</small>
                            </div>
                        </div>
                    </td>
                    <td>${user.email}</td>
                    <td>${this.formatDate(user.assigned_date)}</td>
                    <td>
                        <button class="btn btn-light btn-sm" onclick="removeUserFromRole('${user.id}')">
                            <i class="material-icons">remove_circle</i>
                        </button>
                    </td>
                </tr>
            `).join('');
        }
    }

    // Handle adding a new role
    async handleAddRole(form) {
        try {
            const formData = new FormData(form);
            const response = await fetch('/api/roles', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: formData.get('roleName'),
                    description: formData.get('description'),
                    isAdmin: formData.get('isAdmin') === 'on'
                })
            });

            const data = await response.json();

            if (data.success) {
                window.ui.showSuccessNotification('Role created successfully');
                bootstrap.Modal.getInstance(document.getElementById('addRoleModal')).hide();
                location.reload();
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    // Handle saving role permissions
    async handleSavePermissions(form) {
        try {
            const permissions = Array.from(form.querySelectorAll('input[name="permissions"]:checked'))
                .map(input => input.value);

            const response = await fetch(`/api/roles/${this.selectedRoleId}/permissions`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ permissions })
            });

            const data = await response.json();

            if (data.success) {
                window.ui.showSuccessNotification('Permissions updated successfully');
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    // Handle adding users to role
    async handleAddUsersToRole(form) {
        try {
            const userIds = Array.from(this.selectedUsers.keys());
            
            const response = await fetch(`/api/roles/${this.selectedRoleId}/users`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ userIds })
            });

            const data = await response.json();

            if (data.success) {
                window.ui.showSuccessNotification('Users added to role successfully');
                bootstrap.Modal.getInstance(document.getElementById('addUserToRoleModal')).hide();
                this.loadRoleDetails(this.selectedRoleId);
                this.clearSelectedUsers();
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    // Handle removing a user from role
    async removeUserFromRole(userId) {
        if (!confirm('Are you sure you want to remove this user from the role?')) {
            return;
        }

        try {
            const response = await fetch(`/api/roles/${this.selectedRoleId}/users/${userId}`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (data.success) {
                window.ui.showSuccessNotification('User removed from role successfully');
                this.loadRoleDetails(this.selectedRoleId);
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    // Handle editing a role
    async editRole(roleId) {
        try {
            const response = await fetch(`/api/roles/${roleId}`);
            const data = await response.json();

            if (data.success) {
                this.showEditRoleModal(data.role);
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    // Handle deleting a role
    async deleteRole(roleId) {
        if (!confirm('Are you sure you want to delete this role? This action cannot be undone.')) {
            return;
        }

        try {
            const response = await fetch(`/api/roles/${roleId}`, {
                method: 'DELETE'
            });

            const data = await response.json();

            if (data.success) {
                window.ui.showSuccessNotification('Role deleted successfully');
                location.reload();
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            window.ui.showErrorNotification(error.message);
        }
    }

    // Search users
    async searchUsers(query) {
        if (!query.trim()) {
            document.getElementById('userSearchResults').innerHTML = '';
            return;
        }

        try {
            const response = await fetch(`/api/users/search?q=${encodeURIComponent(query)}`);
            const data = await response.json();

            if (data.success) {
                this.updateUserSearchResults(data.users);
            } else {
                throw new Error(data.message);
            }
        } catch (error) {
            console.error('Failed to search users:', error);
        }
    }

    // Update user search results
    updateUserSearchResults(users) {
        const resultsContainer = document.getElementById('userSearchResults');
        if (!resultsContainer) return;

        resultsContainer.innerHTML = users
            .filter(user => !this.selectedUsers.has(user.id))
            .map(user => `
                <div class="list-group-item list-group-item-action" data-user-id="${user.id}">
                    <div class="d-flex align-items-center">
                        <img src="${user.profile_picture_url}" alt="" class="rounded-circle me-2" width="32">
                        <div>
                            <h6 class="mb-0">${user.name}</h6>
                            <small class="text-muted">${user.email}</small>
                        </div>
                    </div>
                </div>
            `).join('');
    }

    // Add selected user
    addSelectedUser(userId, userName) {
        this.selectedUsers.set(userId, userName);
        this.updateSelectedUsersDisplay();
    }

    // Remove selected user
    removeSelectedUser(userId) {
        this.selectedUsers.delete(userId);
        this.updateSelectedUsersDisplay();
    }

    // Update selected users display
    updateSelectedUsersDisplay() {
        const container = document.getElementById('selectedUsers');
        if (!container) return;

        container.innerHTML = Array.from(this.selectedUsers.entries())
            .map(([id, name]) => `
                <span class="selected-user-tag">
                    ${name}
                    <i class="material-icons remove-user" onclick="roleManager.removeSelectedUser('${id}')">close</i>
                </span>
            `).join('');
    }

    // Clear selected users
    clearSelectedUsers() {
        this.selectedUsers.clear();
        this.updateSelectedUsersDisplay();
    }

    // Toggle group permissions
    toggleGroupPermissions(groupId) {
        const checkboxes = document.querySelectorAll(`input[data-group="${groupId}"]`);
        const groupToggle = document.querySelector(`input[onchange="toggleGroupPermissions('${groupId}')"]`);
        
        checkboxes.forEach(checkbox => {
            checkbox.checked = groupToggle.checked;
        });
    }

    // Update group checkboxes
    updateGroupCheckboxes() {
        document.querySelectorAll('.permission-group').forEach(group => {
            const groupId = group.querySelector('.permission-group-title input').dataset.group;
            const checkboxes = group.querySelectorAll(`input[data-group="${groupId}"]`);
            const groupToggle = group.querySelector('.permission-group-title input');
            
            const allChecked = Array.from(checkboxes).every(cb => cb.checked);
            groupToggle.checked = allChecked;
        });
    }

    // Utility function for date formatting
    formatDate(dateString) {
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // Utility function for debouncing
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
}

// Initialize Role Management
document.addEventListener('DOMContentLoaded', () => {
    window.roleManager = new RoleManager();
});

// Categories Management JavaScript

document.addEventListener('DOMContentLoaded', () => {
    initializeCategoriesManagement();
    setupEventListeners();
    initializeChart();
});

// Initialize Categories Management
function initializeCategoriesManagement() {
    initializeSelect2();
}

// Setup Event Listeners
function setupEventListeners() {
    // Category tree item click
    document.querySelectorAll('.category-name').forEach(item => {
        item.addEventListener('click', (e) => {
            const categoryId = e.target.closest('.category-item').dataset.categoryId;
            showCategoryDetails(categoryId);
        });
    });

    // File input change
    const imageInputs = document.querySelectorAll('input[type="file"]');
    imageInputs.forEach(input => {
        input.addEventListener('change', previewImage);
    });
}

// Initialize Chart
function initializeChart() {
    const ctx = document.getElementById('categoryPerformanceChart').getContext('2d');
    window.categoryChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Sales',
                data: [],
                backgroundColor: 'rgba(46, 125, 50, 0.7)',
                borderColor: 'rgba(46, 125, 50, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });

    // Load initial data
    updatePerformanceChart('sales');
}

// Initialize Select2
function initializeSelect2() {
    if (typeof $.fn.select2 !== 'undefined') {
        $('select[name="parentId"]').select2({
            width: '100%',
            placeholder: 'Select a parent category'
        });
    }
}

// Update Performance Chart
async function updatePerformanceChart(metric) {
    try {
        const response = await fetch(`/api/categories/performance?metric=${metric}`);
        const data = await response.json();
        
        if (data.success) {
            window.categoryChart.data.labels = data.labels;
            window.categoryChart.data.datasets[0].data = data.values;
            window.categoryChart.data.datasets[0].label = data.metricLabel;
            window.categoryChart.update();
            
            // Update active button
            document.querySelectorAll('.btn-group button').forEach(btn => {
                btn.classList.remove('active');
                if (btn.getAttribute('onclick').includes(metric)) {
                    btn.classList.add('active');
                }
            });
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error updating performance chart:', error);
        showErrorNotification('Failed to update performance chart');
    }
}

// Toggle Category Expansion
function toggleCategory(button) {
    const categoryItem = button.closest('.category-item');
    const childrenContainer = categoryItem.querySelector('.category-children');
    const icon = button.querySelector('.material-icons');
    
    if (childrenContainer.style.display === 'none') {
        childrenContainer.style.display = 'block';
        icon.textContent = 'expand_more';
    } else {
        childrenContainer.style.display = 'none';
        icon.textContent = 'chevron_right';
    }
}

// Expand All Categories
function expandAll() {
    document.querySelectorAll('.category-children').forEach(container => {
        container.style.display = 'block';
    });
    document.querySelectorAll('.category-header .material-icons').forEach(icon => {
        if (icon.textContent === 'chevron_right') {
            icon.textContent = 'expand_more';
        }
    });
}

// Collapse All Categories
function collapseAll() {
    document.querySelectorAll('.category-children').forEach(container => {
        container.style.display = 'none';
    });
    document.querySelectorAll('.category-header .material-icons').forEach(icon => {
        if (icon.textContent === 'expand_more') {
            icon.textContent = 'chevron_right';
        }
    });
}

// Show Category Details
async function showCategoryDetails(categoryId) {
    try {
        const response = await fetch(`/api/categories/${categoryId}`);
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('categoryDetails').innerHTML = generateCategoryDetailsHTML(data.category);
            
            // Highlight selected category
            document.querySelectorAll('.category-item').forEach(item => {
                item.classList.remove('active');
            });
            document.querySelector(`.category-item[data-category-id="${categoryId}"]`).classList.add('active');
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error loading category details:', error);
        showErrorNotification('Failed to load category details');
    }
}

// Save New Category
async function saveCategory() {
    const form = document.getElementById('addCategoryForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const formData = new FormData(form);
    try {
        const response = await fetch('/api/categories', {
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Category added successfully');
            bootstrap.Modal.getInstance(document.getElementById('addCategoryModal')).hide();
            form.reset();
            refreshCategoriesTree();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error saving category:', error);
        showErrorNotification('Failed to save category');
    }
}

// Edit Category
function editCategory(categoryId) {
    fetch(`/api/categories/${categoryId}`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                const form = document.getElementById('editCategoryForm');
                form.querySelector('[name="categoryId"]').value = categoryId;
                form.querySelector('[name="name"]').value = data.category.name;
                form.querySelector('[name="parentId"]').value = data.category.parentId || '';
                form.querySelector('[name="description"]').value = data.category.description;
                form.querySelector('[name="icon"]').value = data.category.icon;
                
                if (data.category.image) {
                    document.getElementById('currentImage').innerHTML = `
                        <img src="${data.category.image}" alt="Current category image" class="img-thumbnail" width="100">
                    `;
                }
                
                if (typeof $.fn.select2 !== 'undefined') {
                    $(form.querySelector('[name="parentId"]')).trigger('change');
                }
                
                new bootstrap.Modal(document.getElementById('editCategoryModal')).show();
            } else {
                showErrorNotification(data.message);
            }
        })
        .catch(error => {
            console.error('Error loading category:', error);
            showErrorNotification('Failed to load category');
        });
}

// Update Category
async function updateCategory() {
    const form = document.getElementById('editCategoryForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const formData = new FormData(form);
    const categoryId = formData.get('categoryId');
    
    try {
        const response = await fetch(`/api/categories/${categoryId}`, {
            method: 'PUT',
            body: formData
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Category updated successfully');
            bootstrap.Modal.getInstance(document.getElementById('editCategoryModal')).hide();
            refreshCategoriesTree();
            showCategoryDetails(categoryId);
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error updating category:', error);
        showErrorNotification('Failed to update category');
    }
}

// Delete Category
function deleteCategory(categoryId) {
    fetch(`/api/categories/${categoryId}/check`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                document.getElementById('deleteCategoryWarning').textContent = 
                    `This category contains ${data.productCount} products and ${data.childrenCount} subcategories. ` +
                    'All associated products will be moved to the parent category.';
                
                const modal = new bootstrap.Modal(document.getElementById('deleteCategoryModal'));
                modal.show();
                
                // Store category ID for deletion
                modal._element.dataset.categoryId = categoryId;
            } else {
                showErrorNotification(data.message);
            }
        })
        .catch(error => {
            console.error('Error checking category:', error);
            showErrorNotification('Failed to check category');
        });
}

// Confirm Category Deletion
async function confirmDeleteCategory() {
    const modal = document.getElementById('deleteCategoryModal');
    const categoryId = modal.dataset.categoryId;
    
    try {
        const response = await fetch(`/api/categories/${categoryId}`, {
            method: 'DELETE'
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Category deleted successfully');
            bootstrap.Modal.getInstance(modal).hide();
            refreshCategoriesTree();
            document.getElementById('categoryDetails').innerHTML = `
                <div class="text-center text-muted py-5">
                    <i class="material-icons" style="font-size: 48px;">category</i>
                    <p>Select a category to view details</p>
                </div>
            `;
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error deleting category:', error);
        showErrorNotification('Failed to delete category');
    }
}

// Refresh Categories Tree
function refreshCategoriesTree() {
    fetch('/api/categories/tree')
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                document.getElementById('categoriesTree').innerHTML = generateCategoryTreeHTML(data.categories);
                setupEventListeners();
            } else {
                showErrorNotification(data.message);
            }
        })
        .catch(error => {
            console.error('Error refreshing categories:', error);
            showErrorNotification('Failed to refresh categories');
        });
}

// Preview Image
function previewImage(e) {
    const file = e.target.files[0];
    if (file) {
        if (file.size > 5242880) { // 5MB
            showErrorNotification('Image file size must be less than 5MB');
            e.target.value = '';
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(e) {
            const previewContainer = document.getElementById('currentImage');
            if (previewContainer) {
                previewContainer.innerHTML = `
                    <img src="${e.target.result}" alt="Category image preview" class="img-thumbnail" width="100">
                `;
            }
        }
        reader.readAsDataURL(file);
    }
}

// Export Categories
function exportCategories() {
    window.location.href = '/api/categories/export';
}

// Generate Category Tree HTML
function generateCategoryTreeHTML(categories) {
    return categories.map(category => `
        <div class="category-item" data-category-id="${category.id}">
            <div class="category-header">
                ${category.children && category.children.length > 0 ? `
                    <button class="btn btn-link btn-sm p-0 me-1" onclick="toggleCategory(this)">
                        <i class="material-icons">chevron_right</i>
                    </button>
                ` : '<span class="spacer me-1"></span>'}
                <i class="material-icons me-1">${category.icon}</i>
                <span class="category-name" onclick="showCategoryDetails('${category.id}')">${category.name}</span>
                <span class="badge bg-primary ms-2">${category.productCount}</span>
            </div>
            ${category.children && category.children.length > 0 ? `
                <div class="category-children" style="display: none;">
                    ${generateCategoryTreeHTML(category.children)}
                </div>
            ` : ''}
        </div>
    `).join('');
}

// Generate Category Details HTML
function generateCategoryDetailsHTML(category) {
    return `
        <div class="category-info mb-4">
            <div class="d-flex justify-content-between align-items-start mb-3">
                <div>
                    <h4 class="mb-1">
                        <i class="material-icons align-middle me-2">${category.icon}</i>
                        ${category.name}
                    </h4>
                    ${category.parentName ? `
                        <p class="text-muted mb-0">
                            <i class="material-icons align-middle me-1" style="font-size: 16px;">subdirectory_arrow_right</i>
                            Parent: ${category.parentName}
                        </p>
                    ` : ''}
                </div>
                <div class="btn-group">
                    <button class="btn btn-outline-primary" onclick="editCategory('${category.id}')">
                        <i class="material-icons">edit</i>
                    </button>
                    <button class="btn btn-outline-danger" onclick="deleteCategory('${category.id}')">
                        <i class="material-icons">delete</i>
                    </button>
                </div>
            </div>

            ${category.image ? `
                <img src="${category.image}" alt="${category.name}" class="img-fluid rounded mb-3" style="max-height: 200px;">
            ` : ''}

            <p>${category.description || 'No description available.'}</p>
        </div>

        <div class="row g-3 mb-4">
            <div class="col-md-3">
                <div class="card">
                    <div class="card-body text-center">
                        <h5>${category.stats.products}</h5>
                        <p class="mb-0">Products</p>
                    </div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card">
                    <div class="card-body text-center">
                        <h5>${category.stats.subcategories}</h5>
                        <p class="mb-0">Subcategories</p>
                    </div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card">
                    <div class="card-body text-center">
                        <h5>${formatCurrency(category.stats.revenue)}</h5>
                        <p class="mb-0">Revenue</p>
                    </div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card">
                    <div class="card-body text-center">
                        <h5>${category.stats.orders}</h5>
                        <p class="mb-0">Orders</p>
                    </div>
                </div>
            </div>
        </div>

        <h5 class="mb-3">Top Products</h5>
        <div class="table-responsive">
            <table class="table">
                <thead>
                    <tr>
                        <th>Product</th>
                        <th>Sales</th>
                        <th>Revenue</th>
                        <th>Rating</th>
                    </tr>
                </thead>
                <tbody>
                    ${category.topProducts.map(product => `
                        <tr>
                            <td>
                                <div class="d-flex align-items-center">
                                    <img src="${product.image}" alt="${product.name}" class="rounded me-2" width="40">
                                    <div>
                                        <h6 class="mb-0">${product.name}</h6>
                                        <small class="text-muted">SKU: ${product.sku}</small>
                                    </div>
                                </div>
                            </td>
                            <td>${product.sales}</td>
                            <td>${formatCurrency(product.revenue)}</td>
                            <td>
                                <div class="rating">
                                    <span class="text-warning">★</span>
                                    <span>${product.rating}</span>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

// Utility Functions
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

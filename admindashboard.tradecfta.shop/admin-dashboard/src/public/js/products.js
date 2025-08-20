// Products Management JavaScript

document.addEventListener('DOMContentLoaded', () => {
    initializeProductsManagement();
    setupEventListeners();
    initializeCharts();
});

// Initialize Products Management
function initializeProductsManagement() {
    initializeSelect2();
    initializeDataTable();
    setupFileUpload();
}

// Setup Event Listeners
function setupEventListeners() {
    // Filter form submission
    document.getElementById('productFilters').addEventListener('submit', (e) => {
        e.preventDefault();
        applyFilters();
    });

    // Auto-filter on select changes
    document.querySelectorAll('#productFilters select').forEach(select => {
        select.addEventListener('change', () => {
            applyFilters();
        });
    });

    // Search input with debounce
    const searchInput = document.querySelector('#productFilters input[name="search"]');
    let debounceTimer;
    searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            applyFilters();
        }, 500);
    });

    // Image preview for product upload
    const imageInput = document.querySelector('input[name="images"]');
    if (imageInput) {
        imageInput.addEventListener('change', previewImages);
    }
}

// Initialize Charts
function initializeCharts() {
    initializeSalesAnalyticsChart();
    initializeCategoriesChart();
}

// Initialize Sales Analytics Chart
function initializeSalesAnalyticsChart() {
    const ctx = document.getElementById('salesAnalyticsChart').getContext('2d');
    window.salesChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Sales',
                data: [],
                borderColor: '#2E7D32',
                backgroundColor: 'rgba(46, 125, 50, 0.1)',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value;
                        }
                    }
                }
            },
            plugins: {
                legend: {
                    display: false
                }
            }
        }
    });
    
    // Load initial data
    updateSalesChart('weekly');
}

// Initialize Categories Chart
function initializeCategoriesChart() {
    const ctx = document.getElementById('categoriesChart').getContext('2d');
    window.categoriesChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: [
                    'rgba(46, 125, 50, 0.7)',
                    'rgba(245, 124, 0, 0.7)',
                    'rgba(2, 136, 209, 0.7)',
                    'rgba(156, 39, 176, 0.7)',
                    'rgba(255, 193, 7, 0.7)'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
    
    // Load initial data
    updateCategoriesChart();
}

// Update Sales Chart
async function updateSalesChart(period) {
    try {
        const response = await fetch(`/api/products/sales?period=${period}`);
        const data = await response.json();
        
        if (data.success) {
            window.salesChart.data.labels = data.labels;
            window.salesChart.data.datasets[0].data = data.sales;
            window.salesChart.update();
            
            // Update active button
            document.querySelectorAll('.btn-group button').forEach(btn => {
                btn.classList.remove('active');
                if (btn.getAttribute('onclick').includes(period)) {
                    btn.classList.add('active');
                }
            });
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error updating sales chart:', error);
        showErrorNotification('Failed to update sales chart');
    }
}

// Update Categories Chart
async function updateCategoriesChart() {
    try {
        const response = await fetch('/api/products/categories/stats');
        const data = await response.json();
        
        if (data.success) {
            window.categoriesChart.data.labels = data.categories;
            window.categoriesChart.data.datasets[0].data = data.values;
            window.categoriesChart.update();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error updating categories chart:', error);
        showErrorNotification('Failed to update categories chart');
    }
}

// Initialize Select2 for Enhanced Dropdowns
function initializeSelect2() {
    if (typeof $.fn.select2 !== 'undefined') {
        $('#productFilters select').select2({
            width: '100%'
        });
    }
}

// Initialize DataTable for List View
function initializeDataTable() {
    if (typeof $.fn.DataTable !== 'undefined' && document.getElementById('productsList')) {
        $('.table').DataTable({
            serverSide: true,
            processing: true,
            ajax: {
                url: '/api/products',
                data: function (d) {
                    const filters = new FormData(document.getElementById('productFilters'));
                    for (let [key, value] of filters.entries()) {
                        d[key] = value;
                    }
                }
            }
        });
    }
}

// Setup File Upload
function setupFileUpload() {
    const imageInput = document.querySelector('input[name="images"]');
    if (imageInput) {
        imageInput.addEventListener('change', (e) => {
            const files = Array.from(e.target.files);
            
            // Validate file size and type
            const invalidFiles = files.filter(file => {
                const isValidType = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
                const isValidSize = file.size <= 5242880; // 5MB
                return !isValidType || !isValidSize;
            });
            
            if (invalidFiles.length > 0) {
                showErrorNotification('Some files are invalid. Please use JPEG, PNG or WebP images under 5MB.');
                imageInput.value = '';
                return;
            }
        });
    }
}

// Preview Images
function previewImages(e) {
    const previewContainer = document.createElement('div');
    previewContainer.className = 'image-preview-container mt-2';
    
    Array.from(e.target.files).forEach(file => {
        const reader = new FileReader();
        reader.onload = function(e) {
            const preview = document.createElement('img');
            preview.src = e.target.result;
            preview.className = 'image-preview me-2 mb-2';
            preview.style.maxWidth = '100px';
            preview.style.height = 'auto';
            previewContainer.appendChild(preview);
        }
        reader.readAsDataURL(file);
    });
    
    const existingPreview = e.target.nextElementSibling;
    if (existingPreview && existingPreview.classList.contains('image-preview-container')) {
        existingPreview.remove();
    }
    e.target.parentNode.appendChild(previewContainer);
}

// Switch View (Grid/List)
function switchView(viewType) {
    const gridView = document.getElementById('productsGrid');
    const listView = document.getElementById('productsList');
    const buttons = document.querySelectorAll('.btn-group button');
    
    if (viewType === 'grid') {
        gridView.style.display = 'flex';
        listView.style.display = 'none';
        buttons[0].classList.add('active');
        buttons[1].classList.remove('active');
    } else {
        gridView.style.display = 'none';
        listView.style.display = 'block';
        buttons[0].classList.remove('active');
        buttons[1].classList.add('active');
    }
}

// Apply Filters
async function applyFilters() {
    const filters = new FormData(document.getElementById('productFilters'));
    const queryString = new URLSearchParams(filters).toString();
    
    try {
        const response = await fetch(`/api/products?${queryString}`);
        const data = await response.json();
        
        if (data.success) {
            updateProductsDisplay(data.products);
            updatePagination(data.pagination);
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error applying filters:', error);
        showErrorNotification('Failed to apply filters');
    }
}

// Update Products Display
function updateProductsDisplay(products) {
    const gridView = document.getElementById('productsGrid');
    const listView = document.querySelector('#productsList tbody');
    
    // Update Grid View
    gridView.innerHTML = products.map(product => `
        <div class="col-md-3">
            <div class="product-card">
                <div class="product-image">
                    <img src="${product.image}" alt="${product.name}">
                    <div class="product-actions">
                        <button class="btn btn-light btn-sm" onclick="viewProduct('${product.id}')">
                            <i class="material-icons">visibility</i>
                        </button>
                        <button class="btn btn-light btn-sm" onclick="editProduct('${product.id}')">
                            <i class="material-icons">edit</i>
                        </button>
                        <button class="btn btn-light btn-sm" onclick="deleteProduct('${product.id}')">
                            <i class="material-icons">delete</i>
                        </button>
                    </div>
                </div>
                <div class="product-info">
                    <h6 class="product-title">${product.name}</h6>
                    <div class="product-category">${product.category}</div>
                    <div class="product-price">$${product.price}</div>
                    <div class="product-stats">
                        <span class="stock-badge ${product.stockStatus}">${product.stockLabel}</span>
                        <div class="rating">
                            <span class="text-warning">★</span>
                            <span>${product.rating}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `).join('');
    
    // Update List View
    listView.innerHTML = products.map(product => `
        <tr>
            <td>
                <div class="d-flex align-items-center">
                    <img src="${product.image}" class="rounded me-2" width="48">
                    <div>
                        <h6 class="mb-0">${product.name}</h6>
                        <small class="text-muted">SKU: ${product.sku}</small>
                    </div>
                </div>
            </td>
            <td>${product.category}</td>
            <td>$${product.price}</td>
            <td>
                <span class="stock-badge ${product.stockStatus}">${product.stockLabel}</span>
            </td>
            <td>
                <span class="badge bg-${product.statusColor}">${product.status}</span>
            </td>
            <td>
                <div class="rating">
                    <span class="text-warning">★</span>
                    <span>${product.rating}</span>
                </div>
            </td>
            <td>
                <div class="btn-group">
                    <button class="btn btn-sm btn-outline-primary" onclick="viewProduct('${product.id}')">
                        <i class="material-icons">visibility</i>
                    </button>
                    <button class="btn btn-sm btn-outline-success" onclick="editProduct('${product.id}')">
                        <i class="material-icons">edit</i>
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteProduct('${product.id}')">
                        <i class="material-icons">delete</i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

// View Product Details
async function viewProduct(productId) {
    try {
        const response = await fetch(`/api/products/${productId}`);
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('productDetails').innerHTML = generateProductDetailsHTML(data.product);
            new bootstrap.Modal(document.getElementById('productDetailsModal')).show();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error viewing product:', error);
        showErrorNotification('Failed to load product details');
    }
}

// Edit Product
function editProduct(productId) {
    window.location.href = `/products/edit/${productId}`;
}

// Delete Product
async function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/products/${productId}`, {
            method: 'DELETE'
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Product deleted successfully');
            applyFilters(); // Refresh the display
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error deleting product:', error);
        showErrorNotification('Failed to delete product');
    }
}

// Save Product
async function saveProduct() {
    const form = document.getElementById('addProductForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const formData = new FormData(form);
    try {
        const response = await fetch('/api/products', {
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Product added successfully');
            bootstrap.Modal.getInstance(document.getElementById('addProductModal')).hide();
            form.reset();
            applyFilters(); // Refresh the display
            updateCategoriesChart(); // Update categories chart
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error saving product:', error);
        showErrorNotification('Failed to save product');
    }
}

// Import Products
function importProducts() {
    new bootstrap.Modal(document.getElementById('importProductsModal')).show();
}

// Submit Import
async function submitImport() {
    const form = document.getElementById('importProductsForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const formData = new FormData(form);
    try {
        const response = await fetch('/api/products/import', {
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification(`Successfully imported ${data.importedCount} products`);
            bootstrap.Modal.getInstance(document.getElementById('importProductsModal')).hide();
            form.reset();
            applyFilters(); // Refresh the display
            updateCategoriesChart(); // Update categories chart
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error importing products:', error);
        showErrorNotification('Failed to import products');
    }
}

// Export Products
function exportProducts() {
    const filters = new FormData(document.getElementById('productFilters'));
    const queryString = new URLSearchParams(filters).toString();
    window.location.href = `/api/products/export?${queryString}`;
}

// Add Specification Row
function addSpecification() {
    const container = document.getElementById('specificationsContainer');
    const specRow = document.createElement('div');
    specRow.className = 'specification-row mb-2';
    specRow.innerHTML = `
        <div class="row">
            <div class="col-md-5">
                <input type="text" class="form-control" name="specKeys[]" placeholder="Specification">
            </div>
            <div class="col-md-6">
                <input type="text" class="form-control" name="specValues[]" placeholder="Value">
            </div>
            <div class="col-md-1">
                <button type="button" class="btn btn-outline-danger" onclick="removeSpecification(this)">
                    <i class="material-icons">remove</i>
                </button>
            </div>
        </div>
    `;
    container.appendChild(specRow);
}

// Remove Specification Row
function removeSpecification(button) {
    button.closest('.specification-row').remove();
}

// Generate Product Details HTML
function generateProductDetailsHTML(product) {
    return `
        <div class="product-details">
            <div class="row">
                <div class="col-md-6">
                    <div id="productImageCarousel" class="carousel slide" data-bs-ride="carousel">
                        <div class="carousel-inner">
                            ${product.images.map((image, index) => `
                                <div class="carousel-item ${index === 0 ? 'active' : ''}">
                                    <img src="${image}" class="d-block w-100" alt="${product.name}">
                                </div>
                            `).join('')}
                        </div>
                        ${product.images.length > 1 ? `
                            <button class="carousel-control-prev" type="button" data-bs-target="#productImageCarousel" data-bs-slide="prev">
                                <span class="carousel-control-prev-icon"></span>
                            </button>
                            <button class="carousel-control-next" type="button" data-bs-target="#productImageCarousel" data-bs-slide="next">
                                <span class="carousel-control-next-icon"></span>
                            </button>
                        ` : ''}
                    </div>
                </div>
                <div class="col-md-6">
                    <h4>${product.name}</h4>
                    <p class="text-muted">SKU: ${product.sku}</p>
                    
                    <div class="mb-3">
                        <h5 class="text-primary mb-0">$${product.price}</h5>
                        ${product.oldPrice ? `<small class="text-muted text-decoration-line-through">$${product.oldPrice}</small>` : ''}
                    </div>
                    
                    <div class="mb-3">
                        <span class="badge bg-${product.categoryColor}">${product.category}</span>
                        <span class="stock-badge ${product.stockStatus}">${product.stockLabel}</span>
                    </div>
                    
                    <div class="mb-3">
                        <div class="rating">
                            <span class="text-warning">★</span>
                            <span>${product.rating}</span>
                            <small class="text-muted">(${product.reviewCount} reviews)</small>
                        </div>
                    </div>
                    
                    <p>${product.description}</p>
                </div>
            </div>

            <hr>

            <div class="row g-3">
                <div class="col-md-6">
                    <h5>Specifications</h5>
                    <table class="table">
                        <tbody>
                            ${Object.entries(product.specifications).map(([key, value]) => `
                                <tr>
                                    <td class="fw-bold">${key}</td>
                                    <td>${value}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                <div class="col-md-6">
                    <h5>Performance</h5>
                    <div class="row g-2">
                        <div class="col-6">
                            <div class="card">
                                <div class="card-body text-center">
                                    <h6>${product.stats.views}</h6>
                                    <small class="text-muted">Views</small>
                                </div>
                            </div>
                        </div>
                        <div class="col-6">
                            <div class="card">
                                <div class="card-body text-center">
                                    <h6>${product.stats.orders}</h6>
                                    <small class="text-muted">Orders</small>
                                </div>
                            </div>
                        </div>
                        <div class="col-6">
                            <div class="card">
                                <div class="card-body text-center">
                                    <h6>${product.stats.revenue}</h6>
                                    <small class="text-muted">Revenue</small>
                                </div>
                            </div>
                        </div>
                        <div class="col-6">
                            <div class="card">
                                <div class="card-body text-center">
                                    <h6>${product.stats.conversionRate}%</h6>
                                    <small class="text-muted">Conversion</small>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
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

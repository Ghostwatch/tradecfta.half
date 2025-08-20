// Initialize components when the document is ready
document.addEventListener('DOMContentLoaded', function() {
    initializeDataTable();
    initializeDropzone();
    setupEventListeners();
    loadInitialData();
});

// Initialize DataTable
function initializeDataTable() {
    const table = document.querySelector('table');
    if (table) {
        $(table).DataTable({
            responsive: true,
            order: [[0, 'desc']],
            language: {
                search: "_INPUT_",
                searchPlaceholder: "Search products..."
            }
        });
    }
}

// Initialize Dropzone
function initializeDropzone() {
    Dropzone.autoDiscover = false;
    
    new Dropzone("#productImages", {
        url: "/api/manufacturers/products/upload-images",
        acceptedFiles: "image/*",
        maxFiles: 5,
        maxFilesize: 5, // MB
        addRemoveLinks: true,
        dictDefaultMessage: `<i class="material-icons">cloud_upload</i><br>Drop images here or click to upload`,
        init: function() {
            this.on("success", file => {
                const response = JSON.parse(file.xhr.response);
                addImageToForm(response.url);
            });
        }
    });
}

// Setup Event Listeners
function setupEventListeners() {
    // Product filters
    document.getElementById('productFilters').addEventListener('change', updateProductsList);

    // Category filter
    const categorySelect = document.querySelector('select[name="category"]');
    if (categorySelect) {
        categorySelect.addEventListener('change', filterByCategory);
    }

    // Sort filter
    const sortSelect = document.querySelector('select[name="sort"]');
    if (sortSelect) {
        sortSelect.addEventListener('change', sortProducts);
    }
}

// Load Initial Data
async function loadInitialData() {
    await Promise.all([
        fetchProducts(),
        fetchCategories(),
        fetchInventoryStats()
    ]);
}

// Fetch Products
async function fetchProducts(filters = {}) {
    try {
        showLoading();
        const queryString = new URLSearchParams(filters).toString();
        const response = await fetch(`/api/manufacturers/products?${queryString}`);
        const data = await response.json();
        updateProductsGrid(data);
    } catch (error) {
        showError('Failed to load products');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

// Update Products Grid
function updateProductsGrid(products) {
    const grid = document.querySelector('.products-grid');
    if (!grid) return;

    grid.innerHTML = products.map(product => `
        <div class="product-card">
            <div class="product-image">
                ${product.primary_image_url 
                    ? `<img src="${product.primary_image_url}" alt="${product.product_name}">`
                    : `<div class="image-placeholder"><i class="material-icons">image</i></div>`
                }
                <div class="product-actions">
                    <button class="btn btn-light" onclick="editProduct('${product.id}')" title="Edit">
                        <i class="material-icons">edit</i>
                    </button>
                    <button class="btn btn-light" onclick="viewProduct('${product.id}')" title="View">
                        <i class="material-icons">visibility</i>
                    </button>
                    <button class="btn btn-light" onclick="toggleProductStatus('${product.id}')" title="Toggle Status">
                        <i class="material-icons">${product.is_active ? 'toggle_on' : 'toggle_off'}</i>
                    </button>
                </div>
            </div>
            <div class="product-info">
                <h3>${product.product_name}</h3>
                <p class="product-category">${product.category}</p>
                <div class="product-details">
                    <span class="sku">SKU: ${product.product_id_sku}</span>
                    <span class="price">${formatCurrency(product.retail_price)}</span>
                </div>
                <div class="stock-info">
                    <div class="progress">
                        <div class="progress-bar ${getStockStatusClass(product.inventory_quantity, product.low_stock_threshold)}" 
                             role="progressbar" 
                             style="width: ${calculateStockPercentage(product.inventory_quantity, product.maximum_order_quantity)}%">
                        </div>
                    </div>
                    <span class="stock-text ${getStockStatusClass(product.inventory_quantity, product.low_stock_threshold)}">
                        ${product.inventory_quantity} in stock
                    </span>
                </div>
            </div>
        </div>
    `).join('');
}

// Product Management Functions
async function saveProduct() {
    const form = document.getElementById('productForm');
    const formData = new FormData(form);
    
    try {
        showLoading();
        const response = await fetch('/api/manufacturers/products', {
            method: formData.get('productId') ? 'PUT' : 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(Object.fromEntries(formData))
        });
        
        if (!response.ok) throw new Error('Failed to save product');
        
        showSuccess('Product saved successfully');
        $('#productModal').modal('hide');
        fetchProducts();
    } catch (error) {
        showError('Failed to save product');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

async function editProduct(productId) {
    try {
        showLoading();
        const response = await fetch(`/api/manufacturers/products/${productId}`);
        const product = await response.json();
        
        populateProductForm(product);
        $('#productModal').modal('show');
    } catch (error) {
        showError('Failed to load product details');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

async function viewProduct(productId) {
    try {
        showLoading();
        const response = await fetch(`/api/manufacturers/products/${productId}`);
        const product = await response.json();
        
        showProductDetails(product);
    } catch (error) {
        showError('Failed to load product details');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

async function toggleProductStatus(productId) {
    try {
        showLoading();
        const response = await fetch(`/api/manufacturers/products/${productId}/toggle-status`, {
            method: 'POST'
        });
        
        if (!response.ok) throw new Error('Failed to toggle product status');
        
        showSuccess('Product status updated');
        fetchProducts();
    } catch (error) {
        showError('Failed to update product status');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

// Category Management
async function manageCategories() {
    try {
        showLoading();
        const response = await fetch('/api/manufacturers/categories');
        const categories = await response.json();
        
        showCategoryManager(categories);
    } catch (error) {
        showError('Failed to load categories');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

// Inventory Management
async function showInventory() {
    try {
        showLoading();
        const response = await fetch('/api/manufacturers/inventory');
        const inventory = await response.json();
        
        showInventoryManager(inventory);
    } catch (error) {
        showError('Failed to load inventory');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

// Reports Management
async function showReports() {
    try {
        showLoading();
        const response = await fetch('/api/manufacturers/reports');
        const reports = await response.json();
        
        showReportsManager(reports);
    } catch (error) {
        showError('Failed to load reports');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

// Helper Functions
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

function getStockStatusClass(quantity, threshold) {
    if (quantity <= 0) return 'out';
    if (quantity <= threshold) return 'low';
    return 'normal';
}

function calculateStockPercentage(current, max) {
    if (!max) return 0;
    return Math.min(Math.round((current / max) * 100), 100);
}

function showLoading() {
    document.querySelector('.manufacturers-container').classList.add('loading');
}

function hideLoading() {
    document.querySelector('.manufacturers-container').classList.remove('loading');
}

function showSuccess(message) {
    Toastify({
        text: message,
        duration: 3000,
        gravity: "top",
        position: "right",
        backgroundColor: "var(--success-color)",
        stopOnFocus: true
    }).showToast();
}

function showError(message) {
    Toastify({
        text: message,
        duration: 3000,
        gravity: "top",
        position: "right",
        backgroundColor: "var(--error-color)",
        stopOnFocus: true
    }).showToast();
}

// Dynamic Form Functions
function addSpecification() {
    const specList = document.getElementById('specificationsList');
    const specItem = document.createElement('div');
    specItem.className = 'specification-item';
    specItem.innerHTML = `
        <input type="text" class="form-control" placeholder="Name" name="spec_name[]">
        <input type="text" class="form-control" placeholder="Value" name="spec_value[]">
        <button type="button" class="btn btn-outline-danger btn-sm" onclick="removeSpecification(this)">
            <i class="material-icons">delete</i>
        </button>
    `;
    specList.appendChild(specItem);
}

function removeSpecification(button) {
    button.closest('.specification-item').remove();
}

function addImageToForm(url) {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'product_images[]';
    input.value = url;
    document.getElementById('productForm').appendChild(input);
}

// Form Population
function populateProductForm(product) {
    const form = document.getElementById('productForm');
    
    // Reset form
    form.reset();
    
    // Set basic fields
    form.querySelector('#productId').value = product.id;
    form.querySelector('[name="productName"]').value = product.product_name;
    form.querySelector('[name="sku"]').value = product.product_id_sku;
    form.querySelector('[name="category"]').value = product.category_id;
    form.querySelector('[name="brand"]').value = product.brand_name;
    form.querySelector('[name="description"]').value = product.description;
    
    // Set pricing fields
    form.querySelector('[name="costPrice"]').value = product.cost_price;
    form.querySelector('[name="wholesalePrice"]').value = product.wholesale_price;
    form.querySelector('[name="retailPrice"]').value = product.retail_price;
    
    // Set stock fields
    form.querySelector('[name="stock"]').value = product.inventory_quantity;
    form.querySelector('[name="lowStockAlert"]').value = product.low_stock_threshold;
    form.querySelector('[name="maxOrder"]').value = product.maximum_order_quantity;
    
    // Set specification fields
    const specList = document.getElementById('specificationsList');
    specList.innerHTML = '';
    if (product.specifications) {
        Object.entries(product.specifications).forEach(([name, value]) => {
            const specItem = document.createElement('div');
            specItem.className = 'specification-item';
            specItem.innerHTML = `
                <input type="text" class="form-control" placeholder="Name" name="spec_name[]" value="${name}">
                <input type="text" class="form-control" placeholder="Value" name="spec_value[]" value="${value}">
                <button type="button" class="btn btn-outline-danger btn-sm" onclick="removeSpecification(this)">
                    <i class="material-icons">delete</i>
                </button>
            `;
            specList.appendChild(specItem);
        });
    }
    
    // Update modal title
    document.getElementById('productModalTitle').textContent = product.id ? 'Edit Product' : 'Add New Product';
}

// Manufacturers Management JavaScript

document.addEventListener('DOMContentLoaded', () => {
    initializeManufacturersManagement();
    setupEventListeners();
});

// Initialize Manufacturers Management
function initializeManufacturersManagement() {
    initializeSelect2();
    initializeDataTable();
    setupFileUpload();
}

// Setup Event Listeners
function setupEventListeners() {
    // Filter form submission
    document.getElementById('manufacturerFilters').addEventListener('submit', (e) => {
        e.preventDefault();
        applyFilters();
    });

    // Auto-filter on select changes
    document.querySelectorAll('#manufacturerFilters select').forEach(select => {
        select.addEventListener('change', () => {
            applyFilters();
        });
    });

    // Search input with debounce
    const searchInput = document.querySelector('#manufacturerFilters input[name="search"]');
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
        $('#manufacturerFilters select').select2({
            width: '100%'
        });

        $('#addManufacturerForm select[name="categories"]').select2({
            width: '100%',
            tags: true,
            tokenSeparators: [',', ' ']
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
                url: '/api/manufacturers',
                data: function (d) {
                    const filters = new FormData(document.getElementById('manufacturerFilters'));
                    for (let [key, value] of filters.entries()) {
                        d[key] = value;
                    }
                }
            },
            columns: [
                { data: 'id' },
                { data: 'companyName' },
                { data: 'categories' },
                { data: 'productsCount' },
                { data: 'rating' },
                { data: 'country' },
                { data: 'status' },
                { data: null, orderable: false }
            ],
            columnDefs: [{
                targets: -1,
                render: function (data, type, row) {
                    return `
                        <div class="btn-group">
                            <button class="btn btn-sm btn-outline-primary" onclick="viewManufacturer('${row.id}')">
                                <i class="material-icons">visibility</i>
                            </button>
                            <button class="btn btn-sm btn-outline-success" onclick="editManufacturer('${row.id}')">
                                <i class="material-icons">edit</i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger" onclick="deleteManufacturer('${row.id}')">
                                <i class="material-icons">delete</i>
                            </button>
                        </div>
                    `;
                }
            }]
        });
    }
}

// Setup File Upload
function setupFileUpload() {
    const fileInput = document.querySelector('input[name="logo"]');
    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                if (file.size > 5242880) { // 5MB
                    showErrorNotification('Logo file size must be less than 5MB');
                    fileInput.value = '';
                }
            }
        });
    }
}

// Apply Filters
async function applyFilters() {
    const filters = new FormData(document.getElementById('manufacturerFilters'));
    const queryString = new URLSearchParams(filters).toString();
    
    try {
        const response = await fetch(`/api/manufacturers?${queryString}`);
        const data = await response.json();
        
        if (data.success) {
            updateManufacturersTable(data.manufacturers);
            updatePagination(data.pagination);
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error applying filters:', error);
        showErrorNotification('Failed to apply filters');
    }
}

// View Manufacturer Details
async function viewManufacturer(manufacturerId) {
    try {
        const response = await fetch(`/api/manufacturers/${manufacturerId}`);
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('manufacturerDetails').innerHTML = generateManufacturerDetailsHTML(data.manufacturer);
            new bootstrap.Modal(document.getElementById('manufacturerDetailsModal')).show();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error viewing manufacturer:', error);
        showErrorNotification('Failed to load manufacturer details');
    }
}

// Edit Manufacturer
function editManufacturer(manufacturerId) {
    window.location.href = `/manufacturers/edit/${manufacturerId}`;
}

// Delete Manufacturer
async function deleteManufacturer(manufacturerId) {
    if (!confirm('Are you sure you want to delete this manufacturer? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/manufacturers/${manufacturerId}`, {
            method: 'DELETE'
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Manufacturer deleted successfully');
            applyFilters(); // Refresh the table
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error deleting manufacturer:', error);
        showErrorNotification('Failed to delete manufacturer');
    }
}

// Save New Manufacturer
async function saveManufacturer() {
    const form = document.getElementById('addManufacturerForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const formData = new FormData(form);
    try {
        const response = await fetch('/api/manufacturers', {
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Manufacturer added successfully');
            bootstrap.Modal.getInstance(document.getElementById('addManufacturerModal')).hide();
            form.reset();
            applyFilters(); // Refresh the table
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error saving manufacturer:', error);
        showErrorNotification('Failed to save manufacturer');
    }
}

// Export Manufacturers
function exportManufacturers() {
    const filters = new FormData(document.getElementById('manufacturerFilters'));
    const queryString = new URLSearchParams(filters).toString();
    window.location.href = `/api/manufacturers/export?${queryString}`;
}

// Generate Manufacturer Details HTML
function generateManufacturerDetailsHTML(manufacturer) {
    return `
        <div class="manufacturer-profile">
            <div class="text-center mb-4">
                <img src="${manufacturer.logo}" class="rounded mb-2" width="128">
                <h4>${manufacturer.companyName}</h4>
                <div class="rating">
                    <span class="text-warning">★</span>
                    <span>${manufacturer.rating}</span>
                    <small class="text-muted">(${manufacturer.reviewsCount} reviews)</small>
                </div>
            </div>
            
            <div class="row g-3">
                <div class="col-md-6">
                    <label class="fw-bold">Email</label>
                    <p>${manufacturer.email}</p>
                </div>
                <div class="col-md-6">
                    <label class="fw-bold">Phone</label>
                    <p>${manufacturer.phone}</p>
                </div>
                <div class="col-md-6">
                    <label class="fw-bold">Country</label>
                    <p>${manufacturer.country}</p>
                </div>
                <div class="col-md-6">
                    <label class="fw-bold">Status</label>
                    <p><span class="badge bg-${manufacturer.statusColor}">${manufacturer.status}</span></p>
                </div>
                <div class="col-12">
                    <label class="fw-bold">Address</label>
                    <p>${manufacturer.address}</p>
                </div>
                <div class="col-12">
                    <label class="fw-bold">Categories</label>
                    <p>
                        ${manufacturer.categories.map(category => 
                            `<span class="badge bg-info me-1">${category}</span>`
                        ).join('')}
                    </p>
                </div>
                <div class="col-12">
                    <label class="fw-bold">Description</label>
                    <p>${manufacturer.description || 'No description available.'}</p>
                </div>
            </div>

            <hr>

            <div class="row g-3">
                <div class="col-md-4">
                    <div class="card">
                        <div class="card-body text-center">
                            <h5>${manufacturer.stats.products}</h5>
                            <p class="mb-0">Total Products</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card">
                        <div class="card-body text-center">
                            <h5>${manufacturer.stats.activeOrders}</h5>
                            <p class="mb-0">Active Orders</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card">
                        <div class="card-body text-center">
                            <h5>${formatCurrency(manufacturer.stats.totalRevenue)}</h5>
                            <p class="mb-0">Total Revenue</p>
                        </div>
                    </div>
                </div>
            </div>

            <hr>

            <h5 class="mb-3">Recent Products</h5>
            <div class="row g-3">
                ${manufacturer.recentProducts.map(product => `
                    <div class="col-md-4">
                        <div class="card">
                            <img src="${product.image}" class="card-img-top" alt="${product.name}">
                            <div class="card-body">
                                <h6 class="card-title">${product.name}</h6>
                                <p class="card-text">${formatCurrency(product.price)}</p>
                            </div>
                        </div>
                    </div>
                `).join('')}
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

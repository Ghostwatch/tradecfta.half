// Logistics Providers Management JavaScript

document.addEventListener('DOMContentLoaded', () => {
    initializeLogisticsManagement();
    setupEventListeners();
});

// Initialize Logistics Management
function initializeLogisticsManagement() {
    initializeSelect2();
    initializeDataTable();
    setupFileUpload();
}

// Setup Event Listeners
function setupEventListeners() {
    // Filter form submission
    document.getElementById('logisticsFilters').addEventListener('submit', (e) => {
        e.preventDefault();
        applyFilters();
    });

    // Auto-filter on select changes
    document.querySelectorAll('#logisticsFilters select').forEach(select => {
        select.addEventListener('change', () => {
            applyFilters();
        });
    });

    // Search input with debounce
    const searchInput = document.querySelector('#logisticsFilters input[name="search"]');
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
        $('#logisticsFilters select').select2({
            width: '100%'
        });

        $('#addLogisticsForm select[multiple]').select2({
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
                url: '/api/logistics-providers',
                data: function (d) {
                    const filters = new FormData(document.getElementById('logisticsFilters'));
                    for (let [key, value] of filters.entries()) {
                        d[key] = value;
                    }
                }
            },
            columns: [
                { data: 'id' },
                { data: 'companyName' },
                { data: 'serviceTypes' },
                { data: 'coverage' },
                { data: 'activeShipments' },
                { data: 'rating' },
                { data: 'status' },
                { data: null, orderable: false }
            ],
            columnDefs: [{
                targets: -1,
                render: function (data, type, row) {
                    return `
                        <div class="btn-group">
                            <button class="btn btn-sm btn-outline-primary" onclick="viewProvider('${row.id}')">
                                <i class="material-icons">visibility</i>
                            </button>
                            <button class="btn btn-sm btn-outline-success" onclick="editProvider('${row.id}')">
                                <i class="material-icons">edit</i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger" onclick="deleteProvider('${row.id}')">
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
    const filters = new FormData(document.getElementById('logisticsFilters'));
    const queryString = new URLSearchParams(filters).toString();
    
    try {
        const response = await fetch(`/api/logistics-providers?${queryString}`);
        const data = await response.json();
        
        if (data.success) {
            updateProvidersTable(data.providers);
            updatePagination(data.pagination);
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error applying filters:', error);
        showErrorNotification('Failed to apply filters');
    }
}

// View Provider Details
async function viewProvider(providerId) {
    try {
        const response = await fetch(`/api/logistics-providers/${providerId}`);
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('providerDetails').innerHTML = generateProviderDetailsHTML(data.provider);
            new bootstrap.Modal(document.getElementById('providerDetailsModal')).show();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error viewing provider:', error);
        showErrorNotification('Failed to load provider details');
    }
}

// Edit Provider
function editProvider(providerId) {
    window.location.href = `/logistics-providers/edit/${providerId}`;
}

// Delete Provider
async function deleteProvider(providerId) {
    if (!confirm('Are you sure you want to delete this provider? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/logistics-providers/${providerId}`, {
            method: 'DELETE'
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Provider deleted successfully');
            applyFilters(); // Refresh the table
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error deleting provider:', error);
        showErrorNotification('Failed to delete provider');
    }
}

// Save New Provider
async function saveProvider() {
    const form = document.getElementById('addLogisticsForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const formData = new FormData(form);
    try {
        const response = await fetch('/api/logistics-providers', {
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Provider added successfully');
            bootstrap.Modal.getInstance(document.getElementById('addLogisticsModal')).hide();
            form.reset();
            applyFilters(); // Refresh the table
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error saving provider:', error);
        showErrorNotification('Failed to save provider');
    }
}

// Export Providers
function exportLogistics() {
    const filters = new FormData(document.getElementById('logisticsFilters'));
    const queryString = new URLSearchParams(filters).toString();
    window.location.href = `/api/logistics-providers/export?${queryString}`;
}

// Add Rate Row
function addRate() {
    const container = document.getElementById('ratesContainer');
    const rateRow = document.createElement('div');
    rateRow.className = 'rate-row mb-2';
    rateRow.innerHTML = `
        <div class="row">
            <div class="col-md-4">
                <input type="text" class="form-control" name="rateNames[]" placeholder="Service Name">
            </div>
            <div class="col-md-4">
                <input type="number" class="form-control" name="rateValues[]" placeholder="Rate">
            </div>
            <div class="col-md-3">
                <select class="form-select" name="rateUnits[]">
                    <option value="per_kg">Per KG</option>
                    <option value="per_km">Per KM</option>
                    <option value="flat">Flat Rate</option>
                </select>
            </div>
            <div class="col-md-1">
                <button type="button" class="btn btn-outline-danger" onclick="removeRate(this)">
                    <i class="material-icons">remove</i>
                </button>
            </div>
        </div>
    `;
    container.appendChild(rateRow);
}

// Remove Rate Row
function removeRate(button) {
    button.closest('.rate-row').remove();
}

// Generate Provider Details HTML
function generateProviderDetailsHTML(provider) {
    return `
        <div class="provider-profile">
            <div class="text-center mb-4">
                <img src="${provider.logo}" class="rounded mb-2" width="128">
                <h4>${provider.companyName}</h4>
                <div class="rating">
                    <span class="text-warning">★</span>
                    <span>${provider.rating}</span>
                    <small class="text-muted">(${provider.reviewsCount} reviews)</small>
                </div>
            </div>
            
            <div class="row g-3">
                <div class="col-md-6">
                    <label class="fw-bold">Email</label>
                    <p>${provider.email}</p>
                </div>
                <div class="col-md-6">
                    <label class="fw-bold">Phone</label>
                    <p>${provider.phone}</p>
                </div>
                <div class="col-md-6">
                    <label class="fw-bold">Country</label>
                    <p>${provider.country}</p>
                </div>
                <div class="col-md-6">
                    <label class="fw-bold">Status</label>
                    <p><span class="badge bg-${provider.statusColor}">${provider.status}</span></p>
                </div>
                <div class="col-12">
                    <label class="fw-bold">Address</label>
                    <p>${provider.address}</p>
                </div>
                <div class="col-12">
                    <label class="fw-bold">Service Types</label>
                    <p>
                        ${provider.serviceTypes.map(type => 
                            `<span class="badge bg-info me-1">${type}</span>`
                        ).join('')}
                    </p>
                </div>
                <div class="col-12">
                    <label class="fw-bold">Coverage Areas</label>
                    <p>
                        ${provider.coverageAreas.map(area => 
                            `<span class="badge bg-secondary me-1">${area}</span>`
                        ).join('')}
                    </p>
                </div>
            </div>

            <hr>

            <h5>Service Rates</h5>
            <div class="table-responsive mb-4">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Service</th>
                            <th>Rate</th>
                            <th>Unit</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${provider.rates.map(rate => `
                            <tr>
                                <td>${rate.name}</td>
                                <td>${formatCurrency(rate.value)}</td>
                                <td>${rate.unit}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>

            <hr>

            <div class="row g-3">
                <div class="col-md-4">
                    <div class="card">
                        <div class="card-body text-center">
                            <h5>${provider.stats.activeShipments}</h5>
                            <p class="mb-0">Active Shipments</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card">
                        <div class="card-body text-center">
                            <h5>${provider.stats.completedShipments}</h5>
                            <p class="mb-0">Completed Shipments</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="card">
                        <div class="card-body text-center">
                            <h5>${formatCurrency(provider.stats.totalRevenue)}</h5>
                            <p class="mb-0">Total Revenue</p>
                        </div>
                    </div>
                </div>
            </div>

            <hr>

            <h5>Recent Shipments</h5>
            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Tracking ID</th>
                            <th>From</th>
                            <th>To</th>
                            <th>Status</th>
                            <th>Date</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${provider.recentShipments.map(shipment => `
                            <tr>
                                <td>${shipment.trackingId}</td>
                                <td>${shipment.origin}</td>
                                <td>${shipment.destination}</td>
                                <td><span class="badge bg-${shipment.statusColor}">${shipment.status}</span></td>
                                <td>${formatDate(shipment.date)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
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

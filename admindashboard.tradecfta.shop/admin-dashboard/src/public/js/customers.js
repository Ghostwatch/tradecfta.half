// Customers Management JavaScript

document.addEventListener('DOMContentLoaded', () => {
    initializeCustomersManagement();
    setupEventListeners();
    initializeCharts();
});

// Initialize Customers Management
function initializeCustomersManagement() {
    initializeSelect2();
    initializeDataTable();
}

// Setup Event Listeners
function setupEventListeners() {
    // Filter form submission
    document.getElementById('customerFilters').addEventListener('submit', (e) => {
        e.preventDefault();
        applyFilters();
    });

    // Auto-filter on select changes
    document.querySelectorAll('#customerFilters select').forEach(select => {
        select.addEventListener('change', () => {
            applyFilters();
        });
    });

    // Search input with debounce
    const searchInput = document.querySelector('#customerFilters input[name="search"]');
    let debounceTimer;
    searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            applyFilters();
        }, 500);
    });
}

// Initialize Charts
function initializeCharts() {
    initializeDemographicsChart();
    initializeSegmentsChart();
}

// Initialize Demographics Chart
function initializeDemographicsChart() {
    const ctx = document.getElementById('customerDemographicsChart').getContext('2d');
    window.demographicsChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'New Customers',
                data: [],
                backgroundColor: 'rgba(46, 125, 50, 0.5)'
            }, {
                label: 'Total Orders',
                data: [],
                backgroundColor: 'rgba(245, 124, 0, 0.5)'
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
    updateDemographics('year');
}

// Initialize Segments Chart
function initializeSegmentsChart() {
    const ctx = document.getElementById('customerSegmentsChart').getContext('2d');
    window.segmentsChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['New', 'Regular', 'VIP', 'Inactive'],
            datasets: [{
                data: [],
                backgroundColor: [
                    'rgba(46, 125, 50, 0.5)',
                    'rgba(245, 124, 0, 0.5)',
                    'rgba(251, 192, 45, 0.5)',
                    'rgba(198, 198, 198, 0.5)'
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
    updateSegments();
}

// Update Demographics Chart
async function updateDemographics(period) {
    try {
        const response = await fetch(`/api/customers/demographics?period=${period}`);
        const data = await response.json();
        
        if (data.success) {
            window.demographicsChart.data.labels = data.labels;
            window.demographicsChart.data.datasets[0].data = data.newCustomers;
            window.demographicsChart.data.datasets[1].data = data.totalOrders;
            window.demographicsChart.update();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error updating demographics:', error);
        showErrorNotification('Failed to update demographics chart');
    }
}

// Update Segments Chart
async function updateSegments() {
    try {
        const response = await fetch('/api/customers/segments');
        const data = await response.json();
        
        if (data.success) {
            window.segmentsChart.data.datasets[0].data = [
                data.segments.new,
                data.segments.regular,
                data.segments.vip,
                data.segments.inactive
            ];
            window.segmentsChart.update();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error updating segments:', error);
        showErrorNotification('Failed to update segments chart');
    }
}

// Initialize Select2 for Enhanced Dropdowns
function initializeSelect2() {
    if (typeof $.fn.select2 !== 'undefined') {
        $('#customerFilters select').select2({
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
                url: '/api/customers',
                data: function (d) {
                    const filters = new FormData(document.getElementById('customerFilters'));
                    for (let [key, value] of filters.entries()) {
                        d[key] = value;
                    }
                }
            },
            columns: [
                { data: 'id' },
                { data: 'name' },
                { data: 'email' },
                { data: 'orderCount' },
                { data: 'totalSpent' },
                { data: 'lastOrderDate' },
                { data: 'status' },
                { data: null, orderable: false }
            ],
            columnDefs: [{
                targets: -1,
                render: function (data, type, row) {
                    return `
                        <div class="btn-group">
                            <button class="btn btn-sm btn-outline-primary" onclick="viewCustomer('${row.id}')">
                                <i class="material-icons">visibility</i>
                            </button>
                            <button class="btn btn-sm btn-outline-success" onclick="editCustomer('${row.id}')">
                                <i class="material-icons">edit</i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger" onclick="deleteCustomer('${row.id}')">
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
    const filters = new FormData(document.getElementById('customerFilters'));
    const queryString = new URLSearchParams(filters).toString();
    
    try {
        const response = await fetch(`/api/customers?${queryString}`);
        const data = await response.json();
        
        if (data.success) {
            updateCustomersTable(data.customers);
            updatePagination(data.pagination);
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error applying filters:', error);
        showErrorNotification('Failed to apply filters');
    }
}

// View Customer Details
async function viewCustomer(customerId) {
    try {
        const response = await fetch(`/api/customers/${customerId}`);
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('customerDetails').innerHTML = generateCustomerDetailsHTML(data.customer);
            new bootstrap.Modal(document.getElementById('customerDetailsModal')).show();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error viewing customer:', error);
        showErrorNotification('Failed to load customer details');
    }
}

// Edit Customer
function editCustomer(customerId) {
    window.location.href = `/customers/edit/${customerId}`;
}

// Delete Customer
async function deleteCustomer(customerId) {
    if (!confirm('Are you sure you want to delete this customer? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/customers/${customerId}`, {
            method: 'DELETE'
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Customer deleted successfully');
            applyFilters(); // Refresh the table
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error deleting customer:', error);
        showErrorNotification('Failed to delete customer');
    }
}

// Save New Customer
async function saveCustomer() {
    const form = document.getElementById('addCustomerForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const formData = new FormData(form);
    try {
        const response = await fetch('/api/customers', {
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Customer added successfully');
            bootstrap.Modal.getInstance(document.getElementById('addCustomerModal')).hide();
            form.reset();
            applyFilters(); // Refresh the table
            updateSegments(); // Update segments chart
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error saving customer:', error);
        showErrorNotification('Failed to save customer');
    }
}

// Export Customers
function exportCustomers() {
    const filters = new FormData(document.getElementById('customerFilters'));
    const queryString = new URLSearchParams(filters).toString();
    window.location.href = `/api/customers/export?${queryString}`;
}

// Generate Customer Details HTML
function generateCustomerDetailsHTML(customer) {
    return `
        <div class="customer-profile">
            <div class="text-center mb-4">
                <img src="${customer.avatar}" class="rounded-circle mb-2" width="128">
                <h4>${customer.name}</h4>
                ${customer.isVip ? '<span class="badge bg-warning">VIP Customer</span>' : ''}
            </div>
            
            <div class="row g-3">
                <div class="col-md-6">
                    <label class="fw-bold">Email</label>
                    <p>${customer.email}</p>
                </div>
                <div class="col-md-6">
                    <label class="fw-bold">Phone</label>
                    <p>${customer.phone || 'N/A'}</p>
                </div>
                <div class="col-md-6">
                    <label class="fw-bold">Country</label>
                    <p>${customer.country}</p>
                </div>
                <div class="col-md-6">
                    <label class="fw-bold">Status</label>
                    <p><span class="badge bg-${customer.statusColor}">${customer.status}</span></p>
                </div>
                <div class="col-12">
                    <label class="fw-bold">Address</label>
                    <p>${customer.address || 'N/A'}</p>
                </div>
            </div>

            <hr>

            <div class="row g-3">
                <div class="col-md-3">
                    <div class="card">
                        <div class="card-body text-center">
                            <h5>${customer.stats.totalOrders}</h5>
                            <p class="mb-0">Total Orders</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card">
                        <div class="card-body text-center">
                            <h5>${formatCurrency(customer.stats.totalSpent)}</h5>
                            <p class="mb-0">Total Spent</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card">
                        <div class="card-body text-center">
                            <h5>${formatCurrency(customer.stats.averageOrderValue)}</h5>
                            <p class="mb-0">Avg. Order</p>
                        </div>
                    </div>
                </div>
                <div class="col-md-3">
                    <div class="card">
                        <div class="card-body text-center">
                            <h5>${customer.stats.lastOrderDays} days</h5>
                            <p class="mb-0">Last Order</p>
                        </div>
                    </div>
                </div>
            </div>

            <hr>

            <h5>Recent Orders</h5>
            <div class="table-responsive">
                <table class="table">
                    <thead>
                        <tr>
                            <th>Order ID</th>
                            <th>Date</th>
                            <th>Items</th>
                            <th>Total</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${customer.recentOrders.map(order => `
                            <tr>
                                <td>${order.id}</td>
                                <td>${formatDate(order.date)}</td>
                                <td>${order.itemCount} items</td>
                                <td>${formatCurrency(order.total)}</td>
                                <td><span class="badge bg-${order.statusColor}">${order.status}</span></td>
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

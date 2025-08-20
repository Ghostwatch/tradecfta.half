// Orders Management JavaScript

document.addEventListener('DOMContentLoaded', () => {
    initializeOrdersManagement();
    setupEventListeners();
    initializeCharts();
});

// Initialize Orders Management
function initializeOrdersManagement() {
    initializeSelect2();
    initializeDataTable();
    initializeMap();
}

// Initialize Charts
function initializeCharts() {
    initializeOrderTrendsChart();
    initializeOrderStatusChart();
}

// Initialize Order Trends Chart
function initializeOrderTrendsChart() {
    const ctx = document.getElementById('orderTrendsChart').getContext('2d');
    window.orderTrendsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'Orders',
                    data: [],
                    borderColor: '#2196F3',
                    backgroundColor: 'rgba(33, 150, 243, 0.1)',
                    fill: true
                },
                {
                    label: 'Revenue',
                    data: [],
                    borderColor: '#4CAF50',
                    backgroundColor: 'rgba(76, 175, 80, 0.1)',
                    fill: true,
                    yAxisID: 'revenue'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Number of Orders'
                    }
                },
                revenue: {
                    position: 'right',
                    beginAtZero: true,
                    title: {
                        display: true,
                        text: 'Revenue'
                    }
                }
            }
        }
    });
    
    updateOrdersChart('weekly');
}

// Initialize Order Status Chart
function initializeOrderStatusChart() {
    const ctx = document.getElementById('orderStatusChart').getContext('2d');
    window.orderStatusChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: [
                    '#2196F3', // Pending
                    '#FF9800', // In Transit
                    '#4CAF50', // Delivered
                    '#F44336', // Cancelled
                    '#9E9E9E'  // Other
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
    
    updateOrderStatusChart();
}

// Initialize Map
function initializeMap() {
    if (typeof google !== 'undefined' && document.getElementById('trackingMap')) {
        const mapOptions = {
            center: { lat: 0, lng: 0 },
            zoom: 2,
            styles: getDarkModeMapStyles()
        };
        window.trackingMap = new google.maps.Map(document.getElementById('trackingMap'), mapOptions);
    }
}

// Setup Event Listeners
function setupEventListeners() {
    // Filter form submission
    document.getElementById('orderFilters').addEventListener('submit', (e) => {
        e.preventDefault();
        applyFilters();
    });

    // Auto-filter on select changes
    document.querySelectorAll('#orderFilters select').forEach(select => {
        select.addEventListener('change', () => {
            if (select.name === 'date_range' && select.value === 'custom') {
                document.getElementById('customDateRange').style.display = 'flex';
            } else if (select.name === 'date_range') {
                document.getElementById('customDateRange').style.display = 'none';
                applyFilters();
            } else {
                applyFilters();
            }
        });
    });

    // Search input with debounce
    const searchInput = document.querySelector('#orderFilters input[name="search"]');
    let debounceTimer;
    searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            applyFilters();
        }, 500);
    });

    // Date range inputs
    document.querySelectorAll('#customDateRange input').forEach(input => {
        input.addEventListener('change', () => {
            applyFilters();
        });
    });
}

// Update Charts
async function updateOrdersChart(period) {
    try {
        const response = await fetch(`/api/orders/analytics/trends?period=${period}`);
        const data = await response.json();
        
        if (data.success) {
            window.orderTrendsChart.data.labels = data.labels;
            window.orderTrendsChart.data.datasets[0].data = data.orders;
            window.orderTrendsChart.data.datasets[1].data = data.revenue;
            window.orderTrendsChart.update();
            
            // Update active button
            document.querySelectorAll('.btn-group button').forEach(btn => {
                btn.classList.remove('active');
                if (btn.onclick.toString().includes(period)) {
                    btn.classList.add('active');
                }
            });
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error updating orders chart:', error);
        showErrorNotification('Failed to update orders chart');
    }
}

async function updateOrderStatusChart() {
    try {
        const response = await fetch('/api/orders/analytics/status');
        const data = await response.json();
        
        if (data.success) {
            window.orderStatusChart.data.labels = data.labels;
            window.orderStatusChart.data.datasets[0].data = data.values;
            window.orderStatusChart.update();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error updating status chart:', error);
        showErrorNotification('Failed to update status chart');
    }
}

// Apply Filters
async function applyFilters() {
    const filters = new FormData(document.getElementById('orderFilters'));
    const queryString = new URLSearchParams(filters).toString();
    
    try {
        const response = await fetch(`/api/orders?${queryString}`);
        const data = await response.json();
        
        if (data.success) {
            updateOrdersTable(data.orders);
            updatePagination(data.pagination);
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error applying filters:', error);
        showErrorNotification('Failed to apply filters');
    }
}

// View Order Details
async function viewOrder(orderId) {
    try {
        const response = await fetch(`/api/orders/${orderId}`);
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('orderDetails').innerHTML = generateOrderDetailsHTML(data.order);
            new bootstrap.Modal(document.getElementById('orderDetailsModal')).show();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error viewing order:', error);
        showErrorNotification('Failed to load order details');
    }
}

// Track Order
async function trackOrder(orderId) {
    try {
        const response = await fetch(`/api/orders/${orderId}/tracking`);
        const data = await response.json();
        
        if (data.success) {
            document.getElementById('trackingTimeline').innerHTML = generateTrackingTimelineHTML(data.events);
            updateTrackingMap(data.locations);
            new bootstrap.Modal(document.getElementById('orderTrackingModal')).show();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error tracking order:', error);
        showErrorNotification('Failed to load tracking information');
    }
}

// Update Tracking Map
function updateTrackingMap(locations) {
    if (!window.trackingMap || !locations.length) return;

    const bounds = new google.maps.LatLngBounds();
    const path = locations.map(loc => new google.maps.LatLng(loc.latitude, loc.longitude));
    
    // Create the polyline
    new google.maps.Polyline({
        path: path,
        geodesic: true,
        strokeColor: '#2196F3',
        strokeOpacity: 1.0,
        strokeWeight: 2,
        map: window.trackingMap
    });

    // Add markers
    locations.forEach((loc, index) => {
        const position = new google.maps.LatLng(loc.latitude, loc.longitude);
        bounds.extend(position);

        new google.maps.Marker({
            position: position,
            map: window.trackingMap,
            title: loc.location_name,
            label: (index + 1).toString()
        });
    });

    window.trackingMap.fitBounds(bounds);
}

// Generate Order Details HTML
function generateOrderDetailsHTML(order) {
    return `
        <div class="order-details">
            <div class="row">
                <div class="col-md-6">
                    <div class="order-section">
                        <h6>Order Information</h6>
                        <table class="table table-sm">
                            <tr>
                                <th>Order ID</th>
                                <td>${order.order_id_reference}</td>
                            </tr>
                            <tr>
                                <th>Status</th>
                                <td><span class="badge bg-${order.statusColor}">${order.order_status}</span></td>
                            </tr>
                            <tr>
                                <th>Created Date</th>
                                <td>${formatDate(order.created_at)}</td>
                            </tr>
                            <tr>
                                <th>Required Delivery</th>
                                <td>${formatDate(order.required_delivery_date)}</td>
                            </tr>
                        </table>
                    </div>

                    <div class="order-section">
                        <h6>Customer Information</h6>
                        <table class="table table-sm">
                            <tr>
                                <th>Name</th>
                                <td>${order.customer_name}</td>
                            </tr>
                            <tr>
                                <th>Email</th>
                                <td>${order.customer_email}</td>
                            </tr>
                            <tr>
                                <th>Phone</th>
                                <td>${order.customer_phone || 'N/A'}</td>
                            </tr>
                        </table>
                    </div>
                </div>

                <div class="col-md-6">
                    <div class="order-section">
                        <h6>Delivery Information</h6>
                        <table class="table table-sm">
                            <tr>
                                <th>Address</th>
                                <td>${order.delivery_address}</td>
                            </tr>
                            <tr>
                                <th>Logistics Company</th>
                                <td>${order.logistics_company}</td>
                            </tr>
                            <tr>
                                <th>Tracking Number</th>
                                <td>${order.tracking_number || 'N/A'}</td>
                            </tr>
                        </table>
                    </div>

                    <div class="order-section">
                        <h6>Payment Information</h6>
                        <table class="table table-sm">
                            <tr>
                                <th>Subtotal</th>
                                <td>${order.currency}${order.subtotal}</td>
                            </tr>
                            <tr>
                                <th>Shipping</th>
                                <td>${order.currency}${order.shipping_cost}</td>
                            </tr>
                            <tr>
                                <th>Tax</th>
                                <td>${order.currency}${order.tax}</td>
                            </tr>
                            <tr>
                                <th>Total</th>
                                <td><strong>${order.currency}${order.total_order_value}</strong></td>
                            </tr>
                        </table>
                    </div>
                </div>
            </div>

            <div class="order-section">
                <h6>Order Items</h6>
                <div class="order-items">
                    ${order.items.map(item => `
                        <div class="order-item">
                            <img src="${item.product_image}" alt="${item.product_name}" class="order-item-image">
                            <div class="order-item-details">
                                <h6 class="mb-1">${item.product_name}</h6>
                                <p class="mb-0 text-muted">SKU: ${item.product_id_sku}</p>
                                <small class="text-muted">Quantity: ${item.quantity_ordered}</small>
                            </div>
                            <div class="order-item-price">
                                <h6 class="mb-1">${order.currency}${item.unit_price}</h6>
                                <small class="text-muted">Total: ${order.currency}${item.line_total}</small>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        </div>
    `;
}

// Generate Tracking Timeline HTML
function generateTrackingTimelineHTML(events) {
    return `
        ${events.map(event => `
            <div class="tracking-event">
                <div class="tracking-icon">
                    <i class="material-icons">${getTrackingIcon(event.event_type)}</i>
                </div>
                <div class="tracking-content">
                    <h6>${event.event_title}</h6>
                    <p>${event.event_description}</p>
                    <span class="tracking-time">${formatDate(event.event_timestamp)}</span>
                </div>
            </div>
        `).join('')}
    `;
}

// Get Tracking Icon
function getTrackingIcon(eventType) {
    const icons = {
        'order_placed': 'shopping_cart',
        'order_confirmed': 'check_circle',
        'pickup_scheduled': 'schedule',
        'picked_up': 'local_shipping',
        'in_transit': 'sync',
        'out_for_delivery': 'directions_bike',
        'delivered': 'done_all',
        'failed_delivery': 'error',
        'cancelled': 'cancel',
        'default': 'info'
    };
    return icons[eventType] || icons.default;
}

// Add Order Item Row
function addOrderItem() {
    const itemsContainer = document.getElementById('orderItems');
    const itemIndex = itemsContainer.children.length;
    
    const itemRow = document.createElement('div');
    itemRow.className = 'order-item mb-3';
    itemRow.innerHTML = `
        <div class="row">
            <div class="col-md-4">
                <label class="form-label">Product</label>
                <select name="items[${itemIndex}][product_id]" class="form-select" required>
                    <option value="">Select Product</option>
                    {{#each products}}
                    <option value="{{this.id}}">{{this.name}}</option>
                    {{/each}}
                </select>
            </div>
            <div class="col-md-2">
                <label class="form-label">Quantity</label>
                <input type="number" name="items[${itemIndex}][quantity]" class="form-control" min="1" required>
            </div>
            <div class="col-md-3">
                <label class="form-label">Unit Price</label>
                <input type="number" name="items[${itemIndex}][unit_price]" class="form-control" step="0.01" required>
            </div>
            <div class="col-md-3">
                <label class="form-label">Actions</label>
                <button type="button" class="btn btn-outline-danger" onclick="removeOrderItem(this)">
                    <i class="material-icons">delete</i> Remove
                </button>
            </div>
        </div>
    `;
    
    itemsContainer.appendChild(itemRow);
    initializeSelect2();
}

// Remove Order Item Row
function removeOrderItem(button) {
    button.closest('.order-item').remove();
}

// Save Order
async function saveOrder() {
    const form = document.getElementById('createOrderForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const formData = new FormData(form);
    try {
        const response = await fetch('/api/orders', {
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Order created successfully');
            bootstrap.Modal.getInstance(document.getElementById('createOrderModal')).hide();
            form.reset();
            applyFilters();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error saving order:', error);
        showErrorNotification('Failed to save order');
    }
}

// Cancel Order
async function cancelOrder(orderId) {
    if (!confirm('Are you sure you want to cancel this order? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/orders/${orderId}/cancel`, {
            method: 'POST'
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Order cancelled successfully');
            applyFilters();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error cancelling order:', error);
        showErrorNotification('Failed to cancel order');
    }
}

// Export Orders
function exportOrders() {
    const filters = new FormData(document.getElementById('orderFilters'));
    const queryString = new URLSearchParams(filters).toString();
    window.location.href = `/api/orders/export?${queryString}`;
}

// Dark Mode Map Styles
function getDarkModeMapStyles() {
    return [
        { elementType: 'geometry', stylers: [{ color: '#242f3e' }] },
        { elementType: 'labels.text.stroke', stylers: [{ color: '#242f3e' }] },
        { elementType: 'labels.text.fill', stylers: [{ color: '#746855' }] },
        {
            featureType: 'administrative.locality',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#d59563' }]
        },
        {
            featureType: 'road',
            elementType: 'geometry',
            stylers: [{ color: '#38414e' }]
        },
        {
            featureType: 'road',
            elementType: 'geometry.stroke',
            stylers: [{ color: '#212a37' }]
        },
        {
            featureType: 'road',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#9ca5b3' }]
        },
        {
            featureType: 'water',
            elementType: 'geometry',
            stylers: [{ color: '#17263c' }]
        }
    ];
}

// Format Date Helper
function formatDate(dateString) {
    if (!dateString) return '-';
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

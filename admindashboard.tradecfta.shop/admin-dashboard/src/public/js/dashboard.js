// Dashboard Data Management
const API_ENDPOINTS = {
    users: 'http://localhost:3710/api',
    orders: 'http://localhost:3740/api',
    products: 'http://localhost:3730/api',
    ads: 'http://localhost:3750/api',
    blog: 'http://localhost:3720/api',
    logistics: 'http://localhost:3760/api'
};

// Initialize Dashboard
document.addEventListener('DOMContentLoaded', () => {
    initializeDashboard();
    setupEventListeners();
    startAutoRefresh();
});

// Main Dashboard Initialization
async function initializeDashboard() {
    try {
        await Promise.all([
            loadStatistics(),
            loadRecentOrders(),
            loadActivityTimeline(),
            initializeCharts(),
            loadTopProducts()
        ]);
    } catch (error) {
        console.error('Dashboard initialization error:', error);
        showErrorNotification('Failed to load dashboard data');
    }
}

// Load Statistics
async function loadStatistics() {
    try {
        const [usersData, ordersData, revenueData, campaignData] = await Promise.all([
            fetchUserStats(),
            fetchOrderStats(),
            fetchRevenueStats(),
            fetchCampaignStats()
        ]);

        updateStatisticsDisplay(usersData, ordersData, revenueData, campaignData);
    } catch (error) {
        console.error('Error loading statistics:', error);
        showErrorNotification('Failed to load statistics');
    }
}

// Fetch User Statistics
async function fetchUserStats() {
    try {
        const response = await fetch(`${API_ENDPOINTS.users}/users/stats`);
        const data = await response.json();
        
        document.getElementById('usersStats').querySelector('.stats-value').textContent = data.totalUsers;
        document.getElementById('userGrowth').textContent = data.growthRate;
        
        return data;
    } catch (error) {
        console.error('Error fetching user stats:', error);
        throw error;
    }
}

// Fetch Order Statistics
async function fetchOrderStats() {
    try {
        const response = await fetch(`${API_ENDPOINTS.orders}/orders/stats`);
        const data = await response.json();
        
        document.getElementById('ordersStats').querySelector('.stats-value').textContent = data.activeOrders;
        document.getElementById('pendingOrders').textContent = data.pendingOrders;
        document.getElementById('inTransit').textContent = data.inTransitOrders;
        
        return data;
    } catch (error) {
        console.error('Error fetching order stats:', error);
        throw error;
    }
}

// Fetch Revenue Statistics
async function fetchRevenueStats() {
    try {
        const response = await fetch(`${API_ENDPOINTS.orders}/revenue/stats`);
        const data = await response.json();
        
        document.getElementById('revenueStats').querySelector('.stats-value').textContent = 
            formatCurrency(data.totalRevenue);
        document.getElementById('revenueGrowth').textContent = data.growthRate;
        
        return data;
    } catch (error) {
        console.error('Error fetching revenue stats:', error);
        throw error;
    }
}

// Fetch Campaign Statistics
async function fetchCampaignStats() {
    try {
        const response = await fetch(`${API_ENDPOINTS.ads}/campaigns/stats`);
        const data = await response.json();
        
        document.getElementById('campaignStats').querySelector('.stats-value').textContent = 
            data.activeCampaigns;
        document.getElementById('clickThrough').textContent = data.averageCTR;
        document.getElementById('adSpend').textContent = formatCurrency(data.totalSpend);
        
        return data;
    } catch (error) {
        console.error('Error fetching campaign stats:', error);
        throw error;
    }
}

// Initialize Charts
function initializeCharts() {
    const ctx = document.getElementById('salesTrendsChart').getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(46, 125, 50, 0.2)');
    gradient.addColorStop(1, 'rgba(46, 125, 50, 0)');

    salesTrendsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Sales',
                data: [],
                borderColor: '#2E7D32',
                backgroundColor: gradient,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        display: true,
                        drawBorder: false
                    }
                },
                x: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}

// Update Chart Data
async function updateChart(period) {
    try {
        const response = await fetch(`${API_ENDPOINTS.orders}/sales/trends?period=${period}`);
        const data = await response.json();
        
        salesTrendsChart.data.labels = data.labels;
        salesTrendsChart.data.datasets[0].data = data.values;
        salesTrendsChart.update();
    } catch (error) {
        console.error('Error updating chart:', error);
        showErrorNotification('Failed to update sales chart');
    }
}

// Load Recent Orders
async function loadRecentOrders() {
    try {
        const response = await fetch(`${API_ENDPOINTS.orders}/orders/recent`);
        const orders = await response.json();
        
        const tableBody = document.getElementById('recentOrdersTable').querySelector('tbody');
        tableBody.innerHTML = orders.map(order => `
            <tr>
                <td>${order.order_id_reference}</td>
                <td>${order.customer_name}</td>
                <td>${order.items_count} items</td>
                <td>${formatCurrency(order.total_order_value)}</td>
                <td>
                    <span class="status-badge status-${order.order_status.toLowerCase()}">
                        ${order.order_status}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1" onclick="viewOrder('${order.id}')">
                        <i class="material-icons">visibility</i>
                    </button>
                    <button class="btn btn-sm btn-outline-success" onclick="updateOrderStatus('${order.id}')">
                        <i class="material-icons">edit</i>
                    </button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        console.error('Error loading recent orders:', error);
        showErrorNotification('Failed to load recent orders');
    }
}

// Load Activity Timeline
async function loadActivityTimeline() {
    try {
        const response = await fetch(`${API_ENDPOINTS.users}/activity/recent`);
        const activities = await response.json();
        
        const timeline = document.getElementById('activityTimeline');
        timeline.innerHTML = activities.map(activity => `
            <div class="timeline-item fade-in">
                <div class="timeline-icon bg-${activity.type}">
                    <i class="material-icons">${getActivityIcon(activity.type)}</i>
                </div>
                <div class="timeline-content">
                    <p class="mb-1">${activity.description}</p>
                    <small class="text-muted">${formatTimeAgo(activity.timestamp)}</small>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading activity timeline:', error);
        showErrorNotification('Failed to load activity timeline');
    }
}

// Load Top Products
async function loadTopProducts(period = 'month') {
    try {
        const response = await fetch(`${API_ENDPOINTS.products}/products/top?period=${period}`);
        const products = await response.json();
        
        const productList = document.getElementById('topProductsList');
        productList.innerHTML = products.map(product => `
            <div class="product-item fade-in">
                <img src="${product.primary_image_url}" alt="${product.product_name}" class="product-thumb me-3">
                <div class="flex-grow-1">
                    <h6 class="mb-1">${product.product_name}</h6>
                    <p class="text-muted mb-0">${formatCurrency(product.total_sales)} Sales</p>
                </div>
                <div class="ms-2">
                    <span class="badge bg-success">+${product.growth_rate}%</span>
                </div>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading top products:', error);
        showErrorNotification('Failed to load top products');
    }
}

// Utility Functions
function formatCurrency(value) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(value);
}

function formatTimeAgo(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);
    
    let interval = Math.floor(seconds / 31536000);
    if (interval > 1) return `${interval} years ago`;
    
    interval = Math.floor(seconds / 2592000);
    if (interval > 1) return `${interval} months ago`;
    
    interval = Math.floor(seconds / 86400);
    if (interval > 1) return `${interval} days ago`;
    
    interval = Math.floor(seconds / 3600);
    if (interval > 1) return `${interval} hours ago`;
    
    interval = Math.floor(seconds / 60);
    if (interval > 1) return `${interval} minutes ago`;
    
    return 'just now';
}

function getActivityIcon(type) {
    const icons = {
        order: 'shopping_cart',
        user: 'person',
        product: 'inventory_2',
        campaign: 'campaign',
        article: 'article',
        default: 'notifications'
    };
    return icons[type] || icons.default;
}

function showErrorNotification(message) {
    // Implement your preferred notification system
    alert(message);
}

// Auto Refresh
function startAutoRefresh() {
    setInterval(() => {
        loadStatistics();
        loadRecentOrders();
        loadActivityTimeline();
    }, 300000); // Refresh every 5 minutes
}

// Event Handlers
function setupEventListeners() {
    // Add event listeners for buttons and interactions
    document.querySelectorAll('[data-bs-toggle="dropdown"]').forEach(dropdown => {
        new bootstrap.Dropdown(dropdown);
    });
}

// Export Functions
function exportOrders() {
    // Implement export functionality
    alert('Export functionality to be implemented');
}

// View Order Details
function viewOrder(orderId) {
    window.location.href = `/orders/${orderId}`;
}

// Update Order Status
function updateOrderStatus(orderId) {
    // Implement status update modal
    alert('Status update functionality to be implemented');
}

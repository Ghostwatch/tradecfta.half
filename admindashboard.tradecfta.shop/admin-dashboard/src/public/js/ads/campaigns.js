// Initialize necessary components when the document is ready
document.addEventListener('DOMContentLoaded', function() {
    initializeDataTable();
    initializeCharts();
    initializeSelect2();
    setupEventListeners();
    loadInitialData();
});

// Initialize DataTable
function initializeDataTable() {
    const table = document.querySelector('table');
    $(table).DataTable({
        dom: '<"row"<"col-sm-12 col-md-6"l><"col-sm-12 col-md-6"f>>t<"row"<"col-sm-12 col-md-6"i><"col-sm-12 col-md-6"p>>',
        pageLength: 10,
        responsive: true,
        order: [[0, 'desc']],
        language: {
            search: "_INPUT_",
            searchPlaceholder: "Search campaigns..."
        }
    });
}

// Initialize Charts
function initializeCharts() {
    initializeCampaignPerformanceChart();
    initializeBudgetAllocationChart();
}

// Campaign Performance Chart
function initializeCampaignPerformanceChart() {
    const ctx = document.getElementById('campaignPerformanceChart').getContext('2d');
    window.campaignPerformanceChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [], // Will be populated with dates
            datasets: [{
                label: 'Impressions',
                data: [],
                borderColor: getComputedStyle(document.documentElement).getPropertyValue('--primary-color'),
                tension: 0.4
            }, {
                label: 'Clicks',
                data: [],
                borderColor: getComputedStyle(document.documentElement).getPropertyValue('--success-color'),
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'top',
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}

// Budget Allocation Chart
function initializeBudgetAllocationChart() {
    const ctx = document.getElementById('budgetAllocationChart').getContext('2d');
    window.budgetAllocationChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: [], // Will be populated with campaign names
            datasets: [{
                data: [], // Will be populated with budget amounts
                backgroundColor: [
                    '#FF6384',
                    '#36A2EB',
                    '#FFCE56',
                    '#4BC0C0',
                    '#9966FF'
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right'
                }
            }
        }
    });
}

// Initialize Select2 for multiple select inputs
function initializeSelect2() {
    $('select[multiple]').select2({
        theme: 'bootstrap-5',
        width: '100%',
        placeholder: 'Select options'
    });
}

// Setup Event Listeners
function setupEventListeners() {
    // Date range selector
    document.querySelector('select[name="date_range"]').addEventListener('change', function(e) {
        const customDateRange = document.getElementById('customDateRange');
        customDateRange.style.display = e.target.value === 'custom' ? 'flex' : 'none';
    });

    // Bid strategy selector
    document.querySelector('select[name="bid_strategy"]').addEventListener('change', function(e) {
        const manualBidSection = document.querySelector('.manual-bid');
        manualBidSection.style.display = e.target.value === 'Manual' ? 'block' : 'none';
    });

    // Campaign filters form
    document.getElementById('campaignFilters').addEventListener('change', function() {
        updateCampaignsList();
    });
}

// Load Initial Data
function loadInitialData() {
    fetchCampaignData();
    fetchPerformanceData();
    fetchBudgetData();
}

// Fetch Campaign Data
async function fetchCampaignData() {
    try {
        showLoading();
        const response = await fetch('/api/ads/campaigns');
        const data = await response.json();
        updateCampaignsList(data);
    } catch (error) {
        showError('Failed to load campaign data');
    } finally {
        hideLoading();
    }
}

// Update Performance Chart
async function updatePerformanceChart(timeframe) {
    try {
        showLoading();
        const response = await fetch(`/api/ads/performance?timeframe=${timeframe}`);
        const data = await response.json();
        
        window.campaignPerformanceChart.data.labels = data.labels;
        window.campaignPerformanceChart.data.datasets[0].data = data.impressions;
        window.campaignPerformanceChart.data.datasets[1].data = data.clicks;
        window.campaignPerformanceChart.update();
    } catch (error) {
        showError('Failed to update performance chart');
    } finally {
        hideLoading();
    }
}

// Campaign Management Functions
async function saveCampaign() {
    const form = document.getElementById('createCampaignForm');
    const formData = new FormData(form);
    
    try {
        showLoading();
        const response = await fetch('/api/ads/campaigns', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(Object.fromEntries(formData))
        });
        
        if (!response.ok) throw new Error('Failed to create campaign');
        
        showSuccess('Campaign created successfully');
        $('#createCampaignModal').modal('hide');
        fetchCampaignData();
    } catch (error) {
        showError('Failed to create campaign');
    } finally {
        hideLoading();
    }
}

async function viewCampaign(campaignId) {
    try {
        showLoading();
        const response = await fetch(`/api/ads/campaigns/${campaignId}`);
        const campaign = await response.json();
        
        document.getElementById('campaignDetails').innerHTML = generateCampaignDetailsHTML(campaign);
        $('#campaignDetailsModal').modal('show');
    } catch (error) {
        showError('Failed to load campaign details');
    } finally {
        hideLoading();
    }
}

async function editCampaign(campaignId) {
    try {
        showLoading();
        const response = await fetch(`/api/ads/campaigns/${campaignId}`);
        const campaign = await response.json();
        
        populateEditForm(campaign);
        $('#createCampaignModal').modal('show');
    } catch (error) {
        showError('Failed to load campaign for editing');
    } finally {
        hideLoading();
    }
}

async function toggleCampaignStatus(campaignId) {
    try {
        showLoading();
        const response = await fetch(`/api/ads/campaigns/${campaignId}/toggle`, {
            method: 'POST'
        });
        
        if (!response.ok) throw new Error('Failed to toggle campaign status');
        
        showSuccess('Campaign status updated');
        fetchCampaignData();
    } catch (error) {
        showError('Failed to update campaign status');
    } finally {
        hideLoading();
    }
}

async function deleteCampaign(campaignId) {
    if (!confirm('Are you sure you want to delete this campaign?')) return;
    
    try {
        showLoading();
        const response = await fetch(`/api/ads/campaigns/${campaignId}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) throw new Error('Failed to delete campaign');
        
        showSuccess('Campaign deleted successfully');
        fetchCampaignData();
    } catch (error) {
        showError('Failed to delete campaign');
    } finally {
        hideLoading();
    }
}

// Audience Management
async function manageAudiences() {
    try {
        showLoading();
        const response = await fetch('/api/ads/audiences');
        const audiences = await response.json();
        
        document.querySelector('.audience-list').innerHTML = generateAudienceListHTML(audiences);
        $('#audienceModal').modal('show');
    } catch (error) {
        showError('Failed to load audiences');
    } finally {
        hideLoading();
    }
}

// Reports Management
async function showReports() {
    try {
        showLoading();
        const response = await fetch('/api/ads/reports');
        const reports = await response.json();
        
        document.querySelector('.reports-list').innerHTML = generateReportsListHTML(reports);
        $('#reportsModal').modal('show');
    } catch (error) {
        showError('Failed to load reports');
    } finally {
        hideLoading();
    }
}

// Helper Functions
function showLoading() {
    // Add loading state to the container
    document.querySelector('.ads-container').classList.add('loading');
}

function hideLoading() {
    // Remove loading state from the container
    document.querySelector('.ads-container').classList.remove('loading');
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

// HTML Generation Functions
function generateCampaignDetailsHTML(campaign) {
    // Generate detailed HTML for campaign details modal
    return `
        <div class="campaign-details">
            <!-- Campaign details template -->
        </div>
    `;
}

function generateAudienceListHTML(audiences) {
    // Generate HTML for audience list
    return `
        <div class="audience-manager">
            <!-- Audience list template -->
        </div>
    `;
}

function generateReportsListHTML(reports) {
    // Generate HTML for reports list
    return `
        <div class="reports-manager">
            <!-- Reports list template -->
        </div>
    `;
}

// Utility Functions
function formatCurrency(amount) {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD'
    }).format(amount);
}

function formatNumber(number) {
    return new Intl.NumberFormat('en-US', {
        notation: "compact",
        compactDisplay: "short"
    }).format(number);
}

function formatDate(date) {
    return new Intl.DateTimeFormat('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    }).format(new Date(date));
}

// Blog Management JavaScript

document.addEventListener('DOMContentLoaded', () => {
    initializeBlogManagement();
    setupEventListeners();
    initializeCharts();
    initializeWorkflowDragAndDrop();
});

// Initialize Blog Management
function initializeBlogManagement() {
    initializeSelect2();
    initializeDataTable();
}

// Initialize Charts
function initializeCharts() {
    initializePerformanceChart();
    initializeCategoryChart();
}

// Initialize Performance Chart
function initializePerformanceChart() {
    const ctx = document.getElementById('articlePerformanceChart').getContext('2d');
    window.performanceChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [
                {
                    label: 'Views',
                    data: [],
                    borderColor: '#2196F3',
                    backgroundColor: 'rgba(33, 150, 243, 0.1)',
                    fill: true
                },
                {
                    label: 'Comments',
                    data: [],
                    borderColor: '#4CAF50',
                    backgroundColor: 'rgba(76, 175, 80, 0.1)',
                    fill: true
                }
            ]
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
    
    updatePerformanceChart('weekly');
}

// Initialize Category Chart
function initializeCategoryChart() {
    const ctx = document.getElementById('categoryDistributionChart').getContext('2d');
    window.categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: [],
            datasets: [{
                data: [],
                backgroundColor: [
                    '#2196F3',
                    '#4CAF50',
                    '#FFC107',
                    '#9C27B0',
                    '#F44336'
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
    
    updateCategoryChart();
}

// Setup Event Listeners
function setupEventListeners() {
    // Filter form submission
    document.getElementById('articleFilters').addEventListener('submit', (e) => {
        e.preventDefault();
        applyFilters();
    });

    // Auto-filter on select changes
    document.querySelectorAll('#articleFilters select').forEach(select => {
        select.addEventListener('change', () => {
            applyFilters();
        });
    });

    // Search input with debounce
    const searchInput = document.querySelector('#articleFilters input[name="search"]');
    let debounceTimer;
    searchInput.addEventListener('input', () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            applyFilters();
        }, 500);
    });
}

// Initialize Workflow Drag and Drop
function initializeWorkflowDragAndDrop() {
    const workflowItems = document.querySelectorAll('.workflow-item');
    const dropZones = document.querySelectorAll('.workflow-items');

    workflowItems.forEach(item => {
        item.addEventListener('dragstart', handleDragStart);
        item.addEventListener('dragend', handleDragEnd);
    });

    dropZones.forEach(zone => {
        zone.addEventListener('dragover', handleDragOver);
        zone.addEventListener('dragleave', handleDragLeave);
        zone.addEventListener('drop', handleDrop);
    });
}

// Drag and Drop Event Handlers
function handleDragStart(e) {
    e.target.classList.add('dragging');
    e.dataTransfer.setData('text/plain', e.target.dataset.id);
}

function handleDragEnd(e) {
    e.target.classList.remove('dragging');
}

function handleDragOver(e) {
    e.preventDefault();
    e.currentTarget.classList.add('drag-over');
}

function handleDragLeave(e) {
    e.currentTarget.classList.remove('drag-over');
}

async function handleDrop(e) {
    e.preventDefault();
    e.currentTarget.classList.remove('drag-over');
    
    const articleId = e.dataTransfer.getData('text/plain');
    const newStatus = e.currentTarget.dataset.status;
    
    try {
        const response = await updateArticleStatus(articleId, newStatus);
        if (response.success) {
            const article = document.querySelector(`.workflow-item[data-id="${articleId}"]`);
            e.currentTarget.appendChild(article);
        }
    } catch (error) {
        console.error('Error updating article status:', error);
        showErrorNotification('Failed to update article status');
    }
}

// Update Charts
async function updatePerformanceChart(period) {
    try {
        const response = await fetch(`/api/blog/analytics/performance?period=${period}`);
        const data = await response.json();
        
        if (data.success) {
            window.performanceChart.data.labels = data.labels;
            window.performanceChart.data.datasets[0].data = data.views;
            window.performanceChart.data.datasets[1].data = data.comments;
            window.performanceChart.update();
            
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
        console.error('Error updating performance chart:', error);
        showErrorNotification('Failed to update performance chart');
    }
}

async function updateCategoryChart() {
    try {
        const response = await fetch('/api/blog/analytics/categories');
        const data = await response.json();
        
        if (data.success) {
            window.categoryChart.data.labels = data.categories;
            window.categoryChart.data.datasets[0].data = data.counts;
            window.categoryChart.update();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error updating category chart:', error);
        showErrorNotification('Failed to update category chart');
    }
}

// Apply Filters
async function applyFilters() {
    const filters = new FormData(document.getElementById('articleFilters'));
    const queryString = new URLSearchParams(filters).toString();
    
    try {
        const response = await fetch(`/api/blog/articles?${queryString}`);
        const data = await response.json();
        
        if (data.success) {
            updateArticlesTable(data.articles);
            updatePagination(data.pagination);
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error applying filters:', error);
        showErrorNotification('Failed to apply filters');
    }
}

// Create New Article
function createArticle() {
    window.location.href = '/blog/articles/create';
}

// Preview Article
async function previewArticle(articleId) {
    try {
        const response = await fetch(`/api/blog/articles/${articleId}/preview`);
        const data = await response.json();
        
        if (data.success) {
            window.open(data.previewUrl, '_blank');
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error previewing article:', error);
        showErrorNotification('Failed to preview article');
    }
}

// Edit Article
function editArticle(articleId) {
    window.location.href = `/blog/articles/edit/${articleId}`;
}

// Delete Article
async function deleteArticle(articleId) {
    if (!confirm('Are you sure you want to delete this article? This action cannot be undone.')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/blog/articles/${articleId}`, {
            method: 'DELETE'
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Article deleted successfully');
            applyFilters();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error deleting article:', error);
        showErrorNotification('Failed to delete article');
    }
}

// Manage Categories
function manageCategories() {
    new bootstrap.Modal(document.getElementById('categoryModal')).show();
}

// Save Category
async function saveCategory() {
    const form = document.getElementById('categoryForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const formData = new FormData(form);
    try {
        const response = await fetch('/api/blog/categories', {
            method: 'POST',
            body: formData
        });
        const data = await response.json();
        
        if (data.success) {
            showSuccessNotification('Category saved successfully');
            bootstrap.Modal.getInstance(document.getElementById('categoryModal')).hide();
            form.reset();
            updateCategories();
        } else {
            showErrorNotification(data.message);
        }
    } catch (error) {
        console.error('Error saving category:', error);
        showErrorNotification('Failed to save category');
    }
}

// Show Editorial Workflow
function showWorkflow() {
    new bootstrap.Modal(document.getElementById('workflowModal')).show();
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

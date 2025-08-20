// Advanced UI Components and Functionality
class AdvancedUI {
    constructor() {
        this.initializeComponents();
        this.setupEventListeners();
    }

    initializeComponents() {
        this.initializeDataCards();
        this.initializeCharts();
        this.initializeFileUpload();
        this.initializeSearch();
        this.initializeToasts();
    }

    setupEventListeners() {
        // Dynamic content loading
        document.addEventListener('scroll', this.handleInfiniteScroll.bind(this));
        
        // Theme switching
        this.setupThemeSwitching();
        
        // Real-time updates
        this.setupWebSocket();
    }

    // Data Cards with animations
    initializeDataCards() {
        document.querySelectorAll('.data-card').forEach(card => {
            const value = card.querySelector('.data-value');
            if (value) {
                this.animateValue(value);
            }
        });
    }

    // Animate numerical values
    animateValue(element) {
        const final = parseFloat(element.getAttribute('data-value'));
        const decimal = element.getAttribute('data-decimal') === 'true';
        const duration = 1000;
        const steps = 50;
        
        let current = 0;
        const increment = final / steps;
        const interval = duration / steps;
        
        const timer = setInterval(() => {
            current += increment;
            if (current >= final) {
                current = final;
                clearInterval(timer);
            }
            element.textContent = decimal ? current.toFixed(2) : Math.round(current);
        }, interval);
    }

    // Chart initialization with responsive design
    initializeCharts() {
        document.querySelectorAll('.chart-container').forEach(container => {
            const ctx = container.querySelector('canvas').getContext('2d');
            const type = container.getAttribute('data-chart-type');
            const data = JSON.parse(container.getAttribute('data-chart-data'));
            
            new Chart(ctx, {
                type: type,
                data: data,
                options: this.getChartOptions(type)
            });
        });
    }

    // Get chart options based on type
    getChartOptions(type) {
        const baseOptions = {
            responsive: true,
            maintainAspectRatio: false,
            animation: {
                duration: 1000,
                easing: 'easeInOutQuart'
            }
        };

        switch(type) {
            case 'line':
                return {
                    ...baseOptions,
                    tension: 0.4,
                    plugins: {
                        legend: {
                            display: true,
                            position: 'bottom'
                        }
                    }
                };
            case 'bar':
                return {
                    ...baseOptions,
                    plugins: {
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                };
            default:
                return baseOptions;
        }
    }

    // File upload with drag and drop
    initializeFileUpload() {
        const fileUploads = document.querySelectorAll('.file-upload');
        fileUploads.forEach(upload => {
            ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
                upload.addEventListener(eventName, this.preventDefaults, false);
            });

            ['dragenter', 'dragover'].forEach(eventName => {
                upload.addEventListener(eventName, () => {
                    upload.classList.add('dragover');
                });
            });

            ['dragleave', 'drop'].forEach(eventName => {
                upload.addEventListener(eventName, () => {
                    upload.classList.remove('dragover');
                });
            });

            upload.addEventListener('drop', (e) => {
                const files = e.dataTransfer.files;
                this.handleFiles(files, upload);
            });
        });
    }

    // Handle file upload
    handleFiles(files, uploadElement) {
        Array.from(files).forEach(file => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const preview = uploadElement.querySelector('.preview');
                if (preview) {
                    if (file.type.startsWith('image/')) {
                        preview.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
                    } else {
                        preview.innerHTML = `<i class="material-icons">insert_drive_file</i><span>${file.name}</span>`;
                    }
                }
            };
            reader.readAsDataURL(file);
        });
    }

    // Advanced search with debouncing
    initializeSearch() {
        const searchInputs = document.querySelectorAll('.search-input input');
        searchInputs.forEach(input => {
            let debounceTimer;
            input.addEventListener('input', () => {
                clearTimeout(debounceTimer);
                debounceTimer = setTimeout(() => {
                    this.performSearch(input.value);
                }, 300);
            });
        });
    }

    // Perform search
    async performSearch(query) {
        if (query.length < 2) return;
        
        try {
            const response = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
            const data = await response.json();
            this.updateSearchResults(data);
        } catch (error) {
            console.error('Search error:', error);
        }
    }

    // Update search results
    updateSearchResults(results) {
        const resultsContainer = document.querySelector('.search-results');
        if (!resultsContainer) return;

        resultsContainer.innerHTML = results.map(result => `
            <div class="search-result-item">
                <i class="material-icons">${result.icon}</i>
                <div class="result-content">
                    <h6>${result.title}</h6>
                    <p>${result.description}</p>
                </div>
            </div>
        `).join('');
    }

    // Toast notifications system
    initializeToasts() {
        if (!document.querySelector('.toast-container')) {
            const container = document.createElement('div');
            container.className = 'toast-container';
            document.body.appendChild(container);
        }
    }

    // Show toast notification
    showToast(message, type = 'info', duration = 3000) {
        const container = document.querySelector('.toast-container');
        const toast = document.createElement('div');
        toast.className = `custom-toast toast-${type}`;
        
        let icon = 'info';
        switch(type) {
            case 'success':
                icon = 'check_circle';
                break;
            case 'error':
                icon = 'error';
                break;
            case 'warning':
                icon = 'warning';
                break;
        }

        toast.innerHTML = `
            <i class="material-icons">${icon}</i>
            <div class="toast-content">${message}</div>
            <button class="toast-close">×</button>
        `;

        container.appendChild(toast);

        toast.querySelector('.toast-close').addEventListener('click', () => {
            toast.remove();
        });

        setTimeout(() => {
            toast.classList.add('hiding');
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    // Infinite scroll handling
    handleInfiniteScroll() {
        const scrollHeight = document.documentElement.scrollHeight;
        const scrollTop = document.documentElement.scrollTop;
        const clientHeight = document.documentElement.clientHeight;

        if (scrollTop + clientHeight >= scrollHeight - 100) {
            this.loadMoreContent();
        }
    }

    // Load more content
    async loadMoreContent() {
        // Implement your content loading logic here
    }

    // Theme switching
    setupThemeSwitching() {
        const themeToggle = document.querySelector('.theme-toggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                document.body.classList.toggle('dark-mode');
                const isDarkMode = document.body.classList.contains('dark-mode');
                localStorage.setItem('darkMode', isDarkMode);
                this.updateChartThemes(isDarkMode);
            });

            // Initialize theme from localStorage
            const savedTheme = localStorage.getItem('darkMode');
            if (savedTheme === 'true') {
                document.body.classList.add('dark-mode');
                this.updateChartThemes(true);
            }
        }
    }

    // Update chart themes
    updateChartThemes(isDarkMode) {
        Chart.instances.forEach(chart => {
            chart.options.plugins.legend.labels.color = isDarkMode ? '#ffffff' : '#666666';
            chart.options.scales.y.grid.color = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
            chart.options.scales.x.grid.color = isDarkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
            chart.update();
        });
    }

    // WebSocket setup for real-time updates
    setupWebSocket() {
        const ws = new WebSocket('wss://api.tradecfta.shop/ws');
        
        ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            this.handleRealtimeUpdate(data);
        };

        ws.onerror = (error) => {
            console.error('WebSocket error:', error);
        };
    }

    // Handle real-time updates
    handleRealtimeUpdate(data) {
        switch(data.type) {
            case 'notification':
                this.showToast(data.message, data.messageType);
                break;
            case 'dataUpdate':
                this.updateDashboardData(data);
                break;
            case 'chartUpdate':
                this.updateChartData(data);
                break;
        }
    }

    // Prevent default drag and drop behavior
    preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
}

// Initialize Advanced UI
document.addEventListener('DOMContentLoaded', () => {
    window.advancedUI = new AdvancedUI();
});

/**
 * Database and Service Status Component
 */

class StatusMonitor {
    constructor() {
        this.statusContainer = null;
        this.checkInterval = 30000; // Check every 30 seconds
        this.initialize();
    }

    initialize() {
        // Create status container
        this.statusContainer = document.createElement('div');
        this.statusContainer.id = 'status-monitor';
        this.statusContainer.className = 'status-monitor';
        document.body.appendChild(this.statusContainer);

        // Add styles
        const style = document.createElement('style');
        style.textContent = `
            .status-monitor {
                position: fixed;
                bottom: 20px;
                right: 20px;
                background: rgba(255, 255, 255, 0.95);
                border: 1px solid #ddd;
                border-radius: 8px;
                padding: 15px;
                box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
                z-index: 9999;
                max-width: 300px;
                font-size: 12px;
            }

            .status-monitor.minimized {
                width: auto;
                height: auto;
                padding: 5px 10px;
            }

            .status-monitor h3 {
                margin: 0 0 10px 0;
                font-size: 14px;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }

            .status-monitor .minimize-btn {
                cursor: pointer;
                padding: 2px 6px;
                border: none;
                background: #f0f0f0;
                border-radius: 4px;
                font-size: 10px;
            }

            .status-item {
                display: flex;
                justify-content: space-between;
                margin-bottom: 4px;
                padding: 2px 0;
                border-bottom: 1px dotted #eee;
            }

            .status-indicator {
                width: 8px;
                height: 8px;
                border-radius: 50%;
                display: inline-block;
                margin-right: 5px;
            }

            .status-connected { background-color: #4CAF50; }
            .status-disconnected { background-color: #f44336; }

            .section-title {
                font-weight: bold;
                margin: 10px 0 5px;
                padding-top: 5px;
                border-top: 1px solid #eee;
            }
        `;
        document.head.appendChild(style);

        // Start monitoring
        this.checkStatus();
        setInterval(() => this.checkStatus(), this.checkInterval);

        // Add minimize functionality
        const toggleMinimize = () => {
            this.statusContainer.classList.toggle('minimized');
            const btn = this.statusContainer.querySelector('.minimize-btn');
            btn.textContent = this.statusContainer.classList.contains('minimized') ? '+' : '-';
        };

        // Initial render with minimize button
        this.render({ databases: {}, services: {} });
        
        // Add click handler
        const minimizeBtn = this.statusContainer.querySelector('.minimize-btn');
        if (minimizeBtn) {
            minimizeBtn.addEventListener('click', toggleMinimize);
        }
    }

    async checkStatus() {
        try {
            const response = await fetch('http://localhost:3710/api/status/databases');
            if (!response.ok) {
                throw new Error('Status check failed');
            }
            const data = await response.json();
            this.render(data);
        } catch (error) {
            console.error('Error checking status:', error);
            this.render({ 
                databases: {}, 
                services: {},
                error: 'Failed to connect to status service'
            });
        }
    }

    render(data) {
        const { databases, services, error, timestamp } = data;

        let html = `
            <h3>
                System Status
                <button class="minimize-btn">-</button>
            </h3>
        `;

        if (error) {
            html += `<div class="status-error">${error}</div>`;
        } else {
            // Databases section
            html += '<div class="section-title">Databases</div>';
            for (const [dbName, status] of Object.entries(databases)) {
                html += `
                    <div class="status-item">
                        <span>
                            <span class="status-indicator status-${status ? 'connected' : 'disconnected'}"></span>
                            ${dbName}
                        </span>
                        <span>${status ? 'Connected' : 'Disconnected'}</span>
                    </div>
                `;
            }

            // Services section
            html += '<div class="section-title">Services</div>';
            for (const [serviceName, status] of Object.entries(services)) {
                html += `
                    <div class="status-item">
                        <span>
                            <span class="status-indicator status-${status ? 'connected' : 'disconnected'}"></span>
                            ${serviceName}
                        </span>
                        <span>${status ? 'Running' : 'Stopped'}</span>
                    </div>
                `;
            }
        }

        if (timestamp) {
            html += `
                <div style="font-size: 10px; color: #666; margin-top: 10px; text-align: right;">
                    Last updated: ${new Date(timestamp).toLocaleTimeString()}
                </div>
            `;
        }

        this.statusContainer.innerHTML = html;
    }
}

// Initialize status monitor when document is ready
document.addEventListener('DOMContentLoaded', () => {
    window.statusMonitor = new StatusMonitor();
});

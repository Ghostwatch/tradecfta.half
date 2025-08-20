// Initialize components when the document is ready
document.addEventListener('DOMContentLoaded', function() {
    initializeDataTable();
    initializeDropzone();
    initializeGoogleMaps();
    initializeSelect2();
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
                searchPlaceholder: "Search companies..."
            }
        });
    }
}

// Initialize Dropzone for logo upload
function initializeDropzone() {
    Dropzone.autoDiscover = false;
    
    new Dropzone("#logoUpload", {
        url: "/api/logistics/companies/upload-logo",
        maxFiles: 1,
        acceptedFiles: "image/*",
        maxFilesize: 2, // MB
        addRemoveLinks: true,
        dictDefaultMessage: `<i class="material-icons">cloud_upload</i><br>Drop company logo here or click to upload`,
        init: function() {
            this.on("success", file => {
                const response = JSON.parse(file.xhr.response);
                document.querySelector('input[name="logoUrl"]').value = response.url;
            });
        }
    });
}

// Initialize Google Maps for coverage areas
function initializeGoogleMaps() {
    const mapElement = document.getElementById('coverageMap');
    if (!mapElement) return;

    const map = new google.maps.Map(mapElement, {
        center: { lat: 0, lng: 0 },
        zoom: 2,
        styles: getDarkModeMapStyles()
    });

    // Store map instance globally
    window.coverageMap = map;
    window.coverageAreas = [];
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
    // Company filters
    document.getElementById('logisticsFilters').addEventListener('change', updateCompaniesList);

    // Type filter
    const typeSelect = document.querySelector('select[name="companyType"]');
    if (typeSelect) {
        typeSelect.addEventListener('change', filterByType);
    }

    // Service filter
    const serviceSelect = document.querySelector('select[name="serviceType"]');
    if (serviceSelect) {
        serviceSelect.addEventListener('change', filterByService);
    }
}

// Load Initial Data
async function loadInitialData() {
    await Promise.all([
        fetchCompanies(),
        fetchFleetStats(),
        fetchCoverageStats()
    ]);
}

// Fetch Companies
async function fetchCompanies(filters = {}) {
    try {
        showLoading();
        const queryString = new URLSearchParams(filters).toString();
        const response = await fetch(`/api/logistics/companies?${queryString}`);
        const data = await response.json();
        updateCompaniesGrid(data);
    } catch (error) {
        showError('Failed to load companies');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

// Update Companies Grid
function updateCompaniesGrid(companies) {
    const grid = document.querySelector('.companies-grid');
    if (!grid) return;

    grid.innerHTML = companies.map(company => `
        <div class="company-card">
            <div class="company-header">
                <div class="company-logo">
                    ${company.logo_url 
                        ? `<img src="${company.logo_url}" alt="${company.company_name}">`
                        : `<div class="logo-placeholder"><i class="material-icons">business</i></div>`
                    }
                </div>
                <div class="company-badges">
                    ${company.verified ? `
                        <span class="badge bg-success">
                            <i class="material-icons">verified</i> Verified
                        </span>
                    ` : ''}
                    ${company.bonded_carrier ? `
                        <span class="badge bg-info">
                            <i class="material-icons">security</i> Bonded
                        </span>
                    ` : ''}
                </div>
            </div>
            <div class="company-body">
                <h3>${company.company_name}</h3>
                <div class="company-info">
                    <span class="company-type">${company.company_type}</span>
                    <div class="rating">
                        <i class="material-icons">star</i>
                        <span>${company.rating} (${company.review_count})</span>
                    </div>
                </div>
                <div class="service-types">
                    ${company.service_types.map(service => `
                        <span class="service-badge">${service}</span>
                    `).join('')}
                </div>
                <div class="performance-metrics">
                    <div class="metric">
                        <i class="material-icons">schedule</i>
                        <span>${company.on_time_rate}% On-time</span>
                    </div>
                    <div class="metric">
                        <i class="material-icons">local_shipping</i>
                        <span>${company.active_fleet} Vehicles</span>
                    </div>
                </div>
                <div class="coverage-areas">
                    <i class="material-icons">place</i>
                    <span>${company.coverage_count} Areas</span>
                </div>
            </div>
            <div class="company-footer">
                <button class="btn btn-sm btn-outline-primary" onclick="viewCompany('${company.id}')">
                    <i class="material-icons">visibility</i> View
                </button>
                <button class="btn btn-sm btn-outline-success" onclick="editCompany('${company.id}')">
                    <i class="material-icons">edit</i> Edit
                </button>
                <button class="btn btn-sm btn-outline-warning" onclick="toggleCompanyStatus('${company.id}')">
                    ${company.is_active 
                        ? `<i class="material-icons">pause</i> Pause`
                        : `<i class="material-icons">play_arrow</i> Activate`
                    }
                </button>
            </div>
        </div>
    `).join('');
}

// Company Management Functions
async function saveCompany() {
    const form = document.getElementById('companyForm');
    const formData = new FormData(form);
    
    try {
        showLoading();
        const response = await fetch('/api/logistics/companies', {
            method: formData.get('companyId') ? 'PUT' : 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(Object.fromEntries(formData))
        });
        
        if (!response.ok) throw new Error('Failed to save company');
        
        showSuccess('Company saved successfully');
        $('#companyModal').modal('hide');
        fetchCompanies();
    } catch (error) {
        showError('Failed to save company');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

async function editCompany(companyId) {
    try {
        showLoading();
        const response = await fetch(`/api/logistics/companies/${companyId}`);
        const company = await response.json();
        
        populateCompanyForm(company);
        $('#companyModal').modal('show');
    } catch (error) {
        showError('Failed to load company details');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

async function viewCompany(companyId) {
    try {
        showLoading();
        const response = await fetch(`/api/logistics/companies/${companyId}`);
        const company = await response.json();
        
        showCompanyDetails(company);
    } catch (error) {
        showError('Failed to load company details');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

async function toggleCompanyStatus(companyId) {
    try {
        showLoading();
        const response = await fetch(`/api/logistics/companies/${companyId}/toggle-status`, {
            method: 'POST'
        });
        
        if (!response.ok) throw new Error('Failed to toggle company status');
        
        showSuccess('Company status updated');
        fetchCompanies();
    } catch (error) {
        showError('Failed to update company status');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

// Fleet Management
async function manageFleet() {
    try {
        showLoading();
        const response = await fetch('/api/logistics/fleet');
        const fleet = await response.json();
        
        showFleetManager(fleet);
    } catch (error) {
        showError('Failed to load fleet data');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

// Coverage Areas Management
async function showCoverage() {
    try {
        showLoading();
        const response = await fetch('/api/logistics/coverage');
        const coverage = await response.json();
        
        showCoverageManager(coverage);
    } catch (error) {
        showError('Failed to load coverage data');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

// Reports Management
async function showReports() {
    try {
        showLoading();
        const response = await fetch('/api/logistics/reports');
        const reports = await response.json();
        
        showReportsManager(reports);
    } catch (error) {
        showError('Failed to load reports');
        console.error('Error:', error);
    } finally {
        hideLoading();
    }
}

// Coverage Area Functions
function addCoverageArea() {
    if (!window.coverageMap) return;

    const drawingManager = new google.maps.drawing.DrawingManager({
        drawingMode: google.maps.drawing.OverlayType.POLYGON,
        drawingControl: true,
        drawingControlOptions: {
            position: google.maps.ControlPosition.TOP_CENTER,
            drawingModes: ['polygon']
        },
        polygonOptions: {
            fillColor: '#0088ff',
            fillOpacity: 0.3,
            strokeColor: '#0088ff',
            strokeWeight: 2,
            editable: true
        }
    });

    drawingManager.setMap(window.coverageMap);

    google.maps.event.addListener(drawingManager, 'polygoncomplete', function(polygon) {
        window.coverageAreas.push(polygon);
        drawingManager.setDrawingMode(null);
        
        // Save the area coordinates
        const path = polygon.getPath();
        const coordinates = [];
        for (let i = 0; i < path.getLength(); i++) {
            const point = path.getAt(i);
            coordinates.push({
                lat: point.lat(),
                lng: point.lng()
            });
        }
        
        addCoverageAreaToForm(coordinates);
    });
}

// Helper Functions
function formatRating(rating) {
    return parseFloat(rating).toFixed(1);
}

function showLoading() {
    document.querySelector('.logistics-container').classList.add('loading');
}

function hideLoading() {
    document.querySelector('.logistics-container').classList.remove('loading');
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

// Form Population
function populateCompanyForm(company) {
    const form = document.getElementById('companyForm');
    
    // Reset form
    form.reset();
    
    // Set basic fields
    form.querySelector('#companyId').value = company.id;
    form.querySelector('[name="companyName"]').value = company.company_name;
    form.querySelector('[name="registrationNumber"]').value = company.company_id_registration;
    form.querySelector('[name="companyType"]').value = company.company_type;
    
    // Set service types
    const serviceTypesSelect = form.querySelector('[name="serviceTypes"]');
    if (serviceTypesSelect) {
        $(serviceTypesSelect).val(company.service_types).trigger('change');
    }
    
    // Set contact information
    form.querySelector('[name="contactName"]').value = company.primary_contact_name || '';
    form.querySelector('[name="contactTitle"]').value = company.primary_contact_title || '';
    form.querySelector('[name="phoneNumber"]').value = company.phone_number || '';
    form.querySelector('[name="emailAddress"]').value = company.email_address || '';
    form.querySelector('[name="physicalAddress"]').value = company.physical_address || '';
    
    // Set operational information
    form.querySelector('[name="dotNumber"]').value = company.dot_number || '';
    form.querySelector('[name="mcNumber"]').value = company.mc_number || '';
    form.querySelector('[name="insuranceCoverage"]').value = company.insurance_coverage || '';
    form.querySelector('[name="bondedCarrier"]').checked = company.bonded_carrier || false;
    
    // Update modal title
    document.getElementById('companyModalTitle').textContent = company.id ? 'Edit Company' : 'Add New Company';
    
    // Load coverage areas if any
    if (company.coverage_areas && window.coverageMap) {
        company.coverage_areas.forEach(area => {
            const polygon = new google.maps.Polygon({
                paths: area.coordinates,
                fillColor: '#0088ff',
                fillOpacity: 0.3,
                strokeColor: '#0088ff',
                strokeWeight: 2,
                editable: true
            });
            polygon.setMap(window.coverageMap);
            window.coverageAreas.push(polygon);
        });
    }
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
            featureType: 'poi',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#d59563' }]
        },
        {
            featureType: 'poi.park',
            elementType: 'geometry',
            stylers: [{ color: '#263c3f' }]
        },
        {
            featureType: 'poi.park',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#6b9a76' }]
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
            featureType: 'road.highway',
            elementType: 'geometry',
            stylers: [{ color: '#746855' }]
        },
        {
            featureType: 'road.highway',
            elementType: 'geometry.stroke',
            stylers: [{ color: '#1f2835' }]
        },
        {
            featureType: 'road.highway',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#f3d19c' }]
        },
        {
            featureType: 'transit',
            elementType: 'geometry',
            stylers: [{ color: '#2f3948' }]
        },
        {
            featureType: 'transit.station',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#d59563' }]
        },
        {
            featureType: 'water',
            elementType: 'geometry',
            stylers: [{ color: '#17263c' }]
        },
        {
            featureType: 'water',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#515c6d' }]
        },
        {
            featureType: 'water',
            elementType: 'labels.text.stroke',
            stylers: [{ color: '#17263c' }]
        }
    ];
}

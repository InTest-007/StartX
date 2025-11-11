// ============================================
// INNACRI - Sistema de Alertas Ciudadanas
// app.js - Orquestador principal
// ============================================

import { CRIME_TYPES, SEVERITY_LEVELS, ZONAS, STORAGE_KEYS } from './js/config.js';
import { saveToStorage, loadFromStorage, generateId } from './js/utils.js';
import { initMainMap, updateMap, invalidateMapSize, initLocationPicker, getSelectedLocation, getUserLocation, startNotificationSimulation, demoProximityNotification } from './js/map.js';
import { initStatistics, invalidateStatsMapSize } from './js/statistics.js';
import { initSafeRoute, invalidateRouteMapSize } from './js/safe-route.js';
import { initForum } from './js/forum.js';
import { initScammers } from './js/scammers.js';


// Variables globales
let alerts = [];
let selectedCrimeType = '';

// ============================================
// INICIALIZACIÓN AL CARGAR
// ============================================
window.addEventListener('load', function() {
    console.log('🚀 INNACRI - Sistema de Alertas Ciudadanas');
    console.log('📦 Modo Modular Activado');
    
    // Ocultar splash screen
    setTimeout(() => {
        const splash = document.getElementById('welcomeSplash');
        if (splash) splash.style.display = 'none';
    }, 2300);
    
    // Inicializar sistema
    syncAlerts();
    if (document.getElementById('map')) {
        initMainMap();
        updateMap(alerts);
    }
    initUI();
    showTutorialIfNeeded();
});

// ============================================
// SINCRONIZACIÓN DE ALERTAS
// ============================================
function syncAlerts() {
    if (!loadAlertsFromStorage()) {
        generateSampleAlerts();
    }
}

function loadAlertsFromStorage() {
    const stored = loadFromStorage(STORAGE_KEYS.alerts);
    if (stored) {
        alerts = stored;
        return true;
    }
    return false;
}

function saveAlertsToStorage() {
    saveToStorage(STORAGE_KEYS.alerts, alerts);
}

function generateSampleAlerts() {
    alerts = [];
    const now = Date.now();

    // Generar alertas con distribución temporal realista
    const periods = [
        { count: 18, maxHours: 24 },     // Diarias
        { count: 45, maxHours: 168 },    // Semanales
        { count: 90, maxHours: 720 },    // Mensuales
        { count: 180, maxHours: 8760 }  // Anuales
    ];

    periods.forEach((period, periodIndex) => {
        for (let i = 0; i < period.count; i++) {
            const type = CRIME_TYPES[Math.floor(Math.random() * CRIME_TYPES.length)];
            const severity = Math.floor(Math.random() * 5) + 1;
            const hoursAgo = Math.random() * period.maxHours;
            const statusRand = Math.random();
            let status = 'approved';
            if (statusRand < 0.12) status = 'pending';
            else if (statusRand < 0.2) status = 'rejected';

            alerts.push({
                id: generateId(),
                type: type.id,
                typeName: type.name,
                typeIcon: type.icon,
                typeColor: type.color,
                severity: severity,
                severityName: SEVERITY_LEVELS[severity - 1].name,
                severityColor: SEVERITY_LEVELS[severity - 1].color,
                zona: ZONAS[Math.floor(Math.random() * ZONAS.length)],
                description: `Reporte de ${type.name.toLowerCase()} en la zona.`,
                lat: 14.6349 + (Math.random() - 0.5) * 0.15,
                lng: -90.5069 + (Math.random() - 0.5) * 0.15,
                timestamp: now - (hoursAgo * 3600000),
                verified: Math.random() > 0.35,
                reports: Math.floor(Math.random() * 10) + 1,
                status: status,
                reportedBy: 'Usuario' + Math.floor(Math.random() * 1000)
            });
        }
    });

    saveAlertsToStorage();
}

// ============================================
// INICIALIZACIÓN DE UI
// ============================================
function initUI() {
    setupCrimeTypes();
    setupZonas();
    setupFilters();
    setupNavigation();
    setupReportModal();
    setupNotifications();
    setupSeveritySlider();
}

function setupCrimeTypes() {
    const crimeTypesHTML = CRIME_TYPES.map(type => 
        `<div class="crime-type-btn" data-type="${type.id}">
            <div class="icon">${type.icon}</div>
            <div class="name">${type.name}</div>
        </div>`
    ).join('');
    
    const crimeTypesContainer = document.getElementById('crimeTypes');
    if (crimeTypesContainer) {
        crimeTypesContainer.innerHTML = crimeTypesHTML;
        
        document.querySelectorAll('.crime-type-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                document.querySelectorAll('.crime-type-btn').forEach(b => b.classList.remove('selected'));
                this.classList.add('selected');
                selectedCrimeType = this.getAttribute('data-type');
            });
        });
    }
}

function setupZonas() {
    const zonasHTML = ZONAS.map(zona => `<option value="${zona}">${zona}</option>`).join('');
    const zonaInput = document.getElementById('zonaInput');
    if (zonaInput) {
        zonaInput.innerHTML = '<option value="">Selecciona</option>' + zonasHTML;
    }
}

function setupFilters() {
    const typeFiltersHTML = CRIME_TYPES.map(type => 
        `<div class="filter-option">
            <input type="checkbox" id="filter-${type.id}" data-type="${type.id}">
            <span>${type.icon}</span>
            <span style="font-size: 0.875rem;">${type.name}</span>
        </div>`
    ).join('');
    
    const typeFiltersContainer = document.getElementById('typeFilters');
    if (typeFiltersContainer) {
        typeFiltersContainer.innerHTML = typeFiltersHTML;
    }

    const severityFiltersHTML = SEVERITY_LEVELS.map(level => 
        `<div class="filter-option">
            <input type="checkbox" id="filter-sev-${level.id}" data-severity="${level.id}">
            <div style="width: 12px; height: 12px; border-radius: 50%; background: ${level.color};"></div>
            <span style="font-size: 0.875rem;">${level.name}</span>
        </div>`
    ).join('');
    
    const severityFiltersContainer = document.getElementById('severityFilters');
    if (severityFiltersContainer) {
        severityFiltersContainer.innerHTML = severityFiltersHTML;
    }

    // Clear filters button
    const clearFilters = document.getElementById('clearFilters');
    if (clearFilters) {
        clearFilters.addEventListener('click', function() {
            document.querySelectorAll('#typeFilters input, #severityFilters input').forEach(cb => {
                cb.checked = false;
            });
            updateMap(alerts);
        });
    }
}

function setupSeveritySlider() {
    const severityInput = document.getElementById('severityInput');
    if (severityInput) {
        severityInput.addEventListener('input', function() {
            const level = SEVERITY_LEVELS[this.value - 1];
            const severityLabel = document.getElementById('severityLabel');
            if (severityLabel) {
                severityLabel.textContent = level.name;
            }
        });
    }
}

function setupNavigation() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const view = this.getAttribute('data-view');
            
            document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');

            const mapElement = document.getElementById('map');
            if (mapElement) mapElement.style.display = 'none';
            
            document.querySelectorAll('.content-view').forEach(v => v.classList.remove('active'));
            
            const filtersSidebar = document.getElementById('filtersSidebar');
            if (filtersSidebar) filtersSidebar.style.display = 'none';
            
            const reportBtn = document.getElementById('reportBtn');
            if (reportBtn) reportBtn.style.display = 'none';

            if (view === 'map') {
                if (mapElement) mapElement.style.display = 'block';
                if (filtersSidebar) filtersSidebar.style.display = 'block';
                if (reportBtn) reportBtn.style.display = 'flex';
                invalidateMapSize();
            } else {
                const viewElement = document.getElementById(view + 'View');
                if (viewElement) viewElement.classList.add('active');
                
                // Inicializar vistas específicas
                if (view === 'stats') {
                    setTimeout(() => {
                        initStatistics();
                        invalidateStatsMapSize();
                    }, 100);
                }
                if (view === 'saferoute') {
                    setTimeout(() => {
                        initSafeRoute();
                        invalidateRouteMapSize();
                    }, 100);
                }
                if (view === 'forum') initForum();
                if (view === 'scammers') initScammers();
            }
        });
    });
}

function setupReportModal() {
    const reportBtn = document.getElementById('reportBtn');
    if (reportBtn) {
        reportBtn.addEventListener('click', function() {
            const modal = document.getElementById('reportModal');
            if (modal) {
                modal.classList.add('active');
                initLocationPicker();
            }
        });
    }

    const closeModal = document.getElementById('closeModal');
    if (closeModal) {
        closeModal.addEventListener('click', function() {
            document.getElementById('reportModal').classList.remove('active');
        });
    }

    const reportForm = document.getElementById('reportForm');
    if (reportForm) {
        reportForm.addEventListener('submit', handleReportSubmit);
    }

    // Location buttons
    const useMyLocation = document.getElementById('useMyLocation');
    if (useMyLocation) {
        useMyLocation.addEventListener('click', function() {
            document.querySelectorAll('.location-actions button').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            getUserLocation();
        });
    }

    const selectOnMap = document.getElementById('selectOnMap');
    if (selectOnMap) {
        selectOnMap.addEventListener('click', function() {
            document.querySelectorAll('.location-actions button').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            initLocationPicker();
        });
    }
}

function handleReportSubmit(e) {
    e.preventDefault();
    
    if (!selectedCrimeType) {
        alert('Por favor selecciona un tipo de crimen');
        return;
    }

    const severity = parseInt(document.getElementById('severityInput').value);
    const zona = document.getElementById('zonaInput').value;
    const description = document.getElementById('descriptionInput').value;

    if (!zona || !description) {
        alert('Por favor completa todos los campos');
        return;
    }

    const type = CRIME_TYPES.find(t => t.id === selectedCrimeType);
    const location = getSelectedLocation();
    
    const newAlert = {
        id: generateId(),
        type: selectedCrimeType,
        typeName: type.name,
        typeIcon: type.icon,
        typeColor: type.color,
        severity: severity,
        severityName: SEVERITY_LEVELS[severity - 1].name,
        severityColor: SEVERITY_LEVELS[severity - 1].color,
        zona: zona,
        description: description,
        lat: location.lat,
        lng: location.lng,
        timestamp: Date.now(),
        verified: false,
        reports: 1,
        status: 'pending',
        reportedBy: 'Usuario' + Math.floor(Math.random() * 1000)
    };

    alerts.unshift(newAlert);
    saveAlertsToStorage();

    document.getElementById('reportModal').classList.remove('active');
    document.getElementById('reportForm').reset();
    selectedCrimeType = '';
    document.querySelectorAll('.crime-type-btn').forEach(b => b.classList.remove('selected'));

    alert('¡Reporte enviado! Será revisado antes de publicarse.');
}

function setupNotifications() {
    const notifToggle = document.getElementById('notifToggle');
    if (notifToggle) {
        notifToggle.addEventListener('click', startNotificationSimulation);
    }

    const demoNotifBtn = document.getElementById('demoNotifBtn');
    if (demoNotifBtn) {
        demoNotifBtn.addEventListener('click', demoProximityNotification);
    }
}

// ============================================
// TUTORIAL
// ============================================
function showTutorialIfNeeded() {
    const tutorialSeen = loadFromStorage(STORAGE_KEYS.tutorialSeen);
    if (!tutorialSeen) {
        const overlay = document.getElementById('tutorialOverlay');
        if (overlay) overlay.classList.add('active');
    }
}

function nextTutorialStep(step) {
    document.querySelectorAll('.tutorial-step').forEach(s => s.style.display = 'none');
    const stepElement = document.getElementById('step' + step);
    if (stepElement) stepElement.style.display = 'block';
};

function completeTutorial() {
    saveToStorage(STORAGE_KEYS.tutorialSeen, 'true');
    const overlay = document.getElementById('tutorialOverlay');
    if (overlay) overlay.classList.remove('active');
};

function skipTutorial() {
    if (confirm('¿Seguro que quieres saltar el tutorial?')) {
        completeTutorial();
    }
};

// ============================================
// EXPORTAR FUNCIONES GLOBALES Y MÓDULOS
// ============================================
// FIX: Exportar funciones al objeto window para el onclick del HTML
window.startNotificationSimulation = startNotificationSimulation;
window.nextTutorialStep = nextTutorialStep;
window.completeTutorial = completeTutorial;
window.skipTutorial = skipTutorial;

window.INNACRI = {
    alerts: () => alerts,
    updateMap: () => updateMap(alerts)
};

console.log('✅ INNACRI cargado exitosamente - Modo Modular');
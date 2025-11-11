// ============================================
// INNACRI - Sistema de Alertas Ciudadanas
// map.js - Mapa principal en vivo
// ============================================

import { CRIME_TYPES, SEVERITY_LEVELS, MAP_CONFIG, PROXIMITY_CONFIG, STORAGE_KEYS } from './config.js';
import { calculateDistance, getFormattedTime, saveToStorage, loadFromStorage } from './utils.js';

// Variables globales del mapa
let map = null;
let markers = [];
let heatLayer = null;
let filters = { types: [], severity: [] };
let filtersMinimized = false;

// Variables de proximidad
let userLocation = { lat: 14.6349, lng: -90.5069 };
let proximityCheckInterval = null;

// ============================================
// INICIALIZACIÓN DEL MAPA
// ============================================
export function initMainMap() {
    map = L.map('map').setView(MAP_CONFIG.center, MAP_CONFIG.zoom);

    L.tileLayer(MAP_CONFIG.tileLayer, {
        attribution: MAP_CONFIG.attribution
    }).addTo(map);

    startProximityDetection();
    getUserLocationContinuous();
}

// ============================================
// ACTUALIZAR MAPA CON ALERTAS
// ============================================
export function updateMap(alerts) {
    // Limpiar marcadores anteriores
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];

    // Filtrar alertas
    const filteredAlerts = alerts.filter(alert => {
        const typeMatch = filters.types.length === 0 || filters.types.includes(alert.type);
        const severityMatch = filters.severity.length === 0 || filters.severity.includes(alert.severity);
        const statusMatch = alert.status === 'approved';
        return typeMatch && severityMatch && statusMatch;
    });

    // Agregar marcadores
    filteredAlerts.forEach(alert => {
        const timeFormatted = getFormattedTime(alert.timestamp);

        const icon = L.divIcon({
            html: `<div class="custom-marker" style="background: ${alert.severityColor};">
                      ${alert.typeIcon}
                      <div class="time-badge">${timeFormatted}</div>
                   </div>`,
            className: '',
            iconSize: [40, 40]
        });

        const marker = L.marker([alert.lat, alert.lng], { icon: icon }).addTo(map);
        
        marker.bindPopup(
            `<div style="min-width: 200px;">
                <h3 style="margin-bottom: 0.5rem; font-size: 1.1rem;">${alert.typeIcon} ${alert.typeName}</h3>
                <p style="margin-bottom: 0.5rem; color: #6b7280;">${alert.zona}</p>
                <div style="background: ${alert.severityColor}; color: white; display: inline-block; padding: 0.25rem 0.75rem; border-radius: 12px; font-size: 0.875rem; margin-bottom: 0.5rem;">
                    ${alert.severityName}
                </div>
                <p style="margin-bottom: 0.5rem;">${alert.description}</p>
                <div style="display: flex; gap: 1rem; font-size: 0.875rem; color: #6b7280;">
                    <span>📊 ${alert.reports} reportes</span>
                    <span>⏰ Hace ${timeFormatted}</span>
                </div>
                ${alert.verified ? '<div style="color: #10b981; font-size: 0.875rem; margin-top: 0.5rem;">✓ Verificado</div>' : ''}
            </div>`
        );

        markers.push(marker);
    });

    // Actualizar contador
    const alertCountElement = document.getElementById('alertCount');
    if (alertCountElement) {
        alertCountElement.textContent = filteredAlerts.length + ' alertas activas';
    }

    // Actualizar mapa de calor
    updateHeatmap(filteredAlerts);
}

// ============================================
// MAPA DE CALOR
// ============================================
function updateHeatmap(filteredAlerts) {
    if (heatLayer) {
        map.removeLayer(heatLayer);
    }

    const heatData = filteredAlerts.map(alert => [
        alert.lat,
        alert.lng,
        alert.severity / 5
    ]);

    if (heatData.length > 0) {
        heatLayer = L.heatLayer(heatData, {
            radius: 30,
            blur: 25,
            maxZoom: 17,
            gradient: {
                0.0: '#10b981',
                0.25: '#f59e0b',
                0.5: '#ef4444',
                1.0: '#991b1b'
            }
        }).addTo(map);
    }
}

// ============================================
// DETECCIÓN DE PROXIMIDAD
// ============================================
function startProximityDetection() {
    proximityCheckInterval = setInterval(() => {
        checkProximityAlerts();
    }, PROXIMITY_CONFIG.checkInterval);
}

function checkProximityAlerts() {
    const alerts = loadFromStorage(STORAGE_KEYS.alerts) || [];
    
    const proximityAlerts = alerts.filter(alert => {
        if (alert.status !== 'approved') return false;
        const distance = calculateDistance(
            userLocation.lat, userLocation.lng,
            alert.lat, alert.lng
        );
        return distance <= PROXIMITY_CONFIG.radius;
    });

    if (proximityAlerts.length > 0) {
        const alert = proximityAlerts[0];
        showProximityNotification(alert);
    }
}

function showProximityNotification(alert, distance = null) {
    const displayDistance = distance ? `${(distance * 1000).toFixed(0)}m` : `menos de ${PROXIMITY_CONFIG.radius}km`;
    
    const notification = document.createElement('div');
    notification.className = 'push-notification show';
    notification.innerHTML = `
        <div class="notif-header">
            <div class="notif-title">⚠️ ALERTA CERCANA</div>
            <button class="notif-close" onclick="this.parentElement.parentElement.remove()">×</button>
        </div>
        <div class="notif-body">
            <strong>${alert.typeIcon} ${alert.typeName}</strong><br>
            Ubicación: ${alert.zona}<br>
            Severidad: <span style="color: ${alert.severityColor}; font-weight: bold;">${alert.severityName}</span>
        </div>
        <div class="notif-meta">
            📍 A ${displayDistance} de tu ubicación
        </div>
    `;
    document.body.appendChild(notification);
    setTimeout(() => {
        if (notification.parentElement) notification.remove();
    }, 5000);
}

// ============================================
// SIMULACIÓN DE NOTIFICACIONES
// ============================================
let simulationActive = false;
let lastSimulationIndex = 0;

export function startNotificationSimulation() {
    const notifToggle = document.getElementById('notifToggle');
    const alerts = loadFromStorage(STORAGE_KEYS.alerts) || [];
    
    if (simulationActive) {
        simulationActive = false;
        if (notifToggle) notifToggle.style.opacity = '1';
        console.log('❌ Simulación detenida');
        return;
    }
    
    simulationActive = true;
    if (notifToggle) notifToggle.style.opacity = '0.5';
    console.log('🔔 Simulación iniciada - Notificación cada 30 segundos');
    
    const simulateNotification = () => {
        if (!simulationActive || alerts.length === 0) return;
        
        const approvedAlerts = alerts.filter(a => a.status === 'approved');
        if (approvedAlerts.length === 0) {
            if (simulationActive) setTimeout(simulateNotification, 30000);
            return;
        }
        
        const alert = approvedAlerts[lastSimulationIndex % approvedAlerts.length];
        const randomDistance = (Math.random() * 0.5).toFixed(3);
        showProximityNotification(alert, parseFloat(randomDistance));
        lastSimulationIndex++;
        
        if (simulationActive) {
            setTimeout(simulateNotification, 30000);
        }
    };
    
    simulateNotification();
}

// Demo de notificación de proximidad
export function demoProximityNotification() {
    const demoAlert = {
        typeIcon: '💰',
        typeName: 'Robo',
        zona: 'Zona 5 - Centro Cívico',
        severityColor: '#ef4444',
        severityName: 'Alto'
    };
    showProximityNotification(demoAlert);
}

// ============================================
// GEOLOCALIZACIÓN CONTINUA
// ============================================
function getUserLocationContinuous() {
    if (navigator.geolocation) {
        navigator.geolocation.watchPosition(
            function(position) {
                userLocation = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
            },
            function(error) {
                console.log('Geolocalización deshabilitada');
            },
            { enableHighAccuracy: false, maximumAge: 30000 }
        );
    }
}

// ============================================
// FILTROS
// ============================================
export function setFilters(newFilters) {
    filters = newFilters;
}

export function getFilters() {
    return filters;
}

export function toggleFilters() {
    const filtersSidebar = document.getElementById('filtersSidebar');
    const toggleIcon = document.getElementById('toggleIcon');
    const toggleText = document.getElementById('toggleText');
    
    filtersMinimized = !filtersMinimized;
    
    if (filtersMinimized) {
        filtersSidebar.classList.add('minimized');
        if (toggleIcon) toggleIcon.textContent = '▶';
        if (toggleText) toggleText.textContent = 'Filtros';
    } else {
        filtersSidebar.classList.remove('minimized');
        if (toggleIcon) toggleIcon.textContent = '◀';
        if (toggleText) toggleText.textContent = 'Ocultar';
    }
}

// ============================================
// INVALIDAR TAMAÑO DEL MAPA
// ============================================
export function invalidateMapSize() {
    if (map) {
        setTimeout(() => map.invalidateSize(), 100);
    }
}

// ============================================
// OBTENER INSTANCIA DEL MAPA
// ============================================
export function getMapInstance() {
    return map;
}

// ============================================
// LOCATION PICKER PARA MODAL
// ============================================
let locationPickerMap = null;
let selectedLocation = { lat: 14.6349, lng: -90.5069 };

export function initLocationPicker() {
    if (locationPickerMap) {
        locationPickerMap.remove();
    }

    locationPickerMap = L.map('locationPicker').setView([selectedLocation.lat, selectedLocation.lng], 13);

    L.tileLayer(MAP_CONFIG.tileLayer, {
        attribution: MAP_CONFIG.attribution
    }).addTo(locationPickerMap);

    locationPickerMap.on('moveend', function() {
        const center = locationPickerMap.getCenter();
        selectedLocation = { lat: center.lat, lng: center.lng };
        updateLocationInfo();
    });

    locationPickerMap.on('move', function() {
        const center = locationPickerMap.getCenter();
        selectedLocation = { lat: center.lat, lng: center.lng };
    });

    setTimeout(() => locationPickerMap.invalidateSize(), 100);
}

function updateLocationInfo() {
    const locationCoordsElement = document.getElementById('locationCoords');
    if (locationCoordsElement) {
        locationCoordsElement.textContent = 
            'Lat: ' + selectedLocation.lat.toFixed(6) + ', Lng: ' + selectedLocation.lng.toFixed(6);
    }
}

export function getSelectedLocation() {
    return selectedLocation;
}

export function getUserLocation() {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            function(position) {
                selectedLocation = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude
                };
                if (locationPickerMap) {
                    locationPickerMap.setView([selectedLocation.lat, selectedLocation.lng], 15);
                }
                updateLocationInfo();
                alert('📍 Ubicación actual obtenida correctamente');
            },
            function(error) {
                alert('No se pudo obtener tu ubicación. Usa el mapa para seleccionar manualmente.');
            }
        );
    } else {
        alert('Tu navegador no soporta geolocalización');
    }



    
}

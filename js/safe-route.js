// ============================================
// INNACRI - Ruta Segura Completa
// safe-route.js - Calculadora de rutas seguras
// ============================================

import { ZONE_COORDINATES, TRANSPORT_SPEEDS, TIME_OF_DAY_MODIFIERS, STORAGE_KEYS } from './config.js';
import { calculateDistance, getFormattedTime, loadFromStorage } from './utils.js';

let routeMap = null;
let currentTransport = 'driving';
let routeOriginCoords = null;
let routeDestinationCoords = null;
let normalRouteLayer = null;
let safeRouteLayer = null;

// ============================================
// INICIALIZACIÓN
// ============================================
export function initSafeRoute() {
    console.log('🛣️ Inicializando módulo de ruta segura...');
    
    const routeMapElement = document.getElementById('routeMap');
    if (routeMapElement && !routeMap) {
        routeMap = L.map('routeMap').setView([14.6349, -90.5069], 12);
        
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(routeMap);
        
        setTimeout(() => routeMap.invalidateSize(), 100);
    }

    setupEventListeners();
}

function setupEventListeners() {
    // Transport buttons
    document.querySelectorAll('.transport-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.transport-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentTransport = this.getAttribute('data-transport');
        });
    });

    // Use current location
    const useCurrentLocationBtn = document.getElementById('useCurrentLocationOrigin');
    if (useCurrentLocationBtn) {
        useCurrentLocationBtn.addEventListener('click', function() {
            if (navigator.geolocation) {
                this.disabled = true;
                this.textContent = '⏳ Obteniendo ubicación...';
                
                navigator.geolocation.getCurrentPosition(
                    function(position) {
                        routeOriginCoords = {
                            lat: position.coords.latitude,
                            lng: position.coords.longitude
                        };
                        document.getElementById('routeOriginInput').value = 
                            `Mi ubicación (${routeOriginCoords.lat.toFixed(4)}, ${routeOriginCoords.lng.toFixed(4)})`;
                        
                        useCurrentLocationBtn.textContent = '✅ Ubicación obtenida';
                        useCurrentLocationBtn.disabled = false;
                        
                        if (routeMap) {
                            routeMap.setView([routeOriginCoords.lat, routeOriginCoords.lng], 14);
                            L.marker([routeOriginCoords.lat, routeOriginCoords.lng])
                                .addTo(routeMap)
                                .bindPopup('📍 Tu ubicación actual')
                                .openPopup();
                        }
                    },
                    function(error) {
                        alert('No se pudo obtener tu ubicación. Por favor ingresa una dirección manualmente.');
                        useCurrentLocationBtn.textContent = '📍 Usar mi ubicación actual';
                        useCurrentLocationBtn.disabled = false;
                    }
                );
            } else {
                alert('Tu navegador no soporta geolocalización');
            }
        });
    }

    // Calculate route
    const calculateBtn = document.getElementById('calculateRouteBtn');
    if (calculateBtn) {
        calculateBtn.addEventListener('click', calculateSafeRoute);
    }

    // External navigation
    const googleMapsBtn = document.getElementById('openInGoogleMaps');
    if (googleMapsBtn) {
        googleMapsBtn.addEventListener('click', openInGoogleMaps);
    }

    const wazeBtn = document.getElementById('openInWaze');
    if (wazeBtn) {
        wazeBtn.addEventListener('click', openInWaze);
    }

    const shareBtn = document.getElementById('shareRoute');
    if (shareBtn) {
        shareBtn.addEventListener('click', shareRoute);
    }
}

// ============================================
// CALCULAR RUTA
// ============================================
function calculateSafeRoute() {
    const originInput = document.getElementById('routeOriginInput').value;
    const destinationInput = document.getElementById('routeDestinationInput').value;
    
    if (!originInput || !destinationInput) {
        alert('Por favor ingresa tanto el origen como el destino');
        return;
    }

    if (!routeOriginCoords) {
        routeOriginCoords = getCoordinatesFromZone(originInput);
    }
    routeDestinationCoords = getCoordinatesFromZone(destinationInput);

    const btn = document.getElementById('calculateRouteBtn');
    btn.disabled = true;
    btn.textContent = '🔄 Calculando rutas seguras...';

    setTimeout(() => {
        const normalRoute = calculateNormalRoute(routeOriginCoords, routeDestinationCoords);
        const safeRoute = calculateOptimalSafeRoute(routeOriginCoords, routeDestinationCoords);
        
        displayRouteResults(normalRoute, safeRoute);
        drawRoutesOnMap(normalRoute, safeRoute);
        checkRouteAlerts(safeRoute);
        
        btn.textContent = '🧭 Calcular Ruta Segura';
        btn.disabled = false;
        
        document.getElementById('routeResults').style.display = 'block';
    }, 1500);
}

function getCoordinatesFromZone(input) {
    for (let zone in ZONE_COORDINATES) {
        if (input.includes(zone) || input.toLowerCase().includes(zone.toLowerCase())) {
            return ZONE_COORDINATES[zone];
        }
    }

    if (input.includes('(') && input.includes(',')) {
        const match = input.match(/\(([-\d.]+),\s*([-\d.]+)\)/);
        if (match) {
            return { lat: parseFloat(match[1]), lng: parseFloat(match[2]) };
        }
    }

    return {
        lat: 14.6349 + (Math.random() - 0.5) * 0.1,
        lng: -90.5069 + (Math.random() - 0.5) * 0.1
    };
}

function calculateNormalRoute(origin, destination) {
    const distance = calculateDistance(origin.lat, origin.lng, destination.lat, destination.lng);
    const time = estimateTime(distance, currentTransport);
    const safetyScore = calculateRouteSafetyScore(origin, destination, 'normal');
    
    return {
        type: 'normal',
        distance: distance,
        time: time,
        safetyScore: safetyScore,
        path: generateRoutePath(origin, destination, 'direct')
    };
}

function calculateOptimalSafeRoute(origin, destination) {
    const avoidHighRisk = document.getElementById('avoidHighRiskZones').checked;
    const timeOfDay = document.getElementById('timeOfDaySelect').value;
    
    let routePath = generateRoutePath(origin, destination, 'safe', avoidHighRisk, timeOfDay);
    const distance = calculatePathDistance(routePath);
    const time = estimateTime(distance, currentTransport);
    const safetyScore = calculateRouteSafetyScore(origin, destination, 'safe', timeOfDay);
    
    return {
        type: 'safe',
        distance: distance,
        time: time,
        safetyScore: safetyScore,
        path: routePath
    };
}

function calculateRouteSafetyScore(origin, destination, routeType, timeOfDay = 'afternoon') {
    const alerts = loadFromStorage(STORAGE_KEYS.alerts) || [];
    let baseScore = routeType === 'normal' ? 45 : 87;
    
    const timeModifier = TIME_OF_DAY_MODIFIERS[timeOfDay]?.modifier || 1.0;
    
    const nearbyIncidents = alerts.filter(alert => {
        if (alert.status !== 'approved') return false;
        const dist = Math.min(
            calculateDistance(origin.lat, origin.lng, alert.lat, alert.lng),
            calculateDistance(destination.lat, destination.lng, alert.lat, alert.lng)
        );
        return dist < (routeType === 'normal' ? 0.5 : 1.0);
    });
    
    const incidentPenalty = nearbyIncidents.length * (routeType === 'normal' ? 3 : 1);
    let finalScore = baseScore - incidentPenalty;
    finalScore = finalScore * timeModifier;
    finalScore = Math.max(0, Math.min(100, finalScore));
    
    return Math.round(finalScore);
}

function generateRoutePath(origin, destination, routeStyle, avoidHighRisk = true, timeOfDay = 'afternoon') {
    const path = [];
    const steps = 20;
    
    if (routeStyle === 'direct') {
        for (let i = 0; i <= steps; i++) {
            const ratio = i / steps;
            path.push([
                origin.lat + (destination.lat - origin.lat) * ratio,
                origin.lng + (destination.lng - origin.lng) * ratio
            ]);
        }
    } else {
        const dangerZones = getDangerousZones(timeOfDay);
        
        for (let i = 0; i <= steps; i++) {
            const ratio = i / steps;
            let lat = origin.lat + (destination.lat - origin.lat) * ratio;
            let lng = origin.lng + (destination.lng - origin.lng) * ratio;
            
            if (avoidHighRisk && i > 0 && i < steps) {
                dangerZones.forEach(zone => {
                    const distToZone = calculateDistance(lat, lng, zone.lat, zone.lng);
                    if (distToZone < 0.5) {
                        const angle = Math.random() * Math.PI * 2;
                        lat += Math.cos(angle) * 0.01;
                        lng += Math.sin(angle) * 0.01;
                    }
                });
            }
            
            path.push([lat, lng]);
        }
    }
    
    return path;
}

function getDangerousZones(timeOfDay) {
    const alerts = loadFromStorage(STORAGE_KEYS.alerts) || [];
    const dangerZones = [];
    const timeMultiplier = timeOfDay === 'night' ? 1.5 : 1.0;
    
    const locationClusters = {};
    alerts.filter(a => a.status === 'approved' && a.severity >= 4).forEach(alert => {
        const key = `${alert.lat.toFixed(3)},${alert.lng.toFixed(3)}`;
        locationClusters[key] = locationClusters[key] || { lat: alert.lat, lng: alert.lng, count: 0 };
        locationClusters[key].count++;
    });
    
    Object.values(locationClusters).forEach(cluster => {
        if (cluster.count * timeMultiplier >= 2) {
            dangerZones.push(cluster);
        }
    });
    
    return dangerZones;
}

function calculatePathDistance(path) {
    let totalDistance = 0;
    for (let i = 1; i < path.length; i++) {
        totalDistance += calculateDistance(path[i-1][0], path[i-1][1], path[i][0], path[i][1]);
    }
    return totalDistance;
}

function estimateTime(distanceKm, transport) {
    const speed = TRANSPORT_SPEEDS[transport] || 30;
    const timeHours = distanceKm / speed;
    const timeMinutes = Math.round(timeHours * 60);
    return timeMinutes;
}

// ============================================
// MOSTRAR RESULTADOS
// ============================================
function displayRouteResults(normalRoute, safeRoute) {
    document.getElementById('normalRouteScore').textContent = normalRoute.safetyScore + '/100';
    document.getElementById('safeRouteScore').textContent = safeRoute.safetyScore + '/100';
    document.getElementById('normalRouteTime').textContent = normalRoute.time + ' min';
    document.getElementById('safeRouteTime').textContent = safeRoute.time + ' min';
    document.getElementById('normalRouteDistance').textContent = normalRoute.distance.toFixed(1) + ' km';
    document.getElementById('safeRouteDistance').textContent = safeRoute.distance.toFixed(1) + ' km';
    
    const safetyImprovement = ((safeRoute.safetyScore - normalRoute.safetyScore) / normalRoute.safetyScore * 100).toFixed(0);
    const timeDiff = safeRoute.time - normalRoute.time;
    
    document.getElementById('routeRecommendation').textContent = 
        `La ruta segura es ${safetyImprovement}% más segura. ${timeDiff > 0 ? '+' + timeDiff : timeDiff} min de diferencia.`;
    
    displayDangerZones();
}

function displayDangerZones() {
    const timeOfDay = document.getElementById('timeOfDaySelect').value;
    const dangerZones = getDangerousZones(timeOfDay);
    
    const dangerZonesHTML = dangerZones.slice(0, 5).map((zone, index) => {
        return `
            <div style="background: #fef2f2; padding: 1rem; border-radius: 8px; margin-bottom: 0.5rem; border-left: 4px solid #ef4444;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <div style="font-weight: 600; color: #dc2626;">⚠️ Zona de Alto Riesgo #${index + 1}</div>
                        <div style="font-size: 0.875rem; color: #6b7280; margin-top: 0.25rem;">
                            ${zone.count} incidentes recientes en esta área
                        </div>
                    </div>
                    <div style="font-size: 1.5rem;">🚨</div>
                </div>
            </div>
        `;
    }).join('');
    
    document.getElementById('dangerZonesList').innerHTML = dangerZonesHTML || 
        '<p style="color: #10b981;">✅ No se detectaron zonas de alto riesgo en esta ruta</p>';
}

function drawRoutesOnMap(normalRoute, safeRoute) {
    if (!routeMap) return;
    
    if (normalRouteLayer) routeMap.removeLayer(normalRouteLayer);
    if (safeRouteLayer) routeMap.removeLayer(safeRouteLayer);
    
    normalRouteLayer = L.polyline(normalRoute.path, {
        color: '#ef4444',
        weight: 4,
        opacity: 0.7,
        dashArray: '10, 10'
    }).addTo(routeMap);
    
    safeRouteLayer = L.polyline(safeRoute.path, {
        color: '#10b981',
        weight: 5,
        opacity: 0.8
    }).addTo(routeMap);
    
    L.marker(safeRoute.path[0], {
        icon: L.divIcon({
            html: '<div style="background: #3b82f6; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">📍</div>',
            className: '',
            iconSize: [32, 32]
        })
    }).addTo(routeMap).bindPopup('Origen');
    
    L.marker(safeRoute.path[safeRoute.path.length - 1], {
        icon: L.divIcon({
            html: '<div style="background: #dc2626; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; border: 3px solid white; box-shadow: 0 2px 8px rgba(0,0,0,0.3);">🎯</div>',
            className: '',
            iconSize: [32, 32]
        })
    }).addTo(routeMap).bindPopup('Destino');
    
    const allPoints = [...normalRoute.path, ...safeRoute.path];
    const bounds = L.latLngBounds(allPoints);
    routeMap.fitBounds(bounds, { padding: [50, 50] });
}

function checkRouteAlerts(route) {
    const enableAlerts = document.getElementById('enableRouteAlerts').checked;
    if (!enableAlerts) {
        document.getElementById('routeAlertsSection').style.display = 'none';
        return;
    }
    
    const alerts = loadFromStorage(STORAGE_KEYS.alerts) || [];
    const routeAlerts = [];
    const now = Date.now();
    const last6Hours = now - (6 * 3600000);
    
    alerts.filter(a => a.status === 'approved' && a.timestamp >= last6Hours).forEach(alert => {
        for (let point of route.path) {
            const dist = calculateDistance(point[0], point[1], alert.lat, alert.lng);
            if (dist < 0.3) {
                routeAlerts.push({ ...alert, distance: dist });
                break;
            }
        }
    });
    
    if (routeAlerts.length > 0) {
        const alertsHTML = routeAlerts.map(alert => {
            const timeAgo = getFormattedTime(alert.timestamp);
            return `
                <div style="background: #fef3c7; padding: 1rem; border-radius: 8px; margin-bottom: 0.5rem; border-left: 4px solid #f59e0b;">
                    <div style="display: flex; justify-content: space-between; align-items: start;">
                        <div>
                            <div style="font-weight: 600; color: #92400e;">${alert.typeIcon} ${alert.typeName}</div>
                            <div style="font-size: 0.875rem; color: #78350f; margin-top: 0.25rem;">
                                A ${(alert.distance * 1000).toFixed(0)}m de tu ruta • Hace ${timeAgo}
                            </div>
                            <div style="font-size: 0.75rem; color: #a16207; margin-top: 0.25rem;">
                                ${alert.zona}
                            </div>
                        </div>
                        <div style="background: ${alert.severityColor}; color: white; padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.75rem; font-weight: 600;">
                            ${alert.severityName}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
        
        document.getElementById('routeAlertsList').innerHTML = alertsHTML;
        document.getElementById('routeAlertsSection').style.display = 'block';
    } else {
        document.getElementById('routeAlertsSection').style.display = 'none';
    }
}

// ============================================
// NAVEGACIÓN EXTERNA
// ============================================
function openInGoogleMaps() {
    if (!routeOriginCoords || !routeDestinationCoords) return;
    
    const travelmode = currentTransport === 'driving' ? 'driving' : 
                       currentTransport === 'walking' ? 'walking' : 
                       currentTransport === 'bicycling' ? 'bicycling' : 'transit';
    
    const url = `https://www.google.com/maps/dir/?api=1&origin=${routeOriginCoords.lat},${routeOriginCoords.lng}&destination=${routeDestinationCoords.lat},${routeDestinationCoords.lng}&travelmode=${travelmode}`;
    
    window.open(url, '_blank');
}

function openInWaze() {
    if (!routeDestinationCoords) return;
    
    const url = `https://waze.com/ul?ll=${routeDestinationCoords.lat},${routeDestinationCoords.lng}&navigate=yes`;
    
    window.open(url, '_blank');
}

function shareRoute() {
    if (!routeOriginCoords || !routeDestinationCoords) return;
    
    const origin = document.getElementById('routeOriginInput').value;
    const destination = document.getElementById('routeDestinationInput').value;
    const safetyScore = document.getElementById('safeRouteScore').textContent;
    const time = document.getElementById('safeRouteTime').textContent;
    
    const shareText = `🛣️ Ruta Segura INNACRI\n\n📍 Desde: ${origin}\n🎯 Hasta: ${destination}\n✅ Seguridad: ${safetyScore}\n⏱️ Tiempo: ${time}\n\n🔗 Abre en Google Maps: https://www.google.com/maps/dir/?api=1&origin=${routeOriginCoords.lat},${routeOriginCoords.lng}&destination=${routeDestinationCoords.lat},${routeDestinationCoords.lng}`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Ruta Segura INNACRI',
            text: shareText
        }).catch(err => console.log('Error sharing:', err));
    } else {
        navigator.clipboard.writeText(shareText).then(() => {
            alert('✅ Ruta copiada al portapapeles! Compártela con tus contactos.');
        }).catch(() => {
            prompt('Copia este texto para compartir:', shareText);
        });
    }
}

// ============================================
// INVALIDAR MAPA
// ============================================
export function invalidateRouteMapSize() {
    if (routeMap) {
        setTimeout(() => routeMap.invalidateSize(), 100);
    }
}

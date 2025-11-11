// ============================================
// INNACRI - Sistema de Alertas Ciudadanas
// statistics.js - Estadísticas y reportes PDF
// ============================================

import { TIME_PERIODS, CRIME_TYPES, STORAGE_KEYS } from './config.js';
import { calculateDistance, getFormattedTime, saveToStorage, loadFromStorage, calculatePercentage, groupBy } from './utils.js';

let currentStatsPeriod = 'daily';
let statsHeatmapMap = null;
let statsHeatLayer = null;

// ============================================
// INICIALIZACIÓN DE ESTADÍSTICAS
// ============================================
export function initStatistics() {
    console.log('📊 Inicializando módulo de estadísticas...');
    
    // Inicializar mapa de calor si existe el contenedor
    setTimeout(() => {
        if (document.getElementById('statsHeatmap')) {
            initStatsHeatmap();
        }
    }, 100);
    
    // Event listeners
    setupStatsEventListeners();
    
    // Actualizar estadísticas
    updateStats();
}

// ============================================
// ACTUALIZACIÓN DE ESTADÍSTICAS
// ============================================
export function updateStats() {
    const alerts = loadFromStorage(STORAGE_KEYS.alerts) || [];
    const approvedAlerts = alerts.filter(a => a.status === 'approved');
    const totalAlerts = approvedAlerts.length;
    
    // Obtener alertas del período actual
    const periodAlerts = getAlertsForPeriod(currentStatsPeriod, alerts);
    const criticalAlerts = periodAlerts.filter(a => a.severity >= 4).length;
    const verifiedAlerts = periodAlerts.filter(a => a.verified).length;
    
    // Calcular porcentajes
    const criticalPercent = calculatePercentage(criticalAlerts, totalAlerts);
    const verifiedPercent = calculatePercentage(verifiedAlerts, totalAlerts);
    
    // Actualizar cards principales
    updateElement('totalAlerts', totalAlerts);
    updateElement('periodAlerts', periodAlerts.length);
    updateElement('critical', criticalAlerts);
    updateElement('verified', verifiedAlerts);
    updateElement('criticalPercent', criticalPercent + '% del total');
    updateElement('verifiedPercent', verifiedPercent + '% del total');
    
    // Actualizar labels de período
    updatePeriodLabels();
    
    // Actualizar estadísticas por zona
    updateZoneStats(periodAlerts);
    
    // Actualizar estadísticas por tipo de crimen
    updateCrimeTypeStats(periodAlerts);
    
    // Actualizar mapa de calor
    updateStatsHeatmap(periodAlerts);
    
    // Actualizar footer
    updateFooterStats(alerts);
}

function updateElement(id, value) {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
}

function getAlertsForPeriod(period, alerts) {
    const now = Date.now();
    const approvedAlerts = alerts.filter(a => a.status === 'approved');
    
    let cutoffTime;
    switch(period) {
        case 'daily':
            cutoffTime = now - (24 * 3600000);
            break;
        case 'weekly':
            cutoffTime = now - (7 * 24 * 3600000);
            break;
        case 'monthly':
            cutoffTime = now - (30 * 24 * 3600000);
            break;
        case 'yearly':
            cutoffTime = now - (365 * 24 * 3600000);
            break;
        default:
            cutoffTime = now - (24 * 3600000);
    }
    
    return approvedAlerts.filter(a => a.timestamp >= cutoffTime);
}

function updatePeriodLabels() {
    const labels = {
        'daily': 'Últimas 24h',
        'weekly': 'Últimos 7 días',
        'monthly': 'Últimos 30 días',
        'yearly': 'Último año'
    };
    
    const label = labels[currentStatsPeriod];
    
    updateElement('periodLabel', label);
    updateElement('heatmapPeriodLabel', label);
    updateElement('zonesTopPeriodLabel', label);
}

function updateZoneStats(periodAlerts) {
    const zoneCounts = {};
    periodAlerts.forEach(alert => {
        zoneCounts[alert.zona] = (zoneCounts[alert.zona] || 0) + 1;
    });
    
    const sortedZones = Object.entries(zoneCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);
    
    const zoneStatsHTML = sortedZones.map((zone, index) => {
        const [zoneName, count] = zone;
        const percentage = calculatePercentage(count, periodAlerts.length);
        const ranking = index + 1;
        
        let barColor = '#10b981';
        if (ranking <= 3) barColor = '#dc2626';
        else if (ranking <= 6) barColor = '#f59e0b';
        else barColor = '#3b82f6';
        
        return `
            <div style="background: white; padding: 1rem; border-radius: 8px; margin-bottom: 0.75rem; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                    <div style="display: flex; align-items: center; gap: 0.75rem;">
                        <div style="background: ${barColor}; color: white; width: 32px; height: 32px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 0.875rem;">
                            ${ranking}
                        </div>
                        <div>
                            <div style="font-weight: 600; color: #1f2937;">${zoneName}</div>
                            <div style="font-size: 0.875rem; color: #6b7280;">${count} incidentes (${percentage}%)</div>
                        </div>
                    </div>
                    <div style="font-size: 1.5rem;">
                        ${ranking <= 3 ? '🔴' : ranking <= 6 ? '🟠' : '🔵'}
                    </div>
                </div>
                <div style="background: #f3f4f6; height: 8px; border-radius: 4px; overflow: hidden;">
                    <div style="background: ${barColor}; height: 100%; width: ${percentage}%; transition: width 0.5s;"></div>
                </div>
            </div>
        `;
    }).join('');
    
    const container = document.getElementById('zoneStatsList');
    if (container) {
        container.innerHTML = zoneStatsHTML || '<p style="color: #6b7280;">No hay datos disponibles</p>';
    }
}

function updateCrimeTypeStats(periodAlerts) {
    const typeCounts = {};
    periodAlerts.forEach(alert => {
        typeCounts[alert.type] = (typeCounts[alert.type] || 0) + 1;
    });
    
    const crimeTypeHTML = CRIME_TYPES.map(crimeType => {
        const count = typeCounts[crimeType.id] || 0;
        const percentage = calculatePercentage(count, periodAlerts.length);
        
        return `
            <div style="margin-bottom: 1rem;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                    <div style="display: flex; align-items: center; gap: 0.5rem;">
                        <span style="font-size: 1.25rem;">${crimeType.icon}</span>
                        <span style="font-weight: 600; color: #1f2937;">${crimeType.name}</span>
                    </div>
                    <span style="font-weight: bold; color: ${crimeType.color};">${count} (${percentage}%)</span>
                </div>
                <div style="background: #f3f4f6; height: 10px; border-radius: 5px; overflow: hidden;">
                    <div style="background: ${crimeType.color}; height: 100%; width: ${percentage}%; transition: width 0.5s;"></div>
                </div>
            </div>
        `;
    }).join('');
    
    const container = document.getElementById('crimeTypeStats');
    if (container) {
        container.innerHTML = crimeTypeHTML;
    }
}

function updateFooterStats(alerts) {
    const approvedAlerts = alerts.filter(a => a.status === 'approved');
    const last24h = getAlertsForPeriod('daily', alerts);
    const criticalAlerts = approvedAlerts.filter(a => a.severity >= 4);
    const verifiedAlerts = approvedAlerts.filter(a => a.verified);
    
    updateElement('footerTotal', approvedAlerts.length);
    updateElement('footer24h', last24h.length);
    updateElement('footerCritical', criticalAlerts.length);
    updateElement('footerVerified', verifiedAlerts.length);
}

// ============================================
// MAPA DE CALOR EN ESTADÍSTICAS
// ============================================
function initStatsHeatmap() {
    const container = document.getElementById('statsHeatmap');
    if (!container) return;
    
    if (statsHeatmapMap) {
        statsHeatmapMap.remove();
    }
    
    statsHeatmapMap = L.map('statsHeatmap').setView([14.6349, -90.5069], 12);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(statsHeatmapMap);
    
    setTimeout(() => statsHeatmapMap.invalidateSize(), 100);
}

function updateStatsHeatmap(periodAlerts) {
    if (!statsHeatmapMap) return;
    
    if (statsHeatLayer) {
        statsHeatmapMap.removeLayer(statsHeatLayer);
    }
    
    const heatData = periodAlerts.map(alert => [
        alert.lat,
        alert.lng,
        alert.severity / 5
    ]);
    
    if (heatData.length > 0) {
        statsHeatLayer = L.heatLayer(heatData, {
            radius: 30,
            blur: 25,
            maxZoom: 17,
            gradient: {
                0.0: '#10b981',
                0.25: '#f59e0b',
                0.5: '#ef4444',
                1.0: '#991b1b'
            }
        }).addTo(statsHeatmapMap);
    }
}

// ============================================
// GENERACIÓN DE PDF
// ============================================
export async function generateStatsPDF() {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF('p', 'mm', 'a4');
    
    const alerts = loadFromStorage(STORAGE_KEYS.alerts) || [];
    const now = new Date();
    const periodLabels = {
        'daily': 'Últimas 24 horas',
        'weekly': 'Últimos 7 días',
        'monthly': 'Últimos 30 días',
        'yearly': 'Último año'
    };
    
    const periodAlerts = getAlertsForPeriod(currentStatsPeriod, alerts);
    const totalAlerts = alerts.filter(a => a.status === 'approved').length;
    const criticalAlerts = periodAlerts.filter(a => a.severity >= 4).length;
    const verifiedAlerts = periodAlerts.filter(a => a.verified).length;
    
    // Logo
    try {
        const logoImg = await loadImageAsBase64('logo_final.png');
        pdf.addImage(logoImg, 'PNG', 15, 15, 30, 30);
    } catch (e) {
        console.log('Logo no disponible');
    }
    
    // Header
    pdf.setFontSize(24);
    pdf.setTextColor(185, 28, 28);
    pdf.text('INNACRI', 50, 25);
    
    pdf.setFontSize(12);
    pdf.setTextColor(107, 114, 128);
    pdf.text('Sistema de Alertas Ciudadanas', 50, 32);
    
    // Título
    pdf.setFontSize(18);
    pdf.setTextColor(31, 41, 55);
    pdf.text('Reporte de Estadísticas de Criminalidad', 15, 55);
    
    // Metadatos
    pdf.setFontSize(10);
    pdf.setTextColor(107, 114, 128);
    pdf.text(`Período analizado: ${periodLabels[currentStatsPeriod]}`, 15, 65);
    pdf.text(`Fecha de generación: ${now.toLocaleDateString('es-GT')}`, 15, 70);
    pdf.text(`Hora de consulta: ${now.toLocaleTimeString('es-GT')}`, 15, 75);
    pdf.text(`Total de incidentes en base de datos: ${totalAlerts}`, 15, 80);
    
    let yPos = 90;
    
    // Resumen ejecutivo
    pdf.setFillColor(243, 244, 246);
    pdf.rect(15, yPos, 180, 40, 'F');
    
    pdf.setFontSize(12);
    pdf.setTextColor(31, 41, 55);
    pdf.text('Resumen Ejecutivo', 20, yPos + 8);
    
    pdf.setFontSize(10);
    pdf.text(`• Total de incidentes en período: ${periodAlerts.length}`, 20, yPos + 16);
    pdf.text(`• Incidentes críticos: ${criticalAlerts} (${calculatePercentage(criticalAlerts, totalAlerts)}%)`, 20, yPos + 22);
    pdf.text(`• Incidentes verificados: ${verifiedAlerts} (${calculatePercentage(verifiedAlerts, totalAlerts)}%)`, 20, yPos + 28);
    pdf.text(`• Promedio diario: ${(periodAlerts.length / getDaysInPeriod(currentStatsPeriod)).toFixed(1)} incidentes/día`, 20, yPos + 34);
    
    yPos += 50;
    
    // Top 10 Zonas
    pdf.setFontSize(14);
    pdf.setTextColor(220, 38, 38);
    pdf.text('Top 10 Zonas Más Peligrosas', 15, yPos);
    
    yPos += 8;
    
    const zoneCounts = {};
    periodAlerts.forEach(alert => {
        zoneCounts[alert.zona] = (zoneCounts[alert.zona] || 0) + 1;
    });
    
    const sortedZones = Object.entries(zoneCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);
    
    pdf.setFontSize(9);
    pdf.setTextColor(31, 41, 55);
    
    sortedZones.forEach((zone, index) => {
        const [zoneName, count] = zone;
        const percentage = calculatePercentage(count, periodAlerts.length);
        
        pdf.text(`${index + 1}. ${zoneName}`, 20, yPos);
        pdf.text(`${count} incidentes (${percentage}%)`, 120, yPos);
        
        const barWidth = (parseFloat(percentage) / 100) * 70;
        let barColor;
        if (index < 3) barColor = [220, 38, 38];
        else if (index < 6) barColor = [245, 158, 11];
        else barColor = [59, 130, 246];
        
        pdf.setFillColor(...barColor);
        pdf.rect(20, yPos + 2, barWidth, 3, 'F');
        
        yPos += 8;
    });
    
    // Distribución por tipo
    yPos += 5;
    if (yPos > 250) {
        pdf.addPage();
        yPos = 20;
    }
    
    pdf.setFontSize(14);
    pdf.setTextColor(220, 38, 38);
    pdf.text('Distribución por Tipo de Crimen', 15, yPos);
    
    yPos += 8;
    
    const typeCounts = {};
    periodAlerts.forEach(alert => {
        typeCounts[alert.type] = (typeCounts[alert.type] || 0) + 1;
    });
    
    pdf.setFontSize(9);
    CRIME_TYPES.forEach(crimeType => {
        const count = typeCounts[crimeType.id] || 0;
        const percentage = calculatePercentage(count, periodAlerts.length);
        
        pdf.setTextColor(31, 41, 55);
        pdf.text(`${crimeType.icon} ${crimeType.name}`, 20, yPos);
        pdf.text(`${count} (${percentage}%)`, 120, yPos);
        
        yPos += 6;
    });
    
    // Capturar mapa de calor
    yPos += 10;
    if (yPos > 230) {
        pdf.addPage();
        yPos = 20;
    }
    
    pdf.setFontSize(14);
    pdf.setTextColor(220, 38, 38);
    pdf.text('Mapa de Calor de Incidencias', 15, yPos);
    
    yPos += 5;
    
    try {
        const heatmapElement = document.getElementById('statsHeatmap');
        if (heatmapElement && statsHeatmapMap) {
            await new Promise(resolve => setTimeout(resolve, 500));
            const canvas = await html2canvas(heatmapElement, {
                useCORS: true,
                allowTaint: true,
                backgroundColor: '#ffffff'
            });
            
            const imgData = canvas.toDataURL('image/png');
            const imgWidth = 180;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            
            if (yPos + imgHeight > 280) {
                pdf.addPage();
                yPos = 20;
            }
            
            pdf.addImage(imgData, 'PNG', 15, yPos, imgWidth, imgHeight);
        }
    } catch (e) {
        console.log('Error al capturar mapa:', e);
    }
    
    // Footer
    pdf.setFontSize(8);
    pdf.setTextColor(156, 163, 175);
    pdf.text('Generado por INNACRI - Sistema de Alertas Ciudadanas Guatemala', 105, 285, { align: 'center' });
    pdf.text('www.innacri.gt | Datos actualizados en tiempo real', 105, 290, { align: 'center' });
    
    // Guardar PDF
    const fileName = `INNACRI_Reporte_${currentStatsPeriod}_${now.toISOString().split('T')[0]}.pdf`;
    pdf.save(fileName);
}

function loadImageAsBase64(url) {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'Anonymous';
        img.onload = function() {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0);
            const dataURL = canvas.toDataURL('image/png');
            resolve(dataURL);
        };
        img.onerror = reject;
        img.src = url;
    });
}

function getDaysInPeriod(period) {
    switch(period) {
        case 'daily': return 1;
        case 'weekly': return 7;
        case 'monthly': return 30;
        case 'yearly': return 365;
        default: return 1;
    }
}

// ============================================
// EVENT LISTENERS
// ============================================
function setupStatsEventListeners() {
    // Time filter buttons
    document.querySelectorAll('.time-filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.time-filter-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentStatsPeriod = this.getAttribute('data-period');
            updateStats();
        });
    });

    // PDF download button
    const downloadPdfBtn = document.getElementById('downloadPdfBtn');
    if (downloadPdfBtn) {
        downloadPdfBtn.addEventListener('click', async function() {
            this.disabled = true;
            this.textContent = '⏳ Generando PDF...';
            try {
                await generateStatsPDF();
                this.textContent = '✅ PDF Descargado';
                setTimeout(() => {
                    this.innerHTML = '📥 Descargar Reporte PDF';
                    this.disabled = false;
                }, 2000);
            } catch (error) {
                console.error('Error generando PDF:', error);
                this.textContent = '❌ Error al generar';
                setTimeout(() => {
                    this.innerHTML = '📥 Descargar Reporte PDF';
                    this.disabled = false;
                }, 2000);
            }
        });
    }
}

// ============================================
// INVALIDAR MAPA AL MOSTRAR
// ============================================
export function invalidateStatsMapSize() {
    if (statsHeatmapMap) {
        setTimeout(() => statsHeatmapMap.invalidateSize(), 100);
    }
}

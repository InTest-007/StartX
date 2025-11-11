// ============================================
// INNACRI - Sistema de Alertas Ciudadanas
// scammers.js - Base de datos de estafadores
// ============================================

import { SCAM_CATEGORIES, STORAGE_KEYS } from './config.js';
import { generateId, obfuscatePhone, obfuscateName, obfuscateEmail, escapeHtml, saveToStorage, loadFromStorage } from './utils.js';

let scammers = [];
let alertBulletin = null;
let currentSearch = '';

// ============================================
// INICIALIZACIÓN
// ============================================
export function initScammers() {
    loadScammers();
    loadAlertBulletin();
    renderScammers();
    setupScammersEventListeners();
}

// ============================================
// CARGAR DATOS
// ============================================
function loadScammers() {
    const stored = loadFromStorage(STORAGE_KEYS.scammers);
    if (stored && stored.length > 0) {
        scammers = stored;
    } else {
        generateSampleScammers();
    }
}

function saveScammers() {
    saveToStorage(STORAGE_KEYS.scammers, scammers);
}

function loadAlertBulletin() {
    const stored = loadFromStorage(STORAGE_KEYS.alertBulletin);
    if (stored) {
        alertBulletin = stored;
    } else {
        alertBulletin = {
            title: '🚨 ALERTA: Nueva modalidad de estafa',
            content: 'Se han detectado estafadores usando la imagen de Pollo Campero para solicitar datos bancarios. NO compartas información personal en formularios sospechosos.',
            active: true,
            timestamp: Date.now()
        };
        saveAlertBulletin();
    }
}

function saveAlertBulletin() {
    saveToStorage(STORAGE_KEYS.alertBulletin, alertBulletin);
}

// ============================================
// GENERAR ESTAFADORES DE EJEMPLO
// ============================================
function generateSampleScammers() {
    const sampleNames = ['Juan Martinez', 'Maria Lopez', 'Carlos Gomez', 'Ana Ramirez', 'Pedro Hernandez'];
    const samplePhones = ['+502 1234 5678', '+502 2345 6789', '+502 3456 7890', '+502 4567 8901', '+502 5678 9012'];
    const sampleMethods = [
        'Vende productos por Facebook que nunca entrega',
        'Ofrece préstamos con intereses muy bajos pero pide depósito inicial',
        'Perfil falso en app de citas, pide dinero después de establecer confianza',
        'Llama diciendo que tu familiar está secuestrado',
        'Envía links de phishing haciéndose pasar por banco'
    ];

    scammers = sampleNames.map((name, index) => ({
        id: generateId(),
        name: name,
        phone: samplePhones[index],
        email: `${name.toLowerCase().replace(' ', '')}@fake.com`,
        photo: null,
        method: sampleMethods[index],
        category: Object.keys(SCAM_CATEGORIES)[index % SCAM_CATEGORIES.length],
        description: `Este individuo ha sido reportado múltiples veces por ${sampleMethods[index].toLowerCase()}.`,
        reports: Math.floor(Math.random() * 15) + 5,
        verified: Math.random() > 0.3,
        socialMedia: `@${name.toLowerCase().replace(' ', '_')}`,
        timestamp: Date.now() - (index * 86400000),
        status: 'approved'
    }));

    saveScammers();
}

// ============================================
// RENDERIZAR INTERFAZ
// ============================================
function renderScammers() {
    const scammersContainer = document.getElementById('scammersView');
    if (!scammersContainer) return;

    // Filtrar estafadores aprobados
    let filteredScammers = scammers.filter(s => s.status === 'approved');
    
    // Aplicar búsqueda
    if (currentSearch) {
        const searchLower = currentSearch.toLowerCase();
        filteredScammers = filteredScammers.filter(s => 
            s.name.toLowerCase().includes(searchLower) ||
            s.phone.includes(searchLower) ||
            s.socialMedia.toLowerCase().includes(searchLower)
        );
    }

    // Calcular estadísticas
    const stats = calculateStats();

    const scammersHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; flex-wrap: wrap; gap: 1rem;">
            <h2 style="font-size: 1.5rem; font-weight: bold; margin: 0;">🛡️ Base de Datos de Estafadores</h2>
            <button id="reportScammerBtn" style="padding: 0.75rem 1.5rem; background: #dc2626; color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer;">
                📝 Reportar Estafador
            </button>
        </div>

        ${alertBulletin && alertBulletin.active ? `
        <div class="alert-banner">
            <h3>${alertBulletin.title}</h3>
            <p style="margin: 0;">${alertBulletin.content}</p>
        </div>
        ` : ''}

        <div style="background: white; padding: 1.5rem; border-radius: 12px; margin-bottom: 1.5rem; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
            <h3 style="font-size: 1.125rem; font-weight: bold; margin-bottom: 1rem;">📊 Estadísticas de Estafas</h3>
            <div class="scammer-stats">
                ${Object.entries(stats).map(([category, data]) => `
                    <div class="scammer-stat-card">
                        <div class="percentage">${data.percentage}%</div>
                        <div class="category">${data.icon} ${data.name}</div>
                    </div>
                `).join('')}
            </div>
        </div>

        <div style="background: white; padding: 1.5rem; border-radius: 12px; margin-bottom: 1.5rem; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
            <input type="text" id="scammerSearchInput" placeholder="🔍 Buscar por nombre, teléfono o red social..." value="${currentSearch}" style="width: 100%; padding: 1rem; border: 2px solid #e5e7eb; border-radius: 8px; font-size: 1rem;">
            <div style="font-size: 0.75rem; color: #6b7280; margin-top: 0.5rem;">
                ℹ️ Los datos sensibles están protegidos según la Ley de Protección de Datos
            </div>
        </div>

        <div style="margin-bottom: 1rem; font-weight: 600; color: #1f2937;">
            ${filteredScammers.length} estafador${filteredScammers.length !== 1 ? 'es' : ''} encontrado${filteredScammers.length !== 1 ? 's' : ''}
        </div>

        ${filteredScammers.length > 0 ? filteredScammers.map(scammer => renderScammerCard(scammer)).join('') : '<p style="color: #6b7280; text-align: center; padding: 2rem;">No se encontraron resultados</p>'}
    `;

    scammersContainer.innerHTML = scammersHTML;
}

function renderScammerCard(scammer) {
    const category = SCAM_CATEGORIES.find(cat => cat.id === scammer.category) || SCAM_CATEGORIES[0];

    return `
        <div class="scammer-card ${scammer.verified ? 'verified' : ''}">
            <div class="scammer-header">
                <div class="scammer-photo">
                    ${scammer.photo ? '<img src="' + scammer.photo + '" style="width: 100%; height: 100%; object-fit: cover; border-radius: 8px; filter: blur(3px);">' : '👤'}
                </div>
                <div class="scammer-info">
                    <div class="scammer-name">${obfuscateName(scammer.name)}</div>
                    <div class="scammer-contact">
                        📱 ${obfuscatePhone(scammer.phone)}<br>
                        📧 ${obfuscateEmail(scammer.email)}<br>
                        📱 ${escapeHtml(scammer.socialMedia)}
                    </div>
                    ${scammer.verified ? '<div class="verification-badge">✓ Verificado por ' + scammer.reports + ' reportes</div>' : ''}
                </div>
            </div>

            <div class="scammer-details">
                <div class="scammer-method">
                    <strong>${category.icon} Método:</strong> ${escapeHtml(scammer.method)}
                </div>
                <div class="scammer-description">
                    ${escapeHtml(scammer.description)}
                </div>
            </div>

            <div class="scammer-footer">
                <span style="background: ${category.color}20; color: ${category.color}; padding: 0.25rem 0.75rem; border-radius: 12px; font-weight: 600;">
                    ${category.icon} ${category.name}
                </span>
                <span>⚠️ ${scammer.reports} reportes</span>
            </div>
        </div>
    `;
}

// ============================================
// CALCULAR ESTADÍSTICAS
// ============================================
function calculateStats() {
    const total = scammers.filter(s => s.status === 'approved').length;
    const stats = {};

    SCAM_CATEGORIES.forEach(category => {
        const count = scammers.filter(s => s.category === category.id && s.status === 'approved').length;
        stats[category.id] = {
            name: category.name,
            icon: category.icon,
            count: count,
            percentage: total > 0 ? Math.round((count / total) * 100) : 0
        };
    });

    return stats;
}

// ============================================
// EVENT LISTENERS
// ============================================
function setupScammersEventListeners() {
    // Búsqueda
    const searchInput = document.getElementById('scammerSearchInput');
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            currentSearch = this.value;
            renderScammers();
            setupScammersEventListeners();
        });
    }

    // Reportar estafador
    const reportBtn = document.getElementById('reportScammerBtn');
    if (reportBtn) {
        reportBtn.addEventListener('click', showReportScammerModal);
    }
}

// ============================================
// MODAL REPORTAR ESTAFADOR
// ============================================
function showReportScammerModal() {
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 700px;">
            <div class="modal-header">
                <h3>Reportar Estafador</h3>
                <button class="close-btn" onclick="this.closest('.modal').remove()">×</button>
            </div>
            <div class="modal-body">
                <div class="info-box" style="background: #fef2f2; border-color: #dc2626; color: #991b1b;">
                    ⚠️ Tu reporte será revisado por moderadores antes de publicarse. Proporciona información verídica.
                </div>

                <div class="form-group">
                    <label>Nombre del Estafador *</label>
                    <input type="text" id="scammerName" required placeholder="Nombre completo o alias" style="width: 100%; padding: 0.75rem; border: 2px solid #e5e7eb; border-radius: 8px;">
                </div>

                <div class="form-group">
                    <label>Teléfono</label>
                    <input type="text" id="scammerPhone" placeholder="+502 1234-5678" style="width: 100%; padding: 0.75rem; border: 2px solid #e5e7eb; border-radius: 8px;">
                </div>

                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="scammerEmail" placeholder="email@ejemplo.com" style="width: 100%; padding: 0.75rem; border: 2px solid #e5e7eb; border-radius: 8px;">
                </div>

                <div class="form-group">
                    <label>Redes Sociales</label>
                    <input type="text" id="scammerSocial" placeholder="@usuario, perfil de Facebook, etc." style="width: 100%; padding: 0.75rem; border: 2px solid #e5e7eb; border-radius: 8px;">
                </div>

                <div class="form-group">
                    <label>Categoría de Estafa *</label>
                    <select id="scammerCategory" required style="width: 100%; padding: 0.75rem; border: 2px solid #e5e7eb; border-radius: 8px;">
                        ${SCAM_CATEGORIES.map(cat => `<option value="${cat.id}">${cat.icon} ${cat.name}</option>`).join('')}
                    </select>
                </div>

                <div class="form-group">
                    <label>Método Utilizado *</label>
                    <input type="text" id="scammerMethod" required placeholder="Ej: Vende productos que nunca entrega" style="width: 100%; padding: 0.75rem; border: 2px solid #e5e7eb; border-radius: 8px;">
                </div>

                <div class="form-group">
                    <label>Descripción Detallada *</label>
                    <textarea id="scammerDescription" rows="4" required placeholder="Describe cómo ocurrió la estafa, fechas, montos, etc." style="width: 100%; padding: 0.75rem; border: 2px solid #e5e7eb; border-radius: 8px; resize: vertical;"></textarea>
                </div>

                <div class="form-group">
                    <label>Foto (opcional)</label>
                    <input type="file" id="scammerPhoto" accept="image/*" style="width: 100%; padding: 0.75rem; border: 2px solid #e5e7eb; border-radius: 8px;">
                    <div style="font-size: 0.75rem; color: #6b7280; margin-top: 0.25rem;">
                        La foto será difuminada para proteger la identidad
                    </div>
                </div>

                <button onclick="window.submitScammerReport()" class="submit-btn">Enviar Reporte</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', function(e) {
        if (e.target === modal) modal.remove();
    });
}

window.submitScammerReport = function() {
    const name = document.getElementById('scammerName').value.trim();
    const phone = document.getElementById('scammerPhone').value.trim();
    const email = document.getElementById('scammerEmail').value.trim();
    const social = document.getElementById('scammerSocial').value.trim();
    const category = document.getElementById('scammerCategory').value;
    const method = document.getElementById('scammerMethod').value.trim();
    const description = document.getElementById('scammerDescription').value.trim();

    if (!name || !method || !description) {
        alert('Por favor completa todos los campos obligatorios');
        return;
    }

    const newScammer = {
        id: generateId(),
        name: name,
        phone: phone || 'No proporcionado',
        email: email || 'No proporcionado',
        socialMedia: social || 'No proporcionado',
        photo: null,
        method: method,
        category: category,
        description: description,
        reports: 1,
        verified: false,
        timestamp: Date.now(),
        status: 'pending'
    };

    scammers.unshift(newScammer);
    saveScammers();

    document.querySelector('.modal').remove();
    alert('✅ Reporte enviado. Será revisado por moderadores antes de publicarse.\n\nGracias por ayudar a proteger a la comunidad.');
};

// ============================================
// FUNCIONES PARA ADMIN
// ============================================
export function getScammers() {
    return scammers;
}

export function updateScammer(scammerId, updates) {
    const scammer = scammers.find(s => s.id === scammerId);
    if (scammer) {
        Object.assign(scammer, updates);
        saveScammers();
        renderScammers();
        setupScammersEventListeners();
    }
}

export function deleteScammer(scammerId) {
    scammers = scammers.filter(s => s.id !== scammerId);
    saveScammers();
    renderScammers();
    setupScammersEventListeners();
}

export function getAlertBulletin() {
    return alertBulletin;
}

export function updateAlertBulletin(newBulletin) {
    alertBulletin = newBulletin;
    saveAlertBulletin();
    renderScammers();
    setupScammersEventListeners();
}

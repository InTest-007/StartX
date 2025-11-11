// ============================================
// INNACRI - Sistema de Alertas Ciudadanas
// config.js - Configuración y constantes
// ============================================

// Tipos de crímenes
export const CRIME_TYPES = [
    { id: 'robo', name: 'Robo', color: '#f59e0b', icon: '💰' },
    { id: 'asalto', name: 'Asalto', color: '#ef4444', icon: '🔪' },
    { id: 'estafa', name: 'Estafa', color: '#8b5cf6', icon: '📱' },
    { id: 'vandalismo', name: 'Vandalismo', color: '#6366f1', icon: '🔨' },
    { id: 'secuestro', name: 'Secuestro', color: '#dc2626', icon: '🚨' },
    { id: 'extorsion', name: 'Extorsión', color: '#7c3aed', icon: '📞' }
];

// Niveles de severidad
export const SEVERITY_LEVELS = [
    { id: 1, name: 'Bajo', color: '#10b981' },
    { id: 2, name: 'Moderado', color: '#f59e0b' },
    { id: 3, name: 'Alto', color: '#ef4444' },
    { id: 4, name: 'Crítico', color: '#dc2626' },
    { id: 5, name: 'Emergencia', color: '#991b1b' }
];

// Zonas de Ciudad de Guatemala
export const ZONAS = [
    'Zona 1', 'Zona 2', 'Zona 3', 'Zona 4', 'Zona 5', 'Zona 6',
    'Zona 7', 'Zona 8', 'Zona 9', 'Zona 10', 'Zona 11', 'Zona 12',
    'Zona 13', 'Zona 14', 'Zona 15', 'Zona 16', 'Zona 17', 'Zona 18',
    'Zona 19', 'Zona 21', 'Zona 24', 'Zona 25'
];

// Coordenadas de zonas para rutas
export const ZONE_COORDINATES = {
    'Zona 1': { lat: 14.6392, lng: -90.5069 },
    'Zona 2': { lat: 14.6426, lng: -90.5153 },
    'Zona 3': { lat: 14.6520, lng: -90.5155 },
    'Zona 4': { lat: 14.6280, lng: -90.4990 },
    'Zona 5': { lat: 14.6173, lng: -90.5234 },
    'Zona 6': { lat: 14.6440, lng: -90.5350 },
    'Zona 7': { lat: 14.6219, lng: -90.5509 },
    'Zona 8': { lat: 14.6520, lng: -90.5325 },
    'Zona 9': { lat: 14.5985, lng: -90.5188 },
    'Zona 10': { lat: 14.5970, lng: -90.5120 },
    'Zona 11': { lat: 14.5885, lng: -90.5595 },
    'Zona 12': { lat: 14.5780, lng: -90.5390 },
    'Zona 13': { lat: 14.6135, lng: -90.5583 },
    'Zona 14': { lat: 14.6010, lng: -90.4985 },
    'Zona 15': { lat: 14.6165, lng: -90.4880 },
    'Zona 16': { lat: 14.6252, lng: -90.4705 },
    'Zona 17': { lat: 14.6410, lng: -90.4880 },
    'Zona 18': { lat: 14.6750, lng: -90.5510 },
    'Zona 19': { lat: 14.6625, lng: -90.5755 }
};

// Períodos de tiempo para estadísticas
export const TIME_PERIODS = {
    'daily': { label: 'Últimas 24 horas', hours: 24 },
    'weekly': { label: 'Últimos 7 días', hours: 168 },
    'monthly': { label: 'Últimos 30 días', hours: 720 },
    'yearly': { label: 'Último año', hours: 8760 }
};

// Modificadores de seguridad por horario
export const TIME_OF_DAY_MODIFIERS = {
    'morning': { label: 'Mañana (6 AM - 12 PM)', modifier: 1.1 },
    'afternoon': { label: 'Tarde (12 PM - 6 PM)', modifier: 1.0 },
    'evening': { label: 'Noche (6 PM - 10 PM)', modifier: 0.85 },
    'night': { label: 'Madrugada (10 PM - 6 AM)', modifier: 0.7 }
};

// Velocidades promedio por medio de transporte (km/h)
export const TRANSPORT_SPEEDS = {
    'driving': 30,
    'walking': 5,
    'bicycling': 15,
    'transit': 20
};

// Categorías de estafas
export const SCAM_CATEGORIES = [
    { id: 'venta-falsa', name: 'Venta Falsa', icon: '🛒', color: '#f59e0b' },
    { id: 'prestamos', name: 'Préstamos Fraudulentos', icon: '💰', color: '#ef4444' },
    { id: 'romance', name: 'Estafa Romántica', icon: '💔', color: '#ec4899' },
    { id: 'extorsion', name: 'Extorsión', icon: '☎️', color: '#dc2626' },
    { id: 'phishing', name: 'Phishing', icon: '🎣', color: '#8b5cf6' }
];

// Categorías de posts del foro
export const FORUM_CATEGORIES = [
    { id: 'experiencia', name: 'Experiencia Personal', icon: '📝', color: '#3b82f6' },
    { id: 'alerta', name: 'Alerta Urgente', icon: '🚨', color: '#dc2626' },
    { id: 'pregunta', name: 'Pregunta', icon: '❓', color: '#f59e0b' },
    { id: 'consejo', name: 'Consejo de Seguridad', icon: '💡', color: '#10b981' },
    { id: 'denuncia', name: 'Denuncia', icon: '⚠️', color: '#ef4444' }
];

// Configuración del mapa
export const MAP_CONFIG = {
    center: [14.6349, -90.5069],
    zoom: 12,
    tileLayer: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors'
};

// Configuración de proximidad para alertas
export const PROXIMITY_CONFIG = {
    radius: 0.5, // km
    checkInterval: 10000 // ms (10 segundos)
};

// Storage keys
export const STORAGE_KEYS = {
    alerts: 'innacri_alerts',
    tutorialSeen: 'innacri_tutorial_seen',
    forumPosts: 'innacri_forum_posts',
    scammers: 'innacri_scammers',
    alertBulletin: 'innacri_alert_bulletin'
};

// Status de alertas
export const ALERT_STATUS = {
    pending: 'pending',
    approved: 'approved',
    rejected: 'rejected'
};

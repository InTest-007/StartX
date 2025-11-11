// ============================================
// INNACRI - Sistema de Alertas Ciudadanas
// utils.js - Funciones auxiliares
// ============================================

// Calcular distancia entre dos coordenadas (Haversine formula)
export function calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // Radio de la Tierra en km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

// Formatear tiempo relativo (5min, 2h, 3d)
export function getFormattedTime(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 60) {
        return minutes + 'min';
    } else if (hours < 24) {
        return hours + 'h';
    } else {
        return days + 'd';
    }
}

// Guardar datos en localStorage
export function saveToStorage(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (e) {
        console.error('Error saving to localStorage:', e);
        return false;
    }
}

// Cargar datos de localStorage
export function loadFromStorage(key) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : null;
    } catch (e) {
        console.error('Error loading from localStorage:', e);
        return null;
    }
}

// Limpiar localStorage
export function clearStorage(key) {
    try {
        localStorage.removeItem(key);
        return true;
    } catch (e) {
        console.error('Error clearing localStorage:', e);
        return false;
    }
}

// Generar ID único
export function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Ofuscar información sensible
export function obfuscatePhone(phone) {
    if (!phone || phone.length < 4) return '****';
    const lastTwo = phone.slice(-2);
    const prefix = phone.slice(0, 4);
    return `${prefix} **** **${lastTwo}`;
}

export function obfuscateName(name) {
    if (!name || name.length < 2) return '****';
    const parts = name.split(' ');
    return parts.map(part => {
        if (part.length <= 2) return part;
        return part[0] + '*'.repeat(part.length - 1);
    }).join(' ');
}

export function obfuscateEmail(email) {
    if (!email || !email.includes('@')) return '****@****.com';
    const [user, domain] = email.split('@');
    const obfuscatedUser = user[0] + '*'.repeat(Math.min(user.length - 1, 4));
    const domainParts = domain.split('.');
    const obfuscatedDomain = domainParts[0][0] + '*'.repeat(Math.min(domainParts[0].length - 1, 3)) + '.' + domainParts[domainParts.length - 1];
    return `${obfuscatedUser}@${obfuscatedDomain}`;
}

// Escapar HTML para prevenir XSS
export function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Truncar texto
export function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substr(0, maxLength) + '...';
}

// Formatear fecha completa
export function formatDate(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleDateString('es-GT', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Formatear fecha corta
export function formatShortDate(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleDateString('es-GT', {
        month: 'short',
        day: 'numeric'
    });
}

// Validar email
export function isValidEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

// Validar teléfono guatemalteco
export function isValidGuatemalaPhone(phone) {
    // Formato: +502 XXXX-XXXX o XXXX-XXXX
    const re = /^(\+502\s?)?[0-9]{4}-?[0-9]{4}$/;
    return re.test(phone);
}

// Limpiar teléfono (solo números)
export function cleanPhone(phone) {
    return phone.replace(/[^0-9]/g, '');
}

// Animar contador
export function animateCounter(element, target, duration = 1000) {
    const start = parseInt(element.textContent) || 0;
    const increment = (target - start) / (duration / 16);
    let current = start;
    
    const timer = setInterval(() => {
        current += increment;
        if ((increment > 0 && current >= target) || (increment < 0 && current <= target)) {
            element.textContent = target;
            clearInterval(timer);
        } else {
            element.textContent = Math.round(current);
        }
    }, 16);
}

// Debounce function
export function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Copiar al portapapeles
export async function copyToClipboard(text) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch (err) {
        console.error('Error copying to clipboard:', err);
        return false;
    }
}

// Compartir usando Web Share API
export async function shareContent(title, text, url = '') {
    if (navigator.share) {
        try {
            await navigator.share({ title, text, url });
            return true;
        } catch (err) {
            if (err.name !== 'AbortError') {
                console.error('Error sharing:', err);
            }
            return false;
        }
    } else {
        // Fallback: copiar al portapapeles
        const fullText = `${title}\n\n${text}${url ? '\n\n' + url : ''}`;
        return await copyToClipboard(fullText);
    }
}

// Obtener color según severidad
export function getSeverityColor(severity) {
    const colors = {
        1: '#10b981',
        2: '#f59e0b',
        3: '#ef4444',
        4: '#dc2626',
        5: '#991b1b'
    };
    return colors[severity] || '#6b7280';
}

// Obtener nombre de severidad
export function getSeverityName(severity) {
    const names = {
        1: 'Bajo',
        2: 'Moderado',
        3: 'Alto',
        4: 'Crítico',
        5: 'Emergencia'
    };
    return names[severity] || 'Desconocido';
}

// Detectar si es móvil
export function isMobile() {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
}

// Crear elemento HTML desde string
export function createElementFromHTML(htmlString) {
    const div = document.createElement('div');
    div.innerHTML = htmlString.trim();
    return div.firstChild;
}

// Scroll suave a elemento
export function scrollToElement(element, offset = 0) {
    const elementPosition = element.getBoundingClientRect().top + window.pageYOffset;
    const offsetPosition = elementPosition - offset;
    
    window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
    });
}

// Convertir imagen a base64
export function imageToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
    });
}

// Validar archivo de imagen
export function isValidImageFile(file) {
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    const maxSize = 5 * 1024 * 1024; // 5MB
    
    if (!validTypes.includes(file.type)) {
        return { valid: false, error: 'Tipo de archivo no válido. Use JPG, PNG, GIF o WebP.' };
    }
    
    if (file.size > maxSize) {
        return { valid: false, error: 'El archivo es muy grande. Máximo 5MB.' };
    }
    
    return { valid: true };
}

// Calcular porcentaje
export function calculatePercentage(value, total) {
    if (total === 0) return 0;
    return ((value / total) * 100).toFixed(1);
}

// Ordenar array de objetos
export function sortByProperty(array, property, descending = false) {
    return array.sort((a, b) => {
        const valA = a[property];
        const valB = b[property];
        
        if (valA < valB) return descending ? 1 : -1;
        if (valA > valB) return descending ? -1 : 1;
        return 0;
    });
}

// Agrupar array por propiedad
export function groupBy(array, property) {
    return array.reduce((acc, obj) => {
        const key = obj[property];
        if (!acc[key]) {
            acc[key] = [];
        }
        acc[key].push(obj);
        return acc;
    }, {});
}

// Remover duplicados de array
export function uniqueBy(array, property) {
    const seen = new Set();
    return array.filter(item => {
        const value = item[property];
        if (seen.has(value)) {
            return false;
        }
        seen.add(value);
        return true;
    });
}

// Obtener hora del día actual
export function getCurrentTimeOfDay() {
    const hour = new Date().getHours();
    
    if (hour >= 6 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 18) return 'afternoon';
    if (hour >= 18 && hour < 22) return 'evening';
    return 'night';
}

// Generar color aleatorio para avatar
export function generateAvatarColor(seed) {
    const colors = [
        '#dc2626', '#ea580c', '#d97706', '#ca8a04', '#65a30d',
        '#16a34a', '#059669', '#0891b2', '#0284c7', '#2563eb',
        '#4f46e5', '#7c3aed', '#9333ea', '#c026d3', '#db2777'
    ];
    
    // Usar el seed para obtener un color consistente
    const index = seed.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) % colors.length;
    return colors[index];
}

// Extraer iniciales de nombre
export function getInitials(name) {
    if (!name) return '??';
    const parts = name.trim().split(' ');
    if (parts.length === 1) {
        return parts[0].substring(0, 2).toUpperCase();
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

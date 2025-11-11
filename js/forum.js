// ============================================
// INNACRI - Sistema de Alertas Ciudadanas  
// forum.js - Foro comunitario
// ============================================

import { FORUM_CATEGORIES, ZONAS, STORAGE_KEYS } from './config.js';
import { generateId, getFormattedTime, escapeHtml, saveToStorage, loadFromStorage, getInitials, generateAvatarColor } from './utils.js';

let forumPosts = [];
let currentSearchZone = '';

// ============================================
// INICIALIZACIÓN DEL FORO
// ============================================
export function initForum() {
    loadForumPosts();
    renderForum();
    setupForumEventListeners();
}

// ============================================
// CARGAR POSTS DEL FORO
// ============================================
function loadForumPosts() {
    const stored = loadFromStorage(STORAGE_KEYS.forumPosts);
    if (stored && stored.length > 0) {
        forumPosts = stored;
    } else {
        generateSamplePosts();
    }
}

function saveForumPosts() {
    saveToStorage(STORAGE_KEYS.forumPosts, forumPosts);
}

// ============================================
// GENERAR POSTS DE EJEMPLO
// ============================================
function generateSamplePosts() {
    const sampleTexts = [
        { text: 'Ayer en la noche intentaron asaltar a una persona en el parque. Afortunadamente llegó la policía a tiempo. Tengan cuidado por esa zona.', category: 'alerta', zona: 'Zona 1' },
        { text: '¿Alguien sabe si la Zona 10 es segura para caminar de noche? Tengo que ir al banco mañana temprano.', category: 'pregunta', zona: 'Zona 10' },
        { text: 'Recomiendo siempre caminar en grupo y mantener el celular guardado. Yo evito usar el teléfono en la calle.', category: 'consejo', zona: 'Zona 4' },
        { text: 'Me robaron el celular en el bus de la 6ta avenida. Cuidado con ese recorrido, hay mucha delincuencia.', category: 'experiencia', zona: 'Zona 1' },
        { text: 'Reporto actividad sospechosa cerca del centro comercial. Dos personas en moto siguiendo a gente.', category: 'denuncia', zona: 'Zona 9' }
    ];

    const usernames = ['María G.', 'Juan P.', 'Ana L.', 'Carlos M.', 'Sofia R.', 'Diego T.', 'Laura V.'];

    forumPosts = sampleTexts.map((sample, index) => ({
        id: generateId(),
        author: usernames[index % usernames.length],
        content: sample.text,
        category: sample.category,
        zona: sample.zona,
        timestamp: Date.now() - (index * 3600000),
        likes: Math.floor(Math.random() * 50),
        comments: [],
        pinned: index === 0,
        reported: false,
        status: 'approved'
    }));

    saveForumPosts();
}

// ============================================
// RENDERIZAR FORO
// ============================================
function renderForum() {
    const forumContainer = document.getElementById('forumView');
    if (!forumContainer) return;

    // Filtrar posts
    let filteredPosts = forumPosts.filter(post => post.status === 'approved');
    if (currentSearchZone) {
        filteredPosts = filteredPosts.filter(post => post.zona === currentSearchZone);
    }

    // Separar pinned y normales
    const pinnedPosts = filteredPosts.filter(post => post.pinned);
    const normalPosts = filteredPosts.filter(post => !post.pinned);

    const forumHTML = `
        <div class="forum-header">
            <h2 style="font-size: 1.5rem; font-weight: bold; margin: 0;">💬 Foro Comunitario</h2>
            <div class="forum-search">
                <select id="zoneSearchSelect" style="flex: 1; padding: 0.75rem; border: 2px solid #e5e7eb; border-radius: 8px; font-size: 1rem;">
                    <option value="">Todas las zonas</option>
                    ${ZONAS.map(zona => `<option value="${zona}" ${currentSearchZone === zona ? 'selected' : ''}>${zona}</option>`).join('')}
                </select>
                <button id="newPostBtn" style="padding: 0.75rem 1.5rem; background: #dc2626; color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer;">
                    ➕ Nuevo Post
                </button>
            </div>
        </div>

        ${pinnedPosts.length > 0 ? `
        <div style="margin-bottom: 1.5rem;">
            <h3 style="font-size: 1.125rem; font-weight: bold; margin-bottom: 1rem; color: #1f2937;">📌 Posts Destacados</h3>
            ${pinnedPosts.map(post => renderPostCard(post)).join('')}
        </div>
        ` : ''}

        <div>
            <h3 style="font-size: 1.125rem; font-weight: bold; margin-bottom: 1rem; color: #1f2937;">📝 Posts Recientes</h3>
            ${normalPosts.length > 0 ? normalPosts.map(post => renderPostCard(post)).join('') : '<p style="color: #6b7280; text-align: center; padding: 2rem;">No hay posts disponibles</p>'}
        </div>
    `;

    forumContainer.innerHTML = forumHTML;
}

function renderPostCard(post) {
    const category = FORUM_CATEGORIES.find(cat => cat.id === post.category) || FORUM_CATEGORIES[0];
    const initials = getInitials(post.author);
    const avatarColor = generateAvatarColor(post.author);

    return `
        <div class="post-card ${post.pinned ? 'pinned' : ''}" data-post-id="${post.id}">
            ${post.pinned ? '<div style="background: #fef3c7; padding: 0.5rem 1rem; border-radius: 8px 8px 0 0; margin: -1.5rem -1.5rem 1rem -1.5rem; font-size: 0.875rem; font-weight: 600; color: #92400e;">📌 Post Destacado</div>' : ''}
            
            <div class="post-header">
                <div class="post-author">
                    <div class="post-avatar" style="background: ${avatarColor};">${initials}</div>
                    <div class="post-info">
                        <div class="post-username">${escapeHtml(post.author)}</div>
                        <div class="post-time">Hace ${getFormattedTime(post.timestamp)}</div>
                    </div>
                </div>
            </div>

            <div class="post-content">${escapeHtml(post.content)}</div>

            <div class="post-tags">
                <span class="post-tag" style="background: ${category.color}20; color: ${category.color};">${category.icon} ${category.name}</span>
                <span class="post-tag">📍 ${post.zona}</span>
            </div>

            <div class="post-actions">
                <button class="post-action-btn like-btn ${post.userLiked ? 'liked' : ''}" data-post-id="${post.id}">
                    👍 ${post.likes} Me gusta
                </button>
                <button class="post-action-btn comment-btn" data-post-id="${post.id}">
                    💬 ${post.comments.length} Comentarios
                </button>
                <button class="post-action-btn report-btn" data-post-id="${post.id}">
                    ⚠️ Reportar
                </button>
            </div>

            <div class="post-comments" id="comments-${post.id}" style="display: none;">
                ${post.comments.map(comment => `
                    <div class="comment">
                        <div class="comment-author">${escapeHtml(comment.author)}</div>
                        <div class="comment-text">${escapeHtml(comment.text)}</div>
                    </div>
                `).join('')}
                <div style="margin-top: 1rem;">
                    <input type="text" placeholder="Escribe un comentario..." id="comment-input-${post.id}" style="width: 100%; padding: 0.75rem; border: 2px solid #e5e7eb; border-radius: 8px;">
                    <button onclick="window.addComment('${post.id}')" style="margin-top: 0.5rem; padding: 0.5rem 1rem; background: #3b82f6; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 600;">
                        Comentar
                    </button>
                </div>
            </div>
        </div>
    `;
}

// ============================================
// EVENT LISTENERS
// ============================================
function setupForumEventListeners() {
    // Búsqueda por zona
    const zoneSearchSelect = document.getElementById('zoneSearchSelect');
    if (zoneSearchSelect) {
        zoneSearchSelect.addEventListener('change', function() {
            currentSearchZone = this.value;
            renderForum();
            setupForumEventListeners();
        });
    }

    // Nuevo post
    const newPostBtn = document.getElementById('newPostBtn');
    if (newPostBtn) {
        newPostBtn.addEventListener('click', showNewPostModal);
    }

    // Like buttons
    document.querySelectorAll('.like-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const postId = this.getAttribute('data-post-id');
            toggleLike(postId);
        });
    });

    // Comment buttons
    document.querySelectorAll('.comment-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const postId = this.getAttribute('data-post-id');
            toggleComments(postId);
        });
    });

    // Report buttons
    document.querySelectorAll('.report-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const postId = this.getAttribute('data-post-id');
            reportPost(postId);
        });
    });
}

// ============================================
// ACCIONES DE POSTS
// ============================================
function toggleLike(postId) {
    const post = forumPosts.find(p => p.id === postId);
    if (!post) return;

    if (post.userLiked) {
        post.likes--;
        post.userLiked = false;
    } else {
        post.likes++;
        post.userLiked = true;
    }

    saveForumPosts();
    renderForum();
    setupForumEventListeners();
}

function toggleComments(postId) {
    const commentsDiv = document.getElementById(`comments-${postId}`);
    if (commentsDiv) {
        commentsDiv.style.display = commentsDiv.style.display === 'none' ? 'block' : 'none';
    }
}

window.addComment = function(postId) {
    const input = document.getElementById(`comment-input-${postId}`);
    if (!input || !input.value.trim()) return;

    const post = forumPosts.find(p => p.id === postId);
    if (!post) return;

    post.comments.push({
        id: generateId(),
        author: 'Usuario Actual',
        text: input.value.trim(),
        timestamp: Date.now()
    });

    saveForumPosts();
    renderForum();
    setupForumEventListeners();
    toggleComments(postId);
};

function reportPost(postId) {
    if (confirm('¿Estás seguro de reportar este post como inapropiado? Será revisado por un administrador.')) {
        const post = forumPosts.find(p => p.id === postId);
        if (post) {
            post.reported = true;
            saveForumPosts();
            alert('✅ Post reportado. Será revisado por el equipo de moderación.');
        }
    }
}

// ============================================
// MODAL NUEVO POST
// ============================================
function showNewPostModal() {
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 600px;">
            <div class="modal-header">
                <h3>Crear Nuevo Post</h3>
                <button class="close-btn" onclick="this.closest('.modal').remove()">×</button>
            </div>
            <div class="modal-body">
                <div class="form-group">
                    <label>Categoría *</label>
                    <select id="newPostCategory" required style="width: 100%; padding: 0.75rem; border: 2px solid #e5e7eb; border-radius: 8px;">
                        ${FORUM_CATEGORIES.map(cat => `<option value="${cat.id}">${cat.icon} ${cat.name}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Zona *</label>
                    <select id="newPostZona" required style="width: 100%; padding: 0.75rem; border: 2px solid #e5e7eb; border-radius: 8px;">
                        ${ZONAS.map(zona => `<option value="${zona}">${zona}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Contenido *</label>
                    <textarea id="newPostContent" rows="5" required placeholder="Comparte tu experiencia, pregunta o consejo..." style="width: 100%; padding: 0.75rem; border: 2px solid #e5e7eb; border-radius: 8px; font-size: 1rem; resize: vertical;"></textarea>
                </div>
                <button onclick="window.submitNewPost()" class="submit-btn">Publicar</button>
            </div>
        </div>
    `;
    document.body.appendChild(modal);

    modal.addEventListener('click', function(e) {
        if (e.target === modal) modal.remove();
    });
}

window.submitNewPost = function() {
    const category = document.getElementById('newPostCategory').value;
    const zona = document.getElementById('newPostZona').value;
    const content = document.getElementById('newPostContent').value.trim();

    if (!content) {
        alert('Por favor escribe el contenido del post');
        return;
    }

    const newPost = {
        id: generateId(),
        author: 'Tú',
        content: content,
        category: category,
        zona: zona,
        timestamp: Date.now(),
        likes: 0,
        comments: [],
        pinned: false,
        reported: false,
        status: 'approved'
    };

    forumPosts.unshift(newPost);
    saveForumPosts();
    
    document.querySelector('.modal').remove();
    renderForum();
    setupForumEventListeners();
    alert('✅ Post publicado exitosamente!');
};

// ============================================
// OBTENER POSTS (para admin)
// ============================================
export function getForumPosts() {
    return forumPosts;
}

export function updateForumPost(postId, updates) {
    const post = forumPosts.find(p => p.id === postId);
    if (post) {
        Object.assign(post, updates);
        saveForumPosts();
        renderForum();
        setupForumEventListeners();
    }
}

export function deleteForumPost(postId) {
    forumPosts = forumPosts.filter(p => p.id !== postId);
    saveForumPosts();
    renderForum();
    setupForumEventListeners();
}

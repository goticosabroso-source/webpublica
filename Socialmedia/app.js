// --- Constants & Global API ---
const API_BASE = '/api';
const CURRENT_USER_KEY = 'socialflow_session';
const DEFAULT_AVATAR = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23a1a1aa'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E";

let currentUser = JSON.parse(localStorage.getItem(CURRENT_USER_KEY)) || null;

function getAvatar(url) {
    return url || DEFAULT_AVATAR;
}

// --- Auth Functions ---
async function checkAuth() {
    const authScreen = document.getElementById('auth-screen');
    const appContent = document.getElementById('app-content');
    
    if (currentUser) {
        authScreen.classList.add('hidden');
        appContent.classList.remove('hidden');
        updateUI();
        await loadPosts();
    } else {
        authScreen.classList.remove('hidden');
        appContent.classList.add('hidden');
    }
}

async function login(email, password) {
    try {
        const res = await fetch(`${API_BASE}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Login failed');
        
        currentUser = data;
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
        checkAuth();
    } catch (err) { alert("Error de login: " + err.message); }
}

async function register(name, email, password, avatar = null) {
    try {
        console.log("Registering:", name, email);
        const res = await fetch(`${API_BASE}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password, avatar })
        });
        
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Server error');
        
        currentUser = data;
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
        checkAuth();
    } catch (err) { 
        console.error("Registration UI Error:", err);
        alert("Error de registro: " + err.message); 
    }
}

function logout() {
    currentUser = null;
    localStorage.removeItem(CURRENT_USER_KEY);
    checkAuth();
}

// --- UI Updates ---
function updateUI() {
    if (!currentUser) return;
    const color = currentUser.frameColor || '#6366f1';
    
    // Header
    const navAvatar = document.getElementById('nav-avatar');
    navAvatar.src = getAvatar(currentUser.avatar);
    navAvatar.style.borderColor = color;
    document.getElementById('nav-name').textContent = currentUser.name;
    
    // Sidebar
    const cardAvatar = document.getElementById('card-avatar');
    cardAvatar.src = getAvatar(currentUser.avatar);
    cardAvatar.style.borderColor = color;
    document.getElementById('card-name').textContent = currentUser.name;
    document.getElementById('card-handle').textContent = currentUser.handle;
    document.getElementById('card-bio').textContent = currentUser.bio || "No bio yet.";
    
    // Stats
    document.getElementById('follower-count').textContent = currentUser.followers ? currentUser.followers.length : 0;
    document.getElementById('following-count').textContent = currentUser.following ? currentUser.following.length : 0;
    
    // Feed Creator
    document.getElementById('post-creator-avatar').src = getAvatar(currentUser.avatar);

    // Suggestions
    renderSuggestions();
}

async function renderSuggestions() {
    const res = await fetch(`${API_BASE}/users/suggest`);
    const users = await res.json();
    const container = document.getElementById('suggestions-container');
    container.innerHTML = '';
    
    users.filter(u => u.id != currentUser.id).forEach(user => {
        const item = document.createElement('div');
        item.className = 'suggestion-item';
        item.innerHTML = `
            <img src="${getAvatar(user.avatar)}" alt="${user.name}" class="avatar-mid">
            <div class="info">
                <strong>${user.name}</strong>
                <span>${user.handle}</span>
            </div>
            <button class="btn-outline">Follow</button>
        `;
        container.appendChild(item);
    });
}

// --- Post Logic ---
async function loadPosts() {
    const res = await fetch(`${API_BASE}/posts`);
    const posts = await res.json();
    renderPosts(posts);
}

function renderPosts(posts) {
    const container = document.getElementById('posts-container');
    container.innerHTML = '';
    
    posts.forEach(post => {
        const isLiked = post.likedBy?.includes(currentUser.id);
        const postEl = document.createElement('article');
        postEl.className = 'post card';
        postEl.innerHTML = `
            <div class="post-header">
                <img src="${getAvatar(post.userAvatar)}" alt="${post.userName}" class="avatar-mid">
                <div class="post-user-info">
                    <strong>${post.userName}</strong>
                    <span class="post-time">${post.time}</span>
                </div>
            </div>
            <div class="post-content">
                <p>${post.content}</p>
            </div>
            ${post.image ? `<img src="${post.image}" alt="Post image" class="post-image">` : ''}
            <div class="post-actions">
                <button class="action-btn ${isLiked ? 'liked' : ''}" onclick="toggleLike(${post.id})">
                    ${isLiked ? '❤️' : '🤍'} ${post.likes}
                </button>
                <button class="action-btn" onclick="addComment(${post.id})">💬 0</button>
            </div>
        `;
        container.appendChild(postEl);
    });
}

// --- Post Image Handling ---
let postImageBase64 = null;
const postImgInput = document.getElementById('post-img-input');
const postImgPreview = document.getElementById('post-image-preview');
const postPreviewImg = document.getElementById('post-preview-img');
const btnRemovePostImg = document.getElementById('btn-remove-post-img');

postImgInput.addEventListener('change', (e) => {
    if (e.target.files.length) {
        const reader = new FileReader();
        reader.onload = (reabEvt) => {
            postImageBase64 = reabEvt.target.result;
            postPreviewImg.src = postImageBase64;
            postImgPreview.classList.remove('hidden');
        };
        reader.readAsDataURL(e.target.files[0]);
    }
});

btnRemovePostImg.addEventListener('click', () => {
    postImageBase64 = null;
    postImgPreview.classList.add('hidden');
    postImgInput.value = '';
});

async function createPost() {
    const input = document.getElementById('post-input');
    const content = input.value.trim();
    if (!content && !postImageBase64) return;

    const res = await fetch(`${API_BASE}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            userId: currentUser.id,
            userName: currentUser.name,
            userAvatar: currentUser.avatar,
            content: content,
            image: postImageBase64
        })
    });

    if (res.ok) {
        input.value = '';
        postImageBase64 = null;
        postImgPreview.classList.add('hidden');
        await loadPosts();
    }
}

window.toggleLike = async function(postId) {
    if (!currentUser) return;
    await fetch(`${API_BASE}/posts/${postId}/like`, { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
    });
    await loadPosts();
};

window.addComment = function(postId) {
    alert("Comments loading from DB coming soon!");
};

// --- Profile Editing (Updated) ---
const editModal = document.getElementById('edit-modal');
const editName = document.getElementById('edit-name');
const editBio = document.getElementById('edit-bio');
const editAvatarInput = document.getElementById('edit-avatar-input');
const editAvatarPreview = document.getElementById('edit-avatar-preview');
const editFrameColor = document.getElementById('edit-frame-color');
const editDropZone = document.getElementById('edit-avatar-drop-zone');
let editedAvatarBase64 = null;

editDropZone.addEventListener('click', () => editAvatarInput.click());
editAvatarInput.addEventListener('change', (e) => {
    if (e.target.files.length) {
        const reader = new FileReader();
        reader.onload = (reabEvt) => {
            editedAvatarBase64 = reabEvt.target.result;
            editAvatarPreview.src = editedAvatarBase64;
        };
        reader.readAsDataURL(e.target.files[0]);
    }
});

function openEditProfile() {
    editName.value = currentUser.name;
    editBio.value = currentUser.bio || '';
    editAvatarPreview.src = getAvatar(currentUser.avatar);
    editFrameColor.value = currentUser.frameColor || '#6366f1';
    editedAvatarBase64 = currentUser.avatar;
    editModal.classList.remove('hidden');
}

async function saveProfile() {
    const updates = {
        name: editName.value,
        bio: editBio.value,
        avatar: editedAvatarBase64,
        frameColor: editFrameColor.value
    };

    const res = await fetch(`${API_BASE}/users/${currentUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
    });

    if (res.ok) {
        currentUser = { ...currentUser, ...updates };
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
        editModal.classList.add('hidden');
        updateUI();
        await loadPosts();
    }
}

// --- Event Listeners ---
document.getElementById('btn-login').addEventListener('click', () => {
    const e = document.getElementById('login-email').value.trim();
    const p = document.getElementById('login-password').value.trim();
    if (!e || !p) return alert("Please fill in all fields");
    console.log("Attempting login for:", e);
    login(e, p);
});

// --- Avatar Dropzone Handling ---
const dropZone = document.getElementById('avatar-drop-zone');
const avatarInput = document.getElementById('reg-avatar-input');
const avatarPreview = document.getElementById('avatar-preview-img');
const dropPrompt = dropZone.querySelector('.drop-zone-prompt');
let selectedAvatarBase64 = null;

dropZone.addEventListener('click', () => avatarInput.click());

['dragover', 'dragleave', 'drop'].forEach(evt => {
    dropZone.addEventListener(evt, e => {
        e.preventDefault();
        e.stopPropagation();
    });
});

dropZone.addEventListener('dragover', () => dropZone.classList.add('over'));
['dragleave', 'drop'].forEach(evt => dropZone.addEventListener(evt, () => dropZone.classList.remove('over')));

dropZone.addEventListener('drop', (e) => {
    const files = e.dataTransfer.files;
    if (files.length) handleAvatarFile(files[0]);
});

avatarInput.addEventListener('change', (e) => {
    if (e.target.files.length) handleAvatarFile(e.target.files[0]);
});

function handleAvatarFile(file) {
    if (!file.type.startsWith('image/')) return alert("Please select an image file");
    
    const reader = new FileReader();
    reader.onload = (e) => {
        selectedAvatarBase64 = e.target.result;
        avatarPreview.src = selectedAvatarBase64;
        avatarPreview.classList.remove('hidden');
        dropPrompt.classList.add('hidden');
    };
    reader.readAsDataURL(file);
}

document.getElementById('btn-register').addEventListener('click', () => {
    const n = document.getElementById('reg-name').value.trim();
    const e = document.getElementById('reg-email').value.trim();
    const p = document.getElementById('reg-password').value.trim();
    if (!n || !e || !p) return alert("Please fill in all fields");
    register(n, e, p, selectedAvatarBase64);
});

document.getElementById('go-to-register').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('login-form').classList.add('hidden');
    document.getElementById('register-form').classList.remove('hidden');
});

document.getElementById('go-to-login').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('register-form').classList.add('hidden');
    document.getElementById('login-form').classList.remove('hidden');
});

document.getElementById('btn-publish').addEventListener('click', createPost);
document.getElementById('btn-logout').addEventListener('click', logout);
document.getElementById('btn-edit-profile').addEventListener('click', openEditProfile);
document.getElementById('btn-cancel-edit').addEventListener('click', () => editModal.classList.add('hidden'));
document.getElementById('btn-save-edit').addEventListener('click', saveProfile);

// --- Dropdown Management ---
const userMenuTrigger = document.getElementById('user-menu-trigger');
userMenuTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    userMenuTrigger.classList.toggle('show');
});

document.addEventListener('click', () => {
    userMenuTrigger.classList.remove('show');
});

// --- Init ---
checkAuth();

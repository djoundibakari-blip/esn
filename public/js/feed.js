if (!requireAuth()) throw 0;

const me = getUser();
let currentPostId = null;
let posts = [];

/* ── Init ────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  // Sidebar user info
  setAvatar(document.getElementById('sidebar-avatar'), me);
  document.getElementById('sidebar-name').textContent = me?.name || '';
  document.getElementById('sidebar-email').textContent = me?.email || '';
  // Right panel
  setAvatar(document.getElementById('right-avatar'), me);
  document.getElementById('right-name').textContent = me?.name || '';
  document.getElementById('right-email').textContent = me?.email || '';
  // Composer avatar
  setAvatar(document.getElementById('composer-avatar'), me);
  // Modal avatar
  setAvatar(document.getElementById('modal-avatar'), me, 'sm');

  loadFeed();
});

function setAvatar(el, user, size = 'normal') {
  if (!el) return;
  if (user?.avatar) {
    el.innerHTML = `<img src="${user.avatar}" alt="${user.name}" onerror="this.parentElement.textContent='${initials(user?.name)}'">`;
  } else {
    el.textContent = initials(user?.name);
  }
}

/* ── Feed ────────────────────────────────────────────── */
async function loadFeed() {
  try {
    posts = await api.get('/api/posts');
    renderFeed();
  } catch {
    document.getElementById('feed').innerHTML =
      '<div class="empty-feed"><span class="emoji">😕</span>Impossible de charger le fil.</div>';
  }
}

function renderFeed() {
  const feed = document.getElementById('feed');
  if (!posts.length) {
    feed.innerHTML = '<div class="empty-feed"><span class="emoji">💬</span>Soyez le premier à publier !</div>';
    return;
  }
  feed.innerHTML = posts.map(renderPost).join('');
}

function renderPost(post) {
  const isOwn = post.user?.id === me?.id;
  const name = post.user?.name || 'Utilisateur anonyme';
  const avatarHtml = renderAvatar(post.user);

  return `
  <article class="post-card" id="post-${post.id}">
    ${avatarHtml}
    <div class="post-body">
      <div class="post-header">
        <span class="post-author">${escHtml(name)}</span>
        <span class="post-handle">${post.user ? '@' + toHandle(post.user.name) : ''}</span>
        <span class="post-time">${timeAgo(post.created_at)}</span>
      </div>
      <div class="post-content">${escHtml(post.content)}</div>
      ${post.image_url ? `<img class="post-image" src="${post.image_url}" alt="Image du post" loading="lazy">` : ''}
      <div class="post-actions">
        <button class="action-btn comment" onclick="openComments(${post.id})">
          <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          <span class="action-count">${post.comments_count || 0}</span>
        </button>

        <button class="action-btn like ${post.liked ? 'liked' : ''}" id="like-${post.id}" onclick="toggleLike(${post.id})">
          <svg width="18" height="18" fill="${post.liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/>
          </svg>
          <span class="action-count" id="likes-count-${post.id}">${post.likes_count || 0}</span>
        </button>

        <span class="post-spacer"></span>

        ${isOwn ? `
        <button class="action-btn delete" onclick="deletePost(${post.id})">
          <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
            <path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
          </svg>
        </button>` : ''}
      </div>
    </div>
  </article>`;
}

/* ── Composer ────────────────────────────────────────── */
let selectedImage = null;

function onComposerInput() {
  const text = document.getElementById('post-text').value;
  const len = text.length;
  const countEl = document.getElementById('char-count');
  countEl.textContent = `${len} / 500`;
  countEl.className = 'char-count' + (len > 450 ? ' warning' : '') + (len > 490 ? ' danger' : '');
  document.getElementById('btn-post').disabled = len === 0 && !selectedImage;
}

function previewImage(event) {
  const file = event.target.files[0];
  if (!file) return;
  selectedImage = file;
  const reader = new FileReader();
  reader.onload = e => {
    document.getElementById('img-preview').src = e.target.result;
    document.getElementById('img-preview-wrap').classList.add('show');
  };
  reader.readAsDataURL(file);
  document.getElementById('btn-post').disabled = false;
}

function removeImage() {
  selectedImage = null;
  document.getElementById('img-preview-wrap').classList.remove('show');
  document.getElementById('post-image').value = '';
  const text = document.getElementById('post-text').value;
  document.getElementById('btn-post').disabled = text.length === 0;
}

function focusComposer() {
  document.getElementById('post-text').focus();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function submitPost() {
  const content = document.getElementById('post-text').value.trim();
  if (!content && !selectedImage) return;

  const btn = document.getElementById('btn-post');
  btn.disabled = true;
  btn.textContent = '...';

  try {
    let newPost;
    if (selectedImage) {
      const form = new FormData();
      form.append('content', content || ' ');
      form.append('image', selectedImage);
      newPost = await api.postForm('/api/posts', form);
    } else {
      newPost = await api.post('/api/posts', { content });
    }
    posts.unshift(newPost);
    renderFeed();
    document.getElementById('post-text').value = '';
    removeImage();
    onComposerInput();
    showToast('Publication créée !', 'success');
  } catch {
    showToast('Erreur lors de la publication.', 'error');
  } finally {
    btn.textContent = 'Publier';
    btn.disabled = false;
  }
}

/* ── Like ────────────────────────────────────────────── */
async function toggleLike(postId) {
  const post = posts.find(p => p.id === postId);
  if (!post) return;

  const btn = document.getElementById(`like-${postId}`);
  const countEl = document.getElementById(`likes-count-${postId}`);

  // Optimistic update
  const wasLiked = post.liked;
  post.liked = !wasLiked;
  post.likes_count += wasLiked ? -1 : 1;
  btn.classList.toggle('liked', post.liked);
  btn.querySelector('svg').setAttribute('fill', post.liked ? 'currentColor' : 'none');
  countEl.textContent = post.likes_count;

  try {
    const updated = wasLiked
      ? await api.del(`/api/posts/${postId}/like`)
      : await api.post(`/api/posts/${postId}/like`);
    post.liked = updated.liked;
    post.likes_count = updated.likes_count;
    btn.classList.toggle('liked', post.liked);
    btn.querySelector('svg').setAttribute('fill', post.liked ? 'currentColor' : 'none');
    countEl.textContent = post.likes_count;
  } catch {
    // Rollback
    post.liked = wasLiked;
    post.likes_count += wasLiked ? 1 : -1;
    btn.classList.toggle('liked', post.liked);
    btn.querySelector('svg').setAttribute('fill', post.liked ? 'currentColor' : 'none');
    countEl.textContent = post.likes_count;
    showToast('Erreur.', 'error');
  }
}

/* ── Delete post ─────────────────────────────────────── */
async function deletePost(postId) {
  if (!confirm('Supprimer cette publication ?')) return;
  try {
    await api.del(`/api/posts/${postId}`);
    posts = posts.filter(p => p.id !== postId);
    renderFeed();
    showToast('Publication supprimée.', 'success');
  } catch {
    showToast('Impossible de supprimer.', 'error');
  }
}

/* ── Comments modal ──────────────────────────────────── */
async function openComments(postId) {
  currentPostId = postId;
  const post = posts.find(p => p.id === postId);
  if (!post) return;

  document.getElementById('modal-post-content').innerHTML =
    `<strong>${escHtml(post.user?.name || 'Anonyme')}</strong> · ${timeAgo(post.created_at)}<br>${escHtml(post.content)}`;

  document.getElementById('comments-modal').classList.add('show');
  document.getElementById('modal-comments-list').innerHTML =
    '<div class="feed-loading"><div class="spinner"></div></div>';
  document.getElementById('comment-text').value = '';

  await loadComments(postId);
}

async function loadComments(postId) {
  try {
    const comments = await api.get(`/api/posts/${postId}/comments`);
    renderComments(comments);
  } catch {
    document.getElementById('modal-comments-list').innerHTML =
      '<div class="no-comments">Impossible de charger les commentaires.</div>';
  }
}

function renderComments(comments) {
  const list = document.getElementById('modal-comments-list');
  if (!comments.length) {
    list.innerHTML = '<div class="no-comments">Aucun commentaire. Soyez le premier !</div>';
    return;
  }
  list.innerHTML = comments.map(c => {
    const isOwn = c.user?.id === me?.id;
    return `
    <div class="comment-item" id="comment-${c.id}">
      ${renderAvatar(c.user, 'sm')}
      <div class="comment-body">
        <div class="comment-meta">
          <span class="comment-author">${escHtml(c.user?.name || 'Anonyme')}</span>
          <span class="comment-time">${timeAgo(c.created_at)}</span>
        </div>
        <div class="comment-text">${escHtml(c.content)}</div>
      </div>
      ${isOwn ? `<button class="comment-delete" onclick="deleteComment(${c.id})">✕</button>` : ''}
    </div>`;
  }).join('');
}

async function submitComment() {
  const content = document.getElementById('comment-text').value.trim();
  if (!content || !currentPostId) return;

  try {
    await api.post(`/api/posts/${currentPostId}/comments`, { content });
    document.getElementById('comment-text').value = '';
    // Update comment count
    const post = posts.find(p => p.id === currentPostId);
    if (post) post.comments_count = (post.comments_count || 0) + 1;
    await loadComments(currentPostId);
    renderFeed();
  } catch {
    showToast('Erreur lors de la publication.', 'error');
  }
}

async function deleteComment(commentId) {
  try {
    await api.del(`/api/comments/${commentId}`);
    const post = posts.find(p => p.id === currentPostId);
    if (post && post.comments_count > 0) post.comments_count--;
    await loadComments(currentPostId);
    renderFeed();
  } catch {
    showToast('Impossible de supprimer.', 'error');
  }
}

function onCommentKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    submitComment();
  }
}

function closeComments() {
  document.getElementById('comments-modal').classList.remove('show');
  currentPostId = null;
}
function closeModal(e) {
  if (e.target.id === 'comments-modal') closeComments();
}

/* ── Logout ──────────────────────────────────────────── */
function handleLogout() {
  localStorage.clear();
  location.href = 'index.html';
}

/* ── Utils ───────────────────────────────────────────── */
function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function toHandle(name) {
  return (name || '').toLowerCase().replace(/\s+/g, '_');
}
function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = el.scrollHeight + 'px';
}

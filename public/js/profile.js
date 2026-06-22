if (!requireAuth()) throw 0;

let me = getUser();

document.addEventListener('DOMContentLoaded', () => {
  renderProfile(me);
  loadProfilePosts();

  // Sidebar
  const sideAvatar = document.getElementById('sidebar-avatar');
  if (me?.avatar) sideAvatar.innerHTML = `<img src="${me.avatar}" alt="${me.name}">`;
  else sideAvatar.textContent = initials(me?.name);
  document.getElementById('sidebar-name').textContent = me?.name || '';
  document.getElementById('sidebar-email').textContent = me?.email || '';
});

function renderProfile(user) {
  const avatarEl = document.getElementById('profile-avatar');
  if (user?.avatar) {
    avatarEl.innerHTML = `<img src="${user.avatar}" alt="${user.name}" onerror="this.parentElement.textContent='${initials(user.name)}'">`;
  } else {
    avatarEl.textContent = initials(user?.name);
  }
  document.getElementById('profile-name').textContent = user?.name || '';
  document.getElementById('profile-email').textContent = user?.email || '';
  document.getElementById('profile-joined').textContent = user?.created_at
    ? `Membre depuis le ${new Date(user.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`
    : '';
}

async function loadProfilePosts() {
  try {
    const posts = await api.get('/api/posts');
    const myPosts = posts.filter(p => p.user?.id === me?.id);
    renderProfileFeed(myPosts);
  } catch {
    document.getElementById('profile-feed').innerHTML =
      '<div class="empty-feed">Impossible de charger les publications.</div>';
  }
}

function renderProfileFeed(posts) {
  const feed = document.getElementById('profile-feed');
  if (!posts.length) {
    feed.innerHTML = '<div class="empty-feed"><span class="emoji">📝</span>Aucune publication pour l\'instant.</div>';
    return;
  }
  feed.innerHTML = posts.map(post => `
    <article class="post-card" id="post-${post.id}">
      <div class="avatar">${initials(me?.name)}</div>
      <div class="post-body">
        <div class="post-header">
          <span class="post-author">${escHtml(post.user?.name || '')}</span>
          <span class="post-time">${timeAgo(post.created_at)}</span>
        </div>
        <div class="post-content">${escHtml(post.content)}</div>
        ${post.image_url ? `<img class="post-image" src="${post.image_url}" loading="lazy">` : ''}
        <div class="post-actions">
          <span class="action-btn">
            <svg width="16" height="16" fill="${post.liked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24" style="color:${post.liked ? '#e0245e' : 'var(--text-muted)'}">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78L12 21.23l8.84-8.84a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
            <span>${post.likes_count || 0}</span>
          </span>
          <span class="action-btn">
            <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            <span>${post.comments_count || 0}</span>
          </span>
          <span class="post-spacer"></span>
          <button class="action-btn delete" onclick="deletePost(${post.id})" style="color:var(--text-muted)">
            <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24">
              <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
              <path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
            </svg>
          </button>
        </div>
      </div>
    </article>
  `).join('');
}

/* ── Avatar upload ───────────────────────────────────── */
async function uploadAvatar(event) {
  const file = event.target.files[0];
  if (!file) return;
  const form = new FormData();
  form.append('avatar', file);
  try {
    const updated = await api.postForm(`/api/users/${me.id}/avatar`, form);
    me = updated;
    localStorage.setItem('user', JSON.stringify(me));
    renderProfile(me);
    showToast('Avatar mis à jour !', 'success');
  } catch {
    showToast('Erreur lors de la mise à jour.', 'error');
  }
}

/* ── Edit profile modal ──────────────────────────────── */
function openEditModal() {
  document.getElementById('edit-name').value = me?.name || '';
  document.getElementById('edit-email').value = me?.email || '';
  document.getElementById('edit-error').classList.remove('show');
  document.getElementById('edit-modal').classList.add('show');
}
function closeEditModal() { document.getElementById('edit-modal').classList.remove('show'); }
function closeEditIfOverlay(e) { if (e.target.id === 'edit-modal') closeEditModal(); }

async function saveProfile() {
  const name  = document.getElementById('edit-name').value.trim();
  const email = document.getElementById('edit-email').value.trim();
  const errEl = document.getElementById('edit-error');
  errEl.classList.remove('show');

  try {
    const updated = await api.put(`/api/users/${me.id}`, { name, email });
    me = updated;
    localStorage.setItem('user', JSON.stringify(me));
    renderProfile(me);
    document.getElementById('sidebar-name').textContent = me.name;
    document.getElementById('sidebar-email').textContent = me.email;
    closeEditModal();
    showToast('Profil mis à jour !', 'success');
  } catch (err) {
    errEl.textContent = err.data?.message || 'Erreur.';
    errEl.classList.add('show');
  }
}

/* ── Password modal ──────────────────────────────────── */
function openPasswordModal() {
  document.getElementById('pwd-current').value = '';
  document.getElementById('pwd-new').value = '';
  document.getElementById('pwd-error').classList.remove('show');
  document.getElementById('password-modal').classList.add('show');
}
function closePasswordModal() { document.getElementById('password-modal').classList.remove('show'); }
function closePwdIfOverlay(e) { if (e.target.id === 'password-modal') closePasswordModal(); }

async function savePassword() {
  const current = document.getElementById('pwd-current').value;
  const next    = document.getElementById('pwd-new').value;
  const errEl   = document.getElementById('pwd-error');
  if (next.length < 8) {
    errEl.textContent = 'Le nouveau mot de passe doit contenir au moins 8 caractères.';
    errEl.classList.add('show');
    return;
  }
  try {
    await api.put(`/api/users/${me.id}/password`, {
      current_password: current,
      new_password: next,
    });
    closePasswordModal();
    showToast('Mot de passe modifié !', 'success');
  } catch (err) {
    errEl.textContent = err.data?.message || 'Mot de passe actuel incorrect.';
    errEl.classList.add('show');
  }
}

/* ── Delete account ──────────────────────────────────── */
function openDeleteModal() { document.getElementById('delete-modal').classList.add('show'); }
function closeDeleteModal() { document.getElementById('delete-modal').classList.remove('show'); }
function closeDeleteIfOverlay(e) { if (e.target.id === 'delete-modal') closeDeleteModal(); }

async function deleteAccount(deleteContent) {
  try {
    await api.del(`/api/users/${me.id}`, { delete_content: deleteContent });
    localStorage.clear();
    location.href = 'index.html';
  } catch {
    showToast('Erreur lors de la suppression.', 'error');
  }
}

/* ── Delete post ─────────────────────────────────────── */
async function deletePost(postId) {
  if (!confirm('Supprimer cette publication ?')) return;
  try {
    await api.del(`/api/posts/${postId}`);
    document.getElementById(`post-${postId}`)?.remove();
    showToast('Publication supprimée.', 'success');
  } catch {
    showToast('Impossible de supprimer.', 'error');
  }
}

/* ── Logout ──────────────────────────────────────────── */
function handleLogout() {
  localStorage.clear();
  location.href = 'index.html';
}

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

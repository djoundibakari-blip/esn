const api = {
  _token() {
    return localStorage.getItem('token');
  },

  _headers(isJson = true) {
    const h = { Authorization: `Bearer ${this._token()}` };
    if (isJson) h['Content-Type'] = 'application/json';
    return h;
  },

  async _req(method, path, body = null, isFormData = false) {
    const opts = {
      method,
      headers: this._headers(!isFormData),
    };
    if (body) opts.body = isFormData ? body : JSON.stringify(body);
    const res = await fetch(API_URL + path, opts);
    if (res.status === 401 || res.status === 403) {
      // Keep 403 for auth errors but only 401 for session expiry
      if (res.status === 401) {
        localStorage.clear();
        location.href = 'index.html';
        return;
      }
    }
    const text = await res.text();
    const data = text ? JSON.parse(text) : {};
    if (!res.ok) throw { status: res.status, data };
    return data;
  },

  get:    (path)           => api._req('GET',    path),
  post:   (path, body)     => api._req('POST',   path, body),
  put:    (path, body)     => api._req('PUT',    path, body),
  del:    (path, body)     => api._req('DELETE', path, body),
  postForm: (path, form)   => api._req('POST',   path, form, true),
  putForm:  (path, form)   => api._req('PUT',    path, form, true),
};

/* ── Helpers ───────────────────────────────────────── */
function getUser() {
  try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
}

function requireAuth() {
  if (!localStorage.getItem('token')) {
    location.href = 'index.html';
    return false;
  }
  return true;
}

function initials(name) {
  if (!name) return '?';
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const diff = Date.now() - d.getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60)  return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60)  return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24)  return `${h}h`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}j`;
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function renderAvatar(user, size = 'normal') {
  const cls = size === 'sm' ? 'avatar-sm' : 'avatar';
  if (user?.avatar) {
    return `<div class="${cls}"><img src="${user.avatar}" alt="${user.name}" onerror="this.parentElement.innerHTML='${initials(user?.name)}'"></div>`;
  }
  return `<div class="${cls}">${initials(user?.name)}</div>`;
}

let toastTimer;
function showToast(msg, type = '') {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.className = `toast ${type}`;
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2800);
}

// Redirect if already logged in
if (localStorage.getItem('token')) {
  location.href = 'home.html';
}

function switchTab(tab) {
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
  document.getElementById('form-login').classList.toggle('hidden', tab !== 'login');
  document.getElementById('form-register').classList.toggle('hidden', tab !== 'register');
  hideError();
}

function showError(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg;
  el.classList.add('show');
}
function hideError() {
  document.getElementById('auth-error').classList.remove('show');
}

async function handleLogin(e) {
  e.preventDefault();
  hideError();
  const btn = document.getElementById('btn-login');
  btn.textContent = 'Connexion...';
  btn.disabled = true;

  try {
    const data = await fetch(API_URL + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: document.getElementById('login-email').value,
        password: document.getElementById('login-password').value,
      }),
    }).then(async r => {
      const json = await r.json();
      if (!r.ok) throw json;
      return json;
    });

    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    location.href = 'home.html';
  } catch (err) {
    showError(err.message || 'Email ou mot de passe incorrect.');
    btn.textContent = 'Se connecter';
    btn.disabled = false;
  }
}

async function handleRegister(e) {
  e.preventDefault();
  hideError();
  const btn = document.getElementById('btn-register');
  btn.textContent = 'Création...';
  btn.disabled = true;

  try {
    const data = await fetch(API_URL + '/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: document.getElementById('reg-name').value,
        email: document.getElementById('reg-email').value,
        password: document.getElementById('reg-password').value,
      }),
    }).then(async r => {
      const json = await r.json();
      if (!r.ok) throw json;
      return json;
    });

    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    location.href = 'home.html';
  } catch (err) {
    showError(err.message || 'Une erreur est survenue.');
    btn.textContent = 'Créer mon compte';
    btn.disabled = false;
  }
}

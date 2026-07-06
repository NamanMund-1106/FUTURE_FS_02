const API_BASE = 'http://localhost:5000/api';

const loginScreen = document.getElementById('loginScreen');
const dashboardScreen = document.getElementById('dashboardScreen');
const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const usernameInput = document.getElementById('usernameInput');
const passwordInput = document.getElementById('passwordInput');
const loginError = document.getElementById('loginError');

const addLeadBtn = document.getElementById('addLeadBtn');
const addLeadError = document.getElementById('addLeadError');
const leadsTableBody = document.getElementById('leadsTableBody');
const leadCount = document.getElementById('leadCount');

// ---- Auth helpers ----
function getToken() {
  return localStorageSafe('get');
}
function setToken(token) {
  localStorageSafe('set', token);
}
function clearToken() {
  localStorageSafe('clear');
}

// Using an in-memory variable instead of localStorage (safer for artifact-style environments,
// but since this is a real Node/Express app served from your own server, localStorage works fine).
let tokenMemory = null;
function localStorageSafe(action, value) {
  if (action === 'get') return localStorage.getItem('crm_token');
  if (action === 'set') return localStorage.setItem('crm_token', value);
  if (action === 'clear') return localStorage.removeItem('crm_token');
}

function showDashboard() {
  loginScreen.classList.add('hidden');
  dashboardScreen.classList.remove('hidden');
  fetchLeads();
}

function showLogin() {
  dashboardScreen.classList.add('hidden');
  loginScreen.classList.remove('hidden');
}

// ---- Login ----
loginBtn.addEventListener('click', async () => {
  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  loginError.textContent = '';

  if (!username || !password) {
    loginError.textContent = 'Please enter both fields.';
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      loginError.textContent = data.message || 'Login failed.';
      return;
    }

    setToken(data.token);
    passwordInput.value = '';
    showDashboard();
  } catch (error) {
    loginError.textContent = 'Server error. Is your backend running?';
  }
});

// Allow Enter key to submit login
passwordInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') loginBtn.click();
});

// ---- Logout ----
logoutBtn.addEventListener('click', () => {
  clearToken();
  showLogin();
});

// ---- Fetch all leads ----
async function fetchLeads() {
  try {
    const res = await fetch(`${API_BASE}/leads`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });

    if (res.status === 401) {
      clearToken();
      showLogin();
      return;
    }

    const leads = await res.json();
    renderLeads(leads);
  } catch (error) {
    console.error('Error fetching leads:', error);
  }
}

// ---- Render leads table ----
function renderLeads(leads) {
  leadsTableBody.innerHTML = '';
  leadCount.textContent = leads.length;

  leads.forEach((lead) => {
    const tr = document.createElement('tr');

    const notesPreview = lead.notes.length
      ? lead.notes[lead.notes.length - 1].text
      : '—';

    tr.innerHTML = `
      <td>${escapeHtml(lead.name)}</td>
      <td>${escapeHtml(lead.email)}</td>
      <td>${escapeHtml(lead.phone || '—')}</td>
      <td>${escapeHtml(lead.source)}</td>
      <td>
        <select class="status-dropdown status-${lead.status}" data-id="${lead._id}">
          <option value="new" ${lead.status === 'new' ? 'selected' : ''}>New</option>
          <option value="contacted" ${lead.status === 'contacted' ? 'selected' : ''}>Contacted</option>
          <option value="converted" ${lead.status === 'converted' ? 'selected' : ''}>Converted</option>
          <option value="lost" ${lead.status === 'lost' ? 'selected' : ''}>Lost</option>
        </select>
      </td>
      <td class="notes-cell">${escapeHtml(notesPreview)}</td>
      <td>
        <button class="action-btn note-btn" data-id="${lead._id}">+ Note</button>
        <button class="action-btn delete-btn" data-id="${lead._id}">Delete</button>
      </td>
    `;

    leadsTableBody.appendChild(tr);
  });

  attachRowListeners();
}

// Basic escaping to avoid breaking HTML if a lead has special characters in its fields
function escapeHtml(str) {
  if (str === undefined || str === null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ---- Add new lead ----
addLeadBtn.addEventListener('click', async () => {
  const name = document.getElementById('nameInput').value.trim();
  const email = document.getElementById('emailInput').value.trim();
  const phone = document.getElementById('phoneInput').value.trim();
  const source = document.getElementById('sourceInput').value;
  addLeadError.textContent = '';

  if (!name || !email) {
    addLeadError.textContent = 'Name and email are required.';
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/leads`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${getToken()}`,
      },
      body: JSON.stringify({ name, email, phone, source }),
    });
    const data = await res.json();

    if (!res.ok) {
      addLeadError.textContent = data.message || 'Failed to add lead.';
      return;
    }

    document.getElementById('nameInput').value = '';
    document.getElementById('emailInput').value = '';
    document.getElementById('phoneInput').value = '';
    fetchLeads();
  } catch (error) {
    addLeadError.textContent = 'Server error while adding lead.';
  }
});

// ---- Row-level actions (status change, add note, delete) ----
function attachRowListeners() {
  // Status change
  document.querySelectorAll('.status-dropdown').forEach((select) => {
    select.addEventListener('change', async (e) => {
      const id = e.target.dataset.id;
      const status = e.target.value;
      try {
        await fetch(`${API_BASE}/leads/${id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify({ status }),
        });
        fetchLeads();
      } catch (error) {
        console.error('Error updating status:', error);
      }
    });
  });

  // Add note
  document.querySelectorAll('.note-btn').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      const id = e.target.dataset.id;
      const text = prompt('Enter a follow-up note:');
      if (!text) return;

      try {
        await fetch(`${API_BASE}/leads/${id}/notes`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${getToken()}`,
          },
          body: JSON.stringify({ text }),
        });
        fetchLeads();
      } catch (error) {
        console.error('Error adding note:', error);
      }
    });
  });

  // Delete lead
  document.querySelectorAll('.delete-btn').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      const id = e.target.dataset.id;
      const confirmDelete = confirm('Delete this lead permanently?');
      if (!confirmDelete) return;

      try {
        await fetch(`${API_BASE}/leads/${id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${getToken()}` },
        });
        fetchLeads();
      } catch (error) {
        console.error('Error deleting lead:', error);
      }
    });
  });
}

// ---- On page load ----
if (getToken()) {
  showDashboard();
} else {
  showLogin();
}
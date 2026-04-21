const API_URL = 'http://localhost:5000/api';

// Utility: Store Token
const setToken = (token) => {
  localStorage.setItem('nodetodo_token', token);
};

// Utility: Get Token
const getToken = () => {
  return localStorage.getItem('nodetodo_token');
};

// Utility: Remove Token
const removeToken = () => {
  localStorage.removeItem('nodetodo_token');
};

// Utility: Show Alert
const showAlert = (message, type = 'error') => {
  const alertBox = document.getElementById('alert-box');
  if (alertBox) {
    alertBox.textContent = message;
    alertBox.className = `alert ${type}`;
    alertBox.classList.remove('hidden');
    setTimeout(() => {
      alertBox.classList.add('hidden');
    }, 5000);
  } else {
    alert(message);
  }
};

// Setup authenticated requests
const authHeaders = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

// Initialize App Checks
document.addEventListener('DOMContentLoaded', () => {
  const isAuthPage = document.body.classList.contains('auth-page');
  const isLandingPage = document.body.classList.contains('landing-page');
  const token = getToken();

  if (token) {
    if (isAuthPage || isLandingPage) {
      window.location.href = 'dashboard.html';
    }
  } else {
    if (!isAuthPage && !isLandingPage) {
      window.location.href = 'login.html';
    }
  }
});

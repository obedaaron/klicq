import { openAvatarPicker } from './avatar-picker.js';

const form = document.querySelector('#loginForm, #signupForm');
const errorMessage = document.querySelector('#authError');
const rememberedEmailKey = 'klicqq-remembered-email';

async function request(url, body, method = 'POST') {
  const options = { method, credentials: 'same-origin' };
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }
  const response = await fetch(url, {
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'The Klicqq backend could not complete that request.');
    error.status = response.status;
    throw error;
  }
  return data;
}

function finishSignIn(user) {
  localStorage.setItem('klicqq-current-user', JSON.stringify({ email: user.email, username: user.username }));
  let next = '/dashboard.html';
  try {
    const saved = sessionStorage.getItem('klicqq-auth-return');
    if (saved?.startsWith('/') && !saved.startsWith('//')) {
      next = saved === '/' || saved === '/index.html' ? '/dashboard.html' : saved;
    }
    sessionStorage.removeItem('klicqq-auth-return');
    sessionStorage.removeItem('klicqq-auth-action');
  } catch {}
  location.assign(next);
}

if (form?.id === 'loginForm') {
  const savedEmail = localStorage.getItem(rememberedEmailKey);
  if (savedEmail) {
    form.elements.email.value = savedEmail;
    document.querySelector('#rememberEmail').checked = true;
  }
}

const usernameField = form?.id === 'signupForm' ? form.elements.username : null;
const usernameStatus = document.querySelector('#usernameStatus');
const signupPassword = form?.id === 'signupForm' ? form.elements.password : null;
const passwordMinRule = document.querySelector('[data-rule="min"]');
const passwordMaxRule = document.querySelector('[data-rule="max"]');
let usernameTimer;
let usernameRequestId = 0;
let usernameAvailable = null;

async function checkUsername() {
  if (!usernameField) return true;
  const username = usernameField.value.trim().replace(/\s+/g, ' ');
  const requestId = ++usernameRequestId;
  if (username.length < 2 || username.length > 30) {
    usernameAvailable = false;
    usernameStatus.textContent = 'Use 2 to 30 characters.';
    usernameStatus.dataset.state = 'error';
    return false;
  }
  usernameStatus.textContent = 'Checking username…';
  usernameStatus.dataset.state = 'checking';
  try {
    const result = await request(`/api/auth/username-availability?username=${encodeURIComponent(username)}`, undefined, 'GET');
    if (requestId !== usernameRequestId) return false;
    usernameAvailable = result.available === true;
    usernameStatus.textContent = result.message;
    usernameStatus.dataset.state = usernameAvailable ? 'available' : 'taken';
    return usernameAvailable;
  } catch (error) {
    if (requestId !== usernameRequestId) return false;
    usernameAvailable = null;
    usernameStatus.textContent = error.status === 404
      ? 'Username checks are not available on this server yet. Restart or redeploy the latest Klicqq backend.'
      : error.status
        ? error.message
        : 'Could not reach the Klicqq backend. Check that it is running and try again.';
    usernameStatus.dataset.state = 'error';
    return true;
  }
}

usernameField?.addEventListener('input', () => {
  clearTimeout(usernameTimer);
  usernameAvailable = null;
  const username = usernameField.value.trim().replace(/\s+/g, ' ');
  if (username.length < 2 || username.length > 30) {
    usernameStatus.textContent = 'Use 2 to 30 characters.';
    usernameStatus.dataset.state = 'error';
    return;
  }
  usernameStatus.textContent = 'Checking username…';
  usernameStatus.dataset.state = 'checking';
  usernameTimer = setTimeout(checkUsername, 450);
});

signupPassword?.addEventListener('input', () => {
  passwordMinRule.dataset.valid = String(signupPassword.value.length >= 8);
  passwordMaxRule.dataset.valid = String(signupPassword.value.length <= 200);
});

if (new URLSearchParams(location.search).has('required')) {
  const context = document.createElement('p');
  context.className = 'auth-context';
  context.textContent = `Sign in to ${sessionStorage.getItem('klicqq-auth-action') || 'continue'}.`;
  form?.before(context);
}

const resetPanel = document.querySelector('#resetPanel');
const resetRequest = document.querySelector('#resetRequestForm');
const resetVerify = document.querySelector('#resetVerifyForm');
const resetComplete = document.querySelector('#resetCompleteForm');
const resetError = document.querySelector('#resetError');
let resetEmail = '';
let resetToken = '';

document.querySelector('#forgotPassword')?.addEventListener('click', () => {
  resetEmail = '';
  resetToken = '';
  resetError.textContent = '';
  resetPanel.hidden = false;
  resetRequest.hidden = false;
  resetVerify.hidden = true;
  resetComplete.hidden = true;
  resetRequest.elements.email.value = form.elements.email.value || '';
});
document.querySelector('#cancelReset')?.addEventListener('click', () => {
  resetPanel.hidden = true;
  resetError.textContent = '';
});
resetRequest?.addEventListener('submit', async event => {
  event.preventDefault();
  resetEmail = String(new FormData(resetRequest).get('email')).trim().toLowerCase();
  resetError.textContent = '';
  try {
    const result = await request('/api/auth/password-reset/request', { email: resetEmail });
    resetError.textContent = result.message;
    resetRequest.hidden = true;
    resetVerify.hidden = false;
  } catch (error) { resetError.textContent = error.message || 'Could not send a verification code.'; }
});
resetVerify?.addEventListener('submit', async event => {
  event.preventDefault();
  resetError.textContent = '';
  try {
    const code = String(new FormData(resetVerify).get('code')).trim();
    const result = await request('/api/auth/password-reset/verify', { email: resetEmail, code });
    resetToken = result.resetToken;
    resetVerify.hidden = true;
    resetComplete.hidden = false;
  } catch (error) { resetError.textContent = error.message || 'That code could not be verified.'; }
});
resetComplete?.addEventListener('submit', async event => {
  event.preventDefault();
  const values = new FormData(resetComplete);
  const password = String(values.get('password'));
  if (password !== String(values.get('confirm'))) {
    resetError.textContent = 'The passwords do not match.';
    return;
  }
  resetError.textContent = '';
  try {
    await request('/api/auth/password-reset/complete', { email: resetEmail, resetToken, password });
    form.elements.email.value = resetEmail;
    resetPanel.hidden = true;
    errorMessage.textContent = 'Password changed. Sign in with your new password.';
  } catch (error) { resetError.textContent = error.message || 'Could not change your password.'; }
});

form?.addEventListener('submit', async event => {
  event.preventDefault();
  const values = new FormData(form);
  const email = String(values.get('email') || '').trim().toLowerCase();
  const password = String(values.get('password') || '');
  errorMessage.textContent = '';
  try {
    if (form.id === 'signupForm') {
      const username = String(values.get('username') || '').trim().replace(/\s+/g, ' ');
      if (!username || password.length < 8 || password.length > 200) throw new Error('Choose a nickname and use a password between 8 and 200 characters.');
      clearTimeout(usernameTimer);
      if (!(await checkUsername())) throw new Error(usernameStatus.textContent || 'Choose an available username.');
      const result = await request('/api/auth/signup', { username, email, password });
      localStorage.setItem('klicqq-current-user', JSON.stringify({ email: result.user.email, username: result.user.username }));
      errorMessage.textContent = 'Account created. Choose an avatar to finish setting up your profile.';
      openAvatarPicker({ email: result.user.email, required: true, onSelected: () => finishSignIn(result.user) });
      return;
    }
    const result = await request('/api/auth/login', { email, password });
    if (document.querySelector('#rememberEmail').checked) localStorage.setItem(rememberedEmailKey, email);
    else localStorage.removeItem(rememberedEmailKey);
    finishSignIn(result.user);
  } catch (error) {
    errorMessage.textContent = error.message || (form.id === 'signupForm' ? 'Account could not be created.' : 'Could not sign in.');
  }
});

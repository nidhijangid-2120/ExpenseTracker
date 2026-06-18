const USERS_KEY = 'expense-tracker-users';
const SESSION_KEY = 'expense-tracker-current-user';

const SAMPLE_USERS = [
  {
    username: 'demo',
    email: 'demo@example.com',
    passwordHash: 'd3ad9315b7be5dd53b31a273b3b3aba5defe700808305aa16a3062b76658a791'
  }
];

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPassword(password) {
  const encoded = new TextEncoder().encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  return toHex(hashBuffer);
}

function getStoredUsers() {
  const raw = localStorage.getItem(USERS_KEY);
  if (!raw) {
    localStorage.setItem(USERS_KEY, JSON.stringify(SAMPLE_USERS));
    return [...SAMPLE_USERS];
  }
  try {
    return JSON.parse(raw);
  } catch {
    localStorage.setItem(USERS_KEY, JSON.stringify(SAMPLE_USERS));
    return [...SAMPLE_USERS];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function setCurrentUser(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ username: user.username, email: user.email }));
}

function getCurrentUser() {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  window.location.href = 'login.html';
}

async function registerUser({ username, email, password }) {
  const users = getStoredUsers();
  const normalizedEmail = email.trim().toLowerCase();
  if (!username.trim() || !normalizedEmail || !password) {
    return { success: false, error: 'Please provide all required fields.' };
  }
  if (users.some((user) => user.email === normalizedEmail)) {
    return { success: false, error: 'An account with this email already exists.' };
  }
  if (users.some((user) => user.username.toLowerCase() === username.trim().toLowerCase())) {
    return { success: false, error: 'Username is already taken.' };
  }
  const passwordHash = await hashPassword(password);
  const newUser = {
    username: username.trim(),
    email: normalizedEmail,
    passwordHash
  };
  users.push(newUser);
  saveUsers(users);
  setCurrentUser(newUser);
  return { success: true };
}

async function loginUser({ email, password }) {
  const users = getStoredUsers();
  const normalizedEmail = email.trim().toLowerCase();
  const user = users.find((entry) => entry.email === normalizedEmail);
  if (!user) {
    return { success: false, error: 'No account found with this email.' };
  }
  const passwordHash = await hashPassword(password);
  if (passwordHash !== user.passwordHash) {
    return { success: false, error: 'Incorrect password. Please try again.' };
  }
  setCurrentUser(user);
  return { success: true };
}

function requireAuth() {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = 'login.html';
    return null;
  }
  return user;
}

function getExpenseStorageKey() {
  const user = getCurrentUser();
  return user ? `expense-tracker-expenses-${user.email}` : 'expense-tracker-expenses';
}

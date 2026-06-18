const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  loginError.textContent = '';
  const data = new FormData(loginForm);
  const email = data.get('email');
  const password = data.get('password');

  const result = await loginUser({ email, password });
  if (!result.success) {
    loginError.textContent = result.error;
    return;
  }
  window.location.href = 'tracker.html';
});

const registerForm = document.getElementById('register-form');
const registerError = document.getElementById('register-error');

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  registerError.textContent = '';
  const data = new FormData(registerForm);
  const username = data.get('username');
  const email = data.get('email');
  const password = data.get('password');

  const result = await registerUser({ username, email, password });
  if (!result.success) {
    registerError.textContent = result.error;
    return;
  }
  window.location.href = 'tracker.html';
});

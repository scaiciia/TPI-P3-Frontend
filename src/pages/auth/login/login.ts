import { InvalidCredentialsError, login } from '../../../utils/data';
import { saveSession } from '../../../utils/auth';
import { navigate } from '../../../utils/navigate';
import { showToast } from '../../../components/toast';

const form = document.querySelector<HTMLFormElement>('#login-form');
const email = document.querySelector<HTMLInputElement>('#login-email');
const password = document.querySelector<HTMLInputElement>('#login-password');
const errorBox = document.querySelector<HTMLParagraphElement>('#login-error');

const showError = (message: string): void => {
  if (!errorBox) return;
  errorBox.textContent = message;
  errorBox.classList.remove('hidden');
};

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorBox?.classList.add('hidden');

  const mail = email?.value.trim() ?? '';
  const pass = password?.value ?? '';

  if (!mail || !pass) {
    showError('Completá el email y la contraseña para continuar.');
    return;
  }

  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (button) {
    button.disabled = true;
    button.textContent = 'Ingresando...';
  }

  try {
    const { usuario, token } = await login(mail, pass);
    saveSession(usuario, token);
    showToast(`¡Bienvenido, ${usuario.nombre}!`);
    navigate(usuario.rol === 'ADMIN' ? '/admin' : '/home');
  } catch (error) {
    console.error(error);
    if (error instanceof InvalidCredentialsError) {
      showError('Credenciales incorrectas. Verificá el email y la contraseña.');
    } else {
      showError('No se pudo iniciar sesión. Intentá nuevamente.');
    }
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = 'Ingresar';
    }
  }
});

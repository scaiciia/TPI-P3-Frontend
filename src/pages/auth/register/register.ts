import { EmailAlreadyRegisteredError, registerUsuario } from '../../../utils/data';
import { saveSession } from '../../../utils/auth';
import { navigate } from '../../../utils/navigate';
import { showToast } from '../../../components/toast';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const form = document.querySelector<HTMLFormElement>('#register-form');
const name = document.querySelector<HTMLInputElement>('#register-name');
const email = document.querySelector<HTMLInputElement>('#register-email');
const password = document.querySelector<HTMLInputElement>('#register-password');
const errorBox = document.querySelector<HTMLParagraphElement>('#register-error');

const showError = (message: string): void => {
  if (!errorBox) return;
  errorBox.textContent = message;
  errorBox.classList.remove('hidden');
};

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorBox?.classList.add('hidden');

  const nombre = name?.value.trim() ?? '';
  const mail = email?.value.trim() ?? '';
  const pass = password?.value ?? '';

  if (!nombre || !mail || !pass) {
    showError('Completá todos los campos para registrarte.');
    return;
  }
  if (!EMAIL_REGEX.test(mail)) {
    showError('Ingresá un email con formato válido.');
    return;
  }
  if (pass.length < 6) {
    showError('La contraseña debe tener al menos 6 caracteres.');
    return;
  }

  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (button) {
    button.disabled = true;
    button.textContent = 'Registrando...';
  }

  try {
    const { usuario, token } = await registerUsuario({
      nombre,
      apellido: '',
      mail,
      celular: '',
      password: pass,
      rol: 'USUARIO'
    });

    saveSession(usuario, token);
    showToast('Registro exitoso. ¡Bienvenido!');
    navigate('/home');
  } catch (error) {
    console.error(error);
    if (error instanceof EmailAlreadyRegisteredError) {
      showError('Ese email ya está registrado. Probá iniciar sesión.');
    } else {
      showError('No se pudo completar el registro. Intentá nuevamente.');
    }
  } finally {
    if (button) {
      button.disabled = false;
      button.textContent = 'Registrarse';
    }
  }
});

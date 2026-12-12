import { fullName, getSession, isAdmin, logout } from './utils/auth';
import { refreshContadorCarrito } from './utils/cart';
import { navigate } from './utils/navigate';

const LOGIN_PAGE = '/src/pages/auth/login/login.html';
const HOME_PAGE = '/src/pages/store/home/home.html';
const ADMIN_PAGE = '/src/pages/admin/adminHome/adminHome.html';

const path = window.location.pathname;
const session = getSession();
const admin = isAdmin(session);

const isAuthPage = path.includes('/auth/');
const isIndexPage = path === '/' || path.endsWith('/index.html');

/* ------------------------------------------------------------------ */
/* Guard de autenticación y roles (cada página es independiente)       */
/* ------------------------------------------------------------------ */

if (!session) {
  if (!isAuthPage) navigate(LOGIN_PAGE);
} else if (isAuthPage || isIndexPage) {
  navigate(admin ? ADMIN_PAGE : HOME_PAGE);
} else if (path.includes('/admin/') && !admin) {
  navigate(HOME_PAGE);
} else if ((path.includes('/store/cart/') || path.includes('/client/orders/')) && admin) {
  navigate(ADMIN_PAGE);
}

/* ------------------------------------------------------------------ */
/* Interfaz según el rol: oculta controles de cliente al admin         */
/* ------------------------------------------------------------------ */

document.querySelectorAll<HTMLElement>('[data-admin-only]').forEach((element) => {
  element.classList.toggle('hidden', !admin);
});

document.querySelectorAll<HTMLElement>('[data-client-only]').forEach((element) => {
  element.classList.toggle('hidden', admin);
});

document.querySelectorAll<HTMLElement>('[data-user-name]').forEach((element) => {
  element.textContent = fullName(session);
});

refreshContadorCarrito();

/* ------------------------------------------------------------------ */
/* Cierre de sesión global: funciona en cualquier header               */
/* ------------------------------------------------------------------ */

document.addEventListener('click', (event) => {
  const target = (event.target as Element | null)?.closest('[data-logout]');
  if (!target) return;
  event.preventDefault();
  logout();
});

/* ------------------------------------------------------------------ */
/* Fallback para imágenes rotas                                        */
/* ------------------------------------------------------------------ */

document.addEventListener(
  'error',
  (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement)) return;
    const placeholder = `${import.meta.env.BASE_URL}images/placeholder.svg`;
    if (image.src.endsWith('placeholder.svg')) return;
    image.src = placeholder;
  },
  true
);

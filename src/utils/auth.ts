import type { Usuario, UsuarioSesion } from '../types';
import { STORAGE_KEYS } from './config';
import { navigate } from './navigate';

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function getSession(): UsuarioSesion | null {
  const session = safeParse<UsuarioSesion>(localStorage.getItem(STORAGE_KEYS.session));
  if (!session?.id || !session.mail || !session.rol) return null;
  return session;
}

export function getToken(): string | null {
  return localStorage.getItem(STORAGE_KEYS.token);
}

export function saveSession(user: Usuario | UsuarioSesion, token?: string): void {
  const { password: _password, ...safeUser } = user as Usuario;
  localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(safeUser));

  if (token) {
    localStorage.setItem(STORAGE_KEYS.token, token);
  } else {
    localStorage.removeItem(STORAGE_KEYS.token);
  }
}

export function logout(): void {
  localStorage.removeItem(STORAGE_KEYS.session);
  localStorage.removeItem(STORAGE_KEYS.token);
  navigate('/login');
}

export function isAdmin(user = getSession()): boolean {
  return user?.rol === 'ADMIN';
}

export function fullName(user: Pick<Usuario, 'nombre' | 'apellido'> | null | undefined): string {
  if (!user) return '';
  return `${user.nombre ?? ''} ${user.apellido ?? ''}`.trim();
}

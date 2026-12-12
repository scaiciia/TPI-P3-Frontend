import type { Categoria, EstadoPedido, Pedido, Producto } from '../../types';
import { getToken } from '../auth';
import { API_BASE_URL } from '../config';
import {
  normalizeCategoria,
  normalizePedido,
  normalizeProducto,
  normalizeUsuario,
  toSession
} from './normalize';
import {
  ApiError,
  EmailAlreadyRegisteredError,
  InvalidCredentialsError,
  type AuthResult,
  type CategoriaInput,
  type DataSource,
  type ProductoInput,
  type RegistroInput
} from './types';

/**
 * Implementación REST. Se activa con VITE_DATA_SOURCE=api y usa
 * VITE_API_URL como base (por defecto /api).
 *
 * No hay fallback a los JSON: si la API no responde, el error se propaga.
 */

type AuthPayload = { token?: string; usuario?: unknown; user?: unknown };

function buildUrl(path: string): string {
  return `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('Accept', 'application/json');
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const token = getToken();
  if (token && !path.startsWith('/auth/')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(buildUrl(path), { ...init, headers });
  } catch {
    throw new ApiError(0, 'No se pudo conectar con el servidor.');
  }

  if (!response.ok) {
    let message = `Error HTTP ${response.status}`;
    try {
      const body = (await response.json()) as unknown;
      const record =
        body !== null && typeof body === 'object' ? (body as Record<string, unknown>) : null;
      const serverMessage = record?.message ?? record?.error;
      if (typeof serverMessage === 'string' && serverMessage.trim()) message = serverMessage;
    } catch {
      // La respuesta de error no era JSON; se conserva el mensaje genérico.
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  if (!text) return undefined as T;
  return JSON.parse(text) as T;
}

async function getList<T>(path: string, normalize: (raw: unknown) => T): Promise<T[]> {
  const data = await request<unknown>(path);
  return Array.isArray(data) ? data.map(normalize) : [];
}

function toAuthResult(payload: AuthPayload): AuthResult {
  const rawUser = payload.usuario ?? payload.user;
  if (!rawUser) {
    throw new ApiError(500, 'La respuesta de autenticación no incluye el usuario.');
  }

  return {
    usuario: toSession(normalizeUsuario(rawUser)),
    token: typeof payload.token === 'string' ? payload.token : undefined
  };
}

async function login(mail: string, password: string): Promise<AuthResult> {
  try {
    const payload = await request<AuthPayload>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ mail, password })
    });
    return toAuthResult(payload);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      throw new InvalidCredentialsError();
    }
    throw error;
  }
}

async function registerUsuario(input: RegistroInput): Promise<AuthResult> {
  try {
    const payload = await request<AuthPayload>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input)
    });
    return toAuthResult(payload);
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) {
      throw new EmailAlreadyRegisteredError();
    }
    throw error;
  }
}

async function getCategorias(): Promise<Categoria[]> {
  return getList('/categorias', normalizeCategoria);
}

async function getProductos(): Promise<Producto[]> {
  return getList('/productos', normalizeProducto);
}

async function getPedidos(): Promise<Pedido[]> {
  return getList('/pedidos', normalizePedido);
}

async function saveCategoria(input: CategoriaInput): Promise<Categoria> {
  const payload = {
    nombre: input.nombre,
    descripcion: input.descripcion,
    imagen: input.imagen
  };

  const data = input.id
    ? await request<unknown>(`/categorias/${input.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      })
    : await request<unknown>('/categorias', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

  return normalizeCategoria(data);
}

async function deleteCategoria(id: number): Promise<void> {
  await request<void>(`/categorias/${id}`, { method: 'DELETE' });
}

async function saveProducto(input: ProductoInput): Promise<Producto> {
  const payload = {
    nombre: input.nombre,
    descripcion: input.descripcion,
    precio: input.precio,
    stock: input.stock,
    imagen: input.imagen,
    disponible: input.disponible,
    categoria: input.categoria
  };

  const data = input.id
    ? await request<unknown>(`/productos/${input.id}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      })
    : await request<unknown>('/productos', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

  return normalizeProducto(data);
}

async function deleteProducto(id: number): Promise<void> {
  await request<void>(`/productos/${id}`, { method: 'DELETE' });
}

async function createPedido(pedido: Pedido): Promise<Pedido> {
  const data = await request<unknown>('/pedidos', {
    method: 'POST',
    body: JSON.stringify(pedido)
  });

  return data === undefined || data === null ? pedido : normalizePedido(data);
}

async function updatePedidoEstado(id: Pedido['id'], estado: EstadoPedido): Promise<void> {
  await request<void>(`/pedidos/${encodeURIComponent(String(id))}/estado`, {
    method: 'PATCH',
    body: JSON.stringify({ estado })
  });
}

export const apiSource: DataSource = {
  getCategorias,
  getProductos,
  getPedidos,
  login,
  registerUsuario,
  saveCategoria,
  deleteCategoria,
  saveProducto,
  deleteProducto,
  createPedido,
  updatePedidoEstado
};

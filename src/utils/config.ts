/** Constantes de configuración del frontend. */
export const APP_NAME = 'Food Store';

/**
 * Costo de envío fijo para esta iteración.
 * Se documenta en el README del frontend.
 */
export const ENVIO = 500;

/**
 * Origen de datos. Por defecto se usan los JSON de public/data; con
 * VITE_DATA_SOURCE=api se usa la API REST indicada en VITE_API_URL.
 */
export const DATA_SOURCE: 'json' | 'api' =
  import.meta.env.VITE_DATA_SOURCE === 'api' ? 'api' : 'json';

const rawApiUrl = import.meta.env.VITE_API_URL ?? '/api';
export const API_BASE_URL = rawApiUrl.endsWith('/') ? rawApiUrl.slice(0, -1) : rawApiUrl;

export const STORAGE_KEYS = {
  session: 'foodstore_session',
  token: 'foodstore_token',
  cart: 'foodstore_cart',
  extraOrders: 'foodstore_extra_orders',
  registeredUsers: 'foodstore_registered_users',
  categorias: 'foodstore_categorias',
  productos: 'foodstore_productos',
  orderStates: 'foodstore_order_states'
} as const;

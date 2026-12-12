import type { Categoria, EstadoPedido, Pedido, Producto, Usuario } from '../../types';
import { STORAGE_KEYS } from '../config';
import {
  asRecord,
  normalizeCategoria,
  normalizeEstado,
  normalizePedido,
  normalizeProducto,
  normalizeUsuario,
  toSession
} from './normalize';
import {
  EmailAlreadyRegisteredError,
  InvalidCredentialsError,
  type AuthResult,
  type CategoriaInput,
  type DataSource,
  type ProductoInput,
  type RegistroInput
} from './types';

/**
 * Implementación por defecto: datos semilla desde /data/*.json y escrituras en
 * localStorage. Solo se admite el formato nuevo (categoría anidada, producto
 * anidado en cada detalle y usuarioDto).
 */

const DATA_FILES = {
  categorias: 'categorias.json',
  productos: 'productos.json',
  usuarios: 'usuarios.json',
  pedidos: 'pedidos.json'
} as const;

type DataKey = keyof typeof DATA_FILES;

const cache: Partial<Record<DataKey, unknown[]>> = {};
let registeredUsers: Usuario[] | null = null;
let extraOrders: unknown[] | null = null;

function dataUrl(file: string): string {
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return `${base}data/${file}`;
}

async function fetchJson<T>(file: string): Promise<T[]> {
  const response = await fetch(dataUrl(file));
  if (!response.ok) {
    throw new Error(`No se pudo cargar ${file} (HTTP ${response.status})`);
  }
  const data = (await response.json()) as T[];
  return Array.isArray(data) ? data : [];
}

async function loadRaw(key: DataKey): Promise<unknown[]> {
  if (!cache[key]) {
    cache[key] = await fetchJson<unknown>(DATA_FILES[key]);
  }
  return cache[key] as unknown[];
}

function safeParse<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function readStoredArray<T>(key: string): T[] | null {
  const parsed = safeParse<T[]>(localStorage.getItem(key));
  return Array.isArray(parsed) ? parsed : null;
}

function persistArray<T>(key: string, items: T[] | undefined): void {
  if (items) {
    localStorage.setItem(key, JSON.stringify(items));
  }
}

function readExtraOrders(): unknown[] {
  if (!extraOrders) {
    const parsed = safeParse<unknown[]>(localStorage.getItem(STORAGE_KEYS.extraOrders));
    extraOrders = Array.isArray(parsed) ? parsed : [];
  }
  return extraOrders;
}

function persistExtraOrders(): void {
  if (extraOrders) {
    localStorage.setItem(STORAGE_KEYS.extraOrders, JSON.stringify(extraOrders));
  }
}

function readRegisteredUsers(): Usuario[] {
  if (!registeredUsers) {
    const parsed =
      safeParse<unknown[]>(localStorage.getItem(STORAGE_KEYS.registeredUsers)) ?? [];
    registeredUsers = parsed.map(normalizeUsuario);
  }
  return registeredUsers;
}

function persistRegisteredUsers(): void {
  if (registeredUsers) {
    localStorage.setItem(STORAGE_KEYS.registeredUsers, JSON.stringify(registeredUsers));
  }
}

function nextId(items: Array<{ id: number }>): number {
  return items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}

async function getCategorias(): Promise<Categoria[]> {
  const stored = readStoredArray<unknown>(STORAGE_KEYS.categorias);
  const raw = stored ?? (await loadRaw('categorias'));
  const categorias = raw.map(normalizeCategoria);
  cache.categorias = categorias;
  return categorias;
}

async function getProductos(): Promise<Producto[]> {
  const categorias = await getCategorias();
  const categoriaMap = new Map(categorias.map((categoria) => [categoria.id, categoria]));
  const stored = readStoredArray<unknown>(STORAGE_KEYS.productos);
  const raw = stored ?? (await loadRaw('productos'));
  const productos = raw.map((item) => {
    const producto = normalizeProducto(item);
    // El JSON trae la categoría anidada. Si la colección de categorías tiene
    // una versión más nueva (por ejemplo, tras renombrarla), se usa esa.
    return { ...producto, categoria: categoriaMap.get(producto.categoria.id) ?? producto.categoria };
  });
  cache.productos = productos;
  return productos;
}

async function getUsuarios(): Promise<Usuario[]> {
  const raw = await loadRaw('usuarios');
  const base = raw.map(normalizeUsuario);
  return [...base, ...readRegisteredUsers()];
}

async function getPedidos(): Promise<Pedido[]> {
  if (!cache.pedidos) {
    const baseRaw = await loadRaw('pedidos');
    const base = baseRaw.map(normalizePedido);
    const extras = readExtraOrders().map(normalizePedido);
    const ids = new Set(base.map((order) => String(order.id)));

    cache.pedidos = [...base, ...extras.filter((order) => !ids.has(String(order.id)))];
  }

  const states = safeParse<Record<string, EstadoPedido>>(
    localStorage.getItem(STORAGE_KEYS.orderStates)
  );
  if (states) {
    for (const pedido of cache.pedidos as Pedido[]) {
      const storedState = states[String(pedido.id)];
      if (storedState) pedido.estado = normalizeEstado(storedState);
    }
  }

  return cache.pedidos as Pedido[];
}

async function login(mail: string, password: string): Promise<AuthResult> {
  const normalized = mail.trim().toLowerCase();
  const users = await getUsuarios();
  const user = users.find(
    (item) =>
      item.mail.trim().toLowerCase() === normalized && (item.password ?? '') === password
  );

  if (!user) throw new InvalidCredentialsError();
  return { usuario: toSession(user) };
}

async function registerUsuario(input: RegistroInput): Promise<AuthResult> {
  const users = await getUsuarios();
  const normalized = input.mail.trim().toLowerCase();

  if (users.some((user) => user.mail.trim().toLowerCase() === normalized)) {
    throw new EmailAlreadyRegisteredError();
  }

  const user: Usuario = { ...input, id: nextId(users) };
  readRegisteredUsers().push(user);
  persistRegisteredUsers();
  return { usuario: toSession(user) };
}

async function saveCategoria(input: CategoriaInput): Promise<Categoria> {
  const categorias = (cache.categorias as Categoria[] | undefined) ?? (await getCategorias());

  if (input.id) {
    const index = categorias.findIndex((categoria) => categoria.id === input.id);
    if (index >= 0) {
      const updated: Categoria = { ...categorias[index], ...input, id: input.id };
      categorias[index] = updated;
      cache.categorias = categorias;
      persistArray(STORAGE_KEYS.categorias, categorias);
      return updated;
    }
  }

  const created: Categoria = {
    ...input,
    id: nextId(categorias),
    eliminado: false
  };
  categorias.push(created);
  cache.categorias = categorias;
  persistArray(STORAGE_KEYS.categorias, categorias);
  return created;
}

async function deleteCategoria(id: number): Promise<void> {
  const categorias = (cache.categorias as Categoria[] | undefined) ?? (await getCategorias());
  const categoria = categorias.find((item) => item.id === id);
  if (categoria) categoria.eliminado = true;
  cache.categorias = categorias;
  persistArray(STORAGE_KEYS.categorias, categorias);
}

async function saveProducto(input: ProductoInput): Promise<Producto> {
  const productos = (cache.productos as Producto[] | undefined) ?? (await getProductos());

  if (input.id) {
    const index = productos.findIndex((producto) => producto.id === input.id);
    if (index >= 0) {
      const updated: Producto = { ...productos[index], ...input, id: input.id };
      productos[index] = updated;
      cache.productos = productos;
      persistArray(STORAGE_KEYS.productos, productos);
      return updated;
    }
  }

  const created: Producto = {
    ...input,
    id: nextId(productos),
    eliminado: false
  };
  productos.push(created);
  cache.productos = productos;
  persistArray(STORAGE_KEYS.productos, productos);
  return created;
}

async function deleteProducto(id: number): Promise<void> {
  const productos = (cache.productos as Producto[] | undefined) ?? (await getProductos());
  const producto = productos.find((item) => item.id === id);
  if (producto) producto.eliminado = true;
  cache.productos = productos;
  persistArray(STORAGE_KEYS.productos, productos);
}

async function createPedido(pedido: Pedido): Promise<Pedido> {
  const extras = readExtraOrders();
  extras.push(pedido);
  persistExtraOrders();
  const pedidos = cache.pedidos as Pedido[] | undefined;
  if (pedidos) pedidos.push(pedido);
  return pedido;
}

async function updatePedidoEstado(id: Pedido['id'], estado: EstadoPedido): Promise<void> {
  const pedidos = await getPedidos();
  const pedido = pedidos.find((item) => String(item.id) === String(id));
  if (!pedido) return;
  pedido.estado = estado;

  const states =
    safeParse<Record<string, EstadoPedido>>(localStorage.getItem(STORAGE_KEYS.orderStates)) ?? {};
  states[String(id)] = estado;
  localStorage.setItem(STORAGE_KEYS.orderStates, JSON.stringify(states));

  const extra = readExtraOrders().find((item) => String(asRecord(item)?.id) === String(id));
  const record = asRecord(extra);
  if (record) {
    record.estado = estado;
    persistExtraOrders();
  }
}

export const jsonSource: DataSource = {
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

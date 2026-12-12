import type {
  Categoria,
  DetallePedido,
  EstadoPedido,
  FormaPago,
  Pedido,
  Producto,
  Usuario,
  UsuarioSesion
} from '../../types';

const ESTADOS: EstadoPedido[] = ['PENDIENTE', 'EN_PREPARACION', 'ENTREGADO', 'CANCELADO'];
const FORMAS_PAGO: FormaPago[] = ['TARJETA', 'TRANSFERENCIA', 'EFECTIVO'];

type JsonRecord = Record<string, unknown>;

export function asRecord(value: unknown): JsonRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as JsonRecord)
    : null;
}

function asString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return fallback;
  return String(value);
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (value === null || value === undefined) return fallback;
  return Boolean(value);
}

function categoriaVacia(id = 0): Categoria {
  return { id, nombre: 'Sin categoría', descripcion: '', eliminado: false };
}

export function normalizeCategoria(raw: unknown): Categoria {
  const record = asRecord(raw) ?? {};
  const imagen = asString(record.imagen).trim();

  return {
    id: asNumber(record.id),
    nombre: asString(record.nombre),
    descripcion: asString(record.descripcion),
    imagen: imagen || undefined,
    eliminado: asBoolean(record.eliminado, false)
  };
}

export function normalizeProducto(raw: unknown): Producto {
  const record = asRecord(raw) ?? {};
  const categoriaRaw = asRecord(record.categoria);

  return {
    id: asNumber(record.id),
    nombre: asString(record.nombre),
    precio: asNumber(record.precio),
    descripcion: asString(record.descripcion),
    stock: asNumber(record.stock),
    imagen: asString(record.imagen),
    disponible: asBoolean(record.disponible, true),
    categoria: categoriaRaw ? normalizeCategoria(categoriaRaw) : categoriaVacia(),
    eliminado: asBoolean(record.eliminado, false)
  };
}

export function normalizeUsuario(raw: unknown): Usuario {
  const record = asRecord(raw) ?? {};
  const celular = asString(record.celular).trim();
  const password = asString(record.password);

  return {
    id: asNumber(record.id),
    nombre: asString(record.nombre),
    apellido: asString(record.apellido),
    mail: asString(record.mail),
    celular: celular || undefined,
    password: password || undefined,
    rol: record.rol === 'ADMIN' ? 'ADMIN' : 'USUARIO'
  };
}

export function toSession(usuario: Usuario): UsuarioSesion {
  const { password: _password, ...session } = usuario;
  return session;
}

export function normalizeEstado(value: unknown): EstadoPedido {
  const raw = asString(value).toUpperCase();
  return ESTADOS.includes(raw as EstadoPedido) ? (raw as EstadoPedido) : 'PENDIENTE';
}

export function normalizeFormaPago(value: unknown): FormaPago {
  const raw = asString(value).toUpperCase();
  return FORMAS_PAGO.includes(raw as FormaPago) ? (raw as FormaPago) : 'EFECTIVO';
}

export function normalizeDetalle(raw: unknown): DetallePedido {
  const record = asRecord(raw) ?? {};

  return {
    cantidad: asNumber(record.cantidad),
    subtotal: asNumber(record.subtotal),
    producto: normalizeProducto(record.producto)
  };
}

export function normalizePedido(raw: unknown): Pedido {
  const record = asRecord(raw) ?? {};

  return {
    id:
      typeof record.id === 'number' || typeof record.id === 'string'
        ? record.id
        : String(record.id ?? ''),
    fecha: asString(record.fecha),
    estado: normalizeEstado(record.estado),
    total: asNumber(record.total),
    formaPago: normalizeFormaPago(record.formaPago),
    usuarioDto: toSession(normalizeUsuario(record.usuarioDto)),
    detalles: Array.isArray(record.detalles) ? record.detalles.map(normalizeDetalle) : [],
    telefono: asString(record.telefono).trim() || undefined,
    direccion: asString(record.direccion).trim() || undefined,
    notas: asString(record.notas).trim() || undefined
  };
}

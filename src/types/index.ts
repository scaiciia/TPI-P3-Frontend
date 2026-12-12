export type Rol = 'ADMIN' | 'USUARIO';

export type EstadoPedido = 'PENDIENTE' | 'EN_PREPARACION' | 'ENTREGADO' | 'CANCELADO';

export type FormaPago = 'TARJETA' | 'TRANSFERENCIA' | 'EFECTIVO';

/**
 * Categoría tal como viene en categorias.json.
 * `imagen` y `eliminado` son campos propios del frontend (opcionales):
 * el JSON de la materia no los incluye y la baja lógica se guarda en localStorage.
 */
export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string;
  imagen?: string;
  eliminado?: boolean;
}

/**
 * Producto tal como viene en productos.json: la categoría viaja anidada
 * como objeto completo.
 */
export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  descripcion: string;
  stock: number;
  imagen: string;
  disponible: boolean;
  categoria: Categoria;
  eliminado?: boolean;
}

export interface Usuario {
  id: number;
  nombre: string;
  apellido: string;
  mail: string;
  celular?: string;
  password?: string;
  rol: Rol;
}

export type UsuarioSesion = Omit<Usuario, 'password'>;

/**
 * Detalle de pedido tal como viene en pedidos.json: incluye el producto
 * completo anidado.
 */
export interface DetallePedido {
  cantidad: number;
  subtotal: number;
  producto: Producto;
}

/**
 * Pedido tal como viene en pedidos.json: incluye `usuarioDto` con los datos
 * del cliente.
 */
export interface Pedido {
  id: number | string;
  fecha: string;
  estado: EstadoPedido;
  total: number;
  formaPago: FormaPago;
  usuarioDto: UsuarioSesion;
  detalles: DetallePedido[];
  telefono?: string;
  direccion?: string;
  notas?: string;
}

export interface CartItem {
  productoId: number;
  nombre: string;
  descripcion: string;
  precio: number;
  imagen: string;
  cantidad: number;
  stock: number;
}

export interface CheckoutData {
  telefono: string;
  direccion: string;
  formaPago: FormaPago;
  notas: string;
}

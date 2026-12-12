import type {
  Categoria,
  EstadoPedido,
  Pedido,
  Producto,
  Usuario,
  UsuarioSesion
} from '../../types';

export interface AuthResult {
  usuario: UsuarioSesion;
  token?: string;
}

export type CategoriaInput = Omit<Categoria, 'id' | 'eliminado'> & { id?: number };

export type ProductoInput = Omit<Producto, 'id' | 'eliminado'> & { id?: number };

export type RegistroInput = Pick<
  Usuario,
  'nombre' | 'apellido' | 'mail' | 'celular' | 'password' | 'rol'
>;

/**
 * Contrato único de acceso a datos. Tanto la implementación JSON como la API
 * REST exponen exactamente estas operaciones; las páginas no saben cuál está
 * activa.
 */
export interface DataSource {
  getCategorias(): Promise<Categoria[]>;
  getProductos(): Promise<Producto[]>;
  getPedidos(): Promise<Pedido[]>;
  login(mail: string, password: string): Promise<AuthResult>;
  registerUsuario(input: RegistroInput): Promise<AuthResult>;
  saveCategoria(input: CategoriaInput): Promise<Categoria>;
  deleteCategoria(id: number): Promise<void>;
  saveProducto(input: ProductoInput): Promise<Producto>;
  deleteProducto(id: number): Promise<void>;
  createPedido(pedido: Pedido): Promise<Pedido>;
  updatePedidoEstado(id: Pedido['id'], estado: EstadoPedido): Promise<void>;
}

export class InvalidCredentialsError extends Error {
  constructor(message = 'Credenciales incorrectas.') {
    super(message);
    this.name = 'InvalidCredentialsError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class EmailAlreadyRegisteredError extends Error {
  constructor(message = 'Ese email ya está registrado.') {
    super(message);
    this.name = 'EmailAlreadyRegisteredError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

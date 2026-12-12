import { DATA_SOURCE } from '../config';
import { apiSource } from './api';
import { jsonSource } from './json';
import type { DataSource } from './types';

/**
 * Punto único de acceso a datos. Las páginas importan desde utils/data y no
 * necesitan saber si detrás hay JSON locales o una API REST.
 */
const source: DataSource = DATA_SOURCE === 'api' ? apiSource : jsonSource;

export const getCategorias = source.getCategorias;
export const getProductos = source.getProductos;
export const getPedidos = source.getPedidos;
export const login = source.login;
export const registerUsuario = source.registerUsuario;
export const saveCategoria = source.saveCategoria;
export const deleteCategoria = source.deleteCategoria;
export const saveProducto = source.saveProducto;
export const deleteProducto = source.deleteProducto;
export const createPedido = source.createPedido;
export const updatePedidoEstado = source.updatePedidoEstado;

export * from './types';

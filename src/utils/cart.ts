import type { CartItem, Producto } from '../types';
import { STORAGE_KEYS } from './config';

function safeCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.cart);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartItem[];
    return Array.isArray(parsed) ? parsed.filter((item) => item && item.productoId) : [];
  } catch {
    return [];
  }
}

export function getCarrito(): CartItem[] {
  return safeCart();
}

export function saveCarrito(items: CartItem[]): void {
  localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(items));
  refreshContadorCarrito();
}

export function agregarAlCarrito(product: Producto, cantidad: number): CartItem[] {
  const items = getCarrito();
  const existing = items.find((item) => item.productoId === product.id);
  const max = Math.max(0, product.stock);

  if (existing) {
    existing.cantidad = Math.min(existing.cantidad + cantidad, max);
    existing.precio = product.precio;
    existing.nombre = product.nombre;
    existing.descripcion = product.descripcion;
    existing.imagen = product.imagen;
    existing.stock = product.stock;
  } else {
    items.push({
      productoId: product.id,
      nombre: product.nombre,
      descripcion: product.descripcion,
      precio: product.precio,
      imagen: product.imagen,
      cantidad: Math.min(cantidad, max),
      stock: product.stock
    });
  }

  saveCarrito(items);
  return items;
}

export function actualizarCantidadCarrito(productoId: number, cantidad: number): CartItem[] {
  const items = getCarrito();
  const item = items.find((entry) => entry.productoId === productoId);
  if (item) {
    item.cantidad = Math.min(Math.max(1, cantidad), Math.max(1, item.stock));
  }
  saveCarrito(items);
  return items;
}

export function removerDelCarrito(productoId: number): CartItem[] {
  const items = getCarrito().filter((item) => item.productoId !== productoId);
  saveCarrito(items);
  return items;
}

export function vaciarCarrito(): void {
  saveCarrito([]);
}

export function cantidadCarrito(): number {
  return getCarrito().reduce((total, item) => total + item.cantidad, 0);
}

export function carritoSubtotal(): number {
  return getCarrito().reduce((total, item) => total + item.precio * item.cantidad, 0);
}

export function refreshContadorCarrito(): void {
  const badge = document.querySelector<HTMLElement>('[data-cart-count]');
  if (!badge) return;
  const count = cantidadCarrito();
  badge.textContent = String(count);
  // El contador queda siempre visible, incluso cuando el carrito está vacío.
  badge.classList.remove('hidden');
}

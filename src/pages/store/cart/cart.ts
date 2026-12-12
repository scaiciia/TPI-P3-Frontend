import { createPedido, getProductos } from '../../../utils/data';
import {
  carritoSubtotal,
  vaciarCarrito,
  getCarrito,
  refreshContadorCarrito,
  removerDelCarrito,
  actualizarCantidadCarrito
} from '../../../utils/cart';
import { getSession } from '../../../utils/auth';
import { ENVIO } from '../../../utils/config';
import { assetUrl, esc, money } from '../../../utils/format';
import { showToast } from '../../../components/toast';
import {
  confirmDialog,
  hideStaticModal,
  showStaticModal,
  wireStaticModal
} from '../../../components/modal';
import { navigate } from '../../../utils/navigate';
import type { FormaPago, Pedido, Producto } from '../../../types';

const emptyState = document.querySelector<HTMLElement>('#empty-state');
const cartContent = document.querySelector<HTMLElement>('#cart-content');
const itemsContainer = document.querySelector<HTMLElement>('#cart-items');
const subtotalEl = document.querySelector<HTMLElement>('#cart-subtotal');
const shippingEl = document.querySelector<HTMLElement>('#cart-shipping');
const totalEl = document.querySelector<HTMLElement>('#cart-total');
const checkoutButton = document.querySelector<HTMLButtonElement>('#checkout-button');
const clearButton = document.querySelector<HTMLButtonElement>('#clear-cart');

const checkoutModal = document.querySelector<HTMLElement>('#checkout-modal');
const checkoutForm = document.querySelector<HTMLFormElement>('#checkout-form');
const checkoutTotal = document.querySelector<HTMLElement>('#checkout-total');
const checkoutError = document.querySelector<HTMLParagraphElement>('#checkout-error');

const itemTemplate = (item: ReturnType<typeof getCarrito>[number]): string => `
  <article class="card flex flex-col gap-4 p-3 sm:flex-row sm:items-center" data-item="${item.productoId}">
    <img src="${assetUrl(item.imagen)}" alt="${esc(item.nombre)}" class="h-16 w-16 shrink-0 rounded-lg object-cover" />
    <div class="min-w-0 flex-1">
      <h2 class="truncate text-sm font-bold text-slate-800">${esc(item.nombre)}</h2>
      ${item.descripcion ? `<p class="mt-0.5 line-clamp-2 text-[11px] text-slate-500">${esc(item.descripcion)}</p>` : ''}
      <p class="mt-0.5 text-ms text-primary font-extrabold">${money(item.precio)} c/u</p>
    </div>
    <div class="flex items-center gap-2">
      <button type="button" class="flex h-7 w-7 items-center justify-center rounded-md bg-orange-500 text-sm font-bold text-white transition hover:bg-orange-200 disabled:opacity-40" data-action="minus" ${item.cantidad <= 1 ? 'disabled' : ''} aria-label="Restar unidad">−</button>
      <span class="w-7 text-center text-sm font-bold text-slate-700">${item.cantidad}</span>
      <button type="button" class="flex h-7 w-7 items-center justify-center rounded-md bg-orange-500 text-sm font-bold text-white transition hover:bg-orange-200 disabled:opacity-40" data-action="plus" ${item.cantidad >= item.stock ? 'disabled' : ''} aria-label="Sumar unidad">+</button>
    </div>
    <p class="gap-3 mt-1 text-xl font-extrabold text-primary">${money(item.precio * item.cantidad)}</p>
    <div class="flex items-center justify-between gap-4 sm:justify-end">
      <span class="text-sm font-extrabold text-primary sm:hidden">${money(item.precio * item.cantidad)}</span>
      <button type="button" class="flex h-8 w-12 items-center justify-center rounded-md bg-rose-600 text-white transition hover:bg-rose-700" data-action="remove" aria-label="Eliminar ${esc(item.nombre)}">
        <svg class="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>
  </article>
`;

const renderCart = (): void => {
  const items = getCarrito();
  const subtotal = carritoSubtotal();

  emptyState?.classList.toggle('hidden', items.length > 0);
  cartContent?.classList.toggle('hidden', items.length === 0);

  if (itemsContainer) {
    itemsContainer.innerHTML = items.map(itemTemplate).join('');
  }
  if (subtotalEl) subtotalEl.textContent = money(subtotal);
  if (shippingEl) shippingEl.textContent = money(ENVIO);
  if (totalEl) totalEl.textContent = money(subtotal + ENVIO);
};

const showCheckoutError = (text: string): void => {
  if (!checkoutError) return;
  checkoutError.textContent = text;
  checkoutError.classList.remove('hidden');
};

itemsContainer?.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>('[data-action]');
  if (!button) return;
  const card = button.closest<HTMLElement>('[data-item]');
  const id = Number(card?.dataset.item);
  if (!id) return;

  const item = getCarrito().find((entry) => entry.productoId === id);
  if (!item) return;

  switch (button.dataset.action) {
    case 'minus':
      actualizarCantidadCarrito(id, item.cantidad - 1);
      renderCart();
      break;
    case 'plus':
      if (item.cantidad >= item.stock) {
        showToast(`Stock máximo alcanzado (${item.stock} unidades).`, 'error');
        return;
      }
      actualizarCantidadCarrito(id, item.cantidad + 1);
      renderCart();
      break;
    case 'remove':
      removerDelCarrito(id);
      showToast('Producto eliminado del carrito.', 'info');
      renderCart();
      break;
    default:
      break;
  }
});

clearButton?.addEventListener('click', async () => {
  const confirmed = await confirmDialog(
    'Vaciar carrito',
    '¿Seguro que querés eliminar todos los productos del carrito?',
    'Vaciar carrito'
  );
  if (!confirmed) return;
  vaciarCarrito();
  renderCart();
  showToast('El carrito se vació correctamente.', 'info');
});

checkoutButton?.addEventListener('click', () => {
  if (getCarrito().length === 0) {
    showToast('Agregá al menos un producto antes de continuar.', 'error');
    return;
  }
  if (checkoutTotal) checkoutTotal.textContent = money(carritoSubtotal() + ENVIO);
  checkoutError?.classList.add('hidden');
  showStaticModal(checkoutModal);
});

checkoutForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  checkoutError?.classList.add('hidden');

  const phone = document.querySelector<HTMLInputElement>('#checkout-phone')?.value.trim() ?? '';
  const address =
    document.querySelector<HTMLTextAreaElement>('#checkout-address')?.value.trim() ?? '';
  const payment = document.querySelector<HTMLSelectElement>('#checkout-payment')?.value ?? '';
  const notes = document.querySelector<HTMLTextAreaElement>('#checkout-notes')?.value.trim() ?? '';

  if (!phone || !address || !payment) {
    showCheckoutError('Completá teléfono, dirección y método de pago.');
    return;
  }

  const user = getSession();
  if (!user) {
    showCheckoutError('Tu sesión expiró. Volvé a iniciar sesión.');
    return;
  }

  const cartItems = getCarrito();
  if (cartItems.length === 0) {
    showCheckoutError('El carrito está vacío.');
    return;
  }

  const total = carritoSubtotal() + ENVIO;
  const productos = await getProductos();
  const productoMap = new Map(productos.map((producto) => [producto.id, producto]));

  const order: Pedido = {
    id: `ORD-${Date.now()}`,
    fecha: new Date().toISOString(),
    estado: 'PENDIENTE',
    total,
    formaPago: payment as FormaPago,
    usuarioDto: user,
    telefono: phone,
    direccion: address,
    notas: notes,
    detalles: cartItems.map((item) => {
      const producto: Producto = productoMap.get(item.productoId) ?? {
        id: item.productoId,
        nombre: item.nombre,
        precio: item.precio,
        descripcion: item.descripcion,
        stock: item.stock,
        imagen: item.imagen,
        disponible: true,
        categoria: {
          id: 0,
          nombre: 'Sin categoría',
          descripcion: '',
          eliminado: false
        }
      };

      return {
        cantidad: item.cantidad,
        subtotal: item.precio * item.cantidad,
        producto
      };
    })
  };

  const button = checkoutForm.querySelector<HTMLButtonElement>('button[type="submit"]');
  if (button) {
    button.disabled = true;
    button.textContent = 'Confirmando...';
  }

  try {
    await createPedido(order);
    vaciarCarrito();
    refreshContadorCarrito();
    hideStaticModal(checkoutModal);
    showToast('¡Pedido confirmado con éxito!');
    navigate('/orders');
  } catch (error) {
    console.error(error);
    showCheckoutError('No se pudo confirmar el pedido. Intentá nuevamente.');
    if (button) {
      button.disabled = false;
      button.textContent = 'Confirmar Pedido';
    }
  }
});

wireStaticModal(checkoutModal);
renderCart();

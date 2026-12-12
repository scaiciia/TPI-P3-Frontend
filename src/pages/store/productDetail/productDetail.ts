import { getCategorias, getProductos } from '../../../utils/data';
import { agregarAlCarrito, getCarrito, refreshContadorCarrito } from '../../../utils/cart';
import { isAdmin } from '../../../utils/auth';
import { assetUrl, esc, money } from '../../../utils/format';
import { showToast } from '../../../components/toast';

const detail = document.querySelector<HTMLElement>('#product-detail');
const notFound = document.querySelector<HTMLElement>('#not-found');
const breadcrumbName = document.querySelector<HTMLElement>('#breadcrumb-name');

const image = document.querySelector<HTMLImageElement>('#product-image');
const name = document.querySelector<HTMLElement>('#product-name');
const price = document.querySelector<HTMLElement>('#product-price');
const status = document.querySelector<HTMLElement>('#product-status');
const description = document.querySelector<HTMLElement>('#product-description');
const stock = document.querySelector<HTMLElement>('#product-stock');

const qtyValue = document.querySelector<HTMLInputElement>('#qty-value');
const minus = document.querySelector<HTMLButtonElement>('#qty-minus');
const plus = document.querySelector<HTMLButtonElement>('#qty-plus');
const addButton = document.querySelector<HTMLButtonElement>('#add-to-cart');
const hint = document.querySelector<HTMLSpanElement>('#stock-hint');
const message = document.querySelector<HTMLParagraphElement>('#detail-message');

const showNotFound = (): void => {
  detail?.classList.add('hidden');
  notFound?.classList.remove('hidden');
  if (breadcrumbName) breadcrumbName.textContent = 'Producto no encontrado';
};

const init = async (): Promise<void> => {
  const params = new URLSearchParams(window.location.search);
  const id = Number(params.get('id'));
  const [productos, categorias] = await Promise.all([getProductos(), getCategorias()]);
  const producto = productos.find((item) => item.id === id && !item.eliminado);

  if (!producto) {
    showNotFound();
    return;
  }

  const categoria = categorias.find(
    (item) => item.id === producto.categoria.id && !item.eliminado
  );
  const disponible = producto.disponible && producto.stock > 0;
  const max = Math.max(0, producto.stock);
  let quantity = 1;

  const clampQuantity = (value: number): number => {
    if (!Number.isFinite(value)) return 1;
    return Math.min(Math.max(Math.trunc(value), 1), Math.max(1, max));
  };

  if (qtyValue) {
    qtyValue.min = '1';
    qtyValue.max = String(Math.max(1, max));
  }

  notFound?.classList.add('hidden');
  detail?.classList.remove('hidden');

  if (breadcrumbName) breadcrumbName.textContent = producto.nombre;
  if (image) {
    image.src = assetUrl(producto.imagen);
    image.alt = producto.nombre;
  }
  if (name) name.textContent = producto.nombre;
  if (price) price.textContent = money(producto.precio);
  if (description) description.textContent = producto.descripcion;
  if (stock) stock.textContent = `${producto.stock} unidades`;

  if (status) {
    status.className = disponible
      ? 'badge bg-emerald-500 text-white'
      : 'badge bg-slate-200 text-slate-600';
    status.textContent = disponible
      ? `Disponible (Stock: ${producto.stock})`
      : 'No disponible';
  }

  const updateControls = (syncInput = true): void => {
    if (qtyValue) {
      qtyValue.disabled = !disponible;
      if (syncInput) qtyValue.value = String(quantity);
    }
    if (minus) minus.disabled = quantity <= 1 || !disponible;
    if (plus) plus.disabled = quantity >= max || !disponible;
    if (addButton) addButton.disabled = !disponible;
    if (hint) {
      hint.textContent = disponible
        ? `Máximo ${producto.stock}`
        : 'Producto sin stock';
    }
  };

  updateControls();

  // El administrador no compra: main.ts oculta el bloque de compra.
  if (isAdmin()) return;

  minus?.addEventListener('click', () => {
    quantity = clampQuantity(quantity - 1);
    updateControls();
  });

  plus?.addEventListener('click', () => {
    quantity = clampQuantity(quantity + 1);
    updateControls();
  });

  qtyValue?.addEventListener('input', () => {
    if (qtyValue.value.trim() === '') return;
    const parsed = Number(qtyValue.value);
    if (!Number.isFinite(parsed)) return;
    quantity = clampQuantity(parsed);
    // Mientras se escribe no se reescribe el input para no mover el cursor.
    updateControls(false);
  });

  qtyValue?.addEventListener('change', () => {
    quantity = clampQuantity(Number(qtyValue.value));
    updateControls();
  });

  qtyValue?.addEventListener('blur', () => {
    quantity = clampQuantity(Number(qtyValue.value));
    updateControls();
  });

  addButton?.addEventListener('click', () => {
    if (!disponible) {
      showToast('Este producto no está disponible.', 'error');
      return;
    }

    quantity = clampQuantity(Number(qtyValue?.value ?? quantity));
    updateControls();

    const existing = getCarrito().find((item) => item.productoId === producto.id);
    const currentQty = existing?.cantidad ?? 0;
    if (currentQty + quantity > producto.stock) {
      showToast(`Solo hay ${producto.stock} unidades disponibles.`, 'error');
      if (hint) hint.textContent = `Stock insuficiente · ${producto.stock} disponibles`;
      return;
    }

    agregarAlCarrito(producto, quantity);
    refreshContadorCarrito();
    showToast(`Agregaste ${quantity} × ${esc(producto.nombre)} al carrito.`);
    if (message) {
      message.textContent = `✓ ${quantity} × ${producto.nombre} agregado al carrito.`;
      message.classList.remove('hidden');
    }
  });
};

void init();

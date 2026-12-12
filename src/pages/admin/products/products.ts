import { getCategorias, getProductos, saveProducto, deleteProducto } from '../../../utils/data';
import type { Categoria, Producto } from '../../../types';
import { assetUrl, esc, money } from '../../../utils/format';
import {
  confirmDialog,
  hideStaticModal,
  showStaticModal,
  wireStaticModal
} from '../../../components/modal';
import { showToast } from '../../../components/toast';

const tbody = document.querySelector<HTMLTableSectionElement>('#products-body');
const newButton = document.querySelector<HTMLButtonElement>('#new-product');

const modal = document.querySelector<HTMLElement>('#product-modal');
const form = document.querySelector<HTMLFormElement>('#product-form');
const modalTitle = document.querySelector<HTMLElement>('#product-modal-title');
const idInput = document.querySelector<HTMLInputElement>('#product-id');
const nameInput = document.querySelector<HTMLInputElement>('#product-name');
const descriptionInput =
  document.querySelector<HTMLTextAreaElement>('#product-description');
const priceInput = document.querySelector<HTMLInputElement>('#product-price');
const stockInput = document.querySelector<HTMLInputElement>('#product-stock');
const categorySelect = document.querySelector<HTMLSelectElement>('#product-category');
const imageInput = document.querySelector<HTMLInputElement>('#product-image');
const availableInput = document.querySelector<HTMLInputElement>('#product-available');
const errorBox = document.querySelector<HTMLParagraphElement>('#product-error');

let categorias: Categoria[] = [];
let productos: Producto[] = [];

const showError = (message: string): void => {
  if (!errorBox) return;
  errorBox.textContent = message;
  errorBox.classList.remove('hidden');
};

const renderTable = (): void => {
  if (!tbody) return;

  if (productos.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="py-10 text-center text-xs text-slate-400">
          No hay productos activos. Creá el primero con el botón “Nuevo Producto”.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = productos
    .map(
      (producto) => `
      <tr>
        <td class="font-semibold text-slate-700">${producto.id}</td>
        <td><img src="${assetUrl(producto.imagen)}" alt="" class="h-10 w-14 rounded-md object-cover" /></td>
        <td class="whitespace-nowrap font-semibold text-slate-700">${esc(producto.nombre)}</td>
        <td class="max-w-[180px] truncate text-xs text-slate-500" title="${esc(producto.descripcion)}">${esc(producto.descripcion)}</td>
        <td class="whitespace-nowrap text-xs font-semibold text-slate-600">${money(producto.precio)}</td>
        <td class="whitespace-nowrap text-xs text-slate-500">${esc(producto.categoria.nombre || 'Sin categoría')}</td>
        <td class="text-xs font-semibold text-slate-600">${producto.stock}</td>
        <td>
          ${
            producto.disponible
              ? '<span class="badge bg-emerald-500 text-white">Disponible</span>'
              : '<span class="badge bg-rose-100 text-rose-600">No disponible</span>'
          }
        </td>
        <td>
          <div class="flex justify-end gap-2">
            <button type="button" class="rounded-md bg-slate-200 px-3 py-1.5 text-[10px] font-bold text-slate-700 transition hover:bg-slate-300" data-edit="${producto.id}">Editar</button>
            <button type="button" class="rounded-md bg-rose-600 px-3 py-1.5 text-[10px] font-bold text-white transition hover:bg-rose-700" data-delete="${producto.id}">Eliminar</button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');
};

const renderCategoryOptions = (selectedId?: number): void => {
  if (!categorySelect) return;
  categorySelect.innerHTML = categorias
    .map(
      (categoria) =>
        `<option value="${categoria.id}" ${selectedId === categoria.id ? 'selected' : ''}>${esc(categoria.nombre)}</option>`
    )
    .join('');
};

const refresh = async (): Promise<void> => {
  const [categoriasRaw, productosRaw] = await Promise.all([getCategorias(), getProductos()]);
  categorias = categoriasRaw.filter((categoria) => !categoria.eliminado);
  productos = productosRaw.filter((producto) => !producto.eliminado);
  renderTable();
};

const openForm = (producto?: Producto): void => {
  if (categorias.length === 0) {
    showToast('Primero creá al menos una categoría activa.', 'error');
    return;
  }

  errorBox?.classList.add('hidden');
  if (idInput) idInput.value = producto ? String(producto.id) : '';
  if (nameInput) nameInput.value = producto?.nombre ?? '';
  if (descriptionInput) descriptionInput.value = producto?.descripcion ?? '';
  if (priceInput) priceInput.value = producto ? String(producto.precio) : '';
  if (stockInput) stockInput.value = producto ? String(producto.stock) : '';
  if (imageInput) imageInput.value = producto?.imagen ?? '';
  if (availableInput) availableInput.checked = producto?.disponible ?? true;
  if (modalTitle) {
    modalTitle.textContent = producto ? 'Editar Producto' : 'Nuevo Producto';
  }

  renderCategoryOptions(producto?.categoria.id ?? categorias[0]?.id);
  showStaticModal(modal);
};

newButton?.addEventListener('click', () => openForm());

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorBox?.classList.add('hidden');

  const id = Number(idInput?.value) || undefined;
  const nombre = nameInput?.value.trim() ?? '';
  const descripcion = descriptionInput?.value.trim() ?? '';
  const precio = Number(priceInput?.value);
  const stock = Number(stockInput?.value);
  const idCategoria = Number(categorySelect?.value);
  const imagen = imageInput?.value.trim() ?? '';
  const disponible = availableInput?.checked ?? true;

  const categoriaSeleccionada = categorias.find(
    (categoria) => categoria.id === idCategoria
  );

  const error = ((): string => {
    if (!nombre || !descripcion || !imagen) return 'Completá nombre, descripción e imagen.';
    if (!Number.isFinite(precio) || precio <= 0) return 'El precio debe ser mayor a 0.';
    if (!Number.isFinite(stock) || stock < 0 || !Number.isInteger(stock))
      return 'El stock debe ser un número entero mayor o igual a 0.';
    if (!categoriaSeleccionada) return 'Seleccioná una categoría existente.';
    return '';
  })();

  if (error || !categoriaSeleccionada) {
    showError(error);
    return;
  }

  await saveProducto({
    id,
    nombre,
    descripcion,
    precio,
    stock,
    imagen,
    disponible,
    categoria: categoriaSeleccionada
  });

  hideStaticModal(modal);
  showToast(id ? 'Producto actualizado correctamente.' : 'Producto creado correctamente.');
  void refresh();
});

tbody?.addEventListener('click', async (event) => {
  const target = event.target as Element;
  const editButton = target.closest<HTMLButtonElement>('[data-edit]');
  const deleteButton = target.closest<HTMLButtonElement>('[data-delete]');

  if (editButton) {
    const id = Number(editButton.dataset.edit);
    const producto = productos.find((item) => item.id === id);
    if (producto) openForm(producto);
    return;
  }

  if (deleteButton) {
    const id = Number(deleteButton.dataset.delete);
    const producto = productos.find((item) => item.id === id);
    if (!producto) return;

    const confirmed = await confirmDialog(
      'Eliminar producto',
      `¿Seguro que querés eliminar el producto “${esc(producto.nombre)}”? Se ocultará del catálogo activo.`,
      'Eliminar'
    );
    if (!confirmed) return;

    await deleteProducto(id);
    showToast('Producto eliminado correctamente.', 'info');
    void refresh();
  }
});

wireStaticModal(modal);
void refresh();

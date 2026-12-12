import { getCategorias, getProductos } from '../../../utils/data';
import type { Categoria, Producto } from '../../../types';
import { assetUrl, esc, money, normalizarTexto } from '../../../utils/format';

type SortValue = 'nombre-asc' | 'nombre-desc' | 'precio-asc' | 'precio-desc';

const searchInput = document.querySelector<HTMLInputElement>('#search-input');
const sortSelect = document.querySelector<HTMLSelectElement>('#sort-select');
const categorySelect = document.querySelector<HTMLSelectElement>('#category-select');
const categoryList = document.querySelector<HTMLDivElement>('#category-list');
const grid = document.querySelector<HTMLDivElement>('#product-grid');
const emptyState = document.querySelector<HTMLDivElement>('#empty-state');
const count = document.querySelector<HTMLSpanElement>('#product-count');
const title = document.querySelector<HTMLHeadingElement>('#catalog-title');

let categorias: Categoria[] = [];
let productos: Producto[] = [];
let selectedCategory: number | 'all' = 'all';
let query = '';
let sort: SortValue = 'nombre-asc';

const categoryName = (idCategoria: number): string =>
  categorias.find((categoria) => categoria.id === idCategoria)?.nombre ?? 'Sin categoría';

const renderSidebar = (): void => {
  if (!categoryList) return;

  const buttonClass = (active: boolean): string =>
    `flex w-full items-center gap-2.5 border-l-2 px-4 py-2 text-left text-xs transition ${
      active
        ? 'border-primary bg-orange-50 font-semibold text-primary'
        : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-primary'
    }`;

  categoryList.innerHTML = `
    <button type="button" class="${buttonClass(selectedCategory === 'all')}" data-category="all">
      <span class="flex h-5 w-5 items-center justify-center text-[10px]" aria-hidden="true">📦</span>
      <span>Todas las categorías</span>
    </button>
    ${categorias
      .map(
        (categoria) => `
        <button type="button" class="${buttonClass(selectedCategory === categoria.id)}" data-category="${categoria.id}">
          <span class="flex h-5 w-5 items-center justify-center text-[10px]" aria-hidden="true">📁</span>
          <span class="truncate">${esc(categoria.nombre)}</span>
        </button>
      `
      )
      .join('')}
  `;
};

const renderCategoryOptions = (): void => {
  if (!categorySelect) return;
  categorySelect.innerHTML = `
    <option value="all">Todas las categorías</option>
    ${categorias
      .map((categoria) => `<option value="${categoria.id}">${esc(categoria.nombre)}</option>`)
      .join('')}
  `;
  categorySelect.value = String(selectedCategory);
};

const visibleProducts = (): Producto[] => {
  const term = normalizarTexto(query);
  const result = productos.filter((producto) => {
    const matchesCategory =
      selectedCategory === 'all' || producto.categoria.id === selectedCategory;
    const matchesQuery =
      !term ||
      normalizarTexto(producto.nombre).includes(term) ||
      normalizarTexto(producto.descripcion).includes(term);
    return matchesCategory && matchesQuery;
  });

  return [...result].sort((a, b) => {
    switch (sort) {
      case 'nombre-desc':
        return b.nombre.localeCompare(a.nombre, 'es');
      case 'precio-asc':
        return a.precio - b.precio;
      case 'precio-desc':
        return b.precio - a.precio;
      default:
        return a.nombre.localeCompare(b.nombre, 'es');
    }
  });
};

const renderProducts = (): void => {
  if (!grid) return;
  const items = visibleProducts();

  grid.innerHTML = items
    .map(
      (producto) => `
      <a href="/src/pages/store/productDetail/productDetail.html?id=${producto.id}" class="group card overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-xl">
        <div class="h-44 overflow-hidden bg-slate-100">
          <img src="${assetUrl(producto.imagen)}" alt="${esc(producto.nombre)}" class="h-full w-full object-cover transition duration-300 group-hover:scale-105" loading="lazy" />
        </div>
        <div class="p-4">
          <p class="text-[10px] font-medium text-slate-400">${esc(producto.categoria.nombre || 'Sin categoría')}</p>
          <h2 class="mt-0.5 line-clamp-1 text-sm font-bold text-slate-800">${esc(producto.nombre)}</h2>
          <p class="mt-1 line-clamp-2 min-h-[32px] text-[11px] leading-4 text-slate-500">${esc(producto.descripcion)}</p>
          <div class="mt-3 flex items-center justify-between gap-2">
            <span class="text-lg font-extrabold text-primary">${money(producto.precio)}</span>
            <span class="badge bg-emerald-500 text-white">Disponible</span>
          </div>
        </div>
      </a>
    `
    )
    .join('');

  emptyState?.classList.toggle('hidden', items.length > 0);
  grid.classList.toggle('hidden', items.length === 0);
  if (count) count.textContent = `${items.length} producto${items.length === 1 ? '' : 's'}`;
  if (title) {
    title.textContent =
      selectedCategory === 'all' ? 'Todos los Productos' : categoryName(selectedCategory);
  }
};

const refresh = (): void => {
  renderSidebar();
  renderProducts();
  if (categorySelect) categorySelect.value = String(selectedCategory);
};

const init = async (): Promise<void> => {
  const [categoriasRaw, productosRaw] = await Promise.all([getCategorias(), getProductos()]);
  categorias = categoriasRaw.filter((categoria) => !categoria.eliminado);
  productos = productosRaw.filter((producto) => !producto.eliminado && producto.disponible);

  renderCategoryOptions();
  refresh();
};

categoryList?.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>('[data-category]');
  if (!button) return;
  const value = button.dataset.category;
  if (!value) return;
  selectedCategory = value === 'all' ? 'all' : Number(value);
  refresh();
});

searchInput?.addEventListener('input', () => {
  query = searchInput.value;
  renderProducts();
});

sortSelect?.addEventListener('change', () => {
  sort = (sortSelect.value as SortValue) || 'nombre-asc';
  renderProducts();
});

categorySelect?.addEventListener('change', () => {
  const value = categorySelect.value;
  selectedCategory = value === 'all' ? 'all' : Number(value);
  refresh();
});

void init();

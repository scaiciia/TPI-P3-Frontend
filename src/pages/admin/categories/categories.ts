import { getCategorias, saveCategoria, deleteCategoria } from '../../../utils/data';
import type { Categoria } from '../../../types';
import { assetUrl, esc } from '../../../utils/format';
import {
  confirmDialog,
  hideStaticModal,
  showStaticModal,
  wireStaticModal
} from '../../../components/modal';
import { showToast } from '../../../components/toast';

const tbody = document.querySelector<HTMLTableSectionElement>('#categories-body');
const newButton = document.querySelector<HTMLButtonElement>('#new-category');

const modal = document.querySelector<HTMLElement>('#category-modal');
const form = document.querySelector<HTMLFormElement>('#category-form');
const modalTitle = document.querySelector<HTMLElement>('#category-modal-title');
const idInput = document.querySelector<HTMLInputElement>('#category-id');
const nameInput = document.querySelector<HTMLInputElement>('#category-name');
const descriptionInput =
  document.querySelector<HTMLTextAreaElement>('#category-description');
const imageInput = document.querySelector<HTMLInputElement>('#category-image');
const errorBox = document.querySelector<HTMLParagraphElement>('#category-error');

let categorias: Categoria[] = [];

const showError = (message: string): void => {
  if (!errorBox) return;
  errorBox.textContent = message;
  errorBox.classList.remove('hidden');
};

const renderTable = (): void => {
  if (!tbody) return;

  if (categorias.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="py-10 text-center text-xs text-slate-400">
          No hay categorías activas. Creá la primera con el botón “Nueva Categoría”.
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = categorias
    .map(
      (categoria) => `
      <tr>
        <td class="font-semibold text-slate-700">${categoria.id}</td>
        <td><img src="${assetUrl(categoria.imagen)}" alt="" class="h-10 w-14 rounded-md object-cover" /></td>
        <td class="font-semibold text-slate-700">${esc(categoria.nombre)}</td>
        <td class="max-w-xs text-xs text-slate-500">${esc(categoria.descripcion)}</td>
        <td>
          <div class="flex justify-end gap-2">
            <button type="button" class="rounded-md bg-slate-200 px-3 py-1.5 text-[10px] font-bold text-slate-700 transition hover:bg-slate-300" data-edit="${categoria.id}">Editar</button>
            <button type="button" class="rounded-md bg-rose-600 px-3 py-1.5 text-[10px] font-bold text-white transition hover:bg-rose-700" data-delete="${categoria.id}">Eliminar</button>
          </div>
        </td>
      </tr>
    `
    )
    .join('');
};

const refresh = async (): Promise<void> => {
  categorias = (await getCategorias()).filter((categoria) => !categoria.eliminado);
  renderTable();
};

const openForm = (categoria?: Categoria): void => {
  errorBox?.classList.add('hidden');
  if (idInput) idInput.value = categoria ? String(categoria.id) : '';
  if (nameInput) nameInput.value = categoria?.nombre ?? '';
  if (descriptionInput) descriptionInput.value = categoria?.descripcion ?? '';
  if (imageInput) imageInput.value = categoria?.imagen ?? '';
  if (modalTitle) {
    modalTitle.textContent = categoria ? 'Editar Categoría' : 'Nueva Categoría';
  }
  showStaticModal(modal);
};

newButton?.addEventListener('click', () => openForm());

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorBox?.classList.add('hidden');

  const id = Number(idInput?.value) || undefined;
  const nombre = nameInput?.value.trim() ?? '';
  const descripcion = descriptionInput?.value.trim() ?? '';
  const imagen = imageInput?.value.trim() ?? '';

  if (!nombre || !descripcion) {
    showError('Completá nombre y descripción.');
    return;
  }

  await saveCategoria({ id, nombre, descripcion, imagen: imagen || undefined });
  hideStaticModal(modal);
  showToast(id ? 'Categoría actualizada correctamente.' : 'Categoría creada correctamente.');
  void refresh();
});

tbody?.addEventListener('click', async (event) => {
  const target = event.target as Element;
  const editButton = target.closest<HTMLButtonElement>('[data-edit]');
  const deleteButton = target.closest<HTMLButtonElement>('[data-delete]');

  if (editButton) {
    const id = Number(editButton.dataset.edit);
    const categoria = categorias.find((item) => item.id === id);
    if (categoria) openForm(categoria);
    return;
  }

  if (deleteButton) {
    const id = Number(deleteButton.dataset.delete);
    const categoria = categorias.find((item) => item.id === id);
    if (!categoria) return;

    const confirmed = await confirmDialog(
      'Eliminar categoría',
      `¿Seguro que querés eliminar la categoría “${esc(categoria.nombre)}”? Los productos asociados conservarán su información.`,
      'Eliminar'
    );
    if (!confirmed) return;

    await deleteCategoria(id);
    showToast('Categoría eliminada correctamente.', 'info');
    void refresh();
  }
});

wireStaticModal(modal);
void refresh();

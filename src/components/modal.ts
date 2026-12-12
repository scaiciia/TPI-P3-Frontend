interface ModalOptions {
  panelClass?: string;
  onClose?: () => void;
}

let activeClose: (() => void) | null = null;
let escapeHandler: ((event: KeyboardEvent) => void) | null = null;

/** Abre un modal que ya existe en el HTML (por ejemplo, el del carrito). */
export function showStaticModal(modal: HTMLElement | null): void {
  if (!modal) return;
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

/** Cierra un modal declarado en el HTML. */
export function hideStaticModal(modal: HTMLElement | null): void {
  if (!modal) return;
  modal.classList.add('hidden');
  document.body.style.overflow = '';
}

/**
 * Conecta el cierre de un modal estático: click en el fondo y en cualquier
 * elemento con el atributo data-modal-close.
 */
export function wireStaticModal(modal: HTMLElement | null): void {
  if (!modal) return;

  modal.addEventListener('click', (event) => {
    if (event.target === modal) hideStaticModal(modal);
  });

  modal.querySelectorAll('[data-modal-close]').forEach((button) => {
    button.addEventListener('click', () => hideStaticModal(modal));
  });
}

/** Modal genérico para contenido dinámico (detalle de pedido, confirmaciones). */
export function openModal(content: string, options: ModalOptions = {}): HTMLElement | null {
  const root = document.querySelector<HTMLDivElement>('#modal-root');
  if (!root) return null;

  if (activeClose) activeClose();
  document.body.style.overflow = 'hidden';

  root.innerHTML = `
    <div class="modal-backdrop" data-modal-backdrop>
      <div class="modal-panel animate-in ${options.panelClass ?? 'max-w-md'}" role="dialog" aria-modal="true">
        ${content}
      </div>
    </div>
  `;

  const backdrop = root.querySelector<HTMLElement>('[data-modal-backdrop]');
  const close = (): void => {
    if (!root.innerHTML) return;
    root.innerHTML = '';
    document.body.style.overflow = '';
    if (escapeHandler) {
      document.removeEventListener('keydown', escapeHandler);
      escapeHandler = null;
    }
    activeClose = null;
    options.onClose?.();
  };

  activeClose = close;
  escapeHandler = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') close();
  };
  document.addEventListener('keydown', escapeHandler);

  backdrop?.addEventListener('click', (event) => {
    if (event.target === backdrop) close();
  });

  root.querySelectorAll('[data-modal-close]').forEach((button) => {
    button.addEventListener('click', close);
  });

  return root.querySelector<HTMLElement>('.modal-panel');
}

export function closeModal(): void {
  activeClose?.();
}

export function confirmDialog(
  title: string,
  message: string,
  confirmLabel = 'Eliminar',
  danger = true
): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value: boolean): void => {
      if (settled) return;
      settled = true;
      resolve(value);
      closeModal();
    };

    const panel = openModal(
      `
      <div class="flex items-start justify-between gap-4">
        <div>
          <h3 class="text-lg font-bold text-slate-800">${title}</h3>
          <p class="mt-2 text-sm leading-relaxed text-slate-500">${message}</p>
        </div>
        <button type="button" class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600" data-modal-close aria-label="Cerrar">✕</button>
      </div>
      <div class="mt-6 flex justify-end gap-2">
        <button type="button" class="btn-secondary" data-cancel>Cancelar</button>
        <button type="button" class="${danger ? 'btn-danger' : 'btn-primary'}" data-confirm>${confirmLabel}</button>
      </div>
      `,
      { onClose: () => finish(false) }
    );

    panel?.querySelector('[data-cancel]')?.addEventListener('click', () => finish(false));
    panel?.querySelector('[data-confirm]')?.addEventListener('click', () => finish(true));
  });
}

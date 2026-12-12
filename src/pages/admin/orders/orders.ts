import { getPedidos, updatePedidoEstado } from '../../../utils/data';
import type { DetallePedido, EstadoPedido, Pedido } from '../../../types';
import {
  assetUrl,
  esc,
  estadoContador,
  formatDate,
  money
} from '../../../utils/format';
import { closeModal, openModal } from '../../../components/modal';
import { showToast } from '../../../components/toast';

const ESTADOS: EstadoPedido[] = ['PENDIENTE', 'EN_PREPARACION', 'ENTREGADO', 'CANCELADO'];

const list = document.querySelector<HTMLDivElement>('#admin-orders-list');
const filterSelect = document.querySelector<HTMLSelectElement>('#admin-orders-filter');

let pedidos: Pedido[] = [];
let filter: EstadoPedido | 'TODOS' = 'TODOS';

const productName = (detalle: DetallePedido): string =>
  detalle.producto?.nombre || `Producto #${detalle.producto?.id ?? ''}`;

const productImage = (detalle: DetallePedido): string =>
  assetUrl(detalle.producto?.imagen);

const customerName = (pedido: Pedido): string => {
  const user = pedido.usuarioDto;
  const fullName = `${user?.nombre ?? ''} ${user?.apellido ?? ''}`.trim();
  return fullName || user?.mail || `Usuario #${user?.id ?? ''}`;
};

const subtotalOf = (pedido: Pedido): number =>
  pedido.detalles.reduce((total, detalle) => total + Number(detalle.subtotal || 0), 0);

const renderCards = (): void => {
  if (!list) return;

  const visible =
    filter === 'TODOS' ? pedidos : pedidos.filter((pedido) => pedido.estado === filter);

  if (visible.length === 0) {
    list.innerHTML = `
      <div class="card px-6 py-14 text-center">
        <p class="text-5xl" aria-hidden="true">📭</p>
        <h2 class="mt-4 text-base font-bold text-slate-700">No hay pedidos para mostrar</h2>
        <p class="mt-1 text-sm text-slate-500">
          ${pedidos.length === 0 ? 'Todavía no se registraron pedidos en el sistema.' : 'Probá con otro estado.'}
        </p>
      </div>
    `;
    return;
  }

  list.innerHTML = visible
    .map((pedido) => {
      const count = pedido.detalles.reduce((total, detalle) => total + detalle.cantidad, 0);
      return `
        <button type="button" class="card w-full p-4 text-left transition hover:-translate-y-0.5 hover:shadow-xl" data-order-id="${esc(pedido.id)}">
          <div class="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <p class="text-sm font-bold text-slate-800">Pedido #${esc(pedido.id)}</p>
              <p class="mt-1 text-[10px] text-slate-500">Cliente: ${esc(customerName(pedido))}</p>
              <p class="mt-1 flex items-center gap-1.5 text-[10px] text-slate-400">
                ${esc(formatDate(pedido.fecha))}
              </p>
            </div>
            ${estadoContador(pedido.estado)}
          </div>
          <div class="flex items-center justify-between pt-3">
            <span class="flex items-center gap-1.5 text-[10px] text-slate-400">
              ${count} producto(s)
            </span>
            <span class="text-base font-extrabold text-primary">${money(pedido.total)}</span>
          </div>
        </button>
      `;
    })
    .join('');
};

const openOrderDetail = (pedido: Pedido): void => {
  const subtotal = subtotalOf(pedido);
  const envio = Math.max(pedido.total - subtotal, 0);

  const panel = openModal(
    `
    <div class="flex items-start justify-between gap-4 border-b border-slate-100 pb-2">
      <div class="flex items-center py-2">
        <h2 class="text-base font-bold text-slate-800">Detalle del Pedido #${esc(pedido.id)}</h2>
      </div>
      <div class="flex items-center gap-2">
        ${estadoContador(pedido.estado)}
        <button type="button" data-modal-close class="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Cerrar">✕</button>
      </div>
    </div>

    <dl class="mt-4 space-y-1.5 text-[11px] text-slate-600 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
      <div class="flex gap-2"><dt class="font-semibold">Cliente:</dt><dd>${esc(customerName(pedido))}</dd></div>
      <div class="flex gap-2"><dt class="font-semibold">Fecha:</dt><dd>${esc(formatDate(pedido.fecha))}</dd></div>
      <div class="flex gap-2"><dt class="font-semibold">Teléfono:</dt><dd>${esc(pedido.telefono || 'No informado')}</dd></div>
      <div class="flex gap-2"><dt class="font-semibold">Dirección:</dt><dd>${esc(pedido.direccion || 'No informada')}</dd></div>
      <div class="flex gap-2"><dt class="font-semibold">Método de pago:</dt><dd>${esc(pedido.formaPago)}</dd></div>
    </dl>

    <h3 class="mt-5 text-xs font-bold text-slate-700">Productos:</h3>
    <div class="mt-2 space-y-2">
      ${pedido.detalles
        .map(
          (detalle) => `
          <div class="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
            <img src="${productImage(detalle)}" alt="" class="h-9 w-9 rounded-md object-cover" />
            <div class="min-w-0 flex-1">
              <p class="truncate text-[11px] font-semibold text-slate-700">${esc(productName(detalle))}</p>
              <p class="text-[10px] text-slate-400">Cantidad: ${detalle.cantidad} × ${money(detalle.subtotal / detalle.cantidad)}</p>
            </div>
            <span class="text-[11px] font-bold text-primary">${money(detalle.subtotal)}</span>
          </div>
        `
        )
        .join('')}
    </div>

    <dl class="mt-4 space-y-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-[11px]">
      <div class="flex justify-between text-slate-500"><dt>Subtotal</dt><dd>${money(subtotal)}</dd></div>
      <div class="flex justify-between text-slate-500"><dt>Envío</dt><dd>${money(envio)}</dd></div>
      <div class="flex justify-between border-t border-primary/40 pt-2 text-sm">
        <dt class="font-bold text-slate-700">Total:</dt><dd class="font-extrabold text-primary">${money(pedido.total)}</dd>
      </div>
    </dl>

    <div class="mt-4">
      <label for="admin-order-status" class="label">Cambiar Estado</label>
      <select id="admin-order-status" class="select">
        ${ESTADOS.map(
          (estado) => `<option value="${estado}" ${pedido.estado === estado ? 'selected' : ''}>${estado}</option>`
        ).join('')}
      </select>
    </div>

    <button type="button" id="update-status" class="btn-success mt-4 w-full">Actualizar Estado</button>
    `,
    { panelClass: 'max-w-lg' }
  );

  panel?.querySelector<HTMLButtonElement>('#update-status')?.addEventListener('click', async () => {
    const select = panel.querySelector<HTMLSelectElement>('#admin-order-status');
    const newState = select?.value as EstadoPedido;
    if (!newState || newState === pedido.estado) {
      showToast('El pedido ya se encuentra en ese estado.', 'info');
      return;
    }

    await updatePedidoEstado(pedido.id, newState);
    closeModal();
    showToast(`Pedido #${pedido.id} actualizado a ${newState}.`);
    renderCards();
  });
};

const init = async (): Promise<void> => {
  pedidos = [...(await getPedidos())].sort(
    (a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime()
  );
  renderCards();
};

filterSelect?.addEventListener('change', () => {
  filter = filterSelect.value as EstadoPedido | 'TODOS';
  renderCards();
});

list?.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>('[data-order-id]');
  if (!button) return;
  const order = pedidos.find((pedido) => String(pedido.id) === button.dataset.orderId);
  if (order) openOrderDetail(order);
});

void init();

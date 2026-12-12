import { getPedidos } from '../../../utils/data';
import { getSession } from '../../../utils/auth';
import type { DetallePedido, EstadoPedido, Pedido } from '../../../types';
import {
  assetUrl,
  esc,
  estadoContador,
  estadoNota,
  formatDate,
  money
} from '../../../utils/format';
import { openModal } from '../../../components/modal';

const ESTADOS: EstadoPedido[] = ['PENDIENTE', 'EN_PREPARACION', 'ENTREGADO', 'CANCELADO'];

const filterSelect = document.querySelector<HTMLSelectElement>('#orders-filter');
const list = document.querySelector<HTMLDivElement>('#client-orders-list');

let myOrders: Pedido[] = [];
let filter: EstadoPedido | 'TODOS' = 'TODOS';

const productName = (detalle: DetallePedido): string =>
  detalle.producto?.nombre || `Producto #${detalle.producto?.id ?? ''}`;

const productImage = (detalle: DetallePedido): string =>
  assetUrl(detalle.producto?.imagen);

const orderSubtotal = (pedido: Pedido): number =>
  pedido.detalles.reduce((total, detalle) => total + Number(detalle.subtotal || 0), 0);

const renderOrderCard = (pedido: Pedido): string => {
  const details = pedido.detalles.slice(0, 3);
  const rest = pedido.detalles.length - details.length;
  const count = pedido.detalles.reduce((total, detalle) => total + detalle.cantidad, 0);

  return `
    <button type="button" class="card w-full p-4 text-left transition hover:-translate-y-0.5 hover:shadow-xl" data-order-id="${esc(pedido.id)}">
      <div class="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <p class="text-sm font-bold text-slate-800">Pedido #${esc(pedido.id)}</p>
          <p class="mt-1 flex items-center gap-1.5 text-[10px] text-slate-400">
            <span aria-hidden="true">📅</span>${esc(formatDate(pedido.fecha))}
          </p>
        </div>
        ${estadoContador(pedido.estado)}
      </div>

      <div class="space-y-1 py-3 text-[11px] text-slate-400">
        ${details
          .map(
            (detalle) => `
            <p><span>• ${esc(productName(detalle))}</span> (x${detalle.cantidad})</p>
          `
          )
          .join('')}
        ${rest > 0 ? `<p>• ${rest} producto${rest === 1 ? '' : 's'} más</p>` : ''}
      </div>

      <div class="flex items-center justify-between border-t border-slate-100 pt-3">
        <span class="flex items-center gap-1.5 text-[10px] text-slate-400">
          <span aria-hidden="true">📦</span>${count} producto${count === 1 ? '' : 's'}
        </span>
        <span class="text-base font-extrabold text-primary">${money(pedido.total)}</span>
      </div>
    </button>
  `;
};

const renderList = (): void => {
  if (!list) return;

  const orders =
    filter === 'TODOS' ? myOrders : myOrders.filter((order) => order.estado === filter);

  if (orders.length === 0) {
    list.innerHTML = `
      <div class="card px-6 py-14 text-center">
        <p class="text-5xl" aria-hidden="true">🧾</p>
        <h2 class="mt-4 text-base font-bold text-slate-700">
          ${myOrders.length === 0 ? 'Todavía no tenés pedidos' : 'No hay pedidos con ese estado'}
        </h2>
        <p class="mt-1 text-sm text-slate-500">
          ${myOrders.length === 0 ? 'Cuando confirmes una compra, vas a poder seguirla desde acá.' : 'Probá seleccionando otro estado.'}
        </p>
        ${myOrders.length === 0 ? '<a href="/src/pages/store/home/home.html" class="btn-primary mt-6">Explorar productos</a>' : ''}
      </div>
    `;
    return;
  }

  list.innerHTML = orders.map(renderOrderCard).join('');
};

const openOrderDetail = (pedido: Pedido): void => {
  const subtotal = orderSubtotal(pedido);
  const envio = Math.max(pedido.total - subtotal, 0);
  const count = pedido.detalles.reduce((total, detalle) => total + detalle.cantidad, 0);

  openModal(
    `
    <div class="flex items-start justify-end gap-4 border-b border-slate-100 pb-2">
      <div class="flex items-center">
        <button type="button" data-modal-close class="rounded-lg py-1.5 px-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Cerrar">✕</button>
      </div>
    </div>
    <div class="flex flex-col items-center gap-2 mt-4 rounded-xl border border-blue-100 bg-blue-50/50 p-4">
        <h2 class="text-base font-bold text-slate-800">Pedido #${esc(pedido.id)}</h2>
        ${estadoContador(pedido.estado)}
        <p class="mt-1 flex items-center gap-1.5 text-[10px] text-slate-400">
          <span aria-hidden="true">📅</span>${esc(formatDate(pedido.fecha))}
        </p>
    </div>

    <div class="mt-4 rounded-xl border border-blue-100 bg-blue-50/50 p-4">
      <h3 class="flex items-center gap-2 text-xs font-bold text-slate-700"><span aria-hidden="true">📍</span>Información de Entrega</h3>
      <dl class="mt-3 space-y-1.5 text-[11px] text-slate-600">
        <div class="flex gap-2"><dt class="font-semibold">Dirección:</dt><dd>${esc(pedido.direccion || 'No informada')}</dd></div>
        <div class="flex gap-2"><dt class="font-semibold">Teléfono:</dt><dd>${esc(pedido.telefono || 'No informado')}</dd></div>
        <div class="flex gap-2"><dt class="font-semibold">Método de pago:</dt><dd>💳 ${esc(pedido.formaPago)}</dd></div>
      </dl>
    </div>

    <h3 class="mt-5 flex items-center gap-2 text-xs font-bold text-slate-700"><span aria-hidden="true">🛍️</span>Productos</h3>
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
            <span class="text-sm font-bold text-primary">${money(detalle.subtotal)}</span>
          </div>
        `
        )
        .join('')}
    </div>

    <dl class="mt-4 space-y-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-[11px]">
      <div class="flex justify-between text-slate-500"><dt>Subtotal</dt><dd>${money(subtotal)}</dd></div>
      <div class="flex justify-between text-slate-500"><dt>Envío</dt><dd>${money(envio)}</dd></div>
      <div class="flex justify-between border-t-2 border-primary/40 pt-2 text-sm">
        <dt class="font-bold text-slate-700 text-lg">Total:</dt><dd class="font-extrabold text-primary">${money(pedido.total)}</dd>
      </div>
    </dl>

    ${pedido.notas ? `<p class="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[10px] text-slate-500"><span class="font-semibold">Notas:</span> ${esc(pedido.notas)}</p>` : ''}
    ${estadoNota(pedido.estado)}
    `,
    { panelClass: 'max-w-lg' }
  );
};

const init = async (): Promise<void> => {
  const session = getSession();
  if (!session) return;

  const pedidos = await getPedidos();

  myOrders = pedidos
    .filter((pedido) => String(pedido.usuarioDto?.id) === String(session.id))
    .sort((a, b) => new Date(b.fecha).getTime() - new Date(a.fecha).getTime());

  renderList();
};

filterSelect?.addEventListener('change', () => {
  filter = filterSelect.value as EstadoPedido | 'TODOS';
  renderList();
});

list?.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>('[data-order-id]');
  if (!button) return;
  const order = myOrders.find((pedido) => String(pedido.id) === button.dataset.orderId);
  if (order) openOrderDetail(order);
});

void init();

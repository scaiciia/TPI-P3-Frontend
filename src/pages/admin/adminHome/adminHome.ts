import { getCategorias, getPedidos, getProductos } from '../../../utils/data';
import type { EstadoPedido } from '../../../types';
import { estadoContador, money } from '../../../utils/format';

const ESTADOS: EstadoPedido[] = ['PENDIENTE', 'EN_PREPARACION', 'ENTREGADO', 'CANCELADO'];

const setText = (selector: string, value: string | number): void => {
  const element = document.querySelector<HTMLElement>(selector);
  if (element) element.textContent = String(value);
};

const init = async (): Promise<void> => {
  const [categorias, productos, pedidos] = await Promise.all([
    getCategorias(),
    getProductos(),
    getPedidos()
  ]);

  const categoriasActivas = categorias.filter((categoria) => !categoria.eliminado);
  const categoriasInactivas = categorias.filter((categoria) => categoria.eliminado);
  const productosActivos = productos.filter((producto) => !producto.eliminado);
  const productosDisponibles = productosActivos.filter((producto) => producto.disponible);
  const productosNoDisponibles = productosActivos.filter((producto) => !producto.disponible);
  const productosInactivos = productos.filter((producto) => producto.eliminado);
  const totalFacturado = pedidos
    .filter((pedido) => pedido.estado === 'ENTREGADO')
    .reduce((total, pedido) => total + Number(pedido.total || 0), 0);

  setText('#stat-categorias', categoriasActivas.length);
  setText('#stat-productos', productosActivos.length);
  setText('#stat-pedidos', pedidos.length);
  setText('#stat-disponibles', productosDisponibles.length);

  setText('#resumen-categorias', categoriasActivas.length);
  setText(
    '#resumen-categorias-baja',
    `${categoriasInactivas.length} dada${categoriasInactivas.length === 1 ? '' : 's'} de baja`
  );

  setText('#resumen-productos', productosActivos.length);
  setText(
    '#resumen-productos-detalle',
    `${productosDisponibles.length} disponibles · ${productosNoDisponibles.length} no disponibles · ${productosInactivos.length} eliminados`
  );
  setText('#resumen-facturado', money(totalFacturado));

  const estadosContainer = document.querySelector<HTMLDivElement>('#resumen-estados');
  if (estadosContainer) {
    estadosContainer.innerHTML = ESTADOS.map((estado) => {
      const count = pedidos.filter((pedido) => pedido.estado === estado).length;
      const percent = pedidos.length === 0 ? 0 : Math.round((count / pedidos.length) * 100);
      return `
        <div class="flex items-center gap-3">
          <div class="w-24 shrink-0">${estadoContador(estado)}</div>
          <div class="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
            <div class="h-full rounded-full bg-gradient-to-r from-orange-400 to-primary" style="width:${percent}%"></div>
          </div>
          <span class="w-8 text-right text-xs font-bold text-slate-600">${count}</span>
        </div>
      `;
    }).join('');
  }
};

void init();

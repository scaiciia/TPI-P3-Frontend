import type { EstadoPedido } from '../types';

export function esc(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export function money(value: number | null | undefined): string {
  const amount = Number(value ?? 0);
  return `$${(Number.isFinite(amount) ? amount : 0).toFixed(2)}`;
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return `${date.toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })}, ${date.toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })}`;
}

export function shortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('es-AR');
}

export function estadoContador(estado: EstadoPedido): string {
  const styles: Record<EstadoPedido, string> = {
    PENDIENTE: 'bg-amber-100 text-amber-700',
    EN_PREPARACION: 'bg-blue-100 text-blue-700',
    ENTREGADO: 'bg-emerald-100 text-emerald-700',
    CANCELADO: 'bg-rose-100 text-rose-700'
  };
  const estado_pedido: Record<EstadoPedido, string> = {
    PENDIENTE: 'PENDIENTE',
    EN_PREPARACION: 'EN PREPARACIÓN',
    ENTREGADO: 'ENTREGADO',
    CANCELADO: 'CANCELADO'
  }
  return `<span class="badge ${styles[estado]}">${estado_pedido[estado]}</span>`;
}

export function estadoNota(estado: EstadoPedido): string {
  const notes: Record<EstadoPedido, { icon: string; text: string; classes: string }> = {
    PENDIENTE: {
      icon: '⏳',
      text: 'Tu pedido está siendo procesado.',
      classes: 'border-amber-200 bg-amber-50 text-amber-800'
    },
    EN_PREPARACION: {
      icon: '👨‍🍳',
      text: 'Tu pedido está en preparación.',
      classes: 'border-blue-200 bg-blue-50 text-blue-800'
    },
    ENTREGADO: {
      icon: '🎉',
      text: 'Tu pedido fue entregado. ¡Gracias por tu compra!',
      classes: 'border-emerald-200 bg-emerald-50 text-emerald-800'
    },
    CANCELADO: {
      icon: '⛔',
      text: 'Este pedido fue cancelado.',
      classes: 'border-rose-200 bg-rose-50 text-rose-800'
    }
  };
  const note = notes[estado];
  return `<div class="mt-4 rounded-lg border ${note.classes} px-4 py-3 text-xs">
    <p class="font-semibold">${note.icon} ${esc(note.text)}</p>
  </div>`;
}

export function assetUrl(path: string | undefined): string {
  if (!path) return `${import.meta.env.BASE_URL}images/placeholder.svg`;
  if (/^(https?:)?\/\//.test(path) || path.startsWith('data:')) return path;
  const base = import.meta.env.BASE_URL.endsWith('/')
    ? import.meta.env.BASE_URL
    : `${import.meta.env.BASE_URL}/`;
  return `${base}${path.replace(/^\/+/, '')}`;
}

export function normalizarTexto(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function idEquals(a: number | string, b: number | string): boolean {
  return String(a) === String(b);
}

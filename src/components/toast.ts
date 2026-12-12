type ToastType = 'success' | 'error' | 'info';

const ICONS: Record<ToastType, string> = {
  success: '✅',
  error: '⚠️',
  info: 'ℹ️'
};

const COLORS: Record<ToastType, string> = {
  success: 'border-emerald-200 bg-white text-emerald-800',
  error: 'border-rose-200 bg-white text-rose-800',
  info: 'border-blue-200 bg-white text-blue-800'
};

export function showToast(message: string, type: ToastType = 'success'): void {
  const root = document.querySelector<HTMLDivElement>('#toast-root');
  if (!root) return;

  const toast = document.createElement('div');
  toast.className = `pointer-events-auto flex w-full max-w-md items-start gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-card animate-in ${COLORS[type]}`;
  toast.innerHTML = `<span aria-hidden="true">${ICONS[type]}</span><span>${message}</span>`;
  root.appendChild(toast);

  window.setTimeout(() => {
    toast.classList.add('opacity-0');
    toast.style.transition = 'opacity 200ms ease';
    window.setTimeout(() => toast.remove(), 220);
  }, 3000);
}

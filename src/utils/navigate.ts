const ROUTES: Record<string, string> = {
  '/login': '/src/pages/auth/login/login.html',
  '/register': '/src/pages/auth/register/register.html',
  '/home': '/src/pages/store/home/home.html',
  '/cart': '/src/pages/store/cart/cart.html',
  '/orders': '/src/pages/client/orders/orders.html',
  '/admin': '/src/pages/admin/adminHome/adminHome.html',
  '/admin/categories': '/src/pages/admin/categories/categories.html',
  '/admin/products': '/src/pages/admin/products/products.html',
  '/admin/orders': '/src/pages/admin/orders/orders.html'
};

export function navigate(path: string): void {
  const clean = path.replace(/^#/, '').trim();

  if (clean.startsWith('/product/')) {
    const id = clean.split('/')[2];
    window.location.href = `/src/pages/store/productDetail/productDetail.html?id=${encodeURIComponent(id ?? '')}`;
    return;
  }

  if (ROUTES[clean]) {
    window.location.href = ROUTES[clean];
    return;
  }

  // Allow direct file paths or already-resolved URLs.
  if (clean.includes('.html') || clean.startsWith('/') && clean.includes('/src/')) {
    window.location.href = clean;
    return;
  }

  // Fallback: treat as relative path.
  window.location.href = clean;
}
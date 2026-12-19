export type Route =
  | { page: 'dashboard' }
  | { page: 'clients' }
  | { page: 'client'; id: string }
  | { page: 'galleries' }
  | { page: 'gallery'; id: string }
  | { page: 'bookings'; id?: string }
  | { page: 'selections'; id?: string }
  | { page: 'orders' }
  | { page: 'invoice'; id: string }
  | { page: 'inquiries'; id?: string }
  | { page: 'content' }
  | { page: 'analytics' }
  | { page: 'settings'; tab?: string };

export function parseRoute(hash: string): Route {
  const h = hash.replace(/^#\/?/, '');
  const parts = h.split('/').filter(Boolean);
  if (parts[0] !== 'admin') return { page: 'dashboard' };
  const [, p1, p2] = parts;
  switch (p1) {
    case 'clients': return p2 ? { page: 'client', id: p2 } : { page: 'clients' };
    case 'galleries': return p2 ? { page: 'gallery', id: p2 } : { page: 'galleries' };
    case 'bookings': return { page: 'bookings', id: p2 };
    case 'selections': return { page: 'selections', id: p2 };
    case 'orders': return p2 ? { page: 'invoice', id: p2 } : { page: 'orders' };
    case 'inquiries': return { page: 'inquiries', id: p2 };
    case 'content': return { page: 'content' };
    case 'analytics': return { page: 'analytics' };
    case 'settings': return { page: 'settings', tab: p2 };
    case 'dashboard':
    default: return { page: 'dashboard' };
  }
}
export const go = (path: string) => { window.location.hash = path.startsWith('#') ? path : '#/admin' + (path.startsWith('/') ? path : '/' + path); };
export const href = (path: string) => '#/admin/' + path.replace(/^\//, '');

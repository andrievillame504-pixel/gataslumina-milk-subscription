// All server calls live here. If a field or URL differs from your PHP, change it in this file only.
const BASE = import.meta.env.DEV
  ? 'http://localhost/it304-3b-mamenting-einan-andrie/api/'
  : new URL('/api/', window.location.origin).href;

async function call(file, { method = 'GET', params, body } = {}) {
  const url = new URL(file, BASE);
  Object.entries(params || {}).forEach(([k, v]) => v != null && url.searchParams.set(k, v));
  const res = await fetch(url, {
    method,
    credentials: 'include', // sends the PHP session cookie
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) throw new Error(data?.error || data?.message || 'Request failed (' + res.status + ')');
  return data;
}

// Accepts either a bare array or an object such as { plans: [...] } / { data: [...] }.
const rows = (d, key) => (Array.isArray(d) ? d : d?.[key] ?? d?.data ?? []);

export const api = {
  me: () => call('auth.php').then((d) => d?.user ?? d),
  login: (email, password) => call('auth.php', { method: 'POST', body: { email, password } }),
  logout: () => call('auth.php', { method: 'DELETE' }),

  plans: () => call('plans.php').then((d) => rows(d, 'plans')),
  savePlan: (p) =>
    p.id
      ? call('plans.php', { method: 'PUT', params: { id: p.id }, body: p })
      : call('plans.php', { method: 'POST', body: p }),
  deletePlan: (id) => call('plans.php', { method: 'DELETE', params: { id } }),

  subs: () => call('subscriptions.php').then((d) => rows(d, 'subscriptions')),
  subscribe: (plan_id, start_date) =>
    call('subscriptions.php', { method: 'POST', body: { plan_id, start_date } }),
  updateSub: (id, patch) => call('subscriptions.php', { method: 'PUT', params: { id }, body: patch }),

  pauses: (subscription_id) =>
    call('pauses.php', { params: { subscription_id } }).then((d) => rows(d, 'pauses')),
  addPause: (subscription_id, pause_date) =>
    call('pauses.php', { method: 'POST', body: { subscription_id, pause_date } }),
  removePause: (id) => call('pauses.php', { method: 'DELETE', params: { id } }),

  deliveries: (date) => call('deliveries.php', { params: { date } }).then((d) => rows(d, 'deliveries')),
  markDelivered: (id) =>
    call('deliveries.php', { method: 'PUT', params: { id }, body: { status: 'delivered' } }),

  bill: (subscription_id, month) => call('bill.php', { params: { subscription_id, month } }),
};
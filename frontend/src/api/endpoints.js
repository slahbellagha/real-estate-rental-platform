import { request } from './client.js';

export const authApi = {
  register: (account) => request('/auth/register', { method: 'POST', body: account, auth: false }),
  login: (credentials) => request('/auth/login', { method: 'POST', body: credentials, auth: false }),
  logout: () => request('/auth/logout', { method: 'POST' }),
};

export const propertiesApi = {
  search: (filters, { signal } = {}) => request('/properties', { query: filters, auth: false, signal }),
  get: (id) => request(`/properties/${id}`),
  create: (property) => request('/properties', { method: 'POST', body: property }),
  update: (id, changes) => request(`/properties/${id}`, { method: 'PATCH', body: changes }),
  remove: (id) => request(`/properties/${id}`, { method: 'DELETE' }),
};

export const reservationsApi = {
  list: () => request('/reservations'),
  create: (reservation) => request('/reservations', { method: 'POST', body: reservation }),
  update: (id, changes) => request(`/reservations/${id}`, { method: 'PATCH', body: changes }),
};

export const ownerApi = {
  properties: () => request('/owner/properties'),
  payments: () => request('/owner/payments'),
};

export const adminApi = {
  stats: () => request('/admin/stats'),
  users: () => request('/admin/users'),
  deleteUser: (id) => request(`/admin/users/${id}`, { method: 'DELETE' }),
  properties: (status) => request('/admin/properties', { query: { status } }),
  setPropertyStatus: (id, status) => request(`/admin/properties/${id}/status`, { method: 'PATCH', body: { status } }),
  payments: () => request('/admin/payments'),
};

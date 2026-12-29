import axios from 'axios'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.response.use(
  (response) => response.data?.data ?? response.data,
  (error) => {
    const body = error.response?.data
    const message = body?.error?.message || body?.message || 'Something went wrong. Please try again.'
    return Promise.reject(Object.assign(new Error(message), { status: error.response?.status, code: body?.error?.code, fields: body?.error?.details }))
  },
)

export const catalogApi = {
  products: (params = {}) => api.get('/products', { params }),
  product: (id) => api.get(`/products/${id}`),
  categories: () => api.get('/categories'),
  publicSettings: () => api.get('/settings/public'),
}

export const ordersApi = {
  create: (payload, idempotencyKey) => api.post('/orders', payload, { headers: { 'Idempotency-Key': idempotencyKey } }),
  track: (payload) => api.post('/orders/track', payload),
}

export const adminApi = {
  bootstrapStatus: () => api.get('/admin/bootstrap-status'),
  bootstrap: (payload, token) => api.post('/admin/bootstrap', payload, { headers: { 'X-Admin-Bootstrap-Token': token } }),
  login: (payload) => api.post('/admin/login', payload),
  logout: () => api.post('/admin/logout'),
  me: () => api.get('/admin/me'),
  dashboard: () => api.get('/admin/dashboard'),
  products: (params = {}) => api.get('/admin/products', { params }),
  createProduct: (payload) => api.post('/admin/products', payload),
  updateProduct: (id, payload) => api.put(`/admin/products/${id}`, payload),
  deleteProduct: (id) => api.delete(`/admin/products/${id}`),
  uploadProductImage: (file) => api.post('/admin/uploads/product-image', (() => { const body = new FormData(); body.append('image', file); return body })(), { headers: { 'Content-Type': 'multipart/form-data' } }),
  categories: () => api.get('/admin/categories'),
  createCategory: (payload) => api.post('/admin/categories', payload),
  updateCategory: (id, payload) => api.put(`/admin/categories/${id}`, payload),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`),
  orders: (params = {}) => api.get('/admin/orders', { params }),
  order: (id) => api.get(`/admin/orders/${id}`),
  updateOrderStatus: (id, status) => api.patch(`/admin/orders/${id}/status`, { status }),
  updatePaymentStatus: (id, paymentStatus) => api.patch(`/admin/orders/${id}/payment-status`, { paymentStatus }),
  settings: () => api.get('/admin/settings'),
  updateSettings: (payload) => api.put('/admin/settings', payload),
}

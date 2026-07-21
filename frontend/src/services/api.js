import axios from 'axios'

const BASE = import.meta.env.VITE_API_URL ?? ''

const http = axios.create({ baseURL: BASE, timeout: 30000 })

http.interceptors.request.use((config) => {
  const session = JSON.parse(localStorage.getItem('sb-session') || '{}')
  if (session?.access_token) config.headers.Authorization = `Bearer ${session.access_token}`
  return config
})

http.interceptors.response.use(
  (r) => r.data,
  (err) => {
    if (err.response?.status === 401) window.location.href = '/login'
    return Promise.reject(err.response?.data || err)
  }
)

export const leadsApi = {
  getLeads: (p) => http.get('/api/leads', { params: p }),
  getLead: (id) => http.get(`/api/leads/${id}`),
  updateStatus: (id, status) => http.patch(`/api/leads/${id}/status`, { status }),
  feedback: (id, data) => http.post(`/api/leads/${id}/feedback`, data),
}

export const vendorsApi = {
  getVendors: (p) => http.get('/api/vendors', { params: p }),
  createVendor: (d) => http.post('/api/vendors', d),
  updateVendor: (id, d) => http.put(`/api/vendors/${id}`, d),
  deleteVendor: (id) => http.delete(`/api/vendors/${id}`),
}

export const approvalsApi = {
  getApprovals: (p) => http.get('/api/approvals', { params: p }),
  approve: (id) => http.post(`/api/approvals/${id}/approve`),
  reject: (id) => http.post(`/api/approvals/${id}/reject`),
}

export const analyticsApi = {
  getStats: () => http.get('/api/analytics'),
}

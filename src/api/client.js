async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || 'Terjadi kesalahan pada server')
  }
  return data
}

export const api = {
  getDashboard: () => request('/api/dashboard'),
  getTransactions: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString()
    return request(`/api/transactions${qs ? `?${qs}` : ''}`)
  },
  createTransaction: (payload) =>
    request('/api/transactions', { method: 'POST', body: JSON.stringify(payload) }),
  updateTransaction: (id, payload) =>
    request(`/api/transactions/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteTransaction: (id) => request(`/api/transactions/${id}`, { method: 'DELETE' }),

  getWallets: () => request('/api/wallets'),
  createWallet: (payload) =>
    request('/api/wallets', { method: 'POST', body: JSON.stringify(payload) }),
  updateWallet: (id, payload) =>
    request(`/api/wallets/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteWallet: (id) => request(`/api/wallets/${id}`, { method: 'DELETE' }),

  getBudgets: (month) => request(`/api/budgets${month ? `?month=${month}` : ''}`),
  createBudget: (payload) =>
    request('/api/budgets', { method: 'POST', body: JSON.stringify(payload) }),
  updateBudget: (id, payload) =>
    request(`/api/budgets/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteBudget: (id) => request(`/api/budgets/${id}`, { method: 'DELETE' }),

  getAnalytics: (period, month) =>
    request(`/api/analytics?period=${encodeURIComponent(period)}&month=${encodeURIComponent(month)}`),

  updateDailyLimit: (daily_limit) =>
    request('/api/settings/daily-limit', { method: 'PATCH', body: JSON.stringify({ daily_limit }) }),
}

import type { Order } from './order.ts'

// Every call picks what the server "returns", and nothing checks it.
export const fetchJson = async <T>(url: string): Promise<T> => {
  const response = await fetch(url)

  return (await response.json()) as T
}

export const loadOrders = () => fetchJson<Order[]>('/api/orders')

export const loadOrder = (id: string) => fetchJson<Order>(`/api/orders/${id}`)

export const loadDraft = (): Order => {
  const saved = localStorage.getItem('draft')

  return JSON.parse(saved!)
}

export const loadCurrency = async () => {
  const response = await fetch('/api/settings')
  const settings = await response.json()

  return settings.currency
}

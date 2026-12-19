export type OrderStatus = 'open' | 'paid' | 'shipped' | 'cancelled'

export type OrderItem = { sku: string; quantity: number }

export type Order = { id: string; status: OrderStatus; total: number; items: OrderItem[] }

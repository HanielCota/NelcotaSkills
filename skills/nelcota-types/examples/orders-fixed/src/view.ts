import { isOrder } from './guards.ts'
import type { Order, OrderStatus } from './order.ts'

const unhandled = (value: never): never => {
  throw new Error(`unhandled status: ${String(value)}`)
}

export const statusLabel = (status: OrderStatus) => {
  switch (status) {
    case 'open':
      return 'Aberto'
    case 'paid':
      return 'Pago'
    case 'shipped':
      return 'Enviado'
    case 'cancelled':
      return 'Cancelado'
    default:
      return unhandled(status)
  }
}

export const statusTone = (status: OrderStatus) => {
  switch (status) {
    case 'cancelled':
      return 'muted'
    case 'open':
    case 'paid':
    case 'shipped':
      return 'neutral'
    default:
      return unhandled(status)
  }
}

export const readQuantity = (event: Event) => (event.target instanceof HTMLInputElement ? Number(event.target.value) : 0)

export const toOrder = (row: Record<string, unknown>) => (isOrder(row) ? row : null)

export const firstSku = (order: Order) => order.items[0]?.sku ?? null

export const debug = (value: unknown) => {
  console.log(value)
}

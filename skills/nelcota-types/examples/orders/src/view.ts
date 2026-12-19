import type { Order, OrderStatus } from './order.ts'

export const statusLabel = (status: OrderStatus) => {
  switch (status) {
    case 'open':
      return 'Aberto'
    case 'paid':
      return 'Pago'
    case 'shipped':
      return 'Enviado'
  }

  return ''
}

export const statusTone = (status: OrderStatus) => {
  switch (status) {
    case 'cancelled':
      return 'muted'
    default:
      return 'neutral'
  }
}

export const readQuantity = (event: Event) => Number((event.target as HTMLInputElement).value)

export const toOrder = (row: Record<string, unknown>) => row as unknown as Order

export const firstSku = (order: Order) => order.items[0]!.sku

export const legacyTotal = (order: Order): number => {
  // @ts-ignore
  return order.totl
}

export const debug = (value: any) => {
  console.log(value)
}

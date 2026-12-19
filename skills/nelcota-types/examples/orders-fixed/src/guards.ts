import type { Order, OrderItem, OrderStatus } from './order.ts'

const STATUSES: OrderStatus[] = ['open', 'paid', 'shipped', 'cancelled']

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

const isStatus = (value: unknown): value is OrderStatus => STATUSES.some((status) => status === value)

const isItem = (value: unknown): value is OrderItem => isRecord(value) && typeof value['sku'] === 'string' && typeof value['quantity'] === 'number'

export const isOrder = (value: unknown): value is Order =>
  isRecord(value) &&
  typeof value['id'] === 'string' &&
  isStatus(value['status']) &&
  typeof value['total'] === 'number' &&
  Array.isArray(value['items']) &&
  value['items'].every(isItem)

export const isOrderList = (value: unknown): value is Order[] => Array.isArray(value) && value.every(isOrder)

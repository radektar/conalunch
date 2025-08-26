import type { Database } from './database.types'

// Database table types
export type Customer = Database['public']['Tables']['customers']['Row']
export type CustomerInsert = Database['public']['Tables']['customers']['Insert']

export type MenuItem = Database['public']['Tables']['menu_items']['Row']
export type MenuItemInsert = Database['public']['Tables']['menu_items']['Insert']

export type Order = Database['public']['Tables']['orders']['Row']
export type OrderInsert = Database['public']['Tables']['orders']['Insert']
export type OrderUpdate = Database['public']['Tables']['orders']['Update']

export type OrderItem = Database['public']['Tables']['order_items']['Row']
export type OrderItemInsert = Database['public']['Tables']['order_items']['Insert']

export type Payment = Database['public']['Tables']['payments']['Row']
export type PaymentInsert = Database['public']['Tables']['payments']['Insert']
export type PaymentUpdate = Database['public']['Tables']['payments']['Update']

// Enum types
export type OrderMethod = Database['public']['Enums']['order_method']
export type OrderStatus = Database['public']['Enums']['order_status']
export type PaymentProvider = Database['public']['Enums']['payment_provider']
export type PaymentStatus = Database['public']['Enums']['payment_status']

// Frontend types (maintaining compatibility with current app)
export interface DeliveryAddress {
  street: string
  houseNumber: string
  apartmentNumber: string
  postalCode: string
  city: string
}

export interface OrderFormData {
  method: OrderMethod
  pickupTime: string
  orderDate: string
  items: Array<{
    menuItemId: string
    quantity: number
    unitPrice: number
  }>
  totalAmount: number
  deliveryAddress?: DeliveryAddress
  customerInfo?: {
    email?: string
    phone?: string
    firstName?: string
    lastName?: string
  }
}

export interface OrderWithItems extends Order {
  customer?: Customer
  order_items: (OrderItem & {
    menu_item: MenuItem
  })[]
  payment?: Payment
}

// API Response types
export interface CreateOrderResponse {
  success: boolean
  order?: Order
  error?: string
}

export interface UpdateOrderResponse {
  success: boolean
  order?: Order
  error?: string
}

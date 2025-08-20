import { supabase, supabaseAdmin } from './supabase'
import type {
  OrderFormData,
  OrderWithItems,
  CreateOrderResponse,
  UpdateOrderResponse,
  OrderInsert,
  OrderItemInsert,
  PaymentInsert,
  MenuItem,
  CustomerInsert,
  OrderStatus,
  PaymentStatus,
} from '@/types/order.types'

export class OrderService {
  /**
   * Get all available menu items
   */
  static async getMenuItems(): Promise<MenuItem[]> {
    try {
      const { data, error } = await supabase
        .from('menu_items')
        .select('*')
        .eq('available', true)
        .order('name')

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Error fetching menu items:', error)
      return []
    }
  }

  /**
   * Create a new customer or get existing one
   */
  static async upsertCustomer(customerData: {
    email?: string
    phone?: string
    firstName?: string
    lastName?: string
  }): Promise<string | null> {
    try {
      if (!customerData.email && !customerData.phone) {
        return null // Anonymous order
      }

      const customerInsert: CustomerInsert = {
        email: customerData.email || null,
        phone: customerData.phone || null,
        first_name: customerData.firstName || null,
        last_name: customerData.lastName || null,
      }

      // Try to find existing customer
      let existingCustomer = null
      if (customerData.email) {
        const { data } = await supabase
          .from('customers')
          .select('id')
          .eq('email', customerData.email)
          .single()
        
        existingCustomer = data
      }

      if (existingCustomer) {
        return existingCustomer.id
      }

      // Create new customer
      const { data, error } = await supabase
        .from('customers')
        .insert(customerInsert)
        .select('id')
        .single()

      if (error) throw error
      return data?.id || null
    } catch (error) {
      console.error('Error upserting customer:', error)
      return null
    }
  }

  /**
   * Create a new order
   */
  static async createOrder(orderData: OrderFormData): Promise<CreateOrderResponse> {
    try {
      // Create customer if provided
      const customerId = orderData.customerInfo 
        ? await this.upsertCustomer(orderData.customerInfo)
        : null

      // Prepare order data
      const orderInsert: OrderInsert = {
        customer_id: customerId,
        order_method: orderData.method,
        pickup_time: orderData.pickupTime,
        order_date: orderData.orderDate,
        total_amount: orderData.totalAmount,
        status: 'pending',
      }

      // Add delivery address if provided
      if (orderData.deliveryAddress && orderData.method === 'delivery') {
        orderInsert.delivery_street = orderData.deliveryAddress.street
        orderInsert.delivery_house_number = orderData.deliveryAddress.houseNumber
        orderInsert.delivery_apartment_number = orderData.deliveryAddress.apartmentNumber || null
        orderInsert.delivery_postal_code = orderData.deliveryAddress.postalCode
        orderInsert.delivery_city = orderData.deliveryAddress.city
      }

      // Create order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert(orderInsert)
        .select()
        .single()

      if (orderError) throw orderError

      // Create order items
      const orderItems: OrderItemInsert[] = orderData.items.map(item => ({
        order_id: order.id,
        menu_item_id: item.menuItemId,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        total_price: item.quantity * item.unitPrice,
      }))

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems)

      if (itemsError) throw itemsError

      return { success: true, order }
    } catch (error) {
      console.error('Error creating order:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to create order' 
      }
    }
  }

  /**
   * Update order status
   */
  static async updateOrderStatus(
    orderId: string, 
    status: OrderStatus
  ): Promise<UpdateOrderResponse> {
    try {
      const { data, error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId)
        .select()
        .single()

      if (error) throw error

      return { success: true, order: data }
    } catch (error) {
      console.error('Error updating order status:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to update order' 
      }
    }
  }

  /**
   * Create payment record
   */
  static async createPayment(paymentData: {
    orderId: string
    paymentProvider: 'apple' | 'google' | 'blik' | 'stripe'
    amount: number
    stripePaymentIntentId?: string
  }): Promise<{ success: boolean; paymentId?: string; error?: string }> {
    try {
      const paymentInsert: PaymentInsert = {
        order_id: paymentData.orderId,
        payment_provider: paymentData.paymentProvider,
        payment_status: 'pending',
        amount: paymentData.amount,
        currency: 'PLN',
        stripe_payment_intent_id: paymentData.stripePaymentIntentId || null,
      }

      const { data, error } = await supabase
        .from('payments')
        .insert(paymentInsert)
        .select('id')
        .single()

      if (error) throw error

      return { success: true, paymentId: data.id }
    } catch (error) {
      console.error('Error creating payment:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to create payment' 
      }
    }
  }

  /**
   * Update payment status
   */
  static async updatePaymentStatus(
    paymentId: string,
    status: PaymentStatus,
    stripePaymentIntentId?: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const updateData: any = { payment_status: status }
      if (stripePaymentIntentId) {
        updateData.stripe_payment_intent_id = stripePaymentIntentId
      }

      const { error } = await supabase
        .from('payments')
        .update(updateData)
        .eq('id', paymentId)

      if (error) throw error

      return { success: true }
    } catch (error) {
      console.error('Error updating payment status:', error)
      return { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to update payment' 
      }
    }
  }

  /**
   * Get order with items and payment info
   */
  static async getOrderWithItems(orderId: string): Promise<OrderWithItems | null> {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            *,
            menu_item:menu_items (*)
          ),
          payment:payments (*)
        `)
        .eq('id', orderId)
        .single()

      if (error) throw error
      return data as OrderWithItems
    } catch (error) {
      console.error('Error fetching order:', error)
      return null
    }
  }

  /**
   * Get orders by customer email (for order history)
   */
  static async getCustomerOrders(customerEmail: string): Promise<OrderWithItems[]> {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            *,
            menu_item:menu_items (*)
          ),
          payment:payments (*)
        `)
        .eq('customers.email', customerEmail)
        .order('created_at', { ascending: false })

      if (error) throw error
      return (data as OrderWithItems[]) || []
    } catch (error) {
      console.error('Error fetching customer orders:', error)
      return []
    }
  }
}

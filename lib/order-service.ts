import { supabase, supabaseAdmin, isSupabaseConfigured } from './supabase'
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
  static async getMenuItems(restaurantId?: string): Promise<MenuItem[]> {
    try {
      if (!isSupabaseConfigured) {
        // Return mock menu items when Supabase is not configured
        return [
          {
            id: 'dish-1',
            name: 'Burger z frytkami',
            description: 'Soczysty burger wołowy z chrupiącymi frytkami',
            price: 32.0,
            available: true,
            category: 'główne',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
          {
            id: 'dish-2',
            name: 'Kurczak po tajsku',
            description: 'Pikantny kurczak z warzywami i ryżem jaśminowym',
            price: 29.5,
            available: true,
            category: 'główne',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          },
        ] as MenuItem[]
      }

      let query = supabase
        .from('menu_items')
        .select('*')
        .eq('available', true)

      // Add restaurant filter if provided (for multi-tenant support)
      if (restaurantId) {
        query = query.eq('restaurant_id', restaurantId)
      }

      const { data, error } = await query.order('name')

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
  }, restaurantId?: string): Promise<string | null> {
    try {
      console.log('🔍 upsertCustomer called with:', customerData)
      
      if (!customerData.email && !customerData.phone) {
        console.log('❌ No email or phone provided, returning null')
        return null // Anonymous order
      }

      const customerInsert: CustomerInsert = {
        restaurant_id: restaurantId || 'default-restaurant-id', // TODO: Get default restaurant ID
        email: customerData.email || null,
        phone: customerData.phone || null,
        first_name: customerData.firstName || null,
        last_name: customerData.lastName || null,
      }
      console.log('📝 Customer insert data:', customerInsert)

      // Try to find existing customer
      let existingCustomer = null
      if (customerData.email) {
        console.log('🔍 Searching for existing customer with email:', customerData.email)
        const { data, error: searchError } = await supabase
          .from('customers')
          .select('id')
          .eq('email', customerData.email)
          .single()
        
        if (searchError) {
          console.log('ℹ️ No existing customer found (expected for new customers):', searchError.message)
        } else {
          console.log('✅ Found existing customer:', data)
        }
        
        existingCustomer = data
      }

      if (existingCustomer) {
        console.log('🔄 Returning existing customer ID:', existingCustomer.id)
        return existingCustomer.id
      }

      // Create new customer
      console.log('➕ Creating new customer with data:', customerInsert)
      const { data, error } = await supabase
        .from('customers')
        .insert(customerInsert)
        .select('id')
        .single()

      if (error) {
        console.error('❌ Error creating customer:', error)
        throw error
      }
      
      console.log('✅ Customer created successfully:', data)
      return data?.id || null
    } catch (error) {
      console.error('💥 Error in upsertCustomer:', error)
      return null
    }
  }

  /**
   * Create a new order
   */
  static async createOrder(orderData: OrderFormData, restaurantId?: string): Promise<CreateOrderResponse> {
    try {
      if (!isSupabaseConfigured) {
        // Return mock success when Supabase is not configured
        console.warn('Supabase not configured. Order creation is mocked.')
        return {
          success: true,
          order: {
            id: 'mock-order-' + Date.now(),
            customer_id: null,
            order_method: orderData.method,
            pickup_time: orderData.pickupTime,
            order_date: orderData.orderDate,
            total_amount: orderData.totalAmount,
            status: 'pending',
            delivery_street: orderData.deliveryAddress?.street || null,
            delivery_house_number: orderData.deliveryAddress?.houseNumber || null,
            delivery_apartment_number: orderData.deliveryAddress?.apartmentNumber || null,
            delivery_postal_code: orderData.deliveryAddress?.postalCode || null,
            delivery_city: orderData.deliveryAddress?.city || null,
            notes: null,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          } as any
        }
      }

      // Create customer if provided
      console.log('Customer info provided:', orderData.customerInfo)
      const customerId = orderData.customerInfo 
        ? await this.upsertCustomer(orderData.customerInfo, restaurantId)
        : null
      console.log('Customer ID created/found:', customerId)

      // Prepare order data
      const orderInsert: OrderInsert = {
        restaurant_id: restaurantId || 'default-restaurant-id', // TODO: Get default restaurant ID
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
      console.log('Creating order with data:', orderInsert)
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert(orderInsert)
        .select()
        .single()

      if (orderError) {
        console.error('Order creation error:', orderError)
        throw orderError
      }
      console.log('Order created successfully:', order)

      // Create order items
      const orderItems: OrderItemInsert[] = orderData.items.map(item => ({
        order_id: order.id,
        menu_item_id: item.menuItemId,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        total_price: item.quantity * item.unitPrice,
      }))

      console.log('Creating order items:', orderItems)

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems)

      if (itemsError) {
        console.error('Order items error:', itemsError)
        throw itemsError
      }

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
    status: OrderStatus,
    restaurantId?: string
  ): Promise<UpdateOrderResponse> {
    try {
      let query = supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId)

      // Add restaurant filter if provided (for multi-tenant security)
      if (restaurantId) {
        query = query.eq('restaurant_id', restaurantId)
      }

      const { data, error } = await query.select().single()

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
  }, restaurantId?: string): Promise<{ success: boolean; paymentId?: string; error?: string }> {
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
    stripePaymentIntentId?: string,
    restaurantId?: string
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
  static async getOrderWithItems(orderId: string, restaurantId?: string): Promise<OrderWithItems | null> {
    try {
      let query = supabase
        .from('orders')
        .select(`
          *,
          customer:customers (
            id,
            email,
            phone,
            first_name,
            last_name
          ),
          order_items (
            *,
            menu_item:menu_items (*)
          ),
          payment:payments (*)
        `)
        .eq('id', orderId)

      // Add restaurant filter if provided (for multi-tenant security)
      if (restaurantId) {
        query = query.eq('restaurant_id', restaurantId)
      }

      const { data, error } = await query.single()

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
  static async getCustomerOrders(customerEmail: string, restaurantId?: string): Promise<OrderWithItems[]> {
    try {
      let query = supabase
        .from('orders')
        .select(`
          *,
          customer:customers!inner (
            id,
            email,
            phone,
            first_name,
            last_name
          ),
          order_items (
            *,
            menu_item:menu_items (*)
          ),
          payment:payments (*)
        `)
        .eq('customer.email', customerEmail)
        
      // Add restaurant filter if provided (for multi-tenant support)
      if (restaurantId) {
        query = query.eq('restaurant_id', restaurantId)
      }
      
      const { data, error } = await query.order('created_at', { ascending: false })

      if (error) throw error
      return (data as OrderWithItems[]) || []
    } catch (error) {
      console.error('Error fetching customer orders:', error)
      return []
    }
  }

  /**
   * Get daily orders for a specific restaurant
   */
  static async getDailyOrders(restaurantId: string, date?: string): Promise<OrderWithItems[]> {
    try {
      const targetDate = date || new Date().toISOString().split('T')[0]
      
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          customer:customers (
            id,
            email,
            phone,
            first_name,
            last_name
          ),
          order_items (
            *,
            menu_item:menu_items (*)
          ),
          payment:payments (*)
        `)
        .eq('restaurant_id', restaurantId)
        .eq('order_date', targetDate)
        .order('created_at', { ascending: false })

      if (error) throw error
      return (data as OrderWithItems[]) || []
    } catch (error) {
      console.error('Error fetching daily orders:', error)
      return []
    }
  }

  /**
   * Get restaurant statistics for a date range
   */
  static async getRestaurantStats(
    restaurantId: string, 
    startDate: string, 
    endDate: string
  ): Promise<{
    totalOrders: number
    totalRevenue: number
    averageOrderValue: number
    ordersByMethod: Record<string, number>
    ordersByStatus: Record<string, number>
  }> {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .gte('order_date', startDate)
        .lte('order_date', endDate)

      if (error) throw error

      const orders = data || []
      const totalOrders = orders.length
      const totalRevenue = orders.reduce((sum: number, order: any) => sum + order.total_amount, 0)
      const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0

      const ordersByMethod = orders.reduce((acc: Record<string, number>, order: any) => {
        acc[order.order_method] = (acc[order.order_method] || 0) + 1
        return acc
      }, {} as Record<string, number>)

      const ordersByStatus = orders.reduce((acc: Record<string, number>, order: any) => {
        acc[order.status] = (acc[order.status] || 0) + 1
        return acc
      }, {} as Record<string, number>)

      return {
        totalOrders,
        totalRevenue,
        averageOrderValue,
        ordersByMethod,
        ordersByStatus
      }
    } catch (error) {
      console.error('Error fetching restaurant stats:', error)
      return {
        totalOrders: 0,
        totalRevenue: 0,
        averageOrderValue: 0,
        ordersByMethod: {},
        ordersByStatus: {}
      }
    }
  }

  /**
   * Check if restaurant is within ordering hours
   */
  static isWithinOrderingHours(restaurant: any): boolean {
    if (!restaurant.ordering_hours) return true // If no hours set, always allow
    
    const now = new Date()
    const currentTime = now.toTimeString().slice(0, 5) // HH:MM format
    
    const { start, end } = restaurant.ordering_hours
    if (!start || !end) return true
    
    return currentTime >= start && currentTime <= end
  }

  /**
   * Get available pickup times for a restaurant
   */
  static getAvailablePickupTimes(restaurant: any, orderDate: string): string[] {
    if (!restaurant.fulfillment_hours) {
      // Default times if not configured - match frontend format
      return ['12:00-12:30', '12:30-13:00', '13:00-13:30', '13:30-14:00', '14:00-14:30', '14:30-15:00', '15:00-15:30', '15:30-16:00']
    }

    const { start, end } = restaurant.fulfillment_hours
    if (!start || !end) {
      return ['12:00-12:30', '12:30-13:00', '13:00-13:30', '13:30-14:00', '14:00-14:30', '14:30-15:00', '15:00-15:30', '15:30-16:00']
    }

    // Parse start and end times to get hour numbers
    const startHour = parseInt(start.split(':')[0])
    const endHour = parseInt(end.split(':')[0])

    // Generate time slots in the same format as frontend: "HH:MM-HH:MM"
    const times: string[] = []
    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const startTime = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`
        let nextHour = hour
        let nextMinute = minute + 30
        if (nextMinute >= 60) {
          nextHour += 1
          nextMinute = 0
        }
        const endTime = `${nextHour.toString().padStart(2, "0")}:${nextMinute.toString().padStart(2, "0")}`
        times.push(`${startTime}-${endTime}`)
      }
    }

    return times
  }

  /**
   * Validate order data against restaurant rules
   */
  static validateOrderForRestaurant(orderData: OrderFormData, restaurant: any): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    // Check ordering hours
    if (!this.isWithinOrderingHours(restaurant)) {
      errors.push(`Zamówienia przyjmowane są od ${restaurant.ordering_hours?.start} do ${restaurant.ordering_hours?.end}`)
    }

    // Check pickup time availability
    const availableTimes = this.getAvailablePickupTimes(restaurant, orderData.orderDate)
    if (!availableTimes.includes(orderData.pickupTime)) {
      errors.push('Wybrany czas odbioru nie jest dostępny')
    }

    // Validate minimum order amount (if restaurant has this rule)
    if (restaurant.minimum_order_amount && orderData.totalAmount < restaurant.minimum_order_amount) {
      errors.push(`Minimalna wartość zamówienia: ${restaurant.minimum_order_amount} zł`)
    }

    return {
      valid: errors.length === 0,
      errors
    }
  }
}

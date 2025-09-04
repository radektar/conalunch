import { NextRequest, NextResponse } from 'next/server'
import { OrderService } from '@/lib/order-service'
import { getTenantFromRequest } from '@/lib/tenant'
import type { OrderFormData } from '@/types/order.types'

export async function POST(request: NextRequest) {
  try {
    // Get tenant from request
    const restaurant = await getTenantFromRequest(request)
    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: 'Restaurant not found' },
        { status: 404 }
      )
    }
    
    const orderData: OrderFormData = await request.json()

    // Validate required fields
    if (!orderData.method || !orderData.pickupTime || !orderData.orderDate || !orderData.items?.length) {
      return NextResponse.json(
        { success: false, error: 'Missing required order data' },
        { status: 400 }
      )
    }

    // Validate delivery address for delivery orders
    if (orderData.method === 'delivery') {
      const addr = orderData.deliveryAddress
      if (!addr?.street || !addr?.houseNumber || !addr?.postalCode || !addr?.city) {
        return NextResponse.json(
          { success: false, error: 'Delivery address is required for delivery orders' },
          { status: 400 }
        )
      }
    }

    // Create order with restaurant context
    const result = await OrderService.createOrder(orderData, restaurant.id)

    if (!result.success) {
      return NextResponse.json(result, { status: 500 })
    }

    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error('Error in orders API:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const restaurant = await getTenantFromRequest(request)
    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: 'Restaurant not found' },
        { status: 404 }
      )
    }
    
    const { searchParams } = new URL(request.url)
    const orderId = searchParams.get('id')

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: 'Order ID is required' },
        { status: 400 }
      )
    }

    const order = await OrderService.getOrderWithItems(orderId, restaurant.id)

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, order })
  } catch (error) {
    console.error('Error fetching order:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

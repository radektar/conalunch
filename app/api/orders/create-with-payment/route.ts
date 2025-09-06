import { NextRequest, NextResponse } from 'next/server'
import { getTenantFromRequest } from '@/lib/tenant'
import { OrderService } from '@/lib/order-service'
import { createPaymentIntentForRestaurant } from '@/lib/stripe'
import type { OrderFormData, PaymentProvider } from '@/types/order.types'

function getPaymentMethodTypes(provider: PaymentProvider): string[] {
  switch (provider) {
    case 'apple':
      return ['card'] // Apple Pay is handled by Stripe's Payment Element
    case 'google':
      return ['card'] // Google Pay is handled by Stripe's Payment Element
    case 'blik':
      return ['blik']
    case 'stripe':
    default:
      return ['card']
  }
}

export async function POST(request: NextRequest) {
  try {
    // Get restaurant from request headers/domain
    const restaurant = await getTenantFromRequest(request)
    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: 'Restaurant not found' },
        { status: 404 }
      )
    }

    const { orderData, paymentProvider }: { 
      orderData: OrderFormData, 
      paymentProvider: PaymentProvider 
    } = await request.json()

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

    // Validate order against restaurant rules
    const validation = OrderService.validateOrderForRestaurant(orderData, restaurant)
    if (!validation.valid) {
      return NextResponse.json(
        { success: false, error: validation.errors.join(', ') },
        { status: 400 }
      )
    }

    // Check if restaurant is within ordering hours
    if (!OrderService.isWithinOrderingHours(restaurant)) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Zamówienia przyjmowane są od ${restaurant.ordering_hours?.start} do ${restaurant.ordering_hours?.end}` 
        },
        { status: 400 }
      )
    }

    // Create order in database
    const orderResult = await OrderService.createOrder(orderData, restaurant.id)
    
    if (!orderResult.success || !orderResult.order) {
      return NextResponse.json(
        { success: false, error: orderResult.error || 'Failed to create order' },
        { status: 500 }
      )
    }

    const orderId = orderResult.order.id

    // Create Stripe PaymentIntent with restaurant context
    const paymentIntent = await createPaymentIntentForRestaurant(
      orderData.totalAmount,
      restaurant,
      orderId,
      getPaymentMethodTypes(paymentProvider)
    )

    // Create payment record in database
    await OrderService.createPayment({
      orderId,
      paymentProvider,
      amount: orderData.totalAmount,
      stripePaymentIntentId: paymentIntent.id,
    }, restaurant.id)

    return NextResponse.json({
      success: true,
      orderId,
      clientSecret: paymentIntent.client_secret,
      paymentProvider,
      restaurant: {
        name: restaurant.name,
        slug: restaurant.slug
      }
    })

  } catch (error) {
    console.error('Error creating order with payment:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

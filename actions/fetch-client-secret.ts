"use server"

import { headers } from "next/headers"
import { stripe, isStripeConfigured, createPaymentIntentForRestaurant } from "../lib/stripe"
import { OrderService } from "@/lib/order-service"
import { getTenantFromHeaders } from "@/lib/tenant"
import type { OrderFormData, PaymentProvider } from "@/types/order.types"

/**
 * Get Stripe payment method types based on payment provider
 */
function getPaymentMethodTypes(provider: PaymentProvider): string[] {
  switch (provider) {
    case 'apple': 
      return ['card'] // Apple Pay uses card payment method through Stripe
    case 'google': 
      return ['card'] // Google Pay uses card payment method through Stripe
    case 'blik': 
      return ['blik'] // BLIK specific payment method (if available in region)
    case 'stripe': 
      return ['card'] // Regular card payment
    default: 
      return ['card']
  }
}

export async function fetchClientSecret(amount: number, currency = "pln", restaurant?: any) {
  try {
    const origin = (await headers()).get("origin")

    // Create a PaymentIntent instead of a Checkout Session
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Stripe expects amount in cents
      currency: currency,
      metadata: {
        order_type: "lunch_order",
        restaurant_id: restaurant?.id || "default",
        restaurant_name: restaurant?.name || "ConaLunch",
        restaurant_slug: restaurant?.slug || "default",
      },
    })

    return paymentIntent.client_secret
  } catch (error) {
    console.error("Error creating PaymentIntent:", error)
    throw error
  }
}

export async function createOrderWithPayment(
  orderData: OrderFormData, 
  paymentProvider: PaymentProvider,
  restaurant?: any
) {
  try {
    if (!isStripeConfigured) {
      throw new Error('Stripe not configured. Please set up Stripe keys.')
    }

    // Create order in database with restaurant context
    const orderResult = await OrderService.createOrder(orderData, restaurant?.id)
    
    if (!orderResult.success || !orderResult.order) {
      throw new Error(orderResult.error || 'Failed to create order')
    }

    const orderId = orderResult.order.id

    // ALL payment methods now create Stripe PaymentIntent with restaurant metadata
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(orderData.totalAmount * 100),
      currency: 'pln',
      payment_method_types: getPaymentMethodTypes(paymentProvider),
      metadata: {
        order_id: orderId,
        order_type: "lunch_order",
        restaurant_id: restaurant?.id || "default",
        restaurant_name: restaurant?.name || "ConaLunch",
        restaurant_slug: restaurant?.slug || "default",
        payment_provider: paymentProvider,
      },
    })

    // Create payment record in database with Stripe reference
    await OrderService.createPayment({
      orderId,
      paymentProvider,
      amount: orderData.totalAmount,
      stripePaymentIntentId: paymentIntent.id,
    }, restaurant?.id)

    return {
      success: true,
      orderId,
      clientSecret: paymentIntent.client_secret,
      paymentProvider
    }
  } catch (error) {
    console.error("Error creating order with payment:", error)
    throw error
  }
}

export async function createPaymentIntentForExistingOrder(
  orderId: string,
  amount: number,
  paymentProvider: PaymentProvider,
  restaurant?: any
) {
  try {
    if (!isStripeConfigured) {
      throw new Error('Stripe not configured. Please set up Stripe keys.')
    }

    console.log(`🔄 Creating new payment intent for existing order ${orderId} with provider: ${paymentProvider}`)

    // Create new payment intent for existing order with restaurant metadata
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'pln',
      payment_method_types: getPaymentMethodTypes(paymentProvider),
      metadata: {
        order_id: orderId,
        order_type: "lunch_order",
        restaurant_id: restaurant?.id || "default",
        restaurant_name: restaurant?.name || "ConaLunch",
        restaurant_slug: restaurant?.slug || "default",
        payment_provider: paymentProvider,
      },
    })

    // Create additional payment record for this new attempt
    await OrderService.createPayment({
      orderId,
      paymentProvider,
      amount: amount,
      stripePaymentIntentId: paymentIntent.id,
    }, restaurant?.id)

    return {
      success: true,
      clientSecret: paymentIntent.client_secret,
      paymentProvider
    }
  } catch (error) {
    console.error("Error creating payment intent for existing order:", error)
    throw error
  }
}

export async function updatePaymentStatus(
  orderId: string,
  paymentStatus: 'completed' | 'failed' | 'cancelled',
  stripePaymentIntentId?: string,
  restaurant?: any  // Optional restaurant context for multi-tenant support
) {
  try {
    // Update order status based on payment
    const orderStatus = paymentStatus === 'completed' ? 'confirmed' : 'cancelled'
    
    // Use restaurant ID for additional security if provided
    if (restaurant?.id) {
      await OrderService.updateOrderStatus(orderId, orderStatus, restaurant.id)
    } else {
      await OrderService.updateOrderStatus(orderId, orderStatus)
    }

    // If we have stripe payment intent ID, find and update the payment
    if (stripePaymentIntentId) {
      // This would require a method to find payment by stripe_payment_intent_id
      // For now, we'll update via order_id
      // In production, you'd want a more specific update method
    }

    if (restaurant) {
      console.log(`✅ Payment status updated for ${restaurant.name}: ${orderId} -> ${paymentStatus}`)
    }

    return { success: true }
  } catch (error) {
    console.error("Error updating payment status:", error)
    throw error
  }
}

/**
 * Create order with restaurant-specific validation and payment
 */
export async function createRestaurantOrderWithPayment(
  orderData: OrderFormData,
  paymentProvider: PaymentProvider
) {
  try {
    // Get restaurant context from headers
    const restaurant = await getTenantFromHeaders()
    if (!restaurant) {
      throw new Error('Restaurant not found')
    }

    // Validate order against restaurant rules
    const validation = OrderService.validateOrderForRestaurant(orderData, restaurant)
    if (!validation.valid) {
      return {
        success: false,
        error: validation.errors.join(', ')
      }
    }

    // Check if restaurant is within ordering hours
    if (!OrderService.isWithinOrderingHours(restaurant)) {
      return {
        success: false,
        error: `Zamówienia przyjmowane są od ${restaurant.ordering_hours?.start} do ${restaurant.ordering_hours?.end}`
      }
    }

    // Create order with restaurant context
    const orderResult = await OrderService.createOrder(orderData, restaurant.id)
    
    if (!orderResult.success || !orderResult.order) {
      throw new Error(orderResult.error || 'Failed to create order')
    }

    const orderId = orderResult.order.id

    // Use the new restaurant-aware Stripe function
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

    return {
      success: true,
      orderId,
      clientSecret: paymentIntent.client_secret,
      paymentProvider,
      restaurant: {
        name: restaurant.name,
        slug: restaurant.slug
      }
    }
  } catch (error) {
    console.error("Error creating restaurant order with payment:", error)
    throw error
  }
}

/**
 * Get restaurant availability and business hours
 */
export async function getRestaurantAvailability() {
  try {
    const restaurant = await getTenantFromHeaders()
    if (!restaurant) {
      return {
        success: false,
        error: 'Restaurant not found'
      }
    }

    const isWithinOrderingHours = OrderService.isWithinOrderingHours(restaurant)
    const availablePickupTimes = OrderService.getAvailablePickupTimes(
      restaurant, 
      new Date().toISOString().split('T')[0]
    )

    return {
      success: true,
      restaurant: {
        name: restaurant.name,
        orderingHours: restaurant.ordering_hours,
        fulfillmentHours: restaurant.fulfillment_hours,
        isWithinOrderingHours,
        availablePickupTimes
      }
    }
  } catch (error) {
    console.error("Error getting restaurant availability:", error)
    return {
      success: false,
      error: 'Failed to get restaurant availability'
    }
  }
}

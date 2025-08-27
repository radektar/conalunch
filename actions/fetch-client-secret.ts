"use server"

import { headers } from "next/headers"
import { stripe, isStripeConfigured } from "../lib/stripe"
import { OrderService } from "@/lib/order-service"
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

export async function fetchClientSecret(amount: number, currency = "pln") {
  try {
    const origin = (await headers()).get("origin")

    // Create a PaymentIntent instead of a Checkout Session
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), // Stripe expects amount in cents
      currency: currency,
      metadata: {
        order_type: "lunch_order",
        restaurant: "Restauracja Cechowa",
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
  paymentProvider: PaymentProvider
) {
  try {
    if (!isStripeConfigured) {
      throw new Error('Stripe not configured. Please set up Stripe keys.')
    }

    // Create order in database
    const orderResult = await OrderService.createOrder(orderData)
    
    if (!orderResult.success || !orderResult.order) {
      throw new Error(orderResult.error || 'Failed to create order')
    }

    const orderId = orderResult.order.id

    // ALL payment methods now create Stripe PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(orderData.totalAmount * 100),
      currency: 'pln',
      payment_method_types: getPaymentMethodTypes(paymentProvider),
      metadata: {
        order_id: orderId,
        order_type: "lunch_order",
        restaurant: "Restauracja Cechowa",
        payment_provider: paymentProvider,
      },
    })

    // Create payment record in database with Stripe reference
    await OrderService.createPayment({
      orderId,
      paymentProvider,
      amount: orderData.totalAmount,
      stripePaymentIntentId: paymentIntent.id,
    })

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
  paymentProvider: PaymentProvider
) {
  try {
    if (!isStripeConfigured) {
      throw new Error('Stripe not configured. Please set up Stripe keys.')
    }

    console.log(`🔄 Creating new payment intent for existing order ${orderId} with provider: ${paymentProvider}`)

    // Create new payment intent for existing order
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'pln',
      payment_method_types: getPaymentMethodTypes(paymentProvider),
      metadata: {
        order_id: orderId,
        order_type: "lunch_order",
        restaurant: "Restauracja Cechowa",
        payment_provider: paymentProvider,
      },
    })

    // Create additional payment record for this new attempt
    await OrderService.createPayment({
      orderId,
      paymentProvider,
      amount: amount,
      stripePaymentIntentId: paymentIntent.id,
    })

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
  stripePaymentIntentId?: string
) {
  try {
    // Update order status based on payment
    const orderStatus = paymentStatus === 'completed' ? 'confirmed' : 'cancelled'
    await OrderService.updateOrderStatus(orderId, orderStatus)

    // If we have stripe payment intent ID, find and update the payment
    if (stripePaymentIntentId) {
      // This would require a method to find payment by stripe_payment_intent_id
      // For now, we'll update via order_id
      // In production, you'd want a more specific update method
    }

    return { success: true }
  } catch (error) {
    console.error("Error updating payment status:", error)
    throw error
  }
}

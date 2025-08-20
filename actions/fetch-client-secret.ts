"use server"

import { headers } from "next/headers"
import { stripe, isStripeConfigured } from "../lib/stripe"
import { OrderService } from "@/lib/order-service"
import type { OrderFormData } from "@/types/order.types"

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
  paymentProvider: 'apple' | 'google' | 'blik' | 'stripe'
) {
  try {
    // Create order in database
    const orderResult = await OrderService.createOrder(orderData)
    
    if (!orderResult.success || !orderResult.order) {
      throw new Error(orderResult.error || 'Failed to create order')
    }

    const orderId = orderResult.order.id

    if (paymentProvider === 'stripe') {
      if (!isStripeConfigured) {
        throw new Error('Stripe not configured. Please set up Stripe keys.')
      }
      
      // Create Stripe PaymentIntent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(orderData.totalAmount * 100),
        currency: 'pln',
        metadata: {
          order_id: orderId,
          order_type: "lunch_order",
          restaurant: "Restauracja Cechowa",
        },
      })

      // Create payment record in database
      await OrderService.createPayment({
        orderId,
        paymentProvider: 'stripe',
        amount: orderData.totalAmount,
        stripePaymentIntentId: paymentIntent.id,
      })

      return {
        success: true,
        orderId,
        clientSecret: paymentIntent.client_secret
      }
    } else {
      // For other payment methods (Apple Pay, Google Pay, BLIK)
      // Create payment record without Stripe
      await OrderService.createPayment({
        orderId,
        paymentProvider,
        amount: orderData.totalAmount,
      })

      return {
        success: true,
        orderId,
        clientSecret: null
      }
    }
  } catch (error) {
    console.error("Error creating order with payment:", error)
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

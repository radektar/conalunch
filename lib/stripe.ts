import Stripe from "stripe"
import type { Restaurant } from './tenant'

// Check if we have valid Stripe configuration
const stripeSecretKey = process.env.STRIPE_SECRET_KEY
const isStripeConfigured = stripeSecretKey && 
  stripeSecretKey !== "sk_test_..." && 
  stripeSecretKey.length > 20

if (!isStripeConfigured) {
  console.warn("Stripe not properly configured. Stripe payments will be disabled.")
}

// Create Stripe client only if properly configured, otherwise use mock
export const stripe = isStripeConfigured 
  ? new Stripe(stripeSecretKey!, {
      apiVersion: "2025-07-30.basil",
    })
  : {
      paymentIntents: {
        create: () => {
          throw new Error("Stripe not configured. Cannot create PaymentIntent.")
        }
      }
    } as any

/**
 * Create PaymentIntent for specific restaurant using single Stripe account with metadata
 */
export async function createPaymentIntentForRestaurant(
  amount: number,
  restaurant: Restaurant,
  orderId: string,
  paymentMethodTypes: string[] = ['card']
): Promise<Stripe.PaymentIntent> {
  if (!isStripeConfigured) {
    throw new Error("Stripe not configured. Cannot create PaymentIntent.")
  }

  const paymentIntentData: Stripe.PaymentIntentCreateParams = {
    amount: Math.round(amount * 100), // Convert to cents
    currency: 'pln',
    payment_method_types: paymentMethodTypes,
    metadata: {
      order_id: orderId,
      restaurant_id: restaurant.id,
      restaurant_name: restaurant.name,
      restaurant_slug: restaurant.slug, // For easy filtering in Stripe Dashboard
      order_type: "lunch_order",
      tenant: restaurant.slug, // Additional identifier for reporting
    },
    description: `${restaurant.name} - Order #${orderId.slice(-8).toUpperCase()}`,
  }

  // Single account - no Stripe Connect logic needed
  return await stripe.paymentIntents.create(paymentIntentData)
}

/**
 * Get payments for specific restaurant using metadata filtering
 */
export async function getRestaurantPayments(restaurantId: string, limit: number = 100) {
  if (!isStripeConfigured) {
    throw new Error("Stripe not configured.")
  }

  // Use Stripe API to filter by metadata
  return await stripe.paymentIntents.list({
    limit,
    expand: ['data.charges'],
  }).then((result: Stripe.ApiList<Stripe.PaymentIntent>) => {
    // Filter by restaurant_id in metadata
    return result.data.filter((pi: Stripe.PaymentIntent) => pi.metadata?.restaurant_id === restaurantId)
  })
}

export { isStripeConfigured }

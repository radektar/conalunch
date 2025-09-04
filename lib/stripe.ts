import Stripe from "stripe"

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

export { isStripeConfigured }

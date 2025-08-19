import Stripe from "stripe"

// Fallback to a test key if environment variable is not available
const stripeSecretKey = process.env.STRIPE_SECRET_KEY || "sk_test_..."

if (!stripeSecretKey || stripeSecretKey === "sk_test_...") {
  console.warn("STRIPE_SECRET_KEY not found. Using test mode.")
}

export const stripe = new Stripe(stripeSecretKey, {
  apiVersion: "2024-06-20",
})

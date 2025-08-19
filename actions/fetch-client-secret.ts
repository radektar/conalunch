"use server"

import { headers } from "next/headers"
import { stripe } from "../lib/stripe"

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

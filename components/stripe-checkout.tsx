"use client"

import { useEffect, useState } from "react"
import { loadStripe } from "@stripe/stripe-js"
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js"
import { fetchClientSecret } from "../actions/fetch-client-secret"

// Check if we have valid Stripe configuration
const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
const isStripeConfigured = stripePublishableKey && 
  stripePublishableKey !== "pk_test_..." && 
  stripePublishableKey.length > 20

if (!isStripeConfigured) {
  console.warn("Stripe not properly configured. Stripe payments will be disabled.")
}

const stripePromise = isStripeConfigured ? loadStripe(stripePublishableKey!) : null

interface StripeCheckoutProps {
  amount: number
  onClose: () => void
}

export default function StripeCheckout({ amount, onClose }: StripeCheckoutProps) {
  const [clientSecret, setClientSecret] = useState<string>("")
  const [error, setError] = useState<string>("")

  useEffect(() => {
    const getClientSecret = async () => {
      console.log("Getting client secret for amount:", amount)
      try {
        const secret = await fetchClientSecret(amount)
        console.log("Received client secret:", secret ? "exists" : "missing")
        setClientSecret(secret)
      } catch (error) {
        console.error("Error fetching client secret:", error)
        setError("Błąd podczas inicjalizacji płatności")
      }
    }

    getClientSecret()
  }, [amount])

  const options = {
    clientSecret,
  }

  if (!isStripeConfigured) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg w-full max-w-md p-6">
          <div className="text-center">
            <h2 className="text-lg font-semibold mb-4">Płatność niedostępna</h2>
            <p className="text-gray-600 mb-4">Stripe nie jest skonfigurowany. Skorzystaj z innych metod płatności.</p>
            <button 
              onClick={onClose}
              className="bg-gray-500 hover:bg-gray-600 text-white px-4 py-2 rounded"
            >
              Zamknij
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-2xl max-h-[90vh] overflow-auto">
        <div className="p-4 border-b flex justify-between items-center">
          <h2 className="text-lg font-semibold">Płatność</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-xl font-bold">
            ×
          </button>
        </div>
        <div className="p-4">
          {error && <div className="text-red-600 mb-4 p-3 bg-red-50 rounded">{error}</div>}
          {!clientSecret && !error && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto"></div>
              <p className="mt-2 text-gray-600">Ładowanie formularza płatności...</p>
            </div>
          )}
          {clientSecret && (
            <EmbeddedCheckoutProvider stripe={stripePromise} options={options}>
              <EmbeddedCheckout />
            </EmbeddedCheckoutProvider>
          )}
        </div>
      </div>
    </div>
  )
}

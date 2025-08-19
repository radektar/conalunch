"use client"

import { useEffect, useState } from "react"
import { loadStripe } from "@stripe/stripe-js"
import { EmbeddedCheckoutProvider, EmbeddedCheckout } from "@stripe/react-stripe-js"
import { fetchClientSecret } from "../actions/fetch-client-secret"

// Use a fallback test key if environment variable is not available
const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "pk_test_..."

if (!stripePublishableKey || stripePublishableKey === "pk_test_...") {
  console.warn("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY not found. Using test mode.")
}

const stripePromise = loadStripe(stripePublishableKey)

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

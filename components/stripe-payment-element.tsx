"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { loadStripe } from "@stripe/stripe-js"
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js"
import { Button } from "@/components/ui/button"
import { fetchClientSecret } from "../actions/fetch-client-secret"

// Check if we have valid Stripe configuration
const stripePublishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
const isStripeConfigured = stripePublishableKey && 
  stripePublishableKey !== "pk_test_..." && 
  stripePublishableKey.length > 20

const stripePromise = isStripeConfigured ? loadStripe(stripePublishableKey!) : null

interface CheckoutFormProps {
  amount: number
  onSuccess: () => void
  onError: (error: string) => void
}

function CheckoutForm({ amount, onSuccess, onError }: CheckoutFormProps) {
  const stripe = useStripe()
  const elements = useElements()
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    if (!stripe || !elements) {
      return
    }

    setIsLoading(true)

    // For payment methods that require redirect (Apple Pay, Google Pay, BLIK)
    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/return`,
      },
      redirect: 'if_required', // Only redirect if absolutely necessary
    })

    if (error) {
      onError(error.message || "Wystąpił błąd podczas płatności")
      setIsLoading(false)
    } else if (paymentIntent) {
      // Payment was successful
      if (paymentIntent.status === 'succeeded') {
        console.log("✅ Payment succeeded:", paymentIntent.id)
        onSuccess()
      } else if (paymentIntent.status === 'requires_action') {
        // Payment requires additional action (3D Secure, etc.)
        onError("Płatność wymaga dodatkowego potwierdzenia")
      } else {
        onError("Płatność nie została zakończona")
      }
      setIsLoading(false)
    }
    // If no error and no paymentIntent, it means redirect happened
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />
      <Button
        type="submit"
        disabled={!stripe || isLoading}
        className="w-full h-12 bg-orange-500 hover:bg-orange-600 text-white font-medium"
      >
        {isLoading
          ? "Przetwarzanie..."
          : `Zapłać ${new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" }).format(amount)}`}
      </Button>
    </form>
  )
}

interface StripePaymentElementProps {
  amount: number
  clientSecret: string
  paymentProvider: string
  onClose: () => void
  onSuccess: () => void
}

export default function StripePaymentElement({ 
  amount, 
  clientSecret, 
  paymentProvider, 
  onClose, 
  onSuccess 
}: StripePaymentElementProps) {
  const [error, setError] = useState<string>("")

  // No need to fetch client secret anymore - it's passed as prop
  useEffect(() => {
    if (!clientSecret) {
      setError("Błąd podczas inicjalizacji płatności - brak client secret")
    }
  }, [clientSecret])

  const options = {
    clientSecret,
    appearance: {
      theme: "stripe" as const,
      variables: {
        colorPrimary: "#f97316", // orange-500
      },
    },
  }

  const handleSuccess = () => {
    onSuccess()
    onClose()
  }

  const handleError = (errorMessage: string) => {
    setError(errorMessage)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-md max-h-[90vh] overflow-auto">
        <div className="p-4 border-b flex justify-between items-center">
          <h2 className="text-lg font-semibold">
            {paymentProvider === 'apple' && 'Płatność Apple Pay'}
            {paymentProvider === 'google' && 'Płatność Google Pay'}
            {paymentProvider === 'blik' && 'Płatność BLIK'}
            {paymentProvider === 'stripe' && 'Płatność kartą'}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700 text-xl font-bold">
            ×
          </button>
        </div>
        <div className="p-6">
          {error && <div className="text-red-600 mb-4 p-3 bg-red-50 rounded border border-red-200">{error}</div>}
          {!clientSecret && !error && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto"></div>
              <p className="mt-2 text-gray-600">Ładowanie formularza płatności...</p>
            </div>
          )}
          {clientSecret && (
            <Elements stripe={stripePromise} options={options}>
              <CheckoutForm amount={amount} onSuccess={handleSuccess} onError={handleError} />
            </Elements>
          )}
        </div>
      </div>
    </div>
  )
}

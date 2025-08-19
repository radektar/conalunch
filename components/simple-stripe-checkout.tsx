"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CreditCard, Lock, X } from "lucide-react"

interface SimpleStripeCheckoutProps {
  amount: number
  onClose: () => void
  onSuccess: () => void
}

export default function SimpleStripeCheckout({ amount, onClose, onSuccess }: SimpleStripeCheckoutProps) {
  const [isProcessing, setIsProcessing] = useState(false)
  const [cardData, setCardData] = useState({
    number: "",
    expiry: "",
    cvc: "",
    name: "",
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsProcessing(true)

    // Symulacja przetwarzania płatności
    await new Promise((resolve) => setTimeout(resolve, 2000))

    setIsProcessing(false)
    onSuccess()
    onClose()
  }

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "")
    const matches = v.match(/\d{4,16}/g)
    const match = (matches && matches[0]) || ""
    const parts = []

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4))
    }

    if (parts.length) {
      return parts.join(" ")
    } else {
      return v
    }
  }

  const formatExpiry = (value: string) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "")
    if (v.length >= 2) {
      return v.substring(0, 2) + "/" + v.substring(2, 4)
    }
    return v
  }

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-md border border-gray-200">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-lg font-semibold flex items-center gap-2 text-gray-900">
            <Lock className="h-4 w-4 text-green-600" />
            Bezpieczna płatność
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-full hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <p className="text-sm text-blue-800">
              <strong>Tryb testowy:</strong> Użyj karty 4242 4242 4242 4242 z dowolną przyszłą datą i CVC
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="card-name" className="text-gray-700">
                Imię i nazwisko na karcie
              </Label>
              <Input
                id="card-name"
                type="text"
                placeholder="Jan Kowalski"
                value={cardData.name}
                onChange={(e) => setCardData({ ...cardData, name: e.target.value })}
                required
                className="mt-1 border-gray-300 focus:border-orange-500 focus:ring-orange-500"
              />
            </div>

            <div>
              <Label htmlFor="card-number" className="text-gray-700">
                Numer karty
              </Label>
              <Input
                id="card-number"
                type="text"
                placeholder="4242 4242 4242 4242"
                value={cardData.number}
                onChange={(e) => setCardData({ ...cardData, number: formatCardNumber(e.target.value) })}
                maxLength={19}
                required
                className="mt-1 border-gray-300 focus:border-orange-500 focus:ring-orange-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="card-expiry" className="text-gray-700">
                  Data ważności
                </Label>
                <Input
                  id="card-expiry"
                  type="text"
                  placeholder="MM/RR"
                  value={cardData.expiry}
                  onChange={(e) => setCardData({ ...cardData, expiry: formatExpiry(e.target.value) })}
                  maxLength={5}
                  required
                  className="mt-1 border-gray-300 focus:border-orange-500 focus:ring-orange-500"
                />
              </div>
              <div>
                <Label htmlFor="card-cvc" className="text-gray-700">
                  CVC
                </Label>
                <Input
                  id="card-cvc"
                  type="text"
                  placeholder="123"
                  value={cardData.cvc}
                  onChange={(e) => setCardData({ ...cardData, cvc: e.target.value.replace(/[^0-9]/g, "") })}
                  maxLength={4}
                  required
                  className="mt-1 border-gray-300 focus:border-orange-500 focus:ring-orange-500"
                />
              </div>
            </div>

            <div className="pt-4">
              <Button
                type="submit"
                disabled={isProcessing}
                className="w-full h-12 bg-orange-500 hover:bg-orange-600 text-white font-medium transition-colors"
              >
                {isProcessing ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Przetwarzanie...
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    Zapłać {new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" }).format(amount)}
                  </div>
                )}
              </Button>
            </div>
          </form>

          <div className="mt-4 text-xs text-gray-500 text-center">
            <p className="flex items-center justify-center gap-1">
              <Lock className="h-3 w-3" />
              Twoje dane są bezpieczne i szyfrowane
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

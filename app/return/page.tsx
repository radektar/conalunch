"use client"

import { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle, XCircle, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default function ReturnPage() {
  const searchParams = useSearchParams()
  const sessionId = searchParams.get("session_id")
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading")
  const [session, setSession] = useState<any>(null)

  useEffect(() => {
    if (!sessionId) {
      setStatus("error")
      return
    }

    const checkSession = async () => {
      try {
        const response = await fetch(`/api/checkout-session?session_id=${sessionId}`)
        const sessionData = await response.json()

        if (sessionData.status === "complete") {
          setStatus("success")
          setSession(sessionData)
        } else {
          setStatus("error")
        }
      } catch (error) {
        setStatus("error")
      }
    }

    checkSession()
  }, [sessionId])

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-orange-500 mb-4" />
            <p className="text-gray-600">Sprawdzamy status płatności...</p>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (status === "error") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 flex items-center justify-center">
        <Card className="w-full max-w-md mx-4">
          <CardHeader className="text-center">
            <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <CardTitle className="text-red-900">Błąd płatności</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-gray-600">Wystąpił problem z przetworzeniem płatności.</p>
            <Link href="/">
              <Button className="w-full">Powrót do zamówienia</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50 flex items-center justify-center">
      <Card className="w-full max-w-md mx-4">
        <CardHeader className="text-center">
          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <CardTitle className="text-green-900">Płatność zakończona pomyślnie!</CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          <p className="text-gray-600">Dziękujemy za zamówienie. Otrzymasz wkrótce potwierdzenie na email.</p>
          <div className="bg-gray-50 p-4 rounded-lg text-sm">
            <p>
              <strong>Numer sesji:</strong> {sessionId}
            </p>
          </div>
          <Link href="/">
            <Button className="w-full">Złóż kolejne zamówienie</Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}

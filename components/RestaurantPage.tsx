'use client'

import { useEffect, useMemo, useState } from "react"
import { Apple, Wallet, UtensilsCrossed, Clock, CalendarIcon, CreditCard, Loader2 } from "lucide-react"
import StripePaymentElement from "@/components/stripe-payment-element"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useToast } from "@/hooks/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Calendar } from "@/components/ui/calendar"

import QuantityStepper from "@/components/quantity-stepper"
import { RestaurantProvider, useRestaurant } from '@/contexts/RestaurantContext'
import { createOrderWithPayment, updatePaymentStatus, createPaymentIntentForExistingOrder } from "@/actions/fetch-client-secret"
import type { OrderMethod, PaymentProvider, OrderFormData } from "@/types/order.types"
import type { Restaurant } from '@/lib/tenant'

interface MenuItem {
  id: string
  name: string
  description: string | null
  price: number
  available: boolean
}

const PLN = new Intl.NumberFormat("pl-PL", { style: "currency", currency: "PLN" })

// Tryb testowy - zawsze pozwala na zamówienia
const TEST_MODE = true

interface RestaurantPageProps {
  restaurant: Restaurant
}

export default function RestaurantPage({ restaurant }: RestaurantPageProps) {
  return (
    <RestaurantProvider restaurant={restaurant}>
      <RestaurantContent />
    </RestaurantProvider>
  )
}

function RestaurantContent() {
  const restaurant = useRestaurant()
  const { toast } = useToast()
  const [method, setMethod] = useState<OrderMethod>("pickup")
  const [showStripePayment, setShowStripePayment] = useState(false)
  const [isProcessingOrder, setIsProcessingOrder] = useState(false)
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null)
  const [currentClientSecret, setCurrentClientSecret] = useState<string | null>(null)
  const [currentPaymentProvider, setCurrentPaymentProvider] = useState<PaymentProvider | null>(null)

  // Menu state
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [menuLoading, setMenuLoading] = useState(true)
  const [menuError, setMenuError] = useState<string | null>(null)
  const [menuQuantities, setMenuQuantities] = useState<Record<string, number>>({})

  // Get restaurant-specific business hours
  const orderingStart = restaurant.ordering_hours?.start ? parseInt(restaurant.ordering_hours.start.split(':')[0]) : 6
  const orderingEnd = restaurant.ordering_hours?.end ? parseInt(restaurant.ordering_hours.end.split(':')[0]) : 11
  const fulfillStart = restaurant.fulfillment_hours?.start ? parseInt(restaurant.fulfillment_hours.start.split(':')[0]) : 12
  const fulfillEnd = restaurant.fulfillment_hours?.end ? parseInt(restaurant.fulfillment_hours.end.split(':')[0]) : 16

  // Wspólny wybór przedziału czasowego
  const timeSlots = useMemo(() => generateTimeSlots(fulfillStart, fulfillEnd), [fulfillStart, fulfillEnd])
  const [pickupTime, setPickupTime] = useState<string>(timeSlots[0] || "")

  // Adres dla dostawy
  const [address, setAddress] = useState({
    street: "",
    houseNumber: "",
    apartmentNumber: "",
    postalCode: "",
    city: "",
  })

  // Zamów na inny dzień
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined)

  // Customer contact information
  const [customerInfo, setCustomerInfo] = useState({
    email: '',
    phone: ''
  })

  // Fetch menu items on component mount
  useEffect(() => {
    async function fetchMenu() {
      try {
        setMenuLoading(true)
        setMenuError(null)
        
        const response = await fetch('/api/menu')
        const data = await response.json()
        
        if (data.success && data.items) {
          setMenuItems(data.items)
          // Initialize quantities for all menu items
          const initialQuantities: Record<string, number> = {}
          data.items.forEach((item: MenuItem) => {
            initialQuantities[item.id] = 0
          })
          setMenuQuantities(initialQuantities)
        } else {
          setMenuError('Nie udało się pobrać menu')
        }
      } catch (error) {
        console.error('Error fetching menu:', error)
        setMenuError('Błąd podczas pobierania menu')
      } finally {
        setMenuLoading(false)
      }
    }
    
    fetchMenu()
  }, [restaurant.id])

  // Calculate totals from dynamic menu
  const itemsTotal = useMemo(() => {
    return menuItems.reduce((total, item) => {
      const quantity = menuQuantities[item.id] || 0
      return total + (quantity * item.price)
    }, 0)
  }, [menuItems, menuQuantities])

  const itemsCount = useMemo(() => {
    return Object.values(menuQuantities).reduce((sum, qty) => sum + qty, 0)
  }, [menuQuantities])

  // Helper function to update quantity for a specific menu item
  const updateMenuItemQuantity = (itemId: string, quantity: number) => {
    setMenuQuantities(prev => ({
      ...prev,
      [itemId]: Math.max(0, quantity)
    }))
  }

  const { isWithin, hh, mm, ss } = useLunchAvailability(orderingStart, orderingEnd)

  function getTodayBoundary(hour: number) {
    const d = new Date()
    d.setHours(hour, 0, 0, 0)
    return d
  }

  function useLunchAvailability(startHour: number, endHour: number) {
    const [now, setNow] = useState<Date>(() => new Date())

    useEffect(() => {
      const id = setInterval(() => setNow(new Date()), 1000)
      return () => clearInterval(id)
    }, [])

    const start = useMemo(() => getTodayBoundary(startHour), [startHour])
    const end = useMemo(() => getTodayBoundary(endHour), [endHour])
    const isWithin = TEST_MODE || (now >= start && now < end)

    const msLeft = Math.max(0, end.getTime() - now.getTime())
    const hh = Math.floor(msLeft / 1000 / 60 / 60)
    const mm = Math.floor((msLeft / 1000 / 60) % 60)
    const ss = Math.floor((msLeft / 1000) % 60)

    return { isWithin, start, end, hh, mm, ss }
  }

  // 30-minutowe przedziały: "HH:MM-HH:MM"
  function generateTimeSlots(startHour: number, endHour: number) {
    const slots: string[] = []
    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const startTime = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`
        let endHour = hour
        let endMinute = minute + 30
        if (endMinute >= 60) {
          endHour += 1
          endMinute = 0
        }
        const endTime = `${endHour.toString().padStart(2, "0")}:${endMinute.toString().padStart(2, "0")}`
        slots.push(`${startTime}-${endTime}`)
      }
    }
    return slots
  }

  function formatPolishDate(d?: Date) {
    if (!d) return null
    return new Intl.DateTimeFormat("pl-PL", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(d)
  }

  function validateOrder(customerInfo: { email: string; phone: string }, toast: any) {
    if (!customerInfo.email) {
      toast({
        title: "Brak adresu email",
        description: "Email jest wymagany do wysyłania potwierdzeń zamówienia",
        variant: "destructive"
      })
      return false
    }
    
    if (!customerInfo.phone) {
      toast({
        title: "Brak numeru telefonu", 
        description: "Numer telefonu jest wymagany do kontaktu w sprawie zamówienia",
        variant: "destructive"
      })
      return false
    }
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(customerInfo.email)) {
      toast({
        title: "Nieprawidłowy email",
        description: "Podaj poprawny adres email",
        variant: "destructive"
      })
      return false
    }
    
    // Basic phone validation (Polish format)
    const phoneRegex = /^(\+48\s?)?(\d{3}\s?\d{3}\s?\d{3}|\d{9})$/
    if (!phoneRegex.test(customerInfo.phone.replace(/\s/g, ''))) {
      toast({
        title: "Nieprawidłowy numer telefonu",
        description: "Podaj poprawny numer telefonu (9 cyfr lub +48...)",
        variant: "destructive"
      })
      return false
    }
    
    return true
  }

  async function handlePay(provider: PaymentProvider) {
    console.log("🔥 handlePay wywołane z:", provider)

    if (!validateOrder(customerInfo, toast)) {
      console.log("❌ Walidacja nie przeszła")
      return
    }

    if (isProcessingOrder) {
      console.log("❌ Zamówienie już w trakcie przetwarzania")
      return
    }

    setIsProcessingOrder(true)

    try {
      // If we already have an order, create new payment intent for different payment method
      if (currentOrderId) {
        console.log("♻️ Reusing existing order:", currentOrderId, "creating new payment intent for provider:", provider)
        
        try {
          const newPaymentResult = await createPaymentIntentForExistingOrder(
            currentOrderId, 
            itemsTotal, 
            provider
          )
          
          if (newPaymentResult.success && newPaymentResult.clientSecret) {
            setCurrentClientSecret(newPaymentResult.clientSecret)
            setCurrentPaymentProvider(provider)
            setShowStripePayment(true)
            console.log("✅ New payment intent created for existing order with provider:", provider)
            return
          }
        } catch (error) {
          console.warn("⚠️ Failed to create new payment intent for existing order:", error)
          // Fall through to create new order
          resetOrderState()
        }
      }

      // Prepare order data from dynamic menu items
      const orderItems = menuItems
        .filter(item => (menuQuantities[item.id] || 0) > 0)
        .map(item => ({
          menuItemId: item.id,
          quantity: menuQuantities[item.id],
          unitPrice: item.price
        }))

      if (orderItems.length === 0) {
        toast({
          title: "Brak pozycji",
          description: "Dodaj przynajmniej jedno danie do zamówienia",
          variant: "destructive"
        })
        return
      }

      // Prepare order data for database
      const orderData: OrderFormData = {
        method,
        pickupTime,
        orderDate: selectedDate ? selectedDate.toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        totalAmount: itemsTotal,
        items: orderItems,
        deliveryAddress: method === "delivery" ? {
          street: address.street,
          houseNumber: address.houseNumber,
          apartmentNumber: address.apartmentNumber,
          postalCode: address.postalCode,
          city: address.city
        } : undefined,
        customerInfo: {
          email: customerInfo.email,
          phone: customerInfo.phone
        }
      }

      // Create order with payment via API
      const response = await fetch('/api/orders/create-with-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          orderData,
          paymentProvider: provider
        })
      })
      
      const result = await response.json()
      
      if (!response.ok || !result.success || !result.clientSecret) {
        throw new Error(result.error || 'Failed to create payment intent')
      }

      setCurrentOrderId(result.orderId)
      setCurrentClientSecret(result.clientSecret)
      setCurrentPaymentProvider(provider)
      console.log("✅ Zamówienie utworzone, ID:", result.orderId, "Provider:", provider)

      // ALL payment methods now use Stripe - show payment modal
      setShowStripePayment(true)

    } catch (error) {
      console.error("❌ Błąd podczas tworzenia zamówienia:", error)
      toast({
        title: "Błąd",
        description: "Nie udało się złożyć zamówienia. Spróbuj ponownie.",
        variant: "destructive"
      })
    } finally {
      setIsProcessingOrder(false)
    }
  }

  async function handlePaymentSuccess(provider: PaymentProvider) {
    try {
      if (currentOrderId) {
        await updatePaymentStatus(currentOrderId, 'completed')
      }

      const methodLabel = method === "pickup" ? "Odbiór osobisty" : method === "dinein" ? "Na miejscu" : "Dostawa"
      let providerLabel: string
      switch (provider) {
        case "apple":
          providerLabel = "Apple Pay"
          break
        case "google":
          providerLabel = "Google Pay"
          break
        case "blik":
          providerLabel = "BLIK"
          break
        case "stripe":
          providerLabel = "Płatność kartą"
          break
        default:
          providerLabel = "Nieznana metoda płatności"
      }

      // Create order details from dynamic menu items
      const orderedItems = menuItems
        .filter(item => (menuQuantities[item.id] || 0) > 0)
        .map(item => `${menuQuantities[item.id]}× ${item.name}`)
        .join(', ')

      let details = `${orderedItems} • ${methodLabel} • ${pickupTime}`
      if (selectedDate) {
        details += ` • Data: ${formatPolishDate(selectedDate)}`
      }
      if (method === "delivery") {
        details += ` • ${address.street} ${address.houseNumber}${address.apartmentNumber ? `/${address.apartmentNumber}` : ""}, ${address.postalCode} ${address.city}`
      }
      details += ` • Razem ${PLN.format(itemsTotal)} • ${providerLabel}`

      console.log("🎉 Pokazuję toast:", details)
      toast({
        title: "Zamówienie złożone! 🎉",
        description: details,
        duration: 5000,
      })

      // Reset form
      const resetQuantities: Record<string, number> = {}
      menuItems.forEach(item => {
        resetQuantities[item.id] = 0
      })
      setMenuQuantities(resetQuantities)
      setMethod("pickup")
      setAddress({
        street: "",
        houseNumber: "",
        apartmentNumber: "",
        postalCode: "",
        city: "",
      })
      setCustomerInfo({
        email: "",
        phone: ""
      })
      setSelectedDate(undefined)
      setCurrentOrderId(null)
      setCurrentClientSecret(null)
      setCurrentPaymentProvider(null)

    } catch (error) {
      console.error("❌ Błąd podczas potwierdzania płatności:", error)
    }
  }

  function resetOrderState() {
    setCurrentOrderId(null)
    setCurrentClientSecret(null) 
    setCurrentPaymentProvider(null)
    setIsProcessingOrder(false)
  }

  function handleStripeSuccess() {
    setShowStripePayment(false)
    if (currentPaymentProvider) {
      handlePaymentSuccess(currentPaymentProvider)
    }
  }

  function handleStripeClose() {
    setShowStripePayment(false)
    setCurrentPaymentProvider(null)
    // Don't reset currentClientSecret or currentOrderId - allow reuse for different payment methods
    console.log("🚪 Payment modal closed, keeping order for reuse:", currentOrderId)
  }

  const methodOptions = [
    { value: "pickup", label: "Odbiór osobisty", desc: "Odbierz w restauracji" },
    { value: "dinein", label: "Na miejscu", desc: "Zjedz w lokalu" },
    { value: "delivery", label: "Dostawa", desc: "Dostarczymy do Ciebie" },
  ] as const

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b bg-white/80 backdrop-blur-md">
        <div className="mx-auto w-full max-w-md px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {restaurant.logo_url ? (
                <img 
                  src={restaurant.logo_url} 
                  alt={restaurant.name}
                  className="h-10 w-10 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-500">
                  <UtensilsCrossed className="h-5 w-5 text-white" />
                </div>
              )}
              <div>
                <h1 className="text-xl font-bold text-gray-900">{restaurant.name}</h1>
                <p className="text-sm text-gray-600">
                  Zamów lunch dziś do {restaurant.ordering_hours?.end || '11:00'}
                </p>
              </div>
            </div>
            <Badge variant="secondary" className="bg-orange-100 text-orange-800 font-medium">
              {formatPolishDate(new Date())}
            </Badge>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-6 py-6 space-y-4">
        {/* Status */}
        {!isWithin ? (
          <Alert variant="destructive" className="border-red-200 bg-red-50">
            <Clock className="h-4 w-4" />
            <AlertTitle className="text-red-900">Poza godzinami zamówień</AlertTitle>
            <AlertDescription className="text-red-700">
              <div className="mt-3">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="gap-2 bg-white hover:bg-gray-50">
                      <CalendarIcon className="h-4 w-4" />
                      Zamów na inny dzień
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[380px]">
                    <DialogHeader>
                      <DialogTitle>Wybierz datę realizacji</DialogTitle>
                    </DialogHeader>
                    <div className="pt-2">
                      <Calendar mode="single" selected={selectedDate} onSelect={setSelectedDate} initialFocus />
                    </div>
                    {selectedDate && (
                      <div className="text-sm text-gray-700">
                        Wybrana data: <span className="font-medium">{formatPolishDate(selectedDate)}</span>
                      </div>
                    )}
                  </DialogContent>
                </Dialog>
              </div>
            </AlertDescription>
          </Alert>
        ) : (
          <Alert className="border-green-200 bg-green-50">
            <Clock className="h-4 w-4 text-green-600" />
            <AlertTitle className="text-green-900">Zamówienia otwarte</AlertTitle>
            <AlertDescription className="text-green-700">
              <span className="font-mono text-lg font-bold">
                {String(hh).padStart(2, "0")}:{String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")}
              </span>{" "}
              do zamknięcia
            </AlertDescription>
          </Alert>
        )}

        {/* Menu dnia */}
        <section className="space-y-6">
          <h2 className="text-lg font-semibold text-gray-900">Menu lunchowe dnia</h2>
          
          {menuLoading ? (
            <Card className="overflow-hidden border-0 shadow-sm ring-1 ring-gray-200/50">
              <CardContent className="py-8 px-4">
                <div className="flex items-center justify-center gap-2">
                  <Loader2 className="h-5 w-5 animate-spin text-orange-500" />
                  <span className="text-gray-600">Ładowanie menu...</span>
                </div>
              </CardContent>
            </Card>
          ) : menuError ? (
            <Alert variant="destructive" className="border-red-200 bg-red-50">
              <AlertTitle className="text-red-900">Błąd</AlertTitle>
              <AlertDescription className="text-red-700">
                {menuError}
              </AlertDescription>
            </Alert>
          ) : menuItems.length === 0 ? (
            <Alert className="border-amber-200 bg-amber-50">
              <AlertTitle className="text-amber-900">Brak dostępnych dań</AlertTitle>
              <AlertDescription className="text-amber-700">
                Obecnie nie ma dostępnych pozycji w menu.
              </AlertDescription>
            </Alert>
          ) : (
            menuItems.map((item) => (
              <Card key={item.id} className="overflow-hidden border-0 shadow-sm ring-1 ring-gray-200/50">
                <CardContent className="py-3 px-4">
                  <div className="flex items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900">{item.name}</h3>
                      {item.description && (
                        <p className="text-sm text-gray-600 mt-0.5">{item.description}</p>
                      )}
                      <div className="text-lg font-bold text-gray-900 mt-2">{PLN.format(item.price)}</div>
                    </div>
                    <QuantityStepper
                      ariaLabelDecrement={`Zmniejsz ilość: ${item.name}`}
                      ariaLabelIncrement={`Zwiększ ilość: ${item.name}`}
                      value={menuQuantities[item.id] || 0}
                      onChange={(quantity) => updateMenuItemQuantity(item.id, quantity)}
                      min={0}
                      max={20}
                    />
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </section>

        {/* Sposób realizacji */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-200/50">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold text-gray-900">Sposób realizacji</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 overflow-hidden">
            <RadioGroup value={method} onValueChange={(v) => setMethod(v as OrderMethod)} className="space-y-3">
              {methodOptions.map((option) => {
                const isSelected = method === option.value
                const showPickup = isSelected && option.value === "pickup"
                const showDinein = isSelected && option.value === "dinein"
                const showDelivery = isSelected && option.value === "delivery"

                return (
                  <div key={option.value} className="w-full">
                    <div className="w-full overflow-hidden rounded-lg border border-gray-200">
                      {/* Rząd wyboru */}
                      <div className="grid grid-cols-[auto_1fr] items-start gap-3 p-4">
                        <RadioGroupItem
                          id={option.value}
                          value={option.value}
                          className="data-[state=checked]:border-orange-500 data-[state=checked]:text-orange-500"
                        />
                        <Label htmlFor={option.value} className="cursor-pointer min-w-0">
                          <div className="font-medium text-gray-900">{option.label}</div>
                          <div className="text-sm text-gray-600">{option.desc}</div>
                        </Label>
                      </div>

                      {/* Sekcje wewnątrz boxa */}
                      {(showPickup || showDinein) && (
                        <div className="border-t bg-gray-50 p-4">
                          <Label
                            htmlFor={`${option.value}-time`}
                            className="text-sm font-medium text-gray-900 mb-2 block"
                          >
                            {showPickup ? "Wybierz godzinę odbioru" : "Wybierz godzinę rezerwacji"}
                          </Label>
                          <Select value={pickupTime} onValueChange={setPickupTime}>
                            <SelectTrigger id={`${option.value}-time`} className="w-full">
                              <SelectValue placeholder="Wybierz godzinę" />
                            </SelectTrigger>
                            <SelectContent>
                              {timeSlots.map((time) => (
                                <SelectItem key={time} value={time}>
                                  {time}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      {showDelivery && (
                        <div className="border-t bg-gray-50 p-4 space-y-4">
                          <div>
                            <Label htmlFor="delivery-time" className="text-sm font-medium text-gray-900 mb-2 block">
                              Wybierz godzinę dostawy
                            </Label>
                            <Select value={pickupTime} onValueChange={setPickupTime}>
                              <SelectTrigger id="delivery-time" className="w-full">
                                <SelectValue placeholder="Wybierz godzinę" />
                              </SelectTrigger>
                              <SelectContent>
                                {timeSlots.map((time) => (
                                  <SelectItem key={time} value={time}>
                                    {time}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div>
                            <h4 className="text-sm font-medium text-gray-900 mb-3">Adres dostawy</h4>
                            <div className="grid grid-cols-1 gap-3">
                              <div>
                                <Label htmlFor="street" className="text-sm font-medium text-gray-700">
                                  Ulica
                                </Label>
                                <Input
                                  id="street"
                                  type="text"
                                  placeholder="np. Marszałkowska"
                                  value={address.street}
                                  onChange={(e) => setAddress((prev) => ({ ...prev, street: e.target.value }))}
                                  className="mt-1 w-full"
                                />
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <Label htmlFor="house-number" className="text-sm font-medium text-gray-700">
                                    Numer domu
                                  </Label>
                                  <Input
                                    id="house-number"
                                    type="text"
                                    placeholder="np. 15"
                                    value={address.houseNumber}
                                    onChange={(e) => setAddress((prev) => ({ ...prev, houseNumber: e.target.value }))}
                                    className="mt-1 w-full"
                                  />
                                </div>
                                <div>
                                  <Label htmlFor="apartment-number" className="text-sm font-medium text-gray-700">
                                    Numer mieszkania
                                  </Label>
                                  <Input
                                    id="apartment-number"
                                    type="text"
                                    placeholder="np. 5A"
                                    value={address.apartmentNumber}
                                    onChange={(e) =>
                                      setAddress((prev) => ({ ...prev, apartmentNumber: e.target.value }))
                                    }
                                    className="mt-1 w-full"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <Label htmlFor="postal-code" className="text-sm font-medium text-gray-700">
                                    Kod pocztowy
                                  </Label>
                                  <Input
                                    id="postal-code"
                                    type="text"
                                    placeholder="00-000"
                                    value={address.postalCode}
                                    onChange={(e) => setAddress((prev) => ({ ...prev, postalCode: e.target.value }))}
                                    className="mt-1 w-full"
                                  />
                                </div>
                                <div>
                                  <Label htmlFor="city" className="text-sm font-medium text-gray-700">
                                    Miasto
                                  </Label>
                                  <Input
                                    id="city"
                                    type="text"
                                    placeholder="np. Warszawa"
                                    value={address.city}
                                    onChange={(e) => setAddress((prev) => ({ ...prev, city: e.target.value }))}
                                    className="mt-1 w-full"
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </RadioGroup>
          </CardContent>
        </Card>

        {/* Customer Contact Information */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-200/50">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold text-gray-900">Dane kontaktowe</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="customer-email" className="text-sm font-medium text-gray-700">
                Adres email *
              </Label>
              <Input
                id="customer-email"
                type="email"
                placeholder="np. jan.kowalski@example.com"
                value={customerInfo.email}
                onChange={(e) => setCustomerInfo(prev => ({ ...prev, email: e.target.value }))}
                className="mt-1 w-full"
                required
              />
              <div className="text-xs text-gray-500 mt-1">
                Na ten email otrzymasz potwierdzenie zamówienia
              </div>
            </div>
            
            <div>
              <Label htmlFor="customer-phone" className="text-sm font-medium text-gray-700">
                Numer telefonu *
              </Label>
              <Input
                id="customer-phone"
                type="tel"
                placeholder="np. 123 456 789 lub +48 123 456 789"
                value={customerInfo.phone}
                onChange={(e) => setCustomerInfo(prev => ({ ...prev, phone: e.target.value }))}
                className="mt-1 w-full"
                required
              />
              <div className="text-xs text-gray-500 mt-1">
                Skontaktujemy się w razie potrzeby
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Podsumowanie i płatność */}
        <Card className="border-0 shadow-sm ring-1 ring-gray-200/50">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-semibold text-gray-900">Podsumowanie i płatność</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg bg-gray-50 p-4">
              <div className="flex justify-between items-center">
                <div>
                  <div className="text-sm text-gray-600">Łączna kwota</div>
                  <div className="text-2xl font-bold text-gray-900">{PLN.format(itemsTotal)}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm text-gray-600">Pozycji</div>
                  <div className="text-lg font-semibold text-gray-900">{itemsCount}</div>
                </div>
              </div>

              {/* Wybrana data realizacji */}
              {selectedDate && (
                <div className="mt-3 text-sm text-gray-700">
                  Data realizacji: <span className="font-medium">{formatPolishDate(selectedDate)}</span>
                </div>
              )}
            </div>

            {/* Show cancel option if order is already created */}
            {currentOrderId && (
              <div className="text-sm text-gray-600 bg-blue-50 p-3 rounded-lg">
                <div className="font-medium">Zamówienie zostało już utworzone (ID: {currentOrderId.slice(-8).toUpperCase()})</div>
                <div className="mt-1">Wybierz sposób płatności lub anuluj aby rozpocząć od nowa.</div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={resetOrderState}
                  className="mt-2"
                >
                  Anuluj i rozpocznij od nowa
                </Button>
              </div>
            )}

            {/* Przyciski płatności */}
            <div className="space-y-3">
              <Button
                size="lg"
                onClick={() => handlePay("apple")}
                disabled={isProcessingOrder || itemsCount === 0}
                className="w-full h-12 bg-black hover:bg-gray-800 text-white font-medium disabled:opacity-50"
              >
                {isProcessingOrder ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <Apple className="h-5 w-5 mr-2" />
                )}
                Zapłać przez Apple Pay
              </Button>

              <Button
                size="lg"
                variant="outline"
                onClick={() => handlePay("google")}
                disabled={isProcessingOrder || itemsCount === 0}
                className="w-full h-12 border-2 border-gray-300 hover:border-gray-400 font-medium disabled:opacity-50"
              >
                {isProcessingOrder ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                ) : (
                  <Wallet className="h-5 w-5 mr-2" />
                )}
                Zapłać przez Google Pay
              </Button>

              <Button
                size="lg"
                variant="outline"
                onClick={() => handlePay("blik")}
                disabled={isProcessingOrder || itemsCount === 0}
                className="w-full h-12 border-2 border-gray-300 hover:border-gray-400 font-medium disabled:opacity-50"
              >
                {isProcessingOrder ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600 mr-2"></div>
                ) : (
                  <CreditCard className="h-5 w-5 mr-2" />
                )}
                Zapłać przez BLIK
              </Button>

              <Button
                size="lg"
                variant="outline"
                onClick={() => handlePay("stripe")}
                disabled={isProcessingOrder || itemsCount === 0}
                className="w-full h-12 border-2 border-orange-300 hover:border-orange-400 font-medium text-orange-700 hover:text-orange-800 disabled:opacity-50"
              >
                {isProcessingOrder ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-orange-600 mr-2"></div>
                ) : (
                  <CreditCard className="h-5 w-5 mr-2" />
                )}
                Zapłać kartą
              </Button>
            </div>
          </CardContent>
        </Card>

        {showStripePayment && currentClientSecret && currentPaymentProvider && (
          <StripePaymentElement
            amount={itemsTotal}
            clientSecret={currentClientSecret}
            paymentProvider={currentPaymentProvider}
            onClose={handleStripeClose}
            onSuccess={handleStripeSuccess}
          />
        )}
      </main>
    </div>
  )
}

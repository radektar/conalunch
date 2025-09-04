import { type NextRequest, NextResponse } from "next/server"
import { stripe } from "../../../lib/stripe"
import { updatePaymentStatus } from "../../../actions/fetch-client-secret"
import { getRestaurantById } from "@/lib/tenant"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const paymentIntentId = searchParams.get("payment_intent")

  if (!paymentIntentId) {
    return NextResponse.json({ error: "Payment Intent ID is required" }, { status: 400 })
  }

  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId)
    
    // If payment succeeded, update our database with restaurant context from metadata
    if (paymentIntent.status === 'succeeded' && paymentIntent.metadata?.order_id) {
      const restaurantId = paymentIntent.metadata.restaurant_id
      const restaurant = restaurantId ? await getRestaurantById(restaurantId) : null
      
      if (!restaurant) {
        console.error(`❌ Restaurant not found for payment: ${restaurantId}`)
        return NextResponse.json({ error: "Restaurant not found" }, { status: 404 })
      }
      
      await updatePaymentStatus(
        paymentIntent.metadata.order_id, 
        'completed',
        paymentIntent.id,
        restaurant
      )
      console.log(`✅ Updated payment status for order: ${paymentIntent.metadata.order_id} (${restaurant.name})`)
    }
    
    return NextResponse.json(paymentIntent)
  } catch (error) {
    console.error("Error retrieving PaymentIntent:", error)
    return NextResponse.json({ error: "Failed to retrieve payment intent" }, { status: 500 })
  }
}

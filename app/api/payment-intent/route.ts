import { type NextRequest, NextResponse } from "next/server"
import { stripe } from "../../../lib/stripe"
import { updatePaymentStatus } from "../../../actions/fetch-client-secret"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const paymentIntentId = searchParams.get("payment_intent")

  if (!paymentIntentId) {
    return NextResponse.json({ error: "Payment Intent ID is required" }, { status: 400 })
  }

  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId)
    
    // If payment succeeded, update our database
    if (paymentIntent.status === 'succeeded' && paymentIntent.metadata?.order_id) {
      await updatePaymentStatus(
        paymentIntent.metadata.order_id, 
        'completed',
        paymentIntent.id
      )
      console.log("✅ Updated payment status for order:", paymentIntent.metadata.order_id)
    }
    
    return NextResponse.json(paymentIntent)
  } catch (error) {
    console.error("Error retrieving PaymentIntent:", error)
    return NextResponse.json({ error: "Failed to retrieve payment intent" }, { status: 500 })
  }
}

import { type NextRequest, NextResponse } from "next/server"
import { stripe } from "../../../lib/stripe"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const sessionId = searchParams.get("session_id")

  if (!sessionId) {
    return NextResponse.json({ error: "Session ID is required" }, { status: 400 })
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    
    // Log restaurant context if available in metadata
    if (session.metadata?.restaurant_slug) {
      console.log(`🔍 Retrieved checkout session for ${session.metadata.restaurant_slug}:`, sessionId)
    }
    
    return NextResponse.json(session)
  } catch (error) {
    console.error("Error retrieving checkout session:", error)
    return NextResponse.json({ error: "Failed to retrieve session" }, { status: 500 })
  }
}

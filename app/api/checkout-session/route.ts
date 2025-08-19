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
    return NextResponse.json(session)
  } catch (error) {
    return NextResponse.json({ error: "Failed to retrieve session" }, { status: 500 })
  }
}

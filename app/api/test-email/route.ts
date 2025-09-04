import { NextRequest, NextResponse } from 'next/server'
import { NotificationService } from '../../../lib/notification-service'
import { getTenantFromRequest } from '@/lib/tenant'

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()
    
    if (!email) {
      return NextResponse.json({ error: 'Email required' }, { status: 400 })
    }

    // Get restaurant context for branded email test
    const restaurant = await getTenantFromRequest(request)
    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: 'Restaurant not found for email test' },
        { status: 404 }
      )
    }

    console.log(`🧪 Testing email configuration for ${restaurant.name}...`)
    console.log('📧 Test email recipient:', email)
    
    // Check environment variables
    const resendApiKey = process.env.RESEND_API_KEY
    const resendFromEmail = process.env.RESEND_FROM_EMAIL
    
    console.log('🔧 Resend API Key configured:', !!resendApiKey)
    console.log('📨 From email configured:', resendFromEmail)
    console.log(`🏢 Restaurant email config:`, {
      name: restaurant.name,
      fromEmail: restaurant.resend_from_email,
      replyTo: restaurant.resend_reply_to
    })

    // Create a test order object with restaurant context
    const testOrder = {
      id: 'test-order-' + Date.now(),
      order_date: new Date().toISOString().split('T')[0],
      pickup_time: '12:00',
      order_method: 'pickup' as const,
      total_amount: 25.50,
      status: 'confirmed' as const,
      customer: { email },
      order_items: [{
        quantity: 1,
        unit_price: 15.50,
        total_price: 15.50,
        menu_item: {
          name: 'Test Dish - Burger z frytkami',
          description: `Test confirmation email for ${restaurant.name}`
        }
      }]
    }

    console.log(`📤 Attempting to send ${restaurant.name} branded test email...`)
    const result = await NotificationService.sendOrderConfirmation(testOrder as any, email, restaurant)
    
    console.log('✅ Email result:', result)
    
    return NextResponse.json({ 
      success: result.success, 
      message: result.success ? `Test email sent successfully for ${restaurant.name}!` : 'Email failed to send',
      error: result.error,
      restaurant: restaurant.name,
      config: {
        hasApiKey: !!resendApiKey,
        fromEmail: resendFromEmail,
        restaurantFromEmail: restaurant.resend_from_email,
        restaurantReplyTo: restaurant.resend_reply_to
      }
    })
  } catch (error) {
    console.error('❌ Test email error:', error)
    return NextResponse.json({ 
      success: false,
      error: 'Test failed: ' + (error instanceof Error ? error.message : 'Unknown error')
    }, { status: 500 })
  }
}

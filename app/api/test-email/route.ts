import { NextRequest, NextResponse } from 'next/server'
import { NotificationService } from '../../../lib/notification-service'

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()
    
    if (!email) {
      return NextResponse.json({ error: 'Email required' }, { status: 400 })
    }

    console.log('🧪 Testing email configuration...')
    console.log('📧 Test email recipient:', email)
    
    // Check environment variables
    const resendApiKey = process.env.RESEND_API_KEY
    const resendFromEmail = process.env.RESEND_FROM_EMAIL
    
    console.log('🔧 Resend API Key configured:', !!resendApiKey)
    console.log('📨 From email configured:', resendFromEmail)

    // Create a test order object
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
        menu_item: {
          name: 'Test Dish - Burger z frytkami',
          description: 'Test confirmation email'
        }
      }]
    }

    console.log('📤 Attempting to send test email...')
    const result = await NotificationService.sendOrderConfirmation(testOrder as any, email)
    
    console.log('✅ Email result:', result)
    
    return NextResponse.json({ 
      success: result.success, 
      message: result.success ? 'Test email sent successfully!' : 'Email failed to send',
      error: result.error,
      config: {
        hasApiKey: !!resendApiKey,
        fromEmail: resendFromEmail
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

import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '../../../../lib/stripe'
import { updatePaymentStatus } from '../../../../actions/fetch-client-secret'
import { OrderService } from '../../../../lib/order-service'
import { NotificationService } from '../../../../lib/notification-service'

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

export async function POST(request: NextRequest) {
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature || !webhookSecret) {
    console.error('Missing Stripe signature or webhook secret')
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }

  let event
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
  } catch (err) {
    console.error('Webhook signature verification failed:', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object
        console.log('💰 Payment succeeded:', paymentIntent.id)
        
        if (paymentIntent.metadata?.order_id) {
          // Update payment status
          await updatePaymentStatus(
            paymentIntent.metadata.order_id,
            'completed',
            paymentIntent.id
          )
          console.log('✅ Updated payment status for order:', paymentIntent.metadata.order_id)
          
          // Send order confirmation email
          try {
            console.log('🔍 Fetching order for email notification:', paymentIntent.metadata.order_id)
            const order = await OrderService.getOrderWithItems(paymentIntent.metadata.order_id)
            
            if (!order) {
              console.error('❌ No order found with ID:', paymentIntent.metadata.order_id)
              return
            }
            
            console.log('📋 Order retrieved:', {
              id: order.id,
              hasCustomer: !!order.customer,
              customerEmail: order.customer?.email,
              orderStatus: order.status
            })
            
            if (order && order.customer?.email) {
              console.log('📧 Sending confirmation email to:', order.customer.email)
              console.log('🔧 Email service config check:', {
                hasResendKey: !!process.env.RESEND_API_KEY,
                fromEmail: process.env.RESEND_FROM_EMAIL
              })
              
              const emailResult = await NotificationService.sendOrderConfirmation(order, order.customer.email)
              
              if (emailResult.success) {
                console.log('✅ Order confirmation email sent successfully:', emailResult.data)
              } else {
                console.error('❌ Failed to send confirmation email:', emailResult.error)
              }
            } else {
              console.warn('⚠️ No customer email found for order:', paymentIntent.metadata.order_id)
              console.warn('📋 Order customer data:', order.customer)
            }
          } catch (emailError) {
            console.error('❌ Error sending confirmation email:', emailError)
            console.error('📋 Error details:', {
              name: emailError instanceof Error ? emailError.name : 'Unknown',
              message: emailError instanceof Error ? emailError.message : emailError,
              stack: emailError instanceof Error ? emailError.stack : 'No stack trace'
            })
          }
        }
        break

      case 'payment_intent.payment_failed':
        const failedPayment = event.data.object
        console.log('❌ Payment failed:', failedPayment.id)
        
        if (failedPayment.metadata?.order_id) {
          await updatePaymentStatus(
            failedPayment.metadata.order_id,
            'failed',
            failedPayment.id
          )
          console.log('❌ Updated failed payment status for order:', failedPayment.metadata.order_id)
        }
        break

      default:
        console.log('Unhandled event type:', event.type)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Error processing webhook:', error)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}

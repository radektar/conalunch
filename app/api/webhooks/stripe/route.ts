import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '../../../../lib/stripe'
import { updatePaymentStatus } from '../../../../actions/fetch-client-secret'
import { OrderService } from '../../../../lib/order-service'
import { NotificationService } from '../../../../lib/notification-service'
import { getRestaurantById } from '@/lib/tenant'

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
        const orderId = paymentIntent.metadata?.order_id
        const restaurantId = paymentIntent.metadata?.restaurant_id
        const restaurantSlug = paymentIntent.metadata?.restaurant_slug

        console.log(`💰 Payment succeeded for order ${orderId} (restaurant: ${restaurantSlug})`)
        
        if (orderId && restaurantId) {
          // Get restaurant context from metadata
          const restaurant = await getRestaurantById(restaurantId)
          if (!restaurant) {
            console.error(`❌ Restaurant not found: ${restaurantId} (${restaurantSlug})`)
            break
          }

          // Update payment status with restaurant context
          await updatePaymentStatus(
            orderId,
            'completed',
            paymentIntent.id,
            restaurant
          )
          console.log(`✅ Updated payment status for order: ${orderId} (${restaurant.name})`)
          
          // Send restaurant-branded order confirmation email
          try {
            console.log(`🔍 Fetching order for ${restaurant.name} email notification:`, orderId)
            const order = await OrderService.getOrderWithItems(orderId, restaurantId)
            
            if (!order) {
              console.error('❌ No order found with ID:', orderId)
              break
            }
            
            console.log('📋 Order retrieved:', {
              id: order.id,
              restaurant: restaurant.name,
              hasCustomer: !!order.customer,
              customerEmail: order.customer?.email,
              orderStatus: order.status
            })
            
            if (order && order.customer?.email) {
              console.log(`📧 Sending ${restaurant.name} confirmation email to:`, order.customer.email)
              
              const emailResult = await NotificationService.sendOrderConfirmation(
                order, 
                order.customer.email,
                restaurant
              )
              
              if (emailResult.success) {
                console.log(`✅ ${restaurant.name} confirmation email sent successfully:`, emailResult.data)
              } else {
                console.error(`❌ Failed to send ${restaurant.name} confirmation email:`, emailResult.error)
              }
            } else {
              console.warn('⚠️ No customer email found for order:', orderId)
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
        const failedPaymentIntent = event.data.object
        const failedOrderId = failedPaymentIntent.metadata?.order_id
        const failedRestaurantId = failedPaymentIntent.metadata?.restaurant_id
        const failedRestaurantSlug = failedPaymentIntent.metadata?.restaurant_slug

        console.log(`❌ Payment failed for order ${failedOrderId} (restaurant: ${failedRestaurantSlug})`)
        
        if (failedOrderId && failedRestaurantId) {
          const restaurant = await getRestaurantById(failedRestaurantId)
          if (restaurant) {
            await updatePaymentStatus(
              failedOrderId,
              'failed',
              failedPaymentIntent.id,
              restaurant
            )
            console.log(`❌ Updated failed payment status for order: ${failedOrderId} (${restaurant.name})`)
          }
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

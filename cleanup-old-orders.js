const { createClient } = require('@supabase/supabase-js')
require('dotenv').config()

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing required environment variables:')
  console.error('NEXT_PUBLIC_SUPABASE_URL:', !!supabaseUrl)
  console.error('SUPABASE_SERVICE_ROLE_KEY:', !!supabaseServiceKey)
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function cleanupOldOrders() {
  console.log('🧹 Starting cleanup of old orders without restaurant_id...')
  
  try {
    // First, let's see what we're dealing with
    console.log('\n📊 Analyzing current data...')
    
    const { data: ordersWithoutRestaurant, error: ordersError } = await supabase
      .from('orders')
      .select('id')
      .is('restaurant_id', null)
    
    if (ordersError) {
      console.error('Error fetching orders:', ordersError)
      return
    }
    
    console.log(`Found ${ordersWithoutRestaurant.length} orders without restaurant_id`)
    
    if (ordersWithoutRestaurant.length === 0) {
      console.log('✅ No cleanup needed - all orders have restaurant_id')
      return
    }
    
    const orderIds = ordersWithoutRestaurant.map(o => o.id)
    
    // Check related data
    const { data: orderItems } = await supabase
      .from('order_items')
      .select('id')
      .in('order_id', orderIds)
    
    const { data: payments } = await supabase
      .from('payments')
      .select('id')
      .in('order_id', orderIds)
    
    console.log(`Found ${orderItems?.length || 0} order items to delete`)
    console.log(`Found ${payments?.length || 0} payments to delete`)
    
    // Start cleanup - order matters due to foreign keys
    console.log('\n🗑️  Starting deletion process...')
    
    // 1. Delete order_events if they exist
    try {
      const { error: eventsError } = await supabase
        .from('order_events')
        .delete()
        .in('order_id', orderIds)
      
      if (eventsError && !eventsError.message.includes('relation "order_events" does not exist')) {
        console.error('Error deleting order events:', eventsError)
      } else {
        console.log('✅ Deleted order events (if any)')
      }
    } catch (e) {
      console.log('ℹ️  Order events table does not exist, skipping...')
    }
    
    // 2. Delete payments
    if (payments && payments.length > 0) {
      const { error: paymentsError } = await supabase
        .from('payments')
        .delete()
        .in('order_id', orderIds)
      
      if (paymentsError) {
        console.error('Error deleting payments:', paymentsError)
        return
      }
      console.log(`✅ Deleted ${payments.length} payments`)
    }
    
    // 3. Delete order items
    if (orderItems && orderItems.length > 0) {
      const { error: itemsError } = await supabase
        .from('order_items')
        .delete()
        .in('order_id', orderIds)
      
      if (itemsError) {
        console.error('Error deleting order items:', itemsError)
        return
      }
      console.log(`✅ Deleted ${orderItems.length} order items`)
    }
    
    // 4. Delete the orders themselves
    const { error: ordersDeleteError } = await supabase
      .from('orders')
      .delete()
      .in('id', orderIds)
    
    if (ordersDeleteError) {
      console.error('Error deleting orders:', ordersDeleteError)
      return
    }
    console.log(`✅ Deleted ${orderIds.length} orders`)
    
    // 5. Clean up orphaned customers
    console.log('\n🧹 Cleaning up orphaned customers...')
    
    // Get all customers
    const { data: allCustomers } = await supabase
      .from('customers')
      .select('id')
    
    if (allCustomers && allCustomers.length > 0) {
      // Get customers that are still referenced by orders
      const { data: referencedCustomers } = await supabase
        .from('orders')
        .select('customer_id')
        .not('customer_id', 'is', null)
      
      const referencedIds = new Set(referencedCustomers?.map(o => o.customer_id) || [])
      const orphanedCustomers = allCustomers.filter(c => !referencedIds.has(c.id))
      
      if (orphanedCustomers.length > 0) {
        const { error: customersError } = await supabase
          .from('customers')
          .delete()
          .in('id', orphanedCustomers.map(c => c.id))
        
        if (customersError) {
          console.error('Error deleting orphaned customers:', customersError)
        } else {
          console.log(`✅ Deleted ${orphanedCustomers.length} orphaned customers`)
        }
      } else {
        console.log('ℹ️  No orphaned customers found')
      }
    }
    
    // Final verification
    console.log('\n📊 Final verification...')
    const { data: remainingOrders } = await supabase
      .from('orders')
      .select('id')
      .is('restaurant_id', null)
    
    const { data: totalOrders } = await supabase
      .from('orders')
      .select('id')
    
    const { data: totalCustomers } = await supabase
      .from('customers')
      .select('id')
    
    console.log(`Remaining orders without restaurant_id: ${remainingOrders?.length || 0}`)
    console.log(`Total orders remaining: ${totalOrders?.length || 0}`)
    console.log(`Total customers remaining: ${totalCustomers?.length || 0}`)
    
    console.log('\n✅ Cleanup completed successfully!')
    
  } catch (error) {
    console.error('❌ Cleanup failed:', error)
  }
}

// Run the cleanup
cleanupOldOrders().then(() => {
  console.log('Script finished')
  process.exit(0)
}).catch(error => {
  console.error('Script failed:', error)
  process.exit(1)
})

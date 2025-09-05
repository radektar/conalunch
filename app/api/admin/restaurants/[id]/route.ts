import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

// GET: Get individual restaurant with full details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Get restaurant with domains and basic stats
    const { data: restaurant, error } = await supabase
      .from('restaurants')
      .select(`
        *,
        restaurant_domains(host, is_primary, verified_at),
        menu_items(count),
        orders(count)
      `)
      .eq('id', id)
      .single()

    if (error) throw error

    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: 'Restaurant not found' },
        { status: 404 }
      )
    }

    // Get additional statistics
    const today = new Date().toISOString().split('T')[0]
    
    // Today's orders
    const { data: todayOrders } = await supabase
      .from('orders')
      .select('total_amount')
      .eq('restaurant_id', id)
      .eq('order_date', today)
      .in('status', ['confirmed', 'preparing', 'ready', 'completed'])

    // Menu items count
    const { count: menuItemsCount } = await supabase
      .from('menu_items')
      .select('*', { count: 'exact', head: true })
      .eq('restaurant_id', id)

    // Total orders count
    const { count: totalOrdersCount } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true })
      .eq('restaurant_id', id)

    const todayRevenue = todayOrders?.reduce((sum, order) => sum + (order.total_amount || 0), 0) || 0

    const restaurantWithStats = {
      ...restaurant,
      stats: {
        menu_items_count: menuItemsCount || 0,
        total_orders_count: totalOrdersCount || 0,
        today_orders_count: todayOrders?.length || 0,
        today_revenue: todayRevenue
      }
    }

    return NextResponse.json({
      success: true,
      data: restaurantWithStats
    })

  } catch (error) {
    console.error('Error fetching restaurant:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch restaurant' },
      { status: 500 }
    )
  }
}

// PUT: Update individual restaurant
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    // Remove id from update data to prevent conflicts
    const { id: _, ...updateData } = body

    // Update restaurant
    const { data: restaurant, error } = await supabase
      .from('restaurants')
      .update({
        ...updateData,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: 'Restaurant not found' },
        { status: 404 }
      )
    }

    // If slug was updated, update the primary domain
    if (updateData.slug) {
      const { error: domainError } = await supabase
        .from('restaurant_domains')
        .update({ 
          host: `${updateData.slug}.conaobiad.com`,
          verified_at: new Date().toISOString()
        })
        .eq('restaurant_id', id)
        .eq('is_primary', true)

      if (domainError) {
        console.error('Error updating domain:', domainError)
        // Don't fail the entire operation, just log the error
      }
    }

    return NextResponse.json({
      success: true,
      data: restaurant,
      message: 'Restaurant updated successfully'
    })

  } catch (error) {
    console.error('Error updating restaurant:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to update restaurant' },
      { status: 500 }
    )
  }
}

// DELETE: Deactivate restaurant
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Soft delete by setting status to inactive
    const { data: restaurant, error } = await supabase
      .from('restaurants')
      .update({ 
        status: 'inactive',
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw error

    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: 'Restaurant not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      message: `Restaurant "${restaurant.name}" deactivated successfully`
    })

  } catch (error) {
    console.error('Error deactivating restaurant:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to deactivate restaurant' },
      { status: 500 }
    )
  }
}

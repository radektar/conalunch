import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

// GET: Get orders for a specific restaurant
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    
    // Get query parameters for filtering
    const dateFilter = searchParams.get('dateFilter') || 'today'
    const statusFilter = searchParams.get('statusFilter') || 'all'
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = (page - 1) * limit

    // Build date filter
    let dateQuery = supabase
      .from('orders')
      .select(`
        id,
        order_date,
        pickup_time,
        order_method,
        status,
        total_amount,
        notes,
        delivery_street,
        delivery_house_number,
        delivery_apartment_number,
        delivery_postal_code,
        delivery_city,
        created_at,
        customers (
          first_name,
          last_name,
          email,
          phone
        ),
        order_items (
          id,
          quantity,
          unit_price,
          total_price,
          menu_items (
            name,
            description
          )
        )
      `)
      .eq('restaurant_id', id)
      .order('created_at', { ascending: false })

    // Apply date filter
    const today = new Date().toISOString().split('T')[0]
    switch (dateFilter) {
      case 'today':
        dateQuery = dateQuery.eq('order_date', today)
        break
      case 'week':
        const weekAgo = new Date()
        weekAgo.setDate(weekAgo.getDate() - 7)
        dateQuery = dateQuery.gte('order_date', weekAgo.toISOString().split('T')[0])
        break
      case 'month':
        const monthAgo = new Date()
        monthAgo.setMonth(monthAgo.getMonth() - 1)
        dateQuery = dateQuery.gte('order_date', monthAgo.toISOString().split('T')[0])
        break
      // 'all' - no additional filter
    }

    // Apply status filter
    if (statusFilter !== 'all') {
      dateQuery = dateQuery.eq('status', statusFilter)
    }

    // Apply pagination
    dateQuery = dateQuery.range(offset, offset + limit - 1)

    const { data: orders, error } = await dateQuery

    if (error) {
      console.error('Error fetching orders:', error)
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }

    // Transform data to match expected format
    const transformedOrders = orders?.map(order => ({
      id: order.id,
      order_date: order.order_date,
      pickup_time: order.pickup_time,
      order_method: order.order_method,
      status: order.status,
      total_amount: order.total_amount,
      notes: order.notes,
      delivery_street: order.delivery_street,
      delivery_house_number: order.delivery_house_number,
      delivery_apartment_number: order.delivery_apartment_number,
      delivery_postal_code: order.delivery_postal_code,
      delivery_city: order.delivery_city,
      created_at: order.created_at,
      customer: {
        first_name: order.customers?.first_name || null,
        last_name: order.customers?.last_name || null,
        email: order.customers?.email || null,
        phone: order.customers?.phone || null
      },
      order_items: order.order_items?.map(item => ({
        id: item.id,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total_price: item.total_price,
        menu_item: {
          name: item.menu_items?.name || 'Unknown Item',
          description: item.menu_items?.description
        }
      })) || []
    })) || []

    return NextResponse.json({ 
      success: true, 
      orders: transformedOrders,
      pagination: {
        page,
        limit,
        total: transformedOrders.length
      }
    })
  } catch (error) {
    console.error('Error in GET /api/admin/restaurants/[id]/orders:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

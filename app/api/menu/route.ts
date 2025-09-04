import { NextRequest, NextResponse } from 'next/server'
import { OrderService } from '@/lib/order-service'
import { getTenantFromRequest } from '@/lib/tenant'

export async function GET(request: NextRequest) {
  try {
    const restaurant = await getTenantFromRequest(request)
    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: 'Restaurant not found' },
        { status: 404 }
      )
    }
    
    const menuItems = await OrderService.getMenuItems(restaurant.id)
    
    return NextResponse.json({
      success: true,
      items: menuItems,
      restaurant: {
        name: restaurant.name,
        logo_url: restaurant.logo_url,
        ordering_hours: restaurant.ordering_hours,
        fulfillment_hours: restaurant.fulfillment_hours
      }
    })
  } catch (error) {
    console.error('Error fetching menu items:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch menu items' },
      { status: 500 }
    )
  }
}

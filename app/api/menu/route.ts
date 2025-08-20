import { NextResponse } from 'next/server'
import { OrderService } from '@/lib/order-service'

export async function GET() {
  try {
    const menuItems = await OrderService.getMenuItems()
    
    return NextResponse.json({
      success: true,
      items: menuItems
    })
  } catch (error) {
    console.error('Error fetching menu items:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch menu items' },
      { status: 500 }
    )
  }
}

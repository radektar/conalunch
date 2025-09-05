import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

interface MenuItem {
  restaurant_id: string
  name: string
  description: string
  price: number
  category: string
  available: boolean
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const csvFile = formData.get('csv') as File
    const restaurantId = formData.get('restaurantId') as string

    if (!csvFile || !restaurantId) {
      return NextResponse.json(
        { success: false, error: 'CSV file and restaurant ID required' },
        { status: 400 }
      )
    }

    // Verify restaurant exists
    const { data: restaurant, error: restaurantError } = await supabase
      .from('restaurants')
      .select('id, name')
      .eq('id', restaurantId)
      .single()

    if (restaurantError || !restaurant) {
      return NextResponse.json(
        { success: false, error: 'Restaurant not found' },
        { status: 404 }
      )
    }

    // Parse CSV
    const csvText = await csvFile.text()
    const lines = csvText.split('\n').filter(line => line.trim())
    
    if (lines.length < 2) {
      return NextResponse.json(
        { success: false, error: 'CSV file must contain headers and at least one data row' },
        { status: 400 }
      )
    }

    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, '').toLowerCase())
    
    // Validate required headers
    const requiredHeaders = ['name', 'description', 'price', 'category', 'available']
    const missingHeaders = requiredHeaders.filter(header => !headers.includes(header))
    
    if (missingHeaders.length > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Missing required headers: ${missingHeaders.join(', ')}`,
          expectedFormat: 'name,description,price,category,available'
        },
        { status: 400 }
      )
    }

    // Parse data rows
    const menuItems: MenuItem[] = []
    const errors: string[] = []

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''))
      
      if (values.length !== headers.length) {
        errors.push(`Row ${i + 1}: Column count mismatch`)
        continue
      }

      const rowData: Record<string, string> = {}
      headers.forEach((header, index) => {
        rowData[header] = values[index]
      })

      // Validate required fields
      if (!rowData.name || !rowData.price || !rowData.category) {
        errors.push(`Row ${i + 1}: Missing required fields (name, price, category)`)
        continue
      }

      // Validate price
      const price = parseFloat(rowData.price)
      if (isNaN(price) || price < 0) {
        errors.push(`Row ${i + 1}: Invalid price "${rowData.price}"`)
        continue
      }

      // Validate available
      const availableStr = rowData.available?.toLowerCase()
      if (!['true', 'false'].includes(availableStr)) {
        errors.push(`Row ${i + 1}: Available must be "true" or "false", got "${rowData.available}"`)
        continue
      }

      menuItems.push({
        restaurant_id: restaurantId,
        name: rowData.name,
        description: rowData.description || '',
        price: price,
        category: rowData.category,
        available: availableStr === 'true'
      })
    }

    // Check if we have any valid items
    if (menuItems.length === 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'No valid menu items found in CSV',
          validationErrors: errors
        },
        { status: 400 }
      )
    }

    // If there are errors but also valid items, return preview with warnings
    if (errors.length > 0 && menuItems.length > 0) {
      return NextResponse.json({
        success: false,
        error: 'Some rows have validation errors',
        validationErrors: errors,
        validItems: menuItems.length,
        preview: menuItems.slice(0, 5) // Preview first 5 items
      }, { status: 400 })
    }

    // Replace existing menu items for this restaurant
    const { error: deleteError } = await supabase
      .from('menu_items')
      .delete()
      .eq('restaurant_id', restaurantId)

    if (deleteError) {
      console.error('Error deleting existing menu:', deleteError)
      return NextResponse.json(
        { success: false, error: 'Failed to clear existing menu' },
        { status: 500 }
      )
    }

    // Insert new menu items in batches
    const batchSize = 100
    let insertedCount = 0

    for (let i = 0; i < menuItems.length; i += batchSize) {
      const batch = menuItems.slice(i, i + batchSize)
      
      const { data, error: insertError } = await supabase
        .from('menu_items')
        .insert(batch)
        .select('id')

      if (insertError) {
        console.error('Error inserting menu items:', insertError)
        return NextResponse.json(
          { success: false, error: 'Failed to import menu items' },
          { status: 500 }
        )
      }

      insertedCount += data?.length || 0
    }

    return NextResponse.json({
      success: true,
      imported: insertedCount,
      restaurant: restaurant.name,
      message: `Successfully imported ${insertedCount} menu items for ${restaurant.name}`,
      categories: [...new Set(menuItems.map(item => item.category))],
      summary: {
        total: insertedCount,
        available: menuItems.filter(item => item.available).length,
        unavailable: menuItems.filter(item => !item.available).length
      }
    })

  } catch (error) {
    console.error('CSV import error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error during CSV import' },
      { status: 500 }
    )
  }
}

// GET: Download sample CSV template
export async function GET() {
  try {
    const sampleCsv = `name,description,price,category,available
"Kotlet Schabowy","Kotlet z ziemniakami i surówką",18.50,"Dania Główne",true
"Rosół z Makaronem","Domowy rosół z makaronem",12.00,"Zupy",true
"Pierogi Ruskie","Pierogi z twarogiem i ziemniakami",15.00,"Dania Główne",false
"Sałatka Grecka","Świeża sałatka z fetą i oliwkami",14.00,"Sałatki",true
"Kawa Americano","Świeżo parzona kawa",8.00,"Napoje",true`

    return new Response(sampleCsv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="sample-menu.csv"'
      }
    })
  } catch (error) {
    console.error('Error generating sample CSV:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to generate sample CSV' },
      { status: 500 }
    )
  }
}

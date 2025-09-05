import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

// GET: List all restaurants with pagination and filtering
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const status = searchParams.get('status') // Filter by status
    const search = searchParams.get('search') // Search by name or slug

    let query = supabase
      .from('restaurants')
      .select(`
        *,
        restaurant_domains!inner(host, is_primary, verified_at)
      `)

    // Apply filters
    if (status && status !== 'all') {
      query = query.eq('status', status)
    }

    if (search) {
      query = query.or(`name.ilike.%${search}%,slug.ilike.%${search}%`)
    }

    // Apply pagination
    const from = (page - 1) * limit
    const to = from + limit - 1

    const { data: restaurants, error, count } = await query
      .range(from, to)
      .order('created_at', { ascending: false })

    if (error) throw error

    // Get total count for pagination
    const { count: totalCount } = await supabase
      .from('restaurants')
      .select('*', { count: 'exact', head: true })

    return NextResponse.json({
      success: true,
      data: restaurants || [],
      pagination: {
        page,
        limit,
        total: totalCount || 0,
        pages: Math.ceil((totalCount || 0) / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching restaurants:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch restaurants' },
      { status: 500 }
    )
  }
}

// POST: Create new restaurant
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate required fields
    const { name, slug, contact_email } = body
    if (!name || !slug || !contact_email) {
      return NextResponse.json(
        { success: false, error: 'Name, slug, and contact email are required' },
        { status: 400 }
      )
    }

    // Check if slug is unique
    const { data: existingRestaurant } = await supabase
      .from('restaurants')
      .select('id')
      .eq('slug', slug)
      .single()

    if (existingRestaurant) {
      return NextResponse.json(
        { success: false, error: 'Restaurant slug already exists' },
        { status: 400 }
      )
    }

    // Prepare restaurant data
    const restaurantData = {
      name,
      slug,
      status: body.status || 'active',
      logo_url: body.logo_url || null,
      timezone: body.timezone || 'Europe/Warsaw',
      contact_email,
      contact_phone: body.contact_phone || null,
      address: body.address || null,
      resend_from_email: body.resend_from_email || `${name} <noreply@conaobiad.com>`,
      resend_reply_to: body.resend_reply_to || contact_email,
      ordering_hours: body.ordering_hours || { start: '06:00', end: '11:00' },
      fulfillment_hours: body.fulfillment_hours || { start: '12:00', end: '16:00' }
    }

    // Create restaurant
    const { data: restaurant, error: restaurantError } = await supabase
      .from('restaurants')
      .insert(restaurantData)
      .select()
      .single()

    if (restaurantError) throw restaurantError

    // Create primary domain
    const domainData = {
      restaurant_id: restaurant.id,
      host: `${slug}.conaobiad.com`,
      is_primary: true,
      verified_at: new Date().toISOString()
    }

    const { error: domainError } = await supabase
      .from('restaurant_domains')
      .insert(domainData)

    if (domainError) {
      // Rollback restaurant creation if domain creation fails
      await supabase.from('restaurants').delete().eq('id', restaurant.id)
      throw domainError
    }

    return NextResponse.json({
      success: true,
      data: restaurant,
      message: `Restaurant "${name}" created successfully with domain ${slug}.conaobiad.com`
    }, { status: 201 })

  } catch (error) {
    console.error('Error creating restaurant:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create restaurant' },
      { status: 500 }
    )
  }
}

// PUT: Update restaurant (bulk update)
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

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

// DELETE: Deactivate restaurant (soft delete)
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Restaurant ID is required' },
        { status: 400 }
      )
    }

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
      message: 'Restaurant deactivated successfully'
    })

  } catch (error) {
    console.error('Error deactivating restaurant:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to deactivate restaurant' },
      { status: 500 }
    )
  }
}

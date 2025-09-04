import { supabase } from './supabase'

export interface Restaurant {
  id: string
  name: string
  slug: string
  status: string
  logo_url?: string
  contact_email?: string
  contact_phone?: string
  address?: string
  resend_from_email?: string
  resend_reply_to?: string
  stripe_connect_account_id?: string // Reserved for future Stripe Connect (unused in current implementation)
  ordering_hours?: { start: string; end: string }
  fulfillment_hours?: { start: string; end: string }
  timezone: string
}

export async function getTenantFromRequest(request: Request): Promise<Restaurant | null> {
  const host = request.headers.get('host')
  if (!host) return null
  
  try {
    const { data, error } = await supabase
      .from('restaurant_domains')
      .select(`
        restaurant:restaurants (
          id, name, slug, status, logo_url, contact_email, contact_phone,
          address, resend_from_email, resend_reply_to, stripe_connect_account_id,
          ordering_hours, fulfillment_hours, timezone
        )
      `)
      .eq('host', host)
      .eq('restaurants.status', 'active')
      .single()
    
    if (error || !data?.restaurant) return null
    return data.restaurant as Restaurant
  } catch (error) {
    console.error('Error fetching tenant:', error)
    return null
  }
}

export async function getTenantFromHeaders(): Promise<Restaurant | null> {
  const { headers } = await import('next/headers')
  const headersList = await headers()
  const restaurantSlug = headersList.get('x-restaurant-slug')
  const host = headersList.get('host')
  
  // Debug: console.log('🔍 Tenant resolution - Host:', host, 'Slug:', restaurantSlug)
  
  // Try to get restaurant from slug header first
  if (restaurantSlug) {
    try {
      const { data, error } = await supabase
        .from('restaurants')
        .select('*')
        .eq('slug', restaurantSlug)
        .eq('status', 'active')
        .single()
      
      if (!error && data) return data as Restaurant
    } catch (error) {
      console.error('Error fetching tenant from headers:', error)
    }
  }
  
  // For localhost development, check if we have a specific port mapping
  if (host && (host.includes('localhost') || host.includes('127.0.0.1'))) {
    // Try to find restaurant by exact host:port match first
    try {
      const { data, error } = await supabase
        .from('restaurant_domains')
        .select(`
          restaurant:restaurants (
            id, name, slug, status, logo_url, contact_email, contact_phone,
            address, resend_from_email, resend_reply_to, stripe_connect_account_id,
            ordering_hours, fulfillment_hours, timezone
          )
        `)
        .eq('host', host)
        .eq('restaurants.status', 'active')
        .single()
      
      if (!error && data?.restaurant) {
        // console.log('✅ Found restaurant by localhost port:', data.restaurant.name)
        return data.restaurant as Restaurant
      } else {
        // console.log('❌ No restaurant found for host:', host, 'Error:', error?.message)
      }
    } catch (error) {
      console.error('Error fetching restaurant by localhost port:', error)
    }
    
    // Fallback to default restaurant for localhost:3000 or plain localhost
    if (host === 'localhost:3000' || host === 'localhost') {
      try {
        const { data, error } = await supabase
          .from('restaurants')
          .select('*')
          .eq('slug', 'cechowa') // Default restaurant
          .eq('status', 'active')
          .single()
        
        if (!error && data) return data as Restaurant
      } catch (error) {
        console.error('Error fetching default restaurant:', error)
      }
    }
  }
  
  // Try to resolve by domain mapping
  if (host) {
    try {
      const { data, error } = await supabase
        .from('restaurant_domains')
        .select(`
          restaurant:restaurants (
            id, name, slug, status, logo_url, contact_email, contact_phone,
            address, resend_from_email, resend_reply_to, stripe_connect_account_id,
            ordering_hours, fulfillment_hours, timezone
          )
        `)
        .eq('host', host)
        .eq('restaurants.status', 'active')
        .single()
      
      if (!error && data?.restaurant) return data.restaurant as Restaurant
    } catch (error) {
      console.error('Error fetching tenant by domain:', error)
    }
  }
  
  return null
}

export async function getRestaurantById(id: string): Promise<Restaurant | null> {
  try {
    const { data, error } = await supabase
      .from('restaurants')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) return null
    return data as Restaurant
  } catch (error) {
    console.error('Error fetching restaurant by ID:', error)
    return null
  }
}

export async function getDefaultRestaurant(): Promise<Restaurant | null> {
  try {
    const { data, error } = await supabase
      .from('restaurants')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: true })
      .limit(1)
      .single()
    
    if (error) return null
    return data as Restaurant
  } catch (error) {
    console.error('Error fetching default restaurant:', error)
    return null
  }
}

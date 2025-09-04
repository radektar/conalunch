#!/usr/bin/env node

/**
 * Add Test Restaurants Script
 * Creates additional restaurants for multi-tenant testing
 */

const fs = require('fs')
const path = require('path')

// Simple env loader
function loadEnv() {
  const envPath = path.join(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) {
    return {}
  }
  
  const env = {}
  const content = fs.readFileSync(envPath, 'utf8')
  content.split('\n').forEach(line => {
    const [key, ...valueParts] = line.split('=')
    if (key && valueParts.length > 0) {
      env[key.trim()] = valueParts.join('=').trim()
    }
  })
  return env
}

async function addTestRestaurants() {
  console.log('🏪 Adding Test Restaurants for Multi-Tenant Testing...\n')
  
  const envVars = loadEnv()
  const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY
  
  if (!supabaseUrl || !supabaseKey) {
    console.log('❌ Missing Supabase credentials')
    return false
  }
  
  try {
    const { createClient } = require('@supabase/supabase-js')
    const supabase = createClient(supabaseUrl, supabaseKey)
    
    // Test restaurants to create
    const testRestaurants = [
      {
        name: 'Bistro Mokotów',
        slug: 'mokotow',
        contact_email: 'kontakt@bistromokotow.pl',
        contact_phone: '+48 22 123 4567',
        address: 'ul. Mokotowska 15, 00-640 Warszawa',
        resend_from_email: 'Bistro Mokotów <noreply@bistromokotow.pl>',
        resend_reply_to: 'kontakt@bistromokotow.pl',
        ordering_hours: { start: '07:00', end: '12:00' },
        fulfillment_hours: { start: '12:30', end: '17:00' },
        domains: ['mokotow.conaobiad.com', 'localhost:3001']
      },
      {
        name: 'Restauracja Wilanów',
        slug: 'wilanow',
        contact_email: 'zamowienia@wilanow-restaurant.pl',
        contact_phone: '+48 22 987 6543',
        address: 'ul. Wilanowska 42, 02-958 Warszawa',
        resend_from_email: 'Restauracja Wilanów <noreply@wilanow-restaurant.pl>',
        resend_reply_to: 'zamowienia@wilanow-restaurant.pl',
        ordering_hours: { start: '06:30', end: '11:30' },
        fulfillment_hours: { start: '12:00', end: '16:30' },
        domains: ['wilanow.conaobiad.com', 'localhost:3002']
      },
      {
        name: 'Kuchnia Praga',
        slug: 'praga',
        contact_email: 'hello@kuchnia-praga.pl',
        contact_phone: '+48 22 555 7890',
        address: 'ul. Targowa 28, 03-733 Warszawa',
        resend_from_email: 'Kuchnia Praga <noreply@kuchnia-praga.pl>',
        resend_reply_to: 'hello@kuchnia-praga.pl',
        ordering_hours: { start: '08:00', end: '13:00' },
        fulfillment_hours: { start: '13:30', end: '18:00' },
        domains: ['praga.conaobiad.com', 'localhost:3003']
      }
    ]
    
    console.log('🔄 Creating restaurants...\n')
    
    for (const restaurant of testRestaurants) {
      // Check if restaurant already exists
      const { data: existing } = await supabase
        .from('restaurants')
        .select('id, name, slug')
        .eq('slug', restaurant.slug)
        .single()
      
      let restaurantId
      
      if (existing) {
        console.log(`⚠️  Restaurant "${restaurant.name}" (${restaurant.slug}) already exists`)
        restaurantId = existing.id
      } else {
        // Create restaurant
        const { data: newRestaurant, error: restaurantError } = await supabase
          .from('restaurants')
          .insert({
            name: restaurant.name,
            slug: restaurant.slug,
            contact_email: restaurant.contact_email,
            contact_phone: restaurant.contact_phone,
            address: restaurant.address,
            resend_from_email: restaurant.resend_from_email,
            resend_reply_to: restaurant.resend_reply_to,
            ordering_hours: restaurant.ordering_hours,
            fulfillment_hours: restaurant.fulfillment_hours,
            status: 'active'
          })
          .select()
          .single()
        
        if (restaurantError) {
          console.log(`❌ Failed to create restaurant "${restaurant.name}":`, restaurantError.message)
          continue
        }
        
        restaurantId = newRestaurant.id
        console.log(`✅ Created restaurant: ${restaurant.name} (${restaurant.slug})`)
      }
      
      // Create domains
      for (const domain of restaurant.domains) {
        const { data: existingDomain } = await supabase
          .from('restaurant_domains')
          .select('id')
          .eq('host', domain)
          .single()
        
        if (existingDomain) {
          console.log(`   ⚠️  Domain ${domain} already exists`)
        } else {
          const { error: domainError } = await supabase
            .from('restaurant_domains')
            .insert({
              restaurant_id: restaurantId,
              host: domain,
              is_primary: domain.includes('conaobiad.com'),
              verified_at: new Date().toISOString()
            })
          
          if (domainError) {
            console.log(`   ❌ Failed to create domain ${domain}:`, domainError.message)
          } else {
            console.log(`   ✅ Created domain: ${domain}`)
          }
        }
      }
      
      // Create some sample menu items for this restaurant
      const menuItems = [
        {
          id: `${restaurant.slug}-dish-1`,
          name: 'Dzisiejszy lunch specjalny',
          description: `Specjalność dnia w ${restaurant.name}`,
          price: 28.50,
          category: 'główne',
          available: true,
          restaurant_id: restaurantId
        },
        {
          id: `${restaurant.slug}-dish-2`,
          name: 'Zupa dnia + drugie danie',
          description: `Zestaw obiadowy w ${restaurant.name}`,
          price: 24.00,
          category: 'zestawy',
          available: true,
          restaurant_id: restaurantId
        }
      ]
      
      for (const item of menuItems) {
        const { error: menuError } = await supabase
          .from('menu_items')
          .upsert(item, { onConflict: 'id' })
        
        if (menuError) {
          console.log(`   ❌ Failed to create menu item for ${restaurant.name}:`, menuError.message)
        } else {
          console.log(`   ✅ Created menu item: ${item.name}`)
        }
      }
      
      console.log()
    }
    
    // Summary
    console.log('🎉 Test restaurants setup complete!\n')
    
    // Show all restaurants
    const { data: allRestaurants } = await supabase
      .from('restaurants')
      .select(`
        *,
        domains:restaurant_domains(host, is_primary)
      `)
      .eq('status', 'active')
      .order('created_at')
    
    console.log('📋 All Active Restaurants:')
    allRestaurants.forEach((restaurant, index) => {
      console.log(`\n${index + 1}. ${restaurant.name} (${restaurant.slug})`)
      console.log(`   📧 Email: ${restaurant.contact_email}`)
      console.log(`   📞 Phone: ${restaurant.contact_phone}`)
      console.log(`   📍 Address: ${restaurant.address}`)
      console.log(`   ⏰ Ordering: ${restaurant.ordering_hours.start} - ${restaurant.ordering_hours.end}`)
      console.log(`   🍽️  Fulfillment: ${restaurant.fulfillment_hours.start} - ${restaurant.fulfillment_hours.end}`)
      console.log(`   🌐 Domains:`)
      restaurant.domains.forEach(domain => {
        const isPrimary = domain.is_primary ? ' (primary)' : ''
        console.log(`      - ${domain.host}${isPrimary}`)
      })
    })
    
    console.log('\n🔗 Test URLs:')
    console.log('1. Default (Restauracja Cechowa): http://localhost:3000')
    console.log('2. Bistro Mokotów: http://localhost:3001')
    console.log('3. Restauracja Wilanów: http://localhost:3002')
    console.log('4. Kuchnia Praga: http://localhost:3003')
    
    console.log('\n💡 To test different ports:')
    console.log('   npm run dev -- --port 3001  # For Bistro Mokotów')
    console.log('   npm run dev -- --port 3002  # For Restauracja Wilanów')
    console.log('   npm run dev -- --port 3003  # For Kuchnia Praga')
    
    return true
    
  } catch (error) {
    console.log('❌ Failed to create test restaurants:', error.message)
    return false
  }
}

// Run the script
addTestRestaurants().then(success => {
  process.exit(success ? 0 : 1)
})

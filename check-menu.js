#!/usr/bin/env node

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

async function checkMenu() {
  console.log('🍽️ Checking Menu Items by Restaurant...\n')
  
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
    
    // Get all restaurants with their menu items
    const { data: restaurants, error } = await supabase
      .from('restaurants')
      .select(`
        name,
        slug,
        ordering_hours,
        menu_items (
          id,
          name,
          description,
          price,
          category,
          available
        )
      `)
      .eq('status', 'active')
      .order('name')
    
    if (error) {
      console.log('❌ Error fetching restaurants and menu:', error.message)
      return false
    }
    
    restaurants.forEach((restaurant, index) => {
      console.log(`${index + 1}. **${restaurant.name}** (${restaurant.slug})`)
      console.log(`   ⏰ Ordering: ${restaurant.ordering_hours.start} - ${restaurant.ordering_hours.end}`)
      console.log(`   🍽️ Menu Items:`)
      
      if (restaurant.menu_items && restaurant.menu_items.length > 0) {
        restaurant.menu_items.forEach((item, itemIndex) => {
          const available = item.available ? '✅' : '❌'
          console.log(`      ${itemIndex + 1}. ${item.name} ${available}`)
          console.log(`         Description: ${item.description}`)
          console.log(`         Price: ${item.price} zł`)
          console.log(`         Category: ${item.category}`)
          console.log()
        })
      } else {
        console.log(`      ⚠️ No menu items found`)
      }
      console.log()
    })
    
    // Specifically check Bistro Mokotów
    console.log('🔍 Specifically checking Bistro Mokotów:')
    console.log('=' .repeat(50))
    
    const { data: mokotowMenu, error: mokotowError } = await supabase
      .from('menu_items')
      .select('*')
      .eq('restaurant_id', (
        await supabase
          .from('restaurants')
          .select('id')
          .eq('slug', 'mokotow')
          .single()
      ).data?.id)
    
    if (mokotowError) {
      console.log('❌ Error fetching Mokotów menu:', mokotowError.message)
    } else if (mokotowMenu && mokotowMenu.length > 0) {
      console.log(`✅ Found ${mokotowMenu.length} menu items for Bistro Mokotów:`)
      mokotowMenu.forEach((item, index) => {
        console.log(`   ${index + 1}. ${item.name}`)
        console.log(`      ID: ${item.id}`)
        console.log(`      Description: ${item.description}`)
        console.log(`      Price: ${item.price} zł`)
        console.log(`      Available: ${item.available}`)
        console.log()
      })
    } else {
      console.log('❌ No menu items found for Bistro Mokotów')
    }
    
    return true
    
  } catch (error) {
    console.log('❌ Check failed:', error.message)
    return false
  }
}

// Run the check
checkMenu().then(success => {
  process.exit(success ? 0 : 1)
})

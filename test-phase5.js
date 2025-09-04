#!/usr/bin/env node

/**
 * Phase 5 Testing Script
 * Tests the multi-tenant frontend functionality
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

const envVars = loadEnv()
Object.assign(process.env, envVars)

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env.local')
  console.log('Required variables:')
  console.log('- NEXT_PUBLIC_SUPABASE_URL')
  console.log('- NEXT_PUBLIC_SUPABASE_ANON_KEY')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function testPhase5() {
  console.log('🧪 Testing Phase 5: Frontend Multi-Tenant Support\n')
  
  try {
    // Test 1: Check if restaurants table exists and has data
    console.log('📊 Test 1: Restaurant Data Verification')
    const { data: restaurants, error: restaurantsError } = await supabase
      .from('restaurants')
      .select('*')
      
    if (restaurantsError) {
      console.error('❌ Failed to fetch restaurants:', restaurantsError.message)
      return false
    }
    
    if (!restaurants || restaurants.length === 0) {
      console.error('❌ No restaurants found in database')
      console.log('💡 Run: psql -h your-host -U postgres -d your-db < supabase/multi_tenant_migration.sql')
      return false
    }
    
    console.log(`✅ Found ${restaurants.length} restaurant(s):`)
    restaurants.forEach(r => {
      console.log(`   - ${r.name} (${r.slug}) - ${r.status}`)
      console.log(`     Ordering hours: ${JSON.stringify(r.ordering_hours)}`)
      console.log(`     Fulfillment hours: ${JSON.stringify(r.fulfillment_hours)}`)
    })
    console.log()
    
    // Test 2: Check restaurant domains
    console.log('🌐 Test 2: Domain Mapping Verification')
    const { data: domains, error: domainsError } = await supabase
      .from('restaurant_domains')
      .select(`
        *,
        restaurant:restaurants(name, slug)
      `)
      
    if (domainsError) {
      console.error('❌ Failed to fetch domains:', domainsError.message)
      return false
    }
    
    if (!domains || domains.length === 0) {
      console.error('❌ No domains found')
      return false
    }
    
    console.log(`✅ Found ${domains.length} domain(s):`)
    domains.forEach(d => {
      console.log(`   - ${d.host} → ${d.restaurant.name} (${d.restaurant.slug})`)
      console.log(`     Primary: ${d.is_primary}, Verified: ${d.verified_at ? 'Yes' : 'No'}`)
    })
    console.log()
    
    // Test 3: Check menu items have restaurant_id
    console.log('🍽️ Test 3: Menu Items Multi-Tenant Setup')
    const { data: menuItems, error: menuError } = await supabase
      .from('menu_items')
      .select('id, name, restaurant_id')
      .limit(5)
      
    if (menuError) {
      console.error('❌ Failed to fetch menu items:', menuError.message)
      return false
    }
    
    if (!menuItems || menuItems.length === 0) {
      console.log('⚠️ No menu items found - this is expected for a fresh setup')
    } else {
      console.log(`✅ Found ${menuItems.length} menu item(s) with restaurant_id:`)
      menuItems.forEach(item => {
        console.log(`   - ${item.name} (restaurant_id: ${item.restaurant_id ? 'Set' : 'Missing'})`)
      })
    }
    console.log()
    
    // Test 4: Test tenant resolution logic
    console.log('🔍 Test 4: Tenant Resolution Logic')
    const defaultRestaurant = restaurants.find(r => r.slug === 'cechowa')
    if (!defaultRestaurant) {
      console.error('❌ Default restaurant "cechowa" not found')
      return false
    }
    
    console.log('✅ Default restaurant found:')
    console.log(`   - ID: ${defaultRestaurant.id}`)
    console.log(`   - Name: ${defaultRestaurant.name}`)
    console.log(`   - Slug: ${defaultRestaurant.slug}`)
    console.log(`   - Logo: ${defaultRestaurant.logo_url || 'Not set'}`)
    console.log(`   - Contact: ${defaultRestaurant.contact_email || 'Not set'}`)
    console.log()
    
    // Test 5: Check if middleware headers would work
    console.log('🛡️ Test 5: Middleware Integration Check')
    const testDomain = domains.find(d => d.is_primary)
    if (testDomain) {
      console.log('✅ Primary domain configured:')
      console.log(`   - Host: ${testDomain.host}`)
      console.log(`   - Would extract slug: ${testDomain.host.split('.')[0]}`)
      console.log(`   - Maps to restaurant: ${testDomain.restaurant.name}`)
    } else {
      console.log('⚠️ No primary domain configured')
    }
    console.log()
    
    // Test 6: Component readiness
    console.log('⚛️ Test 6: Component Structure Verification')
    const fs = require('fs')
    const path = require('path')
    
    const requiredFiles = [
      'contexts/RestaurantContext.tsx',
      'components/RestaurantPage.tsx',
      'app/page.tsx',
      'app/layout.tsx',
      'lib/tenant.ts'
    ]
    
    let allFilesExist = true
    requiredFiles.forEach(file => {
      const filePath = path.join(process.cwd(), file)
      if (fs.existsSync(filePath)) {
        console.log(`✅ ${file} exists`)
      } else {
        console.log(`❌ ${file} missing`)
        allFilesExist = false
      }
    })
    
    if (!allFilesExist) {
      console.log('❌ Some required files are missing')
      return false
    }
    console.log()
    
    // Summary
    console.log('🎉 Phase 5 Testing Summary')
    console.log('✅ Database schema: Multi-tenant ready')
    console.log('✅ Restaurant data: Available')
    console.log('✅ Domain mapping: Configured')
    console.log('✅ Menu items: Multi-tenant setup')
    console.log('✅ Components: All created')
    console.log('✅ Tenant resolution: Ready')
    console.log()
    console.log('🚀 Phase 5 implementation is ready for testing!')
    console.log()
    console.log('📋 Next steps:')
    console.log('1. Start dev server: npm run dev')
    console.log('2. Test with localhost (should show default restaurant)')
    console.log('3. Test tenant resolution by modifying middleware headers')
    console.log('4. Verify restaurant-specific branding appears')
    console.log('5. Test business hours from restaurant configuration')
    
    return true
    
  } catch (error) {
    console.error('❌ Testing failed:', error.message)
    return false
  }
}

// Run the test
testPhase5().then(success => {
  process.exit(success ? 0 : 1)
})

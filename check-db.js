#!/usr/bin/env node

/**
 * Database Check Script
 * Verifies that the multi-tenant database setup is complete
 */

const fs = require('fs')
const path = require('path')

// Simple env loader
function loadEnv() {
  const envPath = path.join(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) {
    console.log('❌ .env.local file not found')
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

async function checkDatabase() {
  console.log('🔍 Checking Database Setup...\n')
  
  const envVars = loadEnv()
  const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY
  
  if (!supabaseUrl || !supabaseKey) {
    console.log('❌ Missing Supabase credentials in .env.local')
    console.log('Required variables:')
    console.log('- NEXT_PUBLIC_SUPABASE_URL')
    console.log('- NEXT_PUBLIC_SUPABASE_ANON_KEY')
    return false
  }
  
  console.log('✅ Environment variables found')
  console.log(`   Supabase URL: ${supabaseUrl}`)
  console.log(`   Supabase Key: ${supabaseKey.substring(0, 20)}...`)
  console.log()
  
  try {
    // Try to import and use supabase
    const { createClient } = require('@supabase/supabase-js')
    const supabase = createClient(supabaseUrl, supabaseKey)
    
    console.log('📊 Testing database connection...')
    
    // Test 1: Check if restaurants table exists
    const { data: restaurants, error: restaurantsError } = await supabase
      .from('restaurants')
      .select('*')
      .limit(1)
      
    if (restaurantsError) {
      console.log('❌ Restaurants table not found or accessible')
      console.log('Error:', restaurantsError.message)
      console.log()
      console.log('💡 Solution: Run the database migration:')
      console.log('   psql -h YOUR_HOST -U postgres -d YOUR_DB < supabase/multi_tenant_migration.sql')
      return false
    }
    
    console.log('✅ Restaurants table exists')
    
    // Test 2: Check if we have restaurant data
    const { data: allRestaurants, error: allError } = await supabase
      .from('restaurants')
      .select('*')
      
    if (allError || !allRestaurants || allRestaurants.length === 0) {
      console.log('❌ No restaurants found in database')
      console.log()
      console.log('💡 Solution: The migration should create a default restaurant.')
      console.log('   Check if the migration completed successfully.')
      return false
    }
    
    console.log(`✅ Found ${allRestaurants.length} restaurant(s):`)
    allRestaurants.forEach(r => {
      console.log(`   - ${r.name} (${r.slug}) - Status: ${r.status}`)
    })
    console.log()
    
    // Test 3: Check restaurant domains
    const { data: domains, error: domainsError } = await supabase
      .from('restaurant_domains')
      .select('*')
      
    if (domainsError) {
      console.log('❌ Restaurant domains table not found')
      console.log('Error:', domainsError.message)
      return false
    }
    
    console.log(`✅ Found ${domains ? domains.length : 0} domain(s) configured`)
    
    console.log()
    console.log('🎉 Database setup is complete!')
    console.log('The application should now work on localhost:3000')
    
    return true
    
  } catch (error) {
    console.log('❌ Database connection failed:', error.message)
    console.log()
    console.log('💡 Possible solutions:')
    console.log('1. Check your .env.local file has correct Supabase credentials')
    console.log('2. Verify your Supabase project is active')
    console.log('3. Run the database migration script')
    return false
  }
}

// Run the check
checkDatabase().then(success => {
  process.exit(success ? 0 : 1)
})

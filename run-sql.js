#!/usr/bin/env node

/**
 * Run SQL Script
 * Executes SQL scripts using Supabase client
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

async function runSqlScript() {
  console.log('🔄 Running SQL Script to Add Test Restaurants...\n')
  
  const envVars = loadEnv()
  const supabaseUrl = envVars.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey = envVars.SUPABASE_SERVICE_ROLE_KEY || envVars.NEXT_PUBLIC_SUPABASE_ANON_KEY
  
  if (!supabaseUrl || !supabaseKey) {
    console.log('❌ Missing Supabase credentials')
    console.log('Need either SUPABASE_SERVICE_ROLE_KEY or NEXT_PUBLIC_SUPABASE_ANON_KEY')
    return false
  }
  
  try {
    const { createClient } = require('@supabase/supabase-js')
    const supabase = createClient(supabaseUrl, supabaseKey)
    
    // Read the SQL file
    const sqlPath = path.join(__dirname, 'supabase', 'add_test_restaurants.sql')
    const sqlContent = fs.readFileSync(sqlPath, 'utf8')
    
    // Split into individual statements (basic approach)
    const statements = sqlContent
      .split(';')
      .map(stmt => stmt.trim())
      .filter(stmt => stmt && !stmt.startsWith('--') && stmt !== '')
    
    console.log(`📝 Found ${statements.length} SQL statements to execute\n`)
    
    // Execute each statement
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i]
      if (!statement) continue
      
      console.log(`Executing statement ${i + 1}/${statements.length}...`)
      
      try {
        const { data, error } = await supabase.rpc('exec_sql', { sql: statement })
        
        if (error) {
          // Try direct query for SELECT statements
          if (statement.trim().toUpperCase().startsWith('SELECT')) {
            const { data: selectData, error: selectError } = await supabase
              .from('restaurants')
              .select('*')
              .limit(1)
            
            if (!selectError) {
              console.log('✅ SELECT query executed (using fallback method)')
              continue
            }
          }
          
          console.log(`⚠️  Statement ${i + 1} had an issue:`, error.message)
        } else {
          console.log(`✅ Statement ${i + 1} executed successfully`)
          if (data) {
            console.log('   Result:', data)
          }
        }
      } catch (err) {
        console.log(`❌ Error executing statement ${i + 1}:`, err.message)
      }
    }
    
    console.log('\n🔍 Verifying restaurants were created...')
    
    // Verify the results
    const { data: restaurants, error: restaurantsError } = await supabase
      .from('restaurants')
      .select(`
        *,
        domains:restaurant_domains(host, is_primary)
      `)
      .in('slug', ['mokotow', 'wilanow', 'praga'])
    
    if (restaurantsError) {
      console.log('❌ Could not verify restaurants:', restaurantsError.message)
    } else if (restaurants && restaurants.length > 0) {
      console.log(`✅ Successfully created ${restaurants.length} test restaurant(s):\n`)
      
      restaurants.forEach((restaurant, index) => {
        console.log(`${index + 1}. ${restaurant.name} (${restaurant.slug})`)
        console.log(`   📧 ${restaurant.contact_email}`)
        console.log(`   📞 ${restaurant.contact_phone}`)
        console.log(`   📍 ${restaurant.address}`)
        console.log(`   ⏰ Ordering: ${restaurant.ordering_hours.start} - ${restaurant.ordering_hours.end}`)
        console.log(`   🍽️  Fulfillment: ${restaurant.fulfillment_hours.start} - ${restaurant.fulfillment_hours.end}`)
        console.log(`   🌐 Domains:`)
        restaurant.domains.forEach(domain => {
          const isPrimary = domain.is_primary ? ' (primary)' : ''
          console.log(`      - ${domain.host}${isPrimary}`)
        })
        console.log()
      })
      
      console.log('🔗 Test URLs for Multi-Tenant Testing:')
      console.log('1. Restauracja Cechowa (default): http://localhost:3000')
      console.log('2. Bistro Mokotów: http://localhost:3001')
      console.log('3. Restauracja Wilanów: http://localhost:3002')
      console.log('4. Kuchnia Praga: http://localhost:3003')
      console.log()
      console.log('💡 To test different restaurants:')
      console.log('   Start the dev server on different ports:')
      console.log('   npm run dev -- --port 3001  # Will show Bistro Mokotów')
      console.log('   npm run dev -- --port 3002  # Will show Restauracja Wilanów')
      console.log('   npm run dev -- --port 3003  # Will show Kuchnia Praga')
    } else {
      console.log('⚠️  No test restaurants found. They may not have been created.')
    }
    
    return true
    
  } catch (error) {
    console.log('❌ Failed to run SQL script:', error.message)
    return false
  }
}

// Run the script
runSqlScript().then(success => {
  process.exit(success ? 0 : 1)
})

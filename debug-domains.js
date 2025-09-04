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

async function debugDomains() {
  console.log('🔍 Debugging Domain Mappings...\n')
  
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
    
    // Get all domains with restaurant info
    const { data: domains, error } = await supabase
      .from('restaurant_domains')
      .select(`
        host,
        is_primary,
        verified_at,
        restaurant:restaurants(name, slug, ordering_hours, fulfillment_hours)
      `)
      .order('host')
    
    if (error) {
      console.log('❌ Error fetching domains:', error.message)
      return false
    }
    
    console.log('📋 Current Domain Mappings:')
    console.log('=' .repeat(60))
    
    domains.forEach((domain, index) => {
      const isPrimary = domain.is_primary ? ' (PRIMARY)' : ''
      const verified = domain.verified_at ? ' ✅' : ' ❌'
      
      console.log(`${index + 1}. ${domain.host}${isPrimary}${verified}`)
      console.log(`   → ${domain.restaurant.name} (${domain.restaurant.slug})`)
      console.log(`   → Ordering: ${domain.restaurant.ordering_hours.start}-${domain.restaurant.ordering_hours.end}`)
      console.log()
    })
    
    // Test specific hosts
    const testHosts = ['localhost:3000', 'localhost:3001', 'localhost:3002', 'localhost:3003']
    
    console.log('🧪 Testing Host Resolution:')
    console.log('=' .repeat(60))
    
    for (const testHost of testHosts) {
      console.log(`Testing: ${testHost}`)
      
      const { data: domainData, error: domainError } = await supabase
        .from('restaurant_domains')
        .select(`
          restaurant:restaurants (
            name, slug, ordering_hours, fulfillment_hours
          )
        `)
        .eq('host', testHost)
        .single()
      
      if (domainError) {
        console.log(`   ❌ No mapping found: ${domainError.message}`)
      } else if (domainData?.restaurant) {
        console.log(`   ✅ Maps to: ${domainData.restaurant.name} (${domainData.restaurant.slug})`)
        console.log(`   ⏰ Hours: ${domainData.restaurant.ordering_hours.start}-${domainData.restaurant.ordering_hours.end}`)
      } else {
        console.log(`   ❌ No restaurant data found`)
      }
      console.log()
    }
    
    return true
    
  } catch (error) {
    console.log('❌ Debug failed:', error.message)
    return false
  }
}

// Run the debug
debugDomains().then(success => {
  process.exit(success ? 0 : 1)
})

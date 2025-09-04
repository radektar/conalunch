#!/usr/bin/env node

/**
 * Phase 5 Simple Testing Script
 * Tests the multi-tenant frontend file structure and basic functionality
 */

const fs = require('fs')
const path = require('path')

function testPhase5Structure() {
  console.log('🧪 Testing Phase 5: Frontend Multi-Tenant Support\n')
  
  let allTestsPassed = true
  
  // Test 1: Required files exist
  console.log('📁 Test 1: File Structure Verification')
  const requiredFiles = [
    'contexts/RestaurantContext.tsx',
    'components/RestaurantPage.tsx', 
    'app/page.tsx',
    'app/layout.tsx',
    'lib/tenant.ts',
    'middleware.ts'
  ]
  
  requiredFiles.forEach(file => {
    const filePath = path.join(process.cwd(), file)
    if (fs.existsSync(filePath)) {
      console.log(`✅ ${file} exists`)
    } else {
      console.log(`❌ ${file} missing`)
      allTestsPassed = false
    }
  })
  console.log()
  
  // Test 2: Check key file contents
  console.log('🔍 Test 2: Content Verification')
  
  // Check RestaurantContext
  try {
    const contextContent = fs.readFileSync('contexts/RestaurantContext.tsx', 'utf8')
    if (contextContent.includes('RestaurantProvider') && contextContent.includes('useRestaurant')) {
      console.log('✅ RestaurantContext has provider and hook')
    } else {
      console.log('❌ RestaurantContext missing key exports')
      allTestsPassed = false
    }
  } catch (error) {
    console.log('❌ Cannot read RestaurantContext.tsx')
    allTestsPassed = false
  }
  
  // Check main page
  try {
    const pageContent = fs.readFileSync('app/page.tsx', 'utf8')
    if (pageContent.includes('getTenantFromHeaders') && pageContent.includes('RestaurantPage')) {
      console.log('✅ Main page uses tenant resolution')
    } else {
      console.log('❌ Main page not updated for multi-tenancy')
      allTestsPassed = false
    }
  } catch (error) {
    console.log('❌ Cannot read app/page.tsx')
    allTestsPassed = false
  }
  
  // Check layout
  try {
    const layoutContent = fs.readFileSync('app/layout.tsx', 'utf8')
    if (layoutContent.includes('generateMetadata') && layoutContent.includes('getTenantFromHeaders')) {
      console.log('✅ Layout has dynamic metadata')
    } else {
      console.log('❌ Layout missing dynamic metadata')
      allTestsPassed = false
    }
  } catch (error) {
    console.log('❌ Cannot read app/layout.tsx')
    allTestsPassed = false
  }
  
  // Check RestaurantPage component
  try {
    const componentContent = fs.readFileSync('components/RestaurantPage.tsx', 'utf8')
    if (componentContent.includes('useRestaurant') && componentContent.includes('restaurant.name')) {
      console.log('✅ RestaurantPage uses restaurant context')
    } else {
      console.log('❌ RestaurantPage missing restaurant integration')
      allTestsPassed = false
    }
  } catch (error) {
    console.log('❌ Cannot read components/RestaurantPage.tsx')
    allTestsPassed = false
  }
  
  // Check tenant utilities
  try {
    const tenantContent = fs.readFileSync('lib/tenant.ts', 'utf8')
    if (tenantContent.includes('getTenantFromHeaders') && tenantContent.includes('Restaurant')) {
      console.log('✅ Tenant utilities available')
    } else {
      console.log('❌ Tenant utilities missing key functions')
      allTestsPassed = false
    }
  } catch (error) {
    console.log('❌ Cannot read lib/tenant.ts')
    allTestsPassed = false
  }
  console.log()
  
  // Test 3: Build verification
  console.log('🔨 Test 3: Build Verification')
  try {
    const { execSync } = require('child_process')
    console.log('Running Next.js build...')
    execSync('npm run build', { stdio: 'pipe' })
    console.log('✅ Build completed successfully')
  } catch (error) {
    console.log('❌ Build failed - check TypeScript errors')
    console.log('Error:', error.message)
    allTestsPassed = false
  }
  console.log()
  
  // Summary
  console.log('🎉 Phase 5 Testing Summary')
  if (allTestsPassed) {
    console.log('✅ All tests passed!')
    console.log('✅ File structure: Complete')
    console.log('✅ Content verification: Passed')
    console.log('✅ Build verification: Success')
    console.log()
    console.log('🚀 Phase 5 is ready for manual testing!')
    console.log()
    console.log('📋 Manual testing steps:')
    console.log('1. Start dev server: npm run dev')
    console.log('2. Visit http://localhost:3000')
    console.log('3. Verify restaurant name appears in header')
    console.log('4. Check business hours are from restaurant config')
    console.log('5. Verify page title includes restaurant name')
    console.log('6. Test that restaurant context is working')
  } else {
    console.log('❌ Some tests failed')
    console.log('Please fix the issues above before proceeding')
  }
  
  return allTestsPassed
}

// Run the test
const success = testPhase5Structure()
process.exit(success ? 0 : 1)

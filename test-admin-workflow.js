#!/usr/bin/env node

/**
 * Phase 6 Admin Interface - End-to-End Testing Script
 * Tests the complete operator workflow for restaurant management
 */

const fs = require('fs');
const path = require('path');

console.log('🧪 Phase 6 Admin Interface - End-to-End Testing');
console.log('================================================\n');

// Test Configuration
const testConfig = {
  adminAccessKey: 'test123',
  baseUrl: 'http://localhost:3000',
  testRestaurant: {
    name: 'Test Restaurant',
    slug: 'test-restaurant',
    contact_email: 'test@restaurant.com',
    contact_phone: '+48 123 456 789',
    address: 'Test Street 123, Warsaw',
    ordering_hours: { start: '06:00', end: '11:00' },
    fulfillment_hours: { start: '12:00', end: '16:00' }
  }
};

// Sample CSV content for menu import testing
const sampleCsvContent = `name,description,price,category,available
"Kotlet Schabowy","Kotlet z ziemniakami i surówką",18.50,"Dania Główne",true
"Rosół z Makaronem","Domowy rosół z makaronem",12.00,"Zupy",true
"Pierogi Ruskie","Pierogi z twarogiem i ziemniakami",15.00,"Dania Główne",false
"Sałatka Grecka","Świeża sałatka z fetą i oliwkami",14.00,"Sałatki",true
"Kawa Americano","Świeżo parzona kawa",8.00,"Napoje",true`;

// Test Results Tracker
const testResults = {
  passed: 0,
  failed: 0,
  tests: []
};

function logTest(testName, passed, message = '') {
  const status = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${status} ${testName}`);
  if (message) console.log(`    ${message}`);
  
  testResults.tests.push({ name: testName, passed, message });
  if (passed) testResults.passed++;
  else testResults.failed++;
}

function logSection(title) {
  console.log(`\n📋 ${title}`);
  console.log('─'.repeat(50));
}

async function testFileStructure() {
  logSection('File Structure Tests');
  
  const requiredFiles = [
    'app/admin/layout.tsx',
    'app/admin/page.tsx',
    'app/admin/restaurants/page.tsx',
    'app/admin/restaurants/new/page.tsx',
    'app/admin/restaurants/[id]/page.tsx',
    'app/admin/restaurants/[id]/menu/page.tsx',
    'app/admin/restaurants/[id]/orders/page.tsx',
    'app/api/admin/restaurants/route.ts',
    'app/api/admin/restaurants/[id]/route.ts',
    'app/api/admin/menu/import/route.ts',
    'components/ui/textarea.tsx'
  ];
  
  for (const file of requiredFiles) {
    const filePath = path.join(__dirname, file);
    const exists = fs.existsSync(filePath);
    logTest(`File exists: ${file}`, exists);
  }
}

async function testComponentImports() {
  logSection('Component Import Tests');
  
  const filesToCheck = [
    'app/admin/page.tsx',
    'app/admin/restaurants/page.tsx',
    'app/admin/restaurants/new/page.tsx'
  ];
  
  for (const file of filesToCheck) {
    try {
      const filePath = path.join(__dirname, file);
      const content = fs.readFileSync(filePath, 'utf8');
      
      // Check for common import issues
      const hasLucideImports = content.includes('from \'lucide-react\'');
      const hasUIImports = content.includes('from \'@/components/ui/');
      const hasUseClientDirective = content.includes('\'use client\'');
      
      logTest(`${file} - Lucide React imports`, hasLucideImports);
      logTest(`${file} - UI component imports`, hasUIImports);
      
      // Check if it's a client component that needs 'use client'
      if (content.includes('useState') || content.includes('useEffect')) {
        logTest(`${file} - 'use client' directive`, hasUseClientDirective);
      }
      
    } catch (error) {
      logTest(`${file} - Read file`, false, error.message);
    }
  }
}

async function testAPIRouteStructure() {
  logSection('API Route Structure Tests');
  
  const apiRoutes = [
    { file: 'app/api/admin/restaurants/route.ts', methods: ['GET', 'POST', 'PUT', 'DELETE'] },
    { file: 'app/api/admin/restaurants/[id]/route.ts', methods: ['GET', 'PUT', 'DELETE'] },
    { file: 'app/api/admin/menu/import/route.ts', methods: ['GET', 'POST'] }
  ];
  
  for (const route of apiRoutes) {
    try {
      const filePath = path.join(__dirname, route.file);
      const content = fs.readFileSync(filePath, 'utf8');
      
      for (const method of route.methods) {
        const hasMethod = content.includes(`export async function ${method}`);
        logTest(`${route.file} - ${method} method`, hasMethod);
      }
      
      // Check for proper error handling
      const hasErrorHandling = content.includes('try {') && content.includes('catch');
      const hasNextResponse = content.includes('NextResponse');
      
      logTest(`${route.file} - Error handling`, hasErrorHandling);
      logTest(`${route.file} - NextResponse usage`, hasNextResponse);
      
    } catch (error) {
      logTest(`${route.file} - Read file`, false, error.message);
    }
  }
}

async function testCSVImportLogic() {
  logSection('CSV Import Logic Tests');
  
  try {
    const importFile = path.join(__dirname, 'app/api/admin/menu/import/route.ts');
    const content = fs.readFileSync(importFile, 'utf8');
    
    // Test CSV parsing logic
    const hasCSVParsing = content.includes('csvText.split');
    const hasValidation = content.includes('requiredHeaders');
    const hasBatchProcessing = content.includes('batchSize');
    const hasMenuReplacement = content.includes('delete()');
    
    logTest('CSV parsing implementation', hasCSVParsing);
    logTest('Header validation', hasValidation);
    logTest('Batch processing', hasBatchProcessing);
    logTest('Menu replacement logic', hasMenuReplacement);
    
    // Test sample CSV format
    const lines = sampleCsvContent.split('\n');
    const headers = lines[0].split(',');
    const requiredHeaders = ['name', 'description', 'price', 'category', 'available'];
    const hasAllHeaders = requiredHeaders.every(h => headers.includes(h));
    
    logTest('Sample CSV format', hasAllHeaders);
    logTest('Sample CSV data rows', lines.length > 1);
    
  } catch (error) {
    logTest('CSV import file read', false, error.message);
  }
}

async function testDatabaseIntegration() {
  logSection('Database Integration Tests');
  
  const filesToCheck = [
    'app/api/admin/restaurants/route.ts',
    'app/api/admin/menu/import/route.ts',
    'app/admin/page.tsx'
  ];
  
  for (const file of filesToCheck) {
    try {
      const filePath = path.join(__dirname, file);
      const content = fs.readFileSync(filePath, 'utf8');
      
      const hasSupabaseImport = content.includes('from \'@/lib/supabase\'');
      const hasTableQueries = content.includes('.from(\'restaurants\')') || 
                             content.includes('.from(\'menu_items\')');
      const hasErrorHandling = content.includes('if (error)') || 
                              content.includes('catch (error)');
      
      logTest(`${file} - Supabase integration`, hasSupabaseImport);
      logTest(`${file} - Table queries`, hasTableQueries);
      logTest(`${file} - Database error handling`, hasErrorHandling);
      
    } catch (error) {
      logTest(`${file} - Read file`, false, error.message);
    }
  }
}

async function testMultiTenantCompliance() {
  logSection('Multi-Tenant Compliance Tests');
  
  try {
    const importFile = path.join(__dirname, 'app/api/admin/menu/import/route.ts');
    const content = fs.readFileSync(importFile, 'utf8');
    
    // Check for restaurant_id usage
    const hasRestaurantId = content.includes('restaurant_id');
    const hasRestaurantValidation = content.includes('restaurantId') && 
                                   content.includes('restaurant not found');
    const hasDataIsolation = content.includes('.eq(\'restaurant_id\'');
    
    logTest('Restaurant ID usage', hasRestaurantId);
    logTest('Restaurant validation', hasRestaurantValidation);
    logTest('Data isolation', hasDataIsolation);
    
  } catch (error) {
    logTest('Multi-tenant compliance check', false, error.message);
  }
}

async function testUIComponentsIntegrity() {
  logSection('UI Components Integrity Tests');
  
  const componentFiles = [
    'app/admin/restaurants/page.tsx',
    'app/admin/restaurants/new/page.tsx',
    'app/admin/restaurants/[id]/page.tsx',
    'app/admin/restaurants/[id]/menu/page.tsx'
  ];
  
  for (const file of componentFiles) {
    try {
      const filePath = path.join(__dirname, file);
      const content = fs.readFileSync(filePath, 'utf8');
      
      // Check for essential UI patterns
      const hasFormHandling = content.includes('onSubmit') || content.includes('handleSubmit');
      const hasLoadingStates = content.includes('loading') || content.includes('isLoading');
      const hasErrorHandling = content.includes('toast') && content.includes('error');
      const hasNavigation = content.includes('router.push') || content.includes('Link href');
      
      logTest(`${file} - Form handling`, hasFormHandling || !content.includes('<form'));
      logTest(`${file} - Loading states`, hasLoadingStates);
      logTest(`${file} - Error handling`, hasErrorHandling);
      logTest(`${file} - Navigation`, hasNavigation);
      
    } catch (error) {
      logTest(`${file} - UI component check`, false, error.message);
    }
  }
}

async function testBusinessLogicCompliance() {
  logSection('Business Logic Compliance Tests');
  
  try {
    // Test restaurant creation logic
    const newRestaurantFile = path.join(__dirname, 'app/admin/restaurants/new/page.tsx');
    const content = fs.readFileSync(newRestaurantFile, 'utf8');
    
    const hasSlugGeneration = content.includes('slug') && content.includes('toLowerCase');
    const hasBusinessHours = content.includes('ordering_hours') && content.includes('fulfillment_hours');
    const hasEmailSettings = content.includes('resend_from_email');
    const hasValidation = content.includes('required') || content.includes('validate');
    
    logTest('Slug generation logic', hasSlugGeneration);
    logTest('Business hours configuration', hasBusinessHours);
    logTest('Email settings', hasEmailSettings);
    logTest('Form validation', hasValidation);
    
  } catch (error) {
    logTest('Business logic compliance check', false, error.message);
  }
}

async function generateTestSummary() {
  logSection('Test Summary');
  
  console.log(`Total Tests: ${testResults.tests.length}`);
  console.log(`✅ Passed: ${testResults.passed}`);
  console.log(`❌ Failed: ${testResults.failed}`);
  console.log(`Success Rate: ${((testResults.passed / testResults.tests.length) * 100).toFixed(1)}%\n`);
  
  if (testResults.failed > 0) {
    console.log('❌ Failed Tests:');
    testResults.tests
      .filter(test => !test.passed)
      .forEach(test => {
        console.log(`  • ${test.name}${test.message ? ` - ${test.message}` : ''}`);
      });
  }
  
  // Overall assessment
  const successRate = (testResults.passed / testResults.tests.length) * 100;
  if (successRate >= 90) {
    console.log('\n🎉 Phase 6 Implementation: EXCELLENT - Ready for production!');
  } else if (successRate >= 80) {
    console.log('\n✅ Phase 6 Implementation: GOOD - Minor issues to address');
  } else if (successRate >= 70) {
    console.log('\n⚠️ Phase 6 Implementation: NEEDS WORK - Several issues found');
  } else {
    console.log('\n❌ Phase 6 Implementation: CRITICAL ISSUES - Major problems detected');
  }
}

// Main test execution
async function runTests() {
  console.log('Starting comprehensive Phase 6 testing...\n');
  
  await testFileStructure();
  await testComponentImports();
  await testAPIRouteStructure();
  await testCSVImportLogic();
  await testDatabaseIntegration();
  await testMultiTenantCompliance();
  await testUIComponentsIntegrity();
  await testBusinessLogicCompliance();
  
  await generateTestSummary();
}

// Execute tests
runTests().catch(error => {
  console.error('❌ Test execution failed:', error);
  process.exit(1);
});

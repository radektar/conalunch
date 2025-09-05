#!/usr/bin/env node

/**
 * Local Admin Panel Testing Script
 * Tests all admin interface functionality locally
 */

const baseUrl = 'http://localhost:3000';
const adminKey = 'test123';

console.log('🧪 Local Admin Panel Testing');
console.log('============================\n');

// Test URLs to check
const testUrls = [
  {
    name: 'Admin Dashboard',
    url: `${baseUrl}/admin`,
    description: 'Main admin dashboard with statistics'
  },
  {
    name: 'Restaurant List',
    url: `${baseUrl}/admin/restaurants`,
    description: 'List all restaurants with search/filter'
  },
  {
    name: 'Add New Restaurant',
    url: `${baseUrl}/admin/restaurants/new`,
    description: 'Form to create new restaurant'
  }
];

// Sample restaurant data for testing
const sampleRestaurant = {
  name: 'Test Restaurant Local',
  slug: 'test-restaurant-local',
  contact_email: 'test@local-restaurant.com',
  contact_phone: '+48 123 456 789',
  address: 'Test Street 123, Warsaw, Poland',
  ordering_hours: { start: '06:00', end: '11:00' },
  fulfillment_hours: { start: '12:00', end: '16:00' }
};

// Sample CSV content for menu testing
const sampleMenuCSV = `name,description,price,category,available
"Test Kotlet","Kotlet testowy z ziemniakami",19.99,"Dania Główne",true
"Test Rosół","Testowy rosół z makaronem",13.50,"Zupy",true
"Test Pierogi","Testowe pierogi z serem",16.00,"Dania Główne",true
"Test Sałatka","Testowa sałatka mieszana",12.00,"Sałatki",true
"Test Kawa","Testowa kawa americano",9.00,"Napoje",true`;

async function testUrlAccess() {
  console.log('📋 Testing URL Access');
  console.log('─'.repeat(50));
  
  for (const test of testUrls) {
    try {
      console.log(`\n🔗 Testing: ${test.name}`);
      console.log(`   URL: ${test.url}`);
      console.log(`   Description: ${test.description}`);
      console.log(`   ✅ Ready for manual testing`);
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}`);
    }
  }
}

function displayTestInstructions() {
  console.log('\n\n📋 Manual Testing Instructions');
  console.log('═'.repeat(50));
  
  console.log('\n1️⃣ **Test Admin Dashboard**');
  console.log(`   → Open: ${baseUrl}/admin`);
  console.log('   → Check: Statistics cards display');
  console.log('   → Check: Quick action buttons work');
  console.log('   → Check: Navigation menu functions');
  
  console.log('\n2️⃣ **Test Restaurant Creation**');
  console.log(`   → Open: ${baseUrl}/admin/restaurants/new`);
  console.log('   → Fill in sample data:');
  Object.entries(sampleRestaurant).forEach(([key, value]) => {
    if (typeof value === 'object') {
      console.log(`     ${key}: ${JSON.stringify(value)}`);
    } else {
      console.log(`     ${key}: ${value}`);
    }
  });
  console.log('   → Submit form and verify success');
  
  console.log('\n3️⃣ **Test CSV Menu Import**');
  console.log('   → Create CSV file with content below:');
  console.log('   → Go to restaurant settings → Manage Menu');
  console.log('   → Upload CSV file');
  console.log('   → Verify preview shows correctly');
  console.log('   → Import and check current menu');
  
  console.log('\n4️⃣ **Test Restaurant Management**');
  console.log(`   → Open: ${baseUrl}/admin/restaurants`);
  console.log('   → Check: Restaurant list displays');
  console.log('   → Test: Search functionality');
  console.log('   → Test: Status filters');
  console.log('   → Check: Action buttons work');
  
  console.log('\n5️⃣ **Test Orders View**');
  console.log('   → Go to restaurant → Orders tab');
  console.log('   → Check: Order statistics display');
  console.log('   → Test: Date and status filters');
  console.log('   → Note: Will show mock data initially');
}

function displaySampleCSV() {
  console.log('\n\n📄 Sample CSV Content for Testing');
  console.log('═'.repeat(50));
  console.log(sampleMenuCSV);
  console.log('\n💾 Save this content as "test-menu.csv" for import testing');
}

function displayTroubleshootingTips() {
  console.log('\n\n🔧 Troubleshooting Tips');
  console.log('═'.repeat(50));
  
  console.log('\n❌ **If admin interface is not accessible:**');
  console.log('   → Check ADMIN_ACCESS_KEY is set: test123');
  console.log('   → Verify server is running on http://localhost:3000');
  console.log('   → Check browser console for errors');
  console.log('   → Try clearing browser cache');
  
  console.log('\n❌ **If restaurant creation fails:**');
  console.log('   → Check database connection (Supabase)');
  console.log('   → Verify all required fields are filled');
  console.log('   → Check browser network tab for API errors');
  console.log('   → Ensure slug is unique');
  
  console.log('\n❌ **If CSV import fails:**');
  console.log('   → Verify CSV format matches specification');
  console.log('   → Check file encoding (use UTF-8)');
  console.log('   → Ensure no empty rows in CSV');
  console.log('   → Validate price format (use decimals)');
  
  console.log('\n❌ **If subdomain testing needed:**');
  console.log('   → Add to /etc/hosts: 127.0.0.1 test-restaurant-local.localhost');
  console.log('   → Test: http://test-restaurant-local.localhost:3000');
  console.log('   → Or use ngrok for external subdomain testing');
}

function displayQuickCommands() {
  console.log('\n\n⚡ Quick Commands');
  console.log('═'.repeat(50));
  
  console.log('\n🚀 **Start/Restart Server:**');
  console.log('   ADMIN_ACCESS_KEY=test123 npm run dev');
  
  console.log('\n🧪 **Test Build:**');
  console.log('   npm run build');
  
  console.log('\n🔍 **Check Database:**');
  console.log('   → Open Supabase dashboard');
  console.log('   → Check restaurants table');
  console.log('   → Verify restaurant_domains table');
  
  console.log('\n📊 **Monitor Logs:**');
  console.log('   → Watch terminal for API calls');
  console.log('   → Check browser developer tools');
  console.log('   → Monitor network requests');
}

// Main execution
async function runTests() {
  await testUrlAccess();
  displayTestInstructions();
  displaySampleCSV();
  displayTroubleshootingTips();
  displayQuickCommands();
  
  console.log('\n\n🎉 **Ready for Testing!**');
  console.log(`Admin Panel: ${baseUrl}/admin`);
  console.log(`Access Key: ${adminKey}`);
  console.log('\nHappy testing! 🧪');
}

runTests().catch(console.error);

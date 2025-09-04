# Multi-Tenant Testing Guide

## 🎯 Overview
You now have **4 different restaurants** set up in your multi-tenant ConaLunch application. Each restaurant has its own branding, business hours, contact information, and menu items.

## 🏪 Available Restaurants

### 1. **Restauracja Cechowa** (Default)
- **Slug**: `cechowa`
- **Business Hours**: 
  - Ordering: 06:00 - 11:00
  - Fulfillment: 12:00 - 16:00
- **Domains**: 
  - `cechowa.conaobiad.com`
  - `localhost:3000` (default)

### 2. **Bistro Mokotów**
- **Slug**: `mokotow`
- **Contact**: kontakt@bistromokotow.pl, +48 22 123 4567
- **Address**: ul. Mokotowska 15, 00-640 Warszawa
- **Business Hours**: 
  - Ordering: 07:00 - 12:00
  - Fulfillment: 12:30 - 17:00
- **Domains**: 
  - `mokotow.conaobiad.com`
  - `localhost:3001`

### 3. **Restauracja Wilanów**
- **Slug**: `wilanow`
- **Contact**: zamowienia@wilanow-restaurant.pl, +48 22 987 6543
- **Address**: ul. Wilanowska 42, 02-958 Warszawa
- **Business Hours**: 
  - Ordering: 06:30 - 11:30
  - Fulfillment: 12:00 - 16:30
- **Domains**: 
  - `wilanow.conaobiad.com`
  - `localhost:3002`

### 4. **Kuchnia Praga**
- **Slug**: `praga`
- **Contact**: hello@kuchnia-praga.pl, +48 22 555 7890
- **Address**: ul. Targowa 28, 03-733 Warszawa
- **Business Hours**: 
  - Ordering: 08:00 - 13:00
  - Fulfillment: 13:30 - 18:00
- **Domains**: 
  - `praga.conaobiad.com`
  - `localhost:3003`

## 🔗 Testing URLs

### Method 1: Different Ports (Recommended for Local Testing)

Start the development server on different ports to test each restaurant:

```bash
# Terminal 1 - Default restaurant (Cechowa)
npm run dev

# Terminal 2 - Bistro Mokotów
npm run dev -- --port 3001

# Terminal 3 - Restauracja Wilanów  
npm run dev -- --port 3002

# Terminal 4 - Kuchnia Praga
npm run dev -- --port 3003
```

Then visit:
- **Restauracja Cechowa**: http://localhost:3000
- **Bistro Mokotów**: http://localhost:3001
- **Restauracja Wilanów**: http://localhost:3002
- **Kuchnia Praga**: http://localhost:3003

### Method 2: Domain Simulation (Advanced)

For production-like testing, you can modify your `/etc/hosts` file to simulate subdomains:

```bash
# Add to /etc/hosts
127.0.0.1 cechowa.conaobiad.com
127.0.0.1 mokotow.conaobiad.com
127.0.0.1 wilanow.conaobiad.com
127.0.0.1 praga.conaobiad.com
```

Then start one server and visit different domains (all pointing to localhost:3000).

## 🧪 What to Test

### 1. **Restaurant Branding**
- ✅ Restaurant name appears in header
- ✅ Page title includes restaurant name
- ✅ Business hours are restaurant-specific
- ✅ Contact information is restaurant-specific

### 2. **Business Hours Validation**
- ✅ Each restaurant has different ordering windows
- ✅ Countdown timer shows correct hours
- ✅ "Order for another day" appears outside hours

### 3. **Menu Items**
- ✅ Each restaurant shows different menu items
- ✅ Menu items are restaurant-specific
- ✅ Prices vary by restaurant

### 4. **Order Processing**
- ✅ Orders are created with correct restaurant_id
- ✅ Email notifications include restaurant branding
- ✅ Payment metadata includes restaurant information

## 📋 Expected Differences Per Restaurant

| Feature | Cechowa | Mokotów | Wilanów | Praga |
|---------|---------|---------|---------|-------|
| **Ordering Hours** | 06:00-11:00 | 07:00-12:00 | 06:30-11:30 | 08:00-13:00 |
| **Fulfillment Hours** | 12:00-16:00 | 12:30-17:00 | 12:00-16:30 | 13:30-18:00 |
| **Menu Item 1** | Burger z frytkami | Dzisiejszy lunch specjalny | Stek z łososia | Pierogi domowe |
| **Menu Item 2** | Kurczak po tajsku | Zupa dnia + drugie danie | Risotto z grzybami | Kotlet schabowy |
| **Contact Email** | contact@cechowa.com | kontakt@bistromokotow.pl | zamowienia@wilanow-restaurant.pl | hello@kuchnia-praga.pl |

## 🎯 Testing Checklist

### Basic Multi-Tenancy
- [ ] Each restaurant shows its own name in header
- [ ] Page titles are restaurant-specific
- [ ] Business hours differ between restaurants
- [ ] Contact information is restaurant-specific

### Menu & Ordering
- [ ] Menu items are different per restaurant
- [ ] Prices vary by restaurant
- [ ] Orders can be placed on each restaurant
- [ ] Order confirmation shows restaurant branding

### Advanced Features
- [ ] Email notifications use restaurant branding
- [ ] Payment metadata includes restaurant info
- [ ] Database orders have correct restaurant_id
- [ ] Analytics can be filtered by restaurant

## 🚀 Quick Start Testing

1. **Start the default server**:
   ```bash
   npm run dev
   ```

2. **Open multiple browser tabs**:
   - Tab 1: http://localhost:3000 (Restauracja Cechowa)
   - Start additional servers on different ports for other restaurants

3. **Compare the differences**:
   - Restaurant names in headers
   - Business hours in the ordering status
   - Menu items and prices
   - Contact information

## 🔧 Troubleshooting

### If a restaurant doesn't load:
1. Check the database has the restaurant data
2. Verify the domain mapping exists
3. Check the tenant resolution logic in `lib/tenant.ts`

### If all restaurants show the same data:
1. Verify the middleware is working
2. Check that restaurant_id is properly set in database queries
3. Ensure the tenant context is being used in components

## 🎉 Success Indicators

You'll know multi-tenancy is working correctly when:
- ✅ Different restaurants show different names and branding
- ✅ Business hours vary between restaurants
- ✅ Menu items are restaurant-specific
- ✅ Orders are saved with the correct restaurant_id
- ✅ Email notifications use restaurant-specific templates

---

**Ready to test!** Start with the different ports method for the easiest testing experience.

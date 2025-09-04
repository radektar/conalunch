# Supabase Database Setup Guide

This guide explains how to set up the Supabase database for the ConaLunch order management system.

## 🔧 Prerequisites

1. Create a [Supabase account](https://supabase.com)
2. Have your environment variables ready

## 📋 Step-by-Step Setup

### 1. Create New Supabase Project

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Click "New Project"
3. Choose your organization
4. Set project name: `conalunch-db`
5. Set database password (save it securely)
6. Choose region closest to your users
7. Click "Create new project"

### 2. Configure Environment Variables

After project creation, add these to your `.env.local`:

```env
# Get these from Project Settings > API
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Get this from Project Settings > API > service_role (keep secret!)
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Create Database Schema

1. Go to Supabase Dashboard > SQL Editor
2. Copy and paste the entire content from `supabase/schema.sql`
3. Click "Run" to execute the schema creation

This will create:
- All necessary tables (customers, menu_items, orders, order_items, payments)
- Database indexes for performance
- Row Level Security (RLS) policies
- Initial menu items (Burger z frytkami, Kurczak po tajsku)

### 3b. Multi-Tenant Schema (Optional)

For multi-restaurant support, also run the multi-tenant migration:

1. In Supabase SQL Editor, copy and paste content from `supabase/multi_tenant_migration.sql`
2. Click "Run" to execute the multi-tenant setup

This will add:
- `restaurants` table for restaurant data
- `restaurant_domains` table for subdomain mapping
- `restaurant_id` foreign keys to existing tables
- Default "Restauracja Cechowa" restaurant with existing data
- Multi-tenant indexes and RLS policies

### 4. Verify Setup

1. Go to "Table Editor" in Supabase Dashboard
2. You should see 5 main tables: `customers`, `menu_items`, `orders`, `order_items`, `payments`
3. If multi-tenant migration was run, you should also see: `restaurants`, `restaurant_domains`
3. Check `menu_items` table - it should contain 2 initial dishes

### 5. Test the Integration

1. Restart your development server: `npm run dev`
2. Visit `http://localhost:3000`
3. Try placing a test order:
   - Add items to cart
   - Select pickup/delivery method
   - Choose payment method
   - Submit order

### 6. Monitor Orders

In Supabase Dashboard:
- Go to "Table Editor" > "orders" to see placed orders
- Check "order_items" for order details
- View "payments" for payment records

## 🔒 Security Notes

### Row Level Security (RLS)

The database is configured with RLS policies:
- `menu_items`: Public read access
- `customers`: Users can only see their own data
- `orders`, `order_items`, `payments`: Currently allow all operations (can be refined)

### Recommended Production Settings

For production deployment:
1. Enable stronger RLS policies
2. Set up database backups
3. Configure monitoring and alerts
4. Use environment-specific projects (dev/staging/prod)

## 📊 Database Schema Overview

```
customers (user info)
├── orders (order records)
│   ├── order_items (what was ordered)
│   │   └── menu_items (dish details)
│   └── payments (payment tracking)
```

## 🚀 Advanced Features

### Real-time Subscriptions

The setup supports real-time features for future development:
- Order status updates
- Live restaurant dashboard
- Customer notifications

### Analytics Queries

Example queries for business insights:
```sql
-- Popular dishes
SELECT mi.name, SUM(oi.quantity) as total_ordered
FROM order_items oi
JOIN menu_items mi ON oi.menu_item_id = mi.id
GROUP BY mi.id, mi.name
ORDER BY total_ordered DESC;

-- Daily revenue
SELECT DATE(created_at) as order_date, SUM(total_amount) as daily_revenue
FROM orders
WHERE status = 'completed'
GROUP BY DATE(created_at)
ORDER BY order_date DESC;
```

## 🆘 Troubleshooting

### Common Issues

1. **Connection Error**: Check environment variables are correctly set
2. **Permission Denied**: Verify RLS policies and user authentication
3. **Schema Errors**: Ensure all SQL from `schema.sql` was executed successfully

### Debug Mode

Set environment variable for debugging:
```env
NEXT_PUBLIC_SUPABASE_DEBUG=true
```

## 📞 Support

For issues:
1. Check [Supabase Documentation](https://supabase.com/docs)
2. Review application logs in browser console
3. Check Supabase Dashboard > Logs for database errors

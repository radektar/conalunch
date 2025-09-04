# Precise Order Timestamp Tracking

This document explains the enhanced timestamp tracking system for precise order event monitoring.

## 🎯 **What's Added**

### **1. Enhanced Orders Table**
New timestamp columns in `orders` table:
- `order_placed_at` - Exact moment order was submitted
- `payment_initiated_at` - When payment process started
- `payment_completed_at` - When payment succeeded
- `confirmed_at` - When order was confirmed by restaurant
- `ready_at` - When order is ready for pickup/delivery
- `completed_at` - When order was fulfilled

### **2. Enhanced Payments Table**
New timestamp columns in `payments` table:
- `initiated_at` - When payment was started (auto-set)
- `completed_at` - When payment succeeded
- `failed_at` - When payment failed

### **3. Order Events Table**
Complete audit trail with `order_events` table:
- Every order status change
- Payment events
- Precise timestamps
- Additional event data (JSON)
- User context (IP, user agent)

## 🔧 **Implementation Steps**

### **Step 1: Run Database Migration**

1. **Go to Supabase Dashboard** → **SQL Editor**
2. **Copy and paste** the entire content from `supabase/add_order_events.sql`
3. **Click "Run"** to execute the migration

This will:
- ✅ Add new timestamp columns to existing tables
- ✅ Create `order_events` table
- ✅ Set up automatic triggers for event logging
- ✅ Add proper indexes for performance

### **Step 2: Verify Migration**

In Supabase **Table Editor**, check:
- **`orders`** table has new timestamp columns
- **`payments`** table has new timestamp columns  
- **`order_events`** table exists
- Previous data is preserved

### **Step 3: Test Event Logging**

Place a test order and verify events are logged:

```sql
-- Check events for a specific order
SELECT 
  event_type, 
  event_timestamp, 
  event_data 
FROM order_events 
WHERE order_id = 'your-order-id' 
ORDER BY event_timestamp;
```

## 📊 **Available Analytics**

### **Order Processing Times**
```sql
-- Average time from order to completion
SELECT 
  AVG(EXTRACT(EPOCH FROM (completed_at - order_placed_at))/60) as avg_minutes_total,
  AVG(EXTRACT(EPOCH FROM (confirmed_at - order_placed_at))/60) as avg_minutes_to_confirm,
  AVG(EXTRACT(EPOCH FROM (ready_at - confirmed_at))/60) as avg_minutes_to_prepare
FROM orders 
WHERE status = 'completed' AND completed_at IS NOT NULL;
```

### **Payment Processing Times**
```sql
-- Average payment processing time
SELECT 
  payment_provider,
  AVG(EXTRACT(EPOCH FROM (completed_at - initiated_at))) as avg_seconds
FROM payments 
WHERE payment_status = 'completed' 
GROUP BY payment_provider;
```

### **Hourly Order Patterns**
```sql
-- Orders by hour of day
SELECT 
  EXTRACT(HOUR FROM order_placed_at) as hour,
  COUNT(*) as order_count,
  AVG(total_amount) as avg_amount
FROM orders 
WHERE order_placed_at IS NOT NULL
GROUP BY EXTRACT(HOUR FROM order_placed_at)
ORDER BY hour;
```

### **Event Timeline for Order**
```sql
-- Complete timeline for specific order
SELECT 
  event_type,
  event_timestamp,
  event_data,
  EXTRACT(EPOCH FROM (event_timestamp - LAG(event_timestamp) OVER (ORDER BY event_timestamp))) as seconds_since_previous
FROM order_events 
WHERE order_id = 'your-order-id'
ORDER BY event_timestamp;
```

## 🔄 **Event Types**

### **Automatic Events (via triggers):**
- `order_created` - When order is first placed
- `status_changed` - When order status changes
- `payment_initiated` - When payment starts
- `payment_status_changed` - When payment status changes

### **Manual Events (can be added via API):**
- `order_viewed` - Customer views order
- `preparation_started` - Kitchen starts preparing
- `delivery_dispatched` - Order sent for delivery
- `customer_notified` - Customer receives notification

## 💡 **Business Insights Available**

### **Operational Metrics:**
1. **Average fulfillment time** by order method
2. **Peak ordering hours** and capacity planning
3. **Payment method efficiency** (speed and success rates)
4. **Order abandonment rates** (initiated vs completed)

### **Customer Experience:**
1. **Wait time patterns** for different order types
2. **Payment friction points** (where customers drop off)
3. **Service quality metrics** (confirmed → ready → completed times)

### **Restaurant Management:**
1. **Kitchen efficiency** (confirmed → ready times)
2. **Delivery performance** (ready → completed for delivery orders)
3. **Staff performance** during different time periods

## 🎯 **Key Benefits**

1. **Precise Tracking**: Second-level accuracy for all order events
2. **Complete Audit Trail**: Every action is logged with context
3. **Performance Analytics**: Measure and optimize every step
4. **Customer Insights**: Understand ordering behavior patterns
5. **Operational Intelligence**: Data-driven restaurant operations

## 🏢 **Multi-Tenant Analytics**

For multi-restaurant deployments, all analytics can be filtered by restaurant:

### **Restaurant-Specific Performance**
```sql
-- Today's performance for specific restaurant
SELECT 
  COUNT(*) as total_orders,
  AVG(EXTRACT(EPOCH FROM (completed_at - order_placed_at))/60) as avg_fulfillment_minutes
FROM orders o
JOIN restaurants r ON o.restaurant_id = r.id
WHERE o.order_date = CURRENT_DATE 
  AND r.slug = 'cechowa'
  AND o.completed_at IS NOT NULL;
```

### **Cross-Restaurant Comparison**
```sql
-- Compare performance across restaurants
SELECT 
  r.name as restaurant_name,
  COUNT(o.id) as daily_orders,
  AVG(o.total_amount) as avg_order_value,
  AVG(EXTRACT(EPOCH FROM (o.ready_at - o.confirmed_at))/60) as avg_prep_time
FROM orders o
JOIN restaurants r ON o.restaurant_id = r.id
WHERE o.order_date = CURRENT_DATE
GROUP BY r.id, r.name
ORDER BY daily_orders DESC;
```

### **Restaurant Revenue Tracking**
```sql
-- Daily revenue per restaurant
SELECT 
  r.name,
  SUM(o.total_amount) as daily_revenue,
  COUNT(o.id) as order_count
FROM orders o
JOIN restaurants r ON o.restaurant_id = r.id
WHERE o.order_date = CURRENT_DATE 
  AND o.status = 'completed'
GROUP BY r.id, r.name;
```

## 🔍 **Example Queries for Management Dashboard**

### **Today's Performance**
```sql
-- Today's order summary with timings
SELECT 
  COUNT(*) as total_orders,
  AVG(EXTRACT(EPOCH FROM (completed_at - order_placed_at))/60) as avg_fulfillment_minutes,
  AVG(total_amount) as avg_order_value,
  COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_orders
FROM orders 
WHERE DATE(order_placed_at) = CURRENT_DATE;
```

### **Real-time Kitchen Dashboard**
```sql
-- Current orders in kitchen
SELECT 
  id,
  order_placed_at,
  confirmed_at,
  status,
  EXTRACT(EPOCH FROM (NOW() - confirmed_at))/60 as minutes_in_preparation
FROM orders 
WHERE status IN ('confirmed', 'preparing') 
ORDER BY confirmed_at;
```

This enhanced tracking system provides restaurant managers with comprehensive insights into their operations while maintaining precise records for customer service and business optimization.

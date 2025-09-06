-- Simple cleanup for Supabase SQL Editor
-- Run these queries one by one in the Supabase SQL Editor

-- Step 1: Check what we're dealing with
SELECT COUNT(*) as orders_without_restaurant_id 
FROM orders 
WHERE restaurant_id IS NULL;

-- Step 2: Delete order_events (if table exists)
-- Note: This might fail if table doesn't exist, that's OK
DELETE FROM order_events 
WHERE order_id IN (
    SELECT id FROM orders WHERE restaurant_id IS NULL
);

-- Step 3: Delete payments for orders without restaurant_id
DELETE FROM payments 
WHERE order_id IN (
    SELECT id FROM orders WHERE restaurant_id IS NULL
);

-- Step 4: Delete order_items for orders without restaurant_id  
DELETE FROM order_items 
WHERE order_id IN (
    SELECT id FROM orders WHERE restaurant_id IS NULL
);

-- Step 5: Delete the orders themselves
DELETE FROM orders 
WHERE restaurant_id IS NULL;

-- Step 6: Delete orphaned customers (customers not referenced by any order)
DELETE FROM customers 
WHERE id NOT IN (
    SELECT DISTINCT customer_id 
    FROM orders 
    WHERE customer_id IS NOT NULL
);

-- Step 7: Verify cleanup
SELECT COUNT(*) as remaining_orders_without_restaurant_id 
FROM orders 
WHERE restaurant_id IS NULL;

SELECT COUNT(*) as total_orders FROM orders;
SELECT COUNT(*) as total_customers FROM customers;

-- Cleanup Script for Old Orders
-- This script removes orders that don't have restaurant_id set
-- Run this to clean up test data and old orders before the multi-tenant migration

-- First, let's see what we're dealing with
SELECT 
    'Orders without restaurant_id:' as description,
    COUNT(*) as count
FROM orders 
WHERE restaurant_id IS NULL;

SELECT 
    'Order items for orders without restaurant_id:' as description,
    COUNT(*) as count
FROM order_items oi
JOIN orders o ON oi.order_id = o.id
WHERE o.restaurant_id IS NULL;

SELECT 
    'Payments for orders without restaurant_id:' as description,
    COUNT(*) as count
FROM payments p
JOIN orders o ON p.order_id = o.id
WHERE o.restaurant_id IS NULL;

-- Clean up order events for orders without restaurant_id (if the table exists)
DELETE FROM order_events 
WHERE order_id IN (
    SELECT id FROM orders WHERE restaurant_id IS NULL
);

-- Clean up payments for orders without restaurant_id
DELETE FROM payments 
WHERE order_id IN (
    SELECT id FROM orders WHERE restaurant_id IS NULL
);

-- Clean up order items for orders without restaurant_id
DELETE FROM order_items 
WHERE order_id IN (
    SELECT id FROM orders WHERE restaurant_id IS NULL
);

-- Clean up the orders themselves
DELETE FROM orders 
WHERE restaurant_id IS NULL;

-- Clean up customers that are no longer referenced by any orders
DELETE FROM customers 
WHERE id NOT IN (
    SELECT DISTINCT customer_id 
    FROM orders 
    WHERE customer_id IS NOT NULL
);

-- Verification - should show 0 for all counts
SELECT 
    'Remaining orders without restaurant_id:' as description,
    COUNT(*) as count
FROM orders 
WHERE restaurant_id IS NULL;

SELECT 
    'Total orders remaining:' as description,
    COUNT(*) as count
FROM orders;

SELECT 
    'Total customers remaining:' as description,
    COUNT(*) as count
FROM customers;

SELECT 'Cleanup completed successfully' as status;

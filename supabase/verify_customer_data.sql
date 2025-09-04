-- Verification script for customer data structure
-- This script checks that the customers table is properly set up for email/phone storage

-- Check if customers table exists and has correct columns
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'customers' 
    AND table_schema = 'public'
ORDER BY ordinal_position;

-- Check if email field has proper constraints
SELECT 
    conname AS constraint_name,
    contype AS constraint_type
FROM pg_constraint 
WHERE conrelid = 'public.customers'::regclass;

-- Sample query to test customer data retrieval with orders
-- (This won't return data until customers place orders, but validates the structure)
SELECT 
    o.id as order_id,
    o.order_date,
    o.total_amount,
    c.email,
    c.phone,
    c.first_name,
    c.last_name
FROM orders o
LEFT JOIN customers c ON o.customer_id = c.id
LIMIT 5;

-- Check that the database can handle upsert operations
-- This is a test query to ensure the structure supports our application logic
EXPLAIN (FORMAT TEXT) 
SELECT c.id 
FROM customers c 
WHERE c.email = 'test@example.com';



-- Migration script for existing orders without customer information
-- This handles orders created before customer data collection was implemented

-- Option 1: Create anonymous customers for existing orders
-- This maintains data integrity while allowing future email collection

INSERT INTO customers (id, email, phone, first_name, last_name, created_at)
SELECT 
  gen_random_uuid() as id,
  CONCAT('anonymous_', o.id::text, '@unknown.local') as email,
  NULL as phone,
  'Anonymous' as first_name,
  'Customer' as last_name,
  o.created_at
FROM orders o 
WHERE o.customer_id IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM customers c 
    WHERE c.email = CONCAT('anonymous_', o.id::text, '@unknown.local')
  );

-- Update orders to link with the newly created anonymous customers
UPDATE orders o 
SET customer_id = c.id
FROM customers c
WHERE o.customer_id IS NULL 
  AND c.email = CONCAT('anonymous_', o.id::text, '@unknown.local');

-- Option 2: Alternative - Add a flag to track order types
-- ALTER TABLE orders ADD COLUMN has_customer_data BOOLEAN DEFAULT false;
-- UPDATE orders SET has_customer_data = (customer_id IS NOT NULL);

-- Verification queries
SELECT 
  'Orders with customers' as type,
  COUNT(*) as count
FROM orders o
WHERE o.customer_id IS NOT NULL

UNION ALL

SELECT 
  'Orders without customers' as type,
  COUNT(*) as count
FROM orders o
WHERE o.customer_id IS NULL

UNION ALL

SELECT 
  'Total customers' as type,
  COUNT(*) as count
FROM customers;



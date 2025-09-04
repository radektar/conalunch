-- Ensure menu items exist for the application
-- This script will insert the required menu items if they don't exist

-- Delete existing items first (optional - remove if you want to keep existing data)
-- DELETE FROM menu_items WHERE id IN ('dish-1', 'dish-2');

-- Insert menu items with proper handling of conflicts
INSERT INTO menu_items (id, name, description, price, category, available) 
VALUES 
  ('dish-1', 'Burger z frytkami', 'Soczysty burger wołowy z chrupiącymi frytkami', 32.00, 'główne', true),
  ('dish-2', 'Kurczak po tajsku', 'Pikantny kurczak z warzywami i ryżem jaśminowym', 29.50, 'główne', true)
ON CONFLICT (id) 
DO UPDATE SET 
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price = EXCLUDED.price,
  category = EXCLUDED.category,
  available = EXCLUDED.available,
  updated_at = NOW();

-- Verify the items were created
SELECT * FROM menu_items WHERE id IN ('dish-1', 'dish-2');



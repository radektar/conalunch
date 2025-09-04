-- Add Test Restaurants for Multi-Tenant Testing
-- This script creates additional restaurants with different configurations

-- Insert test restaurants
INSERT INTO restaurants (name, slug, contact_email, contact_phone, address, resend_from_email, resend_reply_to, ordering_hours, fulfillment_hours, status) 
VALUES 
  (
    'Bistro Mokotów', 
    'mokotow', 
    'kontakt@bistromokotow.pl',
    '+48 22 123 4567',
    'ul. Mokotowska 15, 00-640 Warszawa',
    'Bistro Mokotów <noreply@bistromokotow.pl>',
    'kontakt@bistromokotow.pl',
    '{"start": "07:00", "end": "12:00"}'::jsonb,
    '{"start": "12:30", "end": "17:00"}'::jsonb,
    'active'
  ),
  (
    'Restauracja Wilanów', 
    'wilanow', 
    'zamowienia@wilanow-restaurant.pl',
    '+48 22 987 6543',
    'ul. Wilanowska 42, 02-958 Warszawa',
    'Restauracja Wilanów <noreply@wilanow-restaurant.pl>',
    'zamowienia@wilanow-restaurant.pl',
    '{"start": "06:30", "end": "11:30"}'::jsonb,
    '{"start": "12:00", "end": "16:30"}'::jsonb,
    'active'
  ),
  (
    'Kuchnia Praga', 
    'praga', 
    'hello@kuchnia-praga.pl',
    '+48 22 555 7890',
    'ul. Targowa 28, 03-733 Warszawa',
    'Kuchnia Praga <noreply@kuchnia-praga.pl>',
    'hello@kuchnia-praga.pl',
    '{"start": "08:00", "end": "13:00"}'::jsonb,
    '{"start": "13:30", "end": "18:00"}'::jsonb,
    'active'
  )
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  contact_email = EXCLUDED.contact_email,
  contact_phone = EXCLUDED.contact_phone,
  address = EXCLUDED.address,
  resend_from_email = EXCLUDED.resend_from_email,
  resend_reply_to = EXCLUDED.resend_reply_to,
  ordering_hours = EXCLUDED.ordering_hours,
  fulfillment_hours = EXCLUDED.fulfillment_hours,
  updated_at = NOW();

-- Add domains for test restaurants
INSERT INTO restaurant_domains (restaurant_id, host, is_primary, verified_at)
VALUES 
  -- Bistro Mokotów domains
  ((SELECT id FROM restaurants WHERE slug = 'mokotow'), 'mokotow.conaobiad.com', true, NOW()),
  ((SELECT id FROM restaurants WHERE slug = 'mokotow'), 'localhost:3001', false, NOW()),
  
  -- Restauracja Wilanów domains  
  ((SELECT id FROM restaurants WHERE slug = 'wilanow'), 'wilanow.conaobiad.com', true, NOW()),
  ((SELECT id FROM restaurants WHERE slug = 'wilanow'), 'localhost:3002', false, NOW()),
  
  -- Kuchnia Praga domains
  ((SELECT id FROM restaurants WHERE slug = 'praga'), 'praga.conaobiad.com', true, NOW()),
  ((SELECT id FROM restaurants WHERE slug = 'praga'), 'localhost:3003', false, NOW())
ON CONFLICT (host) DO UPDATE SET
  restaurant_id = EXCLUDED.restaurant_id,
  is_primary = EXCLUDED.is_primary,
  verified_at = EXCLUDED.verified_at;

-- Add sample menu items for each restaurant
INSERT INTO menu_items (id, name, description, price, category, available, restaurant_id) 
VALUES 
  -- Bistro Mokotów menu
  ('mokotow-dish-1', 'Dzisiejszy lunch specjalny', 'Specjalność dnia w Bistro Mokotów', 28.50, 'główne', true, (SELECT id FROM restaurants WHERE slug = 'mokotow')),
  ('mokotow-dish-2', 'Zupa dnia + drugie danie', 'Zestaw obiadowy w Bistro Mokotów', 24.00, 'zestawy', true, (SELECT id FROM restaurants WHERE slug = 'mokotow')),
  
  -- Restauracja Wilanów menu
  ('wilanow-dish-1', 'Stek z łososia', 'Grillowany łosoś z warzywami sezonowymi', 35.00, 'główne', true, (SELECT id FROM restaurants WHERE slug = 'wilanow')),
  ('wilanow-dish-2', 'Risotto z grzybami', 'Kremowe risotto z grzybami leśnymi', 26.50, 'główne', true, (SELECT id FROM restaurants WHERE slug = 'wilanow')),
  
  -- Kuchnia Praga menu
  ('praga-dish-1', 'Pierogi domowe', 'Tradycyjne pierogi z różnymi nadzieniami', 22.00, 'główne', true, (SELECT id FROM restaurants WHERE slug = 'praga')),
  ('praga-dish-2', 'Kotlet schabowy', 'Klasyczny kotlet schabowy z ziemniakami', 25.00, 'główne', true, (SELECT id FROM restaurants WHERE slug = 'praga'))
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price = EXCLUDED.price,
  category = EXCLUDED.category,
  available = EXCLUDED.available,
  restaurant_id = EXCLUDED.restaurant_id,
  updated_at = NOW();

-- Verification queries
SELECT 'Test restaurants created successfully' as status;
SELECT 'Restaurants:' as info, name, slug, contact_email FROM restaurants WHERE slug IN ('mokotow', 'wilanow', 'praga');
SELECT 'Domains:' as info, host, r.name as restaurant_name FROM restaurant_domains rd JOIN restaurants r ON rd.restaurant_id = r.id WHERE r.slug IN ('mokotow', 'wilanow', 'praga');
SELECT 'Menu items:' as info, COUNT(*) as count FROM menu_items mi JOIN restaurants r ON mi.restaurant_id = r.id WHERE r.slug IN ('mokotow', 'wilanow', 'praga');

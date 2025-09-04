-- Multi-Tenant Database Migration
-- Phase 1: Create Multi-Tenant Database Schema

-- Step 1.1: Create Multi-Tenant Database Schema

-- Restaurants (tenants) table
CREATE TABLE restaurants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL, -- URL-friendly identifier
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended')),
    logo_url TEXT,
    timezone VARCHAR(50) DEFAULT 'Europe/Warsaw',
    contact_email VARCHAR(255),
    contact_phone VARCHAR(20),
    address TEXT,
    resend_from_email VARCHAR(255),
    resend_reply_to VARCHAR(255),
    stripe_connect_account_id VARCHAR(255), -- For Stripe Connect
    ordering_hours JSONB, -- {"start": "06:00", "end": "11:00"}
    fulfillment_hours JSONB, -- {"start": "12:00", "end": "16:00"}
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Domain mapping for subdomains
CREATE TABLE restaurant_domains (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    restaurant_id UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    host VARCHAR(255) NOT NULL UNIQUE, -- e.g., 'cechowa.conaobiad.com'
    is_primary BOOLEAN DEFAULT false,
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX idx_restaurant_domains_host ON restaurant_domains(host);
CREATE INDEX idx_restaurants_slug ON restaurants(slug);
CREATE INDEX idx_restaurants_status ON restaurants(status);

-- Step 1.2: Add restaurant_id to Existing Tables

-- Add restaurant_id foreign key to all tenant-owned tables
ALTER TABLE customers ADD COLUMN restaurant_id UUID REFERENCES restaurants(id) ON DELETE RESTRICT;
ALTER TABLE menu_items ADD COLUMN restaurant_id UUID REFERENCES restaurants(id) ON DELETE RESTRICT;
ALTER TABLE orders ADD COLUMN restaurant_id UUID REFERENCES restaurants(id) ON DELETE RESTRICT;

-- Step 1.3: Backfill Existing Data

-- Create default restaurant for existing data
INSERT INTO restaurants (name, slug, contact_email, resend_from_email, ordering_hours, fulfillment_hours) 
VALUES (
    'Restauracja Cechowa', 
    'cechowa', 
    'contact@cechowa.com', 
    'Restauracja Cechowa <noreply@cechowa.com>',
    '{"start": "06:00", "end": "11:00"}'::jsonb,
    '{"start": "12:00", "end": "16:00"}'::jsonb
);

-- Add primary domain
INSERT INTO restaurant_domains (restaurant_id, host, is_primary, verified_at)
VALUES (
    (SELECT id FROM restaurants WHERE slug = 'cechowa'),
    'cechowa.conaobiad.com',
    true,
    NOW()
);

-- Update existing records with default restaurant_id
UPDATE customers SET restaurant_id = (SELECT id FROM restaurants WHERE slug = 'cechowa') WHERE restaurant_id IS NULL;
UPDATE menu_items SET restaurant_id = (SELECT id FROM restaurants WHERE slug = 'cechowa') WHERE restaurant_id IS NULL;
UPDATE orders SET restaurant_id = (SELECT id FROM restaurants WHERE slug = 'cechowa') WHERE restaurant_id IS NULL;

-- Make restaurant_id NOT NULL after backfilling
ALTER TABLE customers ALTER COLUMN restaurant_id SET NOT NULL;
ALTER TABLE menu_items ALTER COLUMN restaurant_id SET NOT NULL;
ALTER TABLE orders ALTER COLUMN restaurant_id SET NOT NULL;

-- Step 1.4: Create composite indexes for performance
CREATE INDEX idx_customers_restaurant_id ON customers(restaurant_id);
CREATE INDEX idx_menu_items_restaurant_id ON menu_items(restaurant_id);
CREATE INDEX idx_orders_restaurant_id ON orders(restaurant_id);
CREATE INDEX idx_menu_items_restaurant_available ON menu_items(restaurant_id, available);
CREATE INDEX idx_orders_restaurant_date ON orders(restaurant_id, order_date);

-- Add updated_at triggers for new tables
CREATE TRIGGER update_restaurants_updated_at 
    BEFORE UPDATE ON restaurants 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS for new tables
ALTER TABLE restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE restaurant_domains ENABLE ROW LEVEL SECURITY;

-- Basic RLS policies for restaurants (will be refined later)
CREATE POLICY "Restaurants readable" ON restaurants
    FOR SELECT USING (true);

CREATE POLICY "Restaurant domains readable" ON restaurant_domains
    FOR SELECT USING (true);

-- Grant permissions
GRANT ALL ON restaurants TO authenticated;
GRANT ALL ON restaurant_domains TO authenticated;

-- Verification queries
SELECT 'Multi-tenant migration completed successfully' as status;
SELECT 'Default restaurant created:', name, slug FROM restaurants WHERE slug = 'cechowa';
SELECT 'Records updated - Customers:', COUNT(*) FROM customers WHERE restaurant_id IS NOT NULL;
SELECT 'Records updated - Menu items:', COUNT(*) FROM menu_items WHERE restaurant_id IS NOT NULL;
SELECT 'Records updated - Orders:', COUNT(*) FROM orders WHERE restaurant_id IS NOT NULL;

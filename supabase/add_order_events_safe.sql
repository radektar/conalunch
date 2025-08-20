-- Safe Migration: Add Order Events Table for Precise Timestamp Tracking
-- This version safely handles existing types and tables

-- Create order_events table (safe - won't conflict with existing tables)
CREATE TABLE IF NOT EXISTS order_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL, -- 'created', 'payment_initiated', 'payment_completed', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'
    event_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    event_data JSONB, -- Additional event-specific data
    user_agent TEXT, -- Browser/device info
    ip_address INET, -- User's IP address
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for fast event lookups (safe - will skip if exists)
CREATE INDEX IF NOT EXISTS idx_order_events_order_id ON order_events(order_id);
CREATE INDEX IF NOT EXISTS idx_order_events_type ON order_events(event_type);
CREATE INDEX IF NOT EXISTS idx_order_events_timestamp ON order_events(event_timestamp);

-- Add more precise timestamp columns to orders table (safe - will skip if exists)
DO $$ 
BEGIN
    -- Add columns only if they don't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='order_placed_at') THEN
        ALTER TABLE orders ADD COLUMN order_placed_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='payment_initiated_at') THEN
        ALTER TABLE orders ADD COLUMN payment_initiated_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='payment_completed_at') THEN
        ALTER TABLE orders ADD COLUMN payment_completed_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='confirmed_at') THEN
        ALTER TABLE orders ADD COLUMN confirmed_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='ready_at') THEN
        ALTER TABLE orders ADD COLUMN ready_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='completed_at') THEN
        ALTER TABLE orders ADD COLUMN completed_at TIMESTAMP WITH TIME ZONE;
    END IF;
END $$;

-- Add more precise timestamp columns to payments table (safe - will skip if exists)
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='payments' AND column_name='initiated_at') THEN
        ALTER TABLE payments ADD COLUMN initiated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='payments' AND column_name='completed_at') THEN
        ALTER TABLE payments ADD COLUMN completed_at TIMESTAMP WITH TIME ZONE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='payments' AND column_name='failed_at') THEN
        ALTER TABLE payments ADD COLUMN failed_at TIMESTAMP WITH TIME ZONE;
    END IF;
END $$;

-- Create function to automatically log order events (replace if exists)
CREATE OR REPLACE FUNCTION log_order_event()
RETURNS TRIGGER AS $$
BEGIN
    -- Log status changes
    IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO order_events (order_id, event_type, event_data)
        VALUES (NEW.id, 'status_changed', jsonb_build_object(
            'old_status', OLD.status,
            'new_status', NEW.status
        ));
        
        -- Update specific timestamp columns based on status
        CASE NEW.status
            WHEN 'confirmed' THEN
                NEW.confirmed_at = NOW();
            WHEN 'preparing' THEN
                -- confirmed_at would already be set
                NULL;
            WHEN 'ready' THEN
                NEW.ready_at = NOW();
            WHEN 'completed' THEN
                NEW.completed_at = NOW();
            ELSE
                NULL;
        END CASE;
    END IF;
    
    -- Log when order is first created
    IF TG_OP = 'INSERT' THEN
        NEW.order_placed_at = NOW();
        
        INSERT INTO order_events (order_id, event_type, event_data)
        VALUES (NEW.id, 'order_created', jsonb_build_object(
            'order_method', NEW.order_method,
            'total_amount', NEW.total_amount,
            'pickup_time', NEW.pickup_time
        ));
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create function to log payment events (replace if exists)
CREATE OR REPLACE FUNCTION log_payment_event()
RETURNS TRIGGER AS $$
BEGIN
    -- Log payment status changes
    IF TG_OP = 'UPDATE' AND OLD.payment_status IS DISTINCT FROM NEW.payment_status THEN
        INSERT INTO order_events (order_id, event_type, event_data)
        VALUES (NEW.order_id, 'payment_status_changed', jsonb_build_object(
            'old_status', OLD.payment_status,
            'new_status', NEW.payment_status,
            'payment_provider', NEW.payment_provider,
            'amount', NEW.amount
        ));
        
        -- Update specific payment timestamp columns
        CASE NEW.payment_status
            WHEN 'completed' THEN
                NEW.completed_at = NOW();
            WHEN 'failed' THEN
                NEW.failed_at = NOW();
            ELSE
                NULL;
        END CASE;
    END IF;
    
    -- Log when payment is first created
    IF TG_OP = 'INSERT' THEN
        INSERT INTO order_events (order_id, event_type, event_data)
        VALUES (NEW.order_id, 'payment_initiated', jsonb_build_object(
            'payment_provider', NEW.payment_provider,
            'amount', NEW.amount,
            'currency', NEW.currency
        ));
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing triggers if they exist (safe)
DROP TRIGGER IF EXISTS trigger_log_order_events ON orders;
DROP TRIGGER IF EXISTS trigger_log_payment_events ON payments;

-- Create triggers for order events
CREATE TRIGGER trigger_log_order_events
    BEFORE INSERT OR UPDATE ON orders
    FOR EACH ROW
    EXECUTE FUNCTION log_order_event();

-- Create trigger for payment events
CREATE TRIGGER trigger_log_payment_events
    BEFORE INSERT OR UPDATE ON payments
    FOR EACH ROW
    EXECUTE FUNCTION log_payment_event();

-- Add RLS policy for order_events (safe)
ALTER TABLE order_events ENABLE ROW LEVEL SECURITY;

-- Drop existing policy if it exists (safe)
DROP POLICY IF EXISTS "Allow all operations on order_events" ON order_events;

-- Create policy
CREATE POLICY "Allow all operations on order_events" ON order_events
    FOR ALL USING (true);

-- Grant permissions (safe - will skip if already granted)
GRANT ALL ON order_events TO authenticated;

-- Update existing orders to set order_placed_at = created_at for historical data
UPDATE orders 
SET order_placed_at = created_at 
WHERE order_placed_at IS NULL;

-- Update existing payments to set initiated_at = created_at for historical data  
UPDATE payments 
SET initiated_at = created_at 
WHERE initiated_at IS NULL;

-- Success message
DO $$ 
BEGIN
    RAISE NOTICE 'Order events tracking successfully added!';
    RAISE NOTICE 'Tables updated: orders (6 new timestamp columns), payments (3 new timestamp columns)';
    RAISE NOTICE 'New table: order_events (complete audit trail)';
    RAISE NOTICE 'Triggers activated: automatic event logging enabled';
END $$;

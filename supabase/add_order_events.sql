-- Add Order Events Table for Precise Timestamp Tracking
-- This tracks every event in the order lifecycle with precise timestamps

-- Note: Custom types (order_method, order_status, payment_provider, payment_status) 
-- already exist from the original schema, so we skip creating them

CREATE TABLE order_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    event_type VARCHAR(50) NOT NULL, -- 'created', 'payment_initiated', 'payment_completed', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'
    event_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    event_data JSONB, -- Additional event-specific data
    user_agent TEXT, -- Browser/device info
    ip_address INET, -- User's IP address
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add index for fast event lookups
CREATE INDEX idx_order_events_order_id ON order_events(order_id);
CREATE INDEX idx_order_events_type ON order_events(event_type);
CREATE INDEX idx_order_events_timestamp ON order_events(event_timestamp);

-- Add more precise timestamp columns to orders table
ALTER TABLE orders ADD COLUMN order_placed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE orders ADD COLUMN payment_initiated_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE orders ADD COLUMN payment_completed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE orders ADD COLUMN confirmed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE orders ADD COLUMN ready_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE orders ADD COLUMN completed_at TIMESTAMP WITH TIME ZONE;

-- Add more precise timestamp columns to payments table
ALTER TABLE payments ADD COLUMN initiated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE payments ADD COLUMN completed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE payments ADD COLUMN failed_at TIMESTAMP WITH TIME ZONE;

-- Create function to automatically log order events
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

-- Create trigger for order events
CREATE TRIGGER trigger_log_order_events
    BEFORE INSERT OR UPDATE ON orders
    FOR EACH ROW
    EXECUTE FUNCTION log_order_event();

-- Create function to log payment events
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

-- Create trigger for payment events
CREATE TRIGGER trigger_log_payment_events
    BEFORE INSERT OR UPDATE ON payments
    FOR EACH ROW
    EXECUTE FUNCTION log_payment_event();

-- Add RLS policy for order_events
ALTER TABLE order_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on order_events" ON order_events
    FOR ALL USING (true);

-- Grant permissions
GRANT ALL ON order_events TO authenticated;

-- Example queries for precise tracking:
-- 
-- Get all events for an order:
-- SELECT * FROM order_events WHERE order_id = 'order-uuid' ORDER BY event_timestamp;
--
-- Get order processing time:
-- SELECT 
--   o.id,
--   o.order_placed_at,
--   o.payment_completed_at,
--   o.confirmed_at,
--   o.ready_at,
--   o.completed_at,
--   (o.completed_at - o.order_placed_at) as total_processing_time
-- FROM orders o WHERE o.id = 'order-uuid';
--
-- Get average processing times:
-- SELECT 
--   AVG(EXTRACT(EPOCH FROM (completed_at - order_placed_at))/60) as avg_minutes_total,
--   AVG(EXTRACT(EPOCH FROM (confirmed_at - order_placed_at))/60) as avg_minutes_to_confirm,
--   AVG(EXTRACT(EPOCH FROM (ready_at - confirmed_at))/60) as avg_minutes_to_prepare
-- FROM orders WHERE status = 'completed';

-- Fix Order Events Triggers
-- The issue is that BEFORE triggers try to insert events before the order exists
-- We need to split the logic: BEFORE for timestamps, AFTER for event logging

-- Drop existing triggers
DROP TRIGGER IF EXISTS trigger_log_order_events ON orders;
DROP TRIGGER IF EXISTS trigger_log_payment_events ON payments;

-- Create function for setting timestamps (BEFORE trigger)
CREATE OR REPLACE FUNCTION set_order_timestamps()
RETURNS TRIGGER AS $$
BEGIN
    -- Set timestamps during INSERT
    IF TG_OP = 'INSERT' THEN
        NEW.order_placed_at = NOW();
    END IF;
    
    -- Update specific timestamp columns based on status changes
    IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
        CASE NEW.status
            WHEN 'confirmed' THEN
                NEW.confirmed_at = NOW();
            WHEN 'ready' THEN
                NEW.ready_at = NOW();
            WHEN 'completed' THEN
                NEW.completed_at = NOW();
            ELSE
                NULL;
        END CASE;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create function for logging events (AFTER trigger)
CREATE OR REPLACE FUNCTION log_order_events()
RETURNS TRIGGER AS $$
BEGIN
    -- Log status changes
    IF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
        INSERT INTO order_events (order_id, event_type, event_data)
        VALUES (NEW.id, 'status_changed', jsonb_build_object(
            'old_status', OLD.status,
            'new_status', NEW.status
        ));
    END IF;
    
    -- Log when order is first created
    IF TG_OP = 'INSERT' THEN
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

-- Create function for payment timestamps (BEFORE trigger)
CREATE OR REPLACE FUNCTION set_payment_timestamps()
RETURNS TRIGGER AS $$
BEGIN
    -- Update specific payment timestamp columns
    IF TG_OP = 'UPDATE' AND OLD.payment_status IS DISTINCT FROM NEW.payment_status THEN
        CASE NEW.payment_status
            WHEN 'completed' THEN
                NEW.completed_at = NOW();
            WHEN 'failed' THEN
                NEW.failed_at = NOW();
            ELSE
                NULL;
        END CASE;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create function for payment event logging (AFTER trigger)
CREATE OR REPLACE FUNCTION log_payment_events()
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

-- Create BEFORE triggers for timestamps
CREATE TRIGGER trigger_set_order_timestamps
    BEFORE INSERT OR UPDATE ON orders
    FOR EACH ROW
    EXECUTE FUNCTION set_order_timestamps();

CREATE TRIGGER trigger_set_payment_timestamps
    BEFORE INSERT OR UPDATE ON payments
    FOR EACH ROW
    EXECUTE FUNCTION set_payment_timestamps();

-- Create AFTER triggers for event logging
CREATE TRIGGER trigger_log_order_events
    AFTER INSERT OR UPDATE ON orders
    FOR EACH ROW
    EXECUTE FUNCTION log_order_events();

CREATE TRIGGER trigger_log_payment_events
    AFTER INSERT OR UPDATE ON payments
    FOR EACH ROW
    EXECUTE FUNCTION log_payment_events();

-- Success message
DO $$ 
BEGIN
    RAISE NOTICE 'Triggers fixed! Order events will now log correctly.';
END $$;

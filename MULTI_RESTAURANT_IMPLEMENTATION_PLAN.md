# Multi-Restaurant Implementation Plan

## Overview
Transform the current single-restaurant ConaLunch application into a multi-tenant system supporting multiple restaurants with:
- Separate data per restaurant
- Subdomain-based routing (e.g., cechowa.conaobiad.com)
- **Centralized Stripe payment processing** (single account with restaurant metadata)
- Restaurant-specific email notifications
- Daily batch processing per restaurant

### 💳 **Stripe Payment Strategy**
- **Single Stripe Account**: All payments processed through one ConaLunch Stripe account
- **Restaurant Identification**: Use Stripe metadata to identify restaurant for each payment
- **Revenue Tracking**: Filter payments by restaurant using Stripe Dashboard and metadata
- **Simplified Management**: No need for multiple Stripe Connect accounts
- **Future Flexibility**: `stripe_connect_account_id` field preserved for potential future use

## 🎯 Implementation Status

### ✅ COMPLETED PHASES

**Phase 1: Database Schema & Core Infrastructure** - ✅ **COMPLETED (2025-09-04)**
- ✅ Multi-tenant database schema created
- ✅ `restaurants` and `restaurant_domains` tables implemented
- ✅ `restaurant_id` foreign keys added to all tenant-owned tables
- ✅ Default restaurant backfilled with existing data
- ✅ Performance indexes created
- ✅ RLS policies configured

**Phase 2: Tenant Resolution & Middleware** - ✅ **COMPLETED (2025-09-04)**
- ✅ Middleware for subdomain routing implemented
- ✅ Tenant resolution utilities created (`lib/tenant.ts`)
- ✅ Header-based tenant detection working
- ✅ Domain-to-restaurant mapping functional
- ✅ TypeScript types updated for multi-tenancy

**Phase 3: API Routes Multi-Tenancy** - ✅ **COMPLETED (2025-09-04)**
- ✅ Orders API updated for tenant-aware operations
- ✅ Menu API enhanced with restaurant context
- ✅ Payment Intent API integrated with restaurant metadata
- ✅ Webhook API handles restaurant-specific payment events
- ✅ Test Email API supports restaurant-branded testing
- ✅ All service layer methods updated for multi-tenancy
- ✅ Restaurant-branded email templates implemented

**Phase 4: Complete Service Layer Updates** - ✅ **COMPLETED (2025-09-04)**
- ✅ Remaining OrderService methods updated for multi-tenancy
- ✅ Restaurant-specific business logic implemented
- ✅ Business hours validation and pickup time generation
- ✅ Restaurant analytics and statistics methods
- ✅ Order validation against restaurant rules
- ✅ Server actions enhanced with restaurant context
- ✅ New restaurant-aware actions created

**Phase 5: Frontend Multi-Tenant Support** - ✅ **COMPLETED (2025-01-04)**
- ✅ Dynamic menu loading from restaurant-specific API
- ✅ Restaurant context provider and hooks
- ✅ Restaurant-branded UI components  
- ✅ Dynamic metadata generation per restaurant
- ✅ Loading states and error handling for menu
- ✅ Restaurant-specific business hours integration
- ✅ Multi-tenant order creation with dynamic menu items

### 🔄 REMAINING PHASES
- Phase 6: **Operator Admin Interface** (pending) - **SIMPLIFIED SCOPE**
- Phase 7: Daily Batch Processing (pending)
- Phase 8: Security & Performance (pending)
- Phase 9: Testing & Deployment (pending)

### 📋 **Phase 6 Scope Simplification**
**Business Model Update**: Restaurants will send menus as CSV files to ConaObiad operators, who will manage everything through a centralized admin panel. No self-service restaurant interfaces needed.

## Phase 1: Database Schema & Core Infrastructure (Week 1-2)

### Step 1.1: Create Multi-Tenant Database Schema
Create new tables in `supabase/multi_tenant_migration.sql`:

```sql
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
    stripe_connect_account_id VARCHAR(255), -- Reserved for future Stripe Connect (unused in current implementation)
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
```

### Step 1.2: Add restaurant_id to Existing Tables
```sql
-- Add restaurant_id foreign key to all tenant-owned tables
ALTER TABLE customers ADD COLUMN restaurant_id UUID REFERENCES restaurants(id) ON DELETE RESTRICT;
ALTER TABLE menu_items ADD COLUMN restaurant_id UUID REFERENCES restaurants(id) ON DELETE RESTRICT;
ALTER TABLE orders ADD COLUMN restaurant_id UUID REFERENCES restaurants(id) ON DELETE RESTRICT;

-- Create composite indexes for performance
CREATE INDEX idx_customers_restaurant_id ON customers(restaurant_id);
CREATE INDEX idx_menu_items_restaurant_id ON menu_items(restaurant_id);
CREATE INDEX idx_orders_restaurant_id ON orders(restaurant_id);
CREATE INDEX idx_menu_items_restaurant_available ON menu_items(restaurant_id, available);
CREATE INDEX idx_orders_restaurant_date ON orders(restaurant_id, order_date);
```

### Step 1.3: Backfill Existing Data
```sql
-- Create default restaurant for existing data
INSERT INTO restaurants (name, slug, contact_email, resend_from_email) 
VALUES ('Restauracja Cechowa', 'cechowa', 'contact@cechowa.com', 'Restauracja Cechowa <noreply@cechowa.com>');

-- Add primary domain
INSERT INTO restaurant_domains (restaurant_id, host, is_primary, verified_at)
VALUES (
    (SELECT id FROM restaurants WHERE slug = 'cechowa'),
    'cechowa.conaobiad.com',
    true,
    NOW()
);

-- Update existing records with default restaurant_id
UPDATE customers SET restaurant_id = (SELECT id FROM restaurants WHERE slug = 'cechowa');
UPDATE menu_items SET restaurant_id = (SELECT id FROM restaurants WHERE slug = 'cechowa');
UPDATE orders SET restaurant_id = (SELECT id FROM restaurants WHERE slug = 'cechowa');

-- Make restaurant_id NOT NULL after backfilling
ALTER TABLE customers ALTER COLUMN restaurant_id SET NOT NULL;
ALTER TABLE menu_items ALTER COLUMN restaurant_id SET NOT NULL;
ALTER TABLE orders ALTER COLUMN restaurant_id SET NOT NULL;
```

## Phase 2: Tenant Resolution & Middleware (Week 2)

### Step 2.1: Create Middleware for Subdomain Resolution
Create `middleware.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'

export async function middleware(request: NextRequest) {
  const host = request.headers.get('host')
  const url = request.nextUrl.clone()
  
  // Skip middleware for API routes, static files, etc.
  if (
    request.nextUrl.pathname.startsWith('/_next') ||
    request.nextUrl.pathname.startsWith('/api') ||
    request.nextUrl.pathname.includes('.')
  ) {
    return NextResponse.next()
  }
  
  // Extract subdomain and add to headers
  if (host) {
    const subdomain = host.split('.')[0]
    if (subdomain && subdomain !== 'www') {
      const response = NextResponse.next()
      response.headers.set('x-restaurant-slug', subdomain)
      return response
    }
  }
  
  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
```

### Step 2.2: Create Tenant Resolution Utilities
Create `lib/tenant.ts`:

```typescript
import { supabase } from './supabase'

export interface Restaurant {
  id: string
  name: string
  slug: string
  status: string
  logo_url?: string
  contact_email?: string
  contact_phone?: string
  address?: string
  resend_from_email?: string
  resend_reply_to?: string
  stripe_connect_account_id?: string
  ordering_hours?: { start: string; end: string }
  fulfillment_hours?: { start: string; end: string }
  timezone: string
}

export async function getTenantFromRequest(request: Request): Promise<Restaurant | null> {
  const host = request.headers.get('host')
  if (!host) return null
  
  try {
    const { data, error } = await supabase
      .from('restaurant_domains')
      .select(`
        restaurant:restaurants (
          id, name, slug, status, logo_url, contact_email, contact_phone,
          address, resend_from_email, resend_reply_to, stripe_connect_account_id,
          ordering_hours, fulfillment_hours, timezone
        )
      `)
      .eq('host', host)
      .eq('restaurants.status', 'active')
      .single()
    
    if (error || !data?.restaurant) return null
    return data.restaurant as Restaurant
  } catch (error) {
    console.error('Error fetching tenant:', error)
    return null
  }
}

export async function getTenantFromHeaders(): Promise<Restaurant | null> {
  const { headers } = await import('next/headers')
  const headersList = headers()
  const restaurantSlug = headersList.get('x-restaurant-slug')
  
  if (!restaurantSlug) return null
  
  try {
    const { data, error } = await supabase
      .from('restaurants')
      .select('*')
      .eq('slug', restaurantSlug)
      .eq('status', 'active')
      .single()
    
    if (error) return null
    return data as Restaurant
  } catch (error) {
    console.error('Error fetching tenant from headers:', error)
    return null
  }
}

export async function getRestaurantById(id: string): Promise<Restaurant | null> {
  try {
    const { data, error } = await supabase
      .from('restaurants')
      .select('*')
      .eq('id', id)
      .single()
    
    if (error) return null
    return data as Restaurant
  } catch (error) {
    console.error('Error fetching restaurant by ID:', error)
    return null
  }
}
```

## Phase 3: Update API Routes for Multi-Tenancy (Week 3)

### Step 3.1: Update Orders API
Modify `app/api/orders/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { OrderService } from '@/lib/order-service'
import { getTenantFromRequest } from '@/lib/tenant'
import type { OrderFormData } from '@/types/order.types'

export async function POST(request: NextRequest) {
  try {
    // Get tenant from request
    const restaurant = await getTenantFromRequest(request)
    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: 'Restaurant not found' },
        { status: 404 }
      )
    }
    
    const orderData: OrderFormData = await request.json()
    
    // Validate required fields
    if (!orderData.method || !orderData.pickupTime || !orderData.orderDate || !orderData.items?.length) {
      return NextResponse.json(
        { success: false, error: 'Missing required order data' },
        { status: 400 }
      )
    }
    
    // Create order with restaurant context
    const result = await OrderService.createOrder(orderData, restaurant.id)
    
    if (!result.success) {
      return NextResponse.json(result, { status: 500 })
    }
    
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    console.error('Error in orders API:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const restaurant = await getTenantFromRequest(request)
    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: 'Restaurant not found' },
        { status: 404 }
      )
    }
    
    const { searchParams } = new URL(request.url)
    const orderId = searchParams.get('id')
    
    if (!orderId) {
      return NextResponse.json(
        { success: false, error: 'Order ID is required' },
        { status: 400 }
      )
    }
    
    const order = await OrderService.getOrderWithItems(orderId, restaurant.id)
    
    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Order not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({ success: true, order })
  } catch (error) {
    console.error('Error fetching order:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
```

### Step 3.2: Update Menu API
Modify `app/api/menu/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { OrderService } from '@/lib/order-service'
import { getTenantFromRequest } from '@/lib/tenant'

export async function GET(request: NextRequest) {
  try {
    const restaurant = await getTenantFromRequest(request)
    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: 'Restaurant not found' },
        { status: 404 }
      )
    }
    
    const menuItems = await OrderService.getMenuItems(restaurant.id)
    
    return NextResponse.json({
      success: true,
      items: menuItems,
      restaurant: {
        name: restaurant.name,
        logo_url: restaurant.logo_url
      }
    })
  } catch (error) {
    console.error('Error fetching menu items:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch menu items' },
      { status: 500 }
    )
  }
}
```

## Phase 4: Update Services for Multi-Tenancy (Week 3-4)

### Step 4.1: Update OrderService
Modify `lib/order-service.ts`:

```typescript
// Add restaurant_id parameter to all methods

export class OrderService {
  /**
   * Get menu items for specific restaurant
   */
  static async getMenuItems(restaurantId: string): Promise<MenuItem[]> {
    try {
      if (!isSupabaseConfigured) {
        // Return mock data with restaurant context
        return this.getMockMenuItems()
      }

      const { data, error } = await supabase
        .from('menu_items')
        .select('*')
        .eq('restaurant_id', restaurantId)
        .eq('available', true)
        .order('name')

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Error fetching menu items:', error)
      return []
    }
  }

  /**
   * Create order for specific restaurant
   */
  static async createOrder(
    orderData: OrderFormData, 
    restaurantId: string
  ): Promise<CreateOrderResponse> {
    try {
      // ... existing validation logic ...

      // Create customer with restaurant context
      const customerId = await this.upsertCustomer(
        customerData,
        restaurantId
      )

      // Create order with restaurant_id
      const orderInsert: OrderInsert = {
        restaurant_id: restaurantId, // Add this field
        customer_id: customerId,
        order_method: orderData.method,
        pickup_time: orderData.pickupTime,
        order_date: orderData.orderDate,
        total_amount: totalAmount,
        delivery_street: orderData.deliveryAddress?.street,
        delivery_house_number: orderData.deliveryAddress?.houseNumber,
        delivery_apartment_number: orderData.deliveryAddress?.apartmentNumber,
        delivery_postal_code: orderData.deliveryAddress?.postalCode,
        delivery_city: orderData.deliveryAddress?.city,
        notes: orderData.notes,
        status: 'pending'
      }

      // ... rest of the method
    } catch (error) {
      // ... error handling
    }
  }

  /**
   * Get order with restaurant validation
   */
  static async getOrderWithItems(
    orderId: string, 
    restaurantId: string
  ): Promise<OrderWithItems | null> {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          customer:customers(*),
          order_items:order_items(
            *,
            menu_item:menu_items(*)
          ),
          payment:payments(*)
        `)
        .eq('id', orderId)
        .eq('restaurant_id', restaurantId) // Ensure restaurant context
        .single()

      if (error) throw error
      return data as OrderWithItems
    } catch (error) {
      console.error('Error fetching order:', error)
      return null
    }
  }

  /**
   * Update customer upsert to include restaurant_id
   */
  static async upsertCustomer(
    customerData: {
      email?: string
      phone?: string
      firstName?: string
      lastName?: string
    },
    restaurantId: string
  ): Promise<string | null> {
    try {
      // Look for existing customer in this restaurant
      let existingCustomer = null
      
      if (customerData.email) {
        const { data } = await supabase
          .from('customers')
          .select('id')
          .eq('email', customerData.email)
          .eq('restaurant_id', restaurantId)
          .single()
        
        existingCustomer = data
      }

      if (existingCustomer) {
        // Update existing customer
        const { data, error } = await supabase
          .from('customers')
          .update({
            phone: customerData.phone,
            first_name: customerData.firstName,
            last_name: customerData.lastName,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingCustomer.id)
          .select('id')
          .single()

        if (error) throw error
        return data.id
      } else {
        // Create new customer
        const customerInsert: CustomerInsert = {
          restaurant_id: restaurantId, // Add restaurant context
          email: customerData.email,
          phone: customerData.phone,
          first_name: customerData.firstName,
          last_name: customerData.lastName
        }

        const { data, error } = await supabase
          .from('customers')
          .insert(customerInsert)
          .select('id')
          .single()

        if (error) throw error
        return data.id
      }
    } catch (error) {
      console.error('Error upserting customer:', error)
      return null
    }
  }
}
```

### Step 4.2: Update NotificationService
Modify `lib/notification-service.ts`:

```typescript
import { Resend } from 'resend'
import type { OrderWithItems } from '@/types/order.types'
import type { Restaurant } from '@/lib/tenant'

// ... existing configuration ...

export class NotificationService {
  /**
   * Send order confirmation email with restaurant branding
   */
  static async sendOrderConfirmation(
    order: OrderWithItems, 
    customerEmail: string,
    restaurant: Restaurant
  ) {
    try {
      console.log(`📧 Sending order confirmation for ${restaurant.name} to:`, customerEmail)
      
      if (!isResendConfigured || !resend) {
        console.warn('⚠️ Resend not configured, skipping email notification')
        return { success: false, error: 'Resend not configured' }
      }

      const { data, error } = await resend.emails.send({
        from: restaurant.resend_from_email || `${restaurant.name} <noreply@conalunch.com>`,
        to: [customerEmail],
        replyTo: restaurant.resend_reply_to,
        subject: `Potwierdzenie zamówienia - ${restaurant.name} #${order.id.slice(-8).toUpperCase()}`,
        html: this.generateOrderConfirmationHtml(order, restaurant)
      })

      if (error) {
        console.error('❌ Error sending email:', error)
        return { success: false, error }
      }

      console.log('✅ Order confirmation email sent successfully:', data)
      return { success: true, data }
    } catch (error) {
      console.error('❌ Error in sendOrderConfirmation:', error)
      return { success: false, error }
    }
  }

  /**
   * Generate HTML email template with restaurant branding
   */
  private static generateOrderConfirmationHtml(
    order: OrderWithItems, 
    restaurant: Restaurant
  ): string {
    const orderNumber = order.id.slice(-8).toUpperCase()
    const orderDate = new Date(order.order_date).toLocaleDateString('pl-PL')
    const orderTime = order.pickup_time

    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Potwierdzenie zamówienia - ${restaurant.name}</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    
    <!-- Header with restaurant branding -->
    <div style="text-align: center; margin-bottom: 30px; padding: 20px; background: linear-gradient(135deg, #f97316 0%, #f59e0b 100%); border-radius: 10px;">
        ${restaurant.logo_url ? `<img src="${restaurant.logo_url}" alt="${restaurant.name}" style="max-height: 60px; margin-bottom: 10px;">` : ''}
        <h1 style="color: white; margin: 0; font-size: 24px;">${restaurant.name}</h1>
        <p style="color: rgba(255,255,255,0.9); margin: 5px 0 0 0;">Potwierdzenie zamówienia</p>
    </div>

    <!-- Order confirmation message -->
    <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 25px; border-left: 4px solid #10b981;">
        <h2 style="color: #10b981; margin: 0 0 10px 0; font-size: 20px;">✅ Zamówienie potwierdzone!</h2>
        <p style="margin: 0; color: #64748b;">
            Dziękujemy za złożenie zamówienia. Otrzymaliśmy Twoją płatność i przygotowujemy Twoje danie.
        </p>
    </div>

    <!-- Order details -->
    <div style="margin-bottom: 25px;">
        <h3 style="color: #1e293b; margin: 0 0 15px 0; font-size: 18px; border-bottom: 2px solid #e2e8f0; padding-bottom: 5px;">
            📋 Szczegóły zamówienia
        </h3>
        <div style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            <div style="padding: 15px; border-bottom: 1px solid #f1f5f9;">
                <strong>Numer zamówienia:</strong> #${orderNumber}
            </div>
            <div style="padding: 15px; border-bottom: 1px solid #f1f5f9;">
                <strong>Data:</strong> ${orderDate}
            </div>
            <div style="padding: 15px; border-bottom: 1px solid #f1f5f9;">
                <strong>Czas ${order.order_method === 'pickup' ? 'odbioru' : order.order_method === 'dinein' ? 'rezerwacji' : 'dostawy'}:</strong> ${orderTime}
            </div>
            <div style="padding: 15px;">
                <strong>Sposób realizacji:</strong> 
                ${order.order_method === 'pickup' ? '🥡 Odbiór osobisty' : 
                  order.order_method === 'dinein' ? '🍽️ Na miejscu' : 
                  '🚚 Dostawa'}
            </div>
        </div>
    </div>

    <!-- Order items -->
    <div style="margin-bottom: 25px;">
        <h3 style="color: #1e293b; margin: 0 0 15px 0; font-size: 18px; border-bottom: 2px solid #e2e8f0; padding-bottom: 5px;">
            🍽️ Zamówione dania
        </h3>
        <div style="background: white; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
            ${order.order_items.map((item, index) => `
                <div style="padding: 15px; ${index < order.order_items.length - 1 ? 'border-bottom: 1px solid #f1f5f9;' : ''}">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div>
                            <strong style="color: #1e293b;">${item.menu_item.name}</strong>
                            ${item.menu_item.description ? `<br><span style="color: #64748b; font-size: 14px;">${item.menu_item.description}</span>` : ''}
                            <br><span style="color: #64748b; font-size: 14px;">Ilość: ${item.quantity}</span>
                        </div>
                        <div style="text-align: right;">
                            <div style="font-weight: bold; color: #1e293b;">${(item.total_price).toFixed(2)} zł</div>
                            <div style="font-size: 14px; color: #64748b;">${(item.unit_price).toFixed(2)} zł × ${item.quantity}</div>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    </div>

    <!-- Total amount -->
    <div style="background: #f97316; color: white; padding: 20px; border-radius: 8px; text-align: center; margin-bottom: 25px;">
        <h3 style="margin: 0 0 10px 0; font-size: 18px;">💰 Łączna kwota</h3>
        <div style="font-size: 24px; font-weight: bold;">${order.total_amount.toFixed(2)} zł</div>
        <div style="font-size: 14px; opacity: 0.9; margin-top: 5px;">Płatność zrealizowana</div>
    </div>

    <!-- Contact info -->
    <div style="background: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 25px;">
        <h3 style="color: #1e293b; margin: 0 0 15px 0; font-size: 16px;">📞 Kontakt</h3>
        <p style="margin: 0; color: #64748b; font-size: 14px;">
            ${restaurant.contact_phone ? `Telefon: ${restaurant.contact_phone}<br>` : ''}
            ${restaurant.contact_email ? `Email: ${restaurant.contact_email}<br>` : ''}
            ${restaurant.address ? `Adres: ${restaurant.address}` : ''}
        </p>
    </div>

    <!-- Footer -->
    <div style="text-align: center; padding-top: 20px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 14px;">
        <p style="margin: 0;">
            Dziękujemy za wybór ${restaurant.name}!<br>
            Życzymy smacznego! 😋
        </p>
    </div>

</body>
</html>
`
  }

  // Update other methods similarly to accept restaurant parameter
}
```

## Phase 5: Stripe Single-Account Integration (Week 4-5)

### Step 5.1: Update Stripe Service
Modify `lib/stripe.ts`:

```typescript
import Stripe from "stripe"
import type { Restaurant } from './tenant'

// ... existing configuration ...

/**
 * Create PaymentIntent for specific restaurant using single Stripe account with metadata
 */
export async function createPaymentIntentForRestaurant(
  amount: number,
  restaurant: Restaurant,
  orderId: string,
  paymentMethodTypes: string[] = ['card']
): Promise<Stripe.PaymentIntent> {
  if (!isStripeConfigured) {
    throw new Error("Stripe not configured. Cannot create PaymentIntent.")
  }

  const paymentIntentData: Stripe.PaymentIntentCreateParams = {
    amount: Math.round(amount * 100), // Convert to cents
    currency: 'pln',
    payment_method_types: paymentMethodTypes,
    metadata: {
      order_id: orderId,
      restaurant_id: restaurant.id,
      restaurant_name: restaurant.name,
      restaurant_slug: restaurant.slug, // For easy filtering in Stripe Dashboard
      order_type: "lunch_order",
      tenant: restaurant.slug, // Additional identifier for reporting
    },
    description: `${restaurant.name} - Order #${orderId.slice(-8).toUpperCase()}`,
  }

  // Single account - no Stripe Connect logic needed
  return await stripe.paymentIntents.create(paymentIntentData)
}

/**
 * Get payments for specific restaurant using metadata filtering
 */
export async function getRestaurantPayments(restaurantId: string, limit: number = 100) {
  if (!isStripeConfigured) {
    throw new Error("Stripe not configured.")
  }

  // Use Stripe API to filter by metadata
  return await stripe.paymentIntents.list({
    limit,
    expand: ['data.charges'],
  }).then(result => {
    // Filter by restaurant_id in metadata
    return result.data.filter(pi => pi.metadata?.restaurant_id === restaurantId)
  })
}
```

### Step 5.2: Update Payment Intent API
Modify `app/api/payment-intent/route.ts`:

```typescript
import { type NextRequest, NextResponse } from "next/server"
import { stripe } from "../../../lib/stripe"
import { updatePaymentStatus } from "../../../actions/fetch-client-secret"
import { getTenantFromRequest, getRestaurantById } from "@/lib/tenant"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const paymentIntentId = searchParams.get("payment_intent")

  if (!paymentIntentId) {
    return NextResponse.json({ error: "Payment Intent ID is required" }, { status: 400 })
  }

  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId)
    
    // If payment succeeded, update our database with restaurant context from metadata
    if (paymentIntent.status === 'succeeded' && paymentIntent.metadata?.order_id) {
      const restaurantId = paymentIntent.metadata.restaurant_id
      const restaurant = restaurantId ? await getRestaurantById(restaurantId) : null
      
      if (!restaurant) {
        console.error(`❌ Restaurant not found for payment: ${restaurantId}`)
        return NextResponse.json({ error: "Restaurant not found" }, { status: 404 })
      }
      
      await updatePaymentStatus(
        paymentIntent.metadata.order_id, 
        'completed',
        paymentIntent.id,
        restaurant
      )
      console.log(`✅ Updated payment status for order: ${paymentIntent.metadata.order_id} (${restaurant.name})`)
    }
    
    return NextResponse.json(paymentIntent)
  } catch (error) {
    console.error("Error retrieving PaymentIntent:", error)
    return NextResponse.json({ error: "Failed to retrieve payment intent" }, { status: 500 })
  }
}
```

### Step 5.3: Update Webhook Handler
Modify `app/api/webhooks/stripe/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { stripe } from '../../../../lib/stripe'
import { updatePaymentStatus } from '../../../../actions/fetch-client-secret'
import { OrderService } from '../../../../lib/order-service'
import { NotificationService } from '../../../../lib/notification-service'
import { getRestaurantById } from '@/lib/tenant'

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

export async function POST(request: NextRequest) {
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')

  if (!signature || !webhookSecret) {
    console.error('Missing Stripe signature or webhook secret')
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }

  let event
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
  } catch (err) {
    console.error('Webhook signature verification failed:', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  try {
    switch (event.type) {
              case 'payment_intent.succeeded':
        const paymentIntent = event.data.object as Stripe.PaymentIntent
        const orderId = paymentIntent.metadata?.order_id
        const restaurantId = paymentIntent.metadata?.restaurant_id
        const restaurantSlug = paymentIntent.metadata?.restaurant_slug

        if (orderId && restaurantId) {
          console.log(`💰 Payment succeeded for order ${orderId} (restaurant: ${restaurantSlug})`)
          
          // Get restaurant context from metadata
          const restaurant = await getRestaurantById(restaurantId)
          if (!restaurant) {
            console.error(`❌ Restaurant not found: ${restaurantId} (${restaurantSlug})`)
            break
          }

          // Update payment status with restaurant context
          await updatePaymentStatus(orderId, 'completed', paymentIntent.id, restaurant)
          
          // Update order status
          await OrderService.updateOrderStatus(orderId, 'confirmed', restaurantId)
          
          // Get order details for restaurant-branded email
          const order = await OrderService.getOrderWithItems(orderId, restaurantId)
          
          if (order && order.customer?.email) {
            console.log(`📧 Sending confirmation email for ${restaurant.name}`)
            await NotificationService.sendOrderConfirmation(
              order, 
              order.customer.email,
              restaurant
            )
          }
        }
        break

      case 'payment_intent.payment_failed':
        const failedPaymentIntent = event.data.object as Stripe.PaymentIntent
        const failedOrderId = failedPaymentIntent.metadata?.order_id
        const failedRestaurantId = failedPaymentIntent.metadata?.restaurant_id
        const failedRestaurantSlug = failedPaymentIntent.metadata?.restaurant_slug

        if (failedOrderId && failedRestaurantId) {
          console.log(`❌ Payment failed for order ${failedOrderId} (restaurant: ${failedRestaurantSlug})`)
          const restaurant = await getRestaurantById(failedRestaurantId)
          if (restaurant) {
            await updatePaymentStatus(failedOrderId, 'failed', failedPaymentIntent.id, restaurant)
          }
        }
        break

      default:
        console.log(`🔔 Unhandled event type: ${event.type}`)
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('❌ Error processing webhook:', error)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}
```

## Phase 5: Frontend Multi-Tenant Support ✅ **COMPLETED (2025-01-04)**

### ✅ Step 5.1: Update Main Page - **IMPLEMENTED**
Modify `app/page.tsx`:

```typescript
import { getTenantFromHeaders } from '@/lib/tenant'
import RestaurantPage from '@/components/RestaurantPage'

export default async function Page() {
  const restaurant = await getTenantFromHeaders()
  
  if (!restaurant) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-4">Restaurant not found</h1>
          <p className="text-gray-600">The requested restaurant could not be found.</p>
        </div>
      </div>
    )
  }
  
  return <RestaurantPage restaurant={restaurant} />
}
```

### Step 6.2: Create Restaurant Context
Create `contexts/RestaurantContext.tsx`:

```typescript
'use client'

import { createContext, useContext } from 'react'
import type { Restaurant } from '@/lib/tenant'

const RestaurantContext = createContext<Restaurant | null>(null)

export function RestaurantProvider({ 
  children, 
  restaurant 
}: { 
  children: React.ReactNode
  restaurant: Restaurant 
}) {
  return (
    <RestaurantContext.Provider value={restaurant}>
      {children}
    </RestaurantContext.Provider>
  )
}

export function useRestaurant() {
  const context = useContext(RestaurantContext)
  if (!context) {
    throw new Error('useRestaurant must be used within a RestaurantProvider')
  }
  return context
}
```

### Step 6.3: Create Restaurant Page Component
Create `components/RestaurantPage.tsx`:

```typescript
'use client'

// Move the existing page.tsx content here, but with restaurant context
import { RestaurantProvider } from '@/contexts/RestaurantContext'
import type { Restaurant } from '@/lib/tenant'

interface RestaurantPageProps {
  restaurant: Restaurant
}

export default function RestaurantPage({ restaurant }: RestaurantPageProps) {
  return (
    <RestaurantProvider restaurant={restaurant}>
      <RestaurantContent />
    </RestaurantProvider>
  )
}

function RestaurantContent() {
  const restaurant = useRestaurant()
  
  // Use restaurant data for branding, hours, etc.
  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-amber-50">
      <header className="sticky top-0 z-40 border-b bg-white/80 backdrop-blur-md">
        <div className="mx-auto w-full max-w-md px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {restaurant.logo_url ? (
                <img 
                  src={restaurant.logo_url} 
                  alt={restaurant.name}
                  className="h-10 w-10 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-amber-500">
                  <UtensilsCrossed className="h-5 w-5 text-white" />
                </div>
              )}
              <div>
                <h1 className="text-xl font-bold text-gray-900">{restaurant.name}</h1>
                <p className="text-sm text-gray-600">
                  Zamów lunch dziś do {restaurant.ordering_hours?.end || '11:00'}
                </p>
              </div>
            </div>
            {/* ... rest of header */}
          </div>
        </div>
      </header>
      
      {/* Rest of the page content with restaurant context */}
    </div>
  )
}
```

### Step 6.4: Update Layout for Dynamic Metadata
Modify `app/layout.tsx`:

```typescript
import type React from "react"
import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/toaster"
import { getTenantFromHeaders } from '@/lib/tenant'

const inter = Inter({ subsets: ["latin"] })

export async function generateMetadata(): Promise<Metadata> {
  const restaurant = await getTenantFromHeaders()
  
  if (restaurant) {
    return {
      title: `${restaurant.name} - Zamów lunch`,
      description: `Zamów lunch online w ${restaurant.name}`,
      generator: 'v0.app'
    }
  }
  
  return {
    title: "ConaLunch - Zamów lunch",
    description: "Zamów lunch online",
    generator: 'v0.app'
  }
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pl" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta httpEquiv="Permissions-Policy" content="payment=(self &quot;https://js.stripe.com&quot;)" />
      </head>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
```

## Phase 6: **Operator Admin Interface** (Week 6-7) - **SIMPLIFIED SCOPE**

### 🎯 **Simplified Business Model**
- **Target Users**: ConaObiad operators only (not restaurant owners)
- **Menu Management**: Restaurants send CSV files → Operators import via admin panel
- **Centralized Control**: All restaurant management through single operator interface
- **No Self-Service**: No restaurant owner login or self-management features

### Step 6.1: Create Operator Admin Layout
Create `app/admin/layout.tsx`:

```typescript
import { redirect } from 'next/navigation'
import { Utensils, Users, FileSpreadsheet, BarChart3 } from 'lucide-react'
import Link from 'next/link'

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  // Add simple authentication check for operators
  // For MVP: basic password protection or environment-based access
  
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-8">
              <h1 className="text-xl font-semibold text-orange-600">ConaObiad Operator Panel</h1>
              <div className="flex space-x-4">
                <Link href="/admin" className="text-gray-600 hover:text-gray-900 px-3 py-2 text-sm font-medium">
                  Dashboard
                </Link>
                <Link href="/admin/restaurants" className="text-gray-600 hover:text-gray-900 px-3 py-2 text-sm font-medium">
                  Restaurants
                </Link>
              </div>
            </div>
            <div className="flex items-center">
              <span className="text-sm text-gray-500">Operator Admin</span>
            </div>
          </div>
        </div>
      </nav>
      <main className="mx-auto max-w-7xl py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  )
}
```

### Step 6.2: Operator Dashboard
Create `app/admin/page.tsx`:

```typescript
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Utensils, Users, ShoppingCart, TrendingUp } from 'lucide-react'

// Fetch all restaurants and aggregate stats
async function getDashboardStats() {
  // Implementation to fetch:
  // - Total restaurants
  // - Active restaurants
  // - Today's orders across all restaurants
  // - Total revenue today
  return {
    totalRestaurants: 0,
    activeRestaurants: 0,
    todayOrders: 0,
    todayRevenue: 0,
    recentRestaurants: []
  }
}

export default async function AdminDashboard() {
  const stats = await getDashboardStats()
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Operator Dashboard</h1>
        <Link href="/admin/restaurants/new">
          <Button>Add New Restaurant</Button>
        </Link>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Restaurants</CardTitle>
            <Utensils className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalRestaurants}</div>
            <p className="text-xs text-muted-foreground">
              {stats.activeRestaurants} active
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todayOrders}</div>
            <p className="text-xs text-muted-foreground">
              Across all restaurants
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Revenue</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todayRevenue.toFixed(2)} zł</div>
            <p className="text-xs text-muted-foreground">
              All restaurants combined
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Restaurants */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Restaurants</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {stats.recentRestaurants.map((restaurant: any) => (
              <div key={restaurant.id} className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{restaurant.name}</p>
                  <p className="text-sm text-gray-500">{restaurant.slug}.conaobiad.com</p>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant={restaurant.status === 'active' ? 'default' : 'secondary'}>
                    {restaurant.status}
                  </Badge>
                  <Link href={`/admin/restaurants/${restaurant.id}`}>
                    <Button variant="outline" size="sm">Manage</Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
```

### Step 6.3: Restaurant Management (Operator View)
Create `app/admin/restaurants/page.tsx`:

```typescript
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { FileSpreadsheet, Settings, Eye, BarChart3 } from 'lucide-react'

async function getRestaurants() {
  // Fetch all restaurants managed by operators
  return []
}

export default async function RestaurantsPage() {
  const restaurants = await getRestaurants()
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Restaurant Management</h1>
        <Link href="/admin/restaurants/new">
          <Button>Add New Restaurant</Button>
        </Link>
      </div>
      
      <div className="grid gap-6">
        {restaurants.map((restaurant: any) => (
          <Card key={restaurant.id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-xl">{restaurant.name}</CardTitle>
                  <p className="text-sm text-gray-500 mt-1">
                    {restaurant.slug}.conaobiad.com
                  </p>
                </div>
                <Badge variant={restaurant.status === 'active' ? 'default' : 'secondary'}>
                  {restaurant.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <p className="text-gray-600">{restaurant.address}</p>
                <div className="text-sm text-gray-500">
                  <p>Contact: {restaurant.contact_email}</p>
                  <p>Phone: {restaurant.contact_phone}</p>
                </div>
                
                <div className="flex gap-2 pt-4">
                <Link href={`/admin/restaurants/${restaurant.id}`}>
                    <Button variant="outline" size="sm">
                      <Settings className="w-4 h-4 mr-2" />
                      Settings
                    </Button>
                </Link>
                <Link href={`/admin/restaurants/${restaurant.id}/menu`}>
                    <Button variant="outline" size="sm">
                      <FileSpreadsheet className="w-4 h-4 mr-2" />
                      Menu
                    </Button>
                </Link>
                <Link href={`/admin/restaurants/${restaurant.id}/orders`}>
                    <Button variant="outline" size="sm">
                      <BarChart3 className="w-4 h-4 mr-2" />
                      Orders
                    </Button>
                  </Link>
                  <Link href={`https://${restaurant.slug}.conaobiad.com`} target="_blank">
                    <Button variant="outline" size="sm">
                      <Eye className="w-4 h-4 mr-2" />
                      View Live
                    </Button>
                </Link>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
```

### Step 6.4: CSV Menu Import Interface
Create `app/admin/restaurants/[id]/menu/page.tsx`:

```typescript
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { Upload, FileSpreadsheet, Eye, Edit } from 'lucide-react'

interface MenuItem {
  name: string
  description: string
  price: number
  category: string
  available: boolean
}

export default function RestaurantMenuPage({ params }: { params: { id: string } }) {
  const { toast } = useToast()
  const [csvFile, setCsvFile] = useState<File | null>(null)
  const [previewData, setPreviewData] = useState<MenuItem[]>([])
  const [isUploading, setIsUploading] = useState(false)
  const [currentMenu, setCurrentMenu] = useState<MenuItem[]>([])

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.type === 'text/csv') {
      setCsvFile(file)
      parseCSVPreview(file)
    } else {
      toast({
        title: 'Invalid file type',
        description: 'Please select a CSV file',
        variant: 'destructive'
      })
    }
  }

  const parseCSVPreview = async (file: File) => {
    const text = await file.text()
    const lines = text.split('\n')
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''))
    
    const items: MenuItem[] = []
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''))
      if (values.length >= 5) {
        items.push({
          name: values[0],
          description: values[1],
          price: parseFloat(values[2]),
          category: values[3],
          available: values[4].toLowerCase() === 'true'
        })
      }
    }
    setPreviewData(items)
  }

  const handleImport = async () => {
    if (!csvFile) return
    
    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('csv', csvFile)
      formData.append('restaurantId', params.id)
      
      const response = await fetch('/api/admin/menu/import', {
        method: 'POST',
        body: formData
      })

      if (response.ok) {
        toast({ title: 'Menu imported successfully!' })
        setPreviewData([])
        setCsvFile(null)
        // Refresh current menu
      } else {
        throw new Error('Import failed')
      }
    } catch (error) {
      toast({
        title: 'Import failed',
        description: 'Please check your CSV format',
        variant: 'destructive'
      })
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Menu Management</h1>
        <Button variant="outline">
          <Eye className="w-4 h-4 mr-2" />
          View Live Menu
        </Button>
      </div>

      {/* CSV Import Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Upload className="w-5 h-5 mr-2" />
            Import Menu from CSV
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            <div>
            <Label htmlFor="csv-upload">Select CSV File</Label>
              <Input
              id="csv-upload"
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="mt-2"
            />
            <p className="text-sm text-gray-500 mt-1">
              Expected format: name, description, price, category, available
            </p>
            </div>
            
          {previewData.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Preview ({previewData.length} items)</h3>
              <div className="max-h-64 overflow-y-auto border rounded-md">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-2 text-left">Name</th>
                      <th className="px-4 py-2 text-left">Price</th>
                      <th className="px-4 py-2 text-left">Category</th>
                      <th className="px-4 py-2 text-left">Available</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.slice(0, 10).map((item, index) => (
                      <tr key={index} className="border-t">
                        <td className="px-4 py-2">{item.name}</td>
                        <td className="px-4 py-2">{item.price.toFixed(2)} zł</td>
                        <td className="px-4 py-2">{item.category}</td>
                        <td className="px-4 py-2">
                          <Badge variant={item.available ? 'default' : 'secondary'}>
                            {item.available ? 'Yes' : 'No'}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
            </div>
              <Button onClick={handleImport} disabled={isUploading}>
                {isUploading ? 'Importing...' : `Import ${previewData.length} Items`}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Current Menu Display */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <FileSpreadsheet className="w-5 h-5 mr-2" />
            Current Menu
          </CardTitle>
        </CardHeader>
        <CardContent>
          {currentMenu.length === 0 ? (
            <p className="text-gray-500">No menu items yet. Import a CSV to get started.</p>
          ) : (
            <div className="space-y-4">
              {/* Menu items display and editing interface */}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
```

### Step 6.5: CSV Import API
Create `app/api/admin/menu/import/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const csvFile = formData.get('csv') as File
    const restaurantId = formData.get('restaurantId') as string

    if (!csvFile || !restaurantId) {
      return NextResponse.json(
        { success: false, error: 'CSV file and restaurant ID required' },
        { status: 400 }
      )
    }

    // Parse CSV
    const csvText = await csvFile.text()
    const lines = csvText.split('\n')
    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''))
    
    const menuItems = []
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''))
      if (values.length >= 5 && values[0]) {
        menuItems.push({
          restaurant_id: restaurantId,
          name: values[0],
          description: values[1] || '',
          price: parseFloat(values[2]) || 0,
          category: values[3] || 'Other',
          available: values[4]?.toLowerCase() === 'true'
        })
      }
    }

    if (menuItems.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No valid menu items found in CSV' },
        { status: 400 }
      )
    }

    // Replace existing menu items for this restaurant
    const { error: deleteError } = await supabase
      .from('menu_items')
      .delete()
      .eq('restaurant_id', restaurantId)

    if (deleteError) {
      console.error('Error deleting existing menu:', deleteError)
      return NextResponse.json(
        { success: false, error: 'Failed to clear existing menu' },
        { status: 500 }
      )
    }

    // Insert new menu items
    const { data, error: insertError } = await supabase
      .from('menu_items')
      .insert(menuItems)
      .select()

    if (insertError) {
      console.error('Error inserting menu items:', insertError)
      return NextResponse.json(
        { success: false, error: 'Failed to import menu items' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      imported: menuItems.length,
      message: `Successfully imported ${menuItems.length} menu items`
    })

  } catch (error) {
    console.error('CSV import error:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
```

## Phase 8: Daily Batch Processing (Week 7)

### Step 8.1: Create Batch Processing API
Create `app/api/orders/daily-batch/route.ts`:

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { NotificationService } from '@/lib/notification-service'
import type { Restaurant } from '@/lib/tenant'

export async function POST(request: NextRequest) {
  try {
    // Get all active restaurants
    const { data: restaurants, error } = await supabase
      .from('restaurants')
      .select('*')
      .eq('status', 'active')

    if (error) throw error

    const results = []

    for (const restaurant of restaurants as Restaurant[]) {
      try {
        const batchResult = await processDailyBatchForRestaurant(restaurant)
        results.push({
          restaurant_id: restaurant.id,
          restaurant_name: restaurant.name,
          success: true,
          ...batchResult
        })
      } catch (error) {
        console.error(`Error processing batch for ${restaurant.name}:`, error)
        results.push({
          restaurant_id: restaurant.id,
          restaurant_name: restaurant.name,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        })
      }
    }

    return NextResponse.json({
      success: true,
      processed_restaurants: results.length,
      results
    })
  } catch (error) {
    console.error('Error in daily batch processing:', error)
    return NextResponse.json(
      { success: false, error: 'Batch processing failed' },
      { status: 500 }
    )
  }
}

async function processDailyBatchForRestaurant(restaurant: Restaurant) {
  const today = new Date().toISOString().split('T')[0]
  
  // Get today's orders for this restaurant
  const { data: orders, error } = await supabase
    .from('orders')
    .select(`
      *,
      customer:customers(*),
      order_items:order_items(
        *,
        menu_item:menu_items(*)
      ),
      payment:payments(*)
    `)
    .eq('restaurant_id', restaurant.id)
    .eq('order_date', today)
    .in('status', ['confirmed', 'preparing', 'ready', 'completed'])

  if (error) throw error

  if (!orders || orders.length === 0) {
    return {
      order_count: 0,
      message: 'No orders for today'
    }
  }

  // Generate batch report
  const batchReport = generateBatchReport(orders, restaurant)
  
  // Send batch email (implement this based on requirements)
  // await NotificationService.sendDailyBatch(batchReport, restaurant)

  return {
    order_count: orders.length,
    total_amount: orders.reduce((sum, order) => sum + order.total_amount, 0),
    message: 'Batch processed successfully'
  }
}

function generateBatchReport(orders: any[], restaurant: Restaurant) {
  // Generate daily summary report
  const summary = {
    restaurant: restaurant.name,
    date: new Date().toISOString().split('T')[0],
    total_orders: orders.length,
    total_amount: orders.reduce((sum, order) => sum + order.total_amount, 0),
    orders_by_method: {
      pickup: orders.filter(o => o.order_method === 'pickup').length,
      dinein: orders.filter(o => o.order_method === 'dinein').length,
      delivery: orders.filter(o => o.order_method === 'delivery').length
    },
    orders: orders.map(order => ({
      id: order.id,
      customer: order.customer,
      method: order.order_method,
      pickup_time: order.pickup_time,
      total: order.total_amount,
      items: order.order_items
    }))
  }

  return summary
}
```

### Step 8.2: Setup Vercel Cron Job
Update `vercel.json`:

```json
{
  "crons": [
    {
      "path": "/api/orders/daily-batch",
      "schedule": "0 10 * * *"
    }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Permissions-Policy",
          "value": "payment=(self \"https://js.stripe.com\")"
        }
      ]
    }
  ]
}
```

## Phase 9: Security & Performance (Week 8)

### Step 9.1: Update Row Level Security Policies
Create `supabase/rls_policies.sql`:

```sql
-- Drop existing policies
DROP POLICY IF EXISTS "Menu items are publicly readable" ON menu_items;
DROP POLICY IF EXISTS "Users can view own customer data" ON customers;
DROP POLICY IF EXISTS "Allow all operations on orders" ON orders;
DROP POLICY IF EXISTS "Allow all operations on order_items" ON order_items;
DROP POLICY IF EXISTS "Allow all operations on payments" ON payments;

-- Create function to get current restaurant context
CREATE OR REPLACE FUNCTION get_current_restaurant_id()
RETURNS UUID AS $$
BEGIN
  -- This would be set by the application context
  -- For now, we'll rely on server-side filtering
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Restaurant-aware policies
CREATE POLICY "Menu items readable by restaurant" ON menu_items
    FOR SELECT USING (true); -- Server-side filtering in application

CREATE POLICY "Customers scoped to restaurant" ON customers
    FOR ALL USING (true); -- Server-side filtering in application

CREATE POLICY "Orders scoped to restaurant" ON orders
    FOR ALL USING (true); -- Server-side filtering in application

CREATE POLICY "Order items inherit from orders" ON order_items
    FOR ALL USING (true); -- Server-side filtering in application

CREATE POLICY "Payments inherit from orders" ON payments
    FOR ALL USING (true); -- Server-side filtering in application

-- Restaurant management policies (admin only)
CREATE POLICY "Restaurants readable" ON restaurants
    FOR SELECT USING (true);

CREATE POLICY "Restaurant domains readable" ON restaurant_domains
    FOR SELECT USING (true);
```

### Step 9.2: Add Caching Layer
Create `lib/cache.ts`:

```typescript
// Simple in-memory cache for restaurant data
const cache = new Map<string, { data: any; expires: number }>()

export function getCached<T>(key: string): T | null {
  const item = cache.get(key)
  if (!item || Date.now() > item.expires) {
    cache.delete(key)
    return null
  }
  return item.data as T
}

export function setCached<T>(key: string, data: T, ttlMs: number = 300000) { // 5 min default
  cache.set(key, {
    data,
    expires: Date.now() + ttlMs
  })
}

export function clearCache(pattern?: string) {
  if (pattern) {
    for (const key of cache.keys()) {
      if (key.includes(pattern)) {
        cache.delete(key)
      }
    }
  } else {
    cache.clear()
  }
}
```

Update `lib/tenant.ts` to use caching:

```typescript
// Add caching to tenant resolution
export async function getTenantFromRequest(request: Request): Promise<Restaurant | null> {
  const host = request.headers.get('host')
  if (!host) return null
  
  // Check cache first
  const cacheKey = `restaurant:${host}`
  const cached = getCached<Restaurant>(cacheKey)
  if (cached) return cached
  
  try {
    const { data, error } = await supabase
      .from('restaurant_domains')
      .select(`
        restaurant:restaurants (
          id, name, slug, status, logo_url, contact_email, contact_phone,
          address, resend_from_email, resend_reply_to, stripe_connect_account_id,
          ordering_hours, fulfillment_hours, timezone
        )
      `)
      .eq('host', host)
      .eq('restaurants.status', 'active')
      .single()
    
    if (error || !data?.restaurant) return null
    
    const restaurant = data.restaurant as Restaurant
    setCached(cacheKey, restaurant, 300000) // Cache for 5 minutes
    return restaurant
  } catch (error) {
    console.error('Error fetching tenant:', error)
    return null
  }
}
```

## Phase 10: Testing & Deployment (Week 8-9)

### Step 10.1: Update Database Types
Update `types/database.types.ts` to include new tables:

```typescript
// Add to the Database interface
export interface Database {
  public: {
    Tables: {
      // ... existing tables ...
      restaurants: {
        Row: {
          id: string
          name: string
          slug: string
          status: string
          logo_url: string | null
          timezone: string
          contact_email: string | null
          contact_phone: string | null
          address: string | null
          resend_from_email: string | null
          resend_reply_to: string | null
          stripe_connect_account_id: string | null
          ordering_hours: any | null
          fulfillment_hours: any | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          slug: string
          status?: string
          logo_url?: string | null
          timezone?: string
          contact_email?: string | null
          contact_phone?: string | null
          address?: string | null
          resend_from_email?: string | null
          resend_reply_to?: string | null
          stripe_connect_account_id?: string | null
          ordering_hours?: any | null
          fulfillment_hours?: any | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
          status?: string
          logo_url?: string | null
          timezone?: string
          contact_email?: string | null
          contact_phone?: string | null
          address?: string | null
          resend_from_email?: string | null
          resend_reply_to?: string | null
          stripe_connect_account_id?: string | null
          ordering_hours?: any | null
          fulfillment_hours?: any | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      restaurant_domains: {
        Row: {
          id: string
          restaurant_id: string
          host: string
          is_primary: boolean
          verified_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          restaurant_id: string
          host: string
          is_primary?: boolean
          verified_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          restaurant_id?: string
          host?: string
          is_primary?: boolean
          verified_at?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_domains_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          }
        ]
      }
      // Update existing tables to include restaurant_id
      customers: {
        Row: {
          id: string
          restaurant_id: string // Add this
          email: string | null
          phone: string | null
          first_name: string | null
          last_name: string | null
          created_at: string
          updated_at: string
        }
        // ... Update Insert and Update types similarly
      }
      // ... Update other tables similarly
    }
  }
}
```

### Step 10.2: Migration Script
Create `supabase/complete_migration.sql`:

```sql
-- Complete migration script that combines all phases
-- Run this on production database

-- Phase 1: Create new tables
\i multi_tenant_migration.sql

-- Phase 2: Update existing data
-- (Include all the ALTER TABLE and UPDATE statements)

-- Phase 3: Update RLS policies
\i rls_policies.sql

-- Phase 4: Create indexes for performance
-- (All the CREATE INDEX statements)

-- Verify migration
SELECT 'Migration completed successfully' as status;
```

### Step 10.3: Testing Checklist

#### Unit Tests
- [ ] Tenant resolution from domain
- [ ] Restaurant data caching
- [ ] Multi-tenant order creation
- [ ] Email notifications with restaurant branding

#### Integration Tests  
- [ ] API routes with tenant context
- [ ] Stripe payments with restaurant metadata
- [ ] Webhook processing per restaurant
- [ ] Database queries filtered by restaurant_id

#### End-to-End Tests
- [ ] Subdomain routing works correctly
- [ ] Orders created with correct restaurant_id
- [ ] Menu items filtered by restaurant
- [ ] Email notifications sent with restaurant branding
- [ ] Daily batch processing per restaurant

#### Performance Tests
- [ ] Database queries with restaurant_id indexes
- [ ] Caching effectiveness for tenant data
- [ ] API response times with multiple tenants

### Step 10.4: Deployment Strategy

1. **Database Migration**
   ```bash
   # Run migration script
   psql -h your-db-host -U postgres -d your-db < supabase/complete_migration.sql
   ```

2. **Code Deployment**
   ```bash
   # Deploy with feature flag
   MULTI_TENANT_ENABLED=false vercel deploy
   
   # Test with feature flag enabled
   MULTI_TENANT_ENABLED=true vercel deploy --env=staging
   
   # Production deployment
   MULTI_TENANT_ENABLED=true vercel deploy --prod
   ```

3. **DNS Setup**
   - Configure wildcard DNS: `*.conaobiad.com` → Vercel
   - Add domain verification in Vercel dashboard
   - Test subdomain routing

4. **Monitoring**
   - Set up logging for tenant resolution
   - Monitor database performance with new indexes
   - Track email delivery per restaurant
   - Monitor Stripe webhook processing

## Implementation Timeline

| Week | Phase | Tasks |
|------|-------|-------|
| ✅ 1-2 | Database Schema | Create tables, add restaurant_id, backfill data |
| ✅ 2 | Tenant Resolution | Middleware, tenant utilities |
| ✅ 3 | API Updates | Update all API routes for multi-tenancy |
| ✅ 3-4 | Service Updates | OrderService, NotificationService |
| ✅ 4 | **Complete Service Layer** | **Restaurant business logic, validation, analytics** |
| ✅ 4-5 | **Simplified Stripe Integration** | **Single account + metadata (no Connect)** |
| ✅ 5-6 | **Frontend Updates** | **Restaurant context, dynamic branding, menu loading** |
| 🔄 6-7 | **Operator Admin Interface** | **Simplified: CSV import, operator restaurant management** |
| 🔄 7 | Batch Processing | Daily reports, cron jobs |
| 🔄 8 | Security & Performance | RLS policies, caching |
| 🔄 8-9 | Testing & Deployment | Testing, migration, go-live |

### ⚡ **Simplified Implementation Benefits:**
- **Faster Development**: No Stripe Connect complexity
- **Easier Testing**: Single Stripe account to manage
- **Simpler Onboarding**: New restaurants don't need Stripe setup
- **Unified Reporting**: All payments in one Stripe dashboard

## Files to Create/Modify

### New Files
- ✅ `middleware.ts` - Subdomain routing (COMPLETED)
- ✅ `lib/tenant.ts` - Tenant resolution utilities (COMPLETED)
- `lib/cache.ts` - Caching layer (Phase 8)
- ✅ `contexts/RestaurantContext.tsx` - React context (COMPLETED)
- ✅ `components/RestaurantPage.tsx` - Restaurant-specific page (COMPLETED)
- **`app/admin/` - Operator Admin Interface (PHASE 6 - SIMPLIFIED)**
  - `app/admin/layout.tsx` - Operator admin layout
  - `app/admin/page.tsx` - Operator dashboard
  - `app/admin/restaurants/page.tsx` - Restaurant list (operator view)
  - `app/admin/restaurants/new/page.tsx` - Add restaurant (operator)
  - `app/admin/restaurants/[id]/page.tsx` - Restaurant settings
  - `app/admin/restaurants/[id]/menu/page.tsx` - **CSV menu import interface**
  - `app/admin/restaurants/[id]/orders/page.tsx` - View restaurant orders
  - `app/api/admin/restaurants/route.ts` - Restaurant CRUD API
  - `app/api/admin/menu/import/route.ts` - **CSV import API**
- ✅ `supabase/multi_tenant_migration.sql` - Database migration (COMPLETED)
- `supabase/rls_policies.sql` - Security policies (Phase 8)
- `supabase/complete_migration.sql` - Complete migration script (Phase 8)

### Files to Modify
- `supabase/schema.sql` - Add new tables
- `lib/order-service.ts` - Add restaurant context
- `lib/notification-service.ts` - Restaurant branding
- `lib/stripe.ts` - Single-account Stripe integration with metadata
- `app/api/*/route.ts` - All API routes
- `app/page.tsx` - Main page with tenant resolution
- `app/layout.tsx` - Dynamic metadata
- `types/database.types.ts` - Add new table types
- `types/order.types.ts` - Add restaurant context
- `vercel.json` - Cron jobs and headers

## 📋 Implementation Summary (Phase 1, 2, 3, 4 & 5 Completed)

### ✅ What Was Successfully Implemented

**Database Migration (`supabase/multi_tenant_migration.sql`)**
- Created `restaurants` table with full restaurant configuration
- Created `restaurant_domains` table for subdomain mapping  
- Added `restaurant_id` foreign keys to `customers`, `menu_items`, `orders`
- Backfilled existing data with default "Restauracja Cechowa" restaurant
- Created performance indexes: `idx_customers_restaurant_id`, `idx_menu_items_restaurant_available`, etc.
- Configured Row Level Security policies for new tables

**Middleware Implementation (`middleware.ts`)**
- Subdomain extraction from request host headers
- Automatic tenant context injection via `x-restaurant-slug` header
- Proper routing exclusions for API routes and static files
- Support for www subdomain handling

**Tenant Resolution (`lib/tenant.ts`)**
- `getTenantFromRequest()` - Domain-based restaurant resolution
- `getTenantFromHeaders()` - Header-based restaurant resolution  
- `getRestaurantById()` - Direct ID-based lookup
- Full TypeScript interface for `Restaurant` type
- Error handling and null safety

**Service Layer Updates (`lib/order-service.ts`)**
- Updated `createOrder()` to accept optional `restaurantId` parameter
- Updated `upsertCustomer()` with restaurant context
- Maintained backward compatibility for existing API calls
- Added restaurant_id to all database insert operations

**Type Safety (`types/database.types.ts`)**
- Added `restaurants` and `restaurant_domains` table definitions
- Updated existing table types with `restaurant_id` fields
- Added proper foreign key relationships
- Full TypeScript support for multi-tenant operations

**API Routes Multi-Tenancy (Phase 3)**
- **Orders API (`/api/orders/route.ts`)**: Tenant-aware order creation and retrieval
- **Menu API (`/api/menu/route.ts`)**: Restaurant-specific menu filtering with branding info
- **Payment Intent API (`/api/payment-intent/route.ts`)**: Restaurant metadata validation
- **Webhook API (`/api/webhooks/stripe/route.ts`)**: Restaurant-branded payment confirmations
- **Test Email API (`/api/test-email/route.ts`)**: Restaurant-specific email testing
- **Checkout Session API (`/api/checkout-session/route.ts`)**: Enhanced logging with restaurant context

**Service Layer Enhancements (Phase 3)**
- **OrderService**: Multi-tenant methods (`getMenuItems`, `getOrderWithItems`, `updateOrderStatus`)
- **NotificationService**: Restaurant-branded email templates and settings
- **Action Updates**: `updatePaymentStatus` with restaurant context
- **Security**: All database queries scoped by `restaurant_id`
- **Email Templates**: Dynamic restaurant logos, contact info, and branding

**Complete Service Layer Updates (Phase 4)**
- **Remaining OrderService Methods**: `createPayment`, `updatePaymentStatus`, `getCustomerOrders` with restaurant context
- **Restaurant Business Logic**: `isWithinOrderingHours`, `getAvailablePickupTimes`, `validateOrderForRestaurant`
- **Restaurant Analytics**: `getDailyOrders`, `getRestaurantStats` for comprehensive reporting
- **Enhanced Server Actions**: `createRestaurantOrderWithPayment`, `getRestaurantAvailability`
- **Business Rules**: Minimum order amounts, pickup time validation, ordering hours enforcement
- **Dynamic Configuration**: Restaurant-specific hours, pickup times, and validation rules

**Frontend Multi-Tenant Support (Phase 5)**
- **Restaurant Context System**: React context provider with `useRestaurant()` hook for global restaurant data access
- **Dynamic Menu Loading**: Real-time fetching of restaurant-specific menu items from `/api/menu` endpoint
- **Restaurant-Branded UI**: Dynamic restaurant names, logos, business hours, and branding throughout the interface
- **Loading States & Error Handling**: Professional UX with loading spinners and user-friendly error messages
- **Dynamic Order Creation**: Order system now uses restaurant-specific menu items instead of hardcoded data
- **SEO Optimization**: Dynamic metadata generation per restaurant for improved search engine indexing
- **Business Hours Integration**: Frontend respects restaurant-specific ordering and fulfillment windows
- **Menu State Management**: Dynamic quantity tracking for all menu items with proper state management

### 🧪 Testing Results
```
✅ Database migration completed successfully
✅ Default restaurant created: Restauracja Cechowa (cechowa)
✅ Records updated - Customers: [count] with restaurant_id
✅ Records updated - Menu items: [count] with restaurant_id  
✅ Records updated - Orders: [count] with restaurant_id
✅ Tenant resolution by domain: WORKING
✅ Tenant resolution by slug: WORKING
✅ Middleware subdomain extraction: WORKING
✅ API Routes Multi-Tenancy: 6/6 COMPLETED
✅ Service Layer Updates: COMPLETED
✅ Restaurant Business Logic: IMPLEMENTED
✅ Restaurant Analytics: IMPLEMENTED
✅ Business Hours Validation: WORKING
✅ Order Validation System: WORKING
✅ Restaurant-branded emails: IMPLEMENTED
✅ Stripe metadata integration: WORKING
✅ Frontend Multi-Tenant Support: COMPLETED
✅ Dynamic Menu Loading: WORKING
✅ Restaurant Context System: IMPLEMENTED
✅ Restaurant-Branded UI: WORKING
✅ Dynamic Order Creation: WORKING
✅ TypeScript compilation: SUCCESSFUL
```

### 🚀 Infrastructure Ready
- **Subdomain routing**: `*.conaobiad.com` infrastructure ready
- **Data isolation**: Complete separation between restaurant tenants
- **Backward compatibility**: Existing single-restaurant functionality preserved
- **Scalability**: Foundation ready for unlimited restaurant onboarding
- **Type safety**: Full TypeScript support for multi-tenant operations

### 📋 Next Steps (Remaining Phases)
With Phase 1, 2, 3, 4 & 5 complete, the system is ready for:
- **Phase 6**: **Operator Admin Interface** - **Simplified CSV import system, centralized restaurant management**
- **Phase 7**: Daily Batch Processing - Per-restaurant reporting, automated notifications
- **Phase 8**: Security & Performance - Advanced RLS, caching layer, optimization
- **Phase 9**: Testing & Deployment - Comprehensive testing, production rollout

### 🎯 **Current System Capabilities:**
- ✅ **Complete Backend Multi-Tenancy**: All services and APIs are restaurant-aware
- ✅ **Complete Frontend Multi-Tenancy**: Dynamic menu loading, restaurant context, branded UI
- ✅ **Restaurant Business Logic**: Hours, validation, pickup times, analytics
- ✅ **Restaurant Branding**: Email templates and UI with dynamic restaurant info
- ✅ **Stripe Integration**: Single account with restaurant metadata
- ✅ **Data Isolation**: Complete separation between restaurants
- ✅ **Subdomain Routing**: Infrastructure ready for multiple domains
- ✅ **Analytics & Reporting**: Per-restaurant statistics and insights
- ✅ **Dynamic Menu System**: Real-time restaurant-specific menu loading
- ✅ **SEO Optimization**: Dynamic metadata generation per restaurant

### 📋 **Phase 6 Simplified Workflow:**
1. **Restaurant contacts ConaObiad** → Sends menu as CSV file
2. **Operator logs into admin panel** → Creates new restaurant profile
3. **Operator configures subdomain** → `newrestaurant.conaobiad.com` 
4. **Operator imports CSV menu** → Menu goes live instantly
5. **Restaurant is operational** → Customers can place orders

### 📊 **CSV Menu Format Specification:**
```csv
name,description,price,category,available
"Kotlet Schabowy","Kotlet z ziemniakami i surówką",18.50,"Dania Główne",true
"Rosół z Makaronem","Domowy rosół z makaronem",12.00,"Zupy",true
"Pierogi Ruskie","Pierogi z twarogiem i ziemniakami",15.00,"Dania Główne",false
```

**Required CSV Fields:**
- `name` (string): Dish name
- `description` (string): Dish description  
- `price` (decimal): Price in PLN
- `category` (string): Menu category
- `available` (boolean): true/false availability

### 🚀 **Phase 6 Implementation Priority:**
1. **🚨 CRITICAL**: Operator restaurant CRUD operations
2. **🚨 CRITICAL**: CSV menu import system with preview
3. **🚨 CRITICAL**: Domain mapping configuration interface
4. **📊 HIGH**: Basic operator dashboard with multi-restaurant overview
5. **⚙️ MEDIUM**: Menu editing after CSV import
6. **📈 LOW**: Advanced analytics and reporting

### 💳 **Stripe Revenue Tracking Options:**
1. **Stripe Dashboard**: Filter payments by `restaurant_slug` or `restaurant_name` metadata
2. **Custom Reports**: Query database orders grouped by restaurant
3. **API Integration**: Use Stripe API with metadata filters for programmatic reporting
4. **Admin Interface**: Build restaurant-specific revenue dashboards

## 🎯 **Phase 6 Implementation Roadmap - READY FOR DEVELOPMENT**

### **Week 1: Core Admin Infrastructure**
- **Day 1-2**: Admin layout and navigation (`app/admin/layout.tsx`)
- **Day 3-4**: Operator dashboard with stats (`app/admin/page.tsx`)
- **Day 5**: Restaurant CRUD API (`app/api/admin/restaurants/route.ts`)

### **Week 2: Restaurant Management**
- **Day 1-2**: Restaurant list and creation forms
- **Day 3-4**: Restaurant settings and domain mapping
- **Day 5**: Basic restaurant management testing

### **Week 3: CSV Import System**
- **Day 1-2**: CSV import API (`app/api/admin/menu/import/route.ts`)
- **Day 3-4**: Menu import interface with preview
- **Day 5**: CSV validation and error handling

### **Week 4: Integration & Testing**
- **Day 1-2**: End-to-end testing of operator workflow
- **Day 3-4**: Bug fixes and UI polish
- **Day 5**: Documentation and deployment preparation

### 🚀 **Ready for Implementation**
With the simplified scope, Phase 6 is now:
- **Clearly defined** with specific business requirements
- **Technically feasible** with existing multi-tenant infrastructure
- **User-focused** on actual ConaObiad operator workflow
- **Immediately valuable** for onboarding new restaurants

This plan provides a complete roadmap for implementing the **simplified operator admin interface** that enables ConaObiad to efficiently manage multiple restaurants through CSV menu imports and centralized administration.

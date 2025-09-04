# 🏗️ ConaLunch - System Architecture & API Integration

This document provides a comprehensive overview of the ConaLunch system architecture, showing how the Next.js application integrates with Supabase, Stripe, Resend, and is deployed on Vercel.

## 🎯 System Overview

ConaLunch is a **multi-tenant restaurant ordering system** built with:
- **Frontend**: Next.js 15 with TypeScript and Tailwind CSS
- **Backend**: Supabase PostgreSQL database with **Multi-Tenant Architecture**
- **Tenant Resolution**: Subdomain-based routing with middleware
- **Data Isolation**: Complete separation of data between restaurants
- **Payments**: Stripe API integration with restaurant-specific accounts
- **Email Service**: Resend API with restaurant-branded notifications
- **Hosting**: Vercel platform with wildcard domain support
- **Real-time**: Supabase real-time capabilities per restaurant tenant

## 🏛️ Architecture Diagram

```mermaid
graph TB
    subgraph "User Interface"
        UI[Next.js Frontend<br/>React Components]
        Mobile[Mobile Browser]
        Desktop[Desktop Browser]
    end
    
    subgraph "Vercel Platform"
        MW[Middleware<br/>Subdomain Detection]
        App[ConaLunch App<br/>Next.js 15<br/>Multi-Tenant]
        API[API Routes<br/>/api/orders<br/>/api/menu<br/>Tenant-Aware]
        ServerActions[Server Actions<br/>fetch-client-secret<br/>createOrderWithPayment]
        TenantLib[Tenant Resolution<br/>lib/tenant.ts]
    end
    
    subgraph "Supabase Backend"
        DB[(PostgreSQL Database)]
        Auth[Supabase Auth]
        RLS[Row Level Security]
        
        subgraph "Database Tables"
            Restaurants[🆕 restaurants]
            RestaurantDomains[🆕 restaurant_domains]
            Customers[customers + restaurant_id]
            Orders[orders + restaurant_id]
            MenuItems[menu_items + restaurant_id]
            OrderItems[order_items]
            Payments[payments]
            OrderEvents[order_events]
        end
    end
    
    subgraph "Stripe Payment Gateway"
        StripeAPI[Stripe API]
        PaymentIntents[Payment Intents]
        Webhooks[Webhooks]
        PaymentMethods[Payment Methods]
        
        subgraph "Stripe Payment Methods"
            StripeApplePay[Apple Pay via Stripe]
            StripeGooglePay[Google Pay via Stripe]
            StripeBLIK[BLIK via Stripe]
            StripeCard[Card Payments]
        end
    end
    
    subgraph "Resend Email Service"
        ResendAPI[Resend API]
        EmailTemplates[Email Templates]
        OrderConfirmations[Order Confirmations]
        StatusUpdates[Status Updates]
    end
    
    Mobile --> UI
    Desktop --> UI
    UI --> App
    
    App --> API
    App --> ServerActions
    
    API --> DB
    ServerActions --> DB
    ServerActions --> StripeAPI
    Webhooks --> ResendAPI
    
    StripeAPI --> PaymentIntents
    StripeAPI --> PaymentMethods
    StripeAPI --> Webhooks
    
    ResendAPI --> EmailTemplates
    ResendAPI --> OrderConfirmations
    ResendAPI --> StatusUpdates
    
    PaymentMethods --> StripeApplePay
    PaymentMethods --> StripeGooglePay
    PaymentMethods --> StripeBLIK
    PaymentMethods --> StripeCard
    
    UI --> StripeApplePay
    UI --> StripeGooglePay
    UI --> StripeBLIK
    UI --> StripeCard
    
    DB --> Customers
    DB --> Orders
    DB --> MenuItems
    DB --> OrderItems
    DB --> Payments
    DB --> OrderEvents
    
    Orders --> OrderItems
    Orders --> Payments
    Orders --> Customers
    OrderItems --> MenuItems
```

## 🔄 Data Flow & API Integration

### Order Processing Flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant V as Vercel API
    participant S as Supabase
    participant ST as Stripe
    
    Note over U,ST: Order Flow with Payment Integration
    
    U->>F: Select menu items
    F->>V: GET /api/menu
    V->>S: Query menu_items table
    S-->>V: Return menu data
    V-->>F: Menu items response
    
    U->>F: Fill order form
    U->>F: Submit order
    
    F->>V: POST createOrderWithPayment()
    Note over V: Server Action
    
    V->>S: Create customer record
    S-->>V: Customer ID
    
    V->>S: Create order record
    S-->>V: Order ID
    
    V->>S: Create order_items
    S-->>V: Order items saved
    
    Note over V,ST: All payments processed through Stripe
    
    V->>ST: Create PaymentIntent with payment method
    ST-->>V: Client Secret
    V->>S: Create payment record with Stripe reference
    
    alt Card Payment
        F->>ST: Process card payment
    else Apple Pay
        F->>ST: Process Apple Pay via Stripe
    else Google Pay
        F->>ST: Process Google Pay via Stripe
    else BLIK
        F->>ST: Process BLIK via Stripe
    end
    
    ST-->>F: Payment confirmation
    F->>V: Update payment status
    V->>S: Update payment & order status
    
    V->>S: Log order events
    V-->>F: Order confirmation
    F-->>U: Success message
    
    Note over S: Database triggers<br/>automatically log events
```

## 🔌 API Integration Details

### 1. Supabase Integration

**Configuration**: `lib/supabase.ts`
```typescript
// Two clients for different access levels
export const supabase = createClient<Database>(url, anonKey)      // Public operations
export const supabaseAdmin = createClient<Database>(url, serviceKey) // Admin operations
```

**Service Layer**: `lib/order-service.ts`
```typescript
export class OrderService {
  static async createOrder(orderData: OrderFormData): Promise<CreateOrderResponse>
  static async getMenuItems(): Promise<MenuItem[]>
  static async createPayment(paymentData: PaymentInsert): Promise<void>
  static async updatePaymentStatus(orderId: string, status: PaymentStatus): Promise<void>
}
```

### 2. Stripe Integration

**Configuration**: `lib/stripe.ts`
```typescript
// Conditional Stripe client initialization
export const stripe = isStripeConfigured 
  ? new Stripe(stripeSecretKey!, { apiVersion: "2024-06-20" })
  : mockStripeClient
```

**Server Actions**: `actions/fetch-client-secret.ts`
```typescript
// Creates PaymentIntent for ALL payment methods via Stripe
export async function createOrderWithPayment(
  orderData: OrderFormData, 
  paymentProvider: 'apple' | 'google' | 'blik' | 'card'
) {
  // All payment methods now create Stripe PaymentIntent
  const paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(orderData.totalAmount * 100),
    currency: 'pln',
    payment_method_types: getStripePaymentMethods(paymentProvider),
    metadata: { order_id: orderId }
  })
}
```

### 3. Resend Email Integration

**Configuration**: `lib/notification-service.ts`
```typescript
// Conditional Resend client initialization
const isResendConfigured = process.env.RESEND_API_KEY && 
  process.env.RESEND_API_KEY !== "re_..." && 
  process.env.RESEND_API_KEY.length > 10

const resend = isResendConfigured ? new Resend(process.env.RESEND_API_KEY!) : null
```

**Email Service**: `lib/notification-service.ts`
```typescript
export class NotificationService {
  static async sendOrderConfirmation(order: OrderWithItems, customerEmail: string)
  static async sendOrderStatusUpdate(order: OrderWithItems, customerEmail: string, newStatus: string)
  private static generateOrderConfirmationHtml(order: OrderWithItems): string
  private static generateStatusUpdateHtml(order: OrderWithItems, newStatus: string): string
}
```

**Webhook Integration**: `app/api/webhooks/stripe/route.ts`
```typescript
// After payment success, automatically send confirmation email
case 'payment_intent.succeeded':
  const order = await OrderService.getOrderWithItems(paymentIntent.metadata.order_id)
  if (order && order.customer?.email) {
    await NotificationService.sendOrderConfirmation(order, order.customer.email)
  }
```

### 4. Vercel API Routes

**Menu API**: `app/api/menu/route.ts`
- `GET /api/menu` - Fetches available menu items from Supabase

**Orders API**: `app/api/orders/route.ts`
- `POST /api/orders` - Creates new order with validation
- `GET /api/orders?id={orderId}` - Retrieves order details

## 🗄️ Database Schema

### Core Tables

```sql
-- Customer information
customers (
  id UUID PRIMARY KEY,
  name TEXT,
  phone TEXT,
  email TEXT,
  created_at TIMESTAMP
)

-- Menu items
menu_items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  available BOOLEAN DEFAULT true
)

-- Orders
orders (
  id UUID PRIMARY KEY,
  customer_id UUID REFERENCES customers(id),
  status order_status DEFAULT 'pending',
  total_amount DECIMAL(10,2) NOT NULL,
  order_date DATE NOT NULL,
  pickup_time TIME NOT NULL,
  method fulfillment_method NOT NULL,
  delivery_address JSONB,
  notes TEXT,
  -- Timestamp tracking
  order_placed_at TIMESTAMP,
  payment_initiated_at TIMESTAMP,
  payment_completed_at TIMESTAMP,
  confirmed_at TIMESTAMP,
  ready_at TIMESTAMP,
  completed_at TIMESTAMP
)

-- Order items (what was ordered)
order_items (
  id UUID PRIMARY KEY,
  order_id UUID REFERENCES orders(id),
  menu_item_id TEXT REFERENCES menu_items(id),
  quantity INTEGER NOT NULL,
  unit_price DECIMAL(10,2) NOT NULL
)

-- Payment tracking
payments (
  id UUID PRIMARY KEY,
  order_id UUID REFERENCES orders(id),
  payment_provider TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_status payment_status DEFAULT 'pending',
  stripe_payment_intent_id TEXT,
  initiated_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP,
  failed_at TIMESTAMP
)

-- Audit trail
order_events (
  id UUID PRIMARY KEY,
  order_id UUID REFERENCES orders(id),
  event_type TEXT NOT NULL,
  event_timestamp TIMESTAMP DEFAULT NOW(),
  event_data JSONB,
  user_agent TEXT,
  ip_address INET
)
```

## 🔐 Security & Configuration

### Environment Variables

**Supabase Configuration**:
```env
NEXT_PUBLIC_SUPABASE_URL=https://project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

**Stripe Configuration**:
```env
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

**Resend Email Configuration**:
```env
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=ConaLunch <noreply@yourdomain.com>
```

**Application Settings**:
```env
TEST_MODE=true
```

### Row Level Security (RLS)

- **menu_items**: Public read access
- **customers**: Users can only access their own data
- **orders**: Customers can only see their orders
- **payments**: Linked to order permissions
- **order_events**: Admin access only

## 🚀 Deployment Pipeline

### Vercel Integration

1. **GitHub Integration**: Automatic deployments on push
2. **Environment Variables**: Configured in Vercel Dashboard
3. **Build Process**: Next.js automatic optimization
4. **CDN Distribution**: Global edge network

### Database Setup

1. **Schema Deployment**: SQL scripts in `supabase/` directory
2. **Migrations**: Version-controlled schema changes
3. **Seeding**: Initial menu items via SQL

## 📊 Monitoring & Analytics

### Database Events

- **Unified Payment Gateway**: All payment methods processed through Stripe
- **Payment Method Support**: Card, Apple Pay, Google Pay, BLIK via Stripe
- **Automatic Logging**: Database triggers log all payment events
- **Timestamp Tracking**: Precise timing for each payment stage
- **Stripe Integration**: Complete audit trail with Stripe PaymentIntent IDs

### Application Monitoring

- **Vercel Analytics**: Page performance and user engagement
- **Supabase Dashboard**: Database performance and API usage
- **Stripe Dashboard**: Payment processing metrics

## 🔧 Development Workflow

### Local Development

1. **Environment Setup**: Copy environment variables
2. **Database**: Connect to Supabase project or use local instance
3. **Payment Testing**: Use Stripe test mode with test cards

### Testing Strategy

- **Unit Tests**: Component and utility function testing
- **Integration Tests**: API route testing with test database
- **Payment Testing**: Stripe test cards and webhook simulation

## 🎯 Key Features

### Real-time Capabilities

- **Order Status Updates**: Live updates via Supabase subscriptions
- **Restaurant Dashboard**: Real-time order management
- **Customer Notifications**: Live order status changes

### Performance Optimizations

- **Database Indexing**: Optimized queries for order lookup
- **CDN Caching**: Static assets served via Vercel Edge
- **Code Splitting**: Lazy loading of payment components
- **Image Optimization**: Next.js automatic image optimization

## 📈 Scalability Considerations

### Database Scaling

- **Connection Pooling**: Supabase handles connection management
- **Read Replicas**: For high-read scenarios
- **Partitioning**: Order tables can be partitioned by date

### Application Scaling

- **Serverless Functions**: Vercel Edge Functions for global distribution
- **Caching Strategy**: Redis caching for menu items and frequent queries
- **Load Balancing**: Automatic via Vercel platform

## 🏢 Multi-Tenant Architecture

### Tenant Isolation Strategy

ConaLunch implements a **shared database, separate schema** approach:

- **Database Level**: Single Supabase database with tenant-aware tables
- **Data Isolation**: `restaurant_id` foreign key in all tenant-owned tables
- **Domain Resolution**: Subdomain-to-tenant mapping via `restaurant_domains` table
- **Request Context**: Middleware extracts tenant from subdomain/domain

### Tenant Resolution Flow

```mermaid
sequenceDiagram
    participant User
    participant Middleware
    participant TenantLib
    participant Database
    participant API

    User->>Middleware: GET cechowa.conaobiad.com/
    Middleware->>Middleware: Extract subdomain: "cechowa"
    Middleware->>User: Add x-restaurant-slug header
    User->>API: Request with tenant header
    API->>TenantLib: getTenantFromHeaders()
    TenantLib->>Database: SELECT * FROM restaurants WHERE slug = 'cechowa'
    Database->>TenantLib: Restaurant data
    TenantLib->>API: Restaurant context
    API->>Database: Query with restaurant_id filter
    Database->>API: Tenant-specific data
    API->>User: Response with restaurant branding
```

### Multi-Tenant Database Schema

```sql
-- Core tenant table
CREATE TABLE restaurants (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    status VARCHAR(20) DEFAULT 'active',
    -- Restaurant-specific configuration
    ordering_hours JSONB,
    fulfillment_hours JSONB,
    contact_email VARCHAR(255),
    stripe_connect_account_id VARCHAR(255) -- Reserved for future use (single Stripe account approach)
);

-- Domain mapping for subdomains
CREATE TABLE restaurant_domains (
    id UUID PRIMARY KEY,
    restaurant_id UUID REFERENCES restaurants(id),
    host VARCHAR(255) UNIQUE NOT NULL,
    is_primary BOOLEAN DEFAULT false
);

-- All tenant-owned tables include restaurant_id
ALTER TABLE customers ADD restaurant_id UUID REFERENCES restaurants(id);
ALTER TABLE menu_items ADD restaurant_id UUID REFERENCES restaurants(id);
ALTER TABLE orders ADD restaurant_id UUID REFERENCES restaurants(id);
```

### Tenant-Aware Services

- **OrderService**: All methods accept optional `restaurantId` parameter
- **NotificationService**: Restaurant-branded email templates
- **API Routes**: Automatic tenant resolution from request context
- **Frontend**: Dynamic branding based on tenant data

### Scaling Strategy

- **Horizontal Scaling**: Add new restaurants without code changes
- **Data Isolation**: Complete separation prevents cross-tenant data leaks
- **Performance**: Composite indexes on `(restaurant_id, *)` for fast queries
- **Caching**: Tenant resolution cached per request/session

This multi-tenant architecture provides a robust, scalable foundation for unlimited restaurant onboarding with complete data isolation and tenant-specific customization.
